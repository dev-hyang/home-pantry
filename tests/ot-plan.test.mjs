import test from "node:test";
import assert from "node:assert/strict";
import { addMonths, makePlan, planStatus } from "../js/bills/ot-plan-lib.js";

test("分期：按月排日期，月底对齐", () => {
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2026-11-15", 2), "2027-01-15");
});

test("分期：平均分，最后一期补齐差额", () => {
  assert.deepEqual(makePlan(100, 3, "2027-01-10"), [{ due: "2027-01-10", amt: 33.34 }, { due: "2027-02-10", amt: 33.34 }, { due: "2027-03-10", amt: 33.32 }]);
  assert.deepEqual(makePlan(390, 3, "2027-01-01", 150).map((x) => x.amt), [150, 150, 90]);
  assert.equal(makePlan(100, 10, "2027-01-01", 60).length, 2);   // 每期给多了：付完就不再排
});

test("分期进度：订计划之前的付款不算；付款按顺序填满各期", () => {
  const plan = { paid_before: 25, items: makePlan(300, 3, "2027-01-01") };
  assert.equal(planStatus(plan, 25).next.n, 1);
  const s = planStatus(plan, 25 + 150);
  assert.deepEqual(s.rows.map((r) => r.state), ["paid", "partial", "due"]);
  assert.deepEqual([s.next.n, s.next.left, s.done], [2, 50, 1]);
  assert.equal(planStatus(plan, 400).next, null);
  assert.equal(planStatus(null, 10), null);
});
