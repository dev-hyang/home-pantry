/* 储藏概览 · 商店洞察的计算（纯函数，没有界面，Node 测试也引用）。
 *   算哪些：shopScope —— 一家店只要有一笔是购物（页面传 shopping(row)：储藏相关，或食品杂货 / 日用 / 家居 / 服饰 / 数码 / 综合购物），这家店的花费就都算，
 *     只排除加油、会员费、账单、贷款、资本性、转账这类（EXCLUDED）；Costco Gas、Amazon Prime 这种同名但不是购物的（canon 给 kind = "other"）整组不算。
 *   去了几趟 = 同一家店、同一天、同一渠道算一趟（按本地日期）；花了多少 = 这家店的金额合计（退款是负数，扣掉）；只算一个币种。
 *   店名：页面传 canon(店名) → { key, name, kind, channel }（core/store-brand.js）；channel = store 门店 / online 网购，分开小计。
 *   哪家便宜 = 同一样东西（同一个单位）在两家以上买过：每家的平均单价，最便宜的比第二便宜的低多少。 */

/** 没传 resolve 时的物品标识：名字去掉大小写和空格（页面会传 item-match 的 findItem，能对上别名） */
const plainKey = (n) => String(n || "").toLowerCase().replace(/\s+/g, "");
const num = (v) => (v == null || v === "" ? 0 : Number(v) || 0);
const r2 = (v) => Math.round(v * 100) / 100;
/** 对不上常去商店时的店名标识：只留字母、汉字（Jewel-Osco = JEWEL OSCO；WEEE INC. 510-573-4967 = weeeinc） */
export const storeKey = (v) => String(v || "").toLowerCase().replace(/[^a-z\u3040-\u9fff]+/g, "");
const plainCanon = (v) => ({ key: storeKey(v), name: String(v || "").trim(), kind: "shop", channel: "store" });
/** 不算进商店的分类：账单 / 会员费、贷款、资本性、转账、加油 */
export const EXCLUDED = /^(bill_|loan_|capital_|transfer_|debt_)|^vehicle_fuel$/;
/** 只留商店的花费：有一笔购物的店，除了 EXCLUDED 的分类都算 */
export function shopScope(rows, { canon = plainCanon, shopping = () => true } = {}) {
  const ok = new Set();
  for (const r of rows || []) { const c = canon(r.store); if (c.key && c.kind === "shop" && shopping(r)) ok.add(c.key); }
  return (rows || []).filter((r) => ok.has(canon(r.store).key) && !EXCLUDED.test(String(r.category || "")));
}
/** 本地日期 YYYY-MM-DD（一天算一趟） */
export const localDay = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** 时间段的开始日：month = 本月 1 号，quarter = 本季第一天，year = 1 月 1 号 */
export function periodStart(period, today = new Date()) {
  const y = today.getFullYear(), m = today.getMonth(), m0 = period === "year" ? 0 : period === "quarter" ? m - (m % 3) : m;
  return `${y}-${String(m0 + 1).padStart(2, "0")}-01`;
}

/** 每家店：{ key, name, trips, spend, lines, ch: { store: { trips, spend }, online: { trips, spend } } }，按去的次数排（一样多按花费） */
export function storeRanks(rows, { cur = null, canon = plainCanon } = {}) {
  const m = new Map(), ch = () => ({ days: new Set(), spend: 0 });
  for (const r of rows || []) {
    const c = canon(r.store), k = c.key; if (!k || (cur && r.currency && r.currency !== cur)) continue;
    let e = m.get(k); if (!e) m.set(k, e = { key: k, names: new Map(), days: new Set(), spend: 0, lines: 0, ch: { store: ch(), online: ch() } });
    const x = e.ch[c.channel === "online" ? "online" : "store"], day = localDay(r.purchased_at);
    e.names.set(c.name, (e.names.get(c.name) || 0) + 1);
    if (num(r.amount) > 0 || num(r.quantity) > 0) { e.days.add(`${day}|${c.channel}`); x.days.add(day); }
    e.spend += num(r.amount); x.spend += num(r.amount); e.lines++;
  }
  const chOut = (x) => ({ trips: x.days.size, spend: r2(x.spend) });
  return [...m.values()].map((e) => ({ key: e.key, name: [...e.names].sort((a, b) => b[1] - a[1])[0][0], trips: e.days.size, spend: r2(e.spend), lines: e.lines,
    ch: { store: chOut(e.ch.store), online: chOut(e.ch.online) } }))
    .filter((e) => e.trips > 0).sort((a, b) => b.trips - a.trips || b.spend - a.spend);
}

/** 哪家便宜：[{ name, unit, best: { key, name, price }, next: { key, name, price }, pct }]，便宜得多的在前；resolve(row) = 物品的标识和名字 */
export function cheaperAt(rows, { cur = null, canon = plainCanon, resolve = (r) => ({ key: `n:${plainKey(r.name)}`, name: r.name }) } = {}) {
  const items = new Map();
  for (const r of rows || []) {
    const c = canon(r.store), k = c.key, q = num(r.quantity), a = num(r.amount);
    if (!k || q <= 0 || a <= 0 || (cur && r.currency && r.currency !== cur)) continue;
    const it = resolve(r), ik = `${it.key}|${String(r.unit || "").trim().toLowerCase()}`;
    let g = items.get(ik); if (!g) items.set(ik, g = { name: it.name, unit: r.unit || "", stores: new Map() });
    const s = g.stores.get(k) || { key: k, name: c.name, q: 0, a: 0 }; s.q += q; s.a += a; g.stores.set(k, s);
  }
  const out = [];
  for (const g of items.values()) {
    if (g.stores.size < 2) continue;
    const ps = [...g.stores.values()].map((s) => ({ key: s.key, name: s.name, price: s.a / s.q })).sort((a, b) => a.price - b.price);
    const pct = 1 - ps[0].price / ps[1].price; if (pct < 0.03) continue;   // 差不到 3% 算一样
    out.push({ name: g.name, unit: g.unit, best: ps[0], next: ps[1], pct: Math.round(pct * 100) });
  }
  return out.sort((a, b) => b.pct - a.pct);
}
/** 每家店「最便宜」的有几样：{ storeKey: n } */
export const cheapestCount = (list) => list.reduce((m, x) => ({ ...m, [x.best.key]: (m[x.best.key] || 0) + 1 }), {});
