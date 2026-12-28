import { blank, type Profile } from "./progress";
import { byId } from "./course";
const connection = new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open("pyquest", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("profiles");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
// "local" holds progress made without an account. Accounts use their email.
async function read<T>(key: string): Promise<T | undefined> {
  const db = await connection;
  return new Promise((resolve, reject) => {
    const r = db.transaction("profiles").objectStore("profiles").get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function write(...entries: [key: string, value: unknown][]) {
  const db = await connection;
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("profiles", "readwrite");
    const store = tx.objectStore("profiles");
    for (const [key, value] of entries)
      value === undefined ? store.delete(key) : store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export type Copy = { p: Profile; base: Profile; rev: number };
export const load = async () => (await read<Profile>("local")) ?? blank();
export const save = (p: Profile) => write(["local", p]);
export const loadCopy = (email: string) => read<Copy>(email);
export const saveCopy = (email: string, copy: Copy) => write([email, copy]);
export const retireLocal = (p: Profile) =>
  write(["local-added", p], ["local", undefined]);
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
