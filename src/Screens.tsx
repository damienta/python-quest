import { useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Circle,
  Play,
  Clock,
  Gem,
  Trophy,
  Download,
  LogOut,
  Upload,
  RotateCcw,
  LockKeyhole,
  Search,
  Flag,
} from "lucide-react";
import Forest from "./Forest";
import { lessons, byId, stages, pad, type Lesson } from "./course";
import { shift, dayKey } from "./progress";
import { parseBackup } from "./storage";
import type { Props } from "./props";

const weekday = ["M", "T", "W", "T", "F", "S", "S"];
const date = (day: string) => new Date(day + "T12:00:00");
const monday = (d: Date) => (d.getDay() + 6) % 7;
const pretty = (day: string) =>
  date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
function achievements({ p, info }: Props) {
  const stagesWon = lessons.filter((q) => q.boss && info.solo.has(q.id)).length;
  return [
    ["First steps", info.done.size, 1, "exercise completed"],
    [
      "List Explorer",
      lessons.filter((q) => q.stage === 2 && info.done.has(q.id)).length,
      10,
      "list exercises",
    ],
    ["Independent", info.solo.size, 10, "solved without hints"],
    ["Consistent", info.longest, 7, "days in a row"],
    [
      "Comeback",
      Number(
        p.history.some(
          (a, i) =>
            a.passed &&
            !a.assisted &&
            p.history.slice(0, i).some((x) => x.id === a.id && !x.passed),
        ),
      ),
      1,
      "retry solved independently",
    ],
    [
      "List Master",
      lessons.filter((q) => q.stage === 2 && info.solo.has(q.id)).length,
      27,
      "list tasks solved independently",
    ],
    [
      "Interview Ready",
      lessons.filter((q) => q.stage > 6 && info.solo.has(q.id)).length,
      25,
      "independent interview solves",
    ],
    ["Summit", stagesWon, 15, "independent boss wins"],
  ] as [string, number, number, string][];
}
function Badge({
  badge,
  next = false,
}: {
  badge: ReturnType<typeof achievements>[number];
  next?: boolean;
}) {
  const [title, count, max, label] = badge;
  return (
    <div className="badge">
      <div className="row">
        <span className="cup">
          {next || count >= max ? <Trophy /> : <LockKeyhole />}
        </span>
        <div>
          <small className="eyebrow">
            {count >= max ? "Unlocked" : next ? "Next badge" : "In progress"}
          </small>
          <h3>{title}</h3>
        </div>
      </div>
      <progress max={max} value={count} />
      <small>
        {Math.min(count, max)} of {max} {label}
      </small>
    </div>
  );
}
function Row({
  q,
  done,
  current = false,
  review = false,
}: {
  q: Lesson;
  done: boolean;
  current?: boolean;
  review?: boolean;
}) {
  return (
    <a
      className={"task " + (current ? "current" : done ? "done" : "")}
      href={"#" + q.id}
    >
      {done ? (
        <Check size={20} />
      ) : current ? (
        <Play size={19} fill="currentColor" />
      ) : q.boss ? (
        <Flag size={19} />
      ) : (
        <Circle size={17} />
      )}
      <span>{q.title}</span>
      <small>{review ? "Review" : done ? "Completed" : q.xp + " XP"}</small>
      {current && <ArrowRight size={17} />}
    </a>
  );
}
function status(d: string, { day, info, p }: Props) {
  return d > day
    ? "future"
    : info.days[d] >= p.goal
      ? "hit"
      : p.history.some((a) => a.day === d)
        ? "partial"
        : "miss";
}
export function Today(props: Props) {
  const { p, day, plan } = props;
  const q = plan.queue[0] ?? lessons[0];
  const complete = props.info.days[day] >= p.goal;
  const week = shift(day, -monday(date(day)));
  const badges = achievements(props);
  const badge = badges.find(([, n, t]) => n < t) ?? badges.at(-1)!;
  const session = [
    ...plan.completed.map((id) => byId.get(id)!),
    ...plan.queue,
  ].slice(0, p.goal);
  const big = session.findIndex((item) => item.stage > 6 || item.boss);
  const list = big < 0 ? session : session.slice(0, big + 1);
  return (
    <div className="panel home">
      <div className="hero">
        <Forest />
        <div className="heroCopy">
          <div className="eyebrow">
            {complete
              ? "Daily goal reached"
              : "Stage " + pad(q.stage) + "  /  " + q.name}
          </div>
          <h1>{complete ? "Session complete" : q.title}</h1>
          {complete ? (
            <p>+50 XP earned. Keep going or come back tomorrow.</p>
          ) : (
            <div className="meta">
              <Clock size={16} />
              {q.minutes} min <i /> <Gem size={16} />
              {props.info.done.has(q.id) ? 20 : q.xp} XP
            </div>
          )}
          <a className="primary" href={"#" + q.id}>
            {complete
              ? "Extra practice"
              : p.history.length || p.drafts[q.id]
                ? "Continue"
                : "Start practice"}{" "}
            <ArrowRight size={18} />
          </a>
        </div>
      </div>
      <div className="columns">
        <section>
          <div className="split">
            <h2>Today’s session</h2>
            <small>
              {Math.min(plan.completed.length, list.length)} / {list.length}
            </small>
          </div>
          {list.map((item) => (
            <Row
              key={item.id}
              q={item}
              done={plan.completed.includes(item.id)}
              current={!complete && q === item}
              review={
                !plan.completed.includes(item.id) &&
                plan.reviews.some((r) => r.q === item && r.due <= day)
              }
            />
          ))}
        </section>
        <section>
          <div className="split">
            <h2>This week</h2>
            <a className="link" href="#progress">
              View all <ChevronRight size={16} />
            </a>
          </div>
          <div className="week">
            {weekday.map((name, i) => {
              const d = shift(week, i);
              return (
                <div key={i}>
                  <small>{name}</small>
                  <span
                    className={status(d, props) + (d === day ? " now" : "")}
                    title={pretty(d)}
                  >
                    {status(d, props) === "hit" ? (
                      <Check size={17} />
                    ) : (
                      Number(d.slice(-2))
                    )}
                  </span>
                </div>
              );
            })}
          </div>
          <Badge badge={badge} next />
        </section>
      </div>
    </div>
  );
}
export function Browse({
  roadmap,
  info,
  plan,
  p,
}: Props & { roadmap: boolean }) {
  const [filter, setFilter] = useState(0);
  const [query, search] = useState("");
  const [todo, only] = useState(false);
  return (
    <>
      <div className="heading">
        <div className="eyebrow">
          {info.done.size} / {lessons.length} solved
        </div>
        <h1>{roadmap ? "Course roadmap" : "Practice library"}</h1>
        <p>
          {roadmap
            ? "Pass a boss independently to skip ahead. Every exercise stays available."
            : "Choose a topic or search for a challenge. Retry any task from a blank starter."}
        </p>
      </div>
      {!roadmap && (
        <div className="filters">
          <label className="search">
            <Search size={18} />
            <input
              placeholder="Search exercises"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Stage"
            value={filter}
            onChange={(e) => setFilter(+e.target.value)}
          >
            <option value={0}>All stages</option>
            {stages.map((s) => (
              <option key={s.stage} value={s.stage}>
                {s.name}
              </option>
            ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={todo}
              onChange={(e) => only(e.target.checked)}
            />{" "}
            Unsolved
          </label>
        </div>
      )}
      <div className="stages">
        {stages
          .filter((s) => !filter || s.stage === filter)
          .map((s) => {
            const all = lessons.filter((q) => q.stage === s.stage);
            const boss = all.at(-1)!;
            const coverage = new Set(
              all.filter((q) => info.solo.has(q.id)).map((q) => q.skill),
            ).size;
            const ready =
              coverage === s.groups.length && plan.passed.has(s.stage);
            const done = all.filter((q) => info.done.has(q.id)).length;
            const show = all.filter(
              (q) =>
                (!todo || !info.done.has(q.id)) &&
                [q.concept, q.name, q.title, q.prompt]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.toLowerCase()),
            );
            if (!show.length) return null;
            return (
              <details
                key={s.stage}
                className="panel stage"
                open={!roadmap || s.stage === plan.queue[0]?.stage}
              >
                <summary>
                  <b className="number">{pad(s.stage)}</b>
                  <h2>{s.name}</h2>
                  <span className="muted">
                    {plan.passed.has(s.stage)
                      ? "Passed"
                      : done + " / " + all.length}
                  </span>
                  <ChevronRight size={18} />
                </summary>
                <div className="inside">
                  {roadmap &&
                    s.stage >= 7 &&
                    (ready ? (
                      <p className="green">
                        You’ve solved every topic and the boss independently.
                        Try an unfamiliar LeetCode problem on{" "}
                        {s.name.toLowerCase()}.
                      </p>
                    ) : (
                      <p>
                        {coverage} / {s.groups.length} topics solved
                        independently. Try one question per topic and the boss
                        without hints to check your readiness for LeetCode.
                      </p>
                    ))}
                  {roadmap && (
                    <a href={"#" + boss.id} className="link">
                      <Flag size={16} /> Take stage assessment{" "}
                      <ArrowRight size={16} />
                    </a>
                  )}
                  {s.groups.map((g, i) => {
                    const qs = show.filter((q) => q.concept === g.concept);
                    if (!qs.length) return null;
                    const level = p.skills[s.stage + "." + i]?.level ?? 0;
                    return (
                      <div key={g.concept} className="group">
                        <div className="split">
                          <h3>{g.concept}</h3>
                          <small>
                            {level ? level + "/5 mastery" : "New or revisiting"}
                          </small>
                        </div>
                        {qs.map((q) => (
                          <Row key={q.id} q={q} done={info.done.has(q.id)} />
                        ))}
                      </div>
                    );
                  })}
                </div>
              </details>
            );
          })}
      </div>
    </>
  );
}
export function Review({ day, plan }: Props) {
  return (
    <>
      <div className="heading">
        <div className="eyebrow">Spaced practice</div>
        <h1>Review queue</h1>
        <p>
          Independent solves move reviews out to 1, 3, 7, 14 and 30 days. Hints
          bring a variation back tomorrow.
        </p>
      </div>
      <div className="panel padded">
        {!plan.reviews.length && (
          <p>
            Submit your first exercise to start scheduling reviews.{" "}
            <a className="link" href="#today">
              Start now
            </a>
          </p>
        )}
        {plan.reviews.map(({ q, level, reason, due }) => (
          <a className="review" key={q.skill} href={"#" + q.id}>
            <RotateCcw size={18} />
            <div>
              <h3>{q.concept}</h3>
              <small>
                {reason} · {level}/5 mastery
              </small>
              <div>{q.title}</div>
            </div>
            <span className={due <= day ? "green" : ""}>
              {due <= day ? "Due now" : pretty(due)}
            </span>
            <ChevronRight size={17} />
          </a>
        ))}
      </div>
    </>
  );
}
export function Progress(props: Props) {
  const { p, info, day, set, account } = props;
  const [selected, pick] = useState(day);
  const [month, move] = useState(day.slice(0, 7) + "-01");
  const start = date(month);
  const count = new Date(
    start.getFullYear(),
    start.getMonth() + 1,
    0,
  ).getDate();
  const events = p.history.filter((a) => a.day === selected);
  const [message, tell] = useState("");
  function change(n: number) {
    start.setMonth(start.getMonth() + n);
    move(dayKey(start));
    pick(dayKey(start));
  }
  function backup() {
    const link = document.createElement("a");
    link.download = "pyquest-" + day + ".json";
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(p)], { type: "application/json" }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <>
      <div className="heading split">
        <div>
          <div className="eyebrow">
            Level {1 + Math.floor(info.xp / 500)} · {info.xp} XP
          </div>
          <h1>Your progress</h1>
        </div>
        <div className="levelMeter">
          <small>{info.xp % 500} / 500 XP to next level</small>
          <progress value={info.xp % 500} max={500} />
        </div>
      </div>
      <div className="columns panel">
        <section>
          <div className="split">
            <button aria-label="Previous month" onClick={() => change(-1)}>
              <ChevronLeft />
            </button>
            <h2>
              {start.toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              aria-label="Next month"
              disabled={month.slice(0, 7) === day.slice(0, 7)}
              onClick={() => change(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="calendar">
            {weekday.map((l, i) => (
              <small key={i}>{l}</small>
            ))}
            {Array.from({ length: monday(start) }, (_, i) => (
              <i key={"empty" + i} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const d = shift(month, i);
              return (
                <button
                  className={status(d, props) + (d === selected ? " now" : "")}
                  key={d}
                  disabled={d > day}
                  aria-label={pretty(d) + " " + status(d, props)}
                  onClick={() => pick(d)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="legend">
            <span>Complete</span>
            <span>Partial</span>
            <span>Missed</span>
          </div>
        </section>
        <section>
          <div className="split">
            <h2>{pretty(selected)}</h2>
            <small>{events.reduce((sum, a) => sum + a.xp, 0)} XP</small>
          </div>
          {!events.length && <p>No submissions this day.</p>}
          {events
            .slice()
            .reverse()
            .map((a, i) => (
              <details key={i} className="attempt">
                <summary>
                  {byId.get(a.id)?.title} · {a.passed ? "Passed" : "Retry"} · +
                  {a.xp} XP
                </summary>
                <pre>{a.code}</pre>
              </details>
            ))}
          <div className="divider">
            <h3>
              {info.streak} day streak · Best {info.longest}
            </h3>
            <small>
              Pass {p.goal} different drills, one boss or one interview
              challenge for a 50 XP daily bonus.
            </small>
          </div>
        </section>
      </div>
      <h2 className="sub">Achievements</h2>
      <div className="badges">
        {achievements(props).map((b) => (
          <Badge key={b[0]} badge={b} />
        ))}
      </div>
      {account && (
        <div className="backup">
          <p>
            Signed in as <b>{account.email}</b>
            <br />
            <small>
              {account.status === "saved"
                ? "Saved to your account"
                : account.status === "saving"
                  ? "Saving…"
                  : "Not saved online yet"}
            </small>
          </p>
          <button onClick={account.signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
      <div className="backup">
        <p>
          {account
            ? "Your progress follows your account. Export a backup to keep your own copy."
            : "Saved in this browser. Export your progress before changing devices."}
        </p>
        <button onClick={backup}>
          <Download size={16} /> Export
        </button>
        <label className="button">
          <Upload size={16} /> Import
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                const data = parseBackup(await f.text());
                if (
                  confirm("Replace your current progress with this backup?")
                ) {
                  set(data);
                  tell("Backup imported.");
                }
              } catch {
                tell("Invalid PyQuest backup. Current progress unchanged.");
              }
            }}
          />
        </label>
      </div>
      <p role="status">{message}</p>
    </>
  );
}
