import { useState } from "react";
import { formatINR } from "../lib/domain/money";
import type { Overview } from "./overview";

export function BudgetCheck({
  data,
}: {
  data: NonNullable<Exclude<Overview, string>>;
}) {
  const [amount, set] = useState(0);
  if (!data.budget) return null;
  const { income, costs, required, net } = data.budget;
  const result = net - amount * 100;
  return (
    <section className="cashCheck">
      <div>
        <h2>Can I afford an extra payment?</h2>
        <p>
          Try an additional payment this month. Your saved plan stays the same.
        </p>
        <label htmlFor="extraPayment">
          Extra payment <b>{formatINR(amount * 100)}</b>
        </label>
        <input
          id="extraPayment"
          type="range"
          min="0"
          max={Math.max(10000, Math.ceil(income / 100000) * 1000)}
          step="500"
          value={amount}
          aria-valuetext={formatINR(amount * 100)}
          onChange={(e) => set(+e.target.value)}
        />
      </div>
      <div>
        <dl>
          {[
            ["Monthly income", income],
            ["Expenses and reserves", costs],
            ["Required payments", required],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{formatINR(Number(v))}</dd>
            </div>
          ))}
        </dl>
        <div className="cashResult" aria-live="polite">
          <strong>{result < 0 ? "Shortfall" : "Left after payment"}</strong>
          <b>{formatINR(Math.abs(result))}</b>
        </div>
        <p>
          {net < 0
            ? "Expenses and required payments already exceed income."
            : result < 0
              ? "This payment exceeds the estimated monthly remainder."
              : "Estimate based on the monthly inputs shown. Timing and unexpected costs can change it."}
        </p>
      </div>
    </section>
  );
}
