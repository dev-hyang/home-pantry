/* Closing statement（成交结算单）明细的纯逻辑：分组、去向、自动分类、合计与对账（不碰页面 / 数据库）。
 *  · 不分格式：ALTA Settlement Statement（卖方 / 买方各借、贷两栏）和 Closing Disclosure（CD）的卖方部分，都是「若干行 + 金额 + 借 / 贷方向」。
 *  · 只有「自己那一栏」的行参与计算；对方栏（side 不是自己）去向恒为 ref（历史参考），不进任何合计。
 *  · 合同成交价不在明细里，仍是交易的 price；这里只放费用、分摊、credit、还款。 */
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** 分组（和单据上的小标题对应；CD 和 ALTA 的常见名都有，可以按拿到的单据选最接近的） */
export const SECTIONS = [
  ["prorations", "分摊与调整（地税、HOA 等）"], ["title", "产权与托管费（Title & Escrow）"], ["government", "政府费用（记录费、转让税）"],
  ["commission", "佣金（Commission）"], ["hoa", "HOA 费用"], ["payoffs", "还款 / 结清（Payoffs）"], ["credits", "Credit / 补贴"], ["misc", "其他（Miscellaneous）"],
];
/** 去向：calc = 进税务 ⑥ 的卖出费用；ref = 对方栏的历史参考 */
export const BUCKETS = [
  ["sell_expense", "卖出费用", true], ["buyer_credit", "卖方 credit 给买方", true], ["tax_prorate", "地税分摊（给买方）", false], ["tax_paid", "卖方自己的地税", false],
  ["payoff_loan", "房贷还款（payoff）", false], ["payoff_other", "其他还款 / 结清", false], ["other", "其他（待判断）", false],
];
export const BUCKET_NAME = Object.fromEntries([...BUCKETS.map(([k, n]) => [k, n]), ["ref", "历史参考"]]);
export const CALC_BUCKETS = new Set(BUCKETS.filter((b) => b[2]).map((b) => b[0]));
/** 单据类型：[值, 名称, 一行说明]（说明显示在选项下面） */
export const FORM_TYPES = [
  ["alta", "ALTA Settlement Statement（ALTA 结算单）", "产权 / 托管公司用的行业通用结算单，卖方、买方各分借方和贷方两栏。现金交易最常见。"],
  ["cd", "Closing Disclosure（CD，成交披露表）", "有按揭贷款的买方拿到的标准 5 页表；卖方部分在 Seller-Paid 栏和 Summaries of Transactions。"],
  ["other", "其他", "旧版 HUD-1、手写或别的格式：照着单据的卖方那一栏录就行。"],
];

/** 按描述猜去向（只是默认值，可改）：先认最具体的（卖方自己的地税 / 还款 / 分摊 / credit），再认费用类，认不出来的归「其他（待判断）」 */
export function guessBucket(desc) {
  const s = String(desc || "").toLowerCase();
  if (/installment|property tax|real estate tax|地税|房产税/.test(s) && !/prorat|1-1|分摊/.test(s)) return "tax_paid";
  if (/prorat|分摊|county tax|taxes?\b.*\d{1,2}-\d{1,2}/.test(s)) return "tax_prorate";
  if (/payoff|pay off|结清|还款/.test(s)) return /assess|\bsa\b|hoa|special|摊款/.test(s) ? "payoff_other" : "payoff_loan";
  if (/seller credit|credit to buyer|concession|补贴|买方 credit/.test(s)) return "buyer_credit";
  if (/move[ -]?(in|out)? fee|搬家/.test(s)) return "other";
  if (/commission|佣金|brokerage|realty|broker\b|title|escrow|settlement|closing fee|recording|transfer tax|stamp|survey|attorney|lawyer|律师|产权|转让税|cpl|policy|clerk|\bpal\b|docs?\b|duplicate|wire|courier|notary|policy registration|bill fee|certificate/.test(s)) return "sell_expense";
  return "other";
}

/** 按描述猜分组（AI 没给或给了不认识的分组时用） */
export function sectionGuess(desc) {
  const s = String(desc || "").toLowerCase();
  if (/payoff|pay off|结清|还款/.test(s)) return "payoffs";
  if (/commission|佣金|brokerage|realty/.test(s)) return "commission";
  if (/tax|地税|prorat|分摊/.test(s)) return "prorations";
  if (/hoa|condo association|assessment|association/.test(s)) return "hoa";
  if (/recording|transfer|stamp|政府|转让/.test(s)) return "government";
  if (/title|escrow|cpl|policy|settlement|closing fee|attorney|产权/.test(s)) return "title";
  if (/credit|concession|补贴/.test(s)) return "credits";
  return "misc";
}
/** 自己那一栏的合计与分类小计。items = 这笔交易的明细行；own = 自己是哪一栏（卖出交易 seller）；price = 合同成交价 */
export function summarize(items, { own = "seller", price = null } = {}) {
  const mine = (items || []).filter((x) => x.side === own);
  const sum = (f) => r2(mine.filter(f).reduce((a, x) => a + (+x.amount || 0), 0));
  const debits = sum((x) => x.direction !== "credit"), credits = sum((x) => x.direction === "credit");
  const byBucket = {};
  for (const x of mine) { const k = x.bucket || "other"; byBucket[k] = r2((byBucket[k] || 0) + (x.direction === "credit" ? -x.amount : +x.amount)); }
  const expense = r2([...CALC_BUCKETS].reduce((a, k) => a + (byBucket[k] || 0), 0));   // 进 ⑥ 的合计（credit 行是负数，会自然冲掉）
  const hasPrice = price != null && price !== "";
  return { debits, credits, byBucket, expense, n: mine.length, computedDue: hasPrice ? r2(Number(price) + credits - debits) : null };
}

/** 对账：单据上印的数 vs 自己录的数；diff 为 0 = 对上了，null = 没填单据上的数（没法比） */
export function reconcile(head, sum, price) {
  const h = head || {}, has = (v) => v != null && v !== "";
  const diff = (printed, mine) => (has(printed) && mine != null ? r2(Number(printed) - mine) : null);
  return {
    due: diff(h.cash_to_seller, sum.computedDue),   // 单据的到手现金 − 按成交价和明细算出来的
    debits: diff(h.seller_debits, sum.debits),   // 单据的卖方借方合计 − 录入的借方合计（差额 = 还有这么多没录）
    credits: has(h.seller_credits) && has(price) ? r2(Number(h.seller_credits) - (Number(price) + sum.credits)) : null,
  };
}
/** 哪几项不一致：返回 rc 里差额不是 0 的键（due 到手现金 / debits 借方合计 / credits 贷方合计） */
export const diffKeys = (rc) => Object.entries(rc).filter(([, v]) => v != null && v !== 0).map(([k]) => k);
/** 全部对上（填了的都是 0）；一项都没填返回 null */
export function reconcileState(rc) { const v = Object.values(rc).filter((x) => x != null); return v.length ? v.every((x) => x === 0) : null; }
/** 明细行 → 税务 ⑥ 要带入的行（卖出费用 + 卖方 credit，只取自己那一栏；credit 方向的金额记负数） */
export const sellCostRows = (items, own = "seller") => (items || []).filter((x) => x.side === own && CALC_BUCKETS.has(x.bucket))
  .map((x) => ({ id: x.id, desc: x.label, amount: x.direction === "credit" ? -r2(x.amount) : r2(x.amount), on: x.on_date || null }));
