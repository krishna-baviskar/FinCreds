# Indian credit data model

The strict Zod schemas and inferred types in lib/domain/credit.ts are the application contract. Monetary fields are nonnegative integer paise or explicit null. Null means unavailable. Arrays contain only supplied observations. A report coverage flag distinguishes sparse data from a known empty set. UUIDs are internal references. Calendar dates are YYYY-MM-DD, reporting months YYYY-MM and event timestamps ISO with offset. No PAN, Aadhaar, account number, document or bank access is required.

## Identity and source

Every entity carries id, userId, source and verificationStatus. Child rows reference reportId. Sources are synthetic-demo, manual-entry, uploaded-report and authorized-bureau-api. These identify provenance only. The last two do not imply an upload or bureau integration exists. Unverified, user-confirmed, source-verified and requires-review are distinct. A signed-in user cannot grant source verification or assert an authorized API source through the new RLS write policies. Application consumers must use the verifiedFinancialData server boundary for user-supplied objects, never a caller-provided user ID. That boundary validates and returns inputs without persisting anything.

|Entity|Fields and interpretation|
|---|---|
|CreditReport|bureau names TransUnion CIBIL, Experian India, Equifax India or CRIF High Mark. reportDate dates the snapshot. importedAt, createdAt and updatedAt record provenance. schemaVersion is 1. coverage is complete, partial or unknown. scoreRecord is nullable. accounts, enquiries and paymentHistory are arrays.|
|ScoreRecord|bureau, reportDate, reportId and source match the parent. reportedScore must be positive and inside the supplied rangeMin and rangeMax. availability distinguishes reported, unavailable, missing and thin-file. Missing score and range can be null. No default range or cross-bureau conversion.|
|CreditAccount|lenderName and maskedAccountReference identify a record for display. Only four asterisks with one to four trailing digits are accepted. accountType is the product. creditFacilityType distinguishes revolving, installment and unknown. ownershipType and accountStatus describe responsibility and state. openedAt, closedAt, lastReportedAt, nextDueDate and daysPastDue describe timing.|
|Account amounts|sanctionedAmountPaise is the approved amount. creditLimitPaise is the revolving ceiling. outstandingBalancePaise and overdueAmountPaise are reported balances. minimumDuePaise or emiAmountPaise supplies the monthly obligation. overdueIncludedPaise records how much overdue is already in that payment. interestRate is a supplied percent, interestRateType describes terms and remainingTenureMonths is a count. No rate basis is inferred for calculations.|
|PaymentHistoryRecord|accountId and reportId bind one reportingMonth per account. dueAmountPaise, paidAmountPaise, paymentDate, daysPastDue and paymentStatus are reported data. rawStatusCode is retained separately without automated interpretation.|
|CreditEnquiry|lenderName, enquiryDate, enquiryPurpose and requestedAmountPaise can be unknown. enquiryType requires classificationEvidence of source-provided for hard or soft. Otherwise use unknown.|
|FinancialProfile|monthlyNetIncomePaise is already monthly even for irregular income. incomeFrequency and incomeStability describe that input. essentialExpensesPaise is the aggregate alternative to housing, transportation, insurance, dependent and other essential expenses. discretionaryExpensesPaise and emergencyReserveContributionPaise are separate. availableLiquidSavingsPaise is a stock. financialGoals are short labels. updatedAt dates the snapshot.|

## Validation

Reject unsafe numbers, invalid dates, bad identifiers, unknown keys, mismatched ownership, invalid account links, duplicate IDs or monthly records and unsupported enum values. Use safeParse to inspect invalid input without recording sensitive values. Missing amounts become unavailable metrics. Duplicate-looking lender and masked references, conflicting statuses or overlapping payment contradictions trigger review. No automatic merge or source correction takes place. Over-limit revolving debt is valid. Unsupported prepayment terms throw. Warnings, missing fields and a negative cash flow have distinct meanings.

## Integration

```ts
import { example, asOf } from '@/lib/domain/synthetic'
import { financialHealth } from '@/lib/engines/financial-health'
import { utilization } from '@/lib/engines/credit-utilization'

const { report, profile } = example(5)
const health = financialHealth(report, profile, asOf)
const plan = utilization({
  accounts: report.accounts, targetPercent: 30, repaymentPaise: 1500000
})
```

The six fixtures are fictional, including the masked references. None contains a numeric bureau score. The /demo preview is gated by NEXT_PUBLIC_DEMO=true. It reads local fixtures only. No profile is added to the AI payload, saved simulator or private API. The legacy points simulator remains a separate educational exercise.
