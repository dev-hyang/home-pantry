/* 「已迁移到设备」的家居耐用品（迁移 134：items.upgraded_to_asset_id）：升级成设备档案后，原物品只读——
 * 能看详情、看关联花费、删除、取消迁移，不能再改（信息以设备为准，免得两边不同步）；列表里带一个跳去设备的标签。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { href } from "../core/router.js";
import { assetName } from "../house/assets-logic.js";

/** 这件物品已经迁移到的设备（设备已删或没迁移返回 null） */
export const upgradedAsset = (it) => (it?.upgraded_to_asset_id ? (state.assets || []).find((a) => a.id === it.upgraded_to_asset_id) || null : null);
/** 设备页地址 */
export const upgradedHref = (a) => href("asset", a.id);
/** 列表行里的小标签：点一下去设备 */
export const upgradedTag = (a) => `<a class="ui-badge b-none" href="${esc(upgradedHref(a))}" title="${esc(t("已迁移到设备，保养请到设备页"))}">⚙️ ${esc(t("已迁移到设备"))}</a>`;
/** 详情页顶部横幅 */
export const upgradedBanner = (a) => `<div class="panel cta-panel upgraded-banner" role="status"><div><b>⚙️ ${esc(t("已迁移到设备「{name}」", { name: assetName(a) }))}</b>
  <p class="muted">${esc(t("后续保养、保修和维护花费请到设备页；这里只保留查看和关联花费，不再编辑。"))}</p></div>
  <a class="ui-btn" data-tone="primary" href="${esc(upgradedHref(a))}">${esc(t("去设备页"))}</a></div>`;
