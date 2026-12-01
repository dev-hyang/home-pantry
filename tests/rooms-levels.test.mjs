// 楼层下拉选项（2026-12-01）：只列这套房子真有的层，房间当前的值始终保留
import test from "node:test";
import assert from "node:assert/strict";
import { FLOOR_ATTIC, FLOOR_BASEMENT, floorName, floorOptions, levelList } from "../js/core/rooms-levels.js";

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
