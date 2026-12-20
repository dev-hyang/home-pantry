/* 今日页的各块（2026-12-19 重排，不再轮播，一屏看完）：
 *   一句话总结（问候下面）→ 快捷操作一排 → 待办（左栏）‖ 家里状况小格子 + 问咩咩一行（右栏）
 * 数字口径：要补货 / 临期见 core/restock-need.js；待缴账单 = 未来 30 天没缴清的（含逾期、一次性），和「全部账单」对得上；
 * 本月日常消费来自 core/home-money.js（只读最近 2 个月的聚合）。没有财务权限的家人看不到金额（账单格子只显示笔数和日期）。 */
import { state } from "./core/state.js";
import { href } from "./core/router.js";
import { esc, todayISO } from "./core/util.js";
import { joinList, t } from "./core/i18n.js";
import { countByStatus, expiringItems, restockNeed } from "./core/restock-need.js";
import { billInstances, rangeBounds, summarize } from "./bills/instances.js";
import { allBillsHref } from "./bills/all-href.js";

/* ── 待缴账单：未来 30 天范围内没缴清的账单期（含逾期、含一次性） ── */
export const UNPAID30_HREF = () => allBillsHref({ range: "30d", status: "unpaid" });
const DONE = ["paid", "skipped", "written_off"];
export function unpaid30() {
  const today = todayISO(), { from, to } = rangeBounds("30d", today), cur = Units.region.currency;
  const { rows } = billInstances({ recurring: state.billsEnriched, onetime: state.medEnriched }, { from, to, today });
  const open = rows.filter((r) => !DONE.includes(r.status) && !r.escrow);
  const S = summarize(open, { cur, today }), next = open.filter((r) => r.dueOn).sort((a, b) => a.dueOn.localeCompare(b.dueOn))[0] || null;
  return { n: S.remaining.n, amount: S.remaining.amount, next, overdue: open.filter((r) => r.status === "overdue").length };
}

/** 一张卡：标题行（可点进页面）+ 内容 */
export const card = ({ k, icon, title, count = "", headHref = "", headExtra = "", cls = "", body = "" }) => {
  const inner = `<span class="tcard-ico" aria-hidden="true">${icon}</span><h3 id="tc-${k}"><span class="tcard-t">${title}</span>${count}</h3>`;
  const head = headHref ? `<div class="tcard-head"><a class="tcard-hlink" href="${esc(headHref)}">${inner}<span class="ui-chev" aria-hidden="true">›</span></a>${headExtra}</div>` : `<div class="tcard-head">${inner}${headExtra}</div>`;
  return `<section class="tcard ${cls}" aria-labelledby="tc-${k}">${head}${body}</section>`;
};

/** 「缺货 2 · 快用完 3」 */
const needText = (list) => { const { out, low } = countByStatus(list); return [out && t("缺货 {n}", { n: out }), low && t("快用完 {n}", { n: low })].filter(Boolean).join(" · "); };
const cartOf = () => ({ open: state.shopping.filter((s) => s.status === "todo"), claimed: state.shopping.filter((s) => s.status === "claimed") });

/** 待办的几行：购物车、要补货（不含已在购物车的）、临期食材、待缴账单。数字和点进去的清单一样 */
export function todoRows() {
  const { open, claimed } = cartOf(), need = restockNeed().todo, exp = expiringItems(), rows = [];
  if (open.length + claimed.length) rows.push({ k: "cart", icon: "🛒", name: t("购物车"), href: href("shopping"), n: open.length + claimed.length,
    first: open.length ? (claimed.length ? t("{n} 项待买，{m} 项家人正在买", { n: open.length, m: claimed.length }) : t("{n} 项待买", { n: open.length })) : t("{who} 正在买", { who: joinList([...new Set(claimed.map((c) => c.claimed_by_name || t("家人")))]) }) });
  if (need.length) rows.push({ k: "restock", icon: "🥫", name: t("要补货"), href: `${href("pantry", "overview")}?at=restock`, n: need.length, first: needText(need) });
  if (exp.length) rows.push({ k: "exp", icon: "🍳", name: t("临期食材"), href: `${href("pantry", "overview")}?at=exp`, n: exp.length, first: exp.slice(0, 2).map((x) => x.name).join("、") + (exp.length > 2 ? t("等") : "") });
  if (state.billsEnabled) { const b = unpaid30(); if (b.n) rows.push({ k: "bills", icon: "🧾", name: t("待缴账单（含逾期）"), href: UNPAID30_HREF(), n: b.n, first: t("{n} 笔账单", { n: b.n }) }); }
  return rows;
}
/** 问候下面的一句话：今天几件事（不算购物车）、购物车几项；都没有就说一声 */
export function summaryLine(rows = todoRows()) {
  const n = rows.filter((r) => r.k !== "cart").reduce((s, r) => s + r.n, 0), cart = rows.find((r) => r.k === "cart")?.n || 0;
  const parts = [n && t("今天 {n} 件要处理", { n }), cart && t("购物车 {n} 项", { n: cart })].filter(Boolean);
  return parts.length ? `<p class="today-sum">${esc(parts.join(" · "))}</p>` : `<p class="today-sum is-calm">✓ ${t("今天没有要处理的事")}</p>`;
}
export function todoCard(rows = todoRows()) {
  const n = rows.reduce((sum, r) => sum + r.n, 0);
  const badge = n ? `<span class="tbadge" aria-label="${esc(t("{n} 件可以留意", { n }))}">${n > 99 ? "99+" : n}</span>` : "";
  const foot = `<p class="tcard-foot"><span></span><a class="tcard-more" href="${href("alerts")}">${t("全部待办和提醒")} ›</a></p>`;
  if (!rows.length) return card({ k: "todo", icon: "🗂️", title: t("待办"), headHref: href("alerts"),
    body: `<div class="tcard-ok"><span class="tok-ico" aria-hidden="true">✓</span><div><b>${t("各处都没有待办")}</b><small>${t("购物车、储藏和账单都没有要处理的。")}</small></div></div>${foot}` });
  const list = rows.map((r) => `<li><a href="${esc(r.href)}"><span class="tr-ico" aria-hidden="true">${r.icon}</span><span class="grow"><span class="tr-k1">${esc(r.name)}</span><small class="tr-sub">${esc(r.first || "")}</small></span><span class="ui-badge mcount attn-count">${r.n}</span><span class="ui-chev" aria-hidden="true">›</span></a></li>`).join("");
  return card({ k: "todo", icon: "🗂️", title: t("待办"), count: badge, headHref: href("alerts"), body: `<ul class="tcard-list ttodo-list">${list}</ul>${foot}` });
}
