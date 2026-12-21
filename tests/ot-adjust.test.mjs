import test from "node:test";
import assert from "node:assert/strict";
import { adjustedOf, applyAdjust, isAdjust, settleDiscount } from "../js/bills/ot-adjust-lib.js";

const ev = (kind, amount) => ({ kind, amount });

test("调整记录：只算调整，沟通记录不算；应付不小于 0", () => {
  const E = [ev("insurance", 300), ev("discount", "50.5"), ev("contact", null), ev("assistance", 20)];
  assert.equal(adjustedOf(E), 370.5);
  assert.equal(isAdjust(ev("contact")), false);
  assert.deepEqual(applyAdjust(1000, E), { adjusted: 370.5, owed: 629.5 });
  assert.deepEqual(applyAdjust(200, E), { adjusted: 370.5, owed: 0 });   // 减过头：应付 0，不变成负数
  assert.deepEqual(applyAdjust(null, E), { adjusted: 370.5, owed: null });   // 还不知道应付：仍是未知
  assert.deepEqual(applyAdjust(80, []), { adjusted: 0, owed: 80 });
});

test("一次付清有折扣：差额和百分比", () => {
  assert.deepEqual(settleDiscount(1000, 900), { discount: 100, pct: 10 });
  assert.deepEqual(settleDiscount(333.33, 300), { discount: 33.33, pct: 10 });
  assert.deepEqual(settleDiscount(500, 500), { discount: 0, pct: 0 });   // 付全额：没有折扣
  assert.deepEqual(settleDiscount(500, 600), { discount: 0, pct: 0 });
  assert.deepEqual(settleDiscount(0, 10), { discount: 0, pct: 0 });
});

test("全家省了多少：按年份、按原因合计；只算同一币种", async () => {
  const { savedSummary } = await import("../js/bills/ot-adjust-lib.js");
  const bills = [
    { currency: "USD", evts: [{ kind: "discount", amount: 39, on_date: "2026-12-21" }, { kind: "contact", on_date: "2026-12-20" }] },
    { currency: "USD", evts: [{ kind: "insurance", amount: 200, on_date: "2026-03-01" }, { kind: "writeoff", amount: 50, on_date: "2025-11-01" }] },
    { currency: "CNY", evts: [{ kind: "discount", amount: 100, on_date: "2026-05-01" }] },
    { currency: "USD", evts: [] },
  ];
  const s = savedSummary(bills, 2026, "USD");
  assert.deepEqual(s.year, { total: 239, n: 2, byKind: [{ kind: "insurance", amount: 200 }, { kind: "discount", amount: 39 }] });
  assert.deepEqual(s.all, { total: 289, n: 2 });
  assert.equal(s.other, 1);
});
