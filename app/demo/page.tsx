import { FinancialCoach } from "@/components/FinancialCoach";
import { ReportCenter } from "@/components/ReportCenter";
import { Simulator } from "@/components/Simulator";
import { DecisionPanel } from "@/components/DecisionPanel";

import { notFound } from "next/navigation";
import Dashboard from "@/components/Dashboard";
import { config, indiaMonth } from "@/lib/config";
export default function Demo() {
  if (!config.features.demo) notFound();
  return (
    <Dashboard demo initial={[]} today={indiaMonth(new Date())} hasReports>
      <FinancialCoach />
      <Simulator />

      <div id="repayment">
        <DecisionPanel />
      </div>
      <div id="reports">
        <ReportCenter demo />
      </div>
    </Dashboard>
  );
}
