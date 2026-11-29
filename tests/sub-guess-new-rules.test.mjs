// 2026-11-28.43 新增的小类识别：笔盒里的东西 → 文具；浴帘 → 窗帘地毯；晾衣杆等 → 晾晒·浴室收纳
import test from "node:test";
import assert from "node:assert/strict";
import { guessFor } from "../js/core/sub-guess.js";

test("文具耗材里的橡皮、圆规、练习本", () => {
  assert.deepEqual(guessFor("橡皮擦", "study", null), ["study", "文具"]);
  assert.deepEqual(guessFor("YPLUS Geometry Set, Protractor and Compass Set", "study", null), ["study", "文具"]);
  assert.deepEqual(guessFor("练习本 10 本", "study", null), ["study", "练习本"]);
});
test("浴帘归窗帘地毯；英文 shower curtain 也行", () => {
  assert.deepEqual(guessFor("浴帘", "gear_home", null), ["gear_home", "窗帘地毯"]);
  assert.deepEqual(guessFor("Shower Curtain Liner", "gear_home", null), ["gear_home", "窗帘地毯"]);
});
test("晾衣杆、毛巾架、浴室置物架归装饰收纳 · 晾晒·浴室收纳", () => {
  for (const n of ["晾衣杆", "不锈钢毛巾架", "浴室置物架", "Clothes Drying Rack"]) assert.deepEqual(guessFor(n, "gear_decor", null), ["gear_decor", "晾晒·浴室收纳"], n);
});
