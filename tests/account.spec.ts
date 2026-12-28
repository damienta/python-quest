import { test, expect, type Browser, type Page } from "@playwright/test";
const url = "http://127.0.0.1:4187";
async function device(browser: Browser, user?: string) {
  const context = await browser.newContext({ baseURL: url });
  if (user) await signIn(context, user);
  return context.newPage();
}
const signIn = (
  context: Awaited<ReturnType<Browser["newContext"]>>,
  user: string,
) => context.addCookies([{ name: "user", value: user, url }]);
async function type(page: Page, text: string) {
  await page.locator(".view-lines").first().click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText(text);
}
async function solve(page: Page, id: string, code: string) {
  await page.goto("/#" + id);
  await type(page, code);
  await page.getByText("Submit", { exact: true }).click();
  await expect(page.locator(".success")).toContainText("Passed");
}
async function saved(page: Page) {
  await page.goto("/#progress");
  await expect(page.getByText("Saved to your account")).toBeVisible();
}
const double = "def solve(n):\n    return n * 2";
const next = "def solve(n):\n    return n + 1";

test("a visitor who is not signed in sees no progress", async ({ browser }) => {
  const page = await device(browser);
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Sign in");
  await expect(page.locator("nav")).toHaveCount(0);
});
test("progress follows one person across devices and stays hidden from others", async ({
  browser,
}) => {
  const laptop = await device(browser, "ann@test.dev");
  await solve(laptop, "1.1.1", double);
  await saved(laptop);
  await expect(laptop.getByText("ann@test.dev")).toBeVisible();
  const phone = await device(browser, "ann@test.dev");
  await phone.goto("/#progress");
  await expect(phone.locator(".attempt")).toHaveCount(1);
  const friend = await device(browser, "bob@test.dev");
  await friend.goto("/#progress");
  await expect(friend.getByText("bob@test.dev")).toBeVisible();
  await expect(friend.locator(".attempt")).toHaveCount(0);
  // The next person on the same browser starts from their own account.
  await laptop.getByText("Sign out").click();
  await expect(laptop.getByText("Signed out")).toBeVisible();
  await signIn(laptop.context(), "bob@test.dev");
  await laptop.goto("/#progress");
  await expect(laptop.getByText("bob@test.dev")).toBeVisible();
  await expect(laptop.locator(".attempt")).toHaveCount(0);
});
test("two open devices keep both sets of work", async ({ browser }) => {
  const a = await device(browser, "cat@test.dev"),
    b = await device(browser, "cat@test.dev");
  await a.goto("/");
  await b.goto("/");
  await expect(b.locator(".avatar")).toBeVisible();
  await solve(a, "1.1.1", double);
  await saved(a);
  await solve(b, "1.1.2", next);
  await saved(b);
  for (const page of [a, b]) {
    await page.reload();
    await page.goto("/#progress");
    await expect(page.locator(".attempt")).toHaveCount(2);
  }
});
test("a draft typed on one device appears in the other's open editor", async ({
  browser,
}) => {
  const a = await device(browser, "dee@test.dev"),
    b = await device(browser, "dee@test.dev");
  await b.goto("/#playground");
  await expect(b.locator(".view-lines")).toBeVisible();
  await a.goto("/#playground");
  await type(a, "print('from a')");
  await saved(a);
  await b.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(b.locator(".view-lines")).toContainText("from a");
});
test("offline and signed-out work is kept, then saved", async ({ browser }) => {
  const page = await device(browser, "eve@test.dev"),
    context = page.context();
  await page.goto("/#playground");
  await expect(page.locator(".view-lines")).toBeVisible();
  await context.setOffline(true);
  await type(page, "print('offline')");
  await expect(page.locator("p.error")).toContainText("Can't reach");
  await context.setOffline(false);
  await expect(page.locator("p.error")).toHaveCount(0);
  await context.clearCookies();
  await type(page, "print('expired')");
  await expect(page.locator("p.error")).toContainText("signed out");
  await signIn(context, "eve@test.dev");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".view-lines")).toContainText("expired");
  await saved(page);
  const other = await device(browser, "eve@test.dev");
  await other.goto("/#playground");
  await expect(other.locator(".view-lines")).toContainText("expired");
});
test("earlier browser progress can be added once", async ({ browser }) => {
  const page = await device(browser, "fay@test.dev");
  await solve(page, "1.1.1", double);
  await saved(page);
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const open = indexedDB.open("pyquest", 1);
        open.onsuccess = () => {
          const tx = open.result.transaction("profiles", "readwrite");
          const attempt = {
            day: "2026-12-01",
            id: "1.1.2",
            code: "",
            passed: true,
            assisted: false,
            xp: 25,
            review: false,
            milestone: false,
          };
          tx.objectStore("profiles").put(
            {
              version: 1,
              goal: 5,
              drafts: { free: "old" },
              help: [],
              skills: {},
              history: [attempt],
            },
            "local",
          );
          tx.oncomplete = () => done();
        };
      }),
  );
  const before = await page.locator(".eyebrow").first().textContent();
  await page.reload();
  await page.getByText("Add progress").click();
  await expect(page.locator(".offer")).toHaveCount(0);
  await expect(page.locator(".eyebrow").first()).not.toHaveText(before!);
  const after = await page.locator(".eyebrow").first().textContent();
  await saved(page);
  await page.reload();
  await expect(page.locator(".eyebrow").first()).toHaveText(after!);
  await expect(page.locator(".offer")).toHaveCount(0);
});
test("the account fits on phones", async ({ browser }, testInfo) => {
  const page = await device(
    browser,
    "a.long.email.address@example-company.dev",
  );
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#progress");
    await expect(page.locator(".avatar")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page.screenshot({
      path: testInfo.outputPath(width + ".png"),
      fullPage: true,
    });
  }
});
