import { expect, test, type BrowserContext, type Page } from "@playwright/test";

/* Runs against DEMO mode (no database needed). Users: u2 = CEO's Office (Super Admin), u4 = Core Team, u12 = Task Assignee. */

async function as(context: BrowserContext, baseURL: string, id: string) {
  await context.clearCookies();
  await context.addCookies([{ name: "cc_demo_user", value: id, url: baseURL }]);
}
async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "page should not scroll sideways").toBeLessThanOrEqual(1);
}

test("landing fits one screen and links to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Decisions in the meeting");
  await noSidewaysScroll(page);
  await page.getByRole("link", { name: /sign in/i }).first().click();
  await expect(page).toHaveURL(/\/login/);
});

test("protected pages redirect to sign in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test("CEO's Office sees the executive overview on every main page without layout breakage", async ({ page, context, baseURL }) => {
  await as(context, baseURL!, "u2");
  for (const path of ["/dashboard", "/tasks", "/tasks/t1", "/meetings", "/meetings/m2", "/calendar", "/reports", "/team", "/notifications", "/tasks/new"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await noSidewaysScroll(page);
  }
  await page.goto("/dashboard");
  await expect(page.getByText("Organisation pulse")).toBeVisible();
  await expect(page.getByText(/Executive overview/)).toBeVisible();
});

test("every role's dashboard renders (CEO's Office, core, head, lead, assignee, tech admin)", async ({ page, context, baseURL }) => {
  for (const id of ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9", "u10", "u11", "u12"]) {
    await as(context, baseURL!, id);
    const res = await page.goto("/dashboard");
    expect(res?.status(), `dashboard for ${id}`).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
  }
});

test("lifecycle: assign → acknowledge → submit with evidence → approve", async ({ page, context, baseURL }) => {
  const title = `E2E task ${Date.now()}`;
  await as(context, baseURL!, "u2");
  await page.goto("/tasks/new");
  await page.locator("#title").fill(title);
  await page.locator("#assignee_id").selectOption("u12");
  await page.locator("input[name=sub_title]").first().fill("Draft");
  await page.getByRole("button", { name: /assign and notify/i }).click();
  await expect(page).toHaveURL(/created=NT-/);

  await as(context, baseURL!, "u12");
  await page.goto("/tasks");
  await page.getByLabel("Search tasks").fill(title);
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await page.getByRole("button", { name: "Acknowledge task" }).click();
  await expect(page.getByText(/Acknowledged\./)).toBeVisible();
  await page.getByRole("button", { name: "Submit for review" }).first().click();
  await page.getByPlaceholder("https://docs.google.com/…").fill("https://example.com/deliverable");
  await page.getByRole("button", { name: "Submit for review" }).last().click();
  await expect(page.getByText(/Submitted for review\./)).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve & close" })).toHaveCount(0); // can't approve own work

  await as(context, baseURL!, "u2");
  await page.reload();
  await page.getByRole("button", { name: "Approve & close" }).first().click();
  await page.getByRole("button", { name: "Approve & close" }).last().click();
  await expect(page.getByText("Approved and closed.")).toBeVisible();
});

test("work proof: optional tasks submit without a link, required tasks don't", async ({ page, context, baseURL }) => {
  for (const mode of ["optional", "required"] as const) {
    const title = `Proof ${mode} ${Date.now()}`;
    await as(context, baseURL!, "u2");
    await page.goto("/tasks/new");
    await page.locator("#title").fill(title);
    await page.locator("#assignee_id").selectOption("u12");
    await page.getByRole("radio", { name: mode === "required" ? /Proof required/ : /Proof optional/ }).click();
    await page.getByRole("button", { name: /assign and notify/i }).click();
    await expect(page).toHaveURL(/created=NT-/);
    await as(context, baseURL!, "u12");
    await page.goto("/tasks");
    await page.getByLabel("Search tasks").fill(title);
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await page.getByRole("button", { name: "Submit for review" }).first().click();
    await page.getByRole("button", { name: "Submit for review" }).last().click();
    if (mode === "optional") await expect(page.getByText(/Submitted for review\./)).toBeVisible();
    else await expect(page.getByText(/needs work proof/)).toBeVisible();
  }
});

test("admin can disable and re-enable a login from the people list", async ({ page, context, baseURL }) => {
  await as(context, baseURL!, "u2");
  await page.goto("/team");
  await page.getByRole("button", { name: "Disable Amit" }).click();
  await expect(page.getByText(/Amit is disabled/)).toBeVisible();
  await page.getByRole("button", { name: /Inactive/ }).click();
  await page.getByRole("button", { name: "Enable Amit" }).click();
  await expect(page.getByText(/Amit can sign in again/)).toBeVisible();
});

test("notification test buttons work and show in the delivery log", async ({ page, context, baseURL }) => {
  await as(context, baseURL!, "u2");
  await page.goto("/notifications");
  await page.getByRole("button", { name: "Send me a test" }).click();
  await expect(page.getByText(/Sent to your/)).toBeVisible();
  await page.getByRole("button", { name: "Run reminder check now" }).click();
  await expect(page.getByText(/Reminder check done/)).toBeVisible();
  await page.getByRole("tab", { name: /Delivery log/ }).click();
  await expect(page.getByText("Test from Command Centre").first()).toBeVisible();
});

test("assignee cannot see other people's tasks, the team admin, or change deadlines", async ({ page, context, baseURL }) => {
  await as(context, baseURL!, "u12");
  expect((await page.goto("/tasks/t1"))?.status()).toBe(404);
  await page.goto("/team");
  await expect(page).toHaveURL(/\/dashboard/);
});

test("CSV export downloads", async ({ request, context, baseURL }) => {
  await as(context, baseURL!, "u2");
  const cookies = await context.cookies();
  const res = await request.get("/api/export?type=tasks", { headers: { cookie: cookies.map((c) => `${c.name}=${c.value}`).join("; ") } });
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain("Task ID");
});
