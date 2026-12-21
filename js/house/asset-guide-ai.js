/* 设备「保养指南」里咩咩写的一份（2026-12-20.4，迁移 136 assets.care_guide = { text, at, by, lang }）：存在设备上，全家都能看，不用每人各问一次。
 *   没有检查卡的设备：写完整的保养清单；有检查卡的：只补卡上没写到的、这个品牌型号要注意的。
 *   AI 没设好 / 额度用完：退回 core/ask.js 的「复制提示词」（askInline）。列还没建：保存失败时提示，答案照样显示在本机。 */
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { esc, fmtDate, toast } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { aiIcon, aiQuota, aiReady, askText, generalPrompt } from "../core/ai.js";
import { askInline, ctx as askCtx, renderAnswer } from "../core/ask.js";
import { myName } from "../settings/family-lite.js";
import { assetName } from "./assets-logic.js";
import { C } from "./asset-common.js";

const busy = new Set(), errs = new Map();
const rerender = () => window.dispatchEvent(new Event("hmh-rerender"));

function prompt(a) {
  const en = lang === "en", card = C().cardOf(a.type), base = generalPrompt("", { withContext: false });
  const logs = (a.logs || []).slice(0, 5).map((l) => `${String(l.done_on).slice(0, 10)} ${l.kind}${l.notes ? ` ${String(l.notes).slice(0, 60)}` : ""}`);
  const system = `${base.system}\n${en
    ? `Write a maintenance guide for ONE home device, for a homeowner who doesn't know it well. Sections with short headings: "Regular maintenance" (bullets: task — how often — DIY or pro — rough cost), "How to do the DIY items" (short steps), "Call a pro / stop using it when", ${card ? '"Specific to this brand & model" (skip what a generic checklist already covers)' : '"Specific to this brand & model"'}. Concrete, under 350 words. If the model is unknown, say what to check on the label.`
    : `为一台家用设备写一份保养指南，读者不熟悉这台设备。分几节、标题简短：「定期保养」（每条：项目 — 多久一次 — 自己做还是叫人 — 大概费用）、「自己做的怎么做」（简短步骤）、「这些情况叫人 / 先停用」、「这个品牌型号要注意的」${card ? "（常规检查已有清单，这里只补没写到的）" : ""}。具体、实用，400 字以内；型号不清楚就说去铭牌上看什么。`}`;
  const user = `${en ? "Device" : "设备"}：${assetName(a)}${a.brand || a.model ? `（${[a.brand, a.model].filter(Boolean).join(" ")}）` : ""}\n${en ? "Our situation" : "我家的情况"}：${askCtx.asset(a).join(en ? "; " : "；")}\n${a.t?.tip ? `${en ? "Known tip" : "已知要点"}：${t(a.t.tip)}\n` : ""}${logs.length ? `${en ? "Recent service log" : "最近的保养记录"}：${logs.join(en ? "; " : "；")}` : en ? "No service logged yet." : "还没记过保养。"}`;
  return { system, user };
}
export async function genCareGuide(id) {
  const a = state.assetsEnriched.find((x) => x.id === id); if (!a || busy.has(id)) return;
  busy.add(id); errs.delete(id); rerender();
  try {
    const p = prompt(a), text = String(await askText(p.system, p.user, { maxTokens: 1400, temperature: 0.3 }) || "").trim();
    if (!text) throw new Error(t("咩咩没有回答，稍后再试"));
    const guide = { text: text.slice(0, 6000), at: new Date().toISOString(), by: myName() || "", lang };
    a.care_guide = guide; const raw = state.assets.find((x) => x.id === id); if (raw) raw.care_guide = guide;   // 先在本机显示
    try { await Store.setAssetCareGuide(id, guide); toast(t("已存在这台设备上，全家都能看")); }
    catch (e) { toast(t("没存上（{msg}），这次的回答只在这台设备上", { msg: e.message })); }
  } catch (e) { errs.set(id, e.message); }
  busy.delete(id); rerender();
}
export async function copyCareGuide(id) {
  const g = state.assetsEnriched.find((x) => x.id === id)?.care_guide; if (!g) return;
  try { await navigator.clipboard.writeText(g.text); toast(t("已复制")); } catch { toast(t("复制失败")); }
}
/** 保养指南页的「咩咩写的保养指南」一块；fallbackAsk = 没设好 AI 时用的 askInline 问题 */
export function careGuideBlock(a, fallbackAsk) {
  const g = a.care_guide, ready = aiReady(), q = ready ? aiQuota() : null, can = ready && (!q || q.ok), on = busy.has(a.id), err = errs.get(a.id);
  const btn = on ? `<button type="button" class="ui-btn" data-size="sm" disabled>${aiIcon(16)} ${t("咩咩正在写…")}</button>`
    : `<button type="button" class="ui-btn" data-size="sm" data-tone="${g ? "ghost" : "primary"}" data-action="guide-gen" data-id="${esc(a.id)}">${aiIcon(16)} ${g ? t("重新写") : t("让咩咩写一份")}</button>`;
  if (!g && !can) return askInline(fallbackAsk);
  const head = g ? `<p class="guide-ai-meta">${aiIcon(18)} <b>${t("咩咩写的")}</b><small class="muted">${esc([fmtDate(String(g.at).slice(0, 10)), g.by].filter(Boolean).join(" · "))}</small></p>` : `<p class="muted">${t("按这台设备的品牌、型号、年份和保养记录写一份，存在设备上，家里人都能看。")}</p>`;
  return `${head}${g ? `<div class="ask-answer guide-ai-body">${renderAnswer(g.text)}</div>` : ""}${err ? `<p class="form-error" role="alert">${esc(err)}</p>` : ""}
    <div class="ui-acts">${g ? `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="guide-copy" data-id="${esc(a.id)}">${t("复制")}</button>` : ""}${can ? btn : ""}</div>
    ${g ? `<p class="muted guide-ai-note">${t("AI 写的，仅供参考；涉及燃气、电、承重的先问专业师傅。")}</p>` : ""}`;
}
