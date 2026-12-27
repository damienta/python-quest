interface Item {
  title: string;
  prompt: string;
  starter?: string;
  source: string;
  hint: string;
  time: string;
  space: string;
  answers: unknown[];
}
interface Group {
  context?: string;
  concept: string;
  params: string;
  cases: unknown[][];
  tip: string;
  java: string;
  returnsChain?: boolean;
  items: Item[];
}
interface Stage {
  name: string;
  stage: number;
  groups: Group[];
}

export const stages = Object.values(
  import.meta.glob<Stage>("../course/*.json", {
    eager: true,
    import: "default",
  }),
).sort((a, b) => a.stage - b.stage);
export const lessons = stages.flatMap(({ stage, name, groups }) =>
  groups.flatMap(({ items, ...group }, gi) =>
    items.map((item, i) => {
      const boss = gi === groups.length - 1 && i === items.length - 1;
      const mode = boss
        ? "Boss"
        : stage > 6
          ? "Challenge"
          : ["Fill the gap", "Debug", "Write code"][i];
      const id = [stage, gi + 1, i + 1].join(".");
      return {
        ...item,
        ...group,
        name,
        stage,
        mode,
        boss,
        id,
        skill: stage + "." + gi,
        xp: boss ? 150 : item.starter ? 10 : 25,
        starter:
          item.starter ??
          "def solve(" + group.params + "):\n    # Your code here\n    pass",
        minutes: stage > 6 ? 15 : boss ? 10 : item.starter ? 3 : 5,
      };
    }),
  ),
);
export type Lesson = (typeof lessons)[number];
export const byId = new Map(lessons.map((q) => [q.id, q]));
export const pad = (n: number) => String(n).padStart(2, "0");
export function py(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(py).join(", ") + "]";
  if (v === null) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  return JSON.stringify(v);
}
