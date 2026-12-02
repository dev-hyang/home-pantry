/* 验房报告导入：把勾选的行变成要保存的房屋资料和设备记录（纯函数在上面，下面 applyAll 才去写库）。 */

/** 勾选的资料行 → 新的房屋资料对象（只追加；去掉的只有明确勾选的那一项） */
export function buildProfile(profile, rows) {
  const p = { ...profile, features: [...(profile.features || [])], exterior: [...(profile.exterior || [])], flooring: [...(profile.flooring || [])], emergency: { ...(profile.emergency || {}) } };
  for (const r of rows) {
    if (r.add) p[r.field] = [...new Set([...p[r.field], r.add])];
    else if (r.remove) p[r.field] = p[r.field].filter((x) => x !== r.remove);
    else if (r.field.startsWith("emergency.")) p.emergency[r.field.slice(10)] = r.next;
    else p[r.field] = r.next;
  }
  if (!Object.values(p.emergency).some(Boolean)) p.emergency = profile.emergency ?? null;
  return p;
}

/** 一条状况备注：「验房报告：容量……；问题……」；已有备注就换行追加，总长不超过 500 字（数据库限制） */
export function noteLine(card, label, existing) {
  const text = `${label}：${[card.detail, card.issue].filter(Boolean).join("；")}`;
  return (existing ? `${existing}\n${text}` : text).slice(0, 500);
}

/** 勾选的设备行 → 要保存的设备记录；已有的设备在原记录上改（其余字段原样带上），新设备用类型默认值；一行也没勾返回 null */
export function buildAsset(card, rows, existing, { label, at, propertyId }) {
  if (!rows.length) return null;
  const set = Object.fromEntries(rows.filter((r) => r.field !== "notes").map((r) => [r.field, r.next]));
  const notes = rows.some((r) => r.field === "notes") ? noteLine(card, label, existing?.notes) : existing?.notes ?? null;
  if (existing) return { ...existing, ...set, notes };
  return { kind: "equipment", type: card.type, name: (card.name || at?.name || card.type).slice(0, 60), property_id: propertyId, location: null, brand: null, model: null, serial: null, manufacture_year: null,
    expected_life_years: at?.life ?? null, service_interval_months: at?.interval ?? null, owner: "self", ...set, notes };
}

/** 添加房产向导：房产还没建，把勾选的内容写进内存草稿（资料改在草稿上，设备放进 pending_assets，确认创建时才一起入库）；返回和 applyAll 一样的汇总 */
export function applyToDraft(draft, plan, { label, typeOf }) {
  Object.assign(draft, buildProfile(draft, plan.profile));
  const pending = plan.assets.map((c) => buildAsset(c.card, c.rows, null, { label, at: typeOf(c.card.type), propertyId: null })).filter(Boolean);
  draft.pending_assets = [...(draft.pending_assets || []).filter((a) => !pending.some((n) => n.type === a.type && n.name === a.name)), ...pending];
  return { profile: plan.profile.length > 0, updated: 0, added: pending.length, failed: [] };
}

/** 写库：先房屋资料，再逐台设备；返回 { profile: 是否改了资料, updated, added, failed:[名字] }（某一台失败不影响其他） */
export async function applyAll({ Store, plan, profile, assets, label, typeOf, propertyId }) {
  const out = { profile: false, updated: 0, added: 0, failed: [] };
  if (plan.profile.length) { const p = buildProfile(profile, plan.profile); await Store.saveHouseProfile(p, propertyId); out.profile = true; out.newProfile = p; }
  for (const c of plan.assets) {
    try {
      const rec = buildAsset(c.card, c.rows, c.card.assetId ? assets.find((a) => a.id === c.card.assetId) : null, { label, at: typeOf(c.card.type), propertyId });
      if (!rec) continue;
      await Store.saveAsset(rec);
      if (c.card.assetId) out.updated++; else out.added++;
    } catch (e) { out.failed.push(`${c.card.name}: ${e.message}`); }
  }
  return out;
}
