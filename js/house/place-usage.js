/* 位置被谁在用（2026-12-02.15）：房间 / 点位旁边显示「n 件在用」，停用、删除前按数量提示。
 * 统计三处：物品的 place_id（含「也放在」）、设备的 place_id、设备「位置与数量」每一行的 place_id（迁移 133）。
 * 房间 = 它自己 + 它下面所有点位（同一件东西只算一次）。 */
import { state } from "../core/state.js";
import { lang, t } from "../core/i18n.js";
import { extraPlaceIds } from "../core/place-text.js";

/** 返回 usage(place) → { items, assets, total }；物品 / 设备 / 位置这三份数据没换就沿用上次建好的索引（一张房间清单要查几十次） */
let memo = { key: null, fn: null };
export function placeUsage() {
  const key = [state.places, state.items, state.assets, state.itemPlaces, state.assetPlaces];
  if (memo.key && key.every((x, i) => x === memo.key[i])) return memo.fn;
  return (memo = { key, fn: buildUsage() }).fn;
}
function buildUsage() {
  const places = state.places || [], byId = new Map(places.map((p) => [p.id, p])), own = new Map(), kids = new Map();
  const bucket = (id) => { if (!own.has(id)) own.set(id, { items: new Set(), assets: new Set() }); return own.get(id); };
  for (const p of places) {
    if (p.parent_id) (kids.get(p.parent_id) || kids.set(p.parent_id, []).get(p.parent_id)).push(p.id);
  }
  for (const it of state.items || []) for (const id of [it.place_id, ...extraPlaceIds(it)]) if (id && byId.has(id)) bucket(id).items.add(it.id);   // 主位置 + 也放在（迁移 131）：同一件在每个位置各算一次
  for (const a of state.assets || []) if (a.place_id && byId.has(a.place_id)) bucket(a.place_id).assets.add(a.id);
  for (const r of state.assetPlaces || []) if (r.place_id && byId.has(r.place_id)) bucket(r.place_id).assets.add(r.asset_id);   // 设备「位置与数量」每一行：一台设备在每个位置各算一次
  return (p) => {
    const items = new Set(), assets = new Set();
    for (const id of [p.id, ...(kids.get(p.id) || [])]) { const b = own.get(id); if (!b) continue; b.items.forEach((x) => items.add(x)); b.assets.forEach((x) => assets.add(x)); }
    return { items: items.size, assets: assets.size, total: items.size + assets.size };
  };
}

/** 「5 件物品、1 台设备」 */
export const usageText = (u) => [u.items && t("{n} 件物品", { n: u.items }), u.assets && t("{n} 台设备", { n: u.assets })].filter(Boolean).join(lang === "en" ? ", " : "、");
/** 行尾「3 件在用」：id = 房间 / 点位 id 时是按钮，点开看里面都有什么（room-use-list → place-things-dialog.js）；没人用就不显示 */
export const usageBadge = (u, id) => (!u?.total ? "" : id ? `<button type="button" class="place-use-btn" data-action="room-use-list" data-id="${id}" aria-haspopup="dialog">${t("{n} 件在用", { n: u.total })}</button>` : `<small class="place-use muted">${t("{n} 件在用", { n: u.total })}</small>`);

const nameOf = (p) => (lang === "en" ? p.name_en || t(p.name) : p.name_en ? p.name : t(p.name));
const ask = async (o) => (await import("../pantry/shop-ask.js")).askConfirm(o);
const what = (p, u) => t(p.kind === "room" ? "房间「{name}」（含里面的点位）有{use}在用。" : "点位「{name}」有{use}在用。", { name: nameOf(p), use: usageText(u) });

/** 停用前：有人在用就先确认（停用不动已有数据，只是新建时选不到）；返回 true = 继续 */
export async function confirmDisable(p) {
  const u = placeUsage()(p); if (!u.total) return true;
  return ask({ title: t("停用这个位置？"), body: `${what(p, u)}${t("停用后它们的位置保持不变，只是新建物品 / 设备时不再出现在选项里。")}`, ok: t("仍要停用") });
}
/** 删除前：没人用 → "free"（照常走删除确认）；有人在用 → 不让删，问要不要改成停用："disable" / "cancel" */
export async function checkDelete(p) {
  const u = placeUsage()(p); if (!u.total) return "free";
  const ok = await ask({ title: t("不能直接删除"), body: `${what(p, u)}${t("删除会让它们变成「没有具体位置」。可以先停用它，或把这些物品 / 设备改放到别的位置后再删。")}`, ok: t("改为停用") });
  return ok ? "disable" : "cancel";
}
