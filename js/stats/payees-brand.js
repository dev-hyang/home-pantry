/* 花费 → 收款方：同一家店的不同写法合成一行显示（规则在 core/store-brand.js，和储藏概览「商店洞察」同一份）。
 * 只合并对得上「常去的商店」或内置品牌的（COSTCO WHSE … + WWW COSTCO COM + Costco → Costco；Costco Gas、Amazon Prime 各自一行）；
 * 数据库里的原名不改：合成的一行 key = "g:…"，keysOf(key) 给回原来的几个收款方，查看明细、走势、改名 / 合并都按这几个算。
 * 展开一行时列出原来的写法，标出门店 / 网购。 */
import { state } from "../core/state.js";
import { channelSums, groupByBrand as group } from "../core/store-brand.js";
import { esc, money } from "../core/util.js";
import { t } from "../core/i18n.js";

const MEMBERS = new Map();
/** 一行的原收款方 key（合成的一行给回几个，普通的一行给回自己） */
export const keysOf = (k) => MEMBERS.get(k)?.map((m) => m.key) || [k];
/** list = storeAgg 的结果（已带 name / last）；返回合并后的列表（未排序），记下每个合成行的原写法 */
export function groupByBrand(list) {
  const out = group(list, state.shops || []);
  for (const g of out) if (g.members) MEMBERS.set(g.key, g.members);
  return out;
}
/** 名字下面一小行：两种渠道都有写「门店 $x · 网购 $y」，否则写「n 种写法」 */
export function groupSub(x) {
  if (!x.members) return "";
  const c = channelSums(x.members);
  const txt = c.store && c.online ? t("门店 {a} · 网购 {b}", { a: money(c.store), b: money(c.online) }) : t("{n} 种写法", { n: x.members.length });
  return `<small class="payee-sub">${esc(txt)}</small>`;
}
/** 展开一行时：原来的几种写法，各自金额、门店 / 网购 */
export function membersHtml(key) {
  const ms = MEMBERS.get(key); if (!ms) return "";
  const li = (m) => `<li><span class="grow">${esc(m.name)} <span class="ui-badge" data-size="sm" data-soft data-tone="${m.channel === "online" ? "accent" : "ok"}">${esc(t(m.channel === "online" ? "网购" : "门店"))}</span></span><small class="muted">${esc(t("{n} 笔", { n: m.count }))}</small><b>${esc(money(m.total))}</b></li>`;
  return `<div class="pd-members"><b>${esc(t("合并了这几种写法"))}</b><ul>${ms.map(li).join("")}</ul></div>`;
}
