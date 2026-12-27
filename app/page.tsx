import { DecisionPanel } from "@/components/DecisionPanel";
import { redirect } from "next/navigation";
import { verified } from "@/lib/security/auth";
import { indiaMonth } from "@/lib/config";
import { simulation } from "@/lib/validation/simulation";
import Dashboard from "@/components/Dashboard";
export default async function Home() {
  const session = await verified(true);
  if (!session) redirect("/login");
  const { data, error } = await session.db
    .from("fc_simulations")
    .select("id,updated_at,snapshot,fc_insights(kind,content)")
    .eq("owner_id", session.uid)
    .order("updated_at", { ascending: false })
    .limit(50);
  const rows = (data || []).filter(
    (row) => simulation.safeParse(row.snapshot).success,
  );
  const { data: reports } = await session.db
    .from("credit_reports")
    .select("id,bureau,report_date")
    .eq("user_id", session.uid)
    .order("report_date", { ascending: false })
    .limit(20);
  return (
    <>
      {reports?.length ? <DecisionPanel reports={reports} /> : null}
      <Dashboard
        email={session.email}
        initial={rows}
        today={indiaMonth(new Date())}
        unavailable={!!error || rows.length !== data?.length}
      />
    </>
  );
}
