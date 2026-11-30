/* Closing statement 页的说明：单据类型选择（每个选项下一行小字）和底部「名词解释 / 常见问题」（ALTA 结算单、Closing Disclosure 是什么、怎么分、卖房看哪几项）。
 * 一般性说明，不是法律 / 税务建议；以产权公司、律师给的文件为准。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { closingUi } from "./closing-data.js";
import { FORM_TYPES } from "./closing-lib.js";

/** 单据类型：三张单选卡（名称 + 一行小字），再加「这些单据是什么？」入口（点了展开底部的说明并滚过去） */
export function typeField(value) {
  const cards = FORM_TYPES.map(([k, name, desc]) => `<label class="closing-type"><input type="radio" name="form_type" value="${k}" ${k === value ? "checked" : ""}><span>${esc(t(name))}</span><small class="muted">${esc(t(desc))}</small></label>`).join("");
  return `<fieldset class="span-2 closing-types"><legend>${t("单据类型")}</legend>${cards}
    <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-closing-faq>ⓘ ${t("这些单据是什么？怎么分？")}</button></fieldset>`;
}
const QA = [
  ["什么是 ALTA 结算单（ALTA Settlement Statement，也叫 ALTA 结算报表）？", "ALTA 是美国土地产权协会（American Land Title Association），产权行业的协会。它制定的标准结算单格式，被产权 / 托管公司（title / escrow company）在交割时用来列出这笔房产交易里所有的钱：左边卖方、右边买方，每边分「借方 Debit（要付的）」和「贷方 Credit（收到的 / 已经付过的）」，最后算出 Balance Due TO Seller（卖方到手）和 Balance Due FROM Buyer（买方还要付）。没有贷款方的现金交易最常用它；有贷款的交易里，卖方也常拿到 ALTA 结算单。"],
  ["什么是 Closing Disclosure（CD，成交披露表 / 过户披露表）？", "美国消费者金融保护局（CFPB）的 TRID 规则（2015 年起）要求：大多数以房产做抵押的住房按揭贷款，贷款方要在交割前至少 3 个工作日给买方（借款人）一份 5 页的标准表，写明贷款条款、月供、各项费用（分 A–J 段）和需要带到交割的现金（Cash to Close）。卖方的部分在 Seller-Paid 栏和 Summaries of Transactions；卖方可能另拿到一份 Seller's CD 或 ALTA 结算单。反向按揭、HELOC 等不适用，可能还在用旧的 HUD-1。"],
  ["我手上的是哪一种？", "看标题和版面：写着 ALTA Settlement Statement（或只是 Settlement Statement），并排四栏 Seller Debit / Credit、Buyer Debit / Credit，通常是 ALTA；写着 Closing Disclosure、第一页有 Loan Terms 和 Projected Payments、费用分 A–H 段，是 CD；写着 HUD-1 的是旧版。拿不准选「其他」，按卖方那一栏录就行，不影响计算。"],
  ["现金交易或者 condo 是不是就用 ALTA？", "和是不是 condo 无关，关键是有没有贷款方。没有贷款就不受 CD 规则管，产权公司通常用 ALTA 结算单；买方有贷款时（condo 也一样）买方拿 CD，卖方那份也可能还是 ALTA。以产权公司给的为准。"],
  ["卖房时最关心哪几项？", "① Sale Price of Property（合同成交价，最大的一笔贷方）；② 卖方借方里的各项费用：佣金、产权 / 托管费、转让税、地税分摊、还款（payoff）等；③ 卖方到手现金（Balance Due TO Seller / Cash to Seller）。借方 = 卖方要付的，贷方 = 卖方收到的。"],
  ["到手现金（Due to Seller）能当卖出价吗？", "不能。它已经扣掉了还贷、地税分摊和各项费用，那些费用要在税务里单独算，否则会重复扣。税务用的卖出价是合同成交价；到手现金在这里只是用来对账。"],
];
/** 底部折叠的「名词解释 / 常见问题」；展开状态记在 closingUi.open.faq（重画不会收起） */
export function faqPanel() {
  return `<details class="panel closing-faq" data-closing-open="faq" ${closingUi.open.faq ? "open" : ""}><summary><b>❓ ${t("名词解释 / 常见问题")}</b></summary>
    ${QA.map(([q, a]) => `<details class="closing-q"><summary>${esc(t(q))}</summary><p>${esc(t(a))}</p></details>`).join("")}
    <p class="hint">${t("以上是一般性说明，不是法律或税务建议；以产权公司和律师给你的文件为准。")}</p></details>`;
}
