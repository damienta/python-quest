import { lazy, Suspense, useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Code2,
  Lightbulb,
  Play,
  RotateCcw,
  Send,
  Square,
  X,
} from "lucide-react";
import { lessons, pad, py, type Lesson } from "./course";
import { execute, type Result } from "./run";
import { assist, dayKey, submit } from "./progress";
import type { Props } from "./props";
import nodes from "../course/nodes.py?raw";
const Editor = lazy(() => import("./Editor"));
const sample = "values = [3, 1, 4, 1, 5]\nprint(sorted(values))\n";
function examples(q: Lesson) {
  return q.cases.slice(0, 2).map((args, i) => (
    <div className="example" key={i}>
      <code>solve({args.map(py).join(", ")})</code>
      <ArrowRight size={15} />
      <code>{py(q.answers[i])}</code>
    </div>
  ));
}
function Costs({ q }: { q: Lesson }) {
  const size =
    q.stage === 14
      ? "For trees, n counts array positions and h is tree height. For graphs, V counts vertices and E counts edges."
      : q.concept === "Frequency signatures"
        ? "n counts words and k is the longest word length."
        : q.concept === "Coin totals"
          ? "n counts coin types and m is the target amount."
          : "n is the input size or numeric bound. For two inputs, m is the second size. k denotes the window or distinct-value limit.";
  return (
    <details className="costs">
      <summary>
        Time O({q.time}) · Space O({q.space})
      </summary>
      <p>
        Time estimates how the work grows. Space counts extra storage, including
        newly built results. {size}
      </p>
      <p>
        These estimates treat arithmetic and average dictionary lookups as
        constant cost.
      </p>
    </details>
  );
}
function Walkthrough({ q }: { q: Lesson }) {
  const [data, show] = useState<Result>();
  const [busy, working] = useState(false);
  const [index, select] = useState(0);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);
  const steps = data?.steps ?? [];
  const step = steps[index];
  if (!step)
    return (
      <>
        <button
          disabled={busy}
          onClick={() => {
            working(true);
            cancel.current = execute(
              q.source,
              q,
              false,
              (r) => {
                show(r);
                working(false);
              },
              true,
            );
          }}
        >
          {busy ? "Tracing…" : "Walk through example"}
        </button>
        {data && <p>{data.fault ?? "Trace unavailable for this example."}</p>}
      </>
    );
  return (
    <div className="walk">
      <small>
        Line {step.line} ·{" "}
        {step.returned === undefined ? "Before execution" : "Return value"}
      </small>
      <pre>{q.source.split("\n")[step.line - 1].trim()}</pre>
      <code>{step.returned ?? step.variables}</code>
      <div className="split">
        <button disabled={!index} onClick={() => select(index - 1)}>
          Back
        </button>
        <small>
          {index + 1} / {steps.length}
        </small>
        <button
          disabled={index === steps.length - 1}
          onClick={() => select(index + 1)}
        >
          Step
        </button>
      </div>
      {steps.length === 100 && <small>Showing up to 100 steps.</small>}
    </div>
  );
}
function Cases({ q, result }: { q: Lesson; result: Result }) {
  const [choice, select] = useState(
    Math.max(
      0,
      result.results.findIndex((r) => !r.ok),
    ),
  );
  const item = result.results[choice];
  if (!item) return null;
  return (
    <>
      <div className="cases">
        {result.results.map((r, i) => (
          <button
            key={i}
            className={
              (r.ok ? "green" : "bad") + (choice === i ? " selected" : "")
            }
            onClick={() => select(i)}
          >
            {r.ok ? <Check size={15} /> : <X size={15} />}{" "}
            {i >= 2 ? "Hidden " : "Case "}
            {i + 1}
          </button>
        ))}
      </div>
      {item.error ? (
        <pre className="bad">{item.error}</pre>
      ) : (
        <div className="values">
          {[
            ["Input", q.cases[choice].map(py).join(", ")],
            ["Expected", py(q.answers[choice])],
            ["Yours", item.actual],
          ].map(([name, v]) => (
            <div key={name}>
              <small>{name}</small>
              <code>{v}</code>
            </div>
          ))}
        </div>
      )}
      {!item.ok && item.actual === "None" && (
        <p>
          Your function returned None. Did you print a value instead of
          returning it?
        </p>
      )}
    </>
  );
}
export default function Practice({
  q,
  p,
  plan,
  info,
  set,
  day,
}: Props & { q?: Lesson }) {
  const id = q?.id ?? "free";
  const starter = q?.starter ?? sample;
  // Completed drafts are cleared for the next visit, not the current editor.
  const [code, updateCode] = useState(p.drafts[id] ?? starter);
  const [tab, choose] = useState("Examples");
  const [hint, reveal] = useState(0);
  const [result, show] = useState<Result>();
  const [busy, working] = useState(false);
  const [sent, mark] = useState(false);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);
  function edit(s: string) {
    if (busy) {
      cancel.current();
      working(false);
    }
    updateCode(s);
    set((prev) => ({ ...prev, drafts: { ...prev.drafts, [id]: s } }));
    show(undefined);
  }
  function run(send: boolean) {
    if (busy) return;
    working(true);
    show(undefined);
    mark(send);
    cancel.current = execute(code, q, send, (r) => {
      working(false);
      show(r);
      if (q && send && !r.fault) {
        const ok =
          r.results.length === q.cases.length && r.results.every((x) => x.ok);
        set((prev) => {
          const updated = submit(prev, q, dayKey(), code, ok);
          if (ok) {
            updated.drafts = { ...prev.drafts };
            delete updated.drafts[id];
          }
          return updated;
        });
      }
    });
  }
  function open(name: string) {
    choose(name);
    if (!q) return;
    if (name === "Hint") reveal(Math.max(1, hint));
    if (name === "Hint" || name === "Solution")
      set((prev) => assist(prev, q, day, name === "Solution"));
  }
  const passed =
    result &&
    sent &&
    q &&
    !result.fault &&
    result.results.length === q.cases.length &&
    result.results.every((r) => r.ok);
  const idx = q ? lessons.indexOf(q) : -1;
  const next =
    plan.queue.find((item) => item !== q) ?? lessons[idx + 1] ?? lessons[0];
  const latest = p.history.at(-1);
  return (
    <div className={"panel workspace " + (!q ? "free" : "")}>
      {q && (
        <section className="prompt">
          <a className="link" href="#roadmap">
            <ChevronLeft size={16} />
            Stage {pad(q.stage)} / {q.name}
          </a>
          <h1>{q.title}</h1>
          <small className="green">
            {q.mode} · {info.done.has(q.id) ? 20 : q.xp} XP · {q.minutes} min
          </small>
          <p>{q.prompt}</p>
          {q.context && <p>{q.context}</p>}
          {q.mode === "Fill the gap" && (
            <p>
              Replace <code>____</code> with the missing Python.
            </p>
          )}
          {q.mode === "Debug" && (
            <p>Run the starter, find the bug and fix it.</p>
          )}
          {q.boss && <p>Pass without help to skip the rest of this stage.</p>}
          {q.stage === 13 && (
            <details>
              <summary>Node reference</summary>
              <pre>{nodes.split("def chain")[0]}</pre>
              <p>
                The runner builds the chain from each list.{" "}
                {q.returnsChain
                  ? "Return the head node."
                  : "Return the requested value."}
              </p>
            </details>
          )}
          {q.stage < 7 && (
            <div className="tip">
              <h3>{q.concept}</h3>
              {q.tip}
            </div>
          )}
          <div className="tabs">
            {["Examples", "Hint", "Solution", "Java"].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => open(t)}>
                {t}
              </button>
            ))}
          </div>
          {tab === "Examples" && examples(q)}
          {tab === "Java" && <p>{q.java}</p>}
          {tab === "Hint" && (
            <>
              <h3>
                <Lightbulb size={16} /> Think it through
              </h3>
              <p>{q.stage > 6 ? q.tip : q.hint}</p>
              {hint >= 2 && (
                <p>
                  {q.stage > 6
                    ? q.hint
                    : "Start with the first example. " +
                      q.params
                        .split(", ")
                        .map((k, i) => k + " = " + py(q.cases[0][i]))
                        .join(", ") +
                      ". Aim to return " +
                      py(q.answers[0]) +
                      "."}
                </p>
              )}
              {hint >= 3 && (
                <pre>
                  {q.source
                    .split("\n")
                    .slice(1)
                    .map((line) =>
                      line
                        .replace(/return .+/, "return ____")
                        .replace(/= .+/, "= ____"),
                    )
                    .join("\n")}
                </pre>
              )}
              {hint < 3 && (
                <button onClick={() => reveal(hint + 1)}>
                  {hint === 1 ? "Another hint" : "Show outline"}
                </button>
              )}
            </>
          )}
          {tab === "Solution" && (
            <>
              <pre>{q.source}</pre>
              <p>{q.hint}</p>
              <Costs q={q} />
              <Walkthrough q={q} />
              <p>
                Try again from memory. A related question will come back
                tomorrow.
              </p>
            </>
          )}
          <div className="footnote">
            Hints and solutions count as assisted practice. Run checks two
            examples. Submit checks all {q.cases.length} cases.
          </div>
        </section>
      )}
      <div className="work">
        <div className="edbar">
          <span>
            <Code2 size={18} />
            {q ? "solution.py" : "playground.py"}
          </span>
          <span>
            Python 3{" "}
            <button
              title="Reset code"
              aria-label="Reset code"
              onClick={() => {
                if (confirm("Reset the editor to the starter code?"))
                  edit(starter);
              }}
            >
              <RotateCcw size={16} />
            </button>
          </span>
        </div>
        <Suspense fallback={<div className="editor">Loading editor…</div>}>
          <Editor
            value={code}
            change={(s) => {
              if (s !== code) edit(s);
            }}
            run={() => run(false)}
          />
        </Suspense>
        <div className="runbar">
          <small>Ctrl + Enter to run</small>
          {busy ? (
            <button
              onClick={() => {
                cancel.current();
                working(false);
              }}
            >
              <Square size={14} /> Stop
            </button>
          ) : (
            <>
              <button className={q ? "" : "primary"} onClick={() => run(false)}>
                <Play size={15} /> Run
              </button>
              {q &&
                (passed ? (
                  <a className="primary" href={"#" + next.id}>
                    Next <ArrowRight size={16} />
                  </a>
                ) : (
                  <button className="primary" onClick={() => run(true)}>
                    <Send size={15} />
                    Submit
                  </button>
                ))}
            </>
          )}
        </div>
        <div className="console" aria-live="polite">
          <div className="split">
            <h3>{q ? "Test results" : "Console"}</h3>
            {result && q && !result.fault && (
              <small
                className={result.results.every((r) => r.ok) ? "green" : "bad"}
              >
                {result.results.filter((r) => r.ok).length} of{" "}
                {sent ? q.cases.length : 2} passed
              </small>
            )}
          </div>
          {busy ? (
            <p className="green">Running Python…</p>
          ) : !result ? (
            <p>
              {q
                ? "Run your code to check the examples."
                : "Use print() to see values here. Each run starts fresh."}
            </p>
          ) : result.fault ? (
            <p className="bad">{result.fault}</p>
          ) : (
            <>
              {passed && (
                <div className="success">
                  <Check size={18} />
                  Passed · +{latest?.xp} XP{" "}
                  {latest?.assisted
                    ? "· Assisted"
                    : q?.boss
                      ? "· Stage passed"
                      : "· Independent"}
                  {info.days[day] >= p.goal ? " · Daily goal reached" : ""}
                </div>
              )}
              {q ? (
                <Cases q={q} result={result} />
              ) : result.results[0]?.error ? (
                <pre className="bad">{result.results[0].error}</pre>
              ) : (
                !result.output && <p>Finished with no printed output.</p>
              )}
              {result.output && <pre>{result.output}</pre>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
