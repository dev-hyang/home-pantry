/* 加入购物车（#/shopping/add）：
 *   首页（购物车右下角的 ＋ 进来）= 一个下拉「要加入的是」（-、已有物品、新物品），选了以后下面出现这一类的加入方式
 *   （扫描 / 从补货清单）和手动填写的表单；?kind=existing|new 记着选了哪个（旧链接 ?form=existing|new 同效）；
 *   ?form=restock = 补货清单页；?mode=photo[&kind=…] = 扫描页。保存后回到购物车。
 * 已有物品：下拉（按分类分组、可输入搜索）选库存里的物品，单位和分类跟着库存走；新物品：写名字，保存时库存里有相同 / 相近的，会问是不是改成加已有物品。 */
import { itemLabel } from "../core/item-names.js";
import { numAttrs } from "../core/ui-num.js";
import { esc } from "../core/util.js";
import { crumbNav } from "../core/hub.js";
import { buyHead } from "../shops/buy-nav.js";
import { href } from "../core/router.js";
import { shopScanHtml } from "./shop-scan.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { categoryOptions } from "./meals-sync.js";
import { alertsOf, openShopFor } from "../core/logic.js";
import { fmt, inSpace } from "../core/util.js";
import { unitSelect } from "../core/unit-pick.js";

const addHref = (q = "") => `${href("shopping", "add")}${q}`;
const listHref = () => href("shopping", "list");
const crumb = (label) => crumbNav([{ href: href("pantry"), label: t("储藏") }, { href: href("shopping"), label: t("采购") }, { href: listHref(), label: t("购物车") }, ...(label ? [{ href: addHref(), label: t("加入购物车"), icon: "＋" }, { label }] : [{ label: t("加入购物车"), icon: "＋" }])]);

/** 库存物品下拉：按分类分组；value = 物品 id，data-unit / data-cat 给表单自动填 */
export function itemPickOptions() {
  const cats = window.CATEGORIES || [], by = new Map();
  for (const i of state.items) (by.get(i.category) || by.set(i.category, []).get(i.category)).push(i);
  const opt = (i) => `<option value="${esc(i.id)}" data-unit="${esc(i.unit || "")}" data-cat="${esc(i.category || "other")}">${esc(itemLabel(i))}</option>`;
  const known = cats.filter((c) => by.has(c.id)).map((c) => `<optgroup label="${esc(`${c.icon} ${t(c.name)}`)}">${by.get(c.id).sort((a, b) => a.name.localeCompare(b.name)).map(opt).join("")}</optgroup>`);
  const rest = state.items.filter((i) => !cats.some((c) => c.id === i.category));
  return `<option value="">${t("请选择库存里的物品…")}</option>${known.join("")}${rest.length ? `<optgroup label="${esc(t("其他"))}">${rest.map(opt).join("")}</optgroup>` : ""}`;
}


/** 手动填写的表单（已有物品 = 下拉选库存；新物品 = 写名字）；取消回购物车，保存由 submit.js 处理 */
function manualForm(kind) {
  const ex = kind === "existing";
  return `<form class="panel shop-add-form" id="shopForm" data-kind="${kind}" aria-label="${esc(t("手动添加采购项"))}">
      ${ex ? `<label class="full">${t("要买什么（库存里的物品）")}<select name="item_id" data-search required>${itemPickOptions()}</select></label>`
        : `<label class="full">${t("要买什么")}<input name="name" required maxlength="60" placeholder="${esc(t("例如：鸡蛋、牛奶、洗洁精"))}" autocomplete="off"></label>`}
      <label>${t("数量")}<input name="quantity" ${numAttrs("money", { min: 0.1, step: 0.1 })} value="1"></label>
      <label>${t("单位")}<input name="unit" list="unitList" placeholder="${esc(ex ? t("跟着库存") : t("不填自动选"))}" maxlength="10" ${ex ? "readonly" : ""}></label>
      <label>${t("分类")}<select name="category" ${ex ? "disabled" : ""}><option value="">${ex ? t("跟着库存") : t("自动分类")}</option>${categoryOptions()}</select></label>
      <label>${t("预估金额")}<input name="estimate" ${numAttrs("money")} placeholder="${esc(t("可不填，用来做预算提示"))}"></label>
      <div class="ui-acts full"><a class="ui-btn" data-tone="ghost" href="${listHref()}">${t("取消")}</a><button class="ui-btn" data-tone="primary" type="submit">${t("保存")}</button></div>
      <p class="muted full shop-add-tip">${ex ? t("单位和分类按库存里的物品填好；买到后自动加回库存。") : t("保存时如果库存里已有相同或相近的物品，会问你要不要改成加已有物品。")}</p>
    </form>`;
}

/** 加入购物车首页：先选「已有物品 / 新物品」，再按选择出现加入方式和表单 */
function chooserPage(kind) {
  const opt = (v, l) => `<option value="${v}" ${kind === v ? "selected" : ""}>${esc(l)}</option>`;
  const how = kind === "existing" ? [[`📷 ${t("扫描加入")}`, addHref("?mode=photo&kind=existing")], [`🔔 ${t("从补货清单加入")}`, addHref("?form=restock")]]
    : kind === "new" ? [[`📷 ${t("扫描加入")}`, addHref("?mode=photo&kind=new")]] : [];
  return `<section class="section shop-add-page form-page">
    ${buyHead("add")}
    <div class="panel shop-add-pick">
      <label class="full">${t("要加入的是")}
        <select id="shopKind" name="kind" data-nosearch>${opt("", "-")}${opt("existing", t("已有物品"))}${opt("new", t("新物品"))}</select></label>
      <p class="muted shop-add-tip">${kind === "existing" ? t("库存里有的，快用完了补一份。") : kind === "new" ? t("库存里还没有；买到后会新建物品。") : t("先选加入的是库存里已有的物品，还是新物品。")}</p>
      ${how.length ? `<div class="add-methods" role="group" aria-label="${esc(t("加入方式"))}">${how.map(([label, h]) => `<a class="ui-btn" data-tone="soft" href="${esc(h)}">${label}</a>`).join("")}</div>` : ""}
    </div>
    ${kind ? manualForm(kind) : ""}
  </section>`;
}

/** 补货清单页：state.shopPick（别处点「全部加入购物车」带来的）或默认的补货提醒；已经在购物车里的不列 */
export function restockCandidates() {
  const ids = state.shopPick, pool = ids ? state.enriched.filter((x) => ids.includes(x.id)) : alertsOf(state.enriched.filter(inSpace("pantry")));
  return pool.filter((it) => it && !openShopFor(it.id));
}
function restockPage() {
  const list = restockCandidates();
  const row = (it) => `<li class="rs-pick-row" data-id="${esc(it.id)}"><label class="check-inline"><input type="checkbox" name="inc" checked aria-label="${esc(t("加入 {name}", { name: it.name }))}"><span class="rp-name">${esc(it.name)}</span></label>
      <input ${numAttrs("qty")} name="qty" value="${esc(fmt(Math.max(1, Math.round(Number(it.dsuggest) || 1))))}" aria-label="${esc(t("{name} 数量", { name: it.name }))}">
      ${unitSelect(`name="unit" aria-label="${esc(t("{name} 单位", { name: it.name }))}"`, it.du || it.unit || "个")}</li>`;
  return `<section class="section shop-add-page form-page">${crumb(t("从补货清单加入"))}
    <form class="panel restock-form" id="restockForm" aria-label="${esc(t("从补货清单加入"))}">
      <h3 style="margin:0 0 4px">${t("从补货清单加入购物车")}</h3>
      <p class="muted">${list.length ? t("确认每样要买多少、单位；不要的取消勾选。") : t("现在没有需要补货的东西，或都已经在购物车里了。")}</p>
      <ul class="rs-pick-list">${list.map(row).join("")}</ul>
      <div class="ui-acts"><a class="ui-btn" data-tone="ghost" href="${addHref()}">${t("取消")}</a><button class="ui-btn" data-tone="primary" type="submit" ${list.length ? "" : "disabled"}>${t("加入购物车")}</button></div>
    </form></section>`;
}

function scanPage(kind) {
  const label = kind === "new" ? t("扫描 · 新物品") : kind === "existing" ? t("扫描 · 已有物品") : t("扫描");
  return `<section class="section shop-add-page">${crumb(label)}${shopScanHtml()}<datalist id="itemNames">${state.items.map((i) => `<option value="${esc(i.name)}">`).join("")}</datalist></section>`;
}

export function viewShopAdd() {
  const q = state.route?.q, form = q?.get("form"), kind = q?.get("kind") || form;
  if (form === "restock") return restockPage();
  if (q?.get("mode") === "photo") return scanPage(q.get("kind"));
  return chooserPage(kind === "existing" || kind === "new" ? kind : "");
}
