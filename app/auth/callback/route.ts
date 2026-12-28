import { NextResponse } from "next/server";
import { server } from "@/lib/supabase/server";
import { appUrl } from "@/lib/env";
export async function GET(request: Request) {
  if (!appUrl.success)
    return new Response("Authentication unavailable", { status: 503 });
  const query = new URL(request.url).searchParams;
  const code = query.get("code");
  let path = "/login?expired=1";
  try {
    if (code) {
      const { error } = await (
        await server()
      ).auth.exchangeCodeForSession(code);
      if (!error)
        path = query.get("mode") === "reset" ? "/reset?update=1" : "/dashboard";
    }
  } catch {}
  return NextResponse.redirect(new URL(path, appUrl.data), 303);
}
