import { describe, it, expect, beforeAll } from "vitest";

describe("opportunities with a single shared pipeline", () => {
  beforeAll(() => { process.env.GHL_MODE = "mock"; });
  it("Both creates one combined opportunity; single types create one each", async () => {
    const { mockStore } = await import("../lib/ghl/api");
    const { moveOpportunities } = await import("../lib/ghl/service");
    const s = mockStore();
    s.pipelines = s.pipelines.filter((p) => p.name === "YFF Personal Funding").map((p) => ({ ...p, id: "shared", name: "YFF Funding Applications" }));
    await moveOpportunities("c1", "A B", "Both", "Application Started", 100, 200);
    const mine = () => [...s.opps.values()].filter((o) => o.contactId === "c1");
    expect(mine()).toHaveLength(1);
    expect(mine()[0].monetaryValue).toBe(300);
    await moveOpportunities("c2", "C D", "Personal Funding", "Application Started", 50);
    expect([...s.opps.values()].filter((o) => o.contactId === "c2")).toHaveLength(1);
  });
});
