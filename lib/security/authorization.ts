import { z } from "zod";
import type { verified } from "./auth";
export type Session = NonNullable<Awaited<ReturnType<typeof verified>>>;
export function owned({ db, uid }: Session, id: string) {
  return db
    .from("fc_simulations")
    .select("snapshot")
    .eq("owner_id", uid)
    .eq("id", z.uuid().parse(id))
    .maybeSingle();
}
