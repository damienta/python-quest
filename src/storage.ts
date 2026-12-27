import { blank, type Profile } from "./progress";
import { byId } from "./course";
const connection = new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open("pyquest", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("profiles");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
export async function load(): Promise<Profile> {
  const db = await connection;
  return new Promise((resolve, reject) => {
    const r = db.transaction("profiles").objectStore("profiles").get("local");
    r.onsuccess = () => resolve(r.result ?? blank());
    r.onerror = () => reject(r.error);
  });
}
export async function save(p: Profile) {
  const db = await connection;
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("profiles", "readwrite");
    tx.objectStore("profiles").put(p, "local");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export function parseBackup(raw: string): Profile {
  const data: Profile = JSON.parse(raw);
  const date = (s: string) =>
    typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s);
  if (
    data.version !== 1 ||
    data.goal !== 5 ||
    !Array.isArray(data.help) ||
    !data.help.every((id) => byId.has(id)) ||
    !data.drafts ||
    Array.isArray(data.drafts) ||
    typeof data.drafts !== "object" ||
    !Object.entries(data.drafts).every(
      ([id, v]) => (byId.has(id) || id === "free") && typeof v === "string",
    ) ||
    !Array.isArray(data.history) ||
    !data.history.every(
      (a) =>
        byId.has(a.id) &&
        date(a.day) &&
        typeof a.code === "string" &&
        Number.isSafeInteger(a.xp) &&
        a.xp >= 0 &&
        [a.passed, a.assisted, a.review, a.milestone].every(
          (x) => typeof x === "boolean",
        ),
    ) ||
    !data.skills ||
    Array.isArray(data.skills) ||
    typeof data.skills !== "object" ||
    !Object.entries(data.skills).every(
      ([k, r]) =>
        byId.get(r.id)?.skill === k &&
        date(r.due) &&
        typeof r.reason === "string" &&
        Number.isInteger(r.level) &&
        r.level >= 0 &&
        r.level <= 5,
    )
  )
    throw Error("Invalid backup");
  return data;
}
