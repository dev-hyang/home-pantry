/* 物品详情「关联花费」的纯计算（不碰页面，方便测试）：
 * rows = 这件物品名下的花费（purchases，item_id 精确对上的）；金额可以是负数（退款），数量可以为空。 */

const num = (v) => (v == null || v === "" ? null : Number(v));
const r2 = (v) => Math.round(v * 100) / 100;

/** 「找同名花费」要查的词：物品名 + 别名（去空、去重、最多 6 个；物品名一个字也留着，只精确匹配），
 *  再补上它们的「中文部分」（≥ 2 个字、和原词不同）：「Homedics加湿器」补「加湿器」，这样记成「加湿器」的花费也能找到；
 *  补的词只算「名字相近」（默认不勾），最多补 3 个 */
export function matchTerms(name, aliases = [], withCore = true) {
  const base = [...new Set([name, ...aliases].map((s) => String(s ?? "").trim()).filter(Boolean))].slice(0, 6);
  const cjk = [...new Set(base.map((s) => s.replace(/[^一-鿿]/g, "")).filter((c) => c.length >= 2 && !base.includes(c)))].slice(0, 3);
  return withCore ? [...base, ...cjk] : base;
}
/** 宽松写法：norm 之后再去掉所有空格 / 标点（「牛 奶」「Whole-Milk」「whole milk」当同一个） */
const loose = (norm, s) => norm(s).replace(/[^\p{L}\p{N}]/gu, "");

/** 查到的候选花费 → 标出「名字和物品（或别名）写法一样」的（exact，默认勾上；大小写、空格、标点、全角半角不同都算一样），其余只是名字里带这个词（默认不勾）；排序：exact 在前，同组新 → 旧 */
export function splitCandidates(rows, terms, norm) {   // terms 传不带中文部分的（matchTerms(…, false)）：补出来的词只算相近
  const keys = new Set(terms.map((x) => loose(norm, x)));
  return (rows || []).map((r) => ({ ...r, exact: keys.has(loose(norm, r.name)) }))
    .sort((a, b) => Number(b.exact) - Number(a.exact) || String(b.purchased_at).localeCompare(String(a.purchased_at)) || String(a.id).localeCompare(String(b.id)));
}

/** 一笔的单价：只算金额 > 0 且数量 > 0 的（退款、没填数量的不算） */
export function unitPrice(p) {
  const a = num(p.amount), q = num(p.quantity);
  return a != null && q != null && a > 0 && q > 0 ? r2(a / q) : null;
}

/** 汇总，按币种分开（不混加）：
 *  [{ currency, n（买了几次，只数金额 > 0 的）, sum（净花费，退款扣掉）, qty（买了几件，只加正数笔）, avg（平均单价 = 有数量的几笔的金额合计 ÷ 数量合计，没有则 null） }]
 *  次数最多的币种排前。没有任何金额的笔数不计入。 */
export function spendSummary(rows) {
  const by = new Map();
  for (const p of rows || []) {
    const a = num(p.amount); if (a == null) continue;
    const cur = p.currency || "";
    const r = by.get(cur) || { currency: cur, n: 0, sum: 0, qty: 0, pricedAmt: 0, pricedQty: 0 };
    r.sum = r2(r.sum + a);
    if (a > 0) {
      r.n++;
      const q = num(p.quantity);
      if (q != null && q > 0) { r.qty = r2(r.qty + q); r.pricedAmt = r2(r.pricedAmt + a); r.pricedQty = r2(r.pricedQty + q); }
    }
    by.set(cur, r);
  }
  return [...by.values()].sort((x, y) => y.n - x.n).map(({ pricedAmt, pricedQty, ...r }) => ({ ...r, avg: pricedQty > 0 ? r2(pricedAmt / pricedQty) : null }));
}
