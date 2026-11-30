import test from "node:test";
import assert from "node:assert/strict";
import { PROMPT, checkTotals, dupOf, tidy } from "../js/house/closing-ai-lib.js";

test("tidy：金额取正数、方向和分组只认认识的、合计和日期校验", () => {
  const d = tidy({ form_type: "ALTA", closing_date: "2026-11-30", sale_price: "$180,000.00",
    totals: { seller_debits: "24,391.01", seller_credits: 180000, cash_to_seller: "155,608.99", buyer_debits: null, buyer_credits: "x" },
    seller_lines: [{ desc: " Commission - Listing ", amount: "5,895.00", direction: "debit", section: "commission" }, { desc: "SA Payoff to HOA", amount: -1286.11, direction: "weird", section: "nope" }, { desc: "", amount: 5 }, { desc: "zero", amount: 0 }],
    buyer_lines: [{ desc: "Buyer Attorney Fee", amount: 795, direction: "debit", section: "title" }] });
  assert.equal(d.form_type, null);   // 大小写不对 = 不认
  assert.equal(d.closing_date, "2026-11-30"); assert.equal(d.sale_price, 180000);
  assert.equal(d.totals.seller_debits, 24391.01); assert.equal(d.totals.cash_to_seller, 155608.99); assert.equal(d.totals.buyer_credits, null);
  assert.equal(d.seller.length, 2);
  assert.deepEqual(d.seller[0], { desc: "Commission - Listing", amount: 5895, side: "seller", direction: "debit", section: "commission" });
  assert.equal(d.seller[1].amount, 1286.11); assert.equal(d.seller[1].direction, "debit"); assert.equal(d.seller[1].section, "payoffs");   // 分组不认识：按描述猜
  assert.equal(d.buyer[0].side, "buyer");
});
test("tidy：到手现金可以是负数（卖方要补钱）；乱七八糟的输入不报错", () => {
  assert.equal(tidy({ totals: { cash_to_seller: "-1,200.50" } }).totals.cash_to_seller, -1200.5);
  assert.deepEqual(tidy(null).seller, []); assert.deepEqual(tidy({ seller_lines: "x" }).seller, []);
});
test("dupOf：同一栏同描述同金额 = 已经录过；金额相同描述不同 = 可能重复；对方栏不互相比", () => {
  const ex = [{ side: "seller", label: "Title - Escrow Fees", amount: 1025 }, { side: "buyer", label: "Title - Escrow Fees", amount: 1025 }];
  assert.equal(dupOf({ side: "seller", desc: "title - escrow  fees", amount: 1025 }, ex).strong, true);
  assert.equal(dupOf({ side: "seller", desc: "Other fee", amount: 1025 }, ex).strong, false);
  assert.equal(dupOf({ side: "seller", desc: "Title - Escrow Fees", amount: 1000 }, ex), null);
  assert.equal(dupOf({ side: "buyer", desc: "x", amount: 5 }, [{ side: "seller", label: "x", amount: 5 }]), null);
});
test("提示词：不要姓名 / parcel 号，只要卖方栏和合计", () => {
  assert.match(PROMPT, /REMOVE person names/); assert.match(PROMPT, /parcel/); assert.match(PROMPT, /SELLER Debit or SELLER Credit/);
});

/* 你那份单据：卖方各行相加 24,391.01，成交价 180,000，到手 155,608.99；最下面的 TOTALS 行借方也是 180,000（已加上 Balance Due） */
const lines = [["Commission", 10395], ["Title and escrow", 3363], ["Taxes and proration", 6981.9], ["HOA payoff and fees", 3651.11]].map(([desc, amount]) => ({ desc, amount, direction: "debit", section: "misc" }));
const base = { sale_price: 180000, seller_lines: lines, buyer_lines: [], totals: { seller_debits: 24391.01, seller_credits: 180000, cash_to_seller: 155608.99 } };
test("checkTotals：读对了（取 Subtotals 行）没有警告", () => {
  assert.deepEqual(checkTotals(tidy(base)), []);
});
test("checkTotals：把最下面的 TOTALS 行（借方 180,000）读成了借方合计 = 提示借方不一致，到手现金和贷方仍对得上", () => {
  const w = checkTotals(tidy({ ...base, totals: { ...base.totals, seller_debits: 180000 } }));
  assert.deepEqual(w.map((x) => x.k), ["debits"]); assert.equal(w[0].printed, 180000); assert.equal(w[0].lines, 24391.01);
});
test("checkTotals：少读了几行时，借方和到手现金都提示；没读到成交价就不比贷方 / 到手现金", () => {
  assert.deepEqual(checkTotals(tidy({ ...base, seller_lines: lines.slice(1) })).map((x) => x.k), ["debits", "cash"]);
  assert.deepEqual(checkTotals(tidy({ ...base, sale_price: null })).map((x) => x.k), []);
});
test("提示词：合计取 Subtotals 行，不取最下面的 TOTALS", () => {
  assert.match(PROMPT, /SUBTOTALS row/); assert.match(PROMPT, /Do NOT use the final TOTALS row/);
});
