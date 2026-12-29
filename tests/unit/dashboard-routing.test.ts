import { afterEach, expect, it, vi } from "vitest";
import { useAuth } from "../../lib/auth-context";
import { GET } from "../../app/auth/callback/route";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  signup: vi.fn(),
  exchange: vi.fn(),
}));
vi.mock("../../lib/config", () => ({ publicEnv: { success: true } }));
vi.mock("../../lib/supabase/browser", () => ({
  browser: () => ({
    auth: { signInWithPassword: mocks.login, signUp: mocks.signup },
  }),
}));
vi.mock("@/lib/env", () => ({
  appUrl: { success: true, data: "https://example.test" },
}));
vi.mock("@/lib/supabase/server", () => ({
  server: async () => ({ auth: { exchangeCodeForSession: mocks.exchange } }),
}));
afterEach(() => {
  vi.unstubAllGlobals();
});
it("opens the download centre only after a session is issued", async () => {
  const replace = vi.fn();
  vi.stubGlobal("location", { origin: "https://example.test", replace });
  const auth = useAuth();
  mocks.signup
    .mockResolvedValueOnce({ data: { session: null }, error: null })
    .mockResolvedValueOnce({ data: { session: {} }, error: null });
  mocks.login.mockResolvedValueOnce({ data: { session: {} }, error: null });
  await auth.signUp("test@example.test", "sample");
  expect(replace).not.toHaveBeenCalled();
  await auth.signUp("test@example.test", "sample");
  await auth.signIn("test@example.test", "sample");
  expect(replace.mock.calls).toEqual([["/download"], ["/download"]]);
});
it.each([
  ["code=test", "/download"],
  ["code=test&mode=reset", "/reset?update=1"],
  ["code=invalid", "/login?expired=1"],
])("routes callback %s", async (query, destination) => {
  mocks.exchange.mockResolvedValueOnce({ error: query.includes("invalid") });
  const response = await GET(
    new Request("https://example.test/auth/callback?" + query),
  );
  expect(response.headers.get("location")).toBe(
    "https://example.test" + destination,
  );
});
