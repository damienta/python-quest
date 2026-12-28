import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair } from "jose";
import { onRequest } from "../functions/api/progress.ts";
import { blank } from "../src/progress.ts";
import { cloudflare } from "./access.mjs";
let cf;
before(async () => (cf = await cloudflare()));
after(() => cf.close());
const call = (token, body, method = body ? "PUT" : "GET", env = cf.env) =>
  onRequest({
    env,
    request: new Request("https://app.test/api/progress", {
      method,
      headers: token ? { "Cf-Access-Jwt-Assertion": token } : {},
      body: body && (typeof body === "string" ? body : JSON.stringify(body)),
    }),
  });
const profile = (text) => ({ ...blank(), drafts: { free: text } });

test("only a valid Cloudflare login gets in", async () => {
  const { privateKey: key } = await generateKeyPair("RS256");
  const a = "a@test.dev";
  const bad = [
    undefined,
    "nonsense",
    await cf.sign(a, { key }),
    await cf.sign(a, { aud: "another-app" }),
    await cf.sign(a, { iss: "https://other.cloudflareaccess.com" }),
    await cf.sign(a, { exp: "-1h" }),
    await cf.sign(undefined),
  ];
  for (const token of bad) {
    assert.equal((await call(token)).status, 401);
    assert.equal(
      (await call(token, { email: a, rev: 0, data: blank() })).status,
      401,
    );
  }
  assert.equal((await call(await cf.sign(a))).status, 200);
});
test("fails closed when the login or database is not configured", async () => {
  const token = await cf.sign("a@test.dev");
  for (const key of ["DB", "ACCESS_TEAM", "ACCESS_AUD"]) {
    const env = { ...cf.env, [key]: undefined };
    assert.equal((await call(token, undefined, "GET", env)).status, 501);
  }
});
test("each person only reads and writes their own progress", async () => {
  const ann = await cf.sign("Ann@test.dev"),
    bob = await cf.sign("bob@test.dev");
  const put = (token, email, text) =>
    call(token, { email, rev: 0, data: profile(text) });
  assert.equal((await put(ann, "ann@test.dev", "ann")).status, 200);
  assert.deepEqual(await (await call(bob)).json(), {
    email: "bob@test.dev",
    rev: 0,
    data: null,
  });
  assert.equal((await put(bob, "ann@test.dev", "stolen")).status, 403);
  assert.equal((await put(bob, "bob@test.dev", "bob")).status, 200);
  assert.equal((await (await call(ann)).json()).data.drafts.free, "ann");
});
test("an out-of-date device gets the newer copy instead of replacing it", async () => {
  const email = "c@test.dev",
    token = await cf.sign(email);
  const put = (rev, text) => call(token, { email, rev, data: profile(text) });
  assert.deepEqual(await (await put(0, "one")).json(), { rev: 1 });
  assert.deepEqual(await (await put(1, "two")).json(), { rev: 2 });
  for (const rev of [0, 1]) {
    const stale = await put(rev, "old");
    assert.equal(stale.status, 409);
    const body = await stale.json();
    assert.equal(body.rev, 2);
    assert.equal(body.data.drafts.free, "two");
  }
});
test("rejects malformed and oversized saves", async () => {
  const email = "d@test.dev",
    token = await cf.sign(email);
  const status = async (body, method) =>
    (await call(token, body, method)).status;
  assert.equal(await status("{"), 400);
  assert.equal(await status("null"), 400);
  assert.equal(await status({ email, rev: 0, data: {} }), 400);
  assert.equal(await status({ email, rev: -1, data: blank() }), 400);
  assert.equal(
    await status({ email, rev: 0, data: profile("é".repeat(1_000_000)) }),
    413,
  );
  assert.equal(await status(undefined, "DELETE"), 405);
});
