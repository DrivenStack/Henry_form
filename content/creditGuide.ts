/**
 * Client-facing text for the Credit Report step. Edit here; no code changes needed.
 * Two different MyScoreIQ links are used on purpose:
 *  - MYSCOREIQ_URL (content/legal.ts): the referral link, for NEW customers only.
 *  - MYSCOREIQ_LOGIN_URL: the general site, for EXISTING members signing in.
 */
export const MYSCOREIQ_LOGIN_URL = "https://www.myscoreiq.com";

export const CREDIT_INTRO = "Please upload your most recent MyScoreIQ three-bureau credit report for review.";

export const PRIVACY_NOTICE = [
  "Your personal and financial information is securely stored in an encrypted portal and is only accessible to authorized members of the My Credit Results LLC team.",
  "Your information will NOT be shared with any financial institutions, including major banks, regional banks, community banks, credit unions, fintech banks, or alternative lenders.",
  "Your privacy is our priority.",
];

export const ENROLL = {
  newTitle: "New to MyScoreIQ?",
  newText: "Enroll in MyScoreIQ to access your three-bureau credit report and FICO® scores.",
  newButton: "Enroll in MyScoreIQ",
  price: ["$1 for the first 7 days.", "$37.86 per month thereafter unless canceled."],
  newAfter: "Once enrolled, access your credit report, save it to your device, and return to this application to upload it.",
  memberTitle: "Already a MyScoreIQ Member?",
  memberText: "If you already have a MyScoreIQ account with access to all three FICO® scores, you can skip enrollment.",
  memberButton: "Sign In to MyScoreIQ",
  haveTitle: "Already Have Your Credit Report?",
  haveText: "You may proceed directly to the document upload section below.",
};

export const HELP_TITLE = "Need Help Accessing, Downloading or Uploading Your Credit Report?";

export const GUIDE_STEPS: { title: string; blocks: { heading?: string; items?: string[]; text?: string; note?: string }[] }[] = [
  {
    title: "Step 1 – Access Your MyScoreIQ Account",
    blocks: [
      { heading: "If you are a new customer:", items: ["Select Enroll in MyScoreIQ.", "Complete your enrollment.", "Create your username and password.", "Create your security PIN if prompted.", "Complete your identity verification.", "Once you have access to your dashboard, continue to Step 3."] },
      { heading: "If you already have an account:", items: ["Select Sign In to MyScoreIQ.", "Select the member login option on the website.", "Enter your username and password.", "Select Login."], text: "If you forgot your login information, select Forgot Username or Password." },
    ],
  },
  {
    title: "Step 2 – Complete Your Security Verification",
    blocks: [
      { items: ["MyScoreIQ may ask you to answer a security question.", "If prompted, enter the last four digits of your Social Security number or the security PIN you created during enrollment, depending on which is requested.", "Select Submit.", "Wait for your dashboard to appear."], note: "🔒 Only enter this information directly on the official MyScoreIQ website." },
    ],
  },
  {
    title: "Step 3 – Access Your Credit Report",
    blocks: [
      { items: ["Locate your three FICO® credit scores.", "Scroll down below your credit scores.", "Select the turquoise button labeled VIEW MOST RECENT REPORT.", "Wait for your complete credit report to open."], text: "Important: You do not need to select PURCHASE REPORT to access your existing credit report." },
    ],
  },
  {
    title: "Step 4 – Download Your Credit Report",
    blocks: [
      { items: ["Locate the heading Three Bureau Credit Report.", "Confirm that your most recent report is selected under Report History.", "Look for the following two options near the top-right corner: 🖨️ Print this page and 📥 Download this report.", "Select Download this report.", "Save your credit report to your device."], text: "If you have difficulty downloading your credit report, you may submit screenshots instead." },
    ],
  },
];

export const DEVICE_INTRO = "Choose your device for download and screenshot instructions:";

export const UPLOAD_STEPS = [
  "Return to your funding application.",
  "Select Choose Files or Select From Photo Library.",
  "Locate your saved PDF or screenshots.",
  "Select the files you want to upload.",
  "Wait until each file reaches 100% and displays a green checkmark.",
  "Select Add More Files if necessary.",
  "Review your uploaded documents.",
  "Complete the authorization checkbox.",
  "Select Save & Continue.",
];

export const REQUIREMENTS_TITLE = "What Information Do We Need?";
export const REQUIREMENTS_INTRO = "You may upload a complete PDF or multiple screenshots directly from MyScoreIQ. Please make sure we can clearly see the following information:";
export const REPORT_REQUIREMENTS = [
  "Experian, Equifax, and TransUnion.",
  "All three FICO® credit scores.",
  "Full name and personal information.",
  "Credit report date.",
  "Credit summary.",
  "Open and closed accounts.",
  "Account balances and credit limits.",
  "Payment history.",
  "Credit inquiries.",
  "Negative accounts, if applicable.",
];
export const SCREENSHOT_SECTIONS = ["Personal Information", "Credit Score", "Summary", "Account History", "Inquiries"];
export const REQUIREMENTS_FOOTER = [
  "Upload as many screenshots as necessary to show your complete credit profile.",
  "All information must come directly from MyScoreIQ.",
  "Please do not submit screenshots containing your password, security PIN, or security verification answers.",
];

export const UPLOAD_BOX = {
  title: "Upload Your MyScoreIQ Credit Report",
  text: "Upload your complete credit report as a PDF or submit multiple screenshots directly from your MyScoreIQ account.",
  drag: "Drag and drop your files here",
  formats: "Accepted formats — PDF, JPG, JPEG, PNG, and HEIC",
  secure: "Secure & Encrypted Upload",
};

export const ASSISTANCE = {
  title: "Need Assistance?",
  text: "Having trouble accessing, downloading, or uploading your credit report? Please contact our support team, and we will gladly walk you through the process.",
};

export type DeviceKey = "iphone" | "ipad" | "mac" | "android-phone" | "android-tablet" | "windows" | "chromebook";

export const DEVICES: { key: DeviceKey; label: string; icon: string; download: string[]; downloadNote?: string; shots: string[] }[] = [
  { key: "iphone", label: "iPhone", icon: "🍎", download: ["Open MyScoreIQ using Safari.", "Select View Most Recent Report.", "Select Download this report.", "Tap Download if prompted.", "If the report opens on your screen, tap the Share icon.", "Select Save to Files.", "Choose On My iPhone or iCloud Drive.", "Tap Save.", "Find your report in the Files app."],
    shots: ["Press the Side and Volume Up buttons together, then release.", "If your iPhone has a Home button, press the Home and Side or Top buttons together.", "Scroll down and repeat until all required information is captured.", "Find your screenshots in the Photos app."] },
  { key: "ipad", label: "iPad", icon: "🍎", download: ["Open MyScoreIQ using Safari.", "Select View Most Recent Report.", "Select Download this report.", "Tap Download if prompted.", "If the report opens, tap the Share icon.", "Select Save to Files.", "Choose On My iPad or iCloud Drive.", "Tap Save."],
    shots: ["Press the Top button and either Volume button together.", "If your iPad has a Home button, press the Home and Top buttons together.", "Scroll down and repeat.", "Find your screenshots in the Photos app."] },
  { key: "mac", label: "MacBook / MacBook Air / MacBook Pro / iMac", icon: "💻", download: ["Open MyScoreIQ using Safari or Google Chrome.", "Select View Most Recent Report.", "Click Download this report.", "Allow the download if prompted.", "Open Finder.", "Select Downloads to locate your report."], downloadNote: "If the download does not work, select Print this page and choose Save as PDF.",
    shots: ["Press Command (⌘) + Shift + 4.", "Click and drag over the information you want to capture.", "Release your mouse or trackpad.", "Scroll down and repeat.", "Find your screenshots on your Desktop or designated screenshots folder."] },
  { key: "android-phone", label: "Android Smartphone", icon: "📱", download: ["Open MyScoreIQ using Google Chrome.", "Select View Most Recent Report.", "Tap Download this report.", "Confirm the download if prompted.", "Open the Files or My Files app.", "Select Downloads."],
    shots: ["Press the Power and Volume Down buttons together, then release.", "Scroll down and repeat.", "Find your screenshots in Gallery or Google Photos."] },
  { key: "android-tablet", label: "Android Tablet", icon: "📱", download: ["Open MyScoreIQ using Google Chrome.", "Select View Most Recent Report.", "Tap Download this report.", "Confirm the download if prompted.", "Open the Files or My Files app.", "Select Downloads."],
    shots: ["Press the Power and Volume Down buttons together, then release.", "Scroll down and capture each required section.", "Find your screenshots in Gallery or Google Photos."] },
  { key: "windows", label: "Windows PC / Laptop / Desktop", icon: "🖥️", download: ["Open MyScoreIQ using Google Chrome or Microsoft Edge.", "Select View Most Recent Report.", "Click Download this report.", "Select Save if prompted.", "Open File Explorer.", "Select Downloads."], downloadNote: "If the download does not work, select Print this page, then choose Save as PDF or Microsoft Print to PDF.",
    shots: ["Press Windows Key + Shift + S.", "Select the area you want to capture.", "Click the screenshot notification.", "Save the image to your Pictures or Downloads folder.", "Scroll down and repeat."] },
  { key: "chromebook", label: "Chromebook", icon: "💻", download: ["Open MyScoreIQ using Google Chrome.", "Select View Most Recent Report.", "Click Download this report.", "Confirm the download if prompted.", "Open the Files app.", "Select Downloads."],
    shots: ["Press Ctrl + Shift + Show Windows.", "Select the area you want to capture.", "Capture the screenshot.", "Scroll down and repeat.", "Find your screenshots in the Downloads folder."] },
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
