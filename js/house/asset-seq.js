/* 设备详情的「上一台 / 下一台」：顺序是设备清单每次画的时候存的快照（asset-list.js 的 assetGroups），
 * 没从设备清单进来（快照里没有这台）就不显示。控件见 shared/ui-seq.js，跳转在 app/route.js 统一绑定。 */
import { seqHTML, seqLoad, seqNav } from "../../shared/ui-seq.js";
import { href } from "../core/router.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";

const hashOf = (id) => href("asset", id);
export function assetSeqHTML(a) {
  const nav = seqNav(seqLoad("asset"), a.id, (x) => state.assetsEnriched.some((y) => y.id === x));
  if (!nav) return "";
  const labels = { prev: t("上一台"), next: t("下一台"), group: t("在当前清单里切换设备") };
  return `<div class="seq-row">${seqHTML(nav, labels, "card", hashOf)}</div>${seqHTML(nav, labels, "bar", hashOf)}`;
}
