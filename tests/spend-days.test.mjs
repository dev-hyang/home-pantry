// 花费明细的日期筛选：node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import { applyTimeChoice, listRangeToDays, listWindowISO, yearDays, dayLabel, dayMode, timeOptionsHtml, dayWindow, mergeSpan, timeValue } from "../js/stats/spend-days.js";

const now = new Date(2026, 10, 27, 15, 0);   // 2026-11-27
const iso = (d) => d && `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
test("近 7 天 = 含今天往前 7 天；不含明天", () => {
  const w = dayWindow({ dpre: "7" }, now);
  assert.equal(iso(w.from), "2026-11-21"); assert.equal(iso(w.to), "2026-11-28");
});
test("自选一天：from = 当天 0 点，to = 次日 0 点；起止写反会对调", () => {
  const w = dayWindow({ dpre: "c", dfrom: "2026-11-23", dto: "2026-11-23" }, now);
  assert.equal(iso(w.from), "2026-11-23"); assert.equal(iso(w.to), "2026-11-24");
  assert.equal(iso(dayWindow({ dpre: "c", dfrom: "2026-11-25", dto: "2026-11-20" }, now).from), "2026-11-20");
});
test("没选 / 选了自选但没填 = 没有日期筛选；只填一端就是开区间", () => {
  assert.equal(dayWindow({ dpre: "all" }, now), null); assert.equal(dayWindow({ dpre: "c" }, now), null);
  const w = dayWindow({ dpre: "c", dfrom: "2026-11-20" }, now); assert.equal(w.to, null); assert.equal(iso(w.from), "2026-11-20");
});
test("和月份范围取交集", () => {
  const span = { from: new Date(2026, 10, 1).toISOString(), to: new Date(2026, 11, 1).toISOString() };
  const m = mergeSpan(span, dayWindow({ dpre: "c", dfrom: "2026-11-10", dto: "2026-11-12" }, now));
  assert.equal(m.from, new Date(2026, 10, 10).toISOString()); assert.equal(m.to, new Date(2026, 10, 13).toISOString());
  assert.deepEqual(mergeSpan(span, null), span);
});
test("标签文字", () => {
  assert.equal(dayLabel({ dpre: "c", dfrom: "2026-11-23", dto: "2026-11-23" }, now), "2026-11-23");
  assert.equal(dayLabel({ dpre: "c", dfrom: "2026-11-21", dto: "2026-11-27" }, now), "2026-11-21 → 2026-11-27");
});

// 「时间」下拉：月份范围和按天的几项合成一个，两边互斥
const base = () => ({ range: "all", dpre: "all", dfrom: "", dto: "", months: null, dmax: null, year: "all", mon: "all" });
test("选按天的项：清掉月份范围；选月份项：清掉日期", () => {
  const f = { ...base(), range: "12", months: ["2026-11"], dmax: 5 };
  assert.equal(applyTimeChoice(f, "d:7"), true);
  assert.deepEqual([f.dpre, f.range, f.months, f.dmax], ["7", "all", null, null]); assert.equal(timeValue(f), "d:7"); assert.ok(dayMode(f));
  const g = { ...base(), dpre: "c", dfrom: "2026-11-01", dto: "2026-11-02" };
  assert.equal(applyTimeChoice(g, "pm"), false);
  assert.deepEqual([g.range, g.dpre, g.dfrom, g.dto], ["pm", "all", "", ""]); assert.equal(timeValue(g), "pm"); assert.ok(!dayMode(g));
});
test("自选日期：切到「自选」保留已填的日期；切回「全部历史」全部清空", () => {
  const f = { ...base(), dpre: "c", dfrom: "2026-11-01", dto: "2026-11-02" };
  applyTimeChoice(f, "d:c"); assert.equal(f.dfrom, "2026-11-01");
  applyTimeChoice(f, "all"); assert.deepEqual([f.range, f.dpre, f.dfrom, f.dto], ["all", "all", "", ""]);
});
test("时间下拉：全部历史、自选日期排前，按天的几项在按月的前面，当前模式的那项带 selected", () => {
  const vals = (h) => [...h.matchAll(/value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(vals(timeOptionsHtml({ dpre: "all", range: "all" })).slice(0, 8), ["all", "d:c", "d:t", "d:7", "d:30", "m", "pm", "3"]);
  assert.match(timeOptionsHtml({ dpre: "30" }), /value="d:30" selected>/);
  assert.match(timeOptionsHtml({ dpre: "all", range: "pm" }), /value="pm" selected>/);
  assert.ok(!/selected/.test(timeOptionsHtml({ dpre: "c", dfrom: "" }).replace(/value="d:c" selected/, "")));
});
test("今天：只含今天一天", () => {
  const w = dayWindow({ dpre: "t" }, now);
  assert.equal(dayLabel({ dpre: "t" }, now), "今日"); assert.equal(w.from.getDate(), 27); assert.equal(w.to.getDate(), 28);
});
test("不在下拉里的月份范围换成自选日期；下拉里有的不动；按天模式不动", () => {
  const y = new Date().getFullYear();
  const f = listRangeToDays({ range: "c:2026-02:2026-03", dpre: "all" });
  assert.deepEqual([f.range, f.dpre, f.dfrom, f.dto], ["all", "c", "2026-02-01", "2026-03-31"]);
  const g = listRangeToDays({ range: "y:2024", dpre: "all" });
  assert.deepEqual([g.dfrom, g.dto], ["2024-01-01", "2024-12-31"]);
  assert.equal(listRangeToDays({ range: "12", dpre: "all" }).dpre, "c");
  for (const r of ["all", "m", "pm", "3", `y:${y}`]) assert.equal(listRangeToDays({ range: r, dpre: "all" }).range, r);
  assert.equal(listRangeToDays({ range: "12", dpre: "7" }).range, "12");
  const h = yearDays({}, 2025); assert.deepEqual([h.dpre, h.dfrom, h.dto], ["c", "2025-01-01", "2025-12-31"]);
});

test("列表页的日期段：按天 / 按月 / 不限；对账单补成完整一段", () => {
  assert.deepEqual(listWindowISO({ dpre: "c", dfrom: "2026-01-05", dto: "2026-02-03" }, { now }), { from: "2026-01-05", to: "2026-02-03" });
  assert.deepEqual(listWindowISO({ dpre: "7" }, { now }), { from: "2026-11-21", to: "2026-11-27" });
  assert.deepEqual(listWindowISO({ dpre: "t" }, { now }), { from: "2026-11-27", to: "2026-11-27" });
  assert.deepEqual(listWindowISO({ dpre: "all", range: "all" }, { now }), { from: "", to: "" });
  assert.deepEqual(listWindowISO({ dpre: "all", range: "all" }, { now, all: true, first: 2020 }), { from: "2020-01-01", to: "2026-11-27" });
  assert.deepEqual(listWindowISO({ dpre: "c", dfrom: "2026-03-01", dto: "" }, { now, all: true }), { from: "2026-03-01", to: "2026-11-27" });
  assert.deepEqual(listWindowISO({ dpre: "c", dfrom: "", dto: "" }, { now }), { from: "", to: "" });
});
