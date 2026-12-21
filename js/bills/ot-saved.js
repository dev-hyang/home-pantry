/* 账单概览 · 「省下的钱」：一次性账单的调整记录（保险后来付了 / 医院核销·减免 / 谈价折扣 / 经济援助）全家合计。
 * 计算在 ot-adjust-lib.js 的 savedSummary；只在有过调整时出现。调整不算花费，这里只是让大家看到打电话、申请减免省下了多少。 */
import { state } from "../core/state.js";
import { esc, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { ADJ_KINDS, savedSummary } from "./ot-adjust-lib.js";

export function savedSection() {
  const cur = Units.region.currency, year = +todayISO().slice(0, 4), s = savedSummary(state.medEnriched, year, cur);
  if (!s.all.n) return "";
  const mny = (v) => Units.money(v, cur), max = Math.max(...s.year.byKind.map((x) => x.amount), 1);
  const kpi = (label, v, n) => `<div class="kpi"><span>${esc(label)}</span><b>${mny(v)}</b><small>${esc(t("{n} 张账单", { n }))}</small></div>`;
  const rows = s.year.byKind.map((x) => { const K = ADJ_KINDS[x.kind];
    return `<li class="ot-saved-row"><span>${K.icon} ${esc(t(K.name))}</span><span class="ba-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.round((x.amount / max) * 100))}%"></i></span><b>${mny(x.amount)}</b></li>`; }).join("");
  const other = s.other ? `<p class="muted ot-saved-note">${esc(t("另有 {n} 张非 {c} 账单未计入", { n: s.other, c: cur }))}</p>` : "";
  return `<section class="section"><div class="section-head"><h2>${t("省下的钱")}</h2><p>${esc(t("一次性账单的减免、保险后来付的、谈下来的折扣；不算花费"))}</p></div>
    <div class="kpis ot-saved-kpis">${kpi(t("{y} 年省了", { y: year }), s.year.total, s.year.n)}${kpi(t("累计省了"), s.all.total, s.all.n)}</div>
    ${rows ? `<div class="panel"><ul class="ot-saved-list">${rows}</ul>${other}</div>` : other ? `<div class="panel">${other}</div>` : ""}</section>`;
}
