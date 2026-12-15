import { describe, it, expect } from "vitest";
import { allow } from "../lib/app/ratelimit";

describe("rate limit", () => {
  it("blocks after the limit per ip and bucket", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "9.9.9.9" } });
    const other = new Request("http://x", { headers: { "x-forwarded-for": "8.8.8.8" } });
    for (let i = 0; i < 5; i++) expect(allow("resume-t", req, 5)).toBe(true);
    expect(allow("resume-t", req, 5)).toBe(false);
    expect(allow("resume-t", other, 5)).toBe(true);
    expect(allow("save-t", req, 5)).toBe(true);
  });
});
