import { quota } from "../env";
import type { Session } from "./authorization";
export async function allowed({ db }: Session) {
  const { data, error } = await db.rpc("fc_hit");
  return !error && data !== null && data <= quota;
}
