"use server";
import { verified } from "../security/auth";
import { z } from "zod";
import { simulation, type Simulation } from "../validation/simulation";
export async function save(input: Simulation, id?: string) {
  const session = await verified();
  const result = simulation.safeParse(input);
  if (!session || !result.success || !z.uuid().optional().safeParse(id).success)
    return null;
  const table = session.db.from("fc_simulations");
  const snapshot = result.data;
  const query = id
    ? table.update({ snapshot }).eq("id", id).eq("owner_id", session.uid)
    : table.insert({ snapshot });
  const { data } = await query.select("id,updated_at,snapshot").single();
  return data;
}
export async function remove(id: string) {
  const session = await verified();
  if (!session || !z.uuid().safeParse(id).success) return false;
  const { data } = await session.db
    .from("fc_simulations")
    .delete()
    .eq("owner_id", session.uid)
    .eq("id", id)
    .select("id")
    .single();
  return !!data;
}
