// 设备「位置与数量」每一行的位置是 place_id（迁移 133）：改名跟着走、位置使用次数按 id 数：node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
const { state } = await import("../js/core/state.js");
const { unitRowsOf: unitsOf } = await import("../js/core/place-text.js");
const { readUnits } = await import("../js/house/asset-read.js");
const { placeUsage } = await import("../js/house/place-usage.js");
const { unitLocOptions } = await import("../js/pantry/unit-place.js");

const room = (id, name, sort) => ({ id, kind: "room", name, property_id: "p1", sort, enabled: true });
const spot = (id, parent, name, sort) => ({ id, kind: "spot", parent_id: parent, name, property_id: "p1", sort, enabled: true });
const setup = () => {
  state.places = [room("r1", "院子", 0), spot("s1", "r1", "东侧外墙面", 0), spot("s2", "r1", "西侧外墙面", 1), room("r2", "地下室", 1)];
  state.assets = [{ id: "g", property_id: "p1", place_id: null }, { id: "ac", property_id: "p1", place_id: "r2" }];
  state.items = []; state.itemPlaces = [];
  state.assetPlaces = [{ id: "a", asset_id: "g", place_id: "s2", qty: 1, note: "", sort: 1 }, { id: "b", asset_id: "g", place_id: "s1", qty: 2, note: "东北角", sort: 0 }, { id: "c", asset_id: "g", place_id: null, qty: 1, note: "原：外墙面", sort: 2 }];
};

test("行按 sort 排，位置文字是现在的房间名；改名后跟着变", () => {
  setup();
  assert.deepEqual(unitsOf(state.assets[0]).map((u) => u.loc), ["院子 · 东侧外墙面", "院子 · 西侧外墙面", ""]);
  state.places = state.places.map((p) => (p.id === "s1" ? { ...p, name: "东墙" } : p));
  assert.equal(unitsOf(state.assets[0])[0].loc, "院子 · 东墙");
});
test("还没保存的设备（草稿）读 units", () => {
  setup();
  assert.deepEqual(unitsOf({ units: [{ place_id: "r2", qty: 1, note: "" }, { place_id: null, qty: 0, note: "" }] }).map((u) => u.loc), ["地下室"]);
});
test("位置使用次数：设备主位置 + 每一行的位置，同一台只算一次", () => {
  setup();
  const use = placeUsage();
  assert.equal(use(state.places[1]).assets, 1);   // 东侧外墙面：g
  assert.equal(use(state.places[0]).assets, 1);   // 院子 = 自己 + 点位：g 只算一次
  assert.equal(use(state.places[3]).assets, 1);   // 地下室：ac 的主位置
});
test("下拉的值是 place_id；已选的停用位置也留着", () => {
  setup(); state.places[2].enabled = false;
  const h = unitLocOptions("p:p1", "s2");
  assert.match(h, /value="s1"/); assert.match(h, /value="s2" selected/);
  assert.ok(!/value="s2"/.test(unitLocOptions("p:p1", "")));
});
test("读表单：位置 id、数量、备注；全空的行不要", () => {
  const row = (loc, qty, note) => ({ querySelector: (q) => ({ "[name=unit_loc]": { value: loc }, "[name=unit_qty]": { value: qty }, "[name=unit_note]": { value: note } })[q] });
  const f = { querySelectorAll: () => [row("s1", "2", ""), row("", "1", ""), row("", "1", " 角落 ")] };
  assert.deepEqual(readUnits(f), [{ place_id: "s1", qty: 2, note: "" }, { place_id: null, qty: 1, note: "角落" }]);
  assert.equal(readUnits({ querySelectorAll: () => [row("", "1", "")] }), null);
});
