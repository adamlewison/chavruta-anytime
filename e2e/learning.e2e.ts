import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('button[type="submit"]').last().click();
  await page.waitForURL(/verify/);
  const mail = readFileSync(join(process.env.EMAIL_OUTBOX!, email + ".txt"), "utf8");
  const code = mail.match(/\b\d{6}\b/)![0];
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
  await expect(a.getByRole("dialog").getByText("Tu",{exact:true})).toHaveAttribute("aria-pressed","true");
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
  await signIn(page, "daniel@example.com");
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

// A live WebRTC track can carry silence. Sample decoded remote audio while
// the browser is actually playing it, including after unmute and rejoin.
async function expectSound(page: Page, audible = true, index = 0) {
  await expect
    .poll(
      () =>
        page.evaluate(async (trackIndex) => {
          const audio = document.querySelectorAll("audio")[trackIndex];
          if (
            !audio ||
            audio.paused ||
            audio.muted ||
            !(audio.srcObject instanceof MediaStream)
          )
            return false;
          const context = new AudioContext();
          try {
            const meter = context.createAnalyser();
            context.createMediaStreamSource(audio.srcObject).connect(meter);
            const samples = new Float32Array(meter.fftSize);
            for (let i = 0; i < 40; i++) {
              await new Promise((resolve) => setTimeout(resolve, 30));
              meter.getFloatTimeDomainData(samples);
              if (samples.some((v) => Math.abs(v) > 0.001)) return true;
            }
            return false;
          } finally {
            await context.close();
          }
        }, index),
      { timeout: 15000 },
    )
    .toBe(audible);
}

async function unmute(page: Page) {
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /camera|share screen/i }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Unmute", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Mute", exact: true }),
  ).toBeVisible();
}

test("group audio call connects three members and continues when the owner leaves", async ({
  browser,
}) => {
  test.skip(!process.env.TEST_LIVEKIT, "Needs local LiveKit");
  const path = "/call/" + process.env.TEST_GROUP_OCCURRENCE;
  const pages = await Promise.all(
    ["moshe", "leah", "chana", "tamar"].map(async (name) => {
      const page = await browser.newPage();
      await signIn(page, name + "@example.com");
      await page.waitForURL(/dashboard/);
      return page;
    }),
  );
  const [owner, first, second, pending] = pages;
  const group = [owner, first, second];
  try {
    const denied = await pending.request.post("/api/livekit/token", {
      data: { roomName: "session-" + process.env.TEST_GROUP_OCCURRENCE },
    });
    expect(denied.status()).toBe(403);
    await Promise.all(
      group.map(async (page) => {
        await page.goto(path);
        await unmute(page);
      }),
    );
    await Promise.all(
      group.map(async (page) => {
        await expect(page.locator("audio")).toHaveCount(2);
        for (const name of ["Moshe Feld", "Leah Stern", "Chana Klein"]) {
          await expect(page.getByText(name, { exact: true })).toBeVisible();
        }
        await Promise.all([expectSound(page), expectSound(page, true, 1)]);
      }),
    );
    await owner.getByRole("button", { name: "Leave call" }).click();
    await Promise.all(
      [first, second].map(async (page) => {
        await expect(page.locator("audio")).toHaveCount(1);
        await expectSound(page);
      }),
    );
  } finally {
    await Promise.all(pages.map((page) => page.close()));
  }
});

test("audio call carries sound both ways after mute and rejoin", async ({
  browser,
}) => {
  test.skip(
    !process.env.TEST_LIVEKIT,
    "Needs the local LiveKit server (pnpm db:up)",
  );
  const pair = await Promise.all(
    ["sarah", "rivka"].map(async (name) => {
      const page = await browser.newPage(
        name === "sarah" ? { viewport: { width: 390, height: 844 } } : {},
      );
      if (name === "sarah") {
        await page.addInitScript(() => {
          window.WebSocket = class extends WebSocket {
            constructor(...args: ConstructorParameters<typeof WebSocket>) {
              super(...args);
              if (new URL(this.url).port === "7880") {
                window.addEventListener(
                  "interrupt-signal",
                  () => this.close(4001),
                  { once: true },
                );
              }
            }
          };
        });
      }
      await signIn(page, name + "@example.com");
      await page.getByText("Join Call", { exact: true }).first().click();
      await page.waitForURL(/\/call\//);
      return page;
    }),
  );
  const [a, b] = pair;
  try {
    await unmute(b);
    // Deny one request, then allow the user to retry without leaving.
    await a.evaluate(() => {
      const devices = navigator.mediaDevices;
      const original = devices.getUserMedia.bind(devices);
      devices.getUserMedia = async () => {
        devices.getUserMedia = original;
        throw new DOMException("Permission denied", "NotAllowedError");
      };
    });
    await a.getByRole("button", { name: "Unmute" }).click();
    await expect(
      a.getByRole("alert").filter({ hasText: "microphone access" }),
    ).toBeVisible();
    await expectSound(a);
    await unmute(a);
    await expect(a.getByText(/Check microphone access/)).toHaveCount(0);
    await Promise.all(pair.map((page) => expectSound(page)));
    await a.getByRole("button", { name: "Mute", exact: true }).click();
    await expect(a.getByRole("button", { name: "Unmute" })).toBeVisible();
    await expectSound(b, false);
    await unmute(a);
    await expectSound(b);
    const reconnect = a.waitForEvent("websocket", {
      predicate: (socket) => new URL(socket.url()).port === "7880",
      timeout: 15000,
    });
    await a.evaluate(() => window.dispatchEvent(new Event("interrupt-signal")));
    await reconnect;
    await expect(a.getByText("Connected", { exact: true })).toBeVisible();
    await Promise.all(pair.map((page) => expectSound(page)));
    await a.getByRole("button", { name: "Leave call" }).click();
    await expect(a.getByText("You left the call.")).toBeVisible();
    await expect(b.getByText("No one else in the call yet.")).toBeVisible();
    await a.getByRole("button", { name: "Rejoin" }).click();
    await unmute(a);
    await Promise.all(pair.map((page) => expectSound(page)));
  } finally {
    await Promise.all(pair.map((p) => p.close()));
  }
});

test("scheduled jobs require a secret and retries avoid duplicate notices", async ({request})=>{
  for (const job of ["session-reminders","weekly-match-digest","topup-occurrences"]) {
    const path="/api/cron/"+job;
    expect((await request.get(path, {maxRedirects:0})).status()).toBe(401);
    const options = { headers: { authorization: "Bearer "+process.env.CRON_SECRET } };
    const response = await request.get(path,options);
    expect(response.ok()).toBeTruthy();
    const {created}=await response.json();
    if(job==="session-reminders") expect(created).toBeGreaterThanOrEqual(2);
    if(job==="topup-occurrences") expect(created).toBeGreaterThan(0);
    expect((await (await request.get(path,options)).json()).created).toBe(0);
  }
});

test("a muted message arrives in the inbox without an in-app notification",async({browser})=>{
  const a=await browser.newPage();
  const b=await browser.newPage();
  await Promise.all([signIn(a,"leah@example.com"),signIn(b,"moshe@example.com")]);
  await Promise.all([a,b].map(p=>p.waitForURL(/dashboard/)));
  await a.goto("/settings/notifications");
  const toggle=a.getByRole("switch",{name:/New message/});
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect.poll(async()=>{await a.reload();return toggle.isChecked()}).toBe(false);
  await a.goto("/notifications");
  const before=await a.getByText(/New message from/).count();
  await b.goto("/messages");
  await b.getByText("Tuesday Night Pirkei Avot",{exact:true}).click();
  const message=b.getByPlaceholder(/Type a message/);
  await message.fill("Ready to learn?");
  await message.press("Enter");
  await expect.poll(async()=>{await a.goto("/messages");return a.getByText("Ready to learn?").count()}).toBeGreaterThan(0);
  await a.goto("/notifications");
  await expect(a.getByText(/New message from/)).toHaveCount(before);
  await Promise.all([a.close(),b.close()]);
});
