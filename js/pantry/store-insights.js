/* 储藏概览 · 商店洞察：本月 / 本季 / 今年（默认今年，记在内存里），计算在 store-insights-lib.js。
 *   三张卡：最常去（几趟，有财务权限再加平均每趟）、花费最多的店（只给有财务权限的人）、最便宜的店（「哪家便宜」里赢得最多的那家）；
 *   下面：各店排行（有财务权限按花费，没有按趟数）、哪家便宜、涨价提醒（近一年，用购买排行同一份 365 天的数据）。
 * 只算储藏相关的购买（和购买排行同一个规则：对得上库存物品，或分类是库存里用到的），房款、水电这类不算。
 * 店名先对「常去的商店」（去掉标点后，记录里的店名以商店名开头，例如 COSTCO WHSE MELROSE → Costco），再并同一段记录里开头相同的（AMAZON MKTPL → Amazon）；转账给人的不算。
 * 数据：这段时间的购买记录读一次（10 分钟内不重读；花费有变动时标过期），读完发 spend-data-loaded，当前页面重画。 */
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { esc, money } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { financeOk } from "../core/finance-access.js";
import { findItem } from "../core/item-match.js";
import { buysFor } from "./buys-load.js";
import { cheaperAt, cheapestCount, periodStart, storeKey, storeRanks } from "./store-insights-lib.js";

export const STORE_PERIODS = [["month", "本月"], ["quarter", "本季"], ["year", "今年"]];
const period = () => (STORE_PERIODS.some(([k]) => k === state.storePeriod) ? state.storePeriod : "year");
const FRESH = 10 * 60e3, C = new Map();
window.addEventListener("spend-rows-changed", () => { for (const e of C.values()) e.stale = true; });

function dataFor(p) {
  const key = `${Store.mode}|${Store.hid || ""}|${p}`; let e = C.get(key);
  if (!e) C.set(key, e = { rows: null });
  if (!e.busy && (!e.at || e.stale || Date.now() - e.at > FRESH)) {
    e.busy = true;
    const to = new Date(Date.now() + 864e5).toISOString(), from = new Date(`${periodStart(p)}T00:00:00`).toISOString();
    Store.listPurchasesRange(from, to).then((rows) => { e.rows = rows || []; }).catch((err) => { console.warn("[stores]", err?.message); e.rows ||= []; })
      .finally(() => { e.at = Date.now(); e.stale = false; e.busy = false; window.dispatchEvent(new Event("spend-data-loaded")); });
  }
  return e.rows;
}
/** 不是商店的不算：转账给人（Zelle、Venmo、PayPal、Cash App）、取现、支票、转账、存款 */
const TRANSFER = /^(zelle|venmo|paypal|cashapp|squarecash|withdrawal|atm|check|cheque|transfer|deposit|onlinetransfer)/;
/** 店名合并：先对常去的商店；再看同一段记录里有没有更短的店名是它的开头（AMAZON MKTPL → Amazon），有就并过去 */
function canonFor(rows) {
  const shops = (state.shops || []).map((s) => ({ s, k: storeKey(s.name) })).filter((x) => x.k.length >= 3).sort((a, b) => b.k.length - a.k.length);
  const raw = new Map(); for (const r of rows) { const k = storeKey(r.store); if (k && !raw.has(k)) raw.set(k, String(r.store).trim()); }
  const keys = [...raw.keys()].sort((a, b) => a.length - b.length);
  return (v) => {
    const k = storeKey(v); if (!k || TRANSFER.test(k)) return { key: "", name: "" };
    const shop = shops.find((x) => k.startsWith(x.k)); if (shop) return { key: `shop:${shop.s.id}`, name: shop.s.name };
    const base = keys.find((x) => x.length >= 4 && x !== k && k.startsWith(x)) || k;
    return { key: base, name: base === k ? String(v).trim() : raw.get(base) };
  };
}
function pantryRows(rows) {
  const ids = new Set(state.items.map((i) => i.id)), cats = new Set(state.items.map((i) => i.category));
  return rows.filter((r) => (r.item_id && ids.has(r.item_id)) || cats.has(r.category) || findItem(r.name));
}
const resolve = (r) => { const it = (r.item_id && state.items.find((i) => i.id === r.item_id)) || findItem(r.name); return it ? { key: it.id, name: it.name } : { key: `n:${String(r.name).toLowerCase().replace(/\s+/g, "")}`, name: r.name }; };

function card(url, icon, big, name, sub) {
  return `<a class="ov-card" href="${esc(url)}"><span class="ov-top"><span class="ov-ico" aria-hidden="true">${icon}</span><span class="ov-total"><b>${esc(big)}</b></span></span>
    <span class="ov-name">${esc(name)}</span><span class="ov-tags"><small class="muted">${esc(sub)}</small></span></a>`;
}
function cards(ranks, cheap, fin, label) {
  const top = ranks[0], rich = fin ? [...ranks].sort((a, b) => b.spend - a.spend)[0] : null;
  const wins = cheapestCount(cheap), winKey = Object.keys(wins).sort((a, b) => wins[b] - wins[a])[0], win = ranks.find((s) => s.key === winKey) || cheap.find((x) => x.best.key === winKey)?.best;
  return [card(href("shops", "list"), "🏪", t("{n} 趟", { n: top.trips }), t("最常去：{s}", { s: top.name }), fin && top.trips ? `${label} · ${t("平均每趟 {m}", { m: money(top.spend / top.trips) })}` : label),
    rich ? card(href("bills", "spend"), "💸", money(rich.spend), t("花费最多：{s}", { s: rich.name }), `${label} · ${t("{n} 趟", { n: rich.trips })}`) : "",
    win ? card(href("shops", "list"), "🏷️", t("{n} 样", { n: wins[winKey] }), t("最便宜最多：{s}", { s: win.name }), t("同样东西在几家买过，这家单价最低")) : ""].join("");
}
const priceTxt = (p, unit) => `${money(p)}${unit ? `/${unit}` : ""}`;
function lists(ranks, cheap, fin) {
  // 百分比是占这段时间储藏相关购买的多少（所有店，不只前 8 家）
  const total = fin ? ranks.reduce((a, s) => a + Math.max(0, s.spend), 0) : ranks.reduce((a, s) => a + s.trips, 0);
  const bars = window.Charts ? window.Charts.hbars({ title: t("各店排行"), total, fmt: fin ? (v) => money(v) : (v) => t("{n} 趟", { n: v }),
    items: (fin ? [...ranks].sort((a, b) => b.spend - a.spend) : ranks).slice(0, 8).map((s) => ({ name: fin ? `${s.name} · ${t("{n} 趟", { n: s.trips })}` : s.name, value: fin ? Math.max(0, s.spend) : s.trips, color: "var(--pine)" })) }) : "";
  const cheapRows = cheap.slice(0, 5).map((x) => `<li><div class="grow"><span class="name">${esc(x.name)}</span><small>${esc(`${x.best.name} ${priceTxt(x.best.price, x.unit)} · ${x.next.name} ${priceTxt(x.next.price, x.unit)}`)}</small></div><span class="ui-badge" data-tone="ok" data-size="sm">${esc(t("便宜 {p}%", { p: x.pct }))}</span></li>`).join("");
  const g = buysFor(365).groups, rises = (g || []).filter((x) => x.n >= 3 && x.change >= 0.15 && x.lastUnit).sort((a, b) => b.change - a.change).slice(0, 5);
  const riseRows = rises.map((x) => `<li><div class="grow"><span class="name">${esc(x.name)}</span><small>${esc(t("最近 {p}，之前平均 {a}", { p: priceTxt(x.lastUnit, x.unit), a: priceTxt(x.lastUnit / (1 + x.change), x.unit) }))}</small></div><span class="ui-badge" data-tone="danger" data-size="sm">▲ ${Math.round(x.change * 100)}%</span></li>`).join("");
  const panel = (title, sub, body) => `<div class="panel si-panel"><h3>${esc(title)}</h3><p class="muted si-sub">${esc(sub)}</p>${body}</div>`;
  return `<div class="si-grid">${panel(t("各店排行"), fin ? t("按花费，后面是去了几趟") : t("按去了几趟"), bars)}
    ${panel(t("哪家便宜"), t("同样东西、同样单位，在两家以上买过"), cheapRows ? `<ul class="restock-list">${cheapRows}</ul>` : `<p class="muted">${t("还没有在两家都买过的东西")}</p>`)}
    ${panel(t("涨价提醒"), t("近一年买过 3 次以上，最近一次比之前平均贵 15% 以上"), riseRows ? `<ul class="restock-list">${riseRows}</ul>` : `<p class="muted">${g ? t("最近没有明显涨价的") : t("正在读取…")}</p>`)}</div>`;
}
export function storeInsightsSection() {
  const p = period(), rows = dataFor(p), fin = financeOk(), label = t(STORE_PERIODS.find(([k]) => k === p)[1]);
  const seg = `<div class="ui-seg" role="group" aria-label="${esc(t("时间范围"))}">${STORE_PERIODS.map(([k, n]) => `<button type="button" data-action="store-period" data-p="${k}" aria-pressed="${k === p}">${esc(t(n))}</button>`).join("")}</div>`;
  const cur = Units.region.currency, mine = rows ? pantryRows(rows) : null;
  const canon = mine && canonFor(mine), ranks = mine ? storeRanks(mine, { cur, canon }) : [], cheap = mine ? cheaperAt(mine, { cur, canon, resolve }) : [];
  const body = !rows ? `<p class="muted">${t("正在读取…")}</p>` : !ranks.length ? `<div class="panel empty">${t("这段时间还没有记了商店的购买")}</div>`
    : `<div class="ov-grid">${cards(ranks, cheap, fin, label)}</div>${lists(ranks, cheap, fin)}`;
  return `<section class="section" aria-labelledby="h-stores"><div class="section-head"><h2 id="h-stores">${t("商店洞察")}</h2><div class="head-acts">${seg}</div></div>${body}</section>`;
}
