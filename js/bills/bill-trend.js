/* 账单详情（枢纽页）· 缴费趋势卡：四个小数字（合计 / 平均 / 最高 / 最近一次比平均）+ 柱状图（虚线 = 平均）。
 * 数据是内存里这条账单近 400 天的缴费（b.pays），月付按月汇总近 12 个月，其他频率按每一笔（见 bill-trend-lib.js）。
 * 少于 2 笔有金额的缴费就不画这张卡。图表用全站同一个 Charts（charts.js），自带数据表给读屏和精确查看。 */
import { esc, fmtShort, todayISO } from "../core/util.js";
import { locale, t } from "../core/i18n.js";
import { payTotal } from "./pay-total.js";
import { trendData } from "./bill-trend-lib.js";

const mny = (v, cur) => Units.money(v, cur || Units.region.currency);
/** 月份标签：「3月」；一月和第一根柱子带上年份，跨年也看得懂 */
function monthLabel(key, i) {
  const d = new Date(`${key}-15T12:00:00`), withYear = i === 0 || key.endsWith("-01");
  return d.toLocaleDateString(locale(), withYear ? { year: "2-digit", month: "short" } : { month: "short" });
}
const pointLabel = (T) => (p, i) => (T.monthly ? monthLabel(p.key, i) : fmtShort(`${p.key}T12:00:00`));

/** 「最近一次比平均高 12%」：应付的账单涨了是坏事（红），应收的反过来 */
function changeTag(T, receivable) {
  if (T.change == null || T.change === 0) return `<small>${t("和平时差不多")}</small>`;
  const up = T.change > 0, bad = receivable ? !up : up;
  const txt = up ? t("比之前平均高 {p}%", { p: T.change }) : t("比之前平均低 {p}%", { p: -T.change });
  return `<small class="bt-chg ${bad ? "is-bad" : "is-good"}"><span aria-hidden="true">${up ? "▲" : "▼"}</span> ${esc(txt)}</small>`;
}

/** 缴费趋势卡；数据不够返回 "" */
export function billTrendCard(b) {
  const T = trendData(b.pays, { monthly: b.frequency === "monthly", today: todayISO(), total: payTotal });
  if (!T || !window.Charts) return "";
  const cur = b.currency, lab = pointLabel(T), labels = T.points.map(lab);
  const maxLab = T.monthly ? monthLabel(T.max.key, 0) : fmtShort(`${T.max.key}T12:00:00`);
  const stat = (k, v, sub = "") => `<div class="bt-stat"><span>${esc(k)}</span><b class="num">${v}</b>${sub}</div>`;
  const stats = [
    stat(T.monthly ? t("近 12 个月合计") : t("这 {n} 笔合计", { n: T.count }), esc(mny(T.sum, cur)), `<small>${esc(T.monthly ? t("{n} 个月有缴费", { n: T.count }) : t("{n} 笔", { n: T.count }))}</small>`),
    stat(T.monthly ? t("平均每月") : t("平均每次"), esc(mny(T.avg, cur))),
    stat(t("最高"), esc(mny(T.max.value, cur)), `<small>${esc(maxLab)}</small>`),
    stat(t("最近一次"), esc(mny(T.last.value, cur)), changeTag(T, b.direction === "receivable")),
  ].join("");
  const chart = window.Charts.bars({ title: t("{name}缴费金额", { name: b.name }), labels, fmt: (v, short) => Units.money(v, cur || Units.region.currency, !!short), stacked: true, showTotals: false,
    series: [{ name: T.monthly ? t("当月账单") : t("每次缴费"), color: "var(--pine)", values: T.points.map((p) => p.value) }],
    lines: [{ name: t("平均"), color: "var(--mustard)", values: T.points.map(() => T.avg) }] });
  return `<section class="panel prof-card bt-card" aria-labelledby="bc-trend">
      <header class="prof-head"><span class="mi" aria-hidden="true">📈</span><div class="prof-t"><h3 id="bc-trend">${t("缴费趋势")}</h3><small>${esc(T.monthly ? t("近 12 个月，按每期账单的到期月") : t("最近 {n} 笔", { n: T.points.length }))}</small></div></header>
      <div class="bt-body"><div class="bt-stats">${stats}</div>${chart}</div></section>`;
}
