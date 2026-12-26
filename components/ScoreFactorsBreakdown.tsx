import type { Scenario } from "@/lib/validation/simulation";
export const factors = {
  payment: [
    "Payment history",
    "Check due dates and whether each payment was recorded correctly.",
  ],
  credit_card: [
    "Card utilisation",
    "Compare balances with available limits. Opening or closing a card can change the denominator.",
  ],
  credit_limit: [
    "Available credit",
    "A limit change can affect utilisation even with the same balance.",
  ],
  loan: [
    "Account mix",
    "Review loan commitments alongside revolving balances.",
  ],
  inquiry: [
    "Applications",
    "Several applications close together deserve a separate review.",
  ],
  account_age: [
    "Account age",
    "Review the effect of opening or closing an older account.",
  ],
};
export function ScoreFactorsBreakdown({ rows }: { rows: Scenario[] }) {
  return (
    <section>
      <h3>Credit factors</h3>
      <div className="grid gap-3 mt-3 sm:grid-cols-2">
        {Object.entries(factors).map(([key, [name, note]]) => {
          const matches = rows.filter((s) => s.type === key);
          return (
            <details key={key} className="rounded-xl border p-4">
              <summary className="cursor-pointer">
                {name} · {matches.length}
              </summary>
              <p>{note}</p>
              {matches.map((s) => (
                <p key={s.id}>
                  {s.action} · {s.month}
                </p>
              ))}
            </details>
          );
        })}
      </div>
    </section>
  );
}
