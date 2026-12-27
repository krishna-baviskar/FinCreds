import { it, expect } from "vitest";
import { parseMoney, parseDay } from "../../lib/documents/normalize";
import { detect } from "../../lib/parsers/bureau-detector";
it("normalizes rupees without inventing missing balances", () => {
  for (const n of ["Rs. 1,25,000.50", "INR 125000.50", "₹125,000.50"])
    expect(parseMoney(n)).toBe(12500050);
  for (const s of ["", "N/A", "Not reported", "--"])
    expect(parseMoney(s)).toBeNull();
  for (const s of ["1,20", "1.234", "1e3", "999999999999999999"])
    expect(() => parseMoney(s)).toThrow();
  expect(parseMoney("-50")).toBe(-5000);
});
it("requires explicit date conventions", () => {
  expect(parseDay("29 Feb 2024")).toBe("2024-02-29");
  expect(() => parseDay("29/02/2023")).toThrow();
  expect(() => parseDay("02-03-2024")).toThrow();
  expect(parseDay("02-03-2024", true)).toBe("2024-03-02");
});
it("does not identify a bureau from one keyword", () => {
  expect(detect(["TransUnion CIBIL"]).bureau).toBeNull();
});

it("abstains when a different adapter also has evidence", () => {
  const d = detect([
    "TransUnion CIBIL | Credit summary",
    "FC1 / TC / Portfolio",
    "Experian India | Credit summary",
    "Report",
    "Account A",
  ]);
  expect(d.bureau).toBeNull();
  expect(d.candidates.length).toBe(2);
});
