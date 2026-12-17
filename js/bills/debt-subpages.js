/* 贷款详情的目录和次级页面：概览页只放最关键的内容，其余按主题拆成次级页面（?view=pays | terms | amort | calib | extra | link），
 * 概览页里的「目录」一行一个入口。次级页面顶上是返回概览的面包屑。 */
import { breakdownHtml, termsHtml } from "./debt-detail-tables.js";
import { amortHtml } from "./debt-amort.js";
import { calibrateHtml, linkPanel, otherTxnsHtml, recordForm } from "./debt-detail.js";
import { debtBlocks } from "./debt-sections.js";
import { debtHref } from "./debt-logic.js";
import { esc, fmtDate } from "../core/util.js";
import { payTableHtml } from "./debt-pay-rows.js";
import { t } from "../core/i18n.js";
import { ui } from "./debt-common.js";

const resplitHead = (e) => `${e.bill && e.split ? `<div class="dd-resplit dd-resplit-bar"><label class="check-inline"><input type="checkbox" data-debt-overwrite ${ui().overwrite ? "checked" : ""}><span>${t("覆盖手动改过的")}</span></label><button type="button" class="ui-btn" data-size="sm" data-debt="resplit" data-id="${esc(e.id)}">${t("按摊还表重新拆分")}</button></div>` : ""}`;
const SPLIT_HINT = (e) => `<p class="hint">${t("本息只按摊还表算（第 k 期 = 第一期还款日往后 k−1 个月，早几天晚几天交都对到那一期）；Escrow = 实付 − 本息 − 额外本金。本金记成「融资 / 还本」（不算消费），利息{e}算消费。", { e: e.escrow ? t("和 Escrow（房产税、保险）") : "" })}</p>`;
const panel = (html, cls = "") => `<div class="panel${cls ? ` ${cls}` : ""}">${html}</div>`;

/** 次级页面：key → [图标, 标题, 目录里的一句话, 页面内容] */
const VIEWS = {
  pays: ["🧮", "每期还款拆分", (e) => { const n = e.txns.filter((x) => x.bill_payment_id).length; return e.bill ? (n ? t("{n} 笔缴费", { n }) : t("还没有缴费")) : t("没挂账单"); },
    (e) => `${resplitHead(e)}${panel(payTableHtml(e))}${SPLIT_HINT(e)}`],
  terms: ["📋", "条款与下一期构成", (e) => (e.payoff ? t("预计还清 {d}", { d: fmtDate(e.payoff) }) : t("本金 / 利率 / 期限")),
    (e) => `<div class="dd-grid"><div class="panel dd-card"><h3>${t("下一期构成")}</h3>${breakdownHtml(e)}</div><div class="panel dd-card"><h3>${t("贷款条款")}</h3>${termsHtml(e)}</div></div>${debtBlocks(e, ["terms", "pay", "link"])}`],
  amort: ["📈", "摊还表", (e) => (e.split && e.txns.some((x) => x.bill_payment_id) ? t("已还的实际 + 往后按当前余额排") : t("每一期的本金 / 利息 / 余额")), (e) => panel(amortHtml(e))],
  calib: ["✅", "用对账单校准", (e) => (e.statement_check ? t("已校准") : t("核对本金和利息")), (e) => panel(calibrateHtml(e), "dd-formpanel")],
  extra: ["➕", "额外还本金和其他流水", (e) => { const n = e.txns.filter((x) => !x.bill_payment_id).length; return n ? t("{n} 条流水", { n }) : t("不和月供一起付的"); }, (e) => `<div class="dd-split">${panel(recordForm(e), "dd-formpanel")}<div class="dd-split-side">${otherTxnsHtml(e)}</div></div>`],
  link: ["🔗", "关联账单和资产", (e) => (e.bill ? esc(e.bill.name) : t("还没关联账单")), (e) => panel(linkPanel(e), "dd-formpanel")],
};
export const isView = (k) => !!VIEWS[k];
export const viewHref = (id, k) => debtHref(id, `&view=${k}`);

/** 概览页里的目录：一行一个入口（图标、标题、一句话、›） */
export function catalogHtml(e) {
  return `<nav class="dd-catalog" aria-label="${esc(t("更多内容"))}"><ul class="ui-list">${Object.entries(VIEWS).map(([k, [icon, title, sum]]) =>
    `<li><a class="dd-cat-row" href="${esc(viewHref(e.id, k))}"><span class="mi" aria-hidden="true">${icon}</span><span class="dd-cat-t"><b>${esc(t(title))}</b><small>${sum(e)}</small></span><span class="ui-chev" aria-hidden="true">›</span></a></li>`).join("")}</ul></nav>`;
}
/** 次级页面 */
export function subPage(e, k) {
  const [icon, title, , body] = VIEWS[k];
  return `<section class="section debt-detail"><nav class="crumb" aria-label="${esc(t("返回"))}"><a href="${esc(debtHref(e.id))}">← ${esc(e.name)}</a></nav>
    <div class="section-head"><h2><span aria-hidden="true">${icon}</span> ${esc(t(title))}</h2></div>${body(e)}</section>`;
}
