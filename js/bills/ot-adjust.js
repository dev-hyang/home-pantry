/* 一次性账单 · 结清方式和调整记录（迁移 137 bills_one_time_events；计算在 ot-adjust-lib.js）：
 *   首页在综合信息卡下面放两个按钮：「一次付清（有折扣）」「不用付了 / 减免」（还有余额时才出现）；
 *   独立页 ?adj=settle（记一笔实际付款 + 差额记成谈价折扣）、?adj=waive（记一条调整：保险后来付了 / 医院核销·减免 / 经济援助 / 谈价折扣）、?adj=<id>（编辑）；
 *   缴费记录下面是「调整记录」：每条一行，长按 / ⋯ 有 编辑、删除；标题旁写「省了 $X」。
 * 调整不进花费：花费只认缴费（bills_one_time_payments）。 */
import { numAttrs } from "../core/ui-num.js";
import { crumbNav } from "../core/hub.js";
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { $, esc, fmtDate, num, toast, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { go } from "../core/router.js";
import { billScopeParts } from "./trail.js";
import { detailHref, subIcon } from "./medical.js";
import { reloadMedical } from "./medical-data.js";
import { methodOptions, payMethodFields } from "./medical-pays.js";
import { payBody, payRowHtml } from "./pay-row-fmt.js";
import { ADJ_KINDS, isAdjust, settleDiscount } from "./ot-adjust-lib.js";
import { contactPage, contactRow, saveContact } from "./ot-contact.js";
import { planPage, savePlan } from "./ot-plan.js";

const mny = (v, c) => Units.money(num(v), c || Units.region.currency);
const d = (x) => esc(x ?? "");
const val = (el) => (el?.value || "").trim() || null;
const amt = (el) => (el && el.value !== "" ? Math.round(Math.max(0, num(el.value)) * 100) / 100 : null);
const MISSING = () => `<div class="panel notice" role="status">${t("还没执行数据库迁移 137（账单调整记录），先在 Supabase 里执行 supabase/migrations/137_bill_events.sql")}</div>`;

/** 综合信息卡下面的两个按钮：还有余额（或还不知道余额）的账单才出现 */
export function adjustActs(b) {
  if (state.medEventsMissing) return "";
  const base = detailHref(b.id), btn = (q, label) => `<a class="ui-btn" data-size="sm" data-tone="ghost" href="${base}?adj=${q}">${label}</a>`;
  const settle = b.open && b.balance > 0 ? btn("settle", `🏷️ ${t("一次付清（有折扣）")}`) : "", waive = b.open ? btn("waive", `🧾 ${t("不用付了 / 减免")}`) : "";
  const plan = b.open && b.balance > 0 && !b.pay_plan?.items?.length ? btn("plan", `📅 ${t("分期付款")}`) : "";   // 有计划了：在分期计划那一节里改
  return `<div class="ui-acts ot-adj-acts" role="group" aria-label="${esc(t("结清方式"))}">${settle}${plan}${waive}${btn("contact", `📞 ${t("记一次沟通")}`)}</div>`;   // 沟通随时可以记（付清了也可能要问退款）
}

/** 一条调整记录的一行（和缴费行同一套样式） */
function eventRow(b, e) {
  const K = ADJ_KINDS[e.kind] || { name: e.kind, icon: "📝" }, edit = `${detailHref(b.id)}?adj=${encodeURIComponent(e.id)}`;
  const items = [{ label: t("编辑"), href: edit, first: true }, { label: t("删除"), action: "med-evt-del", data: { id: e.id }, danger: true }];
  const badge = `<span class="ui-badge b-ok">${esc(`${K.icon} ${t(K.name)}`)}</span>`;
  return payRowHtml({ edit, hitTitle: t("编辑"), body: payBody({ date: fmtDate(e.on_date), badge, meta: [e.ref ? t("参考号 {ref}", { ref: e.ref }) : null].filter(Boolean).map(esc), note: e.notes ? esc(e.notes) : "" }),
    total: `<b class="pay-total" title="${esc(t("减掉的金额"))}">−${mny(e.amount, b.currency)}</b>`, items, lpTitle: fmtDate(e.on_date), swipe: "med-pay", del: { action: "med-evt-del", id: e.id, label: t("删除") }, delLabel: t("删除这条记录") });
}
/** 缴费记录下面：调整记录（没有就不显示） */
export function eventsSection(b) {
  const list = b.evts || []; if (!list.length) return "";   // evts 已按日期新→旧排好；调整和沟通混在一起，按时间看来龙去脉
  const saved = b.saved > 0 ? t("省了 {m} · 不算花费，只让余额变少", { m: mny(b.saved, b.currency) }) : "";
  return `<div class="section-head"><h2>${list.some(isAdjust) ? t("调整与沟通记录") : t("沟通记录")}</h2>${saved ? `<p>${esc(saved)}</p>` : ""}</div>
    <div class="panel"><ul class="restock-list pay-list">${list.map((e) => (isAdjust(e) ? eventRow(b, e) : contactRow(b, e))).join("")}</ul></div>`;
}

/** ?adj=settle | waive | <记录 id> */
export function adjustPage(b, mode) {
  const crumbs = (label) => crumbNav([...billScopeParts(b, "onetime"), { href: detailHref(b.id), label: b.provider, icon: subIcon(b) }, { label }]);
  if (state.medEventsMissing) return `<section class="section form-page">${crumbs(t("结清方式"))}${MISSING()}</section>`;
  if (mode === "settle") return settlePage(b, crumbs);
  if (mode === "contact") return contactPage(b, null, crumbs);
  if (mode === "plan") return planPage(b, crumbs);
  const ce = (b.evts || []).find((e) => e.id === mode && e.kind === "contact"); if (ce) return contactPage(b, ce, crumbs);
  const edit = mode === "waive" ? null : (b.evts || []).find((e) => e.id === mode && isAdjust(e));
  if (mode !== "waive" && !edit) return `<section class="section">${crumbs(t("调整"))}<div class="panel empty"><strong>${t("找不到这条记录")}</strong></div></section>`;
  const title = edit ? t("编辑调整") : t("不用付了 / 减免"), kind = edit?.kind || (b.status === "awaiting_insurance" ? "insurance" : "writeoff");
  const amount = edit ? num(edit.amount).toFixed(2) : b.balance > 0 ? b.balance.toFixed(2) : "";
  return `<section class="section form-page">${crumbs(title)}
    <form id="medAdjForm" class="panel" novalidate data-bill="${b.id}" data-id="${d(edit?.id)}">
      <p class="muted form-lead">${esc(b.balance != null ? t("现在余额 {m}。减掉的钱不算花费，只让余额变少；全部减完，账单就是「不用付了」。", { m: mny(b.balance, b.currency) }) : t("减掉的钱不算花费，只让余额变少。"))}</p>
      <div class="form-grid">
        <label>${t("原因")}<select name="kind" data-nosearch>${Object.entries(ADJ_KINDS).map(([k, x]) => `<option value="${k}" ${k === kind ? "selected" : ""}>${x.icon} ${esc(t(x.name))}</option>`).join("")}</select></label>
        <label>${t("日期")}<input name="on_date" type="date" required value="${d(edit?.on_date || todayISO())}" max="${todayISO()}"></label>
        <label>${t("减掉多少（{cur}）", { cur: b.currency })}<input name="amount" ${numAttrs("money", { min: 0.01 })} required value="${amount}"></label>
        <label>${t("参考号（理赔号 / 对方给的号）")}<input name="ref" maxlength="60" value="${d(edit?.ref)}"></label>
        <label class="span-2">${t("备注")}<input name="notes" maxlength="500" value="${d(edit?.notes)}" placeholder="${esc(t("例如：EOB 显示保险全付 / 医院 financial assistance 批了 / 电话里同意减免"))}"></label>
      </div>
      <p id="medAdjError" class="form-error" role="alert"></p>
      <div class="ui-acts ui-acts-split sticky-actions"><a class="ui-btn" data-tone="ghost" href="${esc(detailHref(b.id))}">${t("取消")}</a><button type="submit" class="ui-btn" data-tone="primary">${edit ? t("保存修改") : t("记下")}</button></div>
    </form></section>`;
}
/** 一次付清有折扣：记一笔实际付款，差额记成「谈价折扣」 */
function settlePage(b, crumbs) {
  if (!(b.balance > 0)) return `<section class="section">${crumbs(t("一次付清（有折扣）"))}<div class="panel empty"><strong>${t("这张账单没有余额了")}</strong></div></section>`;
  return `<section class="section form-page">${crumbs(t("一次付清（有折扣）"))}
    <form id="medAdjForm" class="panel" novalidate data-bill="${b.id}" data-mode="settle">
      <p class="muted form-lead">${esc(t("现在余额 {m}。填实际付了多少，差额记成「谈价折扣」：付的钱算花费，折扣不算。", { m: mny(b.balance, b.currency) }))}</p>
      <div class="form-grid">
        <label>${t("缴费日期 Payment date")}<input name="paid_on" type="date" required value="${todayISO()}" max="${todayISO()}"></label>
        <label>${t("实际付了（{cur}）", { cur: b.currency })}<input name="amount" ${numAttrs("money", { min: 0.01 })} required value="" placeholder="${esc(mny(b.balance * 0.9, b.currency))}"></label>
        <label>${t("付款方式 / 账户")}<select name="method">${methodOptions(null)}</select></label>
        <label>${t("确认号 Confirmation #")}<input name="confirmation_ref" maxlength="60"></label>
        <label class="span-2">${t("备注")}<input name="notes" maxlength="500" placeholder="${esc(t("例如：电话里谈的 prompt pay 折扣，对方名字"))}"></label>
      </div>
      <p id="medAdjError" class="form-error" role="alert"></p>
      <div class="ui-acts ui-acts-split sticky-actions"><a class="ui-btn" data-tone="ghost" href="${esc(detailHref(b.id))}">${t("取消")}</a><button type="submit" class="ui-btn" data-tone="primary">${t("记下付款和折扣")}</button></div>
    </form></section>`;
}

/** 提交：settle = 付款 + 折扣两条；其余 = 一条调整（新记 / 编辑） */
export async function saveAdjForm(f) {
  const fe = f.elements, err = $("#medAdjError"), amount = amt(fe.amount), b = state.medEnriched.find((x) => x.id === f.dataset.bill);
  if (!b) return false;
  if (f.dataset.mode === "contact") return saveContact(f, b);
  if (f.dataset.mode === "plan") return savePlan(f, b);
  if (!amount || amount <= 0) { err.textContent = t("请填写大于 0 的金额。"); fe.amount.focus(); return false; }
  if (f.dataset.mode === "settle") return saveSettle(f, b, amount);
  const row = { kind: fe.kind.value, on_date: fe.on_date.value || todayISO(), amount, ref: val(fe.ref), notes: val(fe.notes) };
  try {
    if (f.dataset.id) await Store.updateMedicalEvent(f.dataset.id, row); else await Store.addMedicalEvent({ ...row, bill_id: b.id });
    await reloadMedical(); toast(f.dataset.id ? t("已保存修改") : t("已记下：余额减掉 {m}", { m: mny(amount, b.currency) }));
    go(detailHref(b.id), { replace: true }); return true;
  } catch (e) { err.textContent = t("保存失败：{msg}", { msg: e.message }); return false; }
}
async function saveSettle(f, b, pay) {
  const fe = f.elements, err = $("#medAdjError"), { discount, pct } = settleDiscount(b.balance, pay), day = fe.paid_on.value || todayISO();
  if (pay > b.balance) { err.textContent = t("实际付的钱比余额还多：请用「记缴费」。"); return false; }
  try { await Store.addMedicalPayment({ bill_id: b.id, paid_on: day, amount: pay, currency: b.currency, ...payMethodFields(fe), confirmation_ref: val(fe.confirmation_ref), notes: val(fe.notes) }); }
  catch (e) { err.textContent = t("保存失败：{msg}", { msg: e.message }); return false; }
  if (discount > 0) {
    try { await Store.addMedicalEvent({ bill_id: b.id, kind: "discount", on_date: day, amount: discount }); }   // 不写自动备注：存进数据库的文字会跟着当时的界面语言，家里人看到的语言不一
    catch (e) { await reloadMedical(); err.textContent = t("缴费已记下，折扣没记上：{msg}。可以在账单里点「不用付了 / 减免」补记。", { msg: e.message }); return false; }
  }
  await reloadMedical();
  toast(discount > 0 ? t("已记下：付了 {a}，省了 {s}（{p}%）", { a: mny(pay, b.currency), s: mny(discount, b.currency), p: pct }) : t("已记一笔缴费"));
  go(detailHref(b.id), { replace: true }); return true;
}
export async function deleteMedEvent(id) { await Store.deleteMedicalEvent(id); await reloadMedical(); toast(t("已删除这条记录")); }
