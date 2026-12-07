// 相近的已有物品：包含 / 差一个字 / 中文部分互相包含（≥ 3 字）：node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import { state } from "../js/core/state.js";
import { similarItems } from "../js/core/item-match.js";

state.items = ["收纳盒", "球类玩具", "加湿器", "NOCO GBC013 Box", "牛奶"].map((name, i) => ({ id: `i${i}`, name, category: "other" }));
const names = (q) => similarItems(q, { limit: 5 }).map((i) => i.name);

test("中文部分互相包含（≥ 3 字）：Oridom橱柜收纳盒 ~ 收纳盒", () => {
  assert.deepEqual(names("Oridom橱柜收纳盒"), ["收纳盒"]);
});
test("太短的中文部分不乱对：Gecko Run Marble玩具 不对球类玩具", () => {
  assert.deepEqual(names("Gecko Run Marble玩具"), []);
});
test("原有规则不变：包含、差一个字", () => {
  assert.deepEqual(names("Homedics加湿器"), ["加湿器"]);
  assert.deepEqual(names("牛奶糖"), ["牛奶"]);
});
