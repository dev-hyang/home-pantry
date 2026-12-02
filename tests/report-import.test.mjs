import test from "node:test";
import assert from "node:assert/strict";
import { chunkPages, chunkPrompt, mergeFindings, quotePage, redact, tidyFindings } from "../js/house/report/report-lib.js";
import { diffReport, locDiffers, matchAsset } from "../js/house/report/report-diff.js";
import { applyToDraft, buildAsset, buildProfile, noteLine } from "../js/house/report/report-apply.js";
import { itemsToText } from "../js/house/report/pdf-text.js";

const ctx = { roofs: ["asphalt", "metal"], exteriors: ["vinyl", "brick"], floorings: ["tile", "carpet", "lvp"], features: ["forced_air", "central_ac", "heat_pump", "sump_pump"],
  types: [{ id: "furnace", name: "暖风炉" }, { id: "ac", name: "中央空调" }, { id: "water_heater", name: "热水器" }, { id: "disposal", name: "垃圾处理器" }, { id: "toilet", name: "马桶" }] };

test("redact：去掉为谁准备 / 检查员 / 邮箱 / 电话行，街道地址换成 [address]", () => {
  const out = redact("Inspection prepared for: Jane Doe & John Doe\nInspector: Sam Lee\n12 Maple Ln Springfield, IL 62701\nEmail: a@b.com\nCall 555-123-4567\nFurnace: gas, 2019");
  assert.doesNotMatch(out, /Jane|Sam|a@b|555|Maple|62701/);
  assert.match(out, /Furnace: gas, 2019/);
  assert.match(redact("Master House Inspector  697 Gardenia Ln Bartlett, IL 60103"), /\[address\]/);
});
test("chunkPages：按页攒块、带页码标记、空页跳过、一页超长也不拆", () => {
  const pages = [{ n: 1, text: "a".repeat(60) }, { n: 2, text: "" }, { n: 3, text: "b".repeat(60) }, { n: 4, text: "c".repeat(200) }];
  const c = chunkPages(pages, 150);
  assert.equal(c.length, 2); assert.deepEqual([c[0].from, c[0].to, c[1].from, c[1].to], [1, 3, 4, 4]);
  assert.match(c[0].text, /\[p\.1\]/); assert.match(c[0].text, /\[p\.3\]/); assert.doesNotMatch(c[0].text, /\[p\.2\]/);
});
test("提示词：只从给定 id 里选、不要个人信息、按语言写说明", () => {
  assert.match(chunkPrompt(ctx), /asphalt, metal/); assert.match(chunkPrompt(ctx), /furnace=暖风炉/); assert.match(chunkPrompt(ctx), /Simplified Chinese/);
  assert.match(chunkPrompt(ctx, "en"), /in English/); assert.match(chunkPrompt(ctx), /person names/);
});
test("tidyFindings：不认识的 id 丢掉、年份和页码校验、没有问题时 issue 为空、乱输入不报错", () => {
  const f = tidyFindings({ house: { year_built: "1986", facts: [{ field: "roof", id: "slate", quote: "Slate roof" }, { field: "exterior", id: "vinyl", quote: "Vinyl siding", page: 5 }, { field: "exterior", id: "x", quote: "x siding" }, { field: "flooring", id: "tile", quote: "Ceramic tile", page: 8 }, { field: "features", id: "forced_air", quote: "forced air" }, { field: "features", id: "bogus", quote: "bogus" }], page: "3" },
    emergency: { gas_main: "左侧外墙", panel: "N/A", page: 33 },
    equipment: [{ type: "furnace", name: "Furnace", brand: "Comfort Maker", manufacture_year: "May 2019", condition: "issue", issue: "排气管漏", page: 17 },
      { type: "disposal", name: "垃圾处理器", condition: "ok", issue: "should be dropped", page: 13 }, { type: "nope", name: "?", page: 1 }, { type: "nope" }] }, ctx, { now: 2026 });
  assert.equal(f.house.year_built, 1986); assert.equal(f.house.roof, null); assert.deepEqual(f.house.exterior, ["vinyl"]); assert.deepEqual(f.house.features, ["forced_air"]);
  assert.equal(f.emergency.panel, null); assert.equal(f.emergency.gas_main, "左侧外墙");
  assert.equal(f.equipment.length, 3);   // 最后一条没有类型也没有名字：丢掉
  assert.equal(f.equipment[0].manufacture_year, 2019); assert.equal(f.equipment[0].issue, "排气管漏");
  assert.equal(f.equipment[1].issue, null); assert.equal(f.equipment[2].type, null);
  assert.deepEqual(tidyFindings(null, ctx).equipment, []);
  assert.equal(tidyFindings({ equipment: [{ type: "ac", manufacture_year: 1900 }] }, ctx).equipment[0].manufacture_year, null);
  assert.equal(f.house.evidence["exterior:vinyl"].page, 5);
});
test("mergeFindings：房屋资料取第一个有值的、列表求并集；同类型设备合并；马桶这类固定装置不合并", () => {
  const a = tidyFindings({ house: { year_built: 1986, facts: [{ field: "features", id: "forced_air", quote: "furnace" }], page: 2 }, equipment: [{ type: "furnace", name: "Furnace", brand: "ICP", page: 17 }, { type: "toilet", name: "马桶 1" }] }, ctx);
  const b = tidyFindings({ house: { year_built: 1990, facts: [{ field: "features", id: "sump_pump", quote: "sump pump" }] }, equipment: [{ type: "furnace", name: "Furnace", model: "N9", condition: "issue", issue: "漏", page: 18 }, { type: "toilet", name: "马桶 2" }] }, ctx);
  const m = mergeFindings([a, b]);
  assert.equal(m.house.year_built, 1986); assert.deepEqual(m.house.features, ["forced_air", "sump_pump"]);
  assert.equal(m.equipment.filter((x) => x.type === "furnace").length, 1);
  const fu = m.equipment.find((x) => x.type === "furnace"); assert.equal(fu.brand, "ICP"); assert.equal(fu.model, "N9"); assert.equal(fu.issue, "漏"); assert.equal(fu.page, 17);
  assert.equal(m.equipment.filter((x) => x.type === "toilet").length, 2);
});

const profile = { year_built: 1986, roof: null, exterior: ["vinyl"], flooring: ["lvp"], features: ["forced_air", "heat_pump", "central_ac"], emergency: { panel: "地下室" } };
const assets = [{ id: "f1", type: "furnace", name: "暖风炉", brand: null, model: null, serial: null, manufacture_year: null, location: "储物/设备间", notes: null },
  { id: "ac1", type: "ac", name: "中央空调", brand: "Carrier", manufacture_year: 2015, location: "地下室" },
  { id: "d1", type: "disposal", name: "垃圾处理器", brand: "InsinkErator", notes: "旧备注" }];
const found = mergeFindings([tidyFindings({ house: { year_built: 1986, facts: [{ field: "roof", id: "asphalt", quote: "Asphalt shingles noted", page: 25 }, { field: "exterior", id: "vinyl", quote: "Vinyl siding", page: 29 }, { field: "flooring", id: "tile", quote: "Ceramic tile is noted", page: 7 }, { field: "flooring", id: "lvp", quote: "LVP", page: 7 }, { field: "features", id: "forced_air", quote: "gas fired forced hot air", page: 17 }, { field: "features", id: "central_ac", quote: "AC compressor", page: 18 }], page: 5 },
  emergency: { gas_main: "左侧外墙", panel: "地下室，200A", page: 33 },
  equipment: [{ type: "furnace", name: "Furnace", brand: "Comfort Maker", model: "N9MSB", serial: "A19", manufacture_year: 2019, detail: "燃气 100 kBTU", condition: "issue", issue: "排气管漏", page: 17 },
    { type: "ac", name: "AC", brand: "Comfort Maker", manufacture_year: 2019, location: "exterior", page: 18 },
    { type: "water_heater", name: "热水器", brand: "Rheem", manufacture_year: 2019, detail: "燃气 40 加仑", page: 20 },
    { type: "disposal", name: "垃圾处理器", brand: "InsinkErator", condition: "issue", issue: "顶部生锈漏水", page: 13 },
    { type: "toilet", name: "马桶", brand: "X", page: 8 }] }, ctx)]);

test("diffReport：补空 / 更正 / 新增 / 备注分类，更正默认不勾，其余默认勾", () => {
  const d = diffReport(found, { profile, assets, fixtures: new Set(["toilet"]), types: ctx.types });
  const p = (id) => d.profile.find((r) => r.id === id);
  assert.equal(p("p:year_built"), undefined);   // 一样：不出现
  assert.equal(p("p:roof").kind, "fill"); assert.equal(p("p:roof").on, true); assert.equal(p("p:roof").quote, "Asphalt shingles noted"); assert.equal(p("p:roof").page, 25);
  assert.equal(p("p:flooring:+tile").kind, "fill"); assert.equal(p("p:flooring:+lvp"), undefined);
  assert.equal(p("p:features:-heat_pump").kind, "correct"); assert.equal(p("p:features:-heat_pump").on, false);
  assert.equal(p("p:em:gas_main").kind, "fill"); assert.equal(p("p:em:panel").kind, "correct");   // 地下室 vs 地下室，200A：不同，要核对
  const card = (t) => d.assets.find((a) => a.type === t);
  assert.deepEqual(card("furnace").rows.map((r) => [r.field, r.kind, r.on]), [["brand", "fill", true], ["model", "fill", true], ["serial", "fill", true], ["manufacture_year", "fill", true], ["notes", "note", true]]);
  assert.deepEqual(card("ac").rows.map((r) => [r.field, r.kind, r.on]), [["brand", "correct", false], ["manufacture_year", "correct", false]]);   // 档案里是 Carrier 2015，报告是 Comfort Maker 2019
  assert.equal(card("ac").loc, "exterior"); assert.equal(card("ac").curLoc, "地下室");   // 报告说室外、档案写地下室：提示
  assert.equal(card("furnace").loc, null);   // 报告没写位置
  assert.equal(card("water_heater").isNew, true); assert.equal(card("water_heater").rows.filter((r) => r.field !== "notes").every((r) => r.kind === "new"), true);
  assert.deepEqual(card("disposal").rows.map((r) => r.field), ["notes"]);   // 品牌一样：只剩备注
  assert.equal(card("toilet"), undefined);   // 固定装置不新建
});
test("diffReport：品牌写法不同但包含关系（ICP / Comfort Maker vs Comfort Maker）不算更正", () => {
  const d = diffReport(found, { profile, assets: [{ ...assets[0], brand: "ICP / Comfort Maker" }, ...assets.slice(1)], fixtures: new Set(), types: ctx.types });
  assert.equal(d.assets.find((a) => a.type === "furnace").rows.some((r) => r.field === "brand"), false);
});
test("diffReport：备注里已经有的问题不重复；没有任何变化的设备不出现", () => {
  const d = diffReport(found, { profile, assets: [...assets.slice(0, 2), { ...assets[2], notes: "旧 顶部生锈漏水" }], fixtures: new Set(), types: ctx.types });
  assert.equal(d.assets.find((a) => a.type === "disposal"), undefined);
});
test("matchAsset：多台同类型先看品牌、再看位置，对不上返回 null；已退役的不算", () => {
  const two = [{ id: "a", type: "ac", brand: "Carrier", location: "二楼" }, { id: "b", type: "ac", brand: "Trane", location: "一楼" }];
  assert.equal(matchAsset({ type: "ac", brand: "trane" }, two).id, "b");
  assert.equal(matchAsset({ type: "ac", location: "一楼" }, two).id, "b");
  assert.equal(matchAsset({ type: "ac", brand: "Lennox" }, two), null);
  const fr = [{ id: "k", type: "refrigerator", location: "厨房" }, { id: "m", type: "refrigerator", location: "主卧" }, { id: "b", type: "refrigerator", location: "地下室" }];
  assert.equal(matchAsset({ type: "refrigerator", location: "Kitchen" }, fr).id, "k");   // 中英文位置词也能对上
  assert.equal(matchAsset({ type: "refrigerator", location: "Basement" }, fr).id, "b");
  assert.equal(matchAsset({ type: "ac" }, [two[0], { ...two[1], gone: true }], (a) => a.gone).id, "a");
});
test("buildProfile：只追加；明确勾选才去掉热泵；紧急信息只改勾选的字段", () => {
  const d = diffReport(found, { profile, assets, fixtures: new Set(), types: ctx.types });
  const pick = (ids) => d.profile.filter((r) => ids.includes(r.id));
  const p = buildProfile(profile, pick(["p:roof", "p:flooring:+tile", "p:em:gas_main"]));
  assert.equal(p.roof, "asphalt"); assert.deepEqual(p.flooring, ["lvp", "tile"]); assert.equal(p.emergency.gas_main, "左侧外墙"); assert.equal(p.emergency.panel, "地下室");
  assert.deepEqual(p.features, ["forced_air", "heat_pump", "central_ac"]);   // 没勾热泵：不动
  assert.deepEqual(buildProfile(profile, pick(["p:features:-heat_pump"])).features, ["forced_air", "central_ac"]);
  assert.deepEqual(profile.features, ["forced_air", "heat_pump", "central_ac"]);   // 原对象不被改
});
test("buildAsset：已有设备只改勾选的字段、备注追加；新设备带类型默认值；一行没勾 = 不保存", () => {
  const d = diffReport(found, { profile, assets, fixtures: new Set(), types: ctx.types });
  const fc = d.assets.find((a) => a.type === "furnace");
  const rec = buildAsset(fc, fc.rows.filter((r) => ["brand", "notes"].includes(r.field)), assets[0], { label: "验房报告" });
  assert.equal(rec.brand, "Comfort Maker"); assert.equal(rec.model, null); assert.equal(rec.id, "f1"); assert.equal(rec.notes, "验房报告：燃气 100 kBTU；排气管漏");
  assert.equal(buildAsset(fc, [], assets[0], { label: "x" }), null);
  const wh = d.assets.find((a) => a.type === "water_heater"), n = buildAsset(wh, wh.rows, null, { label: "验房报告", at: { name: "热水器", life: 10, interval: 12 }, propertyId: "p1" });
  assert.deepEqual([n.kind, n.type, n.property_id, n.owner, n.expected_life_years, n.service_interval_months, n.brand, n.manufacture_year], ["equipment", "water_heater", "p1", "self", 10, 12, "Rheem", 2019]);
  assert.equal(n.notes, "验房报告：燃气 40 加仑");
});
test("noteLine：已有备注换行追加，总长不超过 500", () => {
  assert.equal(noteLine({ detail: "a", issue: "b" }, "报告", "旧"), "旧\n报告：a；b");
  assert.equal(noteLine({ issue: "x".repeat(600) }, "报告", null).length, 500);
});
test("itemsToText：用 hasEOL 换行，其余块之间补空格", () => {
  assert.equal(itemsToText([{ str: "Heat/AC", hasEOL: true }, { str: "Leak", hasEOL: false }, { str: "at pipe", hasEOL: true }, { str: "" }]), "Heat/AC\nLeak at pipe");
});

test("quotePage：引用必须是原文（忽略大小写和空白），页码取它前面最近的 [p.N]；编的引用返回 null", () => {
  const text = ["[p.4]", "The roof", "is fine", "[p.5]", "Asphalt   shingles noted.", "[p.6]", "Gas cook top"].join("\n");
  assert.equal(quotePage(text, "asphalt shingles noted"), 5); assert.equal(quotePage(text, "The roof is fine"), 4);
  assert.equal(quotePage(text, "wood siding"), null); assert.equal(quotePage(text, "ab"), null);
});
test("tidyFindings 带 chunk：编的引用整条丢掉，页码由引用位置算出，AI 报的页码不算；[p.N] 标记不会漏进文字", () => {
  const chunk = { from: 4, to: 6, text: ["[p.4]", "Age of Home: 1986", "[p.5]", "Vinyl siding, wood frame construction", "[p.6]", "Asphalt shingles noted [p.6]"].join("\n") };
  const f = tidyFindings({ house: { facts: [{ field: "exterior", id: "vinyl", quote: "Vinyl siding", page: 99 }, { field: "exterior", id: "brick", quote: "Brick back patio" }, { field: "roof", id: "asphalt", quote: "Asphalt shingles noted" }] },
    emergency: { panel: "Basement (200 amp) [p.24]", page: 99 }, equipment: [{ type: "furnace", name: "Furnace", page: 99 }, { type: "ac", name: "AC", page: 5 }] }, ctx, { chunk });
  assert.deepEqual(f.house.exterior, ["vinyl"]); assert.equal(f.house.evidence["exterior:vinyl"].page, 5); assert.equal(f.house.roof, "asphalt"); assert.equal(f.house.evidence["roof:asphalt"].page, 6);
  assert.equal(f.emergency.panel, "Basement (200 amp)"); assert.equal(f.emergency.page, null);
  assert.equal(f.equipment[0].page, null); assert.equal(f.equipment[1].page, 5);
});
test("locDiffers：中英文常见位置词算同一处；真不一样才提示", () => {
  assert.equal(locDiffers("Kitchen", "厨房"), false); assert.equal(locDiffers("Basement", "地下室"), false); assert.equal(locDiffers("Exterior grounds", "院子 · 外墙面"), false);
  assert.equal(locDiffers("exterior", "地下室"), true); assert.equal(locDiffers("Basement", "储物/设备间"), true); assert.equal(locDiffers("Garage", null), true); assert.equal(locDiffers(null, "厨房"), false);
});
test("applyToDraft：资料改在草稿上（保留房产名称等原有字段），设备进 pending_assets，同类型同名再导入会替换而不是重复", () => {
  const draft = { prop: { name: "新家" }, address: "x", region: "na", house_type: "sfh", year_built: null, roof: null, features: [], exterior: [], flooring: [], insured: false };
  const d = diffReport(found, { profile: draft, assets: [], fixtures: new Set(), types: ctx.types });
  const plan = { profile: d.profile.filter((r) => r.on), assets: d.assets.map((card) => ({ card, rows: card.rows.filter((r) => r.on) })) };
  const at = (id) => ({ furnace: { name: "暖风炉", life: 18, interval: 12 } })[id];
  const out = applyToDraft(draft, plan, { label: "验房报告", typeOf: at });
  assert.equal(draft.roof, "asphalt"); assert.equal(draft.prop.name, "新家"); assert.equal(draft.emergency.gas_main, "左侧外墙");
  assert.equal(out.added, draft.pending_assets.length); assert.ok(out.added >= 3);
  const fu = draft.pending_assets.find((a) => a.type === "furnace");
  assert.deepEqual([fu.kind, fu.brand, fu.manufacture_year, fu.owner, fu.expected_life_years, fu.property_id], ["equipment", "Comfort Maker", 2019, "self", 18, null]);
  applyToDraft(draft, plan, { label: "验房报告", typeOf: at });   // 再导入一次
  assert.equal(draft.pending_assets.filter((a) => a.type === "furnace").length, 1);
});
