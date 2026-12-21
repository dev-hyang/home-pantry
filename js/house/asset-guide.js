/* 设备「保养指南」页（#/asset/<id>?sec=care，2026-12-20.3）：每台设备都有，不熟悉这台设备时先看这里。
 *   ① 这台设备的保养节奏：多久一次、上次、下次、用了几年 / 大概能用多久
 *   ② 日常要点：设备类型的一句话提示（data/house.js ASSET_TYPES.tip）+ 检查卡（data/care.js，有的类型才有：看什么 / 自己能做 / 约师傅 / 马上处理 / 费用）
 *   ③ 咩咩写的一份（asset-guide-ai.js）：带品牌、型号、安装年份、最近的保养记录去问，存在设备上（迁移 136），全家都能看；AI 没设好时退回「复制提示词」
 * 记保养表单上方的「这次要做什么？」（maintHint）也从这里取：一句话提示 + 自己能做的几条 + 链接到本页。车辆走自己的「保养时间表」，不用这一页。 */
import { esc, fmtDate } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { ctx as askCtx } from "../core/ask.js";
import { assetName } from "./assets-logic.js";
import { ageText, careCard } from "./asset-list.js";
import { C } from "./asset-common.js";
import { careGuideBlock } from "./asset-guide-ai.js";

/** 保养周期：设备资料里填的优先；没填用这类设备的建议值（标「建议」） */
const intervalText = (a) => (Number(a.service_interval_months) > 0 ? t("每 {n} 个月", { n: a.service_interval_months }) : a.t?.interval ? t("建议每 {n} 个月（设备资料里还没设）", { n: a.t.interval }) : t("没有固定周期，按需要检查"));
/** 问咩咩：没有检查卡的设备问一份完整的保养清单；有检查卡的问「卡上没写到的」 */
export const guideAsk = (a) => {
  const has = !!C().cardOf(a.type), name = [a.brand, a.model].filter(Boolean).join(" ") || assetName(a);
  return { id: `asset-guide-${a.id}${has ? "-more" : ""}`, title: `${assetName(a)} · ${t("保养指南")}`,
    question: has ? t("「{n}」除了常规检查，还有哪些保养容易被忽略？这个品牌型号有什么特别要注意的？", { n: name })
      : t("「{n}」日常要做哪些保养？请列清单：每项多久做一次、怎么做、自己能做还是要叫人、大概多少钱，以及出现什么情况要马上处理。", { n: name }),
    context: () => askCtx.asset(a) };
};
function rhythm(a) {
  const last = a.lastService || null;
  const next = a.next ? `${fmtDate(a.next)}${a.service === "overdue" ? ` · ${t("已逾期")}` : a.service === "due" ? ` · ${t("快到了")}` : ""}` : null;
  const life = a.t?.life ? t("一般能用 {n} 年左右", { n: a.t.life }) : null;
  const rows = [[t("多久保养一次"), intervalText(a)], [t("上次保养"), last ? fmtDate(last) : t("还没有记录")],
    [t("下次保养"), next || (Number(a.service_interval_months) > 0 ? t("记一次保养后开始算") : "—")], [t("用了多久"), [a.ageYears != null ? ageText(a) : null, life].filter(Boolean).join(" · ") || "—"]];
  return `<div class="panel guide-rhythm"><dl class="guide-dl">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    <div class="ui-acts"><a class="ui-btn" data-tone="primary" href="${href("asset", a.id)}?sec=log&log=1">${t("记保养")}</a></div></div>`;
}
export function guidePage(a) {
  const tip = a.t?.tip ? t(a.t.tip) : "", card = careCard(a.type, { open: true }), has = !!card;
  return `${rhythm(a)}
    <h3 class="guide-h">${t("日常要点")}</h3>
    ${tip ? `<p class="panel guide-tip">💡 ${esc(tip)}</p>` : ""}
    ${card || `<p class="muted guide-none">${t("这类设备还没有详细的检查卡。下面让咩咩按这台设备的品牌、型号写一份。")}</p>`}
    <h3 class="guide-h">${has ? t("上面没写到的：咩咩补充") : t("咩咩写的保养指南")}</h3>
    <div class="panel guide-ask">${careGuideBlock(a, guideAsk(a))}</div>`;
}
/** 记保养表单上方：「这次要做什么？」默认收起；一句话提示 + 检查卡「自己能做」前 4 条 + 去保养指南 */
export function maintHint(a) {
  const tip = a.t?.tip ? t(a.t.tip) : "", diy = (C().cardOf(a.type)?.diy || []).slice(0, 4);
  return `<details class="panel maint-hint"><summary>📘 ${t("这次要做什么？")}</summary>
    ${tip ? `<p>${esc(tip)}</p>` : ""}${diy.length ? `<ul class="tips">${diy.map((x) => `<li>${esc(t(x))}</li>`).join("")}</ul>` : ""}
    <p><a href="${href("asset", a.id)}?sec=care">${a.care_guide ? t("看完整的保养指南（含咩咩写的）") : t("看完整的保养指南（还能问咩咩）")} ›</a></p></details>`;
}
