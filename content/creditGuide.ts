/**
 * Client-facing text for the Credit Report step. Edit here; no code changes needed.
 * NOTE: the device steps below are standard "save the report page as a PDF" steps written as a starting point.
 * Replace them with Henry's own device instructions before launch.
 */
export const MYSCOREIQ_LOGIN_URL = "https://member.myscoreiq.com/";

export const CREDIT_INTRO = "Please upload your most recent MyScoreIQ three-bureau credit report for review.";

export const PRIVACY_NOTICE =
  "Your information is securely stored in an encrypted portal and is only accessible to authorized members of the My Credit Results LLC team. Your information will not be shared with any financial institutions, including major banks, regional banks, community banks, credit unions, fintech banks, or alternative lenders.";

export const UPLOAD_STEPS = [
  "Return to your funding application.",
  "Select Choose File.",
  "Locate your saved PDF document.",
  "Select your credit report.",
  "Wait for the upload to reach 100%.",
  "Complete the authorization checkbox.",
  "Select Continue.",
];

export const REPORT_REQUIREMENTS = [
  "All three credit bureaus (Experian, Equifax and TransUnion).",
  "All three FICO® scores.",
  "Full name and report date.",
  "Complete credit report, including all pages.",
  "PDF format only.",
];

export type DeviceKey = "iphone" | "ipad" | "mac" | "android-phone" | "android-tablet" | "windows" | "chromebook";

const open = "Log in to MyScoreIQ and open your three-bureau credit report so the whole report is on your screen.";
const check = "Open the saved file and confirm it shows all three bureaus, all three FICO® scores and every page.";

export const DEVICES: { key: DeviceKey; label: string; steps: string[] }[] = [
  { key: "iphone", label: "iPhone", steps: [open, "Tap the Share button (a square with an arrow) at the bottom of Safari.", "Scroll down and tap Print.", "Spread two fingers apart on the small page preview to open it as a PDF.", "Tap the Share button again, then tap Save to Files and choose a folder.", check] },
  { key: "ipad", label: "iPad", steps: [open, "Tap the Share button at the top of Safari.", "Tap Print.", "Spread two fingers apart on the page preview to open it as a PDF.", "Tap the Share button, then tap Save to Files and choose a folder.", check] },
  { key: "mac", label: "MacBook / iMac", steps: [open, "Press Command + P (or choose File, then Print).", "Click the PDF menu at the bottom left of the print window and choose Save as PDF.", "Name the file, choose where to save it, and click Save.", check] },
  { key: "android-phone", label: "Android Smartphone", steps: [open, "Tap the three-dot menu in Chrome, then tap Share, then Print.", "Under Save to, choose Save as PDF.", "Tap the round PDF button, name the file, and tap Save.", check] },
  { key: "android-tablet", label: "Android Tablet", steps: [open, "Tap the three-dot menu in Chrome, then tap Share, then Print.", "Under Save to, choose Save as PDF.", "Tap the round PDF button, name the file, and tap Save.", check] },
  { key: "windows", label: "Windows Laptop / Desktop", steps: [open, "Press Ctrl + P.", "Next to Destination (or Printer), choose Save as PDF.", "Click Save, choose a folder, and click Save again.", check] },
  { key: "chromebook", label: "Chromebook", steps: [open, "Press Ctrl + P.", "Next to Destination, choose Save as PDF.", "Click Save and choose Downloads (or another folder).", check] },
];

/** Best guess of the visitor's device from the browser. Returns null when unsure. */
export function detectDevice(): DeviceKey | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  if (/CrOS/.test(ua)) return "chromebook";
  if (/iPhone|iPod/.test(ua)) return "iphone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ipad";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "android-phone" : "android-tablet";
  if (/Windows/.test(ua)) return "windows";
  if (/Macintosh/.test(ua)) return "mac";
  return null;
}
