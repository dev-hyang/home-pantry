/* 保存设备表单后，同步「位置与数量」每一行（迁移 133，asset_places 表）：和现有的一样就不写；写失败（迁移 133 还没执行）不挡保存。 */
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { assetPlaceRows } from "../core/place-text.js";

const sig = (rows) => JSON.stringify((rows || []).map((u) => [u.place_id || null, Number(u.qty) || 0, u.note || null]));

/** rows = readUnits 的结果（null = 一行都没有）；车辆没有这一栏，调用方不用调 */
export async function saveAssetUnits(assetId, rows) {
  const next = rows || [];
  if (!assetId || sig(next) === sig(assetPlaceRows(assetId))) return;
  try { await Store.setAssetPlaces(assetId, next); state.assetPlaces = (await Store.listAssetPlaces()) || []; } catch (e) { console.warn("[asset_places]", e.message); }
}
