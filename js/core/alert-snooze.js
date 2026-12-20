/* 提醒「稍后提醒 / 跳过这一次」（2026-12-20.2，迁移 135 alert_snoozes，全家共用一份）。
 *   每条提醒有一个 key（提供方给的 it.key，没有就按 来源 | 房产 | 设备 | 链接 | 到期日 | 标题 拼一个）。
 *   延后：到那天（含）之前不出现在今日页、注意事项、各页「要处理」里；跳过这一次：until 为空，key 换了（下一期账单、下次保养、下个月的季节任务）才再出现。
 *   collectAlerts（core/alerts.js）调 splitSnoozed 分开；注意事项页底部列「已延后」，可以恢复。
 *   表还没建 / 读不到：当没有延后的，照常显示。 */
import { state } from "./state.js";
import { Store } from "./store.js";
import { todayISO } from "./util.js";
import { t } from "./i18n.js";
import { alertKey, canSkip, splitSnoozed as splitPure } from "./alert-snooze-lib.js";
export { alertKey, canSkip };

const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** 延后选项：[天数, 文字] */
export const SNOOZE_DAYS = [[1, "明天再提醒"], [7, "一周后再提醒"], [30, "一个月后再提醒"], [90, "三个月后再提醒"]];
/** 把提醒分成 [显示的, 已延后的]（规则见 alert-snooze-lib.js） */
export const splitSnoozed = (list) => splitPure(list, state.alertSnoozes, todayISO());

export async function loadSnoozes() {
  try { state.alertSnoozes = (await Store.listAlertSnoozes?.()) || []; } catch (e) { console.warn("[snooze]", e.message); state.alertSnoozes = []; }
}
/** days = 天数；null = 跳过这一次 */
export async function snoozeAlert(key, days) {
  const until = days == null ? null : addDays(days);
  const row = { key, until };
  state.alertSnoozes = [...(state.alertSnoozes || []).filter((s) => s.key !== key), row];   // 先在本机生效，页面马上不再显示
  await Store.setAlertSnooze(key, until);
  return until;
}
export async function unsnoozeAlert(key) {
  state.alertSnoozes = (state.alertSnoozes || []).filter((s) => s.key !== key);
  await Store.clearAlertSnooze(key);
}
/** 已延后那一行的说明：「1 月 20 日再提醒」/「这一次已跳过」 */
export const snoozeText = (until) => (until ? t("{d} 再提醒", { d: until }) : t("这一次已跳过"));
/** ⋮ 菜单里的一项（打开选择面板） */
export const snoozeMenuItem = (it) => ({ label: t("稍后提醒…"), action: "alert-snooze", data: { key: alertKey(it), title: it.title || "", skip: canSkip(it) ? "1" : "" } });
