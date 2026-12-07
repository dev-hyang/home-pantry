// 物品「也放在」（迁移 131）：位置文字带上另外的位置、选项不含主位置、读表单去掉主位置：node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import { state } from "../js/core/state.js";
import { extraPlaceIds, placeText, placeTextMain } from "../js/core/place-text.js";
import { extraChoices, readExtraPlaces } from "../js/pantry/item-extra-places.js";

const room = (id, name, sort) => ({ id, kind: "room", name, property_id: "p1", sort, enabled: true });
const spot = (id, parent, name, sort) => ({ id, kind: "spot", parent_id: parent, name, property_id: "p1", sort, enabled: true });
state.places = [room("r1", "主卫", 0), spot("s1", "r1", "储物柜", 0), room("r2", "客卫", 1), spot("s2", "r2", "储物柜", 0), room("r3", "厨房", 2)];
state.itemPlaces = [{ id: "x1", item_id: "tp", place_id: "s2" }, { id: "x2", item_id: "tp", place_id: "r3" }, { id: "x3", item_id: "tp", place_id: "gone" }];
const tp = { id: "tp", property_id: "p1", place_id: "s1" };

test("位置文字：主位置 + 也放在（不认识的位置跳过）", () => {
  assert.equal(placeTextMain(tp), "主卫 · 储物柜");
  assert.equal(placeText(tp), "主卫 · 储物柜；客卫 · 储物柜；厨房");
  assert.equal(placeText({ id: "other", place_id: "r3" }), "厨房");   // 没有「也放在」的物品不变
  assert.deepEqual(extraPlaceIds(tp).length, 3);
});
test("只有「也放在」没有主位置也显示", () => {
  assert.equal(placeText({ id: "tp", place_id: null }), "客卫 · 储物柜；厨房");
});
test("选项：同一房产的房间和点位，房间在前点位跟在后面，主位置不列", () => {
  assert.deepEqual(extraChoices(tp).map((p) => p.id), ["r1", "r2", "s2", "r3"]);
});
test("读表单：去掉主位置、不认识的，排序去重", () => {
  const fe = { extra_places: { selectedOptions: [{ value: "s2" }, { value: "s1" }, { value: "zzz" }, { value: "s2" }, { value: "r3" }] } };
  assert.deepEqual(readExtraPlaces(fe, "s1"), ["r3", "s2"]);
  assert.equal(readExtraPlaces({}, "s1"), null);
});
test("位置筛选：主位置和也放在都能命中；选项包含也放在的位置", async () => {
  const { itemLocKeys, itemPlaceInfos } = await import("../js/core/place-text.js");
  assert.deepEqual(itemLocKeys(tp), ["p:s1", "p:s2", "p:r3"]);
  assert.deepEqual(itemPlaceInfos(tp).map((x) => [x.label, x.room, x.isRoom]), [["主卫 · 储物柜", "主卫", false], ["客卫 · 储物柜", "客卫", false], ["厨房", "厨房", true]]);
  assert.deepEqual(itemLocKeys({ id: "o", place_id: "r3" }), ["p:r3"]);
});
