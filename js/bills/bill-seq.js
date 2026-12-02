/* 账单详情的「上一张 / 下一张」：顺序是「账单明细」清单每次画的时候存的快照（all-views.js 的 listHtml）。
 * 同一张账单在清单里可能有好几行（周期性账单每期一行），快照按账单去重、保留第一次出现的顺序；
 * 条目写成 b:<账单 id>（周期性，进枢纽页）/ ot:<账单 id>（一次性，进它的详情页），和清单点行进去的页面一致。
 * 控件见 shared/ui-seq.js，跳转在 app/route.js 统一绑定；不是从账单明细进来的就没有快照，不显示。 */
import { seqHTML, seqLoad, seqNav, seqSave } from "../../shared/ui-seq.js";
import { href } from "../core/router.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";

const KEY = "bill";
const keyOf = (kind, id) => `${kind === "onetime" || kind === "ot" ? "ot" : "b"}:${id}`;
const hashOf = (k) => (k.startsWith("ot:") ? href("otbill", k.slice(3)) : href("bill", k.slice(2)));
const exists = (k) => (k.startsWith("ot:") ? state.medEnriched : state.billsEnriched).some((b) => b.id === k.slice(k.indexOf(":") + 1));

/** 清单画出来的行（已筛选、已排序的完整结果，不是继续加载截断后的） */
export function saveBillSeq(rows) { seqSave(KEY, [...new Set(rows.map((r) => keyOf(r.kind, r.billId)))]); }

/** 详情页顶部用：{ row, bar }；kind = "recurring" | "onetime"；快照里没有这张就是空字符串 */
export function billSeqHTML(kind, id) {
  const nav = seqNav(seqLoad(KEY), keyOf(kind, id), exists);
  if (!nav) return { row: "", bar: "" };
  const labels = { prev: t("上一张"), next: t("下一张"), group: t("在当前清单里切换账单") };
  return { row: `<div class="seq-row">${seqHTML(nav, labels, "card", hashOf)}</div>`, bar: seqHTML(nav, labels, "bar", hashOf) };
}
