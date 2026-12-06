// 物品视图的大类 / 小类多选下拉：选中规则（js/pantry/inventory-filters.js 的 catPatch、inventory-match.js 的 catSel / catMatch）
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { catPatch } from "../js/pantry/inventory-filters.js";
import { catMatch, catSel } from "../js/pantry/inventory-match.js";

const none = { cats: [], subs: [] };
test("选一个大类：镜像到 f.cat，小类回到全部", () => assert.deepEqual(catPatch("cat", ["health"], none), { cat: "health", sub: "all", cats: [], subs: [] }));
test("选多个大类：放进数组，f.cat 是全部", () => assert.deepEqual(catPatch("cat", ["health", "food"], none), { cat: "all", sub: "all", cats: ["health", "food"], subs: [] }));
test("没选大类时选小类：同时选上它的大类", () => assert.deepEqual(catPatch("sub", ["health/保健品"], none), { cat: "health", sub: "保健品", cats: [], subs: [] }));
test("两个大类各选小类：大类都带上", () => assert.deepEqual(catPatch("sub", ["health/保健品", "food/水果"], none), { cat: "all", sub: "all", cats: ["health", "food"], subs: ["health/保健品", "food/水果"] }));
test("去掉大类：它的小类一起去掉；全去掉 = 全部", () => {
  assert.deepEqual(catPatch("cat", ["food"], { cats: ["health", "food"], subs: ["health/保健品", "food/水果"] }), { cat: "food", sub: "水果", cats: [], subs: [] });
  assert.deepEqual(catPatch("cat", [], { cats: ["health"], subs: ["health/保健品"] }), { cat: "all", sub: "all", cats: [], subs: [] });
});
test("catSel：f.cat 不是全部时以它为准，否则读数组", () => {
  assert.deepEqual(catSel({ cat: "health", sub: "保健品", cats: ["x"], subs: [] }), { cats: ["health"], subs: ["health/保健品"] });
  assert.deepEqual(catSel({ cat: "all", cats: ["a", "b"], subs: ["a/1"] }), { cats: ["a", "b"], subs: ["a/1"] });
});
test("catMatch：选了小类的大类只留那几个小类，没选小类的大类整个放行", () => {
  const f = { cat: "all", cats: ["a", "b"], subs: ["a/1"] };
  assert.equal(catMatch({ category: "a", subcategory: "1" }, f), true);
  assert.equal(catMatch({ category: "a", subcategory: "2" }, f), false);
  assert.equal(catMatch({ category: "b", subcategory: "9" }, f), true);
  assert.equal(catMatch({ category: "c", subcategory: "1" }, f), false);
  assert.equal(catMatch({ category: "c" }, { cat: "all", cats: [], subs: [] }), true);
});
