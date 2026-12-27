import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { Flame, Box, Menu, X } from "lucide-react";
import { lessons, byId } from "./course";
import { blank, dayKey, stats, schedule, type Profile } from "./progress";
import { load, save } from "./storage";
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
function App({ initial, local }: { initial: Profile; local: boolean }) {
  const [p, set] = useState(initial);
  const [lost, setLost] = useState(!local);
  const [day, setDay] = useState(dayKey());
  const [route, navigate] = useState(locationKey);
  const [menu, toggle] = useState(false);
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
  useEffect(() => {
    if (local)
      save(p)
        .then(() => setLost(false))
        .catch(() => setLost(true));
  }, [p, local]);
  const q = byId.get(route);
  const active = q ? "practice" : route;
  const info = stats(p, day),
    plan = schedule(p, lessons, day);
  const due = plan.reviews.filter((r) => r.due <= day).length;
  const props = { p, day, set, info, plan };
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
        {lost && (
          <p role="alert" className="error">
            Browser storage unavailable. Export a backup from Progress before
            closing.
          </p>
        )}
        {q || route === "playground" ? (
          <Practice key={route} q={q} {...props} />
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
load()
  .then((p) => root.render(<App initial={p} local />))
  .catch(() => root.render(<App initial={blank()} local={false} />));
