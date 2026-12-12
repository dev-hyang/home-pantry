/* 找商店：按店名搜时，Photon 模糊结果里只留名字对得上的 */
import test from "node:test";
import assert from "node:assert/strict";
import { nameHits } from "../js/shops/name-match.js";

const rows = [{ name: "Mariano's" }, { name: "H Mart" }, { name: "Walmart Supercenter" }, { name: "Jewel-Osco" }];

test("去掉空格、标点后包含就算对上", () => {
  assert.deepEqual(nameHits(rows, "marianos").map((x) => x.name), ["Mariano's"]);
  assert.deepEqual(nameHits(rows, "hmart").map((x) => x.name), ["H Mart"]);
  assert.deepEqual(nameHits(rows, "jewel osco").map((x) => x.name), ["Jewel-Osco"]);
});
test("每个词都出现也算对上", () => {
  assert.deepEqual(nameHits(rows, "supercenter walmart").map((x) => x.name), ["Walmart Supercenter"]);
});
test("一个都对不上时保留原结果（交给地图服务的模糊匹配）", () => {
  assert.equal(nameHits(rows, "Mitsuwa").length, rows.length);
});
