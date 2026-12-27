import { test, expect, type Page } from "@playwright/test";
async function type(page: Page, text: string) {
  await page.locator(".view-lines").first().click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText(text);
}
test("debug, run, submit, return to the dashboard and reload persisted work", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Start practice").click();
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator(".console")).toContainText("SyntaxError");
  await type(page, "def solve(n):\n    return n * 2");
  await page.reload();
  await expect(page.locator(".view-lines")).toContainText("2");
  await page.getByText("Submit", { exact: true }).click();
  await expect(page.locator(".success")).toContainText("+25 XP");
  await page.getByText("Run", { exact: true }).click();
  await expect(page.locator(".console")).toContainText("2 of 2 passed");
  await page.getByText("Submit", { exact: true }).click();
  await expect(page.locator(".success")).toContainText("+0 XP");
  await page.getByText("Next", { exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Next integer");
  await page.getByText("Solution", { exact: true }).click();
  await page.getByText("Walk through example").click();
  await expect(page.locator(".walk")).toContainText("n = 4");
  await page.getByText("Step", { exact: true }).click();
  await expect(page.locator(".walk code")).toHaveText("5");
  await page.getByText("Today", { exact: true }).click();
  await page.reload();
  await expect(page.locator(".home")).toContainText("1 / 5");
  await page.getByText("Review", { exact: true }).click();
  await expect(page.locator(".review")).toContainText("Solution viewed");
  await expect(page.locator(".review")).toContainText("Square a number");
  await page.getByText("Progress", { exact: true }).click();
  await expect(page.locator(".attempt")).toHaveCount(2);
  await expect(page.locator(".attempt").first()).toContainText(
    "Passed · +0 XP",
  );
  await expect(page.locator(".attempt").last()).toContainText(
    "Passed · +25 XP",
  );
});
test("playground, runtime errors and linked lists", async ({ page }) => {
  await page.goto("/#playground");
  await page.getByText("Run", { exact: true }).click();
  await expect(page.locator(".console")).toContainText("[1, 1, 3, 4, 5]");
  await type(page, "print(1/0)");
  await page.getByText("Run", { exact: true }).click();
  await expect(page.locator(".console")).toContainText("ZeroDivisionError");
  await page.goto("/#13.3.1");
  await page.getByRole("heading", { name: "Prepend zero" }).waitFor();
  await type(page, "def solve(head):\n    return Node(0, head)");
  await page.getByText("Submit", { exact: true }).click();
  await expect(page.locator(".success")).toContainText("Passed");
});
test("a backup restores a completed challenge and rejects malformed data", async ({
  page,
}, testInfo) => {
  await page.goto("/#7.1.1");
  await type(
    page,
    "def solve(nums, target):\n    return any(x+y==target for i,x in enumerate(nums) for y in nums[i+1:])",
  );
  await page.getByText("Submit", { exact: true }).click();
  await expect(page.locator(".success")).toContainText("Daily goal reached");
  await page.getByText("Progress", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Export", { exact: true }).click();
  const file = testInfo.outputPath("progress.json");
  await (await download).saveAs(file);
  await page.goto("/#1.1.1");
  await page.getByText("Hint", { exact: true }).click();
  await page.getByText("Progress", { exact: true }).click();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("status")).toContainText(
    "Invalid PyQuest backup",
  );
  await expect(page.locator(".attempt")).toContainText("Pair exists");
  page.once("dialog", (dialog) => dialog.accept());
  await input.setInputFiles(file);
  await expect(page.getByRole("status")).toContainText("Backup imported");
  await page.reload();
  await expect(page.locator(".calendar .hit")).toHaveCount(1);
  await page.getByText("Review", { exact: true }).click();
  await expect(page.locator(".review")).toHaveCount(1);
  await expect(page.locator(".review")).toContainText("Pair indices");
});
test("an endless loop stops without blocking the next run", async ({
  page,
}) => {
  await page.goto("/#playground");
  await type(page, "while True: pass");
  await page.getByText("Run", { exact: true }).click();
  await expect(page.locator(".console")).toContainText(
    "Stopped after 5 seconds",
  );
  await type(page, "print(6*7)");
  await page.getByText("Run", { exact: true }).click();
  await expect(page.locator(".console pre")).toHaveText("42");
});
test("layouts on desktop and phones", async ({ page }, testInfo) => {
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "today",
      "2.5.2",
      "progress",
      "roadmap",
      "practice",
      "review",
      "playground",
    ]) {
      await page.goto("/#" + path);
      await page.locator("main").waitFor();
      if (path === "2.5.2" || path === "playground")
        await page.locator(".view-lines").first().waitFor();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      if (["today", "2.5.2", "progress"].includes(path))
        await page.screenshot({
          path: testInfo.outputPath(width + "-" + path + ".png"),
          fullPage: true,
        });
    }
  }
});
