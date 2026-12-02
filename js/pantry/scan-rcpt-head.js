/* 录入确认页：每张小票的标题行（可折叠）+「已核对」状态。只在读到多张小票 / 多个订单时出现。
 * 「已核对」是用户点「核对完了」才算：打开、滚动、改过某个字段都不能证明整张看完了（JSON 导入的订单大多不用改），所以不靠猜。
 * 状态存在 sc.result.receipts[i] 上：collapsed / reviewed；重画时按它们画。 */
import { t } from "../core/i18n.js";
import { esc, fmtShort, num } from "../core/util.js";
import { sc } from "./scan-common.js";

const MANY = 3;   // 超过这么多张：除第一张外默认折起来，标题行上的合计和状态足够先扫一遍

/** 默认折叠状态（第一次画的时候定，之后跟着用户走） */
export function initCollapsed(R) {
  const fold = R.receipts.length > MANY;
  R.receipts.forEach((r, i) => { if (r.collapsed === undefined) r.collapsed = fold && i > 0; });
}

/** 这张小票现在是什么状态：不录入 / 已录入过 / 已核对 / 未核对 */
export function rcptState(r) {
  if (!r.include) return { tone: "neutral", text: "不录入" };
  if (r.refDup && !r.refForce) return { tone: "caution", text: "已录入过" };
  return r.reviewed ? { tone: "ok", text: "已核对 ✓" } : { tone: "warn", text: "未核对" };
}

const sumOf = (r) => r.rows.filter((x) => x.include).reduce((s, x) => s + num(x.amount, 0), 0);

/** 标题行：勾选框（是否录入这张）+ 可点的标题区（展开 / 折叠）+ 状态标签 */
export function rcptHeadHtml(r, ri) {
  const st = rcptState(r), n = r.rows.filter((x) => x.include && !x.fee).length, sub = [r.store, r.date ? fmtShort(r.date) : ""].filter(Boolean).map(esc).join(" · ");
  return `<div class="rcpt-head${r.include ? "" : " is-off"}">
      <label class="check-inline rcpt-inc"><input type="checkbox" name="rinc" ${r.include ? "checked" : ""} aria-label="${esc(t("录入这张小票"))}"></label>
      <button type="button" class="rcpt-toggle" data-action="scan-rcpt-toggle" data-r="${ri}" aria-expanded="${!r.collapsed}">
        <span class="rcpt-title"><b>🧾 ${t("第 {n} 张小票", { n: ri + 1 })}</b>${sub ? `<small>${sub}</small>` : ""}</span>
        <span class="rcpt-sum">${n === 1 ? t("1 项") : t("{n} 项", { n })} · ${Units.money(sumOf(r))}</span>
        <span class="ui-badge" data-tone="${st.tone}">${esc(t(st.text))}</span>
        <span class="ui-chev" data-dir="down" aria-hidden="true">${r.collapsed ? "▾" : "▴"}</span>
      </button>
    </div>`;
}

/** 小票底部：核对完了（标记并收起）/ 改回待核对 */
export function rcptDoneHtml(r, ri) {
  return `<div class="ui-acts rcpt-done"><button type="button" class="ui-btn" data-tone="${r.reviewed ? "ghost" : "soft"}" data-action="scan-rcpt-done" data-r="${ri}">${r.reviewed ? t("改回未核对") : `✓ ${t("核对完了，收起")}`}</button></div>`;
}

/** 表单上方：已核对几张 + 全部展开 / 折叠 */
export function rcptToolbarHtml(R) {
  const on = R.receipts.filter((r) => r.include && !(r.refDup && !r.refForce)), done = on.filter((r) => r.reviewed).length;
  return `<div class="rcpt-bar"><span class="muted" role="status">${t("已核对 {a} / {b} 张", { a: done, b: on.length })}</span>
    <span class="rcpt-bar-btns"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="scan-rcpt-all" data-mode="open">${t("全部展开")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="scan-rcpt-all" data-mode="close">${t("全部折叠")}</button></span></div>`;
}

/** 点击：toggle / done / all。sync = 先把表单里改过的值存回 sc.result，再改状态、重画 */
export function rcptAction(action, el, sync, repaint) {
  const R = sc.result; if (!R) return;
  sync();
  const ri = +el.dataset.r, r = R.receipts[ri];
  if (action === "scan-rcpt-all") R.receipts.forEach((x) => { x.collapsed = el.dataset.mode === "close"; });
  else if (r && action === "scan-rcpt-toggle") r.collapsed = !r.collapsed;
  else if (r && action === "scan-rcpt-done") { r.reviewed = !r.reviewed; r.collapsed = r.reviewed; }
  repaint();
  if (action === "scan-rcpt-done" && r?.reviewed) document.querySelector(`.scan-rcpt[data-r="${ri + 1}"]`)?.scrollIntoView({ block: "start" });   // 核对完一张，下一张接着看
}
