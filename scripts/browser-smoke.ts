import assert from "node:assert/strict";
import { chromium, type Browser, type Page } from "playwright";

const baseUrl = process.env.SMOKE_BASE_URL || "http://127.0.0.1:4011";
const executablePath = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const suffix = `Smoke ${Date.now().toString(36)}`;
const appName = `${suffix} Integration`;
const groupName = `${suffix} Group`;
const userEmail = `smoke-${Date.now()}@acme.example`;
const runtimeErrors: string[] = [];

async function assertHeading(page: Page, name: string) {
  await page.getByRole("heading", { name, exact: true }).first().waitFor({ state: "visible" });
}

async function jsonRequest<T>(path: string, method = "GET") {
  const response = await fetch(`${baseUrl}${path}`, { method });
  assert.equal(response.ok, true, `${method} ${path} returned ${response.status}`);
  return (await response.json()) as T;
}

async function cleanupTestRecords() {
  const appResponse = await fetch(
    `${baseUrl}/api/applications?q=${encodeURIComponent(suffix)}`,
  );
  if (appResponse.ok) {
    const body = (await appResponse.json()) as { data: { items: { _id: string }[] } };
    for (const app of body.data.items) {
      await fetch(`${baseUrl}/api/applications/${app._id}`, { method: "DELETE" });
    }
  }

  const userResponse = await fetch(
    `${baseUrl}/api/users?q=${encodeURIComponent(userEmail)}`,
  );
  if (userResponse.ok) {
    const body = (await userResponse.json()) as { data: { items: { _id: string }[] } };
    for (const user of body.data.items) {
      await fetch(`${baseUrl}/api/users/${user._id}`, { method: "DELETE" });
    }
  }

  const groupResponse = await fetch(
    `${baseUrl}/api/groups?q=${encodeURIComponent(suffix)}`,
  );
  if (groupResponse.ok) {
    const body = (await groupResponse.json()) as { data: { items: { _id: string }[] } };
    for (const group of body.data.items) {
      await fetch(`${baseUrl}/api/groups/${group._id}`, { method: "DELETE" });
    }
  }
}

async function main() {
  const browser: Browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  page.setDefaultTimeout(12_000);
  page.on("pageerror", (error) => runtimeErrors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") runtimeErrors.push(`console: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.url().includes("/api/") && response.status() >= 400) {
      runtimeErrors.push(`api ${response.status()}: ${response.url()}`);
    }
  });

  const routes = [
    ["/", "Welcome back, Alex"],
    ["/dashboard", "Welcome back, Alex"],
    ["/applications", "Applications"],
    ["/directory/people", "People"],
    ["/directory/groups", "Groups"],
    ["/security/authenticators", "Authenticators"],
    ["/security/policies", "Policies"],
    ["/reports/system-log", "System Log"],
  ] as const;

  try {
    const health = await jsonRequest<{ data: { status: string } }>("/api/health");
    assert.equal(health.data.status, "ok", "MongoDB health endpoint should be healthy");
    await Promise.all([
      jsonRequest("/api/dashboard"),
      jsonRequest("/api/applications"),
      jsonRequest("/api/users"),
      jsonRequest("/api/groups"),
      jsonRequest("/api/policies"),
      jsonRequest("/api/logs"),
    ]);

    for (const [route, heading] of routes) {
      const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
      assert.equal(response?.status(), 200, `${route} should return HTTP 200`);
      await assertHeading(page, heading);
    }

    // Application create, edit, enable/disable, and delete.
    await page.goto(`${baseUrl}/applications`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Add application", exact: true }).first().click();
    const appDialog = page.getByRole("dialog");
    await appDialog.locator("input").fill(appName);
    await appDialog.locator("textarea").fill("Browser smoke integration record.");
    await appDialog.getByRole("button", { name: "Add application", exact: true }).click();
    const appRow = page.locator("tr").filter({ hasText: appName });
    await appRow.waitFor({ state: "visible" });

    await appRow.getByRole("button", { name: "Edit" }).click();
    const editAppDialog = page.getByRole("dialog");
    await editAppDialog.locator("textarea").fill("Edited by browser smoke test.");
    await editAppDialog.getByRole("button", { name: "Save changes" }).click();
    await appRow.getByText("Edited by browser smoke test.").waitFor({ state: "visible" });

    await appRow.getByRole("button", { name: "Disable" }).click();
    await appRow.getByText("Inactive").waitFor({ state: "visible" });
    await appRow.getByRole("button", { name: "Enable" }).click();
    await appRow.getByText("Active").waitFor({ state: "visible" });
    page.once("dialog", (dialog) => void dialog.accept());
    await appRow.getByRole("button", { name: `Remove ${appName}` }).click();
    await appRow.waitFor({ state: "detached" });

    // User create, edit, suspend/activate, and delete.
    await page.goto(`${baseUrl}/directory/people`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Add person", exact: true }).click();
    const userDialog = page.getByRole("dialog");
    const userInputs = userDialog.locator("input");
    await userInputs.nth(0).fill("Smoke");
    await userInputs.nth(1).fill("Tester");
    await userInputs.nth(2).fill(userEmail);
    await userInputs.nth(3).fill("Quality");
    await userInputs.nth(4).fill("Browser Verification");
    await userDialog.getByRole("button", { name: "Create user" }).click();
    const userRow = page.locator("tr").filter({ hasText: userEmail });
    await userRow.waitFor({ state: "visible" });

    await userRow.getByRole("button", { name: "Edit" }).click();
    const editUserDialog = page.getByRole("dialog");
    await editUserDialog.locator("input").nth(4).fill("Updated Browser Verification");
    await editUserDialog.getByRole("button", { name: "Save changes" }).click();
    await userRow.getByText("Updated Browser Verification").waitFor({ state: "visible" });

    await userRow.getByRole("button", { name: "Suspend" }).click();
    await userRow.getByText("Suspended").waitFor({ state: "visible" });
    await userRow.getByRole("button", { name: "Activate" }).click();
    await userRow.getByText("Active").waitFor({ state: "visible" });
    page.once("dialog", (dialog) => void dialog.accept());
    await userRow.getByRole("button", { name: "Delete Smoke Tester" }).click();
    await userRow.waitFor({ state: "detached" });

    // Group CRUD and membership management.
    await page.goto(`${baseUrl}/directory/groups`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Add group", exact: true }).click();
    const groupDialog = page.getByRole("dialog");
    await groupDialog.locator("input").fill(groupName);
    await groupDialog.locator("textarea").fill("Temporary browser smoke group.");
    await groupDialog.getByRole("button", { name: "Create group" }).click();
    const groupRow = page.locator("tr").filter({ hasText: groupName });
    await groupRow.waitFor({ state: "visible" });
    await groupRow.getByRole("button", { name: "Manage members" }).click();
    const memberDialog = page.getByRole("dialog");
    await memberDialog.locator(".member-add-row select").selectOption({ index: 1 });
    await memberDialog.getByRole("button", { name: "Add member" }).click();
    await memberDialog.locator(".member-list-row").first().waitFor({ state: "visible" });
    await memberDialog.getByRole("button", { name: "Remove" }).first().click();
    await memberDialog.locator(".member-list-row").first().waitFor({ state: "detached" });
    await memberDialog.getByRole("button", { name: "Done" }).click();
    page.once("dialog", (dialog) => void dialog.accept());
    await groupRow.getByRole("button", { name: `Delete ${groupName}` }).click();
    await groupRow.waitFor({ state: "detached" });

    // Simulated policy and rule toggles must save and restore state.
    await page.goto(`${baseUrl}/security/policies`, { waitUntil: "domcontentloaded" });
    const policyToggle = page.getByRole("switch", { name: "Disable Default Sign On Policy" });
    await policyToggle.waitFor({ state: "visible" });
    await policyToggle.click();
    const policyEnabled = page.getByRole("switch", { name: "Enable Default Sign On Policy" });
    await policyEnabled.waitFor({ state: "visible" });
    await policyEnabled.click();
    await page.getByRole("switch", { name: "Disable Default Sign On Policy" }).waitFor({ state: "visible" });

    const ruleToggle = page.getByRole("switch", { name: "Disable Untrusted network" });
    await ruleToggle.waitFor({ state: "visible" });
    await ruleToggle.click();
    await page.getByRole("switch", { name: "Enable Untrusted network" }).waitFor({ state: "visible" });
    await page.getByRole("switch", { name: "Enable Untrusted network" }).click();
    await page.getByRole("switch", { name: "Disable Untrusted network" }).waitFor({ state: "visible" });

    // System Log search and event detail panel.
    await page.goto(`${baseUrl}/reports/system-log`, { waitUntil: "domcontentloaded" });
    const logSearch = page.getByRole("textbox", { name: "Search system log" });
    await logSearch.fill("Slack");
    await page.getByText("Slack", { exact: true }).first().waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Details" }).first().click();
    await page.getByRole("dialog").getByText("Event details").waitFor({ state: "visible" });
    await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();

    assert.deepEqual(runtimeErrors, [], `Browser reported runtime errors:\n${runtimeErrors.join("\n")}`);
    console.log(`Browser smoke passed: ${routes.length} routes and app/user/group/policy/log flows.`);
  } finally {
    await cleanupTestRecords();
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error("Browser smoke failed:", error);
  process.exitCode = 1;
});
