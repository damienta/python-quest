import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  stats,
  submit,
  assist,
  shift,
  schedule,
} from "../src/progress.ts";
const q = { id: "1", skill: "loops", stage: 1, xp: 10 },
  other = { ...q, id: "2" },
  today = "2026-12-31";
const pass = (p, item = q, day = today) => submit(p, item, day, "answer", true);
test("once per task per local day and one daily bonus", () => {
  let p = pass(pass(blank()));
  assert.equal(stats(p, today).xp, 25);
  for (let i = 2; i <= 5; i++) p = pass(p, { ...q, id: String(i) });
  assert.equal(stats(p, today).xp, 175);
  assert.equal(stats(p, shift(today, 1)).streak, 1);
  assert.equal(stats(p, shift(today, 2)).streak, 0);
  assert.equal(shift(today, 1), "2027-01-01");
});
test("assistance persists across attempts, then selects another problem in the same topic", () => {
  let p = assist(blank(), q, today, true);
  p = pass(submit(p, q, today, "bad", false));
  assert.equal(p.history.at(-1).xp, 10);
  assert.equal(p.skills.loops.level, 0);
  assert.equal(schedule(p, [q, other], shift(today, 1)).queue[0], other);
  p = pass(p, other, shift(today, 1));
  assert.equal(p.skills.loops.level, 1);
  p = pass(p, q, shift(today, 2));
  assert.equal(p.skills.loops.due, shift(today, 5));
});
test("a long interview challenge completes the daily goal exactly once", () => {
  const challenge = { ...q, stage: 7, xp: 25 };
  const p = pass(blank(), challenge);
  assert.equal(stats(p, today).streak, 1);
  assert.equal(stats(p, today).xp, 90);
  assert.equal(stats(pass(p, { ...challenge, id: "4" }), today).xp, 130);
});
test("only an independent assessment skips a stage", () => {
  const boss = { ...other, boss: true };
  const next = { ...q, id: "3", stage: 2, skill: "arrays" };
  assert.equal(
    schedule(pass(blank(), boss), [q, boss, next], today).queue[0],
    next,
  );
  assert.equal(
    schedule(
      pass(assist(blank(), boss, today, true), boss),
      [q, boss, next],
      today,
    ).queue[0],
    q,
  );
});
