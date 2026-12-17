/* 额外还本（不挂缴费的还本流水）的生效时点：提前交了下一期之后再额外还本，那一期的利息不变。 */
import test from "node:test";
import assert from "node:assert/strict";
import { splitBySchedule } from "../js/core/amortization.js";

const debt = { id: "d", interest_rate: 7, term_months: 360, original_principal: 420000, start_date: "2026-06-03", first_payment_date: "2026-08-01", payment_frequency: "monthly" };
const pays = ["2026-07-22", "2026-08-21", "2026-09-25", "2026-10-23", "2026-11-24", "2026-12-16"].map((d, i) => ({ id: `p${i + 1}`, paid_on: d, amount: 3748.71, late_fee: 0 }));
const prepay = (txn_date) => ({ txn_date, type: "principal_repayment", principal_amount: 50000 });

test("12/16 交了 1/1 那期，12/17 额外还本 50k：1/1 那期利息不变，余额 = 原余额 − 50k", () => {
  const base = splitBySchedule({ debt, payments: pays });
  const r = splitBySchedule({ debt, payments: pays, others: [prepay("2026-12-17")] });
  assert.equal(r.rows.get("p6").k, 6);
  assert.equal(r.rows.get("p6").interest, base.rows.get("p6").interest);
  assert.equal(r.rows.get("p6").interest, 2439.84);
  assert.equal(r.balance, 367904.02);
});
test("额外还本在下一期缴费之前：下一期按新余额算利息", () => {
  const r = splitBySchedule({ debt, payments: pays, others: [prepay("2026-12-10")] });
  assert.ok(r.rows.get("p6").interest < 2200);
});
test("没有缴费记录的额外还本：照旧按到期了几期算", () => {
  const r = splitBySchedule({ debt, payments: pays.slice(0, 2), others: [prepay("2026-12-17")] });
  assert.ok(r.balance < 420000 - 50000);
});
