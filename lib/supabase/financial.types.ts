// Aligned to 202612270002_finance.sql. Replace with generated database types after staging verification.
type FinanceTable<Row, Relationships extends unknown[]> = {
  Row: Row;
  Insert: Omit<Row, "id" | "user_id" | "created_at" | "updated_at"> &
    Partial<Row>;
  Update: Partial<Row>;
  Relationships: Relationships;
};
export type FinancialTables = {
  credit_reports: FinanceTable<
    {
      id: string;
      user_id: string;
      source:
        | "synthetic-demo"
        | "manual-entry"
        | "uploaded-report"
        | "authorized-bureau-api";
      verification_status:
        "unverified" | "user-confirmed" | "source-verified" | "requires-review";
      bureau:
        | "TransUnion CIBIL"
        | "Experian India"
        | "Equifax India"
        | "CRIF High Mark";
      report_date: string | null;
      imported_at: string | null;
      coverage: "complete" | "partial" | "unknown";
      schema_version: number;
      created_at: string;
      updated_at: string;
    },
    []
  >;
  credit_accounts: FinanceTable<
    {
      id: string;
      user_id: string;
      source:
        | "synthetic-demo"
        | "manual-entry"
        | "uploaded-report"
        | "authorized-bureau-api";
      verification_status:
        "unverified" | "user-confirmed" | "source-verified" | "requires-review";
      report_id: string;
      lender_name: string | null;
      masked_account_reference: string | null;
      account_type:
        | "credit-card"
        | "personal-loan"
        | "home-loan"
        | "vehicle-loan"
        | "education-loan"
        | "business-loan"
        | "consumer-durable-loan"
        | "gold-loan"
        | "overdraft"
        | "other";
      credit_facility_type: "revolving" | "installment" | "unknown";
      ownership_type:
        "individual" | "joint" | "guarantor" | "authorized-user" | "unknown";
      account_status:
        | "active"
        | "closed"
        | "settled"
        | "written-off"
        | "suit-filed"
        | "restructured"
        | "unknown";
      opened_at: string | null;
      closed_at: string | null;
      sanctioned_amount_paise: number | null;
      credit_limit_paise: number | null;
      outstanding_balance_paise: number | null;
      overdue_amount_paise: number | null;
      minimum_due_paise: number | null;
      emi_amount_paise: number | null;
      overdue_included_paise: number | null;
      interest_rate: number | null;
      interest_rate_type: "fixed" | "floating" | "promotional" | "unknown";
      remaining_tenure_months: number | null;
      next_due_date: string | null;
      days_past_due: number | null;
      last_reported_at: string | null;
      created_at: string;
      updated_at: string;
    },
    [
      {
        foreignKeyName: "credit_accounts_owner_parent";
        columns: ["user_id", "report_id"];
        isOneToOne: false;
        referencedRelation: "credit_reports";
        referencedColumns: ["user_id", "id"];
      },
    ]
  >;
  credit_enquiries: FinanceTable<
    {
      id: string;
      user_id: string;
      source:
        | "synthetic-demo"
        | "manual-entry"
        | "uploaded-report"
        | "authorized-bureau-api";
      verification_status:
        "unverified" | "user-confirmed" | "source-verified" | "requires-review";
      report_id: string;
      lender_name: string | null;
      enquiry_date: string | null;
      enquiry_purpose: string | null;
      enquiry_type: "hard" | "soft" | "unknown";
      classification_evidence: "source-provided" | "none";
      requested_amount_paise: number | null;
      created_at: string;
      updated_at: string;
    },
    [
      {
        foreignKeyName: "credit_enquiries_owner_parent";
        columns: ["user_id", "report_id"];
        isOneToOne: false;
        referencedRelation: "credit_reports";
        referencedColumns: ["user_id", "id"];
      },
    ]
  >;
  credit_payment_history: FinanceTable<
    {
      id: string;
      user_id: string;
      source:
        | "synthetic-demo"
        | "manual-entry"
        | "uploaded-report"
        | "authorized-bureau-api";
      verification_status:
        "unverified" | "user-confirmed" | "source-verified" | "requires-review";
      report_id: string;
      account_id: string;
      reporting_month: string;
      due_amount_paise: number | null;
      paid_amount_paise: number | null;
      payment_date: string | null;
      days_past_due: number | null;
      payment_status:
        | "paid-on-time"
        | "paid-late"
        | "partially-paid"
        | "missed"
        | "unknown"
        | "not-reported";
      raw_status_code: string | null;
      created_at: string;
      updated_at: string;
    },
    [
      {
        foreignKeyName: "credit_payment_history_owner_parent";
        columns: ["user_id", "report_id", "account_id"];
        isOneToOne: false;
        referencedRelation: "credit_accounts";
        referencedColumns: ["user_id", "report_id", "id"];
      },
    ]
  >;
  financial_profiles: FinanceTable<
    {
      id: string;
      user_id: string;
      source:
        | "synthetic-demo"
        | "manual-entry"
        | "uploaded-report"
        | "authorized-bureau-api";
      verification_status:
        "unverified" | "user-confirmed" | "source-verified" | "requires-review";
      monthly_net_income_paise: number | null;
      essential_expenses_paise: number | null;
      housing_expenses_paise: number | null;
      transportation_expenses_paise: number | null;
      insurance_expenses_paise: number | null;
      dependent_expenses_paise: number | null;
      other_essential_expenses_paise: number | null;
      discretionary_expenses_paise: number | null;
      emergency_reserve_contribution_paise: number | null;
      available_liquid_savings_paise: number | null;
      income_frequency:
        "weekly" | "fortnightly" | "monthly" | "irregular" | "unknown";
      income_stability: "stable" | "variable" | "unknown";
      financial_goals: string[];
      created_at: string;
      updated_at: string;
    },
    []
  >;
  credit_score_history: FinanceTable<
    {
      id: string;
      user_id: string;
      source:
        | "synthetic-demo"
        | "manual-entry"
        | "uploaded-report"
        | "authorized-bureau-api";
      verification_status:
        "unverified" | "user-confirmed" | "source-verified" | "requires-review";
      report_id: string;
      bureau:
        | "TransUnion CIBIL"
        | "Experian India"
        | "Equifax India"
        | "CRIF High Mark";
      report_date: string;
      reported_score: number | null;
      range_min: number | null;
      range_max: number | null;
      availability: "reported" | "unavailable" | "thin-file" | "missing";
      created_at: string;
      updated_at: string;
    },
    [
      {
        foreignKeyName: "credit_score_history_owner_parent";
        columns: ["user_id", "report_id", "bureau", "report_date", "source"];
        isOneToOne: true;
        referencedRelation: "credit_reports";
        referencedColumns: ["user_id", "id", "bureau", "report_date", "source"];
      },
    ]
  >;
};
