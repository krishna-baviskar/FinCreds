import { amortize } from "@/lib/engines/amortization";

export const estimate = amortize({
  principalPaise: 50000000,
  nominalAnnualPercent: 12,
  months: 36,
  firstPaymentDate: "2027-01-31",
});
