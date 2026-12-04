/* 录入记录里点「撤销这次录入」：读最新的那条记录 → 弹框 → 撤销 → 刷新库存和记录列表。 */
import { Store } from "../core/store.js";
import { toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { forgetHistory } from "./scan-history.js";
import { openUndoBatch } from "./scan-undo.js";
import { repaint, sc } from "./scan-common.js";

export async function undoFromHistory(id, ctx) {
  let b = null;
  try { b = await Store.getScanBatch(id); } catch (e) { return toast(t("读取失败：{msg}", { msg: e.message })); }
  if (!b || b.undone_at) { forgetHistory(); if (sc.step === "input") repaint(); return toast(t("这条记录已经撤销过了")); }
  if (await openUndoBatch(b)) { await ctx.refresh?.(); if (sc.step === "input") repaint(); }
}
