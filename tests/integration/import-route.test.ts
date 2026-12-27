import { vi, expect, it, afterEach } from "vitest";
import { importRoute } from "../../lib/security/import-route";
import { consentVersion } from "../../lib/documents/model";
import samples from "../fixtures/reports/samples.json";
const state = vi.hoisted(() => ({ uid: "", allowed: true, rpc: vi.fn() }));
vi.mock("../../lib/security/auth", () => ({
  verified: async () =>
    state.uid ? { uid: state.uid, db: { rpc: state.rpc } } : null,
}));
vi.mock("../../lib/security/rate-limit", () => ({
  allowed: async () => state.allowed,
}));
vi.mock("../../lib/env", () => ({
  appUrl: { success: true, data: "https://example.org" },
}));
const send = (body: BodyInit, kind: string, consent = "") =>
  importRoute(
    new Request("https://example.org/api/credit/reports", {
      method: "POST",
      headers: {
        origin: "https://example.org",
        "content-type": kind,
        "x-import-consent": consent,
      },
      body,
    }),
  );
const post = (value: unknown) =>
  send(JSON.stringify(value), "application/json");
const pdf = () => new Uint8Array(Buffer.from(samples[0].bytes, "base64"));
afterEach(() => {
  vi.unstubAllEnvs();
  state.uid = "";
  state.allowed = true;
  vi.restoreAllMocks();
});
it("gates uploads, checks consent and ownership, never accepts a frontend owner", async () => {
  vi.stubEnv("FINCREDS_SYNTHETIC_LAB", "false");
  expect((await send(pdf(), "application/pdf")).status).toBe(401);
  state.uid = crypto.randomUUID();
  expect((await send(pdf(), "application/pdf", consentVersion)).status).toBe(
    403,
  );
  expect((await post({ action: "list", userId: state.uid })).status).toBe(400);
  state.allowed = false;
  expect((await post({ action: "list" })).status).toBe(429);
  state.allowed = true;
  vi.stubEnv("FINCREDS_SYNTHETIC_LAB", "true");
  expect((await send(pdf(), "application/pdf")).status).toBe(400);
  const spoof = pdf();
  spoof[44] = 0;
  expect((await send(spoof, "application/pdf", consentVersion)).status).toBe(
    415,
  );
  const response = await send(pdf(), "application/pdf", consentVersion);
  expect(response.status).toBe(200);
  const { data } = await response.json();
  const job = {
    document: data.hash,
    proof: data.proof,
    id: crypto.randomUUID(),
    consentVersion,
    consentAt: new Date().toISOString(),
    rows: data.original.rows,
    confirmed: true,
    complete: true,
  };
  expect(
    (await post({ action: "confirm", job: { ...job, confirmed: false } }))
      .status,
  ).toBe(400);
  state.rpc.mockResolvedValue({ data: crypto.randomUUID() });
  expect((await post({ action: "confirm", job })).status).toBe(200);
  const payload = state.rpc.mock.calls.at(-1)![1].payload;
  expect(payload.report.user_id).toBe(state.uid);
  expect(JSON.stringify(payload)).not.toContain(data.proof.signature);
  expect(JSON.stringify(payload)).not.toContain(samples[0].bytes);
  state.uid = crypto.randomUUID();
  expect((await post({ action: "confirm", job })).status).toBe(403);
  state.rpc.mockResolvedValueOnce({ data: null });
  expect(
    (await post({ action: "detail", id: crypto.randomUUID() })).status,
  ).toBe(403);
}, 30000);
it("closes laboratory access in production and avoids logging document content", async () => {
  state.uid = crypto.randomUUID();
  vi.stubEnv("FINCREDS_SYNTHETIC_LAB", "true");
  vi.stubEnv("NODE_ENV", "production");
  const warn = vi.spyOn(console, "warn"),
    error = vi.spyOn(console, "error");
  const secret = crypto.randomUUID();
  const res = await send(secret, "application/octet-stream", consentVersion);
  expect(res.status).toBe(403);
  expect(await res.text()).not.toContain(secret);
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
});
