/* 验房报告导入的流程：选 PDF → 本机读文字 → 去个人信息分块 → 逐块问 AI → 合并 → 和现有资料对比 → 核对 → 保存。事件挂在 document 上，只管 .rpt-page 里的控件。 */
import { askText } from "../../core/ai.js";
import { SYSTEM, parseJson } from "../../core/autofill-common.js";
import { applyAll, applyToDraft } from "./report-apply.js";
import { chunkPages, chunkPrompt, mergeFindings, tidyFindings } from "./report-lib.js";
import { diffReport } from "./report-diff.js";
import { houseDraft } from "../house-draft.js";
import { isNewProp } from "../house-new.js";
import { isRetired } from "../assets-logic.js";
import { lang, t } from "../../core/i18n.js";
import { placeText } from "../../core/place-text.js";
import { pdfPages } from "./pdf-text.js";
import { refresh } from "../../app/data.js";
import { render } from "../../app/render.js";
import { reportUi } from "./report-view.js";
import { state } from "../../core/state.js";
import { Store } from "../../core/store.js";
import { toast } from "../../core/util.js";

const H = () => window.HOUSE;
/** 现在在对哪份资料做导入：已有房产 = 保存的资料；添加房产向导 = 内存里的草稿（确认创建时才入库） */
const target = () => (isNewProp() ? houseDraft() : state.houseProfile);
const profileFeatures = () => H().FEATURES.filter((f) => f.region === "both" || f.region === target()?.region).map((f) => f.id);
/** 给 AI 的选项：材料 / 设施 / 设备类型的 id（设备类型带英文名，报告是英文的，更好对上） */
export function reportCtx() {
  const M = H().MATERIALS, types = H().ASSET_TYPES.filter((x) => x.kind !== "vehicle" && (x.region === "both" || x.region === target()?.region));
  return { roofs: M.roof.map((x) => x.id), exteriors: M.exterior.map((x) => x.id), floorings: M.flooring.map((x) => x.id), features: profileFeatures(), types: types.map((x) => ({ id: x.id, name: x.en || x.name })) };
}
/** 对比用的设备：location = 现在的位置文字（按 place_id 算） */
const mine = () => isNewProp() ? [] : (state.assets || []).filter((a) => a.kind !== "vehicle" && a.property_id === state.propertyId).map((a) => ({ ...a, location: placeText(a) }));

const say = (m) => { reportUi.busy = m; reportUi.error = ""; const el = document.querySelector(".rpt-page .af-status"); if (el) el.textContent = m; };
const fail = (m) => { reportUi.busy = ""; reportUi.error = m; render(false); };

async function askChunks(chunks, ctx) {
  const found = []; let lastErr = null;
  for (let i = 0; i < chunks.length; i++) {
    say(t("AI 读取中…第 {i} / {n} 部分", { i: i + 1, n: chunks.length }));
    try {
      const raw = parseJson(await askText(SYSTEM, `${chunkPrompt(ctx, lang)}\n\nREPORT TEXT:\n${chunks[i].text}`, { json: true, temperature: 0.1, maxTokens: 4000 }));
      found.push(tidyFindings(raw, ctx, { chunk: chunks[i] }));
    } catch (e) { lastErr = e; }
  }
  if (!found.length) throw lastErr || new Error(t("没能读出内容。"));
  return { found, partial: found.length < chunks.length };
}

async function onFile(input) {
  const file = input.files[0]; input.value = "";
  if (!file) return;
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) { fail(t("请选择 PDF 文件。")); return; }
  if (file.size > 40 * 1024 * 1024) { fail(t("文件太大（超过 40MB）。")); return; }
  if (!window.confirm(t("报告里的文字（已去掉姓名、地址、电话）会发给你在设置里选的 AI 服务商来识别，不会保存。要发送吗？"))) return;
  reportUi.plan = null; reportUi.done = null;
  try {
    say(t("正在读取 PDF…"));
    const pages = await pdfPages(file, (n, total) => say(t("正在读取 PDF…第 {n} / {total} 页", { n, total })));
    const chunks = chunkPages(pages);
    if (chunks.reduce((s, c) => s + c.text.length, 0) < 300) { fail(t("读不到文字：这份 PDF 可能是扫描件 / 图片。")); return; }
    const ctx = reportCtx(), { found, partial } = await askChunks(chunks, ctx);
    const merged = mergeFindings(found);
    reportUi.plan = diffReport(merged, { profile: target(), assets: mine(), retired: isRetired, fixtures: new Set(H().ASSET_TYPES.filter((x) => x.fixture).map((x) => x.id)), types: ctx.types });
    reportUi.busy = ""; reportUi.error = partial ? t("有几部分没读出来，下面是读到的；可以再传一次试试。") : "";
    render(false);
  } catch (e) { fail(e.message || String(e)); }
}

function setOn(id, on) {
  const p = reportUi.plan; if (!p) return;
  for (const r of [...p.profile, ...p.assets.flatMap((a) => a.rows)]) if (r.id === id) r.on = on;
}
async function onApply(btn) {
  const p = reportUi.plan; if (!p) return;
  const plan = { profile: p.profile.filter((r) => r.on), assets: p.assets.map((card) => ({ card, rows: card.rows.filter((r) => r.on) })).filter((x) => x.rows.length) };
  btn.disabled = true;
  try {
    if (isNewProp()) {   // 添加房产向导：只写进草稿，确认创建时才入库
      reportUi.done = applyToDraft(houseDraft(), plan, { label: t("验房报告"), typeOf: (id) => H().assetType(id) }); reportUi.plan = null;
      toast(t("已填入"));
    } else {
      const out = await applyAll({ Store, plan, profile: state.houseProfile, assets: mine(), label: t("验房报告"), typeOf: (id) => H().assetType(id), propertyId: state.propertyId });
      if (out.newProfile) { state.houseProfile = { ...out.newProfile }; state.houseDraft = null; }
      reportUi.done = out; reportUi.plan = null;
      await refresh().catch(() => {});
      toast(t("已保存"));
    }
  } catch (e) { toast(t("保存失败：{msg}", { msg: e.message })); btn.disabled = false; return; }
  render(false);
}

if (typeof document !== "undefined") {
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!el.closest?.(".rpt-page")) return;
    if (el.matches("input[data-rpt-file]")) onFile(el); else if (el.matches("input[data-rpt-on]")) setOn(el.dataset.rptOn, el.checked);
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("[data-rpt-apply]"), x = e.target.closest?.("[data-rpt-discard]");
    if (a && a.closest(".rpt-page")) onApply(a); else if (x && x.closest(".rpt-page")) { reportUi.plan = null; reportUi.done = null; reportUi.error = ""; render(false); }
  });
}
