import { vi, it, expect } from "vitest";
vi.mock("server-only", () => ({}));
import { device, endpoint } from "../../lib/push";
import { generateVAPIDKeys, generateRequestDetails } from "web-push";
import { randomBytes } from "node:crypto";
import { GET } from "../../app/api/advice/weekly/route";
it("rejects arbitrary destinations and builds an encrypted Web Push request offline", () => {
  for (const url of [
    "https://localhost/x",
    "https://fcm.googleapis.com.evil.org/x",
    "http://fcm.googleapis.com/x",
    "https://user@fcm.googleapis.com/x",
    "https://fcm.googleapis.com:444/x",
  ])
    expect(endpoint.safeParse(url).success).toBe(false);
  const sub = device.parse({
    endpoint: "https://fcm.googleapis.com/fcm/send/example",
    keys: {
      p256dh: generateVAPIDKeys().publicKey,
      auth: randomBytes(16).toString("base64url"),
    },
  });
  const req = generateRequestDetails(sub, "update", {
    vapidDetails: {
      ...generateVAPIDKeys(),
      subject: "mailto:test@example.org",
    },
  });
  expect(req.body?.length).toBeGreaterThan(6);
});
it("rejects unauthenticated scheduler requests", async () => {
  expect(
    (await GET(new Request("https://example.org/api/advice/weekly"))).status,
  ).toBe(401);
});
