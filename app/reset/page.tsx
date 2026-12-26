"use client";
import { browser } from "@/lib/supabase/browser";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export default function Reset() {
  const update = useSearchParams().has("update");
  const [message, set] = useState("");
  return (
    <main className="max-w-sm mx-auto py-20 px-5">
      <h1>Reset your FinCreds password</h1>
      <form
        className="space-y-4 my-6"
        onSubmit={async (e) => {
          e.preventDefault();
          const value =
            new FormData(e.currentTarget).get("value")?.toString() || "";
          try {
            const auth = browser().auth;
            const { error } = update
              ? await auth.updateUser({ password: value })
              : await auth.resetPasswordForEmail(value, {
                  redirectTo: location.origin + "/auth/callback?mode=reset",
                });
            if (!error) {
              set(
                update
                  ? "Password updated."
                  : "Check your inbox for a reset link.",
              );
              return;
            }
          } catch {}
          set("Could not continue. Try requesting a fresh link.");
        }}
      >
        <label>
          {update ? "New password" : "Email"}
          <Input
            name="value"
            required
            minLength={update ? 8 : undefined}
            type={update ? "password" : "email"}
          />
        </label>
        <Button>{update ? "Update password" : "Send reset link"}</Button>
        <p role="status">{message}</p>
      </form>
      <a href="/login">Back to sign in</a>
    </main>
  );
}
