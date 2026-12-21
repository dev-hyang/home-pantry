/* 一次性账单 · 分期计划（迁移 138 bills_one_time.pay_plan；计算在 ot-plan-lib.js）：
 *   ?adj=plan：没有计划 = 按现在的余额排（几期、第一期哪天、每期多少，最后一期补齐）；有计划 = 逐期改日期和金额，或者删掉计划。
 *   账单首页（缴费记录上面）列出各期：已付 / 付了一部分 / 待付，标出下一期；提醒按下一期的日期（medical.js）。
 *   计划本身不进花费：每期照旧点「记缴费」，付款按先后填满第 1、2、3… 期。 */
import { numAttrs } from "../core/ui-num.js";
import { Store } from "../core/store.js";
import { $, esc, fmtDate, num, toast, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { go } from "../core/router.js";
import { detailHref } from "./medical.js";
import { reloadMedical } from "./medical-data.js";
import { addMonths, makePlan } from "./ot-plan-lib.js";

const mny = (v, c) => Units.money(num(v), c || Units.region.currency);
const STATE = { paid: ["已付", "b-ok"], partial: ["付了一部分", "b-soon"], due: ["待付", ""] };

/** 账单首页：分期计划（没有计划就不显示） */
export function planSection(b) {
  const p = b.plan; if (!p) return "";
  const head = p.next ? t("第 {n}/{c} 期 · 下一期 {d} 还差 {a}", { n: p.next.n, c: p.count, d: fmtDate(p.next.due), a: mny(p.next.left, b.currency) }) : t("各期都付清了");
  const rows = p.rows.map((r) => {
    const [label, cls] = STATE[r.state], late = r.state !== "paid" && r.due < todayISO();
    return `<li class="ot-plan-row${r === p.next ? " is-next" : ""}"><span class="ot-plan-n">${esc(t("第 {n} 期", { n: r.n }))}</span><span class="ot-plan-d">${esc(fmtDate(r.due))}</span>
      <b class="ot-plan-a">${mny(r.amt, b.currency)}</b><span class="ui-badge ${late ? "b-out" : cls}" data-size="sm">${esc(late ? t("逾期") : r.state === "partial" ? t("还差 {a}", { a: mny(r.left, b.currency) }) : t(label))}</span></li>`;
  }).join("");
  return `<div class="section-head"><h2>${t("分期计划")}</h2><p>${esc(head)} · <a href="${detailHref(b.id)}?adj=plan">${t("修改")}</a></p></div>
    <div class="panel"><ul class="ot-plan-list">${rows}</ul></div>`;
}

/** ?adj=plan */
export function planPage(b, crumbs) {
  const title = b.pay_plan?.items?.length ? t("修改分期计划") : t("分期付款");
  if (!b.pay_plan?.items?.length && !(b.balance > 0)) return `<section class="section">${crumbs(title)}<div class="panel empty"><strong>${t("这张账单没有余额了")}</strong></div></section>`;
  const body = b.pay_plan?.items?.length ? editRows(b) : newFields(b);
  return `<section class="section form-page">${crumbs(title)}
    <form id="medAdjForm" class="panel" novalidate data-bill="${b.id}" data-mode="plan" data-edit="${b.pay_plan?.items?.length ? 1 : ""}">${body}
      <p id="medAdjError" class="form-error" role="alert"></p>
      <div class="ui-acts ui-acts-split sticky-actions"><a class="ui-btn" data-tone="ghost" href="${esc(detailHref(b.id))}">${t("取消")}</a><button type="submit" class="ui-btn" data-tone="primary">${t("保存")}</button></div>
    </form></section>`;
}
function newFields(b) {
  const first = b.due_on && b.due_on >= todayISO() ? b.due_on : addMonths(todayISO(), 1);
  return `<p class="muted form-lead">${esc(t("现在余额 {m}。和对方谈好分几期，这里排出每期日期和金额；每期照旧点「记缴费」，到期前会提醒。", { m: mny(b.balance, b.currency) }))}</p>
    <div class="form-grid">
      <label>${t("分几期")}<select name="count" data-nosearch>${[2, 3, 4, 5, 6, 8, 10, 12, 18, 24].map((n) => `<option value="${n}" ${n === 3 ? "selected" : ""}>${esc(t("{n} 期", { n }))}</option>`).join("")}</select></label>
      <label>${t("每隔")}<select name="every" data-nosearch><option value="1">${t("每月")}</option><option value="2">${t("每两个月")}</option><option value="3">${t("每季度")}</option></select></label>
      <label>${t("第一期日期")}<input name="first_due" type="date" required value="${first}"></label>
      <label>${t("每期金额（{cur}）", { cur: b.currency })}<input name="per" ${numAttrs("money", { min: 0.01 })} placeholder="${esc(t("不填 = 平均分"))}"></label>
    </div>`;
}
function editRows(b) {
  const rows = b.pay_plan.items.map((x, i) => `<div class="ot-plan-edit"><span class="ot-plan-n">${esc(t("第 {n} 期", { n: i + 1 }))}</span>
    <label><span class="sr-only">${t("日期")}</span><input name="due_${i}" type="date" required value="${esc(x.due)}"></label>
    <label><span class="sr-only">${t("金额")}</span><input name="amt_${i}" ${numAttrs("money", { min: 0 })} value="${num(x.amt).toFixed(2)}"></label></div>`).join("");
  return `<p class="muted form-lead">${esc(t("逐期改日期和金额；金额填 0 就去掉这一期。要整个重排，先删掉计划再新建。"))}</p>${rows}
    <p class="ot-plan-del"><button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="med-plan-clear" data-id="${b.id}">${t("删掉分期计划")}</button></p>`;
}

export async function savePlan(f, b) {
  const fe = f.elements, err = $("#medAdjError");
  let items;
  if (f.dataset.edit) items = b.pay_plan.items.map((_, i) => ({ due: fe[`due_${i}`].value, amt: Math.round(num(fe[`amt_${i}`].value) * 100) / 100 })).filter((x) => x.amt > 0 && x.due);
  else items = makePlan(b.balance, +fe.count.value, fe.first_due.value || todayISO(), num(fe.per.value) || null, +fe.every.value || 1);
  if (!items.length) { err.textContent = t("至少要有一期。"); return false; }
  items.sort((x, y) => x.due.localeCompare(y.due));
  const plan = f.dataset.edit ? { ...b.pay_plan, items } : { made_on: todayISO(), paid_before: b.paid, items };
  try { await Store.setMedicalPlan(b.id, plan); } catch (e) { err.textContent = t("保存失败：{msg}", { msg: t(e.message) }); return false; }
  await reloadMedical(); toast(t("分期计划已保存：{n} 期", { n: items.length }));
  go(detailHref(b.id), { replace: true }); return true;
}
export async function clearPlan(id) {
  await Store.setMedicalPlan(id, null); await reloadMedical(); toast(t("已删掉分期计划")); go(detailHref(id), { replace: true });
}
