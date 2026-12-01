/* 一期还款关联的是哪笔花费：读出名称 / 商家 / 日期 / 金额，给列表、详情页和关联表单显示。
 * 花费一笔一笔读（purchaseById 有缓存，最多 40 笔）；逐期列表只预读前 20 期，别的期读不到就只写「已关联花费」。 */
import { fetchPurchase, localDay, purchaseById } from "../core/spend-data.js";
import { fmtDate } from "../core/util.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { mny } from "./debt-common.js";

/** 这一期的缴费记在哪笔花费上（花费 id）；没有返回 null */
export const linkedId = (r) => state.billPayments.find((p) => p.id === r.id)?.purchase_id || null;
/** 预读这些期关联的花费（读失败的跳过） */
export const preloadLinked = (rows, max = 20) => Promise.all(rows.slice(0, max).map((r) => (linkedId(r) ? fetchPurchase(linkedId(r)).catch(() => null) : null)));
/** 关联的花费说明：{ id, date, name, store, amount, line }；还没读到时只有 id，line = 「已关联花费」 */
export function linkedInfo(r, currency) {
  const id = linkedId(r); if (!id) return null;
  const p = purchaseById(id);
  if (!p) return { id, line: t("已关联花费") };
  const date = fmtDate(localDay(new Date(p.purchased_at))), what = [p.name, p.store && p.store !== p.name ? p.store : ""].filter(Boolean).join(" · ");
  return { id, date, name: p.name || "", store: p.store || "", amount: p.amount, line: t("已关联花费 · {d} · {w}", { d: date, w: what || "—" }), label: `${date} · ${what || "—"} · ${mny(p.amount, p.currency || currency)}` };
}
