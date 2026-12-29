import type { DecisionTables, DecisionFunctions } from "./decision.types";
import type { FinancialTables } from "./financial.types";
import type { Simulation } from "../validation/simulation";
type Row = {
  id: string;
  owner_id: string;
  snapshot: Simulation;
  updated_at: string;
};
type Insight = {
  owner_id: string;
  simulation_id: string;
  kind: string;
  content: string;
};
type Table<R, I, Relations extends unknown[] = []> = {
  Row: R;
  Insert: I;
  Update: Partial<I>;
  Relationships: Relations;
};
type Limit = { owner_id: string; bucket: number; hits: number };
export type Database = {
  public: {
    Tables: DecisionTables &
      FinancialTables & {
        fc_engagement: Table<
          { owner_id: string; profile: import("../engagement").Profile },
          { owner_id: string; profile: import("../engagement").Profile }
        >;
        ai_conversations: Table<
          {
            user_id: string;
            id: string;
            report_id: string;
            revision: number;
            title: string;
            language: string;
            turns: unknown;
            updated_at: string;
          },
          never
        >;
        guardian_books: Table<
          {
            user_id: string;
            report_id: string;
            revision: number;
            state: unknown;
          },
          never
        >;
        improvement_plan_versions: Table<
          {
            id: string;
            user_id: string;
            report_id: string;
            profile_id: string;
            version: number;
            parent_id: string | null;
            status: string;
            revision: number;
            state: unknown;
            definition: unknown;
            created_at: string;
            activated_at: string | null;
          },
          never
        >;
        plan_events: Table<
          {
            user_id: string;
            id: string;
            plan_id: string;
            revision: number;
            entries: unknown;
            created_at: string;
          },
          never
        >;
        fc_simulations: Table<Row, Partial<Row> & { snapshot: Simulation }>;
        fc_insights: Table<
          Insight,
          Omit<Insight, "owner_id"> & { owner_id?: string },
          [
            {
              foreignKeyName: "fc_insights_owner_id_simulation_id_fkey";
              columns: ["owner_id", "simulation_id"];
              isOneToOne: false;
              referencedRelation: "fc_simulations";
              referencedColumns: ["owner_id", "id"];
            },
          ]
        >;
        fc_limits: Table<Limit, Limit>;
      };
    Views: Record<never, never>;
    Functions: DecisionFunctions & {
      fc_ai_decide: {
        Args: { thread: string; k: string; approve: boolean; expected: number };
        Returns: unknown;
      };
      fc_ai_version: { Args: { r: string }; Returns: string };
      fc_commit_plan: {
        Args: {
          request_id: string;
          expected_revision: number;
          parent_revision_input: number | null;
          expected_source: unknown;
          book: unknown;
          entries: unknown;
        };
        Returns: string;
      };
      fc_confirm_report: { Args: { payload: unknown }; Returns: string };
      fc_record: {
        Args: {
          target: string;
          expected: Simulation;
          category: string;
          answer: string;
        };
        Returns: boolean;
      };
      fc_hit: { Args: Record<never, never>; Returns: number };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
