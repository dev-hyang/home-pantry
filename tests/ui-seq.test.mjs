/* 上一个 / 下一个控件（shared/ui-seq.js）：快照、前后条、过滤已不存在的、画出来的按钮 */
import test from "node:test";
import assert from "node:assert/strict";
import { seqClear, seqHTML, seqLoad, seqNav, seqSave } from "../shared/ui-seq.js";

const L = { prev: "上一件", next: "下一件", group: "切换" };

test("seqNav：中间有前后，两头只有一边，计数从 1 开始", () => {
  const ids = ["a", "b", "c", "d"];
  assert.deepEqual(seqNav(ids, "b"), { prev: "a", next: "c", index: 1, total: 4, more: false });
  assert.deepEqual(seqNav(ids, "a"), { prev: null, next: "b", index: 0, total: 4, more: false });
  assert.deepEqual(seqNav(ids, "d"), { prev: "c", next: null, index: 3, total: 4, more: false });
});
test("seqNav：当前这条不在快照里 / 快照不足两条 → null（不显示）", () => {
  assert.equal(seqNav(["a", "b"], "z"), null);
  assert.equal(seqNav(["a"], "a"), null);
  assert.equal(seqNav([], "a"), null);
  assert.equal(seqNav(null, "a"), null);
});
test("seqNav：别处已删掉的跳过，序号和总数按剩下的算", () => {
  const nav = seqNav(["a", "b", "c", "d"], "c", (x) => x !== "b");
  assert.deepEqual(nav, { prev: "a", next: "d", index: 1, total: 3, more: false });
});
test("seqSave / seqLoad / seqClear（没有 sessionStorage 时退回内存）", () => {
  seqSave("t", ["x", "y"]); assert.deepEqual(seqLoad("t"), ["x", "y"]);
  seqClear("t"); assert.deepEqual(seqLoad("t"), []);
  seqSave("t", "不是数组"); assert.deepEqual(seqLoad("t"), []);
});
test("seqHTML：没有 nav 不画；两头的按钮 disabled；id 会转义；variant 只认 bar", () => {
  assert.equal(seqHTML(null, L), "");
  const h = seqHTML({ prev: null, next: 'x"y', index: 0, total: 5 }, L, "bar");
  assert.match(h, /data-variant="bar"/); assert.match(h, /1 \/ 5/);
  assert.match(h, /data-seq-dir="prev" disabled/); assert.match(h, /data-seq-go="x&quot;y"/);
  assert.match(seqHTML({ prev: "a", next: "b", index: 1, total: 3 }, L, "card", (id) => `#/item/${id}`), /data-seq-go="#\/item\/b"/);   // 网址由调用方映射
  assert.match(seqHTML({ prev: "a", next: "b", index: 1, total: 3 }, L, "随便"), /data-variant="card"/);
});

import { SEQ_MORE, seqHasMore } from "../shared/ui-seq.js";
test("服务器分页清单：还有下一页时，最后一条的「下一个」是 SEQ_MORE，计数带 +", () => {
  const nav = seqNav(["a", "b", "c"], "c", () => true, true);
  assert.deepEqual(nav, { prev: "b", next: SEQ_MORE, index: 2, total: 3, more: true });
  assert.equal(seqNav(["a", "b", "c"], "b", () => true, true).next, "c");   // 不在最后一条时照常
  const h = seqHTML(nav, { ...L, moreHash: "#seq-more:spend" }, "bar", (id) => `#/x/${id}`);
  assert.match(h, /3 \/ 3\+/); assert.match(h, /data-seq-go="#seq-more:spend"/);
  assert.doesNotMatch(seqHTML(seqNav(["a", "b"], "b"), L), /\+<\/span>/);   // 没有下一页：不带 +，下一个 disabled
});
test("seqSave 带「还有下一页」标记，seqClear 一起清掉", () => {
  seqSave("m", ["x", "y"], true); assert.equal(seqHasMore("m"), true);
  seqSave("m", ["x", "y"]); assert.equal(seqHasMore("m"), false);
  seqSave("m", ["x"], true); seqClear("m"); assert.equal(seqHasMore("m"), false);
});
