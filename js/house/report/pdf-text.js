/* 读 PDF 里的文字（验房报告导入用）：在浏览器里用 pdf.js 取每一页的文字层，PDF 不会上传到任何地方。
 * pdf.js 和它的 worker 只在用到时才下载（动态 import，单独成块）；worker 直接放在主线程里跑，不用另外发一个 worker 文件。
 * 扫描件 / 纯图片的 PDF 没有文字层：返回的页是空串，调用方提示「读不到文字」。 */

/** 返回 [{ n: 页码（从 1 起，和 PDF 阅读器里的页码一致）, text }]；onPage(n, total) 报告进度 */
export async function pdfPages(file, onPage = () => {}) {
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist/build/pdf.mjs"), import("pdfjs-dist/build/pdf.worker.mjs")]);
  globalThis.pdfjsWorker = worker;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }), doc = await task.promise;
  const pages = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      pages.push({ n, text: itemsToText((await page.getTextContent()).items) });
      page.cleanup();
      onPage(n, doc.numPages);
    }
  } finally { await task.destroy(); }   // 释放文档和它占的内存（销毁的是加载任务，不是 doc）
  return pages;
}

/** pdf.js 的文字块 → 带换行的文本：块自带 hasEOL 的换行，其余块之间补一个空格 */
export function itemsToText(items) {
  let out = "";
  for (const it of items) {
    if (typeof it.str !== "string") continue;
    out += it.str;
    out += it.hasEOL ? "\n" : it.str ? " " : "";
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
