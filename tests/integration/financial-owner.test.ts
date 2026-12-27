import { it, expect, vi } from "vitest";
import { example } from "../../lib/domain/synthetic";
import { verifiedFinancialData } from "../../lib/security/financial-owner";
const state = vi.hoisted(() => ({ uid: "" }));
vi.mock("server-only", () => ({}));
vi.mock("../../lib/security/auth", () => ({
  verified: async () => (state.uid ? state : null),
}));
it("binds validation to an authenticated account and denies forged attestation", async () => {
  const { report, profile } = example(0);
  await expect(verifiedFinancialData(report, profile)).rejects.toThrow(
    "Authentication",
  );
  state.uid = example(1).report.userId;
  await expect(verifiedFinancialData(report, profile)).rejects.toThrow(
    "Ownership",
  );
  state.uid = profile.userId;
  await expect(verifiedFinancialData(report, profile)).resolves.toEqual({
    report,
    profile,
  });
  await expect(
    verifiedFinancialData(
      { ...report, verificationStatus: "source-verified" },
      profile,
    ),
  ).rejects.toThrow("Trusted");
});
