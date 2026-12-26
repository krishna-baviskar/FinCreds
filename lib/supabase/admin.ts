import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { publicEnv } from "../config";
import type { Database } from "./database.types";
// Maintenance scripts only. Expose no application data operations.
export async function checkMaintenanceUser(id: string) {
  if (!publicEnv.success) throw Error("Configuration unavailable");
  const key = z.string().min(20).parse(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const db = createClient<Database>(publicEnv.data.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.admin.getUserById(z.uuid().parse(id));
  return !error && !!data.user;
}
