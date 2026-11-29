// 物品视图的大类 / 小类筛选下拉：选小类时带上它的大类（2026-11-29）
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { invFilterPatch } from "../js/pantry/inventory-filters.js";

test("换大类：小类回到全部", () => assert.deepEqual(invFilterPatch("invCatF", "health"), { cat: "health", sub: "all" }));
test("大类是全部时选小类：值是 大类/小类，同时选上大类", () => assert.deepEqual(invFilterPatch("invSubF", "health/保健品"), { cat: "health", sub: "保健品" }));
test("已选大类时选小类：只换小类", () => assert.deepEqual(invFilterPatch("invSubF", "保健品"), { sub: "保健品" }));
test("小类选回全部；别的下拉不处理", () => {
  assert.deepEqual(invFilterPatch("invSubF", "all"), { sub: "all" });
  assert.equal(invFilterPatch("invLoc", "x"), null);
});
