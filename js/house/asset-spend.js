/* 设备页「关联花费」（只读汇总，不复制数据、不改花费表）：把和这台设备有关的几类花费合在一起看——
 *   · 原物品：家居耐用品升级成设备时留下的物品（items.upgraded_to_asset_id），它名下的购买记录（买这台设备本身的那笔）；
 *   · 耗材：库存里「关联设备」（items.asset_ids）含这台设备的耗材，例如机器人的滤网，它们的购买记录；
 *   · 保养：这台设备保养记录里填了费用的那几笔（maintenance_logs.purchase_id）。
 * 共用耗材（同一个耗材关联了几台设备）在每台设备下都显示，合计里会注明。数据按需读（cached），读完发 spend-data-loaded 重画。 */
import { Store } from "../core/store.js";
import { cached } from "../core/spend-data.js";
import { esc, fmtDate } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { state } from "../core/state.js";
import { spendSummary } from "../pantry/item-spend-lib.js";

const ROWS = cached((aid, items, pids) => Store.assetSpendRows(items, pids), { max: 8, fallback: [] });
const cash = (v, cur) => (cur ? Units.money(v, cur) : Units.money(v));

/** 这台设备关联的物品：{ source: 原物品, supplies: 耗材 }（都是 state.items 里的） */
export function assetItems(a) {
  const items = state.items || [];
  return { source: items.filter((i) => i.upgraded_to_asset_id === a.id), supplies: items.filter((i) => Array.isArray(i.asset_ids) && i.asset_ids.includes(a.id) && i.upgraded_to_asset_id !== a.id) };
}
const logPids = (a) => (a.logs || []).map((l) => l.purchase_id).filter(Boolean);

function rowHtml(p, tag) {
  const neg = Number(p.amount) < 0;
  return `<li class="isp-row${neg ? " is-refund" : ""}"><span class="isp-when">${esc(fmtDate(p.purchased_at))}</span>
    <span class="isp-what"><a class="isp-link" href="${esc(`${href("bills", "spend")}?form=${encodeURIComponent(p.id)}`)}">${esc(p.name || p.store || t("没记商店"))}</a>${p.store && p.name ? `<small class="muted"> · ${esc(p.store)}</small>` : ""} <span class="ui-badge b-none">${esc(tag)}</span></span>
    <span class="isp-amt num"><b>${p.amount == null ? "—" : esc(cash(Number(p.amount), p.currency))}</b></span></li>`;
}
export function assetSpendPanel(a) {
  const { source, supplies } = assetItems(a), pids = logPids(a), ids = [...source, ...supplies].map((i) => i.id);
  const rows = ROWS.get(`${a.id}|${ids.join(",")}|${pids.join(",")}`, a.id, ids, pids), err = ROWS.err(`${a.id}|${ids.join(",")}|${pids.join(",")}`);
  const srcIds = new Set(source.map((i) => i.id)), supById = new Map(supplies.map((i) => [i.id, i])), maint = new Set(pids);
  const tagOf = (p) => (maint.has(p.id) ? t("保养") : srcIds.has(p.item_id) ? t("原物品 · 购买") : supById.has(p.item_id) ? `${t("耗材")} · ${supById.get(p.item_id).name}${supById.get(p.item_id).asset_ids.length > 1 ? ` (${t("共用")})` : ""}` : t("其他"));
  let body;
  if (!ids.length && !pids.length) body = `<p class="muted prof-empty">${t("还没有关联的花费：保养记录填了费用、库存里的耗材关联到这台设备，或由家居耐用品升级而来，都会汇总到这里。")}</p>`;
  else if (rows == null) body = `<p class="muted prof-empty" role="status">${t("读取中…")}</p>`;
  else if (err) body = `<p class="muted prof-empty">${t("读取失败，稍后再试")}</p>`;
  else if (!rows.length) body = `<p class="muted prof-empty">${t("还没有花费记录")}</p>`;
  else {
    const sum = spendSummary(rows), shared = supplies.some((i) => i.asset_ids.length > 1) && rows.some((p) => supById.get(p.item_id)?.asset_ids.length > 1);
    body = `<p class="isp-sum"><b>${sum.map((s) => esc(cash(s.sum, s.currency))).join(" · ")}</b> <span class="muted">${t("共 {n} 笔", { n: rows.length })}${shared ? ` · ${t("含共用耗材，别的设备下也会显示")}` : ""}</span></p>
      <ul class="isp-list">${rows.map((p) => rowHtml(p, tagOf(p))).join("")}</ul>`;
  }
  return `<section class="panel prof-card item-spend" aria-labelledby="as-h"><header class="prof-head"><span class="mi" aria-hidden="true">💳</span><div class="prof-t"><h3 id="as-h">${t("关联花费")}</h3>
    <small class="muted">${t("购买、保养和耗材的花费汇总（只读，不改花费记录）")}</small></div></header>${body}</section>`;
}
