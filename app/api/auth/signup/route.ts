import { z } from "zod";
import { body } from "@/lib/security/request-body";
import { json, mobileDB } from "@/lib/ai/mobile-session";
import { appUrl } from "@/lib/env";
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "JSON required" }, 415);
  const input = z
    .object({
      email: z.email(),
      password: z.string().min(8).max(512),
      name: z.string().trim().max(80),
    })
    .safeParse(await body(req).catch(() => null));
  if (!input.success)
    return json({ error: "Check your name, email and password." }, 400);
  const { email, password, name } = input.data;
  const { error } = await mobileDB().auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo: appUrl.success
        ? new URL("/auth/callback", appUrl.data).href
        : undefined,
    },
  });
  if (error)
    return json(
      {
        error:
          "Registration unavailable. Check your details or try again later.",
      },
      400,
    );
  return json(
    {
      message:
        "Check your email for confirmation, then sign in with your FinCreds account.",
    },
    202,
  );
}
