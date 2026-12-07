// 房间清单的生成与对照（2026-11-30.9）：独栋 4 房 3 卫带地下室车库、公寓 2 房 2 卫、中国地区、楼层前缀
import test from "node:test";
import assert from "node:assert/strict";
import { defaultLayout, diffPlaces, layoutOf, placeLabel, placePath, planRooms, splitFloors } from "../js/core/rooms-logic.js";

const names = (rooms) => rooms.map((r) => r.name);
const room = (rooms, key) => rooms.find((r) => r.key === key);

test("独栋 4 房 3 卫（含半卫）+ 地下室 + 车库 + 草坪：次卧、客卫自动编号", () => {
  const rooms = planRooms({ region: "na", houseType: "sfh", features: ["basement", "garage", "lawn"], layout: { beds: 4, baths: 3, half_baths: 1, floors: 2, family: true, study: true, laundry: true } });
  const n = names(rooms);
  assert.ok(["主卧", "次卧 1", "次卧 2", "次卧 3", "主卫", "客卫 1", "客卫 2", "半卫", "地下室", "车库", "院子", "洗衣房", "家庭室", "书房", "楼梯 / 过道"].every((x) => n.includes(x)), n.join("、"));
  assert.equal(room(rooms, "bed3").en, "Bedroom 3");
  assert.equal(room(rooms, "bath_guest2").en, "Guest bath 2");
});
test("公寓 2 房 2 卫：只有主卧 + 次卧、主卫 + 客卫，没有地下室、车库、阁楼", () => {
  const rooms = planRooms({ region: "na", houseType: "condo", features: [], layout: { beds: 2, baths: 2 } });
  const n = names(rooms);
  assert.ok(n.includes("主卧") && n.includes("次卧") && n.includes("主卫") && n.includes("客卫"));
  assert.ok(!n.some((x) => /次卧 \d|客卫 \d|地下室|车库|阁楼|院子/.test(x)), n.join("、"));
});
test("只有一个卫生间：北美叫浴室，中国叫卫生间；只有一间卧室叫卧室", () => {
  assert.ok(names(planRooms({ region: "na", houseType: "apartment", layout: { beds: 1, baths: 1, half_baths: 0 } })).includes("浴室"));
  const cn = names(planRooms({ region: "cn", houseType: "apartment", layout: { beds: 1, baths: 1, half_baths: 0 } }));
  assert.ok(cn.includes("卫生间") && cn.includes("卧室") && !cn.includes("主卧"));
});
test("卧室的点位：北美衣柜是房屋自带的壁橱，中国是家具衣柜；书房没有衣柜；步入式衣帽间只给主卧", () => {
  const na = planRooms({ region: "na", houseType: "sfh", layout: { beds: 3, walk_in: true, study: true } });
  const closetNa = room(na, "bed2").spots.find((s) => s.key === "closet");
  assert.ok(closetNa && closetNa.builtIn);
  assert.ok(room(na, "bed_primary").spots.some((s) => s.key === "walk_in"));
  assert.ok(!room(na, "bed2").spots.some((s) => s.key === "walk_in"));
  assert.ok(!room(na, "study").spots.some((s) => /closet|wardrobe/.test(s.key)));
  const cn = planRooms({ region: "cn", houseType: "apartment", layout: { beds: 2 } });
  const w = room(cn, "bed_primary").spots.find((s) => s.key === "wardrobe");
  assert.ok(w && !w.builtIn);
  assert.ok(!room(cn, "bed_primary").spots.some((s) => s.key === "closet"));
});
test("中国地区有阳台、玄关，没有地下室 / 洗衣房（除非勾选）", () => {
  const n = names(planRooms({ region: "cn", houseType: "apartment", features: [] }));
  assert.ok(n.includes("阳台") && n.includes("玄关") && !n.includes("地下室") && !n.includes("洗衣房"));
});
test("厨房的点位里有冰箱冷藏 / 冷冻、水槽下柜、墙面橱柜（房屋自带）、岛台（家具）", () => {
  const k = room(planRooms({}), "kitchen");
  const by = Object.fromEntries(k.spots.map((s) => [s.key, s]));
  assert.ok(by.fridge && by.freezer && by.under_sink.builtIn && by.wall_cab.builtIn && !by.island.builtIn);
});
test("没填房间构成：按房型给默认（独栋 3 房 2 卫 + 半卫 + 2 层）；填了的以填的为准，数字被限在合理范围", () => {
  assert.deepEqual([defaultLayout("na", "sfh").beds, defaultLayout("na", "sfh").floors, defaultLayout("na", "condo").beds], [3, 2, 2]);
  const l = layoutOf({ beds: 99, baths: "", floors: 0 }, "na", "sfh");
  assert.deepEqual([l.beds, l.baths, l.floors], [12, 2, 1]);
  assert.ok(planRooms({ region: "na", houseType: "sfh" }).length > 8);
});
test("对照已存的：只补缺的房间和点位，不重复、不删；清单里不再有的只列出来", () => {
  const plan = planRooms({ region: "na", houseType: "condo", layout: { beds: 2, baths: 2 } });
  const first = diffPlaces([], plan);
  assert.equal(first.addRooms.length, plan.length);
  const stored = [{ id: "r1", kind: "room", key: "kitchen", enabled: true }, { id: "r2", kind: "room", key: "bed3", enabled: true }, { id: "s1", kind: "spot", key: "fridge", parent_id: "r1" }];
  const d = diffPlaces(stored, plan);
  assert.ok(!d.addRooms.some((r) => r.key === "kitchen"));
  assert.ok(!d.addSpots.some((x) => x.roomKey === "kitchen" && x.spot.key === "fridge"));
  assert.ok(d.addSpots.some((x) => x.roomKey === "kitchen" && x.spot.key === "under_sink"));
  assert.deepEqual(d.retired.map((p) => p.key), ["bed3"]);
});
test("楼层前缀：同类房间在不同楼层才加，每层只有一间时去掉编号", () => {
  const all = [
    { kind: "room", type: "bath", name: "客卫 1", name_en: "Guest bath 1", floor: 1 },
    { kind: "room", type: "bath", name: "客卫 2", name_en: "Guest bath 2", floor: 2 },
    { kind: "room", type: "bath", name: "主卫", floor: 2 },
  ];
  assert.equal(placeLabel(all[0], all), "1 楼客卫");
  assert.equal(placeLabel(all[1], all), "2 楼客卫");
  assert.equal(placeLabel(all[0], all, true), "Floor 1 Guest bath");
  const same = [{ kind: "room", type: "bath", name: "客卫 1", floor: 1 }, { kind: "room", type: "bath", name: "客卫 2", floor: 1 }];
  assert.equal(placeLabel(same[0], same), "客卫 1");
  assert.equal(placeLabel({ kind: "room", type: "bedroom", name: "次卧" }, []), "次卧");
});

// 2026-11-30.10 每层分布：Gardenia家 = 2 楼 主卧 + 3 次卧 + 主卫 + 客卫；1 楼 1 间卧室 + 1 个公卫（客卫）；地下室
test("每层分布：2 楼主卧 + 3 次卧 + 主卫 + 客卫，1 楼 1 间卧室 + 1 个客卫，带地下室；房间自带楼层，显示名自动加楼层前缀", () => {
  const layout = { floors: 2, floor_plan: [{ beds: 1, baths: 1, half_baths: 0 }, { beds: 4, baths: 2, half_baths: 0 }], primary_floor: 2 };
  const rooms = planRooms({ region: "na", houseType: "sfh", features: ["basement", "garage"], layout });
  const by = (k) => rooms.find((r) => r.key === k);
  assert.equal(by("bed_primary").floor, 2);
  assert.deepEqual([by("bed_f1_1").name, by("bed_f1_1").floor, by("bed_f2_1").name, by("bed_f2_3").name, by("bed_f2_3").floor], ["次卧", 1, "次卧 1", "次卧 3", 2]);
  assert.ok(!by("bed_f2_4"), "2 楼 4 间 = 主卧 + 3 次卧");
  assert.deepEqual([by("bath_primary").name, by("bath_primary").floor, by("bath_f2_1").name, by("bath_f2_1").floor, by("bath_f1_1").name, by("bath_f1_1").floor], ["主卫", 2, "客卫", 2, "客卫", 1]);
  assert.equal(rooms.filter((r) => r.type === "bath").length, 3);
  assert.equal(rooms.filter((r) => r.type === "bedroom").length, 5);
  assert.ok(rooms.some((r) => r.key === "basement") && rooms.some((r) => r.key === "garage"));
  const rows = rooms.map((r) => ({ kind: "room", type: r.type, name: r.name, floor: r.floor }));
  const label = (k) => { const r = by(k); return placeLabel({ kind: "room", type: r.type, name: r.name, floor: r.floor }, rows); };
  assert.deepEqual([label("bed_f1_1"), label("bed_f2_1"), label("bath_f1_1"), label("bath_f2_1"), label("bath_primary")], ["1 楼次卧", "2 楼次卧 1", "1 楼客卫", "2 楼客卫", "主卫"]);
});
test("每层分布：总数 = 各层之和；没指定主卧楼层取卧室最多的那层；楼层数 1 时不用每层分布；建议的分配", () => {
  const L = layoutOf({ floors: 2, floor_plan: [{ beds: 1, baths: 1 }, { beds: 4, baths: 2, half_baths: 1 }] }, "na", "sfh");
  assert.deepEqual([L.beds, L.baths, L.half_baths, L.primary_floor], [5, 3, 1, 2]);
  assert.equal(layoutOf({ floors: 1, floor_plan: [{ beds: 3 }] }, "na", "sfh").floor_plan, undefined);
  assert.deepEqual(splitFloors({ beds: 5, baths: 3, half_baths: 0, floors: 2 }), [{ beds: 1, baths: 1, half_baths: 0 }, { beds: 4, baths: 2, half_baths: 0 }]);
});
test("单卫生间在每层分布下只有一个「浴室」", () => {
  const rooms = planRooms({ region: "na", houseType: "condo", layout: { floors: 2, floor_plan: [{ beds: 0, baths: 0 }, { beds: 2, baths: 1 }] } });
  const baths = rooms.filter((r) => r.type === "bath");
  assert.deepEqual(baths.map((r) => [r.name, r.floor]), [["浴室", 2]]);
});

// 2026-11-30.12 位置选择器：完整显示名
test("placePath：点位 =「房间 · 点位」，房间带楼层前缀，英文界面用 name_en，自己起的名字走翻译", () => {
  const P = "p1", all = [
    { id: "r1", kind: "room", property_id: P, type: "bath", name: "客卫", name_en: "Guest bath", floor: 1 },
    { id: "r2", kind: "room", property_id: P, type: "bath", name: "客卫", name_en: "Guest bath", floor: 2 },
    { id: "s1", kind: "spot", parent_id: "r2", name: "水槽下柜", name_en: "Under-sink cabinet" },
    { id: "r3", kind: "room", property_id: P, type: null, name: "游戏室", name_en: null },
    { id: "s2", kind: "spot", parent_id: "r3", name: "墙角置物架", name_en: null },
  ];
  assert.equal(placePath(all[2], all), "2 楼客卫 · 水槽下柜");
  assert.equal(placePath(all[2], all, true), "Floor 2 Guest bath · Under-sink cabinet");
  assert.equal(placePath(all[0], all), "1 楼客卫");
  const tr = (s) => ({ 游戏室: "Game room", 墙角置物架: "Corner shelf" }[s] || s);
  assert.equal(placePath(all[4], all, true, tr), "Game room · Corner shelf");
  assert.equal(placePath(all[4], all, false, tr), "游戏室 · 墙角置物架".replace("游戏室", "Game room").replace("墙角置物架", "Corner shelf"));
  assert.equal(placePath(null, all), "");
});

import { canSplit, splitDirs, splitSpots } from "../js/core/spot-split.js";
test("按方位拆分：墙是东西南北，墙角是东北 / 东南 / 西南 / 西北；同房间已有同名的跳过；车辆和非墙面点位不能拆", () => {
  assert.deepEqual(splitDirs("wall_in").map((d) => d.id), ["N", "E", "S", "W"]);
  assert.deepEqual(splitSpots("wall_in", ["S", "N"]).map((s) => s.zh), ["北侧内墙面", "南侧内墙面"], "顺序按方位清单");
  assert.deepEqual(splitSpots("corner", ["SE"]), [{ zh: "东南墙角", en: "Southeast corner" }]);
  assert.equal(splitSpots("wall_out", ["N"])[0].en, "North exterior wall");
  assert.deepEqual(splitSpots("wall_in", ["N", "W"], ["北侧内墙面"]).map((s) => s.zh), ["西侧内墙面"]);
  assert.ok(canSplit({ key: "ceiling" }) === false && canSplit({ key: "corner" }) && !canSplit({ key: "corner", asset_id: "a" }) && !canSplit({ key: null }));
});
