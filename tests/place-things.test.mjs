import test from "node:test";
import assert from "node:assert/strict";
import { defaultPageSize, filterThings, pageOf, sortThings, thingsAt } from "../js/core/place-things.js";

const places = [{ id: "r1", kind: "room" }, { id: "s1", kind: "spot", parent_id: "r1" }, { id: "s2", kind: "spot", parent_id: "r1" }, { id: "r2", kind: "room" }, { id: "s3", kind: "spot", parent_id: "r2" }];
const data = {
  places,
  items: [{ id: "i1", name: "纸巾", category: "paper", place_id: "s1", created_at: "2026-12-01T10:00:00Z", quantity: 3, unit: "包" }, { id: "i2", name: "电池", category: "gear", place_id: "s3", created_at: "2026-12-05T10:00:00Z" },
    { id: "i3", name: "胶带", category: "gear", place_id: "s2", created_at: "2026-11-01T10:00:00Z" }, { id: "i4", name: "手电", category: "gear", place_id: null }],
  assets: [{ id: "a1", name: "冷冻柜", type: "freezer", place_id: "s2", created_at: "2026-12-03T10:00:00Z" }, { id: "a2", name: "吸尘器", type: "vacuum", place_id: null, created_at: null }],
  itemPlaces: [{ item_id: "i2", place_id: "s1" }],
  assetPlaces: [{ asset_id: "a2", place_id: "s2" }],
};

test("房间 = 它自己 + 下面所有点位；也放在、位置与数量的行都算；同一件只出现一次", () => {
  const r1 = thingsAt(places[0], data);
  assert.deepEqual(r1.map((x) => x.id).sort(), ["a1", "a2", "i1", "i2", "i3"]);
  assert.deepEqual(r1.find((x) => x.id === "i2").spotIds, ["s1"], "i2 主位置在 r2 下，只算在 r1 范围内的「也放在」");
  assert.deepEqual(thingsAt(places[1], data).map((x) => x.id).sort(), ["i1", "i2"]);
  assert.deepEqual(thingsAt(null, data), []);
});
test("数量和统计口径：房间的条数 = 物品 + 设备", () => assert.equal(thingsAt(places[3], data).length, 1));
test("筛选：类型 / 分类 / 点位 / 搜索（名字和分类名）", () => {
  const rows = thingsAt(places[0], data);
  assert.deepEqual(filterThings(rows, { kind: "asset" }).map((x) => x.id).sort(), ["a1", "a2"]);
  assert.deepEqual(filterThings(rows, { cat: "gear" }).map((x) => x.id), ["i2", "i3"].filter((id) => rows.some((r) => r.id === id && r.cat === "gear")));
  assert.deepEqual(filterThings(rows, { spot: "s2" }).map((x) => x.id).sort(), ["a1", "a2", "i3"]);
  assert.deepEqual(filterThings(rows, { q: "纸" }).map((x) => x.id), ["i1"]);
  assert.deepEqual(filterThings(rows, { q: "家电" }, (r) => (r.kind === "asset" ? "家电" : "")).map((x) => x.id).sort(), ["a1", "a2"]);
});
test("排序：默认最近创建在前，没有创建时间的排最后；最早在前也把没时间的放最后；按名字", () => {
  const rows = thingsAt(places[0], data);
  assert.deepEqual(sortThings(rows).map((x) => x.id), ["i2", "a1", "i1", "i3", "a2"]);
  assert.deepEqual(sortThings(rows, "old").map((x) => x.id), ["i3", "i1", "a1", "i2", "a2"]);
  assert.equal(sortThings(rows, "name").length, 5);
});
test("分页：页码夹在范围内；空列表 = 第 1 页共 1 页", () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ id: i }));
  assert.deepEqual([pageOf(rows, 1, 5).rows.length, pageOf(rows, 3, 5).rows.length, pageOf(rows, 9, 5).page, pageOf(rows, 3, 5).from, pageOf(rows, 3, 5).to], [5, 2, 3, 11, 12]);
  assert.deepEqual(pageOf([], 4, 10), { rows: [], page: 1, pages: 1, total: 0, from: 0, to: 0 });
});
test("默认每页条数：手机竖屏 5，矮屏 5，高的电脑屏 15，只会是 5 / 10 / 15", () => {
  assert.equal(defaultPageSize(390, 780), 5);
  assert.equal(defaultPageSize(1280, 600), 5);
  assert.equal(defaultPageSize(1280, 911), 10);
  assert.equal(defaultPageSize(1920, 1200), 15);
  for (const [w, h] of [[360, 640], [768, 1024], [1440, 900]]) assert.ok([5, 10, 15].includes(defaultPageSize(w, h)));
});
