/* 发布日志按月分文件：最新一月在最前。新的一月开始时：新建 js/releases/YYYY-MM.js，并在 MONTHS 最前面加一行。
 * 「新版本」提示只读最新一月（几 KB）；发布日志页才读全部月份。
 * `npm run check:dist` 会检查每个月份文件都在这里登记了（scripts/bump-version.mjs --check）。 */
export const MONTHS = [
  () => import("./2026-12.js"),
  () => import("./2026-11.js"),
  () => import("./2026-10.js"),
];

/** 只读最新一月（够「新版本」提示用） */
export async function loadLatestReleases() { return (await MONTHS[0]()).RELEASES; }
/** 读全部月份，最新在前（发布日志页用） */
export async function loadAllReleases() { return (await Promise.all(MONTHS.map((m) => m()))).flatMap((m) => m.RELEASES); }
