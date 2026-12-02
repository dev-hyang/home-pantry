/* 物品名称对照（2026-11-07）：手动添加物品、录入购物、记一笔花费 都可能新建 / 关联物品，
 * 同一样东西写法稍有不同（大小写、空格、全角半角、「鸡蛋」/「鸡蛋 」、eggs / egg）就会变成两件。这里统一：
 *   normName  —— 比较用的写法：NFKC（全角 → 半角）、去首尾空格、空白合一、小写、去掉英文复数 s
 *   findItem  —— 写法一样的那一件（视为同一件）
 *   similarItems —— 相近的几件（一个包含另一个，或只差一个字），给「是不是这件？」的提示
 * 只看内存里的物品（state.items），不查数据库。 */
import { state } from "./state.js";
import { spaceOf } from "./util.js";

export function normName(n) {
  let s = String(n ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  if (/^[a-z ]+$/.test(s) && s.length > 3) s = s.replace(/([^s])s$/, "$1");   // eggs → egg、apples → apple；glass 不动
  return s;
}
const pool = (spaces) => (state.items || []).filter((i) => !spaces || spaces.includes(spaceOf(i.category)));

/** 录入购物时拿来对照名称 / 匹配已有物品的组别：日常、汽车房屋，家居耐用品模块开着的话再加耐用品（买了床品、电器也能对上已有那一条） */
export const scanSpaces = () => ["pantry", "house", ...(state.gearEnabled ? ["gear"] : [])];

/** 同一件：规范化后名字一样；exceptId = 正在编辑的那件自己 */
export function findItem(name, { spaces = null, exceptId = null } = {}) {
  const k = normName(name); if (!k) return null;
  const byName = pool(spaces).find((i) => i.id !== exceptId && normName(i.name) === k);
  if (byName) return byName;
  const al = (state.itemAliases || []).find((a) => normName(a.alias) === k);   // 别名（迁移 066）：牛奶 / milk
  return al ? pool(spaces).find((i) => i.id === al.item_id && i.id !== exceptId) || null : null;
}

/** 一个字的差别（替换 / 多一个 / 少一个），只对短名字有意义 */
function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}
/** 中英文互译的判断由 item-names.js 注册（要用站内字典，这个文件不引用 i18n，方便单独测试）；没注册就一律不算 */
let cross = () => false;
export const setCrossMatch = (fn) => { cross = fn; };
/** 相近的物品（不含写法完全一样的那件）：一个名字包含另一个（至少 2 个字），或短名字只差一个字；最多 limit 件 */
export function similarItems(name, { spaces = null, exceptId = null, limit = 3 } = {}) {
  const k = normName(name); if (k.length < 2) return [];
  return pool(spaces).filter((i) => {
    if (i.id === exceptId) return false;
    const o = normName(i.name); if (!o || o === k) return false;
    return (o.length >= 2 && (o.includes(k) || k.includes(o))) || (k.length <= 8 && oneEdit(k, o)) || cross(name, i.name);
  }).slice(0, limit);
}

/** 卡 / 账单 / 设备这类「可以同名但多半是重复」的记录：第一次保存先提醒（返回 true = 先停下），同一个疑似对象再点一次就放行 */
export function dupOnce(form, hitId) {
  if (!hitId) { delete form.dataset.dupAck; return false; }
  if (form.dataset.dupAck === String(hitId)) return false;
  form.dataset.dupAck = String(hitId); return true;
}
/** 输入框联想：已有物品的名字（去重） */
export const itemNameOptions = (spaces = null) => { const ids = new Set(pool(spaces).map((i) => i.id)); return [...new Set([...pool(spaces).map((i) => i.name), ...(state.itemAliases || []).filter((a) => ids.has(a.item_id)).map((a) => a.alias)])].sort((a, b) => a.localeCompare(b)); };
/** 这件物品的别名 */
export const aliasesOf = (itemId) => (state.itemAliases || []).filter((a) => a.item_id === itemId && !a.lang).map((a) => a.alias);   // 普通别名（带 lang 的是「另一语言名称」，见 item-names.js）
