import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "../config";
import type { Database } from "./database.types";
export async function server(readOnly = false) {
  const jar = await cookies();
  if (!publicEnv.success) throw Error("Authentication unavailable");
  return createServerClient<Database>(publicEnv.data.url, publicEnv.data.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items) {
        if (!readOnly)
          for (const { name, value, options } of items)
            jar.set(name, value, options);
      },
    },
    global: {
      fetch: (url, options) =>
        fetch(url, {
          ...options,
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        }),
    },
  });
}
