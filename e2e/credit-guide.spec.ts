import { expect, test } from "@playwright/test";
import { cont, fillContact, pdf, png } from "./helpers";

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
  await expect(page.getByRole("heading", { name: "Credit Report", exact: true })).toBeVisible();
}

test.describe("iPhone visitor", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
  test("instructions are collapsed, privacy notice and upload box are always visible, device is detected", async ({ page }) => {
    await toCredit(page);
    await expect(page.getByText("Your Privacy & Security")).toBeVisible();
    await expect(page.getByText("Drag and drop your files here")).toBeVisible();
    await expect(page.getByText("Step 1 – Access Your MyScoreIQ Account")).toBeHidden(); // collapsed by default
    await page.getByText("Need Help Accessing, Downloading or Uploading Your Credit Report?").click();
    await expect(page.getByText("Step 1 – Access Your MyScoreIQ Account")).toBeVisible();
    await expect(page.getByText("Your device", { exact: true })).toBeVisible();
    await expect(page.getByText("Choose On My iPhone or iCloud Drive.")).toBeVisible(); // iPhone steps opened automatically
    await expect(page.getByText("Press Windows Key + Shift + S.")).toBeHidden();
    await page.getByText("Windows PC / Laptop / Desktop").click();
    await expect(page.getByText("Press Windows Key + Shift + S.")).toBeVisible();
    await expect(page.getByText("Drag and drop your files here")).toBeVisible(); // upload stays visible when expanded
  });
});

test("two different MyScoreIQ links open in new tabs, and the upload accepts several files and screenshots", async ({ page }) => {
  await toCredit(page);
  const enroll = page.getByRole("link", { name: "Enroll in MyScoreIQ" });
  await expect(enroll).toHaveAttribute("href", /offercode=432141Y9/);
  await expect(enroll).toHaveAttribute("target", "_blank");
  const signIn = page.getByRole("link", { name: "Sign In to MyScoreIQ" });
  await expect(signIn).toHaveAttribute("href", "https://www.myscoreiq.com");
  await expect(signIn).toHaveAttribute("target", "_blank");
  await expect(page.getByText("$37.86 per month thereafter unless canceled.")).toBeVisible();
  await expect(page.getByText("Need Assistance?")).toBeVisible();
  const input = page.locator("[data-field='f-file-report'] input[type=file]").first();
  await input.setInputFiles([png("shot1.png"), png("shot2.png")]);
  await expect(page.getByText("shot1.png")).toBeVisible();
  await expect(page.getByText("shot2.png")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add More Files" })).toBeVisible();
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
