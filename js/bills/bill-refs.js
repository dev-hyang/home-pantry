/* 一次性账单的编号：表单里的几行、详情 / 首页上可以一键复制的号码、「这些号有什么区别」说明。规则在 bill-refs-lib.js。
 *   表单每行的名字固定（reft_0、refv_0…），预先画好 REF_MAX 行、没用到的藏起来：后台刷新重画时，没保存的输入才能按名字填回去。 */
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { accountHint } from "./bill-carry.js";
import { REF_MAX, REF_TYPES, normRefs, refName } from "./bill-refs-lib.js";

const FORM = "#medBillForm";
let opened = { hash: "", n: 0 };   // 点「加一个编号」展开到第几行（重画后还在；换了页面就不算）
const openCount = () => (opened.hash === location.hash ? opened.n : 0);

/** 拆成：表单上固定的 Account # 一格（只有医疗账单有）+ 其余几行 */
function split(refs, fixedAccount) {
  const list = normRefs(refs), i = fixedAccount ? list.findIndex((r) => r.type === "account") : -1;
  return { account: i >= 0 ? list[i] : null, rows: list.filter((_, k) => k !== i) };
}
const typesFor = (K) => Object.entries(REF_TYPES).filter(([id]) => (id === "guarantor" ? K.guarantor : id === "claim" || id === "visit" ? K.insurance : true));

function rowHtml(r, i, K, shown) {
  const type = r?.type || (K.guarantor ? "guarantor" : "other"), opts = typesFor(K).some(([id]) => id === type) ? typesFor(K) : [...typesFor(K), [type, REF_TYPES[type]]];
  return `<div class="ref-row" data-ref-row="${i}" ${shown ? "" : "hidden"}>
    <label><span>${t("哪种编号")}</span><select name="reft_${i}" data-nosearch>${opts.map(([id, x]) => `<option value="${id}" ${id === type ? "selected" : ""}>${esc(t(x.name))}</option>`).join("")}</select></label>
    <label><span>${t("账单上的叫法（可选）")}</span><input name="refl_${i}" maxlength="40" value="${esc(r?.label || "")}"></label>
    <label><span>${t("号码")}</span><input name="refv_${i}" maxlength="60" autocomplete="off" value="${esc(r?.value || "")}"></label>
    <button type="button" class="ui-btn ref-del" data-tone="ghost" data-ref-del="${i}" aria-label="${esc(t("去掉这个编号"))}">✕</button></div>`;
}

/** 医疗账单：Account # 单独一格，和账单号并排 */
export const accountField = (v, K) => (K.guarantor ? `<label>${t("账户号 Account #")}<input name="ref_account" maxlength="60" autocomplete="off" value="${esc(split(v.refs, true).account?.value || "")}"><small>${t("打电话、付款时对方最常问的号")}</small><small data-acct-hint>${v.id ? "" : accountHint(v.provider)}</small></label>` : "");

/** 其余编号 + 「加一个编号」+ 说明 */
export function refRows(v, K) {
  const { rows } = split(v.refs, K.guarantor), n = Math.max(rows.length, openCount());
  return `<div class="ref-rows">${Array.from({ length: REF_MAX }, (_, i) => rowHtml(rows[i], i, K, i < n)).join("")}
    <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-ref-add ${n >= REF_MAX ? "hidden" : ""}>＋ ${t("加一个编号")}</button>
    ${K.guarantor ? refHelp() : ""}</div>`;
}

/** 说明：每种号是什么、什么时候用 */
const HELP = [
  ["Account #", "你在这家机构的账户。打电话、付款、写支票备注都用它。有的机构一直不变，有的每次就诊换一个。"],
  ["Guarantor ID", "担保人的编号。担保人 = 负责付钱的人，不一定是患者，比如孩子看病，担保人是家长。一个编号下可以有全家几个人的账单。"],
  ["Statement #", "这一次寄来的对账单的号。同一笔钱下个月再寄一次，号可能就变了。"],
  ["Bill # / Invoice #", "这一张账单（这笔费用）的号。和 Statement # 填在同一格：账单上印哪个就填哪个，两个都有就填 Bill / Invoice #。"],
  ["Claim #", "保险公司给的理赔号，印在保险说明（EOB）上。打给保险公司时用；医院、医生、化验可能各有一个。"],
  ["Visit # / Encounter #", "这一次就诊的号，对方问起或有争议时才用。"],
];
export const refHelp = () => `<details class="ref-help"><summary>${t("这些号有什么区别？")}</summary><dl>${HELP.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(t(x))}</dd></div>`).join("")}</dl>
  <p class="muted">${t("不用记：病历号 MRN、保险会员号、网上付款的验证码。")}</p></details>`;

/** 保存时把表单里的编号收回来；一个都没有 = null */
export function collectRefs(f) {
  const fe = f.elements, out = [];
  if (fe.ref_account?.value.trim()) out.push({ type: "account", label: "", value: fe.ref_account.value });
  for (let i = 0; i < REF_MAX; i++) if (fe[`refv_${i}`]?.value.trim()) out.push({ type: fe[`reft_${i}`].value, label: fe[`refl_${i}`].value, value: fe[`refv_${i}`].value });
  const list = normRefs(out); return list.length ? list : null;
}

/* ── 显示：可以复制的号码 ── */
const copyBtn = (name, value) => `<button type="button" class="ref-copy" data-ref-copy="${esc(value)}" aria-label="${esc(t("复制 {name} {value}", { name, value }))}">${name ? `<small>${esc(name)}</small> ` : ""}<b>${esc(value)}</b><span aria-hidden="true">⧉</span></button>`;
export const refValue = (value) => (value ? copyBtn("", value) : "");
/** 账单上的全部编号，按打电话时的用处排：Account、Guarantor、账单号、理赔号、其他 */
export function refList(b) {
  const refs = normRefs(b.refs), pick = (...ty) => refs.filter((r) => ty.includes(r.type)).map((r) => [refName(r), r.value]);
  return [...pick("account"), ...pick("guarantor"), ...(b.bill_ref ? [["Bill #", b.bill_ref]] : []), ...(b.claim_ref ? [["Claim #", b.claim_ref]] : []), ...pick("claim"), ...pick("visit", "other")];
}
export function refChips(b) {
  const list = refList(b);
  return list.length ? `<div class="ref-chips" role="group" aria-label="${esc(t("编号（点一下复制）"))}">${list.map(([n, v]) => copyBtn(n, v)).join("")}</div>` : "";
}
/** 详情页的事实行：[叫法, 号码]，types 选哪几类 */
export const refFacts = (b, types) => normRefs(b.refs).filter((r) => types.includes(r.type)).map((r) => [esc(refName(r) || t("其他编号")), refValue(r.value) + (r.type !== "other" && r.label ? `<small>${esc(r.label)}</small>` : "")]);

/* ── 事件 ── */
function showRows(f, n) {
  opened = { hash: location.hash, n: Math.min(REF_MAX, n) };
  f.querySelectorAll("[data-ref-row]").forEach((el) => { if (+el.dataset.refRow < n) el.hidden = false; });
  const add = f.querySelector("[data-ref-add]"); if (add) add.hidden = n >= REF_MAX;
}
const visibleCount = (f) => { const on = [...f.querySelectorAll("[data-ref-row]:not([hidden])")]; return on.length ? +on.at(-1).dataset.refRow + 1 : 0; };
async function onClick(e) {
  const el = e.target.closest?.("[data-ref-copy], [data-ref-add], [data-ref-del]"); if (!el) return;
  if (el.dataset.refCopy) { try { await navigator.clipboard.writeText(el.dataset.refCopy); toast(t("已复制 {v}", { v: el.dataset.refCopy })); } catch { toast(t("复制失败")); } return; }
  const f = el.closest(FORM); if (!f) return;
  if ("refAdd" in el.dataset) { const n = visibleCount(f); showRows(f, n + 1); f.elements[`refv_${n}`]?.focus(); return; }
  const i = el.dataset.refDel, row = el.closest("[data-ref-row]");
  f.elements[`refv_${i}`].value = ""; f.elements[`refl_${i}`].value = ""; row.hidden = true;
  opened = { hash: location.hash, n: visibleCount(f) }; f.querySelector("[data-ref-add]").hidden = visibleCount(f) >= REF_MAX;
}
/** AI 识别的编号填进空着的行（core/autofill-forms.js 发 refs-fill 事件，detail = 清单）；已有的同一个号不重复填 */
function onFill(e) {
  const f = e.target.closest?.(FORM); if (!f) return;
  const have = new Set((collectRefs(f) || []).map((r) => r.value));
  for (const r of e.detail || []) {
    if (have.has(r.value)) continue;
    const acc = f.elements.ref_account;
    if (r.type === "account" && acc && !acc.value.trim()) { acc.value = r.value; acc.classList.add("af-filled"); continue; }
    const i = Array.from({ length: REF_MAX }, (_, k) => k).find((k) => !f.elements[`refv_${k}`]?.value.trim()); if (i == null) return;
    const sel = f.elements[`reft_${i}`]; sel.value = [...sel.options].some((o) => o.value === r.type) ? r.type : "other";
    f.elements[`refl_${i}`].value = r.label; f.elements[`refv_${i}`].value = r.value; f.elements[`refv_${i}`].classList.add("af-filled");
    showRows(f, Math.max(visibleCount(f), i + 1));
  }
}
document.addEventListener("click", onClick);
document.addEventListener("refs-fill", onFill);
