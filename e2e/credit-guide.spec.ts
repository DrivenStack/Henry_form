import { expect, test } from "@playwright/test";
import { cont, fillContact, pdf } from "./helpers";

async function toCredit(page: import("@playwright/test").Page) {
  await page.goto("/apply");
  await fillContact(page, `cg${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Continue to My Application" }).click();
  await page.getByText("Personal Funding", { exact: true }).click();
  await page.getByLabel("How much personal capital are you seeking?").fill("5000");
  await page.getByRole("combobox", { name: /intended use of the personal capital/ }).fill("Edu");
  await page.getByRole("option", { name: "Education" }).click();
  await page.getByLabel("How soon do you need access to capital?").selectOption("Within 30 days");
  await cont(page).click();
  await expect(page.getByRole("heading", { name: "Credit Report" })).toBeVisible();
}

test.describe("iPhone visitor", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
  test("instructions are collapsed, privacy notice and upload box are always visible, device is detected", async ({ page }) => {
    await toCredit(page);
    await expect(page.getByText("Your Privacy & Security")).toBeVisible();
    await expect(page.getByText("Drag and drop your credit report here")).toBeVisible();
    await expect(page.getByText("Step 1 – Log In to MyScoreIQ")).toBeHidden(); // collapsed by default
    await page.getByText("How to Download & Upload Your Credit Report").click();
    await expect(page.getByText("Step 1 – Log In to MyScoreIQ")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open MyScoreIQ" })).toHaveAttribute("target", "_blank");
    await expect(page.getByText("Your device", { exact: true })).toBeVisible();
    await expect(page.getByText("Spread two fingers apart").first()).toBeVisible(); // iPhone steps opened automatically
    await expect(page.getByText("Press Ctrl + P.").first()).toBeHidden();
    await page.getByText("Windows Laptop / Desktop").click();
    await expect(page.getByText("Press Ctrl + P.").first()).toBeVisible();
    await expect(page.getByText("Drag and drop your credit report here")).toBeVisible(); // upload stays visible when expanded
  });
});

test("authorization is required and upload shows a green check", async ({ page }) => {
  await toCredit(page);
  await page.locator("[data-field='f-file-report'] input[type=file]").first().setInputFiles(pdf("r.pdf"));
  await expect(page.getByLabel("Uploaded")).toBeVisible();
  await page.getByLabel("Experian FICO Score").fill("700");
  await page.getByLabel("TransUnion FICO Score").fill("700");
  await page.getByLabel("Equifax FICO Score").fill("700");
  await cont(page).click();
  await expect(page.getByText("Please authorize the review of your credit report")).toBeVisible();
  await page.getByLabel(/I authorize My Credit Results LLC/).check();
  await cont(page).click();
  await expect(page.getByRole("heading", { name: "Identity Documents" })).toBeVisible();
});
