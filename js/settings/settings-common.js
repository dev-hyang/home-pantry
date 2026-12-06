/* 设置各部分共用的小件。从 views.js 抽出来，各部分依赖这里。 */
import { amOwner } from "./members.js";
import { esc, fmtShort } from "../core/util.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";

/** 当前用户是否家主（household_members.role = owner） */
export const isOwner = () => amOwner();
/** 邀请码有效期的一句话（家主看得到到期时间；没执行迁移 049 时没有这个字段 = 不显示） */
export const inviteLine = () => {
  const exp = state.household?.invite_expires_at; if (!exp) return "";
  const ms = new Date(exp).getTime() - Date.now();
  return ms <= 0 ? `<b style="color:var(--out)">${t("邀请码已过期")}</b>` : t("有效期至 {d}（还有 {n} 天）", { d: fmtShort(exp), n: Math.max(1, Math.ceil(ms / 864e5)) });
};
/** 家主：等批准的加入申请 */
export function pendingList() {   // 批准时可以同时：关联名册里的某位成员、开财务权限（迁移 105：申请人加入时留的话 / 勾选的「想要财务权限」也显示在这里）
  const p = state.pendingMembers || []; if (!isOwner() || !p.length) return "";
  const people = (state.people || []).filter((x) => (x.kind || "adult") === "adult"), opts = people.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("");
  const row = (m) => `<li class="pend-row"><div class="grow"><b>${esc(m.display_name)}</b>${m.joined_at ? `<small class="muted">${t("{d} 申请", { d: fmtShort(m.joined_at) })}</small>` : ""}${m.join_note ? `<small class="muted">💬 ${esc(m.join_note)}</small>` : ""}${m.finance_requested_at ? `<small><span class="ui-badge">💰 ${t("想要财务权限")}</span></small>` : ""}
      <div class="pend-opts"><label>${t("他是名册里的谁")}<select data-appr-person="${m.user_id}"><option value="">${t("稍后再关联")}</option>${opts}</select></label><label class="check-inline"><input type="checkbox" data-appr-fin="${m.user_id}" ${m.finance_requested_at ? "checked" : ""}><span>${t("同时开财务权限")}</span></label></div></div>
      <span class="head-acts"><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-action="member-approve" data-id="${m.user_id}">${t("批准")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="member-reject" data-id="${m.user_id}">${t("拒绝")}</button></span></li>`;
  return `<div class="panel pend-panel"><h3 style="font-size:15px;margin:0 0 6px">${t("等你批准（{n}）", { n: p.length })}</h3>
    <p class="muted small" style="margin:0 0 8px">${t("认识这个人再批准：批准后对方能看到家里的数据（对账单、收入、预算除外，要另外开财务权限）。不认识就拒绝，并重新生成邀请码。")}</p>
    <ul class="member-list">${p.map(row).join("")}</ul></div>`;
}
/** 姐妹站点：设置里只放一个入口，点进去是「我的 → 姐妹站点」页（homeworks / sideworks 两组链接） */
export function sisterAppsPanel() {
  return `<div class="panel"><div class="kv"><div><b>${t("姐妹站点")}</b><div class="muted">${t("homeworks 和 sideworks 里的其他站点")}</div></div>
    <a class="ui-btn" data-size="sm" href="${href("me", "sites")}">${t("打开")}</a></div></div>`;
}
