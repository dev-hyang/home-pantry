// 录入购物：花费记到哪件物品上：node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { spendItemId } from "../js/pantry/scan-link.js";

const norm = (s) => String(s).trim().toLowerCase();
const find = (n) => ({ 牛奶: { id: "m1" } }[n] || null);
const base = { newIds: new Map([["储物箱", "n1"]]), find, norm };

test("选了已有物品：就是那一件", () => {
  assert.equal(spendItemId({ ...base, row: { target: "m9", name: "牛奶" }, item: { id: "m9" } }), "m9");
});
test("新建物品：用同一批刚建好的那件（以前是空，物品页找不到这笔花费）", () => {
  assert.equal(spendItemId({ ...base, row: { target: "__new", name: "储物箱" }, item: null }), "n1");
});
test("新建物品：名字超过 60 个字，按截断后的名字找", () => {
  const long = "A".repeat(70), ids = new Map([[norm("A".repeat(60)), "n2"]]);
  assert.equal(spendItemId({ ...base, newIds: ids, row: { target: "__new", name: long }, item: null }), "n2");
});
test("只记花费：名字一样的已有物品关联上，没有就空", () => {
  assert.equal(spendItemId({ ...base, row: { target: "__skip", name: "牛奶" }, item: null }), "m1");
  assert.equal(spendItemId({ ...base, row: { target: "__skip", name: "没有的东西" }, item: null }), null);
});
test("手续费 / 税：不属于任何物品", () => {
  assert.equal(spendItemId({ ...base, row: { target: "__skip", name: "牛奶", fee: true }, item: null }), null);
});
test("新建但没建成（newIds 里没有）：空，不报错", () => {
  assert.equal(spendItemId({ ...base, row: { target: "__new", name: "别的" }, item: null }), null);
});
