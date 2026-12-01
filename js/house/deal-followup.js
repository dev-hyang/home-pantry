/* 已交割交易的「交割后跟进」（纯函数，不碰页面 / 数据库）：
 *  交割之后还可能有最后一期账单、退款、取消自动扣款没做完。交易标为已交割后，「交割后」和「补充事项」两个阶段里没做完的事项
 *  在交割日后的一段时间内继续出现在提醒里（有日期的按日期提醒，没日期的汇总成一条）；更早的交易不再提醒，避免旧数据刷屏。 */
export const FOLLOWUP_STAGES = ["post_closing", "special"];
export const FOLLOWUP_DAYS = 120;

const MS_DAY = 86400000;
/** 交割日（没填就用关闭时间）；都没有返回 "" */
const closedDay = (deal) => deal.closing_on || (deal.closed_at || deal.updated_at || "").slice(0, 10);

/** 这笔交易是不是还在跟进期内：已交割、交割日距今不超过 FOLLOWUP_DAYS 天（没有任何日期的当作在期内） */
export function inFollowupWindow(deal, today = new Date()) {
  if (deal.outcome !== "closed") return false;
  const day = closedDay(deal);
  if (!day) return true;
  const age = Math.floor((today - new Date(`${day}T00:00:00`)) / MS_DAY);   // 按整天算：第 120 天当天还在期内
  return Number.isNaN(age) || age <= FOLLOWUP_DAYS;
}
/** 交割后还没做完的事项（没做完 = 没勾选也没跳过；只看交割后 / 补充事项阶段） */
export const followupOpen = (tasks) => tasks.filter((x) => FOLLOWUP_STAGES.includes(x.stage) && !x.done && !x.skipped);
