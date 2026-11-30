import test from "node:test";
import assert from "node:assert/strict";
import { diffKeys, guessBucket, reconcile, reconcileState, sellCostRows, summarize } from "../js/house/closing-lib.js";

/* 一份真实 ALTA Settlement Statement 的卖方借方各行（公司名 / parcel 号已去掉），成交价 180,000，卖方借方合计 24,391.01，到手 155,608.99 */
const LINES = [
  ["County Taxes 1-1 to 11-30-2026", 4643.45, "tax_prorate"], ["County Taxes 1-1 to 11-30-2026 (2nd parcel)", 211.49, "tax_prorate"],
  ["Title - Commitment Update Fee", 175, "sell_expense"], ["Title - CPL Fee to Seller", 50, "sell_expense"], ["Title - Escrow Fees", 1025, "sell_expense"],
  ["Title - State of Illinois Policy Registration Fee", 3, "sell_expense"], ["Title - Tax Payment Service Fee", 60, "sell_expense"], ["Title - Owner's Title Insurance", 2050, "sell_expense"],
  ["County Transfer Tax to Cook County Transfer Stamps", 90, "sell_expense"], ["State Transfer Tax to Cook County Transfer Stamps", 180, "sell_expense"],
  ["Move Fee to Condo Association", 200, "other"], ["SA Payoff to Condo Association", 1286.11, "payoff_other"],
  ["2nd Installment 2025 Taxes to Cook County Taxes", 92.64, "tax_paid"], ["2nd Installment 2025 Taxes to Cook County Taxes", 2034.32, "tax_paid"],
  ["Commission - Listing to Brokerage", 5895, "sell_expense"], ["Commission - Selling to Realty", 4500, "sell_expense"],
  ["Duplicate Tax Bill Fee", 7.5, "sell_expense"], ["Duplicate Tax Bill Fee", 7.5, "sell_expense"], ["HOA Docs, PAL and Fee to Clerking", 1050, "sell_expense"],
  ["Village Stamp to Clerking", 330, "sell_expense"], ["Seller Attorney Fee", 500, "sell_expense"],
];
const items = LINES.map(([label, amount, bucket], i) => ({ id: `i${i}`, side: "seller", label, amount, direction: "debit", bucket }));

test("guessBucket：这份单据的每一行都能猜对默认去向", () => {
  for (const [label, , want] of LINES) assert.equal(guessBucket(label), want, label);
});
test("guessBucket：卖方 credit、房贷 payoff", () => {
  assert.equal(guessBucket("Seller Credit to Buyer for repairs"), "buyer_credit");
  assert.equal(guessBucket("Payoff of First Mortgage Loan to Bank"), "payoff_loan");
  assert.equal(guessBucket("Something unknown"), "other");
});
test("summarize：借方 24,391.01、卖出费用 15,923、算出来的到手现金 155,608.99", () => {
  const s = summarize(items, { price: 180000 });
  assert.equal(s.debits, 24391.01); assert.equal(s.credits, 0);
  assert.equal(s.expense, 15923); assert.equal(s.computedDue, 155608.99);
  assert.equal(s.byBucket.tax_prorate, 4854.94); assert.equal(s.byBucket.tax_paid, 2126.96); assert.equal(s.byBucket.payoff_other, 1286.11); assert.equal(s.byBucket.other, 200);
});
test("reconcile：单据上的数都对上 = 差额 0；少录一行能看出差多少", () => {
  const head = { cash_to_seller: 155608.99, seller_debits: 24391.01, seller_credits: 180000 };
  const ok = reconcile(head, summarize(items, { price: 180000 }), 180000);
  assert.deepEqual(ok, { due: 0, debits: 0, credits: 0 }); assert.equal(reconcileState(ok), true);
  const miss = reconcile(head, summarize(items.slice(1), { price: 180000 }), 180000);
  assert.equal(miss.debits, 4643.45); assert.equal(miss.due, -4643.45); assert.equal(reconcileState(miss), false);
  assert.equal(reconcileState(reconcile({}, summarize(items, { price: 180000 }), 180000)), null);   // 没填单据上的数：没法比
});
test("对方栏的行不进合计；没填成交价就不算到手现金", () => {
  const other = [...items, { id: "b1", side: "buyer", label: "Buyer Attorney Fee", amount: 795, direction: "debit", bucket: "ref" }];
  assert.equal(summarize(other, { price: 180000 }).debits, 24391.01);
  assert.equal(summarize(items, { price: null }).computedDue, null);
});
test("sellCostRows：只带卖出费用和卖方 credit；credit 方向记负数", () => {
  const rows = sellCostRows([...items, { id: "c", side: "seller", label: "Seller credit", amount: 100, direction: "credit", bucket: "buyer_credit" }, { id: "b", side: "buyer", label: "x", amount: 5, direction: "debit", bucket: "sell_expense" }]);
  assert.equal(rows.length, 16); assert.equal(rows.at(-1).amount, -100);
  assert.equal(Math.round(rows.reduce((a, r) => a + r.amount, 0) * 100) / 100, 15823);
});
test("diffKeys / 你那笔交易：借方合计填成 180,000，到手现金和贷方都对上，只有借方不一致", () => {
  const head = { cash_to_seller: 155608.99, seller_debits: 180000, seller_credits: 180000 };
  const rc = reconcile(head, summarize(items, { price: 180000 }), 180000);
  assert.deepEqual(diffKeys(rc), ["debits"]); assert.equal(rc.debits, 155608.99); assert.equal(rc.due, 0); assert.equal(rc.credits, 0);
  assert.deepEqual(diffKeys(reconcile({}, summarize(items, { price: 180000 }), 180000)), []);
});
