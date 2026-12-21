/* 商店归一（纯函数，没有界面；商店洞察、花费 → 收款方都用这一份，Node 测试也引用）。
 * 对账单、小票、网购上同一家店写法很多（COSTCO WHSE BLOOMINGDALE、WWW COSTCO COM、Costco Wholesale），显示时归成一家，
 * 数据库里的原店名不改（门店地点、线上线下的信息要留着）。顺序：
 *   1. 不算商店的单独一组：Costco Gas（加油）、Amazon Prime（会员）——kind = "other"
 *   2. 常去的商店：原店名里「整词包含」商店名（WWW COSTCO COM 含 costco），或去掉标点后以它开头（Weee! → WEEE INC）
 *   3. 内置品牌（Amazon、Costco、Walmart、Target、Aldi、Jewel-Osco、Weee!、Trader Joe's、Whole Foods、H Mart …）
 *   4. 都对不上：同一批店名里有更短的是它的开头就并过去（AMAZON MKTPL → Amazon），否则用原名
 * 渠道 channel：网购 online（www / .com / online / MKTPL，或只在网上卖的 Amazon、Weee!）；其余算门店 store。 */

/** 只留字母、数字、汉字，小写，单词之间一个空格：Jewel-Osco → "jewel osco" */
export const brandText = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9\u3040-\u9fff]+/g, " ").trim();
/** 只留字母、汉字（去掉门店号、电话）：WEEE INC. 510-573-4967 → "weeeinc" */
export const brandKey = (v) => String(v || "").toLowerCase().replace(/[^a-z\u3040-\u9fff]+/g, "");

/** 不是商店的：转账给人、取现、支票、转账、存款 */
const TRANSFER = /^(zelle|venmo|paypal|cashapp|squarecash|withdrawal|atm|check|cheque|transfer|deposit|onlinetransfer)/;
/** 同名但不是购物：加油站、会员费（排在品牌前面） */
const OTHER = [[/costco\s*gas/i, "Costco Gas"], [/amazon\s*prime|amzn\s*prime|prime\s*video|primevideo/i, "Amazon Prime"]];
/** 内置品牌：[规则, 名字, 只在网上卖] */
export const BRANDS = [
  [/\bamazon|\bamzn/i, "Amazon", true],
  [/costco/i, "Costco"],
  [/wal-?mart|\bwm\s+supercenter/i, "Walmart"],
  [/\btarget\b/i, "Target"],
  [/\baldi\b/i, "Aldi"],
  [/\bjewel\b/i, "Jewel-Osco"],
  [/\bweee\b/i, "Weee!", true],
  [/trader\s*joe/i, "Trader Joe's"],
  [/whole\s*foods|wholefds/i, "Whole Foods"],
  [/\bh\s*mart\b|\bhmart\b/i, "H Mart"],
  [/mariano/i, "Mariano's"],
  [/meijer/i, "Meijer"],
];
const ONLINE = /\bwww\b|\.com\b|\bcom\b|online|mktpl|mktp\b|marketplace|instacart/i;
/** 网购还是门店 */
export const channelOf = (raw, onlineOnly = false) => (onlineOnly || ONLINE.test(String(raw || "")) ? "online" : "store");

/** 做一个归一函数：stores = 这一批用到的原店名（第 4 步的「开头相同」只在这一批里找），shops = 常去的商店 [{ id, name }]
 *  返回 (原店名) → { key, name, kind: "shop" | "other" | ""（转账、空）, channel } */
export function brandCanonFor(stores = [], shops = []) {
  const S = shops.map((s) => ({ s, txt: brandText(s.name), k: brandKey(s.name) })).filter((x) => x.k.length >= 3).sort((a, b) => b.k.length - a.k.length);
  const raw = new Map();
  for (const v of stores) { const k = brandKey(v); if (k && !raw.has(k)) raw.set(k, String(v).trim()); }
  const keys = [...raw.keys()].sort((a, b) => a.length - b.length);
  const memo = new Map();
  const canon = (v) => {
    const k = brandKey(v), txt = ` ${brandText(v)} `;
    if (!k || TRANSFER.test(k)) return { key: "", name: "", kind: "", channel: "store" };
    const other = OTHER.find(([re]) => re.test(v));
    if (other) return { key: `b:${brandKey(other[1])}`, name: other[1], kind: "other", channel: channelOf(v) };
    const brand = BRANDS.find(([re]) => re.test(v)), onlineOnly = !!brand?.[2];
    const shop = S.find((x) => txt.includes(` ${x.txt} `) || k.startsWith(x.k));
    if (shop) return { key: `shop:${shop.s.id}`, name: shop.s.name, kind: "shop", channel: channelOf(v, onlineOnly) };
    if (brand) return { key: `b:${brandKey(brand[1])}`, name: brand[1], kind: "shop", channel: channelOf(v, onlineOnly) };
    const base = keys.find((x) => x.length >= 4 && x !== k && k.startsWith(x)) || k;
    return { key: base, name: base === k ? String(v).trim() : raw.get(base), kind: "shop", channel: channelOf(v) };
  };
  return (v) => { const m = String(v ?? ""); if (!memo.has(m)) memo.set(m, canon(m)); return memo.get(m); };
}

const addTo = (g, a) => {
  g.total += a.total; g.count += a.count;
  for (const [k, v] of Object.entries(a.byL2 || {})) g.byL2[k] = (g.byL2[k] || 0) + v;
  if ((a.last || "") > (g.last || "")) g.last = a.last;
};
/** 收款方排行合并：list = [{ key, name, total, count, byL2, last }]；只合并对得上常去的商店 / 内置品牌、且有两种以上写法的，
 *  合成的一行 { key: "g:…", name, total, count, byL2, last, members: [{ key, name, total, count, channel }] }（members 按金额排）；其余原样（未排序） */
export function groupByBrand(list, shops = []) {
  const canon = brandCanonFor([], shops), by = new Map(), out = [];
  for (const a of list) {
    const c = a.key === "__none__" ? null : canon(a.name);
    if (!c || !/^(shop|b):/.test(c.key)) { out.push(a); continue; }
    const gk = `g:${c.key}`;
    let g = by.get(gk);
    if (!g) by.set(gk, g = { key: gk, name: c.name, total: 0, count: 0, byL2: {}, last: "", members: [], src: [] });
    addTo(g, a); g.src.push(a); g.members.push({ key: a.key, name: a.name, total: a.total, count: a.count, channel: c.channel });
  }
  for (const { src, ...g } of by.values()) {
    if (src.length === 1) { out.push(src[0]); continue; }
    g.members.sort((x, y) => y.total - x.total); out.push(g);
  }
  return out;
}
/** 门店 / 网购小计：{ store, online } */
export const channelSums = (members) => members.reduce((s, m) => ({ ...s, [m.channel]: s[m.channel] + m.total }), { store: 0, online: 0 });
