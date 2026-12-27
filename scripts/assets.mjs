import { mkdir, copyFile } from "node:fs/promises";
await mkdir("public/python", { recursive: true });
for (const name of [
  "pyodide.mjs",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
]) {
  await copyFile("node_modules/pyodide/" + name, "public/python/" + name);
}
