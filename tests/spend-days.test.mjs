// 花费明细的日期筛选：node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import "./_dom-stub.mjs";
import "./_win-stub.mjs";
import { applyTimeChoice, customMonthsToDays, dayLabel, dayMode, dayOptionsExtra, dayWindow, mergeSpan, timeValue } from "../js/stats/spend-days.js";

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
test("近 7 / 30 天放在「上月」后面、自选日期放在「全部历史」后面，当前模式的那项带 selected", () => {
  const x = dayOptionsExtra({ dpre: "30" }).pm;
  assert.match(x, /value="d:7" >/); assert.match(x, /value="d:30" selected>/); assert.match(dayOptionsExtra({ dpre: "30" }).all, /value="d:c" >/);
  assert.ok(!/selected/.test(dayOptionsExtra({ dpre: "all" }).pm));
});
test("旧的按月自定义范围换成自选日期；自选日期排第二", () => {
  const f = customMonthsToDays({ range: "c:2026-02:2026-03", dpre: "all" });
  assert.deepEqual([f.range, f.dpre, f.dfrom, f.dto], ["all", "c", "2026-02-01", "2026-03-31"]);
  assert.equal(customMonthsToDays({ range: "3" }).range, "3");
  const ex = dayOptionsExtra({ dpre: "c" });
  assert.match(ex.all, /d:c/); assert.doesNotMatch(ex.pm, /d:c/);
});
