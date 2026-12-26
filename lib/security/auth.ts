import { server } from "../supabase/server";
export async function verified(readOnly = false) {
  try {
    const db = await server(readOnly);
    const { data, error } = await db.auth.getUser();
    if (!error && data.user) return { db, uid: data.user.id };
  } catch {
    return null;
  }
  return null;
}
