/** Editable option lists. Henry may change these. */
export const PERSONAL_PURPOSES = [
  "Debt Consolidation", "Home Improvement", "Major Purchase", "Medical Expenses", "Education",
  "Vehicle Purchase", "Moving or Relocation", "Wedding or Event", "Emergency Expenses", "Personal Expenses", "Other",
] as const;

export const BUSINESS_PURPOSES = [
  "Marketing and Advertising", "Business Expansion", "Working Capital", "Equipment Financing", "Inventory Purchases",
  "Payroll", "Startup Capital", "Acquisition", "Commercial Real Estate", "Renovations", "Additional Location",
  "Vehicles", "Technology", "Debt Consolidation", "Refinancing", "Cash Flow", "Emergency Expenses", "Franchise",
  "Product Development", "Seasonal Expenses", "Other",
] as const;

export const TIMELINES = ["As soon as possible", "Within 30 days", "1 to 3 months", "3 to 6 months", "More than 6 months"] as const;
export const FUNDING_TYPES = ["Personal Funding", "Business Funding", "Both"] as const;
export const INCOME_SOURCES = ["Employment", "Self Employment", "Benefits", "Retirement or Pension", "Other"] as const;
export const PERSONAL_PROOF = ["Pay stubs", "Bank statements", "Tax returns", "Other"] as const;
export const BUSINESS_PROOF = ["Bank statements", "Tax returns", "Profit and loss statement", "Other"] as const;
export const ENTITY_TYPES = ["LLC", "Corporation", "S Corporation", "Partnership", "Sole Proprietorship", "Nonprofit", "Other"] as const;
export const BANK_TYPES = ["Major Bank", "Regional Bank", "Credit Union", "Community Bank", "Fintech Bank"] as const;
/** Values used before the list was simplified. Old drafts and old GHL records are mapped to the new names. */
export const LEGACY_BANK_TYPES: Record<string, string> = {
  "Major or national bank": "Major Bank", "Regional bank": "Regional Bank", "Credit union": "Credit Union", "Online or fintech provider": "Fintech Bank",
};
export const FINANCING_TYPES = ["Term loan", "Line of credit", "Merchant cash advance", "Equipment financing", "SBA loan", "Business credit card", "Other"] as const;
export const PAY_FREQ = ["Daily", "Weekly", "Every 2 weeks", "Monthly"] as const;
export const INDUSTRIES = [
  "Accounting and Bookkeeping", "Agriculture", "Automotive", "Beauty and Personal Care", "Construction", "Consulting",
  "E-commerce", "Education and Training", "Entertainment", "Financial Services", "Food and Beverage", "Healthcare",
  "Hospitality", "Insurance", "Landscaping", "Legal Services", "Logistics and Transportation", "Manufacturing",
  "Marketing and Advertising", "Real Estate", "Restaurant", "Retail", "Technology", "Trucking", "Wholesale", "Other",
] as const;
export const US_STATES: [string, string][] = [
  ["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],
  ["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],
  ["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],
  ["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],
  ["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],
  ["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],
  ["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],
  ["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],
];
