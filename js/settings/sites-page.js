/* 我的 → 姐妹站点：按 homeworks / sideworks 两组列出所有站点的链接（内容由 shared/sister-sites.js 生成）。 */
import { sisterSitesHTML } from "../../shared/sister-sites.js";
import { lang } from "../core/i18n.js";

export const viewSites = () => `<section class="section sites-page">${sisterSitesHTML({ current: "home-pantry", lang })}</section>`;
