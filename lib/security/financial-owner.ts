import "server-only";
import { verified } from "./auth";
import { ownedFinancialData } from "../domain/credit";
// Server boundary for prospective consumers. No writes or implied proof of source.
export async function verifiedFinancialData(report: unknown, profile: unknown) {
  const session = await verified();
  if (!session) throw Error("Authentication required");
  const data = ownedFinancialData(session.uid, report, profile);
  const rows = [
    data.report,
    data.profile,
    ...data.report.accounts,
    ...data.report.enquiries,
    ...data.report.paymentHistory,
    data.report.scoreRecord,
  ];
  if (
    rows.some(
      (r) =>
        r?.source === "authorized-bureau-api" ||
        r?.verificationStatus === "source-verified",
    )
  )
    throw Error("Trusted ingestion required");
  return data;
}
