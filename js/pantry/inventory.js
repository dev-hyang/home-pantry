import { esc, num } from "../core/util.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { orderedCats } from "./inventory-sync-common.js";
import { groupedCats, matchItem } from "./inventory-match.js";
import { groupedMultiOptions, groupSummary as locSummary } from "./multi-groups.js";
import { locKey, locRoom, placeText, placeTextMain, visibleLocation } from "../core/place-text.js";
import { ADDED_RANGES, addedActive, addedLabel } from "./stocked.js";

/* ── 库存 ──
 * 宽屏（电脑 / iPad）：分类芯片导航 + 全部分组列表。
 * 手机：先看分类方块仪表盘（图标、件数、状态标：红圈 ! 缺货、黄三角 ! 少货或临期、绿圈 ✓ 充足），点一块进该分类；方块顺序可自己调，保存在本机。 */
export const isPhone = () => window.matchMedia("(max-width: 640px)").matches || document.documentElement.classList.contains("force-phone");
export const grpName = (g) => `${g.icon} ${t(g.name)}`;
export { orderedCats } from "./inventory-sync-common.js";
export { catFormHtml, moveCat } from "./inventory-sync.js";
export { groupedCats, matchItem } from "./inventory-match.js";
/** 手机：进了分类后的「大类」下拉，按组分 optgroup */
export function catSelOpts(space, curId) {
  const o = (c) => `<option value="${esc(c.id)}" ${c.id === curId ? "selected" : ""}>${c.icon} ${esc(t(c.name))}</option>`, grps = groupedCats(space);
  return grps.length < 2 ? grps.flatMap((e) => e.cats).map(o).join("") : grps.map((e) => `<optgroup label="${esc(t(e.g.name))}">${e.cats.map(o).join("")}</optgroup>`).join("");
}
/** 电脑：分类芯片一行，每组前面一个小标签（食品杂货 · 日用个护…）；只有一组时不加 */
export function chipGroups(space, chip) {
  const grps = groupedCats(space), one = (c) => chip(c.id, `${c.icon} ${t(c.name)}`);
  return grps.length < 2 ? grps.flatMap((e) => e.cats).map(one).join("") : grps.map((e) => `<span class="chip-grp" aria-hidden="true">${esc(t(e.g.name))}</span>${e.cats.map(one).join("")}`).join("");
}
/** 分类状态：out 有缺货 > warn 有少货 / 即将告罄 / 临期 > ok 都充足 > none 没东西 */
export function catStatus(items) {
  const out = items.filter((x) => x.status === "out").length;
  const warn = items.filter((x) => x.status === "low" || x.status === "soon" || x.exp).length;
  return { out, warn, kind: !items.length ? "none" : out ? "out" : warn ? "warn" : "ok" };
}
/** 状态徽标：红「! 1 缺货」、琥珀「! 3 少货」、绿「✓ 充足」、灰「空」（徽标 .badge + 语气 b-* + 左侧小圆图标 .b-ic） */
const stPill = (s, items) => {
  if (!items.length) return `<span class="ui-badge b-none">${t("空")}</span>`;
  if (s.kind === "out") return `<span class="ui-badge b-out"><i class="b-ic" data-g="!" aria-hidden="true"></i>${t("{n} 缺货", { n: s.out })}${s.warn ? ` · ${t("{n} 少货", { n: s.warn })}` : ""}</span>`;
  if (s.kind === "warn") return `<span class="ui-badge b-low"><i class="b-ic" data-g="!" aria-hidden="true"></i>${t("{n} 少货 / 临期", { n: s.warn })}</span>`;
  return `<span class="ui-badge b-ok"><i class="b-ic" data-g="✓" aria-hidden="true"></i>${t("充足")}</span>`;
};
/** 搜索 / 状态 / 位置筛选是否生效（分类另算） */
const filterActive = (f) => !!f.q.trim() || f.status !== "all" || !!f.locs?.length || addedActive(f);
/** 位置筛选下拉：只列这个空间里实际用到的位置，按房间分组 */
/** 库存范围下拉：全部组别（物品视图默认）/ 日常消耗品 / 汽车房屋消耗品 / 家居耐用品；只有一种可选时不显示。换范围 = 换地址（?space=house、/pantry/gear），见 change.js 的 invSpaceSel */
export function spaceFilter(space, { all = false } = {}) {   // all：物品视图多一项「全部组别」（默认）
  const opts = [...(all ? [["all", "全部组别"]] : []), ["pantry", "日常消耗品"], ...(state.houseEnabled ? [["house", "汽车房屋消耗品"]] : []), ...(state.gearEnabled ? [["gear", "家居耐用品"]] : [])];
  if (opts.filter(([v]) => v !== "all").length < 2) return "";
  return `<select id="invSpaceSel" aria-label="${t("库存范围")}">${opts.map(([v, l]) => `<option value="${v}" ${space === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select>`;
}
export function locationFilter(mine, f) {
  // 按物品现在的位置（place_id，改名会跟着变）收集；旧数据没有 place_id 的才用存着的文字。选项值是 locKey（稳定键），显示的是现在的名字
  const byKey = new Map();
  for (const x of mine) { const k = locKey(x), r = visibleLocation(x) && locRoom(x); if (k && r && !byKey.has(k)) byKey.set(k, { key: k, label: placeTextMain(x), ...r }); }
  if (!byKey.size) return "";
  // 按房间分组：房间下有具体点位时多一个「全部 房间」分组头，点它 = 这个房间的位置全选（多选，见 multi-groups.js）；房间本身（没指到点位）叫「未指定」
  const byRoom = new Map();
  for (const e of [...byKey.values()].sort((a, b) => a.label.localeCompare(b.label, "zh"))) (byRoom.get(e.room) || byRoom.set(e.room, []).get(e.room)).push(e);
  const groups = [...byRoom].map(([room, es]) => { const deep = es.some((e) => !e.isRoom);
    return { id: room, head: t("全部「{g}」", { g: room }), force: deep, items: es.map((e) => (e.isRoom && deep ? { value: e.key, label: t("未指定"), short: `${e.label} · ${t("未指定")}` } : { value: e.key, label: e.label, short: e.label })) }; });
  return `<select multiple id="invLoc" data-ms-label="" data-search data-empty="${esc(t("全部位置"))}" data-summary="${esc(locSummary(groups, f.locs))}" aria-label="${t("按位置筛选")}">${groupedMultiOptions(groups, new Set(f.locs))}</select>`;
}
/** 入库时间筛选：不限 / 近 7·30·90 天 / 自选日期；选了范围后多一个「新物品 / 补货入库」下拉（口径见 stocked.js）。
 *  补货入库只读最近 90 天的库存记录，所以自选日期里更早的只看得到「新物品」 */
export function addedFilter(f) {
  const opt = (v, l, cur) => `<option value="${v}" ${cur === v ? "selected" : ""}>${t(l)}</option>`, on = addedActive(f);
  const dt = (which, v) => `<label class="tb-field"><span>${t(which === "from" ? "从" : "到")}</span><input type="date" data-inv-ad="${which}" value="${esc(v || "")}" aria-label="${esc(t(which === "from" ? "从哪天" : "到哪天"))}"></label>`;
  return `<select id="invAdded"${f.added === "c" && on ? ` data-chip="${esc(addedLabel(f))}"` : ""} aria-label="${t("入库时间")}">${opt("all", "入库时间：不限", f.added || "all")}${ADDED_RANGES.map((d) => `<option value="${d}" ${f.added === d ? "selected" : ""}>${t("近 {d} 天入库", { d })}</option>`).join("")}${opt("c", "自选日期…", f.added)}</select>`
    + (f.added === "c" ? `<div class="tb-dates">${dt("from", f.addFrom)}${dt("to", f.addTo)}</div>` : "")
    + (on ? `<select id="invAddKind" aria-label="${t("入库类型")}">${opt("all", "新物品或补货", f.addKind || "all")}${opt("new", "只看新物品", f.addKind)}${opt("restock", "只看补货入库", f.addKind)}</select>` : "");
}
/** 筛选了入库时间时，列表顶上一行说明口径和件数（方便核对概览卡片上的数字） */
export function addedRule(f, n) {
  if (!addedActive(f)) return "";
  const how = f.addKind === "new" ? t("新物品：第一次建进库存") : f.addKind === "restock" ? t("补货入库：点 +、录入购物、购物车买到") : t("新物品，或补货入库（点 +、录入购物、购物车买到）");
  return `<p class="inv-rule muted" role="status"><b>${addedLabel(f)} · ${t("{n} 件", { n })}</b><span>${how}</span></p>`;
}
/** 手机上的分类仪表盘（参考 iOS 提醒事项 / 常见记账 App 的卡片）：顶部一条汇总，下面每个分类一张卡。
 * 有搜索 / 状态 / 位置筛选时：每张卡只数符合的物品，没有符合的卡变淡；点卡进入该分类，筛选条件保留。 */
export function catDashboard(space, all0) {
  const f = state.filter, filtering = filterActive(f);
  const mine = filtering ? all0.filter((x) => matchItem(x, f, { withCat: false })) : all0;
  const sorting = !filtering && !!state.catSort, cats = orderedCats(space), gear = space === "gear";
  if (filtering) {
    const tiles = cats.map((c) => {
      const items = mine.filter((x) => x.category === c.id), s = gear ? { kind: items.length ? "ok" : "none", out: 0, warn: 0 } : catStatus(items);
      const body = `<span class="tile-top"><span class="tile-ico" style="--cat:${c.color}" aria-hidden="true">${c.icon}</span><b class="tile-count">${items.length}</b></span>
        <span class="tile-name">${esc(t(c.name))}</span>${items.length ? `<span class="ui-badge b-none">${esc(items.slice(0, 3).map((x) => x.name).join(" · "))}${items.length > 3 ? " …" : ""}</span>` : `<span class="ui-badge b-none">${t("无")}</span>`}`;
      return `<button type="button" class="tile st-${s.kind} ${items.length ? "is-hit" : "is-dim"}" data-action="cat" data-cat="${c.id}" ${items.length ? "" : "disabled"}>${body}</button>`;
    }).join("");
    return `<div class="dash-sum"><div class="sum-main"><b>${mine.length}</b><span>${t("件符合")}</span><small>${mine.length ? t("点格子进入分类，筛选条件会保留") : t("换个关键词或筛选试试")}</small></div>
        <button type="button" class="stat" data-action="inv-clear"><b>✕</b><span>${t("清除")}</span></button></div>
      <div class="cat-dash" id="catDash">${tiles}</div>`;
  }
  const all = gear ? null : catStatus(mine), expN = gear ? 0 : mine.filter((x) => x.exp).length, lowN = gear ? 0 : mine.filter((x) => x.status === "low" || x.status === "soon").length;
  const stat = (n, label, status, cls) => `<button type="button" class="stat ${cls}" data-action="goto-status" data-space="${space}" data-status="${status}" ${n ? "" : "disabled"}><b>${n}</b><span>${label}</span></button>`;
  const summary = gear ? `<div class="dash-sum"><div class="sum-main"><b>${mine.length}</b><span>${t("件家居耐用品")}</span></div></div>`
    : `<div class="dash-sum">
        <div class="sum-main"><b>${mine.length}</b><span>${t("件物品")}</span><small>${all.kind === "ok" ? t("库存都充足") : t("{n} 件要补货", { n: all.out + lowN })}</small></div>
        <div class="sum-stats">${stat(all.out, t("缺货"), "out", "s-out")}${stat(lowN, t("少货"), "low", "s-warn")}${stat(expN, t("临期"), "exp", "s-exp")}</div>
      </div>`;
  const tile = (c, i) => {
    const items = mine.filter((x) => x.category === c.id), s = gear ? { kind: items.length ? "ok" : "none", out: 0, warn: 0 } : catStatus(items);
    const count = gear ? items.reduce((a, x) => a + num(x.qty), 0) : items.length;
    const arrows = sorting ? `<span class="tile-sort"><button type="button" data-action="cat-move" data-cat="${c.id}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="${t("往前")}">‹</button><button type="button" data-action="cat-move" data-cat="${c.id}" data-dir="1" ${i === cats.length - 1 ? "disabled" : ""} aria-label="${t("往后")}">›</button></span>` : "";
    // 排序模式下卡片里有 ‹ › 按钮，按钮不能嵌套按钮，所以这时卡片用 div
    const body = `<span class="tile-top"><span class="tile-ico" style="--cat:${c.color}" aria-hidden="true">${c.icon}</span><b class="tile-count">${count}</b></span>
      <span class="tile-name">${esc(t(c.name))}</span>
      ${gear ? (items.length ? `<span class="ui-badge b-none">${t("{n} 种", { n: items.length })}</span>` : `<span class="ui-badge b-none">${t("空")}</span>`) : stPill(s, items)}${arrows}`;
    const cls = `tile st-${s.kind} ${items.length ? "" : "is-empty"}`;
    return sorting ? `<div class="${cls} is-sorting">${body}</div>` : `<button type="button" class="${cls}" data-action="cat" data-cat="${c.id}">${body}</button>`;
  };
  // 不排序时按花费二级分组，每组一行小标题（排序模式是一整列，好挪位置）
  const grps = sorting ? [] : groupedCats(space, cats);
  const tiles = sorting || grps.length < 2 ? cats.map(tile).join("")
    : grps.map((e) => `<h4 class="cat-grp-h">${esc(grpName(e.g))}</h4>${e.cats.map((c) => tile(c, cats.indexOf(c))).join("")}`).join("");
  const addTile = sorting ? "" : `<button type="button" class="tile tile-add" data-action="cat-new" data-space="${space}"><span class="tile-top"><span class="tile-ico" style="--cat:#8a948f" aria-hidden="true">＋</span></span><span class="tile-name">${t("新分类")}</span><span class="ui-badge b-none">${t("自定义")}</span></button>`;
  return `${summary}<div class="cat-dash" id="catDash">${tiles}${addTile}</div>
    <p class="muted dash-foot"><button type="button" class="link-name" data-action="cat-sort">${sorting ? t("完成排序") : t("调整顺序")}</button></p>`;
}
