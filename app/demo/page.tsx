import { FinancialCoach } from "@/components/FinancialCoach";
import { ReportCenter } from "@/components/ReportCenter";
import { Simulator } from "@/components/Simulator";
import { DecisionPanel } from "@/components/DecisionPanel";
import { FinancialPreview } from "@/components/FinancialPreview";
import { notFound } from "next/navigation";
import Dashboard from "@/components/Dashboard";
import { config, indiaMonth } from "@/lib/config";
export default function Demo() {
  if (!config.features.demo) notFound();
  return (
    <>
      <FinancialCoach />
      <Simulator />
      <FinancialPreview />
      <DecisionPanel />
      <ReportCenter demo />
      <Dashboard demo initial={[]} today={indiaMonth(new Date())} />
    </>
  );
}
