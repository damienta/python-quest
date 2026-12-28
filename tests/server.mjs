// The built app behind a stand-in for Cloudflare Access. The "user" cookie picks who is signed in.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { onRequest } from "../functions/api/progress.ts";
import { cloudflare } from "./access.mjs";
const { env, sign } = await cloudflare();
const types = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".wasm": "application/wasm",
};
createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname === "/api/progress") {
    const user = /user=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const r = await onRequest({
      env,
      request: new Request("http://localhost" + pathname, {
        method: req.method,
        headers: user ? { "Cf-Access-Jwt-Assertion": await sign(user) } : {},
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      }),
    });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(await r.text());
  }
  if (pathname === "/cdn-cgi/access/logout") {
    res.writeHead(200, { "Set-Cookie": "user=; Path=/; Max-Age=0" });
    return res.end("Signed out");
  }
  try {
    const path = pathname === "/" ? "/index.html" : pathname;
    const file = await readFile(new URL("../dist" + path, import.meta.url));
    res.writeHead(200, { "Content-Type": types[extname(path)] ?? "" });
    res.end(file);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4187, "127.0.0.1");
