/* 一次性账单 · 沟通记录（迁移 137 bills_one_time_events，kind = contact）：
 *   打电话 / 发消息问账单：哪天、找的谁、参考号、结果、哪天再跟进；没有金额，不影响余额、不进花费。
 *   独立页 ?adj=contact（新记）、?adj=<id>（编辑，可勾「已跟进」）；行在账单首页「调整与沟通记录」里，和调整记录按日期排在一起；
 *   跟进日到了（或过了）还没勾「已跟进」：提醒里出现一条（medical.js 的 followUpAlerts），可以直接点「已跟进」。 */
import { Store } from "../core/store.js";
import { $, esc, fmtDate, toast, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { go } from "../core/router.js";
import { detailHref } from "./medical.js";
import { reloadMedical } from "./medical-data.js";
import { contactLinks } from "./bill-carry.js";
import { refChips } from "./bill-refs.js";
import { payBody, payRowHtml } from "./pay-row-fmt.js";

const d = (x) => esc(x ?? "");
const val = (el) => (el?.value || "").trim() || null;

/** 一条沟通记录的一行：📞 徽标 + 找的谁 / 参考号 + 结果；有跟进日写「哪天跟进」（过了没跟进标红） */
export function contactRow(b, e) {
  const edit = `${detailHref(b.id)}?adj=${encodeURIComponent(e.id)}`, today = todayISO();
  const items = [{ label: t("编辑"), href: edit, first: true }, ...(e.follow_up_on && !e.follow_done ? [{ label: t("已跟进"), action: "med-follow-done", data: { id: e.id } }] : []), { label: t("删除"), action: "med-evt-del", data: { id: e.id }, danger: true }];
  const fu = e.follow_up_on ? (e.follow_done ? `<span class="ui-badge" data-size="sm">${esc(t("已跟进"))}</span>` : `<span class="ui-badge ${e.follow_up_on <= today ? "b-out" : "b-soon"}" data-size="sm">${esc(t("{d} 跟进", { d: fmtDate(e.follow_up_on) }))}</span>`) : "";
  const badge = `<span class="ui-badge">${esc(`📞 ${t("沟通")}`)}</span>`;
  return payRowHtml({ edit, hitTitle: t("编辑"), body: payBody({ date: fmtDate(e.on_date), badge, meta: [e.contact, e.ref ? t("参考号 {ref}", { ref: e.ref }) : null].filter(Boolean).map(esc), note: e.notes ? esc(e.notes) : "" }),
    total: fu, items, lpTitle: fmtDate(e.on_date), swipe: "med-pay", del: { action: "med-evt-del", id: e.id, label: t("删除") }, delLabel: t("删除这条记录") });
}

/** ?adj=contact（新记）或编辑一条沟通记录 */
export function contactPage(b, edit, crumbs) {
  const title = edit ? t("编辑沟通记录") : t("记一次沟通");
  return `<section class="section form-page">${crumbs(title)}
    <form id="medAdjForm" class="panel" novalidate data-bill="${b.id}" data-id="${d(edit?.id)}" data-mode="contact">
      <p class="muted form-lead">${esc(t("打电话、发消息问账单都记一下：以后谁再打，知道上次说到哪了。填了跟进日期，到那天会提醒。"))}</p>
      ${refChips(b)}${contactLinks(b)}
      <div class="form-grid">
        <label>${t("日期")}<input name="on_date" type="date" required value="${d(edit?.on_date || todayISO())}" max="${todayISO()}"></label>
        <label>${t("找的谁（部门 / 名字 / 电话）")}<input name="contact" maxlength="60" value="${d(edit?.contact)}" placeholder="${esc(t("例如：Billing 部门 Maria"))}"></label>
        <label>${t("参考号（对方给的号）")}<input name="ref" maxlength="60" value="${d(edit?.ref)}"></label>
        <label>${t("哪天再跟进")}<input name="follow_up_on" type="date" value="${d(edit?.follow_up_on)}"></label>
        <label class="span-2">${t("说了什么 / 结果")}<textarea name="notes" maxlength="500" rows="3" placeholder="${esc(t("例如：重新提交保险，两周后再查；可以申请 financial assistance；一次付清打 9 折，月底前有效"))}">${d(edit?.notes)}</textarea></label>
        ${edit?.follow_up_on ? `<label class="check-inline span-2"><input type="checkbox" name="follow_done" ${edit.follow_done ? "checked" : ""}><span>${t("已跟进")}</span></label>` : ""}
      </div>
      <p id="medAdjError" class="form-error" role="alert"></p>
      <div class="ui-acts ui-acts-split sticky-actions"><a class="ui-btn" data-tone="ghost" href="${esc(detailHref(b.id))}">${t("取消")}</a><button type="submit" class="ui-btn" data-tone="primary">${edit ? t("保存修改") : t("记下")}</button></div>
    </form></section>`;
}

export async function saveContact(f, b) {
  const fe = f.elements, err = $("#medAdjError");
  const row = { kind: "contact", on_date: fe.on_date.value || todayISO(), contact: val(fe.contact), ref: val(fe.ref), notes: val(fe.notes), follow_up_on: fe.follow_up_on.value || null, follow_done: !!fe.follow_done?.checked };
  if (!row.contact && !row.notes && !row.ref) { err.textContent = t("至少写一下找的谁或说了什么。"); fe.contact.focus(); return false; }
  if (!row.follow_up_on) row.follow_done = false;
  try {
    if (f.dataset.id) await Store.updateMedicalEvent(f.dataset.id, row); else await Store.addMedicalEvent({ ...row, bill_id: b.id });
    await reloadMedical(); toast(f.dataset.id ? t("已保存修改") : row.follow_up_on ? t("已记下，{d} 提醒你跟进", { d: fmtDate(row.follow_up_on) }) : t("已记下"));
    go(detailHref(b.id), { replace: true }); return true;
  } catch (e) { err.textContent = t("保存失败：{msg}", { msg: e.message }); return false; }
}
/** 提醒或行菜单里的「已跟进」 */
export async function markFollowDone(id) {
  await Store.updateMedicalEvent(id, { follow_done: true }); await reloadMedical(); toast(t("已标记跟进过了"));
}
