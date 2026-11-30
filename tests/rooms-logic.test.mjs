// 房间清单的生成与对照（2026-11-30.9）：独栋 4 房 3 卫带地下室车库、公寓 2 房 2 卫、中国地区、楼层前缀
import test from "node:test";
import assert from "node:assert/strict";
import { defaultLayout, diffPlaces, layoutOf, placeLabel, planRooms } from "../js/core/rooms-logic.js";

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
