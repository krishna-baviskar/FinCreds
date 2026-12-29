import { describe, it, expect } from "vitest";
import { platform, listing } from "../../lib/download";
describe("store destinations", () => {
  it("keeps desktop neutral and prioritises mobile devices", () => {
    expect(platform("Android")).toBe("android");
    expect(platform("iPhone")).toBe("ios");
    expect(platform("Windows")).toBeNull();
  });
  it("accepts only the appropriate store and strips tracking", () => {
    expect(
      listing(
        "https://play.google.com/store/apps/details?id=com.example.app&referrer=test",
        "android",
      ),
    ).toBe("https://play.google.com/store/apps/details?id=com.example.app");
    expect(
      listing("https://apps.apple.com/in/app/name/id123456", "ios"),
    ).toBeTruthy();
    for (const v of [
      undefined,
      "javascript:alert(1)",
      "https://apps.apple.com.example.org/app/id123",
      "https://apps.apple.com/",
    ])
      expect(listing(v, "ios")).toBeNull();
  });
});
