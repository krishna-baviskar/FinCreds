import { it, expect } from "vitest";
import {
  sample,
  priority,
  preview,
  syntheticContext,
  activate,
  profiles,
} from "../../components/companion-model";
it("matches account, capacity, coach and calendar across profiles", () => {
  profiles.forEach((_, i) => {
    const { view } = sample(i),
      c = syntheticContext(i);
    expect(c.d.report.id).toBe(view.reportKey);
    expect(
      c.ledger?.obligations.every((o) =>
        view.accounts.some((a) => a.id === o.account),
      ),
    ).toBe(true);
  });
});
it("keeps a full simulated principal payment separate from a reported score", () => {
  const { view } = sample(6),
    a = priority(view)!;
  expect(preview(a, 200000, view)).toMatchObject({
    before: 40,
    after: 0,
    fits: true,
    capacity: 200000,
    left: 0,
  });
  expect(view.score).toBe(652);
  expect(a.balance).toBe(200000);
  expect(activate(syntheticContext(6), 200000).plan.status).toBe("active");
});
it("blocks shortfalls, bad inputs and missing balances", () => {
  const v = sample(2).view,
    a = priority(v)!;
  expect(a.overdue).toBe(900000);
  expect(preview(a, 100, v)?.fits).toBe(false);
  expect(preview(a, -1, v)).toBeNull();
  const thin = sample(3).view;
  expect(thin.score).toBeNull();
  expect(preview(thin.accounts[0], 0, thin)).toBeNull();
});
