/* 一次性账单表单：电话 / 付款网址两格，以及填了机构、担保人后从以前的账单带出（规则在 bill-carry-lib.js）。
 *   只在新建时带、只填空着的；带出来的值记在 data-auto 上，换了机构 / 担保人会跟着换，自己改过的不动。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { REF_MAX } from "./bill-refs-lib.js";
import { carryFrom } from "./bill-carry-lib.js";

export const contactFields = (v) => `<label>${t("Billing 电话")}<input name="billing_phone" type="tel" maxlength="40" autocomplete="off" value="${esc(v.billing_phone || "")}"></label>
        <label>${t("付款网址")}<input name="pay_url" type="text" inputmode="url" maxlength="300" autocomplete="off" placeholder="https://" value="${esc(v.pay_url || "")}"></label>`;
export const telHref = (p) => `tel:${String(p).replace(/(ext|x|转).*$/i, "").replace(/[^\d+]/g, "")}`;
/** 账单首页 / 沟通页：打电话、去网上付款 */
export function contactLinks(b) {
  const tel = b.billing_phone ? `<a class="ref-copy ref-link" href="${esc(telHref(b.billing_phone))}"><span aria-hidden="true">📞</span><b>${esc(b.billing_phone)}</b></a>` : "";
  const pay = /^https?:\/\//i.test(b.pay_url || "") ? `<a class="ref-copy ref-link" href="${esc(b.pay_url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🌐</span><b>${esc(t("去网上付款"))}</b></a>` : "";
  return tel || pay ? `<div class="ref-chips">${tel}${pay}</div>` : "";
}
/** Account # 下面的提示：这家上次用的号，点一下填上 */
export const accountHint = (provider) => { const a = carryFrom(state.medEnriched, { provider }).account; return a ? `${esc(t("这家上次的是"))} <button type="button" class="ref-use" data-acct-use="${esc(a.value)}">${esc(a.value)} · ${esc(t("填上"))}</button>` : ""; };

function setAuto(el, value) {
  if (!el || (el.value.trim() && el.value !== el.dataset.auto)) return;   // 自己填的不动
  el.value = value || ""; el.dataset.auto = value || "";
}
function onPick(e) {
  if (!["provider", "guarantor_id"].includes(e.target.name)) return;
  const f = e.target.closest?.("#medBillForm"); if (!f || f.dataset.id) return;
  const fe = f.elements, gid = fe.guarantor_id?.value, c = carryFrom(state.medEnriched, { provider: fe.provider.value, guarantor_id: gid && !gid.startsWith("__") ? gid : null });
  setAuto(fe.billing_phone, c.billing_phone); setAuto(fe.pay_url, c.pay_url);
  const hint = f.querySelector("[data-acct-hint]"); if (hint) hint.innerHTML = accountHint(fe.provider.value);
  const rows = Array.from({ length: REF_MAX }, (_, i) => i), old = rows.find((i) => fe[`refv_${i}`]?.dataset.auto && fe[`refv_${i}`].value === fe[`refv_${i}`].dataset.auto);
  if (old != null && fe[`refv_${old}`].value !== c.guarantor?.value) { fe[`refv_${old}`].dataset.auto = ""; f.querySelector(`[data-ref-del="${old}"]`).click(); }
  if (!c.guarantor || rows.some((i) => fe[`reft_${i}`]?.value === "guarantor" && fe[`refv_${i}`].value.trim())) return;
  f.dispatchEvent(new CustomEvent("refs-fill", { bubbles: true, detail: [c.guarantor] }));
  const at = rows.find((i) => fe[`refv_${i}`]?.value === c.guarantor.value); if (at != null) fe[`refv_${at}`].dataset.auto = c.guarantor.value;
}
document.addEventListener("input", onPick);
document.addEventListener("change", onPick);
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-acct-use]"), el = b?.closest("form")?.elements.ref_account; if (!el) return;
  e.preventDefault(); el.value = b.dataset.acctUse; el.focus();
});
