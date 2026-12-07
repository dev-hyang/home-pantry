/* 「添加房间」「添加点位」的表单（2026-12-01.12）：页面里自己画的 <dialog>（和加入购物车同一套 ask-dlg）——电脑居中、手机贴底，
 * 不在按钮下面展开，免得挤压现有排版。Esc / 点背景 / 取消都是不加。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { ROOM_GROUPS } from "../core/rooms-data.js";

const field = (label, control) => `<label class="pf-field">${esc(t(label))}${control}</label>`;
const input = (name, ph = "", max = 30) => `<input name="${name}" maxlength="${max}" autocomplete="off"${ph ? ` placeholder="${esc(t(ph))}"` : ""}>`;
const select = (name, opts, cur) => `<select name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
/** 中英文名两个字段的先后：中文界面中文在前，英文界面英文在前 */
const nameFields = () => { const zh = field("中文名", input("zh")), en = field("英文名", input("en", "英文名（选填）", 40)); return lang === "en" ? en + zh : zh + en; };

/** read(form) 返回结果对象，或一句错误提示（字符串，显示在表单里，不关框） */
function ask(title, body, okText, read) {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    dlg.className = "ask-dlg"; dlg.setAttribute("aria-labelledby", "placeAskTitle");
    dlg.innerHTML = `<form class="ask-form" novalidate><h3 id="placeAskTitle">${esc(title)}</h3>${body}<p class="form-error ask-err" role="alert"></p>
      <div class="ui-acts ask-acts"><button type="button" class="ui-btn" data-tone="ghost" data-ask="cancel">${esc(t("取消"))}</button><button type="submit" class="ui-btn ask-ok" data-tone="primary">${esc(okText)}</button></div></form>`;
    document.body.appendChild(dlg);
    let done = false;
    const finish = (v) => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    dlg.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = read(e.target);
      if (typeof v === "string") { dlg.querySelector(".ask-err").textContent = v; return; }
      finish(v);
    });
    dlg.querySelector('[data-ask="cancel"]').addEventListener("click", () => finish(null));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); finish(null); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) finish(null); });
    dlg.showModal();
    dlg.querySelector("input")?.focus({ preventScroll: true });
  });
}
const names = (f) => ({ zh: f.zh.value.trim(), en: f.en.value.trim() });
const needZh = (n) => (n.zh ? null : t("请填中文名。"));

/** 新房间：{ zh, en, group, on } 或 null；车辆的区域（vehicle）没有所属分组 */
export const askRoom = ({ vehicle = false } = {}) => ask(t(vehicle ? "添加区域" : "添加房间"),
  `${nameFields()}${vehicle ? "" : field("所属分组", select("group", ROOM_GROUPS.map((g) => [g.id, t(g.zh)]), "living"))}
   <label class="check-inline pf-check"><input type="checkbox" name="on" checked><span>${esc(t("立即启用"))}</span></label>`, t("添加"),
  (f) => needZh(names(f)) || { ...names(f), group: f.group?.value, on: f.on.checked });

/** 新点位：rooms = [{ id, label }]，roomId = 默认房间（当前展开的那个）。返回 { zh, en, built_in, roomId } 或 null */
export const askSpot = (rooms, roomId, { vehicle = false } = {}) => ask(t("添加点位"),
  `${nameFields()}${vehicle ? "" : field("类型", select("kind", [["furniture", t("家具 / 家电")], ["built_in", t("房屋自带")]], "furniture"))}
   ${field("所在房间", select("room", rooms.map((r) => [r.id, r.label]), roomId))}`, t("添加"),
  (f) => needZh(names(f)) || { ...names(f), built_in: f.kind?.value === "built_in", roomId: f.room.value });

/** 按方位拆分：dirs = [{ id, zh, en }]，默认全选。返回选中的方位 id 列表或 null */
export const askSplit = (spotName, dirs) => ask(t("按方位拆分"),
  `<p class="muted">${esc(t("把「{name}」拆成几个方位的点位：", { name: spotName }))}</p>
   ${dirs.map((d) => `<label class="check-inline pf-check"><input type="checkbox" name="dir" value="${d.id}" checked><span>${esc(lang === "en" ? d.en : d.zh)}</span></label>`).join("")}`, t("拆分"),
  (f) => { const v = [...f.querySelectorAll('input[name="dir"]:checked')].map((x) => x.value); return v.length ? v : t("至少选一个方位。"); });
