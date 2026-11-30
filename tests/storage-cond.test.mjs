// 存放条件（冷藏 / 冷冻 / 常温）不是位置：由大类带出，默认位置不再预选温度词
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["data.js", "data/house.js"]) vm.runInContext(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), ctx, { filename: f });
globalThis.CATEGORIES = ctx.CATEGORIES; globalThis.GEAR_CATEGORIES = ctx.GEAR_CATEGORIES;
const { storageCond, defaultLocation, isTempLoc } = await import("../js/core/storage-cond.js");

test("温度词不是位置", () => { for (const s of ["冷藏", "冷冻", "常温"]) assert.ok(isTempLoc(s)); for (const s of ["厨房", "", undefined, "toString"]) assert.ok(!isTempLoc(s)); });
test("食品大类带出存放条件：蔬果 / 肉蛋奶豆冷藏，冷冻食品冷冻，米面主食常温", () => {
  assert.deepEqual(storageCond({ category: "fresh" }), { icon: "❄️", label: "冷藏" });
  assert.equal(storageCond({ category: "meat_dairy" }).label, "冷藏");
  assert.equal(storageCond({ category: "frozen" }).label, "冷冻");
  assert.equal(storageCond({ category: "dry" }).label, "常温");
  assert.equal(storageCond({ category: "gear_furniture" }), null);
  assert.equal(storageCond(null), null);
});
test("新物品的默认位置：温度词不预选，别的大类自带的位置照旧", () => {
  assert.equal(defaultLocation("fresh"), "");
  assert.equal(defaultLocation("frozen"), "");
  assert.notEqual(defaultLocation("personal_care"), "冷藏");
});
