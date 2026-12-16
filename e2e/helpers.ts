import { expect, type Page } from "@playwright/test";

export const pdf = (name = "doc.pdf") => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") });
export const png = (name = "id.png") => ({ name, mimeType: "image/png", buffer: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]) });

export async function assertNoBrand(page: Page) {
  const text = await page.locator("body").innerText();
  const title = await page.title();
  expect(text + title).not.toMatch(/YFF/);
}

export async function fillContact(page: Page, email: string) {
  await page.getByLabel("First Name").fill("Test");
  await page.getByLabel("Last Name").fill("Client");
  await page.getByLabel("Residential Street Address").fill("1 Main St");
  await page.getByLabel("City").fill("Miami");
  await page.getByLabel("State").selectOption("FL");
  await page.getByLabel("ZIP Code").fill("33101");
  await page.getByLabel("Mobile Phone Number").fill("3055551234");
  await page.getByLabel("Email Address").fill(email);
  await page.getByLabel(/I agree to receive SMS text messages and emails/).check();
}

export async function mockState(page: Page) {
  return (await page.request.get("/api/mock-state")).json();
}

export async function upload(page: Page, label: string | RegExp, file: ReturnType<typeof pdf>) {
  const field = page.locator("[data-field^='f-file']").filter({ hasText: label });
  await field.locator("input[type=file]").first().setInputFiles(file);
  await expect(field.getByText(file.name)).toBeVisible();
}

export const cont = (page: Page) => page.getByRole("button", { name: /^(Save & )?Continue$/ });

export async function pickPurpose(page: Page, nameRe: RegExp, search: string, option: string) {
  await page.getByRole("combobox", { name: nameRe }).fill(search);
  await page.getByRole("option", { name: option }).click();
}

export async function creditAndIdentity(page: Page) {
  await expect(page.getByRole("heading", { name: "Credit Report", exact: true })).toBeVisible();
  await upload(page, "Upload Your MyScoreIQ Credit Report", pdf("report.pdf"));
  await page.getByLabel(/I authorize My Credit Results LLC/).check();
  await page.getByLabel("Experian FICO Score").fill("675");
  await page.getByLabel("TransUnion FICO Score").fill("690");
  await page.getByLabel("Equifax FICO Score").fill("705");
  await cont(page).click();
  await expect(page.getByRole("heading", { name: "Identity Documents" })).toBeVisible();
  await upload(page, "Photo ID or Driver", png("id.png"));
  await upload(page, "Copy of Social Security Card", png("ssn.png"));
  await upload(page, "Proof of Address", pdf("bill.pdf"));
  await cont(page).click();
}

export async function signAndSubmit(page: Page) {
  await expect(page.getByRole("heading", { name: "Review and Sign" })).toBeVisible();
  await page.getByLabel(/Application Review Authorization/).check();
  await page.getByLabel("Full Legal Name").fill("Test Client");
  await page.getByLabel(/I adopt the signature/).check();
  await page.getByRole("button", { name: "Submit My Funding Application" }).click();
  await expect(page.getByRole("heading", { name: "Application Successfully Submitted" })).toBeVisible();
}
