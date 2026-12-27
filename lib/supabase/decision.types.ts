type ReadOnlyTable<Row> = {
  Row: Row;
  Insert: never;
  Update: never;
  Relationships: [];
};
type Audit = { user_id: string; report_id: string; created_at: string };
type Detail = Audit & {
  run_id: string;
  account_id: string | null;
  item_id: string;
  payload: unknown;
};
export type DecisionTables = {
  financial_scenarios: ReadOnlyTable<
    Audit & {
      id: string;
      parent_id: string | null;
      revision: number;
      engine_version: string;
      source_snapshot: unknown;
      inputs: unknown;
      outcome: unknown;
      updated_at: string;
    }
  >;
  decision_runs: ReadOnlyTable<
    Audit & {
      id: string;
      profile_id: string;
      engine_version: string;
      rule_version: string;
      operation: string;
      strategy: string;
      parameters: unknown;
      result: unknown;
      report_updated_at: string;
      profile_updated_at: string;
    }
  >;
  credit_findings: ReadOnlyTable<Detail>;
  financial_recommendations: ReadOnlyTable<Detail>;
  repayment_allocations: ReadOnlyTable<
    Detail & {
      account_id: string;
      required_paise: number;
      additional_paise: number;
      remaining_paise: number;
    }
  >;
};
export type DecisionFunctions = {
  fc_save_projection: {
    Args: {
      target: string;
      expected: unknown;
      parent: string | null;
      params: unknown;
      result_data: unknown;
    };
    Returns: string;
  };
  fc_decision_input: { Args: { target: string }; Returns: unknown };
  fc_save_decision: {
    Args: {
      target: string;
      expected: unknown;
      operation_name: string;
      params: unknown;
      outcome: unknown;
    };
    Returns: string;
  };
};
