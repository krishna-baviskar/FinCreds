import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "../config";
import type { Database } from "./database.types";
export function browser() {
  if (!publicEnv.success) throw Error("Authentication unavailable");
  return createBrowserClient<Database>(publicEnv.data.url, publicEnv.data.key);
}
