// Stands in for Cloudflare: signs real tokens, serves the public keys and runs schema.sql in SQLite.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
export async function cloudflare() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "test", alg: "RS256" };
  const certs = createServer((_, res) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise((done) => certs.listen(0, "127.0.0.1", done));
  const team = "http://127.0.0.1:" + certs.address().port;
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const DB = {
    prepare: (sql) => ({
      bind: (...values) => ({
        first: async () => db.prepare(sql).get(...values) ?? null,
      }),
    }),
  };
  const sign = (
    email,
    { aud = "pyquest", iss = team, exp = "1h", key = privateKey } = {},
  ) =>
    new SignJWT({ email })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuer(iss)
      .setAudience(aud)
      .setIssuedAt()
      .setExpirationTime(exp)
      .sign(key);
  return {
    env: { DB, ACCESS_TEAM: team, ACCESS_AUD: "pyquest" },
    sign,
    close: () => certs.close(),
  };
}
