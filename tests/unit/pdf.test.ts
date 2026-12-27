import { it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import samples from "../fixtures/reports/samples.json";
import {
  validatePdf,
  extractPdf,
  extraction,
} from "../../lib/parsers/pdf-extractor";
import { parseBlocks, layout } from "../../lib/parsers/registry";
import { review } from "../../lib/documents/review";
import { advance, limits } from "../../lib/documents/model";
const first = Buffer.from(samples[0].bytes, "base64");
const uid = crypto.randomUUID(),
  stamp = "2025-01-01T00:00:00Z";
const check = (i: number) => {
  const original = parseBlocks(extraction.parse(samples[i].output).blocks);
  return {
    original,
    r: review(original.rows, original, uid, stamp, crypto.randomUUID(), true),
  };
};
it("validates PDF bytes, filenames, size, format and cancellation", async () => {
  expect(validatePdf(first, "application/pdf", "a.pdf")).toBe(samples[0].sha);
  for (const name of ["../a.pdf", "A:bad.pdf", "x.png"])
    expect(() => validatePdf(first, "application/pdf", name)).toThrow();
  expect(() => validatePdf(first, "image/png", "sample.pdf")).toThrow();
  expect(() =>
    validatePdf(Buffer.from("not pdf"), "application/pdf", "a.pdf"),
  ).toThrow();
  expect(() =>
    validatePdf(Buffer.alloc(limits.bytes + 1), "application/pdf", "a.pdf"),
  ).toThrow();
  await expect(
    extractPdf(first, undefined, AbortSignal.abort()),
  ).rejects.toThrow();
  await expect(extractPdf(first, undefined, undefined, 1)).rejects.toThrow(
    "timeout",
  );
  expect(() => advance("failed", "imported")).toThrow();
  expect(() => advance("cancelled", "confirmed")).toThrow();
  expect(advance("processing", "cancelled")).toBe("cancelled");
});
it.each([0, 1, 2, 3, 4])(
  "extracts marked synthetic adapter %i using live worker",
  async (i) => {
    const sample = samples[i],
      doc = await extractPdf(Buffer.from(sample.bytes, "base64"));
    expect(doc).toEqual(sample.output);
    expect(layout(doc.blocks).repeated).toBeGreaterThan(1);
    const { original, r } = check(i);
    expect(original.detection.bureau).toBe(i === 4 ? null : sample.title);
    if (i === 4) expect(r.report).toBeNull();
    else expect(r.errors).toEqual([]);
    expect(r.summary).toMatchObject({
      balance: 12500050,
      accounts: 2,
      history: 3,
      reportedScore: 735,
    });
    expect(r.fields.find((f) => f.id === "A.daysPastDue")?.page).toBe(2);
    if (i < 4)
      expect(r.report?.paymentHistory[2]).toMatchObject({
        paymentStatus: "unknown",
        rawStatusCode: "XU",
      });
  },
  30000,
);
it("retains corrections, gaps, warnings and contradictory status", () => {
  expect(check(5).r.report?.scoreRecord?.reportedScore).toBeNull();
  expect(check(6).r.report?.accounts[0].interestRate).toBeNull();
  expect(check(7).r.warnings.join()).toMatch(/Similar/);
  expect(check(8).r.errors.length).toBeGreaterThan(0);
  expect(() => check(9)).toThrow();
  const { original } = check(0),
    copy = structuredClone(original.rows);
  copy[1].values.outstandingBalancePaise = "20000";
  const r = review(copy, original, uid, stamp, crypto.randomUUID());
  expect(r.changes).toContain("A.outstandingBalancePaise");
  expect(
    r.fields.find((f) => f.id === "A.outstandingBalancePaise"),
  ).toMatchObject({
    raw: "Rs. 45,000.50",
    normalized: 2000000,
    corrected: true,
  });
});
function fixture(mode: string, secret = "") {
  const result = spawnSync(
    process.platform === "win32" ? "python" : "python3",
    [
      "-E",
      "-P",
      "-B",
      "-c",
      [
        "import sys,io",
        "from pypdf import PdfWriter",
        "from pypdf.generic import NameObject,TextStringObject",
        "writer=PdfWriter()",
        "writer.add_blank_page(width=300,height=200)",
        mode === "lock"
          ? "writer.encrypt(sys.stdin.read())"
          : mode === "pages"
            ? "for i in range(32): writer.add_blank_page(width=100,height=100)"
            : mode === "script"
              ? "writer.add_js('/* inert */')"
              : mode === "link"
                ? "writer.root_object[NameObject('/URI')]=TextStringObject('https://example.invalid')"
                : mode === "file"
                  ? "writer.add_attachment('test.txt',b'dummy')"
                  : "pass",
        "data=io.BytesIO()",
        "writer.write(data)",
        "sys.stdout.buffer.write(data.getvalue())",
      ].join("\n"),
    ],
    { input: secret },
  );
  return result.stdout;
}
it("prompts for a password, discards credentials and rejects active, empty and malformed files", async () => {
  await expect(
    extractPdf(Buffer.from(samples[10].bytes, "base64")),
  ).rejects.toThrow("scan");
  const secret = crypto.randomUUID(),
    locked = fixture("lock", secret);
  await expect(extractPdf(locked)).rejects.toThrow("password-required");
  await expect(extractPdf(locked, "invalid")).rejects.toThrow(
    "incorrect-password",
  );
  await expect(extractPdf(locked, secret)).rejects.toThrow("scan");
  await expect(extractPdf(fixture("pages"))).rejects.toThrow("pages");
  for (const mode of ["script", "link", "file"])
    await expect(extractPdf(fixture(mode))).rejects.toThrow("invalid");
  await expect(
    extractPdf(Buffer.from("%PDF-1.7\ninvalid\n%%EOF")),
  ).rejects.toThrow("invalid");
}, 60000);
