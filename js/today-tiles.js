/* 今日页 · 家里状况：一排小格子（手机 2 × 2，宽屏右栏 2 × 2），每格一个数 + 一句话，整格点进对应页面。
 *   储藏（缺货 · 少货 · 临期，和储藏概览「全部库存」卡同一个口径）、购物车、钱 · 本月（只给有财务权限的人）、待缴账单（下一笔）。
 * 金额带 data-money：遮挡模式下模糊（js/core/privacy.js）。没有财务权限的家人：账单格子不显示金额。 */
import { state } from "./core/state.js";
import { href } from "./core/router.js";
import { esc, fmtShort, money, num } from "./core/util.js";
import { t } from "./core/i18n.js";
import { countByStatus, expiringItems, restockNeed } from "./core/restock-need.js";
import { financeOk } from "./core/finance-access.js";
import { homeMoney } from "./core/home-money.js";
import { aiIcon, aiQuota, aiReady } from "./core/ai.js";
import { UNPAID30_HREF, unpaid30 } from "./today-cards.js";

const mask = (html) => `<span data-money>${html}</span>`;
/** 一格：图标 + 名称，大字，下面一行小字；tone = hot（要紧）/ calm（没事） */
const tile = ({ k, href: h, icon, name, big, sub = "", tone = "" }) => `<a class="ttile ${tone ? `is-${tone}` : ""}" href="${esc(h)}" data-tile="${k}">
    <span class="ttile-k"><span aria-hidden="true">${icon}</span> ${esc(name)}</span><b class="ttile-v">${big}</b>${sub ? `<small class="ttile-s">${sub}</small>` : ""}</a>`;

function pantryTile() {
  const { out, low } = countByStatus(restockNeed().all), exp = expiringItems().length, any = (state.enriched || []).length;
  const parts = [out && t("缺货 {n}", { n: out }), low && t("少货 {n}", { n: low }), exp && t("临期 {n}", { n: exp })].filter(Boolean);
  return tile({ k: "pantry", href: href("pantry", "overview"), icon: "🗄️", name: t("储藏"), tone: out ? "hot" : parts.length ? "" : "calm",
    big: esc(parts.length ? parts[0] : any ? t("都够用") : t("还没记东西")), sub: esc(parts.slice(1).join(" · ")) });
}
function cartTile() {
  const open = state.shopping.filter((s) => s.status === "todo").length, claimed = state.shopping.filter((s) => s.status === "claimed").length;
  return tile({ k: "cart", href: href("shopping"), icon: "🛒", name: t("购物车"), tone: open + claimed ? "" : "calm",
    big: esc(open + claimed ? t("{n} 项", { n: open + claimed }) : t("空的")), sub: esc(claimed ? t("{n} 项家人正在买", { n: claimed }) : open ? t("待买") : "") });
}
/** 钱 · 本月：本月到今天的日常消费，和上月同一段日子（1 号到上月的今天）比，多 / 少几 %（花得多是红 ▲） */
function moneyTile(rerender) {
  const M = homeMoney(rerender), cur = M ? num(M.living.at(-1)) : null, prev = M?.livingPrevToDate != null ? num(M.livingPrevToDate) : null;
  const pct = M && prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;
  const tip = prev != null ? ` title="${esc(t("上月同期（1–{d} 日）{m}", { d: new Date().getDate(), m: money(prev) }))}"` : "";
  const trend = pct ? `<span class="${pct > 0 ? "down" : "up"}"${tip}><span aria-hidden="true">${pct > 0 ? "▲" : "▼"}</span> ${esc(pct > 0 ? t("比上月同期多 {p}%", { p: pct }) : t("比上月同期少 {p}%", { p: -pct }))}</span>` : esc(pct === 0 ? t("和上月同期差不多") : t("本月日常消费"));
  return tile({ k: "money", href: `${href("bills", "income")}?tab=overview&range=m`, icon: "💰", name: t("钱 · 本月"),
    big: M ? mask(esc(money(cur))) : `<span class="muted" aria-label="${esc(t("加载中…"))}">…</span>`, sub: M ? trend : "" });
}
/** 待缴账单：笔数；下一笔是哪个、哪天（有财务权限才带金额） */
function billTile() {
  const b = unpaid30(), fin = financeOk(), nx = b.next;
  const sub = nx ? `${esc(nx.status === "overdue" ? t("最早逾期") : t("下一笔"))} ${esc(nx.name || "")} · ${esc(fmtShort(`${nx.dueOn}T12:00:00`))}${fin && nx.balance ? ` · ${mask(esc(money(nx.balance)))}` : ""}` : "";
  return tile({ k: "bills", href: UNPAID30_HREF(), icon: "🧾", name: t("待缴账单"), tone: b.overdue ? "hot" : b.n ? "" : "calm",
    big: esc(b.n ? (b.overdue ? t("{n} 笔，{m} 笔逾期", { n: b.n, m: b.overdue }) : t("{n} 笔", { n: b.n })) : t("都缴了")), sub });
}
export function statusTiles(rerender) {
  const tiles = [pantryTile(), cartTile(), financeOk() && state.billsEnabled ? moneyTile(rerender) : "", state.billsEnabled ? billTile() : ""].filter(Boolean);
  return `<section class="tcard tstate" aria-labelledby="tc-state"><div class="tcard-head"><span class="tcard-ico" aria-hidden="true">🏡</span><h3 id="tc-state"><span class="tcard-t">${t("家里状况")}</span></h3></div>
    <div class="ttiles">${tiles.join("")}</div></section>`;
}
/** 问咩咩：一行，像输入框，点进咩咩页 */
export function askBar() {
  const sub = aiReady() ? (aiQuota().ok ? t("问咩咩：保养、账单、收纳、今天吃什么…") : t("免费额度用完了，先用复制提示词")) : t("问咩咩：家里任何事");
  return `<a class="task-bar" href="${href("ai")}"><span class="task-ico">${aiIcon(20)}</span><span class="grow">${esc(sub)}</span><span class="ui-chev" aria-hidden="true">›</span></a>`;
}
