/* 今日页的各块（2026-12-19 重排，不再轮播，一屏看完）：
 *   一句话总结（问候下面）→ 快捷操作一排 → 待办（左栏）‖ 家里状况小格子 + 问咩咩一行（右栏）
 * 待办 = 提醒总线（core/alerts.js）里的具体事，和「全部待办和提醒」同一份、同一个数字；房屋的提醒（季节任务、交易、设备）在页面空闲后再读（today.js）。
 * 数字口径：要补货 / 临期见 core/restock-need.js；待缴账单 = 未来 30 天没缴清的（含逾期、一次性），和「全部账单」对得上；
 * 本月日常消费来自 core/home-money.js（只读最近 2 个月的聚合）。没有财务权限的家人看不到金额（账单格子只显示笔数和日期）。 */
import { state } from "./core/state.js";
import { href } from "./core/router.js";
import { esc, todayISO } from "./core/util.js";
import { t } from "./core/i18n.js";
import { collectAlerts, alertRow, snoozedAlerts } from "./core/alerts.js";
import { myPersonOf } from "./settings/family-lite.js";
import { billInstances, rangeBounds, summarize } from "./bills/instances.js";
import { allBillsHref } from "./bills/all-href.js";

/* ── 待缴账单：未来 30 天范围内没缴清的账单期（含逾期、含一次性） ── */
export const UNPAID30_HREF = () => allBillsHref({ range: "30d", status: "unpaid" });
const DONE = ["paid", "skipped", "written_off", "waived"];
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

/** 今天要做：提醒总线里的全部事（和「全部待办和提醒」同一份，「只看我负责的」同样生效），已按轻重 → 必须 → 到期排好 */
export function todayAlerts() {
  const all = collectAlerts(), me = myPersonOf();
  return state.today?.mine && me ? all.filter((x) => !x.assigned_person_id || x.assigned_person_id === me) : all;
}
/** 首页只列最要紧的几件：每个来源最多 2 件（12 条登录提醒不会把别的挤掉），一共 5 件 */
export function topAlerts(all, max = 5, perSource = 2) {
  const seen = new Map(), out = [];
  for (const x of all) { const n = seen.get(x.source) || 0; if (n >= perSource) continue; seen.set(x.source, n + 1); out.push(x); if (out.length >= max) break; }
  return out;
}
const cartCount = () => state.shopping.filter((s) => s.status === "todo" || s.status === "claimed").length;
/** 问候下面的一句话：今天几件事（= 待办卡的数字 = 全部待办和提醒），购物车几项；都没有就说一声 */
export function summaryLine(all) {
  const n = all.length, cart = cartCount();
  const parts = [n && t("今天 {n} 件要处理", { n }), cart && t("购物车 {n} 项", { n: cart })].filter(Boolean);
  return parts.length ? `<p class="today-sum">${esc(parts.join(" · "))}</p>` : `<p class="today-sum is-calm">✓ ${t("今天没有要处理的事")}</p>`;
}
/** 待办卡：最要紧的几件具体的事，每件带自己的按钮（加入购物车、记核对、做完了…，和注意事项页同一种行）；下面「全部 n 件 ›」 */
export function todoCard(all, { loading = false } = {}) {
  const n = all.length, top = topAlerts(all), hot = all.some((x) => x.severity <= 1);
  const badge = n ? `<span class="tbadge ${hot ? "is-hot" : ""}" aria-label="${esc(t("{n} 件可以留意", { n }))}">${n > 99 ? "99+" : n}</span>` : "";
  const more = n > top.length ? t("全部 {n} 件", { n }) : t("全部待办和提醒");
  const foot = `<p class="tcard-foot"><small class="muted">${loading ? esc(t("正在读房屋的提醒…")) : snoozedAlerts().length ? esc(t("另有 {n} 件已延后", { n: snoozedAlerts().length })) : ""}</small><a class="tcard-more" href="${href("alerts")}">${esc(more)} ›</a></p>`;
  if (!n) return card({ k: "todo", icon: "🗂️", title: t("今天要做"), headHref: href("alerts"),
    body: `<div class="tcard-ok"><span class="tok-ico" aria-hidden="true">✓</span><div><b>${t("都处理完了")}</b><small>${t("账单、储藏、保养和季节任务都不急。")}</small></div></div>${foot}` });
  return card({ k: "todo", icon: "🗂️", title: t("今天要做"), count: badge, headHref: href("alerts"), cls: "ttodo",
    body: `<ul class="restock-list alert-list ttodo-items">${top.map(alertRow).join("")}</ul>${foot}` });
}
