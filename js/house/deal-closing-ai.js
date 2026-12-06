/* Closing statement 页：用结算单照片 / 截图自动填（可选；不想用就一行一行手填）。
 * 流程：选图 → 发给你在设置里选的 AI 服务商（不保存）→ 读出卖方那一栏每一行和单据合计 → 先给你核对（可取消勾选、改金额；已经录过的默认不勾）→ 点「加进去」才写入。
 * 对方（买方）那一栏默认不记，勾上才作为历史参考记下。AI 只读行和合计，去向由程序按描述猜，页面上可以再改。不存姓名 / 地址 / 号码；图片不保存。 */
import { numAttrs } from "../core/ui-num.js";
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { aiReady, askText, visionCapable } from "../core/ai.js";
import { aiSettings, providerOf } from "../core/ai-common.js";
import { SYSTEM, compressImage, parseJson } from "../core/autofill-common.js";
import { Store } from "../core/store.js";
import { render } from "../app/render.js";
import { closingOf, closingUi, reloadClosing } from "./closing-data.js";
import { PROMPT, checkTotals, dupOf, tidy } from "./closing-ai-lib.js";
import { SECTIONS, guessBucket } from "./closing-lib.js";

const money = (n) => Units.money(n);
const SEC_NAME = Object.fromEntries(SECTIONS);

/** 页面顶上的「自动填」条；有识别结果等核对时换成核对面板 */
export function closingAiBlock(deal) {
  if (closingUi.ai?.id === deal.id) return reviewPanel(deal);
  const pr = providerOf(aiSettings().provider), off = !aiReady() ? t("先在 设置 → AI 助手 填一个 key（推荐 Gemini，有免费额度）") : !visionCapable(pr) ? t("当前的 {p} 不能读图片，换成 Gemini 才能用", { p: t(pr.name) }) : "";
  return `<div class="af-bar" data-af="closing-stmt"><label class="ui-btn af-btn ${off ? "is-off" : ""}" data-size="sm"><input type="file" accept="image/*" multiple data-closing-ai="${esc(deal.id)}" ${off ? "disabled" : ""}><span>📷 ${t("用结算单照片自动填（可选）")}</span></label>
    <span class="muted af-hint">${off ? `${esc(off)} · <a href="#/me/settings?sec=ai">${t("去设置")}</a>` : t("拍 / 截图成交结算单的每一页。不想用也行，下面可以一行一行手填。图片发给你选的 AI 服务商，不保存；识别结果先给你核对，再加进去。")}</span>
    <div class="af-status" role="status" aria-live="polite"></div></div>`;
}

/** 一行：卖方行有勾选（会进 ⑥ 和对账，要你确认）；买方行没有勾选，直接记下作为历史参考（同栏同描述同金额已经录过的自动跳过） */
function lineRow(r, i, kind, dup) {
  const d = dup ? dupOf(r, dup) : null, buyer = kind === "buyer", skip = buyer && d?.strong, on = !d;
  const note = !d ? "" : buyer ? (d.strong ? `<small class="tax-dup">${t("已经录过，不重复添加")}</small>` : "")
    : `<small class="tax-dup ${d.strong ? "is-strong" : ""}">${t(d.strong ? "已经录过「{x}」；默认不添加" : "金额相同：已有「{x}」；默认不添加，不是同一笔就勾上", { x: `${esc(d.row.label)} ${money(d.row.amount)}` })}</small>`;
  const label = `${esc(r.desc)}${r.direction === "credit" ? ` <small class="ui-badge b-ok">${t("贷方")}</small>` : ""}<small class="muted"> · ${esc(t(SEC_NAME[r.section] || ""))}</small>${note}`;
  return `<li class="tax-cd-row" ${buyer ? `data-cs-buyer data-i="${i}" ${skip ? "data-cs-skip" : ""}` : ""}>${buyer ? `<span>${label}</span>` : `<label class="check-inline"><input type="checkbox" data-cs="${kind}" data-i="${i}" ${on ? "checked" : ""}><span>${label}</span></label>`}
    <input ${numAttrs("money")} value="${r.amount}" data-cs-amt="${kind}:${i}" aria-label="${esc(t("金额"))}" ${skip ? "disabled" : ""}></li>`;
}
function reviewPanel(deal) {
  const d = closingUi.ai.data, { items, head } = closingOf(deal), tot = d.totals, hasTot = Object.values(tot).some((v) => v != null);
  const diff = d.sale_price != null && deal.price != null && Math.abs(d.sale_price - deal.price) > 0.005, warn = checkTotals(d);
  const WARN = { debits: "读到的卖方借方合计 {a} 和读到的各行相加 {b} 不一样：可能读成了最下面的 TOTALS 行（已加上 Balance Due），请对照 Subtotals 那一行。", credits: "读到的卖方贷方合计 {a} 和「成交价 + 贷方各行」{b} 不一样，请对照单据。", cash: "读到的到手现金 {a} 和按各行算出的 {b} 不一样，可能少读了几行，请对照单据。" };
  const warns = warn.length ? `<div class="form-error" role="alert">${warn.map((w) => `<p>⚠ ${t(WARN[w.k], { a: money(w.printed), b: money(w.lines) })}</p>`).join("")}<p>${t("下面「同时填入单据上的合计」默认没勾；确认合计没读错再勾上。")}</p></div>` : "";
  return `<section class="tax-step tax-cd-review" data-cs-panel="${esc(deal.id)}"><h4>📋 ${t("AI 读到的（请核对）")}</h4>
    <p class="muted tax-wrap">${d.closing_date ? t("成交日 {d}", { d: d.closing_date }) : t("没读到成交日")}${d.sale_price != null ? ` · ${t("成交价 {a}", { a: money(d.sale_price) })}` : ""}${diff ? ` <span class="form-error">${t("和交易里的合同成交价 {a} 不一样，请核对", { a: money(deal.price) })}</span>` : ""}</p>
    <h5>${t("卖方这一栏")}</h5>${d.seller.length ? `<ul class="tax-cd-list">${d.seller.map((r, i) => lineRow(r, i, "seller", items)).join("")}</ul>` : `<p class="muted">${t("没有读到卖方的行。")}</p>`}
    ${d.buyer.length ? `<h5>${t("对方（买方）这一栏 · {n} 行（历史参考，不进任何计算）", { n: d.buyer.length })}</h5><ul class="tax-cd-list">${d.buyer.map((r, i) => lineRow(r, i, "buyer", items)).join("")}</ul><p class="hint">${t("对方栏的行会一并记下，作为历史参考，不进任何合计和税务计算；已经录过的会跳过。")}</p>` : `<p class="muted">${t("没有读到对方（买方）那一栏的行（单据上没有这一栏，或看不清）。")}</p>`}
    ${warns}${hasTot ? `<label class="check-inline"><input type="checkbox" data-cs-head ${Object.keys(head).length > 1 || warn.length ? "" : "checked"}><span>${t("同时填入单据上的合计（卖方：借方 {a} · 贷方 {b} · 到手现金 {c}）", { a: tot.seller_debits != null ? money(tot.seller_debits) : "—", b: tot.seller_credits != null ? money(tot.seller_credits) : "—", c: tot.cash_to_seller != null ? money(tot.cash_to_seller) : "—" })}${tot.buyer_debits != null || tot.buyer_credits != null || tot.buyer_cash != null ? ` ${t("；买方：借方 {a} · 贷方 {b} · 应付 {c}", { a: tot.buyer_debits != null ? money(tot.buyer_debits) : "—", b: tot.buyer_credits != null ? money(tot.buyer_credits) : "—", c: tot.buyer_cash != null ? money(tot.buyer_cash) : "—" })}` : ""}</span></label>` : ""}
    <div class="ui-acts tax-item-actions"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-cs-discard>${t("放弃")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-cs-apply="${esc(deal.id)}">${t("加进去")}</button></div>
    <p class="hint">${t("AI 只是建议：金额和去向请对着结算单核对（去向加进去后还能改）。卖方行取消勾选的不会加。")}</p></section>`;
}

async function run(input) {
  const id = input.dataset.closingAi, bar = input.closest(".af-bar"), files = [...input.files].slice(0, 6); input.value = "";
  if (!bar || !files.length) return;
  if (!window.confirm(t("成交结算单会发给你在设置里选的 AI 服务商来识别（含金额和公司名，不会保存）。要发送吗？"))) return;
  const status = bar.querySelector(".af-status"), say = (m, err = false) => { status.textContent = m; status.className = `af-status ${err ? "form-error" : ""}`; };
  say(t("正在识别…（几十秒）")); bar.classList.add("is-busy");
  try {
    const images = []; for (const f of files) images.push(await compressImage(f));
    const d = tidy(parseJson(await askText(SYSTEM, PROMPT, { json: true, images, temperature: 0.1, maxTokens: 3500 })));
    if (!d.seller.length && !d.buyer.length) { say(t("没有识别到费用行。换更清楚的图（每一页都拍）再试，或者手填。"), true); return; }
    closingUi.ai = { id, data: d }; render(false);
  } catch (e) { say(e.message || String(e), true); }
  finally { bar.classList.remove("is-busy"); }
}
async function apply(btn) {
  const deal_id = btn.dataset.csApply, d = closingUi.ai?.data, panel = btn.closest("[data-cs-panel]"); if (!d || !panel) return;
  const picked = (kind) => [...panel.querySelectorAll(`input[data-cs="${kind}"]:checked`)].map((c) => { const r = d[kind][+c.dataset.i], amt = Math.round((Number(panel.querySelector(`[data-cs-amt="${kind}:${c.dataset.i}"]`)?.value) || 0) * 100) / 100; return amt > 0 ? { ...r, amount: amt } : null; }).filter(Boolean);
  const amtOf = (kind, i) => Math.round((Number(panel.querySelector(`[data-cs-amt="${kind}:${i}"]`)?.value) || 0) * 100) / 100;
  const buyerRows = [...panel.querySelectorAll("[data-cs-buyer]:not([data-cs-skip])")].map((li) => { const r = d.buyer[+li.dataset.i], amt = amtOf("buyer", li.dataset.i); return amt > 0 ? { ...r, amount: amt } : null; }).filter(Boolean);
  const rows = [...picked("seller"), ...buyerRows], withHead = panel.querySelector("[data-cs-head]")?.checked, { head, items } = closingOf({ id: deal_id });
  closingUi.ai = null;
  try {
    let sort = Math.max(0, ...items.map((x) => +x.sort || 0));
    for (const r of rows) await Store.saveClosingItem({ deal_id, side: r.side, section: r.section, label: r.desc, amount: r.amount, direction: r.direction, bucket: r.side === "buyer" ? "ref" : guessBucket(r.desc), on_date: null, sort: ++sort, note: null });
    if (withHead) await Store.saveClosingHead(deal_id, { ...head, form_type: d.form_type || head.form_type || null, ...Object.fromEntries(Object.entries(d.totals).filter(([, v]) => v != null)) });
    toast(t("已加进 {n} 行", { n: rows.length }));
  } catch (e) { toast(t("保存失败：{msg}", { msg: e.message })); }
  await reloadClosing();
}
if (typeof document !== "undefined") {
  document.addEventListener("change", (e) => { if (e.target.matches?.("input[data-closing-ai]") && e.target.closest(".closing-page")) run(e.target); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("[data-cs-apply]"), x = e.target.closest?.("[data-cs-discard]");
    if (a && a.closest(".closing-page")) apply(a); else if (x && x.closest(".closing-page")) { closingUi.ai = null; render(false); }
  });
}
