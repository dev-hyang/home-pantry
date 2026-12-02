/* 花费明细 / 收入明细的「上一笔 / 下一笔」：这两张清单是服务器分页（core/server-list.js），快照只有已经读到的行；
 * 翻到已读的最后一条，「下一笔」改成先读下一页再跳（#seq-more:<种类>，由 route.js 的统一绑定调 listSeqMore）。控件见 shared/ui-seq.js。 */
import { SEQ_MORE, seqClear, seqHTML, seqHasMore, seqLoad, seqNav, seqSave } from "../../shared/ui-seq.js";
import { incList } from "../income/list.js";
import { spendListNow } from "./lazy-modules.js";
import { go } from "../core/router.js";
import { t } from "../core/i18n.js";

const KINDS = {
  spend: { list: () => spendListNow(), rows: (L) => L.rows.filter((r) => !r.virtual), hash: (id) => `#/bills/spend?view=${encodeURIComponent(id)}`, word: "记录" },   // 虚拟的医疗花费进的是医疗账单，不在这一串里
  income: { list: () => incList, rows: (L) => L.rows, hash: (id) => `#/bills/income?tab=records&view=${encodeURIComponent(id)}`, word: "收入" },   // 网址同 income/shared.js 的 incViewHref
};
const idsOf = (kind, L) => KINDS[kind].rows(L).map((r) => r.id);

/** 从清单点进详情的那一刻：把清单已经读到的顺序存下来；清单没读到东西就清掉 */
export function saveListSeq(kind) {
  const L = KINDS[kind]?.list();
  if (L?.rows?.length) seqSave(kind, idsOf(kind, L), L.hasMore); else seqClear(kind);
}
export { seqClear };

/** 详情页顶部用：{ card, bar } 两段 HTML；快照里没有这条就是空字符串 */
export function listSeqHTML(kind, id) {
  const K = KINDS[kind], nav = seqNav(seqLoad(kind), id, undefined, seqHasMore(kind));
  if (!nav) return { card: "", bar: "" };
  const labels = { prev: t("上一笔"), next: nav.next === SEQ_MORE ? t("再读一页，看下一笔") : t("下一笔"), group: t("在当前清单里切换{w}", { w: t(K.word) }), moreHash: `#seq-more:${kind}` };
  return { card: seqHTML(nav, labels, "card", K.hash), bar: seqHTML(nav, labels, "bar", K.hash) };
}

/** 「再读一页，看下一笔」：读下一页接在清单后面，更新快照，再跳到新读到的第一条 */
export async function listSeqMore(kind) {
  const L = KINDS[kind]?.list(); if (!L) return;
  const before = idsOf(kind, L).length;
  await L.more();
  const ids = idsOf(kind, L); seqSave(kind, ids, L.hasMore);
  if (ids[before]) go(KINDS[kind].hash(ids[before]), { replace: true });
}
