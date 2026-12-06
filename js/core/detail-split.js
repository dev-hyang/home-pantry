/* 详情页的电脑布局「主栏 + 侧栏」（物品详情、账户 / 信用卡详情共用）：
 *   ≥1100px：左边主栏放长内容（基本信息、记录…），右边窄侧栏放短卡（数量、备注…），侧栏吸顶；两列各排各的，不会再因为一边矮出现留空。
 *   <1100px（手机 / 窄屏）：单列，顺序按 order（下面的 order 数组 = 手机上从上到下的次序）。
 * 样式在 styles.css 的「详情页主栏 + 侧栏」。main / side 里每一项是一块 HTML（空字符串会跳过）；order 按「main 的每项, 再 side 的每项」给手机次序。 */
export function splitLayout({ main, side, order }) {
  let i = 0;
  const slot = (html) => { const o = order?.[i++] ?? i; return html ? `<div class="ds-slot" style="--o:${o}">${html}</div>` : ""; };
  return `<div class="detail-split"><div class="ds-main">${main.map(slot).join("")}</div><aside class="ds-side">${side.map(slot).join("")}</aside></div>`;
}
