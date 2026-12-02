/* 验房报告导入页的画面（#/house/profile?sec=report）：选 PDF → 进度 → 核对清单 → 完成。流程和事件在 report-run.js。 */
import { EMERGENCY_FIELDS } from "../house-draft.js";
import { aiReady } from "../../core/ai.js";
import { esc } from "../../core/util.js";
import { href } from "../../core/router.js";
import { isNewProp, stepUrl } from "../house-new.js";
import { t } from "../../core/i18n.js";
import { state } from "../../core/state.js";

const H = () => window.HOUSE;
export const reportUi = { busy: "", error: "", plan: null, done: null };

const FIELD_NAME = { year_built: "建成年份", roof: "屋面", exterior: "外墙", flooring: "地面", features: "设施", brand: "品牌", model: "型号", serial: "序列号", manufacture_year: "出厂年份", notes: "备注" };
const KIND_BADGE = { fill: ["accent", "补空"], correct: ["warn", "更正"], new: ["ok", "新增"], note: ["caution", "备注"] };
const idName = (field, id) => {
  const M = H().MATERIALS, list = field === "features" ? H().FEATURES : M[field === "roof" ? "roof" : field];
  return t(list?.find((x) => x.id === id)?.name || id);
};
const fieldLabel = (f) => f.startsWith("emergency.") ? t(EMERGENCY_FIELDS.find((x) => x.id === f.slice(10))?.name || f) : t(FIELD_NAME[f] || f);
const showVal = (field, v) => v == null || v === "" ? t("（空）") : ["roof", "exterior", "flooring", "features"].includes(field) ? idName(field, v) : String(v);
const page = (p) => p ? `<small class="muted rpt-pg">${t("PDF 第 {n} 页", { n: p })}</small>` : "";
const badge = (k) => `<span class="ui-badge" data-tone="${KIND_BADGE[k][0]}" data-size="sm">${t(KIND_BADGE[k][1])}</span>`;

function rowHtml(r, label, cur, next) {
  const change = r.kind === "note" ? `<small class="rpt-val">${esc(next)}</small>` : `<small class="rpt-val">${r.kind === "fill" || r.kind === "new" ? "" : `${esc(cur)} → `}<b>${esc(next)}</b></small>`;
  return `<li class="rpt-row"><label class="check-inline"><input type="checkbox" data-rpt-on="${esc(r.id)}" ${r.on ? "checked" : ""}><span>${badge(r.kind)} ${r.kind === "note" ? "" : esc(label)} ${page(r.page)} ${change} ${r.quote ? `<small class="muted rpt-q">${t("报告原文")}：“${esc(r.quote)}”</small>` : ""}</span></label></li>`;
}
function profileRows(rows) {
  return rows.map((r) => {
    const cur = r.remove ? showVal(r.field, r.remove) : showVal(r.field, r.cur), next = r.remove ? t("去掉") : showVal(r.field, r.add ?? r.next);
    const label = r.add || r.remove ? `${fieldLabel(r.field)}${r.add ? " +" : " −"}` : fieldLabel(r.field);
    return rowHtml(r, label, r.remove ? `${cur}` : cur, next);
  }).join("");
}
function noteText(c) { return [c.detail, c.issue].filter(Boolean).join("；"); }
function assetCard(c) {
  const head = `<h5>${c.isNew ? badge("new") : ""} ${esc(c.name)}${c.isNew ? "" : ` <small class="muted">${t("已有设备")}</small>`}</h5>`;
  const loc = c.loc ? `<p class="hint">${c.isNew ? t("报告里写的位置：{a}（位置不会自动填，要设请到设备页）", { a: esc(c.loc) }) : t("报告里写的位置：{a}；现在记的：{b}（位置不会自动改，要改请到设备页）", { a: esc(c.loc), b: esc(c.curLoc || t("（空）")) })}</p>` : "";
  const rows = c.rows.map((r) => rowHtml(r, fieldLabel(r.field), showVal(r.field, r.cur), r.field === "notes" ? noteText(c) : showVal(r.field, r.next))).join("");
  return `<section class="rpt-card">${head}<ul class="rpt-list">${rows}</ul>${loc}</section>`;
}

function reviewPanel() {
  const p = reportUi.plan, n = p.profile.length + p.assets.reduce((s, a) => s + a.rows.length, 0);
  if (!n) return `<section class="panel"><p>${t("报告里的内容和现有资料已经一致，没有要补的。")}</p><div class="ui-acts"><button type="button" class="ui-btn" data-tone="ghost" data-rpt-discard>${t("返回")}</button></div></section>`;
  const facts = p.facts.length ? `<section class="rpt-card"><h5>${t("报告里还提到（只供参考，不会写入）")}</h5><ul class="rpt-list">${p.facts.map((x) => `<li><small>${esc(x)}</small></li>`).join("")}</ul></section>` : "";
  return `<section class="rpt-review"><h4>📋 ${t("报告读到的（请核对）")}</h4>
    <p class="hint">${t("补空、新增、备注默认勾上；更正（现在有值、和报告不一样）默认不勾，确认报告是对的再勾。AI 可能读错，请对照 PDF 页码。")}</p>
    ${p.profile.length ? `<section class="rpt-card"><h5>🏡 ${t("房屋资料")}</h5><ul class="rpt-list">${profileRows(p.profile)}</ul></section>` : ""}
    ${p.assets.length ? `<h5 class="rpt-h">🔧 ${t("设备")}</h5>${p.assets.map(assetCard).join("")}` : ""}${facts}
    <div class="ui-acts"><button type="button" class="ui-btn" data-tone="ghost" data-rpt-discard>${t("放弃")}</button><button type="button" class="ui-btn" data-tone="primary" data-rpt-apply>${t(isNewProp() ? "填入勾选的" : "保存勾选的")}</button></div></section>`;
}
function donePanel() {
  const d = reportUi.done, wiz = isNewProp();
  const bits = [d.profile ? t(wiz ? "房屋资料已填进草稿" : "房屋资料已更新") : "", d.updated ? t("更新了 {n} 台设备", { n: d.updated }) : "", d.added ? t(wiz ? "{n} 台设备会在创建房产时一起加上" : "新增了 {n} 台设备", { n: d.added }) : ""].filter(Boolean);
  const links = wiz ? `<a class="ui-btn" data-tone="primary" href="${stepUrl("type")}">${t("继续添加房产")}</a>` : `<a class="ui-btn" data-tone="ghost" href="${href("house", "assets")}">${t("看设备")}</a><a class="ui-btn" data-tone="primary" href="${href("house", "profile")}">${t("看房屋资料")}</a>`;
  return `<section class="panel"><h4>✅ ${t(wiz ? "已填入" : "已保存")}</h4><p>${esc(bits.join(" · ") || t("没有勾选任何内容，什么也没改。"))}</p>
    ${d.failed.length ? `<div class="form-error" role="alert">${d.failed.map((x) => `<p>${esc(x)}</p>`).join("")}</div>` : ""}
    <div class="ui-acts">${links}</div></section>`;
}
function uploadBar(off) {
  return `<div class="af-bar ${reportUi.busy ? "is-busy" : ""}"><label class="ui-btn af-btn ${off ? "is-off" : ""}" data-tone="primary"><input type="file" accept="application/pdf,.pdf" data-rpt-file ${off ? "disabled" : ""}><span>📄 ${t("选择验房报告 PDF")}</span></label>
    <span class="muted af-hint">${off ? esc(off) : t("PDF 只在本机读文字，不上传；去掉姓名、地址、电话后，文字才会发给你在设置里选的 AI 服务商，不保存。")}</span>
    <div class="af-status ${reportUi.error ? "form-error" : ""}" role="status" aria-live="polite">${esc(reportUi.error || reportUi.busy)}</div></div>`;
}

export function viewReportImport() {
  const wiz = isNewProp(), back = wiz ? `<p><a href="${stepUrl("type")}">← ${t("添加房产")}</a></p>` : `<p><a href="${href("house", "profile")}">← ${t("房屋资料")}</a></p>`;
  const head = `<h3>📄 ${t("用验房报告补全 / 更新")}</h3><p class="muted">${t("上传买房时的验房报告（PDF），读出建成年份、屋面、外墙、设备的品牌型号和出厂年份、状况等，和现有资料对比后让你一项一项确认。")}</p>`;
  if (!wiz && !state.houseProfile) return `<section class="section menu-page rpt-page">${back}${head}<div class="panel empty"><strong>${t("先填好房屋资料的基本信息，再导入报告")}</strong><p><a class="ui-btn" data-tone="primary" href="${href("house", "profile")}">${t("去填房屋资料")}</a></p></div></section>`;
  const body = reportUi.done ? donePanel() : reportUi.plan ? reviewPanel() : uploadBar(aiReady() ? "" : t("先在 设置 → AI 助手 填一个 key（推荐 Gemini，有免费额度）"));
  return `<section class="section menu-page rpt-page">${back}${head}${body}</section>`;
}
