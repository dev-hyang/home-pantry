import test from "node:test";
import assert from "node:assert/strict";
globalThis.document ??= { documentElement: {} };
globalThis.window ??= {};
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { aggregate, householdFlow } = await import("../js/stats/report.js");

const M = ["2026-11"];
const rows = [
  { m: "2026-11", c: "groceries", nat: null, cur: "USD", sum: 1000, n: 5 },
  { m: "2026-11", c: "bill_mortgage", nat: "financing", cur: "USD", sum: 800, n: 1 },   // 贷款本金：融资
  { m: "2026-11", c: "project", nat: null, cur: "USD", sum: 5000, n: 2 },                // 装修：资本性
  { m: "2026-11", c: "capital_invest", nat: null, cur: "USD", sum: 300, n: 1 },          // 投资
];
const inc = { income: { "2026-11": 4000 }, cap: { "2026-11": 2500 }, capLeaf: { "2026-11": { sale: 2000, xfer_savings: 500 } } };

test("三层结余：日常结余不含资本性 / 投资 / 融资还本；账面现金变化 = 两层相加", () => {
  const F = householdFlow(inc, aggregate(rows, M), M);
  assert.equal(F.financing, 800);
  assert.equal(F.surplus, 3000);                  // 4000 − 1000（贷款本金不算消费）
  assert.equal(F.capBook, 2000);                  // 从储蓄账户转入的 500 不算
  assert.equal(F.capNet, 2000 - 5000 - 300 - 800);
  assert.equal(F.net, F.surplus + F.capNet);
  assert.equal(F.savingsRate, 0.75);
});

test("支出退回冲减日常支出，不算收入也不算资本流入", () => {
  const inc2 = { income: { "2026-11": 4000 }, cap: { "2026-11": 600 }, capLeaf: { "2026-11": { expense_refund: 100, sale: 500 } } };
  const F = householdFlow(inc2, aggregate(rows, M), M);
  assert.equal(F.refund, 100);
  assert.equal(F.capBook, 500);
  assert.equal(F.surplus, 4000 - (1000 - 100));
});
