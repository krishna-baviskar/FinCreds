import { expect, test } from "@playwright/test";
test("public uploads and history are denied", async ({ request, baseURL }) => {
  for (const type of ["application/pdf", "application/json"]) {
    const res = await request.post("/api/credit/reports", {
      headers: { origin: baseURL!, "content-type": type },
      data: "{}",
    });
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
  }
});
