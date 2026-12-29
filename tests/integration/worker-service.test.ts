import { expect, it, vi } from "vitest";
import { spawnSync } from "node:child_process";
import samples from "../fixtures/reports/samples.json";
import { extractPdf } from "../../lib/parsers/pdf-extractor";

it("routes a training PDF through the private service and validates its response", async () => {
  const sample = samples[0];
  const mock = vi.fn((url: URL, init: RequestInit) => {
    expect(url.href).toBe("https://worker.invalid/extract");
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("error");
    const result = spawnSync(
      process.platform === "win32" ? "python" : "python3",
      [
        "-B",
        "-c",
        `
import io,sys
from main import app
body=sys.stdin.buffer.read()
def start(status,headers):
    assert status=="200 OK",status
env={"PATH_INFO":"/extract","REQUEST_METHOD":"POST","CONTENT_TYPE":"application/json","CONTENT_LENGTH":str(len(body)),"wsgi.input":io.BytesIO(body)}
sys.stdout.buffer.write(b"".join(app(env,start)))
`,
      ],
      { cwd: "workers", input: String(init.body), timeout: 10000 },
    );
    expect(result.status).toBe(0);
    return Response.json(JSON.parse(result.stdout.toString()));
  });
  try {
    vi.stubEnv("WORKERS_URL", "https://worker.invalid");
    vi.stubGlobal("fetch", mock);
    const bytes = Buffer.from(sample.bytes, "base64");
    const doc = await extractPdf(bytes);
    expect(doc).toEqual(sample.output);
    expect(mock).toHaveBeenCalledOnce();
    vi.stubGlobal("fetch", async () =>
      Response.json({ error: "password-required" }),
    );
    await expect(extractPdf(bytes)).rejects.toThrow("password-required");
    vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
    await expect(extractPdf(bytes)).rejects.toThrow("unavailable");
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
}, 15000);
