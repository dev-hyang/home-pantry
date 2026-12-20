/* 提醒「稍后提醒 / 跳过这一次」的纯函数（Node 测试也引用）；读写和界面在 alert-snooze.js。 */
/** 提醒的 key：提供方没给就拼一个（标题会随语言变，能给 id 的提供方都自己给） */
export const alertKey = (it) => it.key || [it.source, it.property_id || "", it.asset_id || "", it.href || "", it.due || "", it.title || ""].join("|").slice(0, 300);
/** 跳过这一次只给有到期日 / 按月出现的（缺货、登录这类没有「下一次」） */
export const canSkip = (it) => !!it.due || it.source === "season";
/** 把提醒分成 [显示的, 已延后的]；snoozes = [{ key, until }]，today = YYYY-MM-DD；已延后的带 snoozedUntil（null = 跳过这一次） */
export function splitSnoozed(list, snoozes, today) {
  const m = new Map((snoozes || []).map((s) => [s.key, s])), shown = [], hidden = [];
  for (const it of list) {
    it.key = alertKey(it);
    const s = m.get(it.key);
    if (s && (s.until == null || s.until > today)) hidden.push(Object.assign(it, { snoozedUntil: s.until ?? null }));
    else shown.push(it);
  }
  return [shown, hidden];
}
