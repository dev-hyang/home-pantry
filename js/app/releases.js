/* 发布日志数据按月分文件（js/releases/）：「新版本提示」只读最新一月（几 KB），发布日志页才读全部月份。
 * 都是空闲时 / 进页面时才加载，不挡启动；加载完重画一次（今日页的提示、发布日志页）。 */
import { APP_VERSION } from "../core/version.js";
import { href } from "../core/router.js";
import { initReleases } from "../core/releases-ui.js";
import { lang } from "../core/i18n.js";
import { render } from "./render.js";
import { state } from "../core/state.js";
import { loadLatestReleases, loadAllReleases } from "../releases/index.js";

export let releasesReady = false, releasesAll = false;
let loadingLatest = null, loadingAll = null;

function apply(releases, all) {
  initReleases({ version: APP_VERSION, releases, lang: () => lang, accent: "var(--pine)", appId: "home-pantry", open: `href="${href("me", "releases")}"` });
  releasesReady = true; releasesAll ||= all;
  const r = state.route;
  if (state.enriched && (r?.section === "today" || (r?.section === "me" && r.sub === "releases"))) render(false);
}
/** 今日页的提示：只读最新一月 */
export function loadReleases() {
  return (loadingLatest ||= loadLatestReleases().then((rs) => { if (!releasesAll) apply(rs, false); }).catch(() => { loadingLatest = null; }));
}
/** 发布日志页：读全部月份（读完前页面显示「加载中」） */
export function loadAllReleasesPage() {
  return (loadingAll ||= loadAllReleases().then((rs) => apply(rs, true)).catch(() => { loadingAll = null; }));
}
/** 「新版本」提示这台设备还会不会出现（读 releases-ui.js 记的 seen / shows）：不会了就不必为它去下载发布日志数据 */
export function releaseBadgePossible() {
  try {
    if (localStorage.getItem("home-pantry.rl.seen") === APP_VERSION) return false;
    const o = JSON.parse(localStorage.getItem("home-pantry.rl.shows") || "{}");
    return !(o.v === APP_VERSION && +o.n >= 5);
  } catch { return true; }
}
