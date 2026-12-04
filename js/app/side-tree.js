/* 宽屏左侧导航栏里「当前区域」下面的页面树（样式在 shell-wide.css，窄屏隐藏）：
 * 窄屏的「目录」按钮和这里是同一棵树；渲染一次页面后调用 syncSideTree() 把树放到当前区域那一项的下面。 */
import { resetSideTree, sideTreeHtml } from "../core/tree-pop.js";

export { resetSideTree };
export function syncSideTree() {
  const tabs = document.getElementById("tabs");
  if (!tabs) return;
  let box = document.getElementById("sideTree");
  if (!box) { box = document.createElement("div"); box.id = "sideTree"; box.className = "side-tree"; }
  const cur = tabs.querySelector("a[aria-current]");
  const html = sideTreeHtml();
  box.innerHTML = html;
  box.hidden = !html || !cur;
  if (cur) cur.after(box); else tabs.append(box);
}
