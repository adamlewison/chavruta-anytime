import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('button[type="submit"]').last().click();
  await page.waitForURL(/verify/);
  const code = readFileSync(join(process.env.TEST_INBOX!, email), "utf8");
  await page.locator("input").first().pressSequentially(code);
  await page.locator('button[type="submit"]').click();
}

async function onboard(page: Page, name: string) {
  await signIn(page, name.toLowerCase() + "@example.com");
  const click = (text: string) =>
    page.getByText(text, { exact: true }).first().click();
  await click("Get Started");
  await page.getByPlaceholder("Your full name").fill(name);
  await click("Next");
  await click("Male");
  await click("Select your country");
  await click("United States");
  await click("Next");
  await page
    .getByText(/English/)
    .first()
    .click();
  await click("Next");
  await expect(page.getByText("Your timezone", { exact: true })).toBeVisible();
  await click("Next");
  await click("Daf Yomi");
  await click("Next");
  await click("Mornings");
  await expect(page.getByText("15 hrs/week")).toBeVisible();
  await page.getByLabel("Until", { exact: true }).selectOption("16");
  await expect(page.getByText("10 hrs/week")).toBeVisible();
  await expect(page.getByText("Complete")).toBeEnabled();
  await page.screenshot({
    path: test.info().outputPath(name + ".png"),
    fullPage: true,
  });
  await click("Complete");
  await expect(page).toHaveURL(/dashboard/);
}

async function schedule(page: Page, title: string) {
  await page.getByText("Choose a subject…").click();
  await page
    .getByRole("option", { name: /Daf Yomi/ })
    .first()
    .click();
  await page.getByPlaceholder(/Bava Metzia/).fill(title);
  await page.getByText("Create session", { exact: true }).click();
  await expect(page).toHaveURL(/sessions\/[a-f0-9-]{36}$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

test("two new learners meet, message and schedule a weekly session", async ({
  browser,
}) => {
  const a = await browser.newPage({ timezoneId: "America/New_York" });
  const b = await browser.newPage({
    timezoneId: "America/New_York",
    viewport: { width: 390, height: 844 },
  });
  await Promise.all([onboard(a, "Noam"), onboard(b, "Dov")]);
  await a.goto("/find");
  await a.getByText("Dov", { exact: true }).first().click();
  await expect(a.getByText("10h/week").first()).toBeVisible();
  await a.getByText("Send Connection Request").click();
  await expect(a.getByText("Request Sent").first()).toBeVisible();
  await b.goto("/connections");
  await b
    .getByText(/Requests/)
    .first()
    .click();
  await b.getByText("Accept", { exact: true }).click();
  await expect(b.getByText(/Connection accepted/)).toBeVisible();
  await a.goto("/find");
  await expect(a.getByText("Dov", { exact: true })).toHaveCount(0);
  await Promise.all(
    [a, b].map(async (p) => {
      await p.goto("/messages");
      await p.getByText(p === a ? "Dov" : "Noam", { exact: true }).click();
    }),
  );
  const input = a.getByPlaceholder(/Type a message/);
  await input.fill("Can we learn Monday?");
  await input.press("Enter");
  await expect(b.getByText("Can we learn Monday?")).toBeVisible();
  await a.getByText("Schedule", { exact: true }).click();
  await schedule(a, "Morning study");
  await a.getByText("Change Schedule").click();
  await a.getByRole("dialog").getByText("Tu", { exact: true }).click();
  await a.getByText("Save", { exact: true }).click();
  await expect(a.getByText("Schedule updated")).toBeVisible();
  await a.getByText("Change Schedule").click();
  await expect(
    a.getByRole("dialog").getByText("Tu", { exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await a.keyboard.press("Escape");
  await b.goto("/dashboard");
  await expect(b.getByText("Morning study").first()).toBeVisible();
  await a.getByText("Pause", { exact: true }).click();
  await expect(a.getByText("Resume", { exact: true })).toBeVisible();
  await a.getByText("Resume", { exact: true }).click();
  await expect(a.getByText("Pause", { exact: true })).toBeVisible();
  await Promise.all([a.close(), b.close()]);
});

test("a group owner can schedule a session", async ({ page }) => {
  await signIn(page, "dev-daniel@example.com");
  await page.waitForURL(/dashboard/);
  await page.goto("/chaburas/new");
  await page.getByPlaceholder(/Morning Daf/).fill("Morning Daf Circle");
  await page.getByText("Create", { exact: true }).click();
  await page
    .getByText("Sessions", { exact: true })
    .filter({ visible: true })
    .click();
  await page
    .getByText("New Session", { exact: true })
    .filter({ visible: true })
    .click();
  await schedule(page, "Group learning");
});

test("two participants can publish and receive simulated camera and microphone tracks", async ({
  browser,
}) => {
  test.skip(!process.env.TEST_LIVEKIT_SECRET, "Requires local LiveKit");
  const pair = await Promise.all(
    ["sarah", "rivka"].map(async (name) => {
      const page = await browser.newPage();
      await signIn(page, "dev-" + name + "@example.com");
      await page.getByText("Join Call", { exact: true }).first().click();
      await page.waitForURL(/\/call\//);
      await expect(page.getByText("Connecting…")).toHaveCount(0);
      await expect(page.getByText("Leave", { exact: true })).toBeVisible();
      return page;
    }),
  );
  for (const p of pair) {
    await expect(
      p.getByText("Sarah Cohen", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      p.getByText("Rivka Adler", { exact: true }).first(),
    ).toBeVisible();
    await p.getByRole("button", { name: "Camera", exact: true }).click();
    await p.getByRole("button", { name: "Microphone", exact: true }).click();
  }
  for (const p of pair) {
    await expect
      .poll(
        () =>
          p
            .locator("video")
            .evaluateAll(
              (nodes) =>
                nodes.filter((n) => (n as HTMLVideoElement).videoWidth > 0)
                  .length,
            ),
        { timeout: 30000 },
      )
      .toBeGreaterThanOrEqual(2);
    await expect
      .poll(() =>
        p
          .locator("audio")
          .evaluateAll((nodes) =>
            nodes.some((n) =>
              ((n as HTMLAudioElement).srcObject as MediaStream)
                ?.getAudioTracks()
                .some((t) => t.readyState === "live"),
            ),
          ),
      )
      .toBe(true);
  }
  await pair[0].getByText("Leave", { exact: true }).click();
  await expect(pair[0].getByText("You left the call.")).toBeVisible();
  await Promise.all(pair.map((p) => p.close()));
});

test("scheduled jobs require a secret and retries avoid duplicate notices", async ({
  request,
}) => {
  for (const job of [
    "session-reminders",
    "weekly-match-digest",
    "topup-occurrences",
  ]) {
    const path = "/api/cron/" + job;
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(401);
    const options = {
      headers: { authorization: "Bearer " + process.env.CRON_SECRET },
    };
    const response = await request.get(path, options);
    expect(response.ok()).toBeTruthy();
    const { created } = await response.json();
    if (job === "session-reminders") expect(created).toBeGreaterThanOrEqual(2);
    if (job === "topup-occurrences") expect(created).toBeGreaterThan(0);
    expect((await (await request.get(path, options)).json()).created).toBe(0);
  }
});

test("a muted message arrives in the inbox without an in-app notification", async ({
  browser,
}) => {
  const a = await browser.newPage();
  const b = await browser.newPage();
  await Promise.all([
    signIn(a, "dev-leah@example.com"),
    signIn(b, "dev-moshe@example.com"),
  ]);
  await Promise.all([a, b].map((p) => p.waitForURL(/dashboard/)));
  await a.goto("/settings/notifications");
  const toggle = a.getByRole("switch", { name: /New message/ });
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect
    .poll(async () => {
      await a.reload();
      return toggle.isChecked();
    })
    .toBe(false);
  await a.goto("/notifications");
  const before = await a.getByText(/New message from/).count();
  await b.goto("/messages");
  await b.getByText("Tuesday Night Pirkei Avot", { exact: true }).click();
  const message = b.getByPlaceholder(/Type a message/);
  await message.fill("Ready to learn?");
  await message.press("Enter");
  await expect
    .poll(async () => {
      await a.goto("/messages");
      return a.getByText("Ready to learn?").count();
    })
    .toBeGreaterThan(0);
  await a.goto("/notifications");
  await expect(a.getByText(/New message from/)).toHaveCount(before);
  await Promise.all([a.close(), b.close()]);
});
