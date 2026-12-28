import { createRemoteJWKSet, jwtVerify } from "jose";

type Env = {
  DB?: {
    prepare(sql: string): {
      bind(...values: (string | number)[]): {
        first<T>(): Promise<T | null>;
      };
    };
  };
  ACCESS_TEAM?: string; // https://<team>.cloudflareaccess.com
  ACCESS_AUD?: string;
};
// D1 rows stop at 2 MB. shortcut: one row holds the whole profile, split history into its own table when someone nears this limit.
const LIMIT = 1_900_000;
let keys: ReturnType<typeof createRemoteJWKSet> | undefined;

const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function signedIn(request: Request, team: string, audience: string) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return;
  keys ??= createRemoteJWKSet(new URL("/cdn-cgi/access/certs", team));
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: team,
      audience,
      requiredClaims: ["exp"],
    });
    if (typeof payload.email === "string" && payload.email)
      return payload.email.toLowerCase();
  } catch (e: any) {
    console.warn("Access token rejected", e?.code);
  }
}
const isObject = (v: unknown) =>
  !!v && typeof v === "object" && !Array.isArray(v);
function isProfile(v: any) {
  return (
    isObject(v) &&
    v.version === 1 &&
    v.goal === 5 &&
    isObject(v.drafts) &&
    isObject(v.skills) &&
    Array.isArray(v.help) &&
    Array.isArray(v.history)
  );
}

export async function onRequest({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { DB, ACCESS_TEAM, ACCESS_AUD } = env;
  if (!DB || !ACCESS_TEAM || !ACCESS_AUD)
    return reply(501, { error: "Accounts are not set up here" });
  const email = await signedIn(request, ACCESS_TEAM, ACCESS_AUD);
  if (!email) return reply(401, { error: "Sign in first" });

  async function stored() {
    const row = await DB!
      .prepare("SELECT data, rev FROM progress WHERE email = ?")
      .bind(email!)
      .first<{ data: string; rev: number }>();
    return {
      email,
      rev: row?.rev ?? 0,
      data: row ? JSON.parse(row.data) : null,
    };
  }
  if (request.method === "GET") return reply(200, await stored());
  if (request.method !== "PUT") return reply(405, { error: "Use GET or PUT" });

  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > LIMIT)
    return reply(413, { error: "Progress is too large" });
  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: "Invalid JSON" });
  }
  if (!Number.isSafeInteger(body?.rev) || body.rev < 0 || !isProfile(body.data))
    return reply(400, { error: "Invalid progress" });
  // A tab left open by one person must not save into the next person's account.
  if (body.email !== email) return reply(403, { error: "Account changed" });

  const saved = await DB.prepare(
    `INSERT INTO progress (email, data, rev, updated) VALUES (?, ?, 1, datetime('now'))
     ON CONFLICT (email) DO UPDATE SET data = excluded.data, rev = progress.rev + 1, updated = excluded.updated
     WHERE progress.rev = ? RETURNING rev`,
  )
    .bind(email, JSON.stringify(body.data), body.rev)
    .first<{ rev: number }>();
  return saved ? reply(200, { rev: saved.rev }) : reply(409, await stored());
}
