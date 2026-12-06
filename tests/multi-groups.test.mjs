import test from "node:test";
import assert from "node:assert/strict";
import { groupedMultiOptions, groupSummary } from "../js/pantry/multi-groups.js";

const groups = [
  { id: "厨房", head: "全部「厨房」", items: [{ value: "厨房 · 冰箱", label: "厨房 · 冰箱" }, { value: "厨房 · 橱柜", label: "厨房 · 橱柜" }] },
  { id: "车库", head: "全部「车库」", items: [{ value: "车库", label: "车库" }] },
];
test("两项以上的组有分组头，一项的组没有", () => {
  const h = groupedMultiOptions(groups, new Set());
  assert.match(h, /value="g:厨房"/);
  assert.doesNotMatch(h, /value="g:车库"/);
  assert.match(h, /value="i:车库"/);   // 单项的组：i:，不缩进
  assert.match(h, /value="c:厨房 · 冰箱"[^>]*data-g="厨房"/);   // 有分组头的组：c:，缩进
});
test("组里全选时分组头也勾上；只选一部分不勾", () => {
  assert.match(groupedMultiOptions(groups, new Set(["厨房 · 冰箱", "厨房 · 橱柜"])), /value="g:厨房"[^>]*selected/);
  assert.doesNotMatch(groupedMultiOptions(groups, new Set(["厨房 · 冰箱"])), /value="g:厨房"[^>]*selected/);
});
test("摘要：整组选满显示分组头，其余列出选中的项", () => {
  assert.equal(groupSummary(groups, ["厨房 · 冰箱", "厨房 · 橱柜", "车库"]), "全部「厨房」、车库");
  assert.equal(groupSummary(groups, ["厨房 · 冰箱"]), "厨房 · 冰箱");
  assert.equal(groupSummary(groups, []), "");
});
