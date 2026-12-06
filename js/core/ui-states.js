/* 页面状态的统一写法：加载中 / 空状态。样式在 cards-progress.css（.ui-loading、.ui-spin；.empty 是原有的空状态卡）。
 *  loadingHtml()  —— 转圈 + 文字，role="status"；inline = true 时不带卡片底，用在页面中间的一小块。
 *  emptyHtml()    —— 标准空状态卡：加粗标题 + 一句说明（可选）+ 动作按钮 html（可选）。 */
import { t } from "./i18n.js";
import { esc } from "./util.js";

export const loadingHtml = ({ label = t("加载中…"), inline = false } = {}) =>
  `<div class="${inline ? "" : "panel "}ui-loading" role="status" aria-live="polite"><span class="ui-spin" aria-hidden="true"></span><span>${esc(label)}</span></div>`;

export const emptyHtml = ({ title, hint = "", action = "" }) =>
  `<div class="panel empty"><strong>${esc(title)}</strong>${hint ? esc(hint) : ""}${action ? `<div class="empty-act">${action}</div>` : ""}</div>`;
