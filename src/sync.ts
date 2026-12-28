import { blank, merge, type Profile } from "./progress";
import { loadCopy, saveCopy } from "./storage";

export type Status = "saved" | "saving" | "offline" | "signedout" | "full";
class Stop extends Error {
  constructor(readonly status: Status) {
    super(status);
  }
}
type Stored = { email: string; rev: number; data: Profile | null };

// Returns nothing where accounts are not set up, such as local development.
async function api(body?: object): Promise<any> {
  let r: Response;
  try {
    r = await fetch("/api/progress", {
      method: body ? "PUT" : "GET",
      body: body && JSON.stringify(body),
      cache: "no-store",
      redirect: "manual",
      // Asks Cloudflare Access for a 401 instead of a redirect once signed out.
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
  } catch {
    throw new Stop("offline");
  }
  if (r.type === "opaqueredirect" || r.status === 401 || r.status === 403)
    throw new Stop("signedout");
  if (r.status === 413) throw new Stop("full");
  if (r.status === 404 || r.status === 501) return;
  if (r.status !== 200 && r.status !== 409) throw new Stop("offline");
  if (!r.headers.get("Content-Type")?.includes("json")) return;
  return r.json().catch(() => {
    throw new Stop("offline");
  });
}

export async function connect() {
  const first: Stored | undefined = await api();
  if (!first) return;
  const { email } = first;
  const copy = await loadCopy(email).catch(() => undefined);
  let base = copy?.base ?? blank();
  let p = copy?.p ?? base;
  let rev = first.rev;
  if (JSON.stringify(p) === JSON.stringify(base)) p = base;
  if (first.data) {
    p = merge(base, p, first.data);
    base = first.data;
  } else base = blank();
  const initial = p;

  let set = (_: (now: Profile) => Profile) => {};
  let report = (_: Status) => {};
  let redraw = (_: string[]) => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  const keep = () => saveCopy(email, { p, base, rev });

  function absorb(next: Stored) {
    if (!next.data) {
      rev = next.rev;
      return;
    }
    const [before, old, theirs] = [p, base, next.data];
    const merged = merge(old, before, theirs);
    p = merged;
    base = theirs;
    rev = next.rev;
    // Typing that has not reached change() yet is merged as well.
    set((now) => (now === before ? merged : merge(old, now, theirs)));
    redraw(
      Object.keys({ ...before.drafts, ...merged.drafts }).filter(
        (id) => before.drafts[id] !== merged.drafts[id],
      ),
    );
  }
  async function run(pull: boolean) {
    try {
      if (pull) {
        const now: Stored | undefined = await api();
        if (!now) throw new Stop("offline");
        if (now.email !== email) throw new Stop("signedout");
        if (now.rev !== rev) absorb(now);
      }
      while (p !== base) {
        report("saving");
        const sent = p;
        const r = await api({ email, rev, data: sent });
        if (!r) throw new Stop("offline");
        if (r.data === undefined) {
          rev = r.rev;
          base = sent;
        } else absorb(r);
      }
      report("saved");
    } catch (e) {
      const status = e instanceof Stop ? e.status : "offline";
      report(status);
      if (status === "offline") later(15000);
      if (!(e instanceof Stop)) console.error(e);
    }
    await keep().catch(() => {});
  }
  function sync(pull = false): Promise<void> {
    clearTimeout(timer);
    return (running ??= run(pull).finally(() => (running = undefined)));
  }
  function later(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(sync, ms);
  }
  return {
    email,
    initial,
    change(next: Profile) {
      if (next !== p) {
        p = next;
        report("saving");
        later(1000);
      }
      return keep();
    },
    // Resolves once the latest change has been tried.
    async flush() {
      await running;
      if (p !== base) await sync();
    },
    start(
      setter: typeof set,
      reporter: typeof report,
      redrawer: typeof redraw,
    ) {
      set = setter;
      report = reporter;
      redraw = redrawer;
      const wake = () => {
        if (document.visibilityState === "hidden") {
          if (p !== base) sync();
        } else sync(true);
      };
      const online = () => sync(true);
      document.addEventListener("visibilitychange", wake);
      window.addEventListener("focus", wake);
      window.addEventListener("online", online);
      if (p !== base) sync();
      return () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", wake);
        window.removeEventListener("focus", wake);
        window.removeEventListener("online", online);
      };
    },
  };
}
export type Account = NonNullable<Awaited<ReturnType<typeof connect>>>;
