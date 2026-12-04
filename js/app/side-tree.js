/* 宽屏左侧导航栏里「当前区域」下面的页面树（样式在 shell-wide.css，窄屏隐藏）：
 * 窄屏的「目录」按钮和这里是同一棵树。页面是分块懒加载的，树什么时候画出来不一定：
 *   · tree-pop.js 记下树时发 "sidetree" 事件 → 这里重画一次；render() 画完页面也调一次；
 *   · 区域页签的 aria-current 变了（切区域）→ 把树挪到新的当前区域下面。 */
import { resetSideTree, sideTreeHtml } from "../core/tree-pop.js";

export { resetSideTree };

const tabsEl = () => document.getElementById("tabs");
function place(box) {
  const tabs = tabsEl(), cur = tabs?.querySelector(":scope > a[aria-current]");
  box.hidden = !box.innerHTML || !cur;
  if (cur) { if (cur.nextElementSibling !== box) cur.after(box); } else if (box.parentNode !== tabs) tabs?.append(box);
}
export function syncSideTree() {
  const tabs = tabsEl(); if (!tabs) return;
  let box = document.getElementById("sideTree");
  if (!box) { box = document.createElement("div"); box.id = "sideTree"; box.className = "side-tree"; box.hidden = true; }
  box.innerHTML = sideTreeHtml();
  place(box);
}
if (typeof document !== "undefined") {
  window.addEventListener("sidetree", syncSideTree);
  const start = () => {
    const tabs = tabsEl(); if (!tabs) return;
    new MutationObserver((list) => {
      if (!list.some((m) => m.target.parentNode === tabs)) return;   // 只看区域页签自己，不看树里的链接
      const box = document.getElementById("sideTree"); if (box) place(box);
    }).observe(tabs, { attributes: true, attributeFilter: ["aria-current"], subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
}
