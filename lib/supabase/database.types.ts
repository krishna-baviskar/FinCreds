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
