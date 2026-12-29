"use client";
import { browser } from "./supabase/browser";
import { publicEnv } from "./config";
async function authenticate(email: string, password: string, signup: boolean) {
  if (!publicEnv.success)
    return {
      error: new Error(
        "Sign-in is unavailable. Please check the service configuration.",
      ),
    };
  try {
    const auth = browser().auth;
    const { data, error } = signup
      ? await auth.signUp({
          email,
          password,
          options: { emailRedirectTo: location.origin + "/auth/callback" },
        })
      : await auth.signInWithPassword({ email, password });
    if (!error) {
      if (data.session) {
        location.replace("/download");
        return { error: null, redirecting: true };
      }
      if (signup) return { error: null, redirecting: false };
    }
  } catch {
    /* Display the generic failure below. */
  }
  return {
    error: new Error("Unable to continue. Check your details and try again."),
  };
}
export function useAuth() {
  return {
    signUp: (email: string, password: string) =>
      authenticate(email, password, true),
    signIn: (email: string, password: string) =>
      authenticate(email, password, false),
  };
}
export async function logout() {
  try {
    const { error } = await browser().auth.signOut({ scope: "local" });
    if (!error) {
      location.replace("/login");
      return;
    }
  } catch {
    /* Display the generic failure below. */
  }
  alert("Unable to sign out. Please retry.");
}
