import { profileSchema } from "@/lib/engagement";
import { summarize, type Overview } from "@/components/overview";
import { stored, fields } from "@/lib/security/decision-route";
import { creditReport, financialProfile } from "@/lib/domain/credit";
import { indianCalendarDate } from "@/lib/domain/rates";
import { ReportCenter } from "@/components/ReportCenter";
import { Simulator } from "@/components/Simulator";
import { DecisionPanel } from "@/components/DecisionPanel";
import { redirect } from "next/navigation";
import { verified } from "@/lib/security/auth";
import { indiaMonth } from "@/lib/config";
import { simulation } from "@/lib/validation/simulation";
import Dashboard from "@/components/Dashboard";
export default async function DashboardPage() {
  const session = await verified(true);
  if (!session) redirect("/login");
  if (
    process.env.NODE_ENV === "production" ||
    process.env.FINCREDS_SYNTHETIC_LAB !== "true"
  )
    redirect("/download");
  const { data: preferences } = await session.db
    .from("fc_engagement")
    .select("profile")
    .eq("owner_id", session.uid)
    .maybeSingle();
  const { data, error } = await session.db
    .from("fc_simulations")
    .select("id,updated_at,snapshot,fc_insights(kind,content)")
    .eq("owner_id", session.uid)
    .order("updated_at", { ascending: false })
    .limit(50);
  const rows = (data || []).filter(
    (row) => simulation.safeParse(row.snapshot).success,
  );
  const { data: reports, error: reportError } = await session.db
    .from("credit_reports")
    .select("id,bureau,report_date")
    .eq("user_id", session.uid)
    .order("report_date", { ascending: false, nullsFirst: false })
    .limit(20);
  const { data: history } = reports?.length
    ? await session.db
        .from("financial_scenarios")
        .select("id,report_id,revision,created_at")
        .eq("user_id", session.uid)
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: null };
  let overview: Overview = reportError ? "unavailable" : null;
  const latest = reports?.[0];
  if (latest) {
    const load = async (id: string) => {
      const result = await session.db.rpc("fc_decision_input", {
        target: id,
      });
      if (result.error) throw Error();
      const r = stored.parse(result.data);
      const report = creditReport.parse({
        ...fields(r.report, "report"),
        accounts: r.accounts.map((a) => fields(a)),
        enquiries: r.enquiries.map((a) => fields(a)),
        paymentHistory: r.history.map((a) => fields(a)),
        scoreRecord: r.score ? fields(r.score) : null,
      });
      const profile = financialProfile.parse(fields(r.profile, "profile"));
      if (
        report.id !== id ||
        report.userId !== session.uid ||
        profile.userId !== session.uid
      )
        throw Error();

      return { report, profile };
    };
    const previous = reports?.find(
      (row) =>
        row.bureau === latest.bureau &&
        row.report_date &&
        latest.report_date &&
        row.report_date < latest.report_date,
    );
    try {
      const [current, old] = await Promise.all([
        load(latest.id),
        previous ? load(previous.id).catch(() => null) : null,
      ]);
      overview = summarize(
        current.report,
        current.profile,
        indianCalendarDate(new Date().toISOString()),
        old?.report,
      );
    } catch {
      overview = "unavailable";
    }
  }
  return (
    <Dashboard
      engagement={profileSchema.safeParse(preferences?.profile).data}
      overview={overview}
      accountId={session.uid}
      email={session.email}
      initial={rows}
      today={indiaMonth(new Date())}
      unavailable={!!error || rows.length !== data?.length}
      hasReports={!!reports?.length}
    >
      {reports?.length ? (
        <Simulator reports={reports} history={history ?? []} />
      ) : null}
      {reports?.length ? (
        <div id="repayment">
          <DecisionPanel reports={reports} />
        </div>
      ) : null}
      <div id="reports">
        <ReportCenter
          latestId={latest?.id}
          lab={process.env.FINCREDS_SYNTHETIC_LAB === "true"}
        />
      </div>
    </Dashboard>
  );
}
