/* 房屋资料 / 车辆资料页共用的版面件：标题行（标题 + ⓘ 说明 + 手机上的 ⋮ 菜单）和电脑上的左侧分区目录。
 * 目录最后一项可以是「操作」（比如「录入补全」），手机上目录隐藏，这些操作放进标题行右边的 ⋮。 */
import { esc } from "../core/util.js";
import { infoTip } from "../core/info-tip.js";
import { moreMenu } from "../core/more-menu.js";
import { t } from "../core/i18n.js";

/** 标题行：左边「‹」返回（默认回上一页，没有上一页就去 backHref）+ 标题 + ⓘ + 紧贴右上角的 ⓘ，右边 ⋮（只在窄屏出现，宽屏时这些操作在左侧目录里） */
export function profTitle(title, tip, menuItems = [], backHref = "") {
  const menu = moreMenu(menuItems);
  const back = backHref ? `<button type="button" class="prof-back" data-action="nav-back" data-href="${esc(backHref)}" aria-label="${esc(t("返回"))}">‹</button>` : "";
  return `<div class="prof-title">${back}<h2>${esc(title)}${infoTip(tip, { size: "lg", align: "start" })}</h2>${menu ? `<div class="prof-more">${menu}</div>` : ""}</div>`;
}

/** 左侧目录：sections = [{ id, icon, name, sub }]（按钮，滚到 pc-card-<id>）；actions = [{ icon, label, href }]（链接，排在最后） */
export function profNav(sections, actions = []) {
  const sec = (s) => `<li><button type="button" class="prof-nav-item" data-action="prof-jump" data-id="${esc(s.id)}"><span class="mi" aria-hidden="true">${s.icon}</span><span class="prof-nav-t">${esc(s.name)}${s.sub ? `<small>${esc(s.sub)}</small>` : ""}</span></button></li>`;
  const act = (a) => `<li class="prof-nav-act"><a class="prof-nav-item" href="${esc(a.href)}"><span class="mi" aria-hidden="true">${a.icon}</span><span class="prof-nav-t">${esc(a.label)}</span></a></li>`;
  return `<nav class="prof-nav" aria-label="${esc(t("分区目录"))}"><ul>${sections.map(sec).join("")}${actions.map(act).join("")}</ul></nav>`;
}
