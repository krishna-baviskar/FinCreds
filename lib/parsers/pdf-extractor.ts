import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { z } from "zod";
import { limits } from "../documents/model";
export const block = z.strictObject({
  page: z.int().min(1).max(limits.pages),
  text: z.string().max(512),
  x: z.number(),
  y: z.number(),
  method: z.literal("pdf-text"),
  warnings: z.array(z.string()),
});
export type Block = z.output<typeof block>;
export const extraction = z.strictObject({
  pages: z.int().min(1).max(limits.pages),
  blocks: z.array(block).max(2001),
  empty: z.array(z.int()),
});
export interface OCRProvider {
  getCapabilities(): { available: boolean; local: boolean };
  extractPage(
    page: number,
  ): Promise<{ blocks: Block[]; confidence: "unknown" | "low" }>;
  extractDocument(): Promise<Block[]>;
}
export const noOCR: OCRProvider = {
  getCapabilities: () => ({ available: false, local: true }),
  async extractPage() {
    throw Error("Manual review required");
  },
  async extractDocument() {
    throw Error("Manual review required");
  },
};
export function validatePdf(bytes: Buffer, mime: string, name: string) {
  if (
    !/^[\p{L}\d _-]{1,76}\.pdf$/iu.test(name) ||
    mime !== "application/pdf" ||
    bytes.length > limits.bytes ||
    !/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(
      bytes.subarray(0, 10).toString("latin1"),
    ) ||
    !bytes.subarray(-32).toString("latin1").trimEnd().endsWith("%%EOF")
  )
    throw Error("invalid");
  return createHash("sha256").update(bytes).digest("hex");
}
function decode(output: string) {
  if (output.length > 800000) throw Error("limit");
  let value;
  try {
    value = JSON.parse(output);
  } catch {
    throw Error("invalid");
  }
  if (
    ["password-required", "incorrect-password", "scan", "pages"].includes(
      value?.error,
    )
  )
    throw Error(value.error);
  const data = extraction.safeParse(value);
  if (
    !data.success ||
    data.data.blocks.reduce((s, b) => s + b.text.length, 0) > limits.text
  )
    throw Error("invalid");
  return data.data;
}
let active = 0;
export async function extractPdf(
  bytes: Buffer,
  password?: string,
  signal?: AbortSignal,
  timeout = limits.timeout as number,
) {
  validatePdf(bytes, "application/pdf", "report.pdf");
  if (
    active >= limits.workers ||
    signal?.aborted ||
    (password?.length ?? 0) > 128
  )
    throw Error("unavailable");
  active++;
  try {
    const payload = JSON.stringify({
      bytes: bytes.toString("base64"),
      password,
    });
    const base = process.env.WORKERS_URL;
    if (base) {
      const deadline = AbortSignal.timeout(Math.min(timeout, limits.timeout));
      let output: string;
      try {
        const response = await fetch(
          new URL("extract", base.endsWith("/") ? base : base + "/"),
          {
            method: "POST",
            body: payload,
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            redirect: "error",
            signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
          },
        );
        if (!response.ok) throw Error();
        output = await response.text();
      } catch {
        throw Error(
          signal?.aborted
            ? "cancelled"
            : deadline.aborted
              ? "timeout"
              : "unavailable",
        );
      }
      return decode(output);
    }
    if (process.env.VERCEL === "1") throw Error("unavailable");
    return await new Promise<z.output<typeof extraction>>((resolve, reject) => {
      const child = spawn(
        process.platform === "win32" ? "python" : "python3",
        ["-E", "-P", "-B", join(process.cwd(), "workers", "extract.py")],
        {
          windowsHide: true,
          stdio: ["pipe", "pipe", "ignore"],
          env: {
            NODE_ENV: process.env.NODE_ENV,
            PATH: process.env.PATH,
            SYSTEMROOT: process.env.SYSTEMROOT,
            APPDATA: process.env.APPDATA,
            USERPROFILE: process.env.USERPROFILE,
          },
        },
      );
      let output = "",
        done = false;
      const finish = (reason: string) => {
        if (done) return;
        done = true;
        child.kill();
        reject(Error(reason));
      };
      const cancel = () => finish("cancelled");
      signal?.addEventListener("abort", cancel, { once: true });
      const timer = setTimeout(
        () => finish("timeout"),
        Math.min(timeout, limits.timeout),
      );
      child.once("error", () => finish("unavailable"));
      child.stdin.on("error", () => finish("invalid"));
      child.stdout.on("data", (chunk) => {
        output += chunk.toString();
        if (output.length > 800000) finish("limit");
      });
      child.once("close", () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", cancel);
        if (done) return;
        try {
          const data = decode(output);
          done = true;
          resolve(data);
        } catch (error) {
          finish(error instanceof Error ? error.message : "invalid");
        }
      });
      child.stdin.end(payload);
    });
  } finally {
    active--;
  }
}
