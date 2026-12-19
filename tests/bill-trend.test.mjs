import test from "node:test";
import assert from "node:assert/strict";
import { lastMonths, monthOf, trendData } from "../js/bills/bill-trend-lib.js";

const total = (p) => p.amount;
const pay = (paid_on, amount, status = "paid") => ({ paid_on, amount, status });

test("算在哪个月：按到期日，没有到期日按缴费日期", () => {
  assert.equal(monthOf({ paid_on: "2026-10-24", due_on: "2026-11-16" }), "2026-11");
  assert.equal(monthOf({ paid_on: "2026-10-24" }), "2026-10");
});

test("近 n 个月：跨年、含本月", () => {
  assert.deepEqual(lastMonths("2026-02-10", 4), ["2025-11", "2025-12", "2026-01", "2026-02"]);
});

test("月付：按月汇总，开头没记录的月不画，中间漏缴是 0，跳过的不算", () => {
  const T = trendData([pay("2026-10-03", 100), pay("2026-12-02", 120), pay("2026-12-20", 30), pay("2026-11-05", 999, "skipped"), pay("2025-01-01", 50)], { monthly: true, today: "2026-12-19", total, n: 12 });
  assert.deepEqual(T.points, [{ key: "2026-10", value: 100 }, { key: "2026-11", value: 0 }, { key: "2026-12", value: 150 }]);
  assert.equal(T.count, 2); assert.equal(T.sum, 250); assert.equal(T.avg, 125);
  assert.equal(T.max.key, "2026-12"); assert.equal(T.change, 50);   // 150 比之前平均 100 高 50%
});

test("非月付：按每一笔，最近 n 笔；少于 2 笔返回 null", () => {
  const T = trendData([pay("2026-03-01", 400), pay("2026-09-01", 360), pay("2025-09-01", 380)], { monthly: false, today: "2026-12-19", total, n: 2 });
  assert.deepEqual(T.points.map((p) => p.key), ["2026-03-01", "2026-09-01"]);
  assert.equal(T.change, -10);
  assert.equal(trendData([pay("2026-03-01", 400)], { monthly: false, today: "2026-12-19", total }), null);
  assert.equal(trendData([pay("2026-03-01", null), pay("2026-04-01", 5)], { monthly: false, today: "2026-12-19", total }), null);
});

test("提前缴了下个月的账单：窗口延到那个月", () => {
  const T = trendData([pay("2026-11-10", 50), { paid_on: "2026-12-18", due_on: "2027-01-05", amount: 60, status: "paid" }], { monthly: true, today: "2026-12-19", total, n: 12 });
  assert.deepEqual(T.points.map((p) => p.key), ["2026-11", "2026-12", "2027-01"]);
});
