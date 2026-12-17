/* 「实际 + 未来」摊还表：已还的期 + 额外还本一行 + 往后按当前余额重排；和原计划比省多少利息、早几期。 */
import test from "node:test";
import assert from "node:assert/strict";
import { splitBySchedule } from "../js/core/amortization.js";
import { actualSchedule, originalPlan } from "../js/core/amort-actual.js";

const debt = { id: "d", interest_rate: 7, term_months: 360, original_principal: 420000, start_date: "2026-06-03", first_payment_date: "2026-08-01", payment_frequency: "monthly" };
const pays = ["2026-07-22", "2026-08-21", "2026-09-25", "2026-10-23", "2026-11-24", "2026-12-16"].map((d, i) => ({ id: `p${i + 1}`, paid_on: d, amount: 3748.71, late_fee: 0 }));
const run = (others = []) => actualSchedule({ debt, res: splitBySchedule({ debt, payments: pays, others }), payments: pays });

test("没有额外还本：6 期已还 + 往后排满 360 期，和原计划一样", () => {
  const a = run();
  assert.equal(a.past.length, 6);
  assert.ok(a.past.every((r) => r.kind === "paid"));
  assert.equal(a.past[5].date, "2026-12-16");
  assert.equal(a.summary.periods, 360);
  assert.equal(a.summary.earlier, 0);
  assert.ok(Math.abs(a.summary.saved) < 1);
});
test("12/17 额外还本 50k：单独一行，往后从 2027-02-01 起按 367,904.02 重排，月供不变", () => {
  const a = run([{ txn_date: "2026-12-17", type: "principal_repayment", principal_amount: 50000 }]);
  const ex = a.past.at(-1);
  assert.equal(ex.kind, "extra");
  assert.equal(ex.principal, 50000);
  assert.equal(ex.balance, 367904.02);
  assert.equal(a.future[0].date, "2027-02-01");
  assert.equal(a.future[0].interest, 2146.11);
  assert.equal(a.future[0].principal, 648.16);
  assert.equal(a.future[0].payment, 2794.27);
  assert.equal(a.summary.periods, 6 + 252);
  assert.equal(a.summary.last, "2048-01-01");
  assert.equal(a.summary.earlier, 360 - 258);
  assert.ok(a.summary.saved > 200000);
  assert.equal(a.summary.extra, 50000);
});
test("中间有一期没记缴费：按计划补一行 assumed", () => {
  const p = pays.filter((x) => x.id !== "p3");
  const a = actualSchedule({ debt, res: splitBySchedule({ debt, payments: p }), payments: p });
  assert.equal(a.past.find((r) => r.k === 3).kind, "assumed");
});
test("原计划：360 期，最后一期 2056-07-01", () => {
  const o = originalPlan(debt);
  assert.equal(o.n, 360);
  assert.equal(o.last, "2056-07-01");
});
