/* 车辆页 →「位置与设备」（2026-12-01.23）：这辆车自己的区域和点位（车内、车外 / 车底，各区域下的后备箱、座椅下、备胎位……）。
 * 默认模板 + 自己加区域 / 点位、改名、停用，和房屋的房间清单用同一套卡片与操作（rooms-actions.js）；
 * 下面列出「放在这辆车上」的设备（设备表单的「放在哪里」选了这辆车）。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { placeText } from "../core/place-text.js";
import { state } from "../core/state.js";
import { href } from "../core/router.js";
import { vehicleMissing } from "../pantry/place-picker.js";
import { roomCard } from "./room-card.js";

const placesOf = (a) => (state.places || []).filter((p) => p.asset_id === a.id);
/** 放在这辆车上的设备 / 工具：位置落在这辆车的区域或点位里 */
export function gearOf(a) {
  const ids = new Set(placesOf(a).map((p) => p.id));
  return (state.assets || []).filter((x) => x.kind !== "vehicle" && x.place_id && ids.has(x.place_id));
}
/** 车辆页入口上的一句话 */
export const vehicleSpotsStat = (a) => {
  const mine = placesOf(a), n = mine.filter((p) => p.kind === "spot" && p.enabled !== false).length, g = gearOf(a).length;
  return mine.length ? t("{n} 个点位 · {g} 件设备", { n, g }) : t("还没有设置");
};

/** 区域卡片 + 添加 / 补全按钮（rooms-panel：重画时按 data-veh 找回这辆车） */
export function vehiclePanel(a) {
  const mine = placesOf(a), rooms = mine.filter((p) => p.kind === "room").sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)), spots = mine.filter((p) => p.kind === "spot");
  const miss = vehicleMissing(a.id);
  const sync = miss ? `<button type="button" class="ui-btn" data-tone="primary" data-action="room-veh-sync" data-id="${a.id}">${rooms.length ? t("补全默认点位（还差 {n} 个）", { n: miss }) : t("建立默认位置")}</button>` : "";
  return `<fieldset class="rooms-panel" data-veh="${a.id}">
    <legend>${t("区域与点位")}</legend>
    <p class="muted" style="margin-top:0">${t("东西或设备放在车上时，在这里选区域和点位。默认有「车内」和「车外 / 车底」，可以自己加区域（比如「拖车架」）和点位、改名、停用。")}</p>
    <div class="rooms-bar">${sync}${rooms.length ? `<button type="button" class="ui-btn" data-action="room-add-open" data-asset="${a.id}">${t("＋ 添加区域")}</button>` : ""}</div>
    <div class="room-grid">${rooms.map((r) => roomCard(r, rooms, spots, null, null)).join("")}</div>
  </fieldset>`;
}

/** 车辆页「位置与设备」整页：区域 + 车上的设备 */
export function vehicleSpotsHtml(a) {
  const gear = gearOf(a);
  const row = (x) => `<li class="ui-row spot-row2" data-variant="record"><div class="spot-main"><div class="spot-name"><a class="link-name" href="${href("asset", x.id)}"><b>${esc(x.name)}</b></a></div>
      <small class="spot-sub">${esc([placeText(x), [x.brand, x.model].filter(Boolean).join(" ")].filter(Boolean).join(" · "))}</small></div></li>`;
  return `${vehiclePanel(a)}
    <div class="panel"><div class="section-head" style="margin-bottom:6px"><h3 style="font-size:16px">${t("车上的设备")}</h3><p>${t("放在这辆车上的设备和工具（电瓶、行车记录仪、应急电源……）。")}</p></div>
      ${gear.length ? `<ul class="spot-list">${gear.map(row).join("")}</ul>` : `<p class="muted" style="margin:0 0 8px;font-size:13px">${t("还没有。添加设备时，「放在哪里」选这辆车。")}</p>`}
      <div class="ui-acts" style="margin-top:10px"><a class="ui-btn" data-size="sm" data-tone="primary" href="${href("asset", "new")}?veh=${a.id}">${t("＋ 添加车上的设备")}</a></div></div>`;
}
