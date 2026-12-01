// 楼层下拉选项（2026-12-01）：只列这套房子真有的层，房间当前的值始终保留
import test from "node:test";
import assert from "node:assert/strict";
import { FLOOR_ATTIC, FLOOR_BASEMENT, floorName, floorOptions, floorPrefix, levelList, levelRows, livingLevels } from "../js/core/rooms-levels.js";
import { layoutOf, placeLabel, planRooms } from "../js/core/rooms-logic.js";

test("楼层数 = 1：只有 1 楼，不再列 2–5 楼", () => {
  assert.deepEqual(floorOptions({ floors: 1 }, null), [1]);
});

test("楼层数 = 6：6 楼也能选（原来写死到 5）", () => {
  assert.deepEqual(floorOptions({ floors: 6 }, null), [1, 2, 3, 4, 5, 6]);
});

test("房间当前的值不在范围里时保留，未设不补", () => {
  assert.deepEqual(floorOptions({ floors: 2 }, 4), [1, 2, 4]);
  assert.deepEqual(floorOptions({ floors: 2 }, null), [1, 2]);
  assert.deepEqual(floorOptions({ floors: 2 }, ""), [1, 2]);
});

test("地下室住人、阁楼住人才进下拉：从下到上排", () => {
  assert.deepEqual(levelList({ floors: 2 }, { basement: true, attic: true }), [FLOOR_BASEMENT, 1, 2, FLOOR_ATTIC]);
  assert.deepEqual(floorOptions({ floors: 2 }, FLOOR_BASEMENT), [FLOOR_BASEMENT, 1, 2]);   // 不住人了，但房间已设在地下室：保留
});

test("层的名字：地下室 / 阁楼 / N 楼", () => {
  const tr = (s, v) => (v ? s.replace("{n}", v.n) : s);
  assert.equal(floorName(FLOOR_BASEMENT, tr), "地下室");
  assert.equal(floorName(FLOOR_ATTIC, tr), "阁楼");
  assert.equal(floorName(3, tr), "3 楼");
});

// ───── 住人的地下室 / 阁楼（2026-12-01.4）─────
const cell = (beds, baths, half_baths = 0) => ({ beds, baths, half_baths });
const base = { floors: 2, floor_plan: [cell(1, 1, 1), cell(3, 2)], primary_floor: 2 };
const keyOk = (r) => /^[a-z][a-z0-9_]{1,39}$/.test(r.key);

test("没装修的地下室：不算一层，总数不变，只有储物房间（楼层空）", () => {
  const L = layoutOf({ ...base, basement_finish: "unfinished", basement_plan: cell(2, 1) }, "na", "sfh", ["basement"]);
  assert.equal(L.beds, 4); assert.deepEqual(L.extra_levels, []);
  const rooms = planRooms({ region: "na", houseType: "sfh", features: ["basement"], layout: { ...base, basement_finish: "unfinished" } });
  assert.equal(rooms.find((r) => r.key === "basement").floor, null);
});

test("部分装修：地下室是一层，总数 = 各层之和，住人房间带 -1 楼，设备储物间保留", () => {
  const layout = { ...base, basement_finish: "partial", basement_plan: cell(1, 1) };
  const L = layoutOf(layout, "na", "sfh", ["basement"]);
  assert.deepEqual([L.beds, L.baths, L.half_baths], [5, 4, 1]);
  assert.deepEqual(levelRows(L).map((r) => r.floor), [FLOOR_BASEMENT, 1, 2]);
  const rooms = planRooms({ region: "na", houseType: "sfh", features: ["basement"], layout });
  assert.ok(rooms.every(keyOk), rooms.filter((r) => !keyOk(r)).map((r) => r.key).join());
  assert.equal(rooms.find((r) => r.key === "basement").floor, FLOOR_BASEMENT);   // 设备储物间留着
  assert.equal(rooms.find((r) => r.key === "bed_fb_1").floor, FLOOR_BASEMENT);
  assert.equal(rooms.find((r) => r.key === "bath_fb_1").floor, FLOOR_BASEMENT);
  assert.ok(rooms.some((r) => r.key === "stairs"));
});

test("全装修：同样住人，也保留小的设备储物间", () => {
  const rooms = planRooms({ region: "na", houseType: "sfh", features: ["basement"], layout: { ...base, basement_finish: "full", basement_plan: cell(1, 0, 1) } });
  assert.ok(rooms.some((r) => r.key === "basement" && r.floor === FLOOR_BASEMENT));
  assert.ok(rooms.some((r) => r.key === "bath_half_fb_1"));
});

test("没勾「地下室」设施：装修程度不生效", () => {
  const L = layoutOf({ ...base, basement_finish: "full", basement_plan: cell(2, 2) }, "na", "sfh", []);
  assert.equal(L.beds, 4); assert.deepEqual(levelRows(L).map((r) => r.floor), [1, 2]);
});

test("只有 1 个地上层 + 住人的地下室：也有每层分布", () => {
  const L = layoutOf({ floors: 1, floor_plan: [cell(1, 1)], basement_finish: "full", basement_plan: cell(2, 1) }, "na", "sfh", ["basement"]);
  assert.deepEqual([L.beds, L.baths], [3, 2]); assert.deepEqual(levelRows(L).map((r) => r.floor), [FLOOR_BASEMENT, 1]);
});

test("地上层都没有卧室：主卧放在卧室最多的地下室", () => {
  const rooms = planRooms({ region: "na", houseType: "sfh", features: ["basement"], layout: { floors: 1, floor_plan: [cell(0, 1)], basement_finish: "partial", basement_plan: cell(2, 0) } });
  assert.equal(rooms.find((r) => r.key === "bed_primary").floor, FLOOR_BASEMENT);
  assert.equal(rooms.filter((r) => r.type === "bedroom").length, 2);
});

test("阁楼装修成能住人：算一层（floor 10），不再生成储物的阁楼；没装修的仍是储物房间", () => {
  const fin = planRooms({ region: "na", houseType: "sfh", features: [], layout: { ...base, attic: true, attic_finish: "finished", attic_plan: cell(1, 0) } });
  assert.ok(!fin.some((r) => r.key === "attic")); assert.equal(fin.find((r) => r.key === "bed_fa_1").floor, FLOOR_ATTIC);
  const sto = planRooms({ region: "na", houseType: "sfh", features: [], layout: { ...base, attic: true, attic_finish: "storage" } });
  assert.ok(sto.some((r) => r.key === "attic"));
  assert.deepEqual(livingLevels({ attic: true, attic_finish: "finished" }, []), { basement: false, attic: true });
});

test("显示名：地下室 / 阁楼前缀，不是「-1 楼」", () => {
  assert.equal(floorPrefix(FLOOR_BASEMENT), "地下室"); assert.equal(floorPrefix(FLOOR_ATTIC, true), "Attic "); assert.equal(floorPrefix(2), "2 楼");
  const all = [{ kind: "room", type: "bedroom", name: "次卧", floor: 2 }, { kind: "room", type: "bedroom", name: "次卧", floor: FLOOR_BASEMENT }];
  assert.equal(placeLabel(all[1], all), "地下室次卧"); assert.equal(placeLabel(all[0], all), "2 楼次卧");
});
