/* 录入购物「存放位置」的交互（渲染和读写在 scan-place.js）：换房产 / 车辆 → 房间换成它的；换房间 → 点位换成它的；
 * 换分类 / 改名称 → 自己没选过位置的行，重新按「上次放的 → 分类猜」预选；选了已有物品 → 灰字写它现在放在哪里。 */
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { visibleLocation } from "../core/place-text.js";
import { ensureVehicle, roomOptions, roomsOf, spotOptions } from "./place-picker.js";
import { defaultOwner, guessRoom } from "./scan-place.js";
import { placeInfo, rememberedPlace } from "./scan-place-memory.js";

const row = (e) => e.target.closest?.("#scanForm .scan-row");
const q = (r, n) => r.querySelector(`[name="${n}"]`);
/** 改了下拉的内容或值后，可搜索下拉（不冒泡的 change）跟着刷新文字 */
const poke = (el) => el?.dispatchEvent(new Event("change"));

/** 把这一行的位置整个设成 owner / room / spot：房间和点位的选项换成对应的，没有房间清单就隐藏下拉、露出提示 */
function fill(r, owner, roomId = "", spotId = "") {
  const room = q(r, "place_room"), spot = q(r, "place_spot"); if (!room || !spot) return;
  const has = roomsOf(owner).length > 0;
  room.innerHTML = roomOptions(owner, roomId); room.value = roomId; spot.innerHTML = spotOptions(roomId, spotId); spot.value = spotId;
  room.closest("label").hidden = spot.closest("label").hidden = !has; r.querySelector(".scan-place-note").hidden = has;
  poke(room); poke(spot);
}
const touched = (r) => !!(q(r, "place_room")?.dataset.touched || q(r, "place_owner")?.dataset.touched);

/** 自己没选过位置的行：按「上次放的 → 分类猜」预选（memOnly：打字时只看有没有上次放的，不重猜，免得每敲一个字都重画下拉） */
function autoPlace(r, memOnly = false) {
  const own = q(r, "place_owner"); if (!own || touched(r)) return;
  const mem = placeInfo(rememberedPlace(q(r, "name")?.value || ""));
  if (mem) { own.value = mem.owner; fill(r, mem.owner, mem.room, mem.spot); return; }
  if (memOnly) return;
  const owner = own.value || defaultOwner();
  fill(r, owner, guessRoom(owner, q(r, "cat")?.value)?.id || "");
}

function refreshHave(r) {
  const tg = q(r, "target")?.value || "", it = tg.startsWith("__") ? null : state.items.find((i) => i.id === tg), loc = it ? visibleLocation(it) : "", p = r.querySelector(".scan-have");
  if (p) { p.hidden = !loc; p.textContent = loc ? t("现放在：{loc}", { loc }) : ""; }
}

document.addEventListener("change", async (e) => {
  const r = row(e); if (!r) return;
  const n = e.target.name;
  if (n === "place_owner") {   // 换房产 / 车辆：选了车又还没有点位时先自动建默认的（后备箱、手套箱……）
    if (e.isTrusted) e.target.dataset.touched = "1";
    if (e.target.value.startsWith("a:")) await ensureVehicle(e.target.value.slice(2)).catch(() => {});
    fill(r, e.target.value, guessRoom(e.target.value, q(r, "cat")?.value)?.id || "");
  } else if (n === "place_room") {   // 换房间：点位换成这个房间的；自己选过房间就不再跟着分类变
    if (e.isTrusted) e.target.dataset.touched = "1";
    const spot = q(r, "place_spot"); spot.innerHTML = spotOptions(e.target.value, ""); poke(spot);
  } else if (n === "cat") autoPlace(r);
  setTimeout(() => refreshHave(r), 0);   // 「放进库存」被程序改（名称对上了已有物品）时不会触发 change，所以输入后也在下一拍读一次
});
document.addEventListener("input", (e) => { const r = row(e); if (r && e.target.name === "name") { autoPlace(r, true); setTimeout(() => refreshHave(r), 0); } });
