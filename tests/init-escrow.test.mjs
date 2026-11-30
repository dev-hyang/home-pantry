/* 初始 Escrow：不占一期；像初始 Escrow 的缴费要提示。 */
import test from "node:test";
import assert from "node:assert/strict";
import { initEscrowCandidate, isInitEscrow } from "../js/core/debt-rules.js";
import { splitBySchedule } from "../js/core/amortization.js";

const debt = { id: "d", interest_rate: 6, term_months: 360, original_principal: 300000, start_date: "2026-05-20", first_payment_date: "2026-07-01", payment_frequency: "monthly" };
const pay = (id, paid_on, amount) => ({ id, paid_on, amount, late_fee: 0 });

test("isInitEscrow：type = escrow 且挂着缴费", () => {
  assert.equal(isInitEscrow({ type: "escrow", bill_payment_id: "p" }), true);
  assert.equal(isInitEscrow({ type: "escrow", bill_payment_id: null }), false);
  assert.equal(isInitEscrow({ type: "principal_repayment", bill_payment_id: "p" }), false);
  assert.equal(isInitEscrow(null), false);
});
test("初始 Escrow 算进引擎会让后面每期差一个月；去掉后期数对齐", () => {
  const monthly = [pay("a", "2026-07-01", 2300), pay("b", "2026-08-01", 2300)];
  const withInit = splitBySchedule({ debt, payments: [pay("x", "2026-06-25", 199), ...monthly] });
  const without = splitBySchedule({ debt, payments: monthly });
  assert.equal(without.rows.get("a").k, 1);
  assert.equal(without.rows.get("b").k, 2);
  assert.ok(withInit.rows.get("x").k <= withInit.rows.get("a").k);   // 199 占了第 1 期，月供被挤后
  assert.equal(withInit.rows.get("a").k, 2);
});
test("initEscrowCandidate：早于第一期很多天或金额太小才提示；已标记 / 只有一笔不提示", () => {
  const rows = [{ id: "b", paid_on: "2026-08-01", total: 2300 }, { id: "a", paid_on: "2026-07-01", total: 2300 }, { id: "x", paid_on: "2026-06-25", total: 199 }];
  assert.equal(initEscrowCandidate(rows, { first: "2026-07-01", pi: 2000 }), "x");
  assert.equal(initEscrowCandidate(rows.slice(0, 2), { first: "2026-07-01", pi: 2000 }), null);
  assert.equal(initEscrowCandidate([rows[0]], { first: "2026-07-01", pi: 2000 }), null);
  assert.equal(initEscrowCandidate([...rows, { id: "i", init: true }], { first: "2026-07-01", pi: 2000 }), null);
  assert.equal(initEscrowCandidate([{ id: "b", paid_on: "2026-08-01", total: 2300 }, { id: "x", paid_on: "2026-01-01", total: 2300 }], { first: "2026-07-01", pi: 2000 }), "x");
});
