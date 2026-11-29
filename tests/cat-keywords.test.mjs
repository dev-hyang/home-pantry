// 分类下拉的搜索关键词：小类名 + 说明里的例子物品（2026-11-29）
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { hintTokens, catKeywords } from "../js/core/cat-keywords.js";

test("说明里「→」后面的是别的分类，不算", () => {
  const tk = hintTokens("洗发、牙膏、护肤；纸巾、清洁剂 → 纸品清洁");
  assert.deepEqual(tk, ["洗发", "牙膏", "护肤"]);
});
test("药品健康：搜体温计、鱼油、洗鼻器都能命中", () => {
  const kw = catKeywords({ id: "health", subs: ["常备药", "保健品", "护理器具"] });
  for (const w of ["体温计", "鱼油", "洗鼻器", "保健品", "护理器具"]) assert.ok(kw.some((k) => k.includes(w)), w);
  assert.ok(!kw.includes("个人护理"), "→ 后面的分类名不进关键词");
});
