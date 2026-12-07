// 位置显示：房间下有启用的点位时，指到房间本身 = 「房间 · 未指定」；没有点位就是房间名：node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import { state } from "../js/core/state.js";
import { placeLabel, placeText } from "../js/core/place-text.js";
import { spotOptions } from "../js/pantry/place-picker.js";

const room = (id, name) => ({ id, kind: "room", name, property_id: "p1", sort: 0, enabled: true });
state.places = [room("r1", "地下室"), { id: "s1", kind: "spot", parent_id: "r1", name: "储物架", property_id: "p1", sort: 0, enabled: true }, room("r2", "厨房"), { id: "s2", kind: "spot", parent_id: "r2", name: "抽屉", property_id: "p1", sort: 0, enabled: false }];

test("有点位的房间本身 = 房间 · 未指定；点位照旧；没有（启用）点位的房间 = 房间名", () => {
  assert.equal(placeLabel(state.places[0]), "地下室 · 未指定");
  assert.equal(placeLabel(state.places[1]), "地下室 · 储物架");
  assert.equal(placeLabel(state.places[2]), "厨房");
  assert.equal(placeText({ place_id: "r1" }), "地下室 · 未指定");
});
test("点位下拉第一项和显示文字同一个写法", () => {
  assert.match(spotOptions("r1", ""), /<option value="">地下室 · 未指定<\/option>/);
  assert.match(spotOptions("r2", ""), /<option value="">厨房<\/option>/);
});
