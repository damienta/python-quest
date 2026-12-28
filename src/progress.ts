import type { Lesson } from "./course";
export type Attempt = {
  day: string;
  id: string;
  code: string;
  passed: boolean;
  assisted: boolean;
  xp: number;
  review: boolean;
  milestone: boolean;
};
export type Review = { due: string; id: string; level: number; reason: string };
export type Profile = {
  version: 1;
  drafts: Record<string, string>;
  help: string[];
  history: Attempt[];
  skills: Record<string, Review>;
  goal: number;
};
export function blank(): Profile {
  return { version: 1, drafts: {}, help: [], history: [], skills: {}, goal: 5 };
}
export function dayKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export const wins = (p: Profile, day: string) =>
  p.history.filter((a) => a.day === day && a.passed && a.xp > 0);
export function stats(p: Profile, today: string) {
  const days: Record<string, number> = {};
  let xp = 0;
  const done = new Set<string>(),
    solo = new Set<string>();
  for (const a of p.history) {
    xp += a.xp;
    if (a.passed) {
      done.add(a.id);
      if (!a.assisted) solo.add(a.id);
    }
    if (a.xp) days[a.day] = (days[a.day] ?? 0) + (a.milestone ? p.goal : 1);
  }
  let streak = 0,
    longest = 0,
    run = 0,
    previous = "";
  for (const date of Object.keys(days).sort()) {
    if (days[date] < p.goal) continue;
    run = previous === shift(date, -1) ? run + 1 : 1;
    previous = date;
    longest = Math.max(longest, run);
  }
  if (previous === today || previous === shift(today, -1)) streak = run;
  return { days, xp, done, solo, streak, longest };
}
const intervals = [1, 3, 7, 14, 30];
export function assist(
  p: Profile,
  q: Lesson,
  day: string,
  solution: boolean,
): Profile {
  const prev = p.skills[q.skill];
  const reason =
    solution || prev?.reason === "Solution viewed"
      ? "Solution viewed"
      : "Hint used";
  return {
    ...p,
    help: [...new Set([...p.help, q.id])],
    skills: {
      ...p.skills,
      [q.skill]: { id: q.id, level: 0, due: shift(day, 1), reason },
    },
  };
}
export function submit(
  p: Profile,
  q: Lesson,
  day: string,
  code: string,
  passed: boolean,
): Profile {
  const prior = p.history.filter((a) => a.id === q.id);
  const solved = prior.some((a) => a.passed);
  const today = wins(p, day);
  const duplicate = today.some((a) => a.id === q.id);
  const assisted =
    p.help.includes(q.id) || prior.some((a) => a.assisted && a.day === day);
  const milestone = q.stage > 6 || q.boss === true;
  const previous = p.skills[q.skill];
  const review = !!previous && previous.due <= day;
  const failed = prior.some((a) => a.day === day && !a.passed);
  let xp = 0;
  if (passed && !duplicate) {
    xp = solved ? 20 : q.xp + (!assisted && !prior.length ? 15 : 0);
    if (
      today.length < p.goal &&
      !today.some((a) => a.milestone) &&
      (milestone || today.length + 1 === p.goal)
    )
      xp += 50;
  }
  const record = {
    day,
    id: q.id,
    code,
    passed,
    assisted,
    xp,
    review,
    milestone,
  };
  let next = previous;
  if (!passed) {
    next = { id: q.id, due: day, reason: "Try again", level: 0 };
  } else if (
    !duplicate &&
    (!previous || review || assisted || failed || previous.level > 0)
  ) {
    const level =
      assisted || failed
        ? 0
        : review
          ? Math.min(previous.level + 1, intervals.length)
          : Math.max(1, previous?.level ?? 0);
    next = {
      id: q.id,
      due: shift(day, intervals[Math.max(0, level - 1)]),
      level,
      reason: assisted
        ? "Solved with help"
        : failed
          ? "Needed a retry"
          : "Independent solve",
    };
  }
  return {
    ...p,
    history: [...p.history, record],
    help: passed ? p.help.filter((id) => id !== q.id) : p.help,
    skills: next ? { ...p.skills, [q.skill]: next } : p.skills,
  };
}
export function schedule(p: Profile, all: Lesson[], day: string) {
  const { done, solo } = stats(p, day);
  const passed = new Set(
    all.filter((q) => q.boss && solo.has(q.id)).map((q) => q.stage),
  );
  const todaysWins = wins(p, day);
  const completed = todaysWins.map((w) => w.id);
  const reviewSlots = Math.max(
    0,
    2 - todaysWins.filter((w) => w.review).length,
  );
  const reviews = Object.entries(p.skills)
    .sort(([, a], [, b]) => a.due.localeCompare(b.due) || a.level - b.level)
    .map(([skill, r]) => {
      const choices = all.filter((q) => q.skill === skill);
      const last = choices.findIndex((q) => q.id === r.id);
      const q =
        r.reason === "Try again"
          ? choices[last]
          : choices[(last + 1) % choices.length];
      return { ...r, q };
    });
  const due = reviews.filter((r) => r.due <= day).map((r) => r.q);
  const fresh = all.filter((q) => !done.has(q.id) && !passed.has(q.stage));
  const ordered = [
    ...due.slice(0, reviewSlots),
    ...fresh,
    ...due,
    ...reviews.map((r) => r.q),
    ...all,
  ];
  const queue = [
    ...new Map(
      ordered.filter((q) => !completed.includes(q.id)).map((q) => [q.id, q]),
    ).values(),
  ];
  return { completed, queue, passed, reviews };
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
function mergeKeys<T>(
  base: Record<string, T>,
  mine: Record<string, T>,
  theirs: Record<string, T>,
) {
  const out = { ...theirs };
  for (const key of Object.keys({ ...base, ...mine })) {
    if (same(base[key], mine[key])) continue;
    if (key in mine) out[key] = mine[key];
    else delete out[key];
  }
  return out;
}
// Reapplies what changed here since the last sync on top of the newer account copy.
export function merge(base: Profile, mine: Profile, theirs: Profile): Profile {
  if (mine === base) return theirs;
  const n = base.history.length;
  // An imported backup replaces history, so it replaces the account copy too.
  if (!base.history.every((a, i) => same(a, mine.history[i]))) return mine;
  // A save can land even when its reply is lost. Skip attempts already there.
  let from = n;
  while (
    from < mine.history.length &&
    same(mine.history[from], theirs.history[from])
  )
    from++;
  return {
    ...theirs,
    drafts: mergeKeys(base.drafts, mine.drafts, theirs.drafts),
    skills: mergeKeys(base.skills, mine.skills, theirs.skills),
    help: [
      ...theirs.help.filter(
        (id) => mine.help.includes(id) || !base.help.includes(id),
      ),
      ...mine.help.filter(
        (id) => !base.help.includes(id) && !theirs.help.includes(id),
      ),
    ],
    history: [...theirs.history, ...mine.history.slice(from)],
  };
}
// Progress made before signing in. The account wins where both have an entry.
export function adopt(account: Profile, older: Profile): Profile {
  return {
    ...merge(blank(), account, older),
    history: [...account.history, ...older.history],
  };
}
