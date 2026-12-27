import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { loadPyodide } from "pyodide";

test("the browser Python runtime accepts every reference solution", async () => {
  const python = await loadPyodide();
  const read = (file) => readFileSync(file, "utf8");
  const judge = read("course/nodes.py") + "\n" + read("src/judge.py");
  let total = 0;
  for (const file of readdirSync("course").filter((name) =>
    name.endsWith(".json"),
  )) {
    const { stage, groups } = JSON.parse(read("course/" + file));
    for (const group of groups)
      for (const item of group.items) {
        const { cases, returnsChain } = group;
        python.globals.set(
          "payload",
          JSON.stringify({
            cases,
            answers: item.answers,
            code: item.source,
            linked: stage === 13,
            chain: !!returnsChain,
            free: false,
            trace: true,
          }),
        );
        const { results, steps } = JSON.parse(python.runPython(judge));
        assert.equal(results.length, cases.length, item.title);
        assert.ok(
          results.every((r) => r.ok),
          item.title + " " + JSON.stringify(results),
        );
        assert.ok(steps.length > 0, item.title);
        total++;
      }
  }
  assert.equal(total, 270);
});
