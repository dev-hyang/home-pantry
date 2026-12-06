/* 验房报告 vs 现有资料：把识别出来的内容和房屋资料、设备档案比，列成一行一行「补空 / 更正 / 新增 / 状况备注」让人核对。
 * 纯函数，不碰页面。规则：
 *  · 补空（fill）= 现在是空的，报告里有 → 默认勾上；新增（new）= 报告里有、档案里没有的设备 → 默认勾上；状况备注（note）追加到设备备注 → 默认勾上。
 *  · 更正（correct）= 现在有值、和报告不一样 → 默认不勾，要人确认；永远不会删掉或覆盖没让你确认的东西。
 *  · 列表类（外墙、地面、设施）只追加；唯一会「去掉」的是报告明显矛盾的热泵（有暖风炉 + 空调、报告没提热泵）。 */

const norm = (v) => String(v ?? "").toLowerCase().replace(/[^a-z0-9一-龥]/g, "");
const same = (a, b) => norm(a) === norm(b);
const contains = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x.includes(y) || y.includes(x)); };
const empty = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);
const row = (id, field, cur, next, page) => ({ id, field, cur: cur ?? null, next, page: page ?? null, kind: empty(cur) ? "fill" : "correct" });

/** 房屋资料部分：profile = 现在的资料（没有就是 null）；返回 [{ id, group:"profile", field, cur, next, kind, page, add?, remove? }] */
export function diffProfile(f, profile) {
  const h = f.house, out = [], p = profile || {};
  const ev = (k, id) => h.evidence?.[`${k}:${id}`] || {};
  if (h.year_built != null && !same(p.year_built, h.year_built)) out.push({ ...row("p:year_built", "year_built", p.year_built, h.year_built, h.page), group: "profile" });
  if (h.roof != null && !same(p.roof, h.roof)) out.push({ ...row("p:roof", "roof", p.roof, h.roof, ev("roof", h.roof).page ?? h.page), quote: ev("roof", h.roof).quote ?? null, group: "profile" });
  for (const k of ["exterior", "flooring", "features"]) for (const id of h[k]) if (!(p[k] || []).includes(id)) out.push({ id: `p:${k}:+${id}`, group: "profile", field: k, add: id, next: id, cur: null, kind: "fill", page: ev(k, id).page ?? h.page, quote: ev(k, id).quote ?? null });
  const hvac = new Set(f.equipment.map((x) => x.type)), noHeatPump = !h.features.includes("heat_pump") && !hvac.has("heat_pump");
  if ((p.features || []).includes("heat_pump") && noHeatPump && hvac.has("furnace") && hvac.has("ac")) {
    const e = f.equipment.find((x) => x.type === "furnace");
    out.push({ id: "p:features:-heat_pump", group: "profile", field: "features", remove: "heat_pump", next: null, cur: "heat_pump", kind: "correct", page: e?.page ?? null });
  }
  for (const [k, v] of Object.entries(f.emergency)) if (k !== "page" && v && !(k === "notes" && p.emergency?.notes)) {
    const cur = p.emergency?.[k] ?? null;
    if (!cur || (!same(cur, v) && !norm(cur).includes(norm(v)))) out.push({ ...row(`p:em:${k}`, `emergency.${k}`, cur, v, f.emergency.page), group: "profile" });
  }
  return out;
}

/** 在现有设备里找报告里这台：同类型；有好几台时看品牌、再看位置文字；对不上就当没有（让人选「新增」） */
export function matchAsset(x, assets, retired = () => false) {
  const c = assets.filter((a) => a.type === x.type && !retired(a));
  if (c.length <= 1) return c[0] || null;
  return c.find((a) => x.brand && same(a.brand, x.brand)) || c.find((a) => x.location && a.location && (norm(a.location).includes(norm(x.location)) || sharesLoc(x.location, a.location))) || null;
}

/** 位置文字粗略归一（中英文常见房间 / 区域词）：报告写 Kitchen、档案写「厨房」算同一处，不用提示 */
const LOC = [["kitchen", "厨房"], ["basement", "地下室"], ["garage", "车库"], ["laundry", "洗衣"], ["attic", "阁楼"], ["exterior", "外墙", "院子", "yard", "grounds", "outside"], ["utility", "设备间", "储物", "mechanical", "storage"], ["bath", "卫"], ["bedroom", "卧"], ["living", "客厅"], ["roof", "屋顶"]];
const locKeys = (s) => new Set(LOC.filter((ws) => ws.some((w) => String(s || "").toLowerCase().includes(w))).map((ws) => ws[0]));
const sharesLoc = (a, b) => { const k = locKeys(a); return [...k].some((w) => locKeys(b).has(w)); };
export const locDiffers = (report, cur) => { if (!report) return false; if (!cur) return true; const a = locKeys(report), b = locKeys(cur); return !(a.size && [...a].some((k) => b.has(k))) && !same(report, cur); };
const FIELDS = ["brand", "model", "serial", "manufacture_year"];
/** 设备部分（assets 里每台的 location = 现在的位置文字，调用方用 placeText 算好传进来）：返回 [{ key, assetId, isNew, type, name, rows:[{id,field,cur,next,kind,page}], issue, detail, loc, page }]；没有任何要改的设备不出现 */
export function diffAssets(f, assets, { retired = () => false, fixtures = new Set(), types = [] } = {}) {
  const out = [], typeName = (id) => types.find((x) => x.id === id)?.name;
  f.equipment.forEach((x, i) => {
    if (!x.type) return;
    const a = matchAsset(x, assets, retired), key = a ? `a:${a.id}` : `n:${i}`, rows = [];
    for (const k of FIELDS) {
      if (x[k] == null) continue;
      if (a && k !== "manufacture_year" && (same(a[k], x[k]) || (k === "brand" && contains(a[k], x[k])))) continue;   // 品牌 ICP / Comfort Maker 和 Comfort Maker 算一样
      if (a && k === "manufacture_year" && a[k] === x[k]) continue;
      rows.push({ id: `${key}:${k}`, field: k, cur: a?.[k] ?? null, next: x[k], page: x.page, kind: a ? (empty(a[k]) ? "fill" : "correct") : "new" });
    }
    const note = x.detail || x.issue;
    if (note && !(a?.notes && a.notes.includes(x.issue || x.detail))) rows.push({ id: `${key}:notes`, field: "notes", cur: a?.notes ?? null, next: null, page: x.page, kind: "note" });
    const worth = a || rows.some((r) => r.field !== "notes") || x.issue;
    if (!rows.length || !worth || (!a && fixtures.has(x.type))) return;
    out.push({ key, assetId: a?.id ?? null, isNew: !a, type: x.type, name: a?.name || x.name || typeName(x.type) || x.type, rows, issue: x.issue, detail: x.detail, loc: a && !locDiffers(x.location, a.location) ? null : x.location, curLoc: a?.location ?? null, page: x.page });
  });
  return out;
}

/** 整份对比；defaultOn：补空 / 新增 / 备注默认勾上，更正默认不勾 */
export function diffReport(f, { profile, assets, retired, fixtures, types }) {
  const prof = diffProfile(f, profile), ast = diffAssets(f, assets, { retired, fixtures, types });
  const on = (r) => r.kind !== "correct";
  return { profile: prof.map((r) => ({ ...r, on: on(r) })), assets: ast.map((a) => ({ ...a, rows: a.rows.map((r) => ({ ...r, on: on(r) })) })), facts: f.house.notes };
}
