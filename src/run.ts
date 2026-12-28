import type { Lesson } from "./course";
export type Result = {
  results: { ok: boolean; actual?: string; error?: string }[];
  output: string;
  fault?: string;
  steps?: { line: number; variables: string; returned?: string }[];
};
export function execute(
  code: string,
  lesson: Lesson | undefined,
  submit: boolean,
  onDone: (result: Result) => void,
  trace = false,
) {
  const worker = new Worker(new URL("./python.worker.ts", import.meta.url), {
    type: "module",
  });
  let timer = setTimeout(
    () =>
      fail("Python took too long to load. Check your connection and retry."),
    45000,
  );
  const stop = () => {
    clearTimeout(timer);
    worker.terminate();
  };
  function fail(fault: string) {
    stop();
    onDone({ fault, results: [], output: "" });
  }
  worker.onerror = (e) =>
    fail(e.message || "Could not start Python. Reload and retry.");
  worker.onmessage = ({ data }) => {
    if (data.fault) return fail(data.fault);
    if (data.ready) {
      clearTimeout(timer);
      timer = setTimeout(
        () =>
          fail(
            "Stopped after 5 seconds. Check for an endless loop or a missing base case.",
          ),
        5000,
      );
      const count = trace ? 1 : submit ? undefined : 2;
      worker.postMessage({
        code,
        trace,
        free: !lesson,
        linked: lesson?.stage === 13,
        chain: !!lesson?.returnsChain,
        cases: lesson?.cases.slice(0, count) ?? [[]],
        answers: lesson?.answers.slice(0, count) ?? [],
      });
    } else {
      stop();
      onDone(data);
    }
  };
  return stop;
}
