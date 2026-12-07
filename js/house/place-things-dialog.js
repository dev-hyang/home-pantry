/* 「3 件在用」点开的清单弹窗（2026-12-07.4）：这个房间 / 点位里的物品和设备，搜索 + 类型 / 分类 / 点位筛选 + 排序（默认最近创建在前）+ 分页（每页 5 / 10 / 15）。
 * 每页几条：自己选过就记住（本机 localStorage），没选过按窗口高度 / 宽度算能放几行。物品 / 设备名是链接，点了关掉弹窗进详情。只读，不改任何数据。 */
import { esc, catOf, du, fmt, fmtShort, num } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { href } from "../core/router.js";
import { debounce } from "../core/pager.js";
import { THING_PAGE_SIZES, defaultPageSize, filterThings, pageOf, sortThings, thingsAt } from "../core/place-things.js";
import { placeLabel } from "../core/place-text.js";
import { placePath } from "../core/rooms-logic.js";

const SIZE_KEY = "hmh-place-things-size";
const savedSize = () => { try { const v = +localStorage.getItem(SIZE_KEY); return THING_PAGE_SIZES.includes(v) ? v : 0; } catch { return 0; } };
const saveSize = (n) => { try { localStorage.setItem(SIZE_KEY, String(n)); } catch { /* 忽略 */ } };

const assetType = (id) => window.HOUSE?.assetType?.(id) || null;
/** 分类的显示名：物品 = 分类名；设备 = 设备类型名 */
const catLabel = (r) => (r.kind === "item" ? t(catOf(r.cat).name) : ((lang === "en" && assetType(r.cat)?.en) || t(assetType(r.cat)?.name || "设备")));
const qtyText = (r) => (r.kind === "item" && r.qty != null && r.qty !== "" ? `${fmt(num(r.qty) * (window.Units?.factor?.(r.unit) ?? 1))} ${t(du(r.unit))}` : "");
const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(label)}</option>`;
const sel = (name, label, opts, cur) => `<label class="pt-f"><span>${esc(t(label))}</span><select data-pt="${name}">${opts.map(([v, l]) => opt(v, l, cur)).join("")}</select></label>`;

/** place = 房间或点位 */
export function openPlaceThings(place) {
  const all = thingsAt(place, state), spots = (state.places || []).filter((p) => p.parent_id === place.id).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  const nameOf = (id) => placeLabel((state.places || []).find((p) => p.id === id)).split(" · ").pop();
  const f = { q: "", kind: "", cat: "", spot: "", sort: "new", page: 1, size: savedSize() || defaultPageSize(innerWidth, innerHeight) };
  const cats = [...new Map(all.map((r) => [`${r.kind}:${r.cat}`, [r.cat, catLabel(r)]])).values()].sort((a, b) => a[1].localeCompare(b[1], "zh")), seen = new Set(), catOpts = cats.filter(([v]) => !seen.has(v) && seen.add(v));
  const dlg = document.createElement("dialog"); dlg.className = "ask-dlg pt-dlg"; dlg.setAttribute("aria-labelledby", "ptTitle");
  dlg.innerHTML = `<div class="ask-form"><h3 id="ptTitle">${esc(t("「{name}」里的东西", { name: placePath(place, state.places, lang === "en", (x) => t(x)) }))}</h3>
    <div class="pt-bar"><input type="search" data-pt="q" class="pt-q" placeholder="${esc(t("搜索名称或分类"))}" aria-label="${esc(t("搜索名称或分类"))}">
      <div class="pt-filters">${sel("kind", "类型", [["", t("全部")], ["item", t("物品")], ["asset", t("设备")]], "")}${sel("cat", "分类", [["", t("全部")], ...catOpts], "")}
      ${spots.length ? sel("spot", "点位", [["", t("全部")], ...spots.map((s) => [s.id, nameOf(s.id)])], "") : ""}${sel("sort", "排序", [["new", t("最近创建")], ["old", t("最早创建")], ["name", t("名称")]], "new")}</div></div>
    <div class="pt-body" data-pt-body></div>
    <div class="ui-acts ask-acts"><button type="button" class="ui-btn" data-tone="primary" data-ask="close">${esc(t("关闭窗口"))}</button></div></div>`;
  document.body.appendChild(dlg);
  const body = dlg.querySelector("[data-pt-body]");
  const row = (r) => {
    const link = r.kind === "item" ? href("item", r.id) : href("asset", r.id), meta = [catLabel(r), qtyText(r), r.created ? t("{d} 创建", { d: fmtShort(r.created) }) : "", spots.length ? r.spotIds.map(nameOf).join("、") : ""].filter(Boolean).join(" · ");
    return `<li class="pt-row"><a class="pt-name" href="${esc(link)}" data-pt-link><span class="ui-badge" data-size="sm" data-soft>${esc(t(r.kind === "item" ? "物品" : "设备"))}</span><b>${esc(r.name)}</b></a><small class="pt-meta">${esc(meta)}</small></li>`;
  };
  const draw = () => {
    const rows = sortThings(filterThings(all, f, catLabel), f.sort), pg = pageOf(rows, f.page, f.size); f.page = pg.page;
    body.innerHTML = `${pg.total ? `<ul class="pt-list">${pg.rows.map(row).join("")}</ul>` : `<p class="muted pt-empty">${esc(t(all.length ? "没有符合条件的。" : "这里还没有放东西。"))}</p>`}
      <div class="pt-pager"><div class="pt-info"><span class="muted pt-count" aria-live="polite">${esc(pg.total ? t("第 {a}–{b} 条，共 {n} 条", { a: pg.from, b: pg.to, n: pg.total }) : t("共 0 条"))}</span>
          <label class="pt-size"><span>${esc(t("每页"))}</span><select data-pt="size" aria-label="${esc(t("每页条数"))}">${THING_PAGE_SIZES.map((n) => opt(n, n, f.size)).join("")}</select></label></div>
        <div class="pt-nav"><button type="button" class="ui-btn" data-size="sm" data-pt-page="-1" ${pg.page <= 1 ? "disabled" : ""}>${esc(t("上一页"))}</button><span class="pt-pg">${pg.page} / ${pg.pages}</span>
          <button type="button" class="ui-btn" data-size="sm" data-pt-page="1" ${pg.page >= pg.pages ? "disabled" : ""}>${esc(t("下一页"))}</button></div></div>`;
  };
  const close = () => { dlg.close(); dlg.remove(); };
  const redraw = debounce(draw, 150);
  dlg.addEventListener("input", (e) => { if (e.target.dataset.pt === "q") { f.q = e.target.value; f.page = 1; redraw(); } });
  dlg.addEventListener("change", (e) => {
    const k = e.target.dataset.pt; if (!k || k === "q") return;
    if (k === "size") { f.size = +e.target.value; saveSize(f.size); } else f[k] = e.target.value;
    f.page = 1; draw();
    if (k === "size") body.querySelector('[data-pt="size"]')?.focus();
  });
  dlg.addEventListener("click", (e) => {
    const pg = e.target.closest("[data-pt-page]");
    if (pg) { f.page += +pg.dataset.ptPage; draw(); return; }
    if (e.target.closest("[data-pt-link]") || e.target.closest('[data-ask="close"]') || e.target === dlg) close();
  });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  draw(); dlg.showModal();
}
