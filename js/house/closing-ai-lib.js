/* Closing statement 的 AI 读取：提示词和识别结果整理（纯函数，不碰页面 / 网络）。
 *  · 只要明细行和单据合计；分类（去向）不让 AI 判断，由 closing-lib 的 guessBucket 按描述猜，用户在页面上再改。
 *  · 不要姓名 / 地址 / parcel 号 / 贷款号 / 账号；描述只留公司名。 */
import { SECTIONS, sectionGuess } from "./closing-lib.js";

const SECTION_KEYS = SECTIONS.map((s) => s[0]);
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, "")); return Number.isFinite(n) ? n : null; };
const r2 = (n) => Math.round(n * 100) / 100;
const line = { desc: "short label, company names only", amount: 0, direction: "debit|credit", section: "prorations|title|government|commission|hoa|payoffs|credits|misc" };
export const SHAPE = { form_type: "alta|cd|other", closing_date: "YYYY-MM-DD or null", sale_price: "number or null",
  totals: { seller_debits: 0, seller_credits: 0, cash_to_seller: 0, buyer_debits: 0, buyer_credits: 0, buyer_cash: 0 }, seller_lines: [line], buyer_lines: [line] };

export const PROMPT = [
  "Photos / screenshots of a US real-estate SETTLEMENT STATEMENT for a home SALE: either an ALTA Settlement Statement (Seller and Buyer columns, each with Debit and Credit) or a Closing Disclosure (seller transaction summary / seller-paid columns).",
  "seller_lines = every itemised line that has an amount in the SELLER Debit or SELLER Credit column (or the seller side of a Closing Disclosure). direction = debit if the seller pays it, credit if the seller receives it. Skip: the Sale Price of Property / contract price line, the deposit / earnest money line, subtotal / total rows, Balance Due rows.",
  "buyer_lines = the same for the BUYER column: ALWAYS extract every itemised line in the Buyer Debit and Buyer Credit columns whenever that column is visible (an ALTA statement shows both sides on the same page); use an empty array only if the buyer column is really not on the page. Skip the same kinds of rows (the sale price, deposit, subtotals, balance rows).",
  "sale_price = Sale Price of Property (a number). totals: seller_debits / seller_credits / buyer_debits / buyer_credits = the SUBTOTALS row (the row labelled Subtotals, printed BEFORE the Balance Due rows), including the sale price in the credit column. Do NOT use the final TOTALS row printed after the Balance Due rows: it already includes the Balance Due and shows the same number on both sides. cash_to_seller = Balance Due TO Seller / Cash to Seller, buyer_cash = Balance Due FROM Buyer / Cash from Borrower; null when not visible.",
  "desc = the original label shortened; keep company names, but REMOVE person names, street addresses, parcel / PIN numbers, loan numbers and account numbers. amount = positive number. section = the closest of the listed values.",
  "Fill only what is clearly visible. Return exactly: " + JSON.stringify(SHAPE),
].join("\n");

const tidyLines = (arr, side) => (Array.isArray(arr) ? arr : []).map((r) => {
  const desc = String(r?.desc || "").trim().slice(0, 120), amount = Math.abs(num(r?.amount) ?? 0);
  return { desc, amount: r2(amount), side, direction: r?.direction === "credit" ? "credit" : "debit", section: SECTION_KEYS.includes(r?.section) ? r.section : sectionGuess(desc) };
}).filter((r) => r.desc && r.amount > 0);

/** 识别结果整理：金额取正数、分组只认认识的、日期 / 单据类型 / 合计做校验 */
export function tidy(d) {
  const tot = d?.totals || {}, t = (k) => { const n = num(tot[k]); return n == null ? null : r2(/cash/.test(k) ? n : Math.abs(n)); };
  return { form_type: ["alta", "cd", "other"].includes(d?.form_type) ? d.form_type : null, closing_date: /^\d{4}-\d{2}-\d{2}$/.test(d?.closing_date || "") ? d.closing_date : null,
    sale_price: num(d?.sale_price), totals: Object.fromEntries(["seller_debits", "seller_credits", "cash_to_seller", "buyer_debits", "buyer_credits", "buyer_cash"].map((k) => [k, t(k)])),
    seller: tidyLines(d?.seller_lines, "seller"), buyer: tidyLines(d?.buyer_lines, "buyer") };
}
/** 和已有明细比：同一栏、描述相同（忽略大小写和空格）、金额相同 = 已经录过；金额相同但描述不同 = 可能重复 */
export function dupOf(r, existing) {
  const key = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim(), same = (existing || []).filter((x) => x.side === r.side && Math.abs((+x.amount || 0) - r.amount) < 0.005);
  const hit = same.find((x) => key(x.label) === key(r.desc)); return hit ? { strong: true, row: hit } : same[0] ? { strong: false, row: same[0] } : null;
}
/** 读到的合计和读到的各行自检（不一致 = 常见是把最下面的 TOTALS 行当成了小计）：借方合计 = 卖方借方各行相加；贷方合计 = 成交价 + 卖方贷方各行；到手现金 = 成交价 + 贷方行 − 借方行。返回要提示的项 */
export function checkTotals(d) {
  const sum = (dir) => r2(d.seller.filter((x) => x.direction === dir).reduce((a, x) => a + x.amount, 0)), debits = sum("debit"), credits = sum("credit"), P = d.sale_price, T = d.totals, out = [];
  const off = (a, b) => a != null && b != null && Math.abs(a - b) > 0.01;
  if (off(T.seller_debits, debits)) out.push({ k: "debits", printed: T.seller_debits, lines: debits });
  if (P != null && off(T.seller_credits, r2(P + credits))) out.push({ k: "credits", printed: T.seller_credits, lines: r2(P + credits) });
  if (P != null && off(T.cash_to_seller, r2(P + credits - debits))) out.push({ k: "cash", printed: T.cash_to_seller, lines: r2(P + credits - debits) });
  return out;
}
