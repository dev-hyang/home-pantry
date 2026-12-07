/* 录入购物：一行花费记到哪件物品上（purchases.item_id）。纯函数，不碰页面，方便测试。
 * 以前只有「选了一件已有物品」的行才写 item_id；新建物品的行（刚建好的那件）和「只记花费」的行都写成空，
 * 物品详情页的「关联花费」就找不到它们。现在：
 *   · 选了已有物品         → 那一件
 *   · 新建物品（__new）     → 同一批刚建好的那一件（newIds：规范化名称 → 物品 id）
 *   · 只记花费（__skip）    → 名字（含别名）写法一样的已有物品，不入库、不改库存；找不到就空
 *   · 手续费 / 税等（fee）  → 空（不属于某件物品） */
export function spendItemId({ row, item, newIds, find, norm }) {
  if (row.fee) return null;
  if (item?.id) return item.id;
  if (row.target === "__new") return newIds.get(norm(row.name)) || newIds.get(norm(String(row.name).slice(0, 60))) || null;   // 物品名最长 60 个字，建物品时截断过，长名字（网购标题）按截断后的找
  if (row.target === "__skip") return find(row.name)?.id || null;
  return null;
}
