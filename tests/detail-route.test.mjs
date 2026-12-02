/* 详情页网址判断 + 换页时清单要不要保留已加载的行（返回位置修复，2026-12-02） */
import test from "node:test";
import assert from "node:assert/strict";
import { isDetailRoute, isFormSection, isSubDetail, keepListPages } from "../js/core/detail-route.js";

const r = (section, sub = null, q = "") => ({ section, sub, id: null, q: new URLSearchParams(q) });
const inv = r("pantry", "inventory"), item = r("item"), today = r("today");
const spend = r("bills", "spend", "tab=records"), spendView = r("bills", "spend", "tab=records&view=abc"), spendForm = r("bills", "spend", "form=abc");
const inc = r("bills", "income", "tab=records"), incView = r("bills", "income", "tab=records&view=x");

test("详情 / 表单页：物品、设备、账单是独立 section；花费、收入看 view / form / add 参数", () => {
  for (const s of ["item", "asset", "bill", "otbill"]) assert.equal(isFormSection(r(s)), true);
  assert.equal(isFormSection(spendView), false);
  assert.equal(isSubDetail(spendView), true); assert.equal(isSubDetail(spendForm), true); assert.equal(isSubDetail(r("bills", "spend", "add=1")), true);
  assert.equal(isSubDetail(incView), true); assert.equal(isSubDetail(r("bills", "income", "form=new")), true);
  assert.equal(isSubDetail(spend), false); assert.equal(isSubDetail(inc), false);
  assert.equal(isSubDetail(r("bills", "all", "view=x")), false);   // 别的财务页的 view 参数不算
  assert.equal(isSubDetail(null), false);
});
test("isDetailRoute = 表单页 或 花费 / 收入详情", () => {
  assert.equal(isDetailRoute(item), true); assert.equal(isDetailRoute(spendView), true);
  assert.equal(isDetailRoute(inv), false); assert.equal(isDetailRoute(spend), false);
});
test("进详情页：清单不清空（以前这里清空，返回只剩第一页）", () => {
  assert.equal(keepListPages(inv, item), true);
  assert.equal(keepListPages(spend, spendView), true);
  assert.equal(keepListPages(inc, incView), true);
});
test("详情之间翻动、从表单页回来：保留", () => {
  assert.equal(keepListPages(item, item), true);
  assert.equal(keepListPages(spendView, spendView), true);
  assert.equal(keepListPages(item, inv), true);
});
test("花费 / 收入详情回到原清单（subBack）保留；去别的页照旧清空", () => {
  assert.equal(keepListPages(spendView, spend, true), true);
  assert.equal(keepListPages(spendView, today, false), false);
});
test("普通换页、改钻取参数：照旧回到第一页", () => {
  assert.equal(keepListPages(today, inv), false);
  assert.equal(keepListPages(inv, spend), false);
  assert.equal(keepListPages(spend, r("bills", "spend", "tab=records&cat=food")), false);
});
