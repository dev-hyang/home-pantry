/* 返回清单后恢复滚动位置。
 * 页面是懒加载的：返回那一刻列表可能还没画完、页面还不够高，一次 scrollTo 会被截到半路。
 * 所以每一帧试一次，到位（或试满 ~0.5 秒）就停；用户自己开始滚动 / 触摸就立刻放手，不跟用户抢。 */
const MAX_FRAMES = 30;

export function restoreScroll(y) {
  if (!(y > 0)) { window.scrollTo(0, 0); return; }
  let tries = 0, stop = false;
  const off = () => { stop = true; window.removeEventListener("wheel", off); window.removeEventListener("touchstart", off); window.removeEventListener("keydown", off); };
  window.addEventListener("wheel", off, { passive: true }); window.addEventListener("touchstart", off, { passive: true }); window.addEventListener("keydown", off);
  const step = () => {
    if (stop) return;
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && ++tries < MAX_FRAMES) requestAnimationFrame(step); else off();
  };
  requestAnimationFrame(step);
}
