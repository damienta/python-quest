import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import { Flame, Box, Menu, X } from "lucide-react";
import { lessons, byId } from "./course";
import {
  adopt,
  blank,
  dayKey,
  stats,
  schedule,
  type Profile,
} from "./progress";
import { load, save, retireLocal } from "./storage";
import { connect, type Account, type Status } from "./sync";
import { Today, Progress, Browse, Review } from "./Screens";
import Practice from "./Practice";
import "./style.css";

const links = [
  "Today",
  "Roadmap",
  "Practice",
  "Review",
  "Playground",
  "Progress",
];
function locationKey() {
  return location.hash.slice(1) || "today";
}
const problems: Partial<Record<Status, string>> = {
  offline:
    "Can't reach your account. Changes stay in this browser and save online once you're connected.",
  signedout:
    "You're signed out. Changes stay in this browser until you're back.",
  full: "Your progress is too large to save online. Export a backup from Progress.",
};
function App({
  initial,
  local,
  account,
  older,
}: {
  initial: Profile;
  local: boolean;
  account?: Account;
  older?: Profile;
}) {
  const [p, set] = useState(initial);
  const [lost, setLost] = useState(!local);
  const [day, setDay] = useState(dayKey());
  const [route, navigate] = useState(locationKey);
  const [menu, toggle] = useState(false);
  const [status, setStatus] = useState<Status>("saved");
  const [offer, setOffer] = useState(older);
  const [draft, reopen] = useState(0);
  const onScreen = useRef("");
  onScreen.current = route === "playground" ? "free" : route;
  useEffect(() => {
    function change() {
      navigate(locationKey());
      toggle(false);
      window.scrollTo(0, 0);
      setDay(dayKey());
    }
    const t = setInterval(() => setDay(dayKey()), 15000);
    window.addEventListener("hashchange", change);
    window.addEventListener("focus", changeDay);
    function changeDay() {
      setDay(dayKey());
    }
    return () => {
      clearInterval(t);
      window.removeEventListener("hashchange", change);
      window.removeEventListener("focus", changeDay);
    };
  }, []);
  useEffect(
    () =>
      account?.start(
        set,
        (next) =>
          // Keep a warning up until a save works again.
          setStatus((now) => (next === "saving" && problems[now] ? now : next)),
        // The editor holds its own text, so reopen it if that draft changed elsewhere.
        (drafts) => drafts.includes(onScreen.current) && reopen((n) => n + 1),
      ),
    [account],
  );
  useEffect(() => {
    if (account)
      account
        .change(p)
        .then(() => setLost(false))
        .catch(() => setLost(true));
    else if (local)
      save(p)
        .then(() => setLost(false))
        .catch(() => setLost(true));
  }, [p, local, account]);
  const q = byId.get(route);
  const active = q ? "practice" : route;
  const info = stats(p, day),
    plan = schedule(p, lessons, day);
  const due = plan.reviews.filter((r) => r.due <= day).length;
  const props = {
    p,
    day,
    set,
    info,
    plan,
    account: account && {
      email: account.email,
      status,
      signOut: () =>
        account.flush().then(() => location.assign("/cdn-cgi/access/logout")),
    },
  };
  function addOlder(progress: Profile) {
    set((now) => adopt(now, progress));
    setOffer(undefined);
    retireLocal(progress).catch(() => {});
  }
  return (
    <>
      <header>
        <div className="nav">
          <a href="#today" className="brand" onClick={() => toggle(false)}>
            <Box size={26} strokeWidth={2.6} />
            PyQuest
          </a>
          <nav className={menu ? "open" : ""}>
            {links.map((link) => (
              <a
                onClick={() => toggle(false)}
                key={link}
                href={"#" + link.toLowerCase()}
                aria-current={
                  active === link.toLowerCase() ? "page" : undefined
                }
              >
                {link}
                {link === "Review" && due > 0 && (
                  <b className="bubble">{due}</b>
                )}
              </a>
            ))}
          </nav>
          <div className="right">
            <span title="Current streak">
              <Flame size={20} fill="#ffac60" />
              {info.streak}
            </span>
            <a className="level" href="#progress">
              Lv. {1 + Math.floor(info.xp / 500)}
            </a>
            {account && (
              <a
                className="avatar"
                href="#progress"
                title={account.email}
                aria-label={"Signed in as " + account.email}
              >
                {account.email[0].toUpperCase()}
              </a>
            )}
            <button
              className="mobile"
              aria-label="Navigation"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className={q || route === "playground" ? "wide" : ""}>
        {problems[status] && (
          <p role="alert" className="error">
            {problems[status]}{" "}
            {status === "signedout" && (
              <button onClick={() => location.reload()}>Sign in</button>
            )}
          </p>
        )}
        {offer && (
          <div className="panel offer">
            <p>
              This browser has progress from before you signed in. Add it to{" "}
              {account?.email}?
            </p>
            <button onClick={() => addOlder(offer)}>Add progress</button>
            <button onClick={() => setOffer(undefined)}>Not now</button>
          </div>
        )}
        {lost && (!account || problems[status]) && (
          <p role="alert" className="error">
            Browser storage unavailable. Export a backup from Progress before
            closing.
          </p>
        )}
        {q || route === "playground" ? (
          <Practice key={route + "/" + draft} q={q} {...props} />
        ) : route === "practice" || route === "roadmap" ? (
          <Browse key={route} roadmap={route === "roadmap"} {...props} />
        ) : route === "review" ? (
          <Review {...props} />
        ) : route === "progress" ? (
          <Progress {...props} />
        ) : (
          <Today {...props} />
        )}
      </main>
    </>
  );
}
const root = createRoot(document.querySelector("#root")!);
async function open() {
  const account = await connect();
  let local = true;
  const older = await load().catch(() => {
    local = false;
    return blank();
  });
  if (!account) return root.render(<App initial={older} local={local} />);
  const used = older.history.length || Object.keys(older.drafts).length;
  root.render(
    <App
      initial={account.initial}
      local={local}
      account={account}
      older={used ? older : undefined}
    />,
  );
}
open().catch((e) => {
  console.error(e);
  root.render(
    <main>
      <h1>PyQuest</h1>
      <p role="alert">
        {e?.status === "signedout"
          ? "Sign in to open your progress."
          : "Your progress couldn't be loaded. Check your connection and try again."}
      </p>
      <button onClick={() => location.reload()}>Try again</button>
    </main>,
  );
});
