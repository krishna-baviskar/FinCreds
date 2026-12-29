import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publicEnv } from "./lib/config";
export async function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const origin = publicEnv.success ? new URL(publicEnv.data.url).origin : "";
  const policy =
    "default-src 'self'; script-src 'self' 'nonce-" +
    nonce +
    "' 'strict-dynamic' " +
    (process.env.NODE_ENV === "development" ? "'unsafe-eval'" : "") +
    "; style-src 'self' 'unsafe-inline'; connect-src 'self' " +
    origin +
    (process.env.NODE_ENV === "development" ? " ws://localhost:*" : "") +
    "; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
  headers.set("Content-Security-Policy", policy);
  function next() {
    headers.set("cookie", request.cookies.toString());
    const res = NextResponse.next({ request: { headers } });
    res.headers.set("Content-Security-Policy", policy);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }
  let response = next();
  if (
    publicEnv.success &&
    ["/", "/download", "/dashboard", "/login", "/signup"].includes(request.nextUrl.pathname)
  ) {
    const client = createServerClient(publicEnv.data.url, publicEnv.data.key, {
      global: {
        fetch: (url, opts) =>
          fetch(url, { ...opts, signal: AbortSignal.timeout(8000) }),
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(items) {
          for (const c of items) request.cookies.set(c.name, c.value);
          response = next();
          for (const c of items)
            response.cookies.set(c.name, c.value, c.options);
        },
      },
    });
    await client.auth.getClaims().catch(() => null);
  }
  return response;
}
export const config = {
  matcher: [
    "/",
    "/dashboard",
    "/download/:path*",
    "/login/:path*",
    "/signup",
    "/reset",
    "/demo",
    "/auth/:path*",
  ],
};
