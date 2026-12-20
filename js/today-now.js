/* 今日页 · 此刻相关：0–3 张小卡，只在有内容时出现，用固定规则判断（不调用 AI，不花额度）。
 *   🏷️ 购物车里有特价的（常去的商店、有效期内，和购物车同一套对法 dealsFor）→ 购物车
 *   🍳 快过期的食材，今晚可以先吃（core/restock-need.js 的临期口径）→ 今天吃什么
 *   📅 这个月还没做的季节任务（提醒总线的 season 来源；房屋提醒空闲后才读到）→ 房屋首页「各房产要处理的事」
 * 特价在 loadShops 读完后才有（app/data.js 读完会重画今日页）。 */
import { state } from "./core/state.js";
import { href } from "./core/router.js";
import { esc } from "./core/util.js";
import { t } from "./core/i18n.js";
import { expiringItems } from "./core/restock-need.js";
import { bestDealFor } from "./shops/deals-logic.js";

const names = (list, n = 2) => list.slice(0, n).join("、") + (list.length > n ? t("等") : "");
const row = ({ k, href: h, icon, title, sub }) => `<li><a class="tnow-row" href="${esc(h)}" data-now="${k}"><span class="tnow-ico" aria-hidden="true">${icon}</span>
    <span class="grow"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="ui-chev" aria-hidden="true">›</span></a></li>`;

function dealsNow() {
  const hits = state.shopping.filter((s) => s.status === "todo").map((s) => ({ s, d: bestDealFor(s) })).filter((x) => x.d);
  if (!hits.length) return "";
  const first = hits[0], price = first.d.deal.price != null ? ` ${Units.money(first.d.deal.price)}` : "";
  return row({ k: "deals", href: href("shopping"), icon: "🏷️", title: t("购物车里 {n} 样有特价", { n: hits.length }),
    sub: `${first.s.name} · ${first.d.shop?.name || ""}${price}${hits.length > 1 ? ` · ${t("还有 {n} 样", { n: hits.length - 1 })}` : ""}` });
}
function eatNow() {
  const exp = expiringItems(); if (!exp.length) return "";
  const x = exp[0], when = x.exp === "expired" ? t("已过期") : x.expDays === 0 ? t("今天到期") : t("{d} 天后到期", { d: x.expDays });
  return row({ k: "eat", href: `${href("pantry", "meals")}?ai=`, icon: "🍳", title: t("今晚先吃快过期的"), sub: `${names(exp.map((e) => e.name))} · ${x.name} ${when}` });
}
function seasonNow(all) {
  const list = all.filter((x) => x.source === "season"); if (!list.length) return "";
  return row({ k: "season", href: `${href("house")}?todo=season`, icon: "📅", title: t("这个月的季节任务还有 {n} 件", { n: list.length }), sub: names(list.map((x) => x.title)) });
}
/** all = 今日页已经取好的提醒（today-cards.js 的 todayAlerts） */
export function nowCard(all) {
  const rows = [dealsNow(), eatNow(), state.houseEnabled ? seasonNow(all) : ""].filter(Boolean);
  if (!rows.length) return "";
  return `<section class="tcard tnow" aria-labelledby="tc-now"><div class="tcard-head"><span class="tcard-ico" aria-hidden="true">✨</span><h3 id="tc-now"><span class="tcard-t">${t("此刻相关")}</span></h3></div>
    <ul class="tnow-list">${rows.join("")}</ul></section>`;
}
