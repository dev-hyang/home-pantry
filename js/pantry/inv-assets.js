/* 库存里的「设备档案」卡片（2026-11-29.15 起映射进库存；2026-11-30.4 起是和日常 / 房屋 / 家居耐用品并列的独立一张卡）：设备表里的设备和工具只读映射一份。
 *   · 不复制数据：设备仍只存在设备表里，点一行去设备页；这里不能改数量、不进补货和采购提醒。
 *   · 固定装置（门、马桶、屋顶、配电箱…）按类记一条，没有「几件」的意义，不显示；车辆有自己的页面，也不显示。
 *   · 物品视图里排在「家居耐用品」卡后面，分类视图里在分类下面；只在没有大类 / 状态 / 位置筛选时显示（设备没有这些字段）；搜索框照常：名称、品牌、位置。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { href } from "../core/router.js";
import { pageLimit, pageMoreBtn } from "../core/pager.js";
import { normName } from "../core/item-match.js";
import { placeText } from "../core/place-text.js";
import { multiProperty, propertyName, propertyTag } from "../core/alerts.js";
import { assetName } from "../house/assets-logic.js";
import { SERVICE_BADGE, isFixture } from "../house/asset-common.js";

/** 能映射进库存的设备：在用的设备和工具（不含车辆、固定装置、已退役的） */
export const mirrorAssets = () => (state.assetsEnriched || []).filter((a) => a.kind !== "vehicle" && !a.retired && !isFixture(a));
const filtered = (f) => (f.cat === "all" && f.status === "all" && (f.loc || "all") === "all");
/** 搜索：名称、品牌、型号、位置；有多套房产时也能搜房产名（输入「Gardenia」找这套房产的设备） */
const searchText = (a) => `${assetName(a)}${a.brand || ""}${a.model || ""}${a.location || ""}${t(a.location || "")}${multiProperty() ? propertyName(a.property_id) : ""}`.toLowerCase();

/** 名称和某台设备一样或互相包含（台面微波炉 ↔ 微波炉）：手动加耐用品时提醒「设备档案里已经有了」，不重复记（只提醒，不拦着） */
export function similarAssets(name, limit = 1) {
  const k = normName(name); if (k.length < 2) return [];
  return mirrorAssets().filter((a) => { const o = normName(assetName(a)); return o.length >= 2 && (o === k || o.includes(k) || k.includes(o)); }).slice(0, limit);
}

function assetRow(a) {
  const url = href("asset", a.id), sv = SERVICE_BADGE[a.service] || SERVICE_BADGE.none, nm = esc(assetName(a));
  const meta = [`⚙️ ${t(a.kind === "tool" ? "工具" : "设备")}`, a.brand && esc(a.brand), propertyTag(a.property_id), placeText(a) && `📍${esc(placeText(a))}`].filter(Boolean).join(" · ");
  return `<li class="ui-row inv-row" data-row-open="${esc(url)}">
    <span class="inv-bar" aria-hidden="true"></span>
    <div class="inv-main"><div class="inv-name"><a href="${esc(url)}" class="inv-link">${nm}</a>${sv.label ? `<span class="ui-badge ${sv.cls}">${t(sv.label)}</span>` : ""}</div><div class="inv-meta">${meta}</div></div>
    <span class="ui-chev" aria-hidden="true">›</span>
  </li>`;
}

/** 「设备档案」独立一张卡（2026-11-30.4：样式和库存里其他分组卡一样，可折叠，折叠状态记在本机；物品视图在家居耐用品卡后面，分类视图在分类下面）；没有可显示的返回空串 */
export function assetCardHtml(f = state.filter) {
  if (!filtered(f)) return "";
  const q = (f.q || "").trim().toLowerCase(), all = mirrorAssets(), list = q ? all.filter((a) => searchText(a).includes(q)) : all;
  if (!list.length) return "";
  const lim = pageLimit("inv-assets", q), part = list.slice(0, lim);
  const fold = (() => { try { return JSON.parse(localStorage.getItem("hmh-pv-fold") || "{}"); } catch { return {}; } })();
  const count = list.length === all.length ? t("{n} 台", { n: all.length }) : t("{a} / {b} 台符合", { a: list.length, b: all.length });
  return `<details class="pv-card inv-sec" data-fold="equip" id="invSec-equip" ${fold.equip !== 0 ? "open" : ""}>
    <summary><span class="pv-ico" aria-hidden="true">⚙️</span><span class="pv-ttl"><b>${t("设备档案")}</b><small>${count}</small></span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
    <div class="pv-body"><p class="muted inv-assets-note">${t("来自「设备保养」，只读；点一行去设备页管理。")}</p>
      <ul class="inv-list">${part.map(assetRow).join("")}</ul>${pageMoreBtn("inv-assets", list.length, lim)}</div></details>`;
}
