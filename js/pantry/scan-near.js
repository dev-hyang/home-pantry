/* 录入确认页：没对上已有物品的行，旁边列出「相近的已有物品」，一点就把「放进库存」改成它（原来只有文字提示，而且要改过名字才出现）。
 * 相近 = core/item-match.js 的 similarItems（互相包含、差一个字、中文部分互相包含）；点了会记成这件物品的别名（确认时学会这个叫法）。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";

/** 提示行里面的内容：相近的物品做成小按钮；没有相近的返回空字符串 */
export const nearHint = (near) => (near.length
  ? `${esc(t("相近的已有物品："))}${near.map((i) => `<button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-action="scan-near" data-id="${esc(i.id)}">${esc(i.name)}</button>`).join(" ")}<span class="muted"> ${esc(t("是同一样东西就点它"))}</span>`
  : "");
