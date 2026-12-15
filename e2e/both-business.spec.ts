import { expect, test } from "@playwright/test";
import { assertNoBrand, cont, creditAndIdentity, fillContact, mockState, pdf, pickPurpose, signAndSubmit, upload } from "./helpers";

test("both pathway: two opportunities, business debt, statements months, no leakage", async ({ page }) => {
  const email = `b${Date.now()}@example.com`;
  await page.goto("/apply");
  await fillContact(page, email);
  await page.getByRole("button", { name: "Continue to My Application" }).click();

  await page.getByText("Both", { exact: true }).click();
  await page.getByLabel("How much personal capital are you seeking?").fill("15000");
  await pickPurpose(page, /intended use of the personal capital/, "Med", "Medical Expenses");
  await page.getByLabel("How soon do you need access to capital?").selectOption("As soon as possible");
  await page.getByLabel("How much business capital are you seeking?").fill("80000");
  await pickPurpose(page, /intended use of the business capital/, "Work", "Working Capital");
  await page.getByLabel("How soon does your business need access to capital?").selectOption("1 to 3 months");
  await cont(page).click();

  await creditAndIdentity(page);

  await expect(page.getByRole("heading", { name: "Personal Income" })).toBeVisible();
  await page.getByLabel("Gross Monthly Personal Income").fill("5000");
  await page.getByLabel("Source of Personal Income").selectOption("Self Employment");
  await page.getByLabel("Tax returns", { exact: true }).check();
  await upload(page, "Upload Tax Returns", pdf("tax.pdf"));
  await cont(page).click();

  await expect(page.getByRole("heading", { name: "Business Details" })).toBeVisible();
  await assertNoBrand(page);
  await page.getByLabel("Legal Business Name").fill("Acme LLC");
  await page.getByLabel("Business Street Address").fill("9 Biz Rd");
  await page.locator("[data-field='f-bizCity'] input").fill("Tampa");
  await page.locator("[data-field='f-bizState'] select").selectOption("FL");
  await page.locator("[data-field='f-bizZip'] input").fill("33602");
  await page.getByLabel("Entity Type").selectOption("LLC");
  await page.locator("[data-field='f-industry'] select").selectOption("Retail");
  await page.getByLabel("Business Start Date month", { exact: true }).selectOption("01");
  await page.getByLabel("Business Start Date year", { exact: true }).selectOption("2022");
  await page.getByLabel("Your Ownership Percentage").fill("100");
  await page.getByLabel("Gross Monthly Business Revenue").fill("12000");
  await page.getByLabel("Annual Gross Business Revenue").fill("144000");
  await page.getByLabel("Bank statements", { exact: true }).check();
  await page.getByLabel("Business Bank or Credit Union Name").fill("Chase");
  await page.getByLabel("Bank Type").selectOption("Major or national bank");

  // 3 months only: must be rejected, then fixed
  const year = String(new Date().getFullYear());
  await upload(page, "Business Bank Statements", pdf("jan-mar.pdf"));
  const first = page.locator("[data-field='f-stmtFirst'] select"), last = page.locator("[data-field='f-stmtLast'] select");
  await first.nth(0).selectOption("01"); await first.nth(1).selectOption(year);
  await last.nth(0).selectOption("03"); await last.nth(1).selectOption(year);
  await cont(page).click();
  await expect(page.getByText(/cover 3 months\. Please provide 4 to 12/)).toBeVisible();
  await last.nth(0).selectOption("06");
  await cont(page).click();

  await expect(page.getByRole("heading", { name: "Business Debt" })).toBeVisible();
  await page.getByText("Yes", { exact: true }).click();
  await page.getByLabel("Total outstanding business debt").fill("50000");
  await page.getByLabel("Creditor Name").fill("OnDeck");
  await page.getByLabel("Financing Type").selectOption("Term loan");
  await page.getByLabel("Remaining Balance").fill("20000");
  await page.getByLabel("Payment Amount").fill("100");
  await page.getByLabel("Payment Frequency").selectOption("Daily");
  await expect(page.getByText("doesn't match the balances listed")).toBeVisible();
  await expect(page.getByText("$2,167")).toBeVisible();
  await cont(page).click();

  await signAndSubmit(page);
  const s = await mockState(page);
  const c = s.contacts.find((x: { email: string }) => x.email === email);
  expect(c.tags).toEqual(expect.arrayContaining(["yff personal", "yff business", "yff app submitted"]));
  expect(s.opps.filter((o: { contactId: string }) => o.contactId === c.id)).toHaveLength(2);
  expect(c.fields["YFF Debt Discrepancy"]).toBe("Yes");
  expect(c.fields["YFF Statement Months"]).toBe(6);
  expect(c.fields["YFF Business Start Date"]).toBe("2022-01-01");
});

test("business only: personal answers never written", async ({ page }) => {
  const email = `bo${Date.now()}@example.com`;
  await page.goto("/apply");
  await fillContact(page, email);
  await page.getByRole("button", { name: "Continue to My Application" }).click();
  // pick Personal first, fill it, then switch to Business: personal answers must be dropped
  await page.getByText("Personal Funding", { exact: true }).click();
  await page.getByLabel("How much personal capital are you seeking?").fill("9000");
  await page.getByText("Business Funding", { exact: true }).click();
  await expect(page.getByLabel("How much personal capital are you seeking?")).toHaveCount(0);
  await page.getByLabel("How much business capital are you seeking?").fill("40000");
  await pickPurpose(page, /intended use of the business capital/, "Payr", "Payroll");
  await page.getByLabel("How soon does your business need access to capital?").selectOption("Within 30 days");
  await cont(page).click();
  await creditAndIdentity(page);
  await expect(page.getByRole("heading", { name: "Business Details" })).toBeVisible();
  // startup exception
  await page.getByRole("button", { name: /Request a startup review/ }).click();
  await page.locator("#sr").fill("Brand new business");
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.getByLabel("Legal Business Name").fill("NewCo");
  await page.getByLabel("Business Street Address").fill("1 A St");
  await page.locator("[data-field='f-bizCity'] input").fill("Tampa");
  await page.locator("[data-field='f-bizState'] select").selectOption("FL");
  await page.locator("[data-field='f-bizZip'] input").fill("33602");
  await page.getByLabel("Entity Type").selectOption("LLC");
  await page.locator("[data-field='f-industry'] select").selectOption("Retail");
  await page.getByLabel("Business Start Date month", { exact: true }).selectOption("01");
  await page.getByLabel("Business Start Date year", { exact: true }).selectOption(String(new Date().getFullYear()));
  await page.getByLabel("Your Ownership Percentage").fill("100");
  await page.getByLabel("Gross Monthly Business Revenue").fill("9000");
  await page.getByLabel("Annual Gross Business Revenue").fill("40000");
  await page.getByLabel("Bank statements", { exact: true }).check();
  await cont(page).click();
  await page.getByText("No", { exact: true }).click();
  await cont(page).click();
  await signAndSubmit(page);
  const s = await mockState(page);
  const c = s.contacts.find((x: { email: string }) => x.email === email);
  expect(c.fields["YFF Personal Amount"]).toBeUndefined();
  expect(c.fields["YFF Business Amount"]).toBe(40000);
  expect(c.tags).toEqual(expect.arrayContaining(["yff startup review", "yff business"]));
  expect(c.tags).not.toContain("yff personal");
  expect(c.fields["YFF Startup Review"]).toBe("Yes");
});
