// 药品适用人群：node --test tests/
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const { audienceOf, audienceLabel, sameAudience, audienceField, readAudience, audienceMatch, audienceFilter, audienceFact, audienceApplies } = await import("../js/pantry/item-audience.js");

test("只认合法人群，并固定顺序", () => {
  assert.deepEqual(audienceOf({ audience: ["adult", "bogus", "infant"] }), ["infant", "adult"]);
  assert.deepEqual(audienceOf({}), []);
  assert.deepEqual(audienceOf(null), []);
});
test("比较与标签", () => {
  assert.ok(sameAudience(["child"], ["child"]));
  assert.ok(!sameAudience(["child"], ["adult"]));
  assert.ok(!sameAudience([], ["adult"]));
  assert.equal(audienceLabel({ audience: [] }), "");
});
test("表单：只有药品健康显示，已选的勾上", () => {
  assert.match(audienceField({ category: "health", audience: ["child"] }), /value="child" checked/);
  assert.match(audienceField({ category: "health", audience: [] }), /^<div class="span-2 form-field item-audience" role="group" aria-labelledby="audLbl" >/);
  assert.match(audienceField({ category: "veg", audience: [] }), /aria-labelledby="audLbl" hidden>/);
});
test("读表单：非药品健康为空，只取勾选且合法的", () => {
  const f = (cat, vals) => ({ elements: { category: { value: cat } }, querySelectorAll: () => vals.map((value) => ({ value })) });
  assert.deepEqual(readAudience(f("veg", ["adult"])), []);
  assert.deepEqual(readAudience(f("health", ["senior", "x", "infant"])), ["infant", "senior"]);
});

test("库存筛选：全部 / 某个人群 / 药品里还没标的", () => {
  const med = (audience) => ({ category: "health", audience }), veg = { category: "veg", audience: [] };
  assert.ok(audienceMatch(veg, "all") && audienceMatch(veg, undefined));
  assert.ok(audienceMatch(med(["child", "adult"]), "child"));
  assert.ok(!audienceMatch(med(["adult"]), "child"));
  assert.ok(audienceMatch(med([]), "none"));
  assert.ok(!audienceMatch(veg, "none"), "非药品不算「还没标」");
  assert.ok(!audienceMatch(med(["adult"]), "none"));
});
test("筛选下拉：没人标过就不出现，选着的值保留", () => {
  assert.equal(audienceFilter([{ category: "health", audience: [] }], { aud: "all" }), "");
  assert.match(audienceFilter([{ category: "health", audience: ["child"] }], { aud: "all" }), /id="invAud"/);
  assert.match(audienceFilter([], { aud: "child" }), /value="child" selected/);
});

// 2026-11-30.8：个人护理、母婴耗材也能标；详情页没标的显示「未标」
test("能标人群的大类：药品健康、个人护理、母婴耗材", () => {
  for (const c of ["health", "personal_care", "baby"]) assert.ok(audienceApplies(c), c);
  for (const c of ["fresh", "daily", "gear_baby", "pet", undefined]) assert.ok(!audienceApplies(c), String(c));
});
test("表单：个人护理、母婴耗材也显示，已选的勾上", () => {
  assert.match(audienceField({ category: "personal_care", audience: ["child"] }), /^<div class="span-2 form-field item-audience"[^>]*>[^]*value="child" checked/);
  assert.doesNotMatch(audienceField({ category: "baby", audience: [] }), /aria-labelledby="audLbl" hidden>/);
  assert.match(audienceField({ category: "fresh", audience: [] }), /aria-labelledby="audLbl" hidden>/);
});
test("读表单：个人护理、母婴耗材取勾选值，别的大类为空", () => {
  const f = (cat, vals) => ({ elements: { category: { value: cat } }, querySelectorAll: () => vals.map((value) => ({ value })) });
  assert.deepEqual(readAudience(f("personal_care", ["child", "x"])), ["child"]);
  assert.deepEqual(readAudience(f("baby", ["infant"])), ["infant"]);
  assert.deepEqual(readAudience(f("daily", ["adult"])), []);
});
test("详情页一行：标了显示人群，能标没标显示「未标」，不能标的不显示", () => {
  assert.equal(audienceFact({ category: "health", audience: ["child", "adult"] }), "儿童、成人");
  assert.match(audienceFact({ category: "baby", audience: [] }), /未标/);
  assert.match(audienceFact({ category: "personal_care" }), /未标/);
  assert.equal(audienceFact({ category: "fresh", audience: [] }), "");
});
test("筛选「还没标人群的」：个人护理、母婴也算", () => {
  assert.ok(audienceMatch({ category: "personal_care", audience: [] }, "none"));
  assert.ok(audienceMatch({ category: "baby", audience: [] }, "none"));
  assert.ok(!audienceMatch({ category: "baby", audience: ["infant"] }, "none"));
});
