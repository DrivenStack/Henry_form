/**
 * Pure screening engine (no I/O). Ported from docs/reference/screening.js, plus manual credit review
 * and startup review rules. It only flags possible routes. It never approves or rejects anyone.
 */
export interface ScreeningSettings {
  personalMinFico: number; cdfiBelowFico: number; altMinFico: number; mcaMinRevenue: number; altMinRevenue: number;
  altMinMonths: number; reviewUnderMonths: number;
  banksMajor: string; banksRegional: string; banksCreditUnion: string; banksCommunity: string; banksFintech: string;
  altAcceptedTypes: string; altExtraAcceptedBanks: string; altBlockedBanks: string;
}
export const DEFAULT_SETTINGS: ScreeningSettings = {
  personalMinFico: 680, cdfiBelowFico: 680, altMinFico: 500, mcaMinRevenue: 8000, altMinRevenue: 8000, altMinMonths: 4, reviewUnderMonths: 12,
  banksMajor: "bank of america, bofa, chase, jpmorgan chase, wells fargo, citi, citibank, us bank, capital one, usaa",
  banksRegional: "regions, regions bank, fifth third, 5/3, keybank, key bank, huntington, m&t, m&t bank, first horizon, southstate, seacoast",
  banksCreditUnion: "navy federal, nfcu, penfed, pentagon federal, dcu, digital federal, alliant, becu, boeing employees, suncoast, vystar, space coast",
  banksCommunity: "none",
  banksFintech: "bluevine, chime, current, mercury, ally",
  altAcceptedTypes: "major, regional, credit union", altExtraAcceptedBanks: "none", altBlockedBanks: "none",
};

export interface ScreeningInput {
  fundingType: string;
  exScore?: unknown; eqScore?: unknown; tuScore?: unknown;
  manualCreditReview?: boolean;
  startupReview?: boolean;
  monthlyRevenue?: unknown;
  businessStartDate?: string;
  today?: string;
  bizBankName?: string; bizBankType?: string; bizBankCorrected?: string;
  hasStatements?: boolean;
  revenueVerified?: string; statementsVerified?: string;
  debtDiscrepancy?: boolean;
  personalAmount?: unknown; businessAmount?: unknown;
}

export interface ScreeningResult {
  lowestFico: number | ""; scoreBand: string; bureauScores: string;
  routePersonal: string; routeCdfi: string; routeMca: string; routeAlt: string;
  sendReferral: "Yes" | "No"; needsReview: "Yes" | "No";
  reviewFlags: string; followUps: string; monthsInBusiness: number | ""; bankSystemType: string; businessStage: string; reviewSummary: string;
}

const txt = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const isEmpty = (v: unknown) => ["", "none", "null", "undefined", "[]"].includes(txt(v).toLowerCase());
const num = (v: unknown): number | null => {
  const s = txt(v).replace(/[^0-9.\-]/g, "");
  if (s === "") return null;
  const n = Number(s);
  return isNaN(n) ? null : n;
};
const clean = (v: unknown) => txt(v).toLowerCase().replace(/[.,'’]/g, "").replace(/\s+/g, " ").trim();
const list = (v: unknown) => (isEmpty(v) ? [] : txt(v).split(",").map(clean).filter(Boolean));
const hasWord = (text: string, entry: string) => (" " + text + " ").includes(" " + entry + " ");
const listHas = (entries: string[], name: string) => entries.some((e) => hasWord(clean(name), e));
const money = (n: number | null) => (n === null ? "not given" : "$" + Math.round(n).toLocaleString("en-US"));
const show = (v: unknown) => (isEmpty(v) ? "not given" : txt(v));

export function screen(d: ScreeningInput, s: ScreeningSettings = DEFAULT_SETTINGS): ScreeningResult {
  const bankLists: Record<string, string[]> = {
    "Major Bank": list(s.banksMajor), "Regional Bank": list(s.banksRegional),
    "Credit Union": list(s.banksCreditUnion), "Community Bank": list(s.banksCommunity), "Fintech Bank": list(s.banksFintech),
  };
  const altAccepted = list(s.altAcceptedTypes), altExtra = list(s.altExtraAcceptedBanks), altBlocked = list(s.altBlockedBanks);
  const flags: string[] = [], followUps: string[] = [];

  const fType = clean(d.fundingType);
  const wantsPersonal = fType.startsWith("personal") || fType === "both";
  const wantsBusiness = fType.startsWith("business") || fType === "both";
  if (!wantsPersonal && !wantsBusiness) flags.push("Funding type is missing");

  const bureaus: [string, number | null][] = [["Experian", num(d.exScore)], ["Equifax", num(d.eqScore)], ["TransUnion", num(d.tuScore)]];
  const given = bureaus.filter((b) => b[1] !== null) as [string, number][];
  const missingBureaus = bureaus.filter((b) => b[1] === null).map((b) => b[0]);
  if (missingBureaus.length) flags.push("Missing FICO score for " + missingBureaus.join(", ") + ". Hold for a complete report.");
  given.forEach((b) => { if (b[1] < 300 || b[1] > 850) flags.push(b[0] + " score " + b[1] + " is outside 300 to 850"); });
  const allThree = given.length === 3;
  const scores = given.map((b) => b[1]);
  const lowest = scores.length ? Math.min(...scores) : null;
  const allAtLeast = (m: number) => allThree && scores.every((x) => x >= m);
  const allBelow = (m: number) => allThree && scores.every((x) => x < m);
  const anyBelow = (m: number) => scores.some((x) => x < m);
  let scoreBand = "Missing";
  if (allThree) scoreBand = allAtLeast(s.personalMinFico) ? "All 680 or higher" : allBelow(s.personalMinFico) ? "All below 680" : "Mixed";
  const bureauLines = bureaus.map((b) => b[0] + ": " + (b[1] === null ? "missing" : b[1] + ", " + (b[1] >= s.personalMinFico ? "at least " : "below ") + s.personalMinFico));

  const manual = !!d.manualCreditReview;
  if (manual) flags.push("Manual credit review requested. Henry review.");

  // Personal
  let routePersonal = "Not requested", personalReason = "", sendReferral: "Yes" | "No" = "No";
  if (wantsPersonal) {
    if (manual || !allThree) { routePersonal = "Henry review"; personalReason = "Not all three scores are available or a manual credit review was requested. Messages on hold."; }
    else if (scoreBand === "All 680 or higher") { routePersonal = "Personal funding review"; personalReason = "All three scores are " + s.personalMinFico + " or higher (lowest " + lowest + ")."; }
    else if (scoreBand === "All below 680") { routePersonal = "Credit repair referral"; sendReferral = "Yes"; personalReason = "All three scores are below " + s.personalMinFico + ". Send the My Credit Results referral email and SMS."; }
    else { routePersonal = "Henry review"; personalReason = "Mixed scores (some below " + s.personalMinFico + ", some " + s.personalMinFico + " or higher). Manual review. Hold both automatic messages."; flags.push("Mixed personal scores. Henry manual review."); }
  }

  // CDFI
  let routeCdfi = "Not a match", cdfiReason = "";
  if (scores.length && anyBelow(s.cdfiBelowFico)) { routeCdfi = "CDFI review"; cdfiReason = "At least one score is below " + s.cdfiBelowFico + ". Check for a community lender that serves the client's location and intended use of funds."; }
  else if (!scores.length) cdfiReason = "No scores yet.";
  else cdfiReason = "All scores are " + s.cdfiBelowFico + " or higher.";

  // Business
  let routeMca = "Not requested", routeAlt = "Not requested", mcaReason = "", altReason = "", months: number | null = null, bankSystemType = "", businessStage = "";
  if (wantsBusiness) {
    const revenue = num(d.monthlyRevenue);
    const start = Date.parse(txt(d.businessStartDate));
    const now = Date.parse(txt(d.today)) || Date.now();
    if (!isNaN(start)) months = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24 * 30.44)));
    const startup = !!d.startupReview;
    const bankName = txt(d.bizBankName);
    const hasStatements = !!d.hasStatements;
    const noBizAccount = startup || isEmpty(bankName);

    if (months === null) flags.push("Business start date is missing");
    else if (months < s.reviewUnderMonths) flags.push("Business is " + months + " months old (under " + s.reviewUnderMonths + "). Accept all available statements. Henry review.");
    if (startup) flags.push("Startup review requested. Henry review.");
    if (!clean(d.revenueVerified).startsWith("yes")) followUps.push("Monthly revenue not verified yet");
    if (!startup && !hasStatements) followUps.push("Business bank statements not uploaded");
    if (!clean(d.statementsVerified).startsWith("yes")) followUps.push("Bank statements not verified yet");

    if (revenue !== null && revenue >= s.mcaMinRevenue) {
      routeMca = "May qualify"; mcaReason = "Monthly revenue " + money(revenue) + " meets " + money(s.mcaMinRevenue) + ". No score cutoff.";
      if (months !== null && months < 4) followUps.push("MCA: business under 4 months (does not block the flag)");
      if (startup) followUps.push("MCA: startup review requested (does not block the flag)");
    } else { routeMca = "Not a match"; mcaReason = "Monthly revenue " + money(revenue) + " is under " + money(s.mcaMinRevenue) + "."; }

    let bankType = "", bankKnown = false;
    if (!isEmpty(bankName)) {
      let best = "", bestLen = 0;
      for (const type of Object.keys(bankLists)) for (const entry of bankLists[type]) if (hasWord(clean(bankName), entry) && entry.length > bestLen) { best = type; bestLen = entry.length; }
      bankSystemType = best || "Unrecognized";
      if (!isEmpty(d.bizBankCorrected)) { bankType = txt(d.bizBankCorrected); bankKnown = true; }
      else if (best) { bankType = best; bankKnown = true; }
      else { bankType = txt(d.bizBankType); flags.push('Business bank "' + bankName + '" is not on the lookup list. Confirm its type.'); }
    }
    const shortType = (t: string) => { const x = clean(t); if (x.startsWith("major")) return "major"; if (x.startsWith("regional")) return "regional"; if (x.startsWith("credit")) return "credit union"; if (x.startsWith("community")) return "community"; if (x.startsWith("online") || x.includes("fintech")) return "fintech"; return ""; };

    const miss: string[] = [], hold: string[] = [];
    if (!allThree) hold.push("not all three scores available");
    else if (allBelow(s.altMinFico)) miss.push("all scores under " + s.altMinFico);
    else if (anyBelow(s.altMinFico)) hold.push("scores fall on both sides of " + s.altMinFico + ", confirm which score the partner uses");
    if (revenue === null || revenue < s.altMinRevenue) miss.push("monthly revenue " + money(revenue) + " is under " + money(s.altMinRevenue));
    if (months === null) hold.push("start date missing");
    else if (months < s.altMinMonths) miss.push(months + " months in business is under " + s.altMinMonths);
    if (startup) miss.push("startup review requested (no standard bank statements)");
    else if (noBizAccount) miss.push("no business bank or credit union account");
    else if (listHas(altBlocked, bankName)) miss.push(bankName + " is on the partner's blocked list");
    else if (listHas(altExtra, bankName)) { /* partner confirmed this bank */ }
    else if (!bankKnown) hold.push(bankName + " is not on the lookup list");
    else if (!altAccepted.includes(shortType(bankType))) miss.push(bankName + " is " + bankType + ", which the partner does not accept");
    if (!startup && !hasStatements) miss.push("no business bank statements uploaded");
    routeAlt = miss.length ? "Not a match" : hold.length ? "Team confirm" : "May qualify";
    altReason = miss.length ? "Falls short: " + miss.join(", ") + "." : hold.length ? "Everything else fits. Team to confirm: " + hold.join(", ") + "." : "Meets all four requirements.";
    if (routeAlt === "Team confirm") flags.push("Alternative Lending: " + hold.join(", "));

    if (!allThree) businessStage = "Stage 1: Personal credit readiness (scores incomplete)";
    else if (lowest! < s.personalMinFico) businessStage = "Stage 1: Personal credit readiness (lowest " + lowest + ")";
    else businessStage = "Stage 2: Entry level PG funding candidate, planning range $10,000 to $50,000" + (lowest! >= 700 ? " (700+ preferred met)" : "");
  }
  if (routeCdfi === "CDFI review") flags.push("CDFI: internal location and purpose check");
  if (d.debtDiscrepancy) flags.push("Debt total does not match the listed balances.");

  const needsReview = flags.length ? "Yes" : "No";
  const personalText = wantsPersonal ? ["PERSONAL REQUEST: " + money(num(d.personalAmount)), "Personal Funding: " + routePersonal + ". " + personalReason].join("\n") : "";
  const businessText = wantsBusiness ? [
    "BUSINESS REQUEST: " + money(num(d.businessAmount)),
    (months === null ? "Start date missing" : months + " months in business") + ". Monthly revenue " + money(num(d.monthlyRevenue)) + ".",
    "Bank: " + (d.startupReview ? "startup review, no standard statements" : show(d.bizBankName) + " (lookup says " + (bankSystemType || "n/a") + ")"),
    "MCA / revenue based: " + routeMca + ". " + mcaReason,
    "Fulfillment Alternative Lending: " + routeAlt + ". " + altReason,
    "Planning stage: " + businessStage + ".",
  ].join("\n") : "";
  const summary = [
    "Funding type: " + show(d.fundingType) + ". Scores: " + scoreBand + ". Needs Henry: " + needsReview + ".",
    "Verified FICO scores:\n" + bureauLines.join("\n"),
    flags.length ? "Review flags:\n" + flags.map((x) => "- " + x).join("\n") : "Review flags: none",
    followUps.length ? "Follow up (does not block a flag):\n" + followUps.map((x) => "- " + x).join("\n") : "",
    personalText,
    "CDFI Loans: " + routeCdfi + ". " + cdfiReason,
    businessText,
    "Possible routes only. Not an approval. The lender makes the final decision.",
  ].filter(Boolean).join("\n\n");

  return {
    lowestFico: lowest === null ? "" : lowest, scoreBand, bureauScores: bureauLines.join("\n"),
    routePersonal, routeCdfi, routeMca, routeAlt, sendReferral, needsReview,
    reviewFlags: flags.join("\n") || "None", followUps: followUps.join("\n") || "None",
    monthsInBusiness: months === null ? "" : months, bankSystemType, businessStage: businessStage || "Not requested", reviewSummary: summary,
  };
}

/** Map GHL Custom Values (by name) onto settings, with defaults when missing. */
export function settingsFromCustomValues(vals: { name: string; value: string }[]): ScreeningSettings {
  const m = new Map(vals.map((v) => [v.name.trim().toLowerCase(), v.value]));
  const g = (n: string) => m.get(n.toLowerCase());
  const n = (name: string, def: number) => { const x = num(g(name)); return x === null ? def : x; };
  const t = (name: string, def: string) => (g(name) === undefined || g(name) === "" ? def : String(g(name)));
  const D = DEFAULT_SETTINGS;
  return {
    personalMinFico: n("YFF Personal Min FICO", D.personalMinFico), cdfiBelowFico: n("YFF CDFI Below FICO", D.cdfiBelowFico),
    altMinFico: n("YFF Alt Min FICO", D.altMinFico), mcaMinRevenue: n("YFF MCA Min Revenue", D.mcaMinRevenue),
    altMinRevenue: n("YFF Alt Min Revenue", D.altMinRevenue), altMinMonths: n("YFF Alt Min Months", D.altMinMonths),
    reviewUnderMonths: n("YFF Review Under Months", D.reviewUnderMonths),
    banksMajor: t("YFF Banks Major", D.banksMajor), banksRegional: t("YFF Banks Regional", D.banksRegional),
    banksCreditUnion: t("YFF Banks Credit Union", D.banksCreditUnion), banksCommunity: t("YFF Banks Community", D.banksCommunity), banksFintech: t("YFF Banks Fintech", D.banksFintech),
    altAcceptedTypes: t("YFF Alt Accepted Types", D.altAcceptedTypes), altExtraAcceptedBanks: t("YFF Alt Extra Accepted Banks", D.altExtraAcceptedBanks),
    altBlockedBanks: t("YFF Alt Blocked Banks", D.altBlockedBanks),
  };
}
