import { expect, test } from "@playwright/test";
import { assertNoBrand, fillContact, mockState, pdf, png, upload } from "./helpers";

test("personal pathway end to end, no internal brand text, idempotent data", async ({ page }) => {
  const email = `p${Date.now()}@example.com`;
  await page.goto("/");
  await assertNoBrand(page);
  await page.getByRole("link", { name: "Start My Funding Application" }).click();
  await expect(page.getByRole("heading", { name: "Your Information" })).toBeVisible();
  await assertNoBrand(page);

  const cont = page.getByRole("button", { name: "Continue to My Application" });
  await expect(cont).toBeDisabled();
  await fillContact(page, email);
  await expect(cont).toBeEnabled();
  await cont.click();

  // funding
  await expect(page.getByRole("heading", { name: "Funding Request" })).toBeVisible();
  await assertNoBrand(page);
  await page.getByText("Personal Funding", { exact: true }).click();
  await page.getByLabel("How much personal capital are you seeking?").fill("25000");
  await page.getByRole("combobox", { name: /intended use of the personal capital/ }).fill("Edu");
  await page.getByRole("option", { name: "Education" }).click();
  await page.getByLabel("How soon do you need access to capital?").selectOption("Within 30 days");
  await page.getByRole("button", { name: /^(Save & )?Continue$/ }).click();

  // credit
  await expect(page.getByRole("heading", { name: "Credit Report", exact: true })).toBeVisible();
  await assertNoBrand(page);
  await page.getByRole("button", { name: /^(Save & )?Continue$/ }).click();
  await expect(page.getByText("Please upload your MyScoreIQ credit report")).toBeVisible();
  await expect(page.getByText("Please authorize the review of your credit report")).toBeVisible();
  await upload(page, "Upload Your MyScoreIQ Credit Report", pdf("report.pdf"));
  await page.getByLabel(/I authorize My Credit Results LLC/).check();
  await page.getByLabel("Experian FICO Score").fill("700");
  await page.getByLabel("TransUnion FICO Score").fill("710");
  await page.getByLabel("Equifax FICO Score").fill("720");
  await page.getByRole("button", { name: /^(Save & )?Continue$/ }).click();

  // identity (replace + remove)
  await expect(page.getByRole("heading", { name: "Identity Documents" })).toBeVisible();
  await upload(page, "Photo ID or Driver", png("id1.png"));
  await page.locator("[data-field='f-file-photoId']").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("id1.png")).toHaveCount(0);
  await upload(page, "Photo ID or Driver", png("id2.png"));
  await upload(page, "Copy of Social Security Card", png("ssn.png"));
  await upload(page, "Proof of Address", pdf("bill.pdf"));
  await page.getByRole("button", { name: /^(Save & )?Continue$/ }).click();

  // income
  await expect(page.getByRole("heading", { name: "Personal Income" })).toBeVisible();
  await page.getByLabel("Gross Monthly Personal Income").fill("6000");
  await page.getByLabel("Source of Personal Income").selectOption("Employment");
  await page.getByLabel("Pay stubs").check();
  await upload(page, "Upload Pay Stubs", pdf("stub.pdf"));
  await page.getByRole("button", { name: /^(Save & )?Continue$/ }).click();

  // review + sign
  await expect(page.getByRole("heading", { name: "Review and Sign" })).toBeVisible();
  await assertNoBrand(page);
  await expect(page.getByText("stub.pdf")).toBeVisible();
  await page.getByRole("button", { name: "Submit My Funding Application" }).click();
  await expect(page.getByText("Please accept the Application Review Authorization.")).toBeVisible();
  await page.getByLabel(/Application Review Authorization/).check();
  await page.getByLabel("Full Legal Name").fill("Test Client");
  await page.getByLabel(/I adopt the signature/).check();
  await page.getByRole("button", { name: "Submit My Funding Application" }).click();
  await expect(page.getByRole("heading", { name: "Application Successfully Submitted" })).toBeVisible();
  await assertNoBrand(page);

  const s = await mockState(page);
  const c = s.contacts.find((x: { email: string }) => x.email === email);
  expect(c.tags).toEqual(expect.arrayContaining(["yff app submitted", "yff personal", "yff docs complete"]));
  expect(c.tags).not.toContain("yff business");
  expect(c.fields["YFF Application Status"]).toBe("Submitted");
  expect(c.fields["YFF Report Status"]).toBe("Pending");
  expect(c.fields["YFF Experian FICO"]).toBe(700);
  expect(c.fields["YFF Business Amount"]).toBeUndefined();
  expect(c.fields["YFF Signature Name"]).toBe("Test Client");
  expect(s.opps.filter((o: { contactId: string }) => o.contactId === c.id)).toHaveLength(1);
});

test("credit step offers MyScoreIQ enrollment in a new tab", async ({ page }) => {
  await page.goto("/apply");
  await fillContact(page, `m${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Continue to My Application" }).click();
  await page.getByText("Personal Funding", { exact: true }).click();
  await page.getByLabel("How much personal capital are you seeking?").fill("5000");
  await page.getByRole("combobox", { name: /intended use of the personal capital/ }).fill("Edu");
  await page.getByRole("option", { name: "Education" }).click();
  await page.getByLabel("How soon do you need access to capital?").selectOption("Within 30 days");
  await page.getByRole("button", { name: /^(Save & )?Continue$/ }).click();
  await expect(page.getByRole("heading", { name: "Credit Report", exact: true })).toBeVisible();
  const link = page.getByRole("link", { name: "Enroll in MyScoreIQ" });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("href", /offercode=432141Y9/);
});
