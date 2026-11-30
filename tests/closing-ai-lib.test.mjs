import test from "node:test";
import assert from "node:assert/strict";
import { PROMPT, dupOf, tidy } from "../js/house/closing-ai-lib.js";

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
