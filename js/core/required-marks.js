/* 必填项标记：给带 required 的输入框 / 下拉 / 文本框
 *  ① 补 aria-required="true"（读屏软件会念「必填」）；
 *  ② 在它的标签文字后面加一个红色「*」（装饰，读屏忽略）；
 *  ③ 离开时是空的就标 aria-invalid="true"（红边框），一输入 / 一选择就去掉。
 * 只加属性和一个小标记，不改各表单自己的校验和提交。表单重画 / 弹窗新开由 MutationObserver 补上。 */
const SEL = "input[required], select[required], textarea[required]";
const SKIP = new Set(["hidden", "checkbox", "radio", "button", "submit", "file"]);

const star = () => { const i = document.createElement("i"); i.className = "req-star"; i.setAttribute("aria-hidden", "true"); i.textContent = "*"; return i; };

/** 标签：<label>文字<input></label> → 把开头的文字包进 span 再接星号（星号和文字同一个 flex / grid 子项）；<label for> 单独一个 → 直接接在末尾 */
function addStar(el) {
  const wrap = el.closest("label");
  const lab = wrap || (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null);
  if (!lab || lab.querySelector(".req-star")) return;
  if (!wrap) { lab.appendChild(star()); return; }
  const first = [...wrap.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
  if (!first) return;
  const span = document.createElement("span"); span.className = "req-lbl";
  first.replaceWith(span); span.append(first, star());
}

function mark(el) {
  if (el.dataset.req || SKIP.has(el.type)) return;
  el.dataset.req = "1"; el.setAttribute("aria-required", "true"); addStar(el);
}

const scan = (root = document) => root.querySelectorAll(SEL).forEach(mark);

export function initRequiredMarks() {
  new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.(SEL)) mark(n); scan(n); } })
    .observe(document.body, { childList: true, subtree: true });
  document.addEventListener("focusout", (e) => { const el = e.target; if (el.dataset?.req && !String(el.value ?? "").trim()) el.setAttribute("aria-invalid", "true"); });
  const clear = (e) => { const el = e.target; if (el.getAttribute?.("aria-invalid") === "true" && String(el.value ?? "").trim()) el.removeAttribute("aria-invalid"); };
  document.addEventListener("input", clear); document.addEventListener("change", clear);
  scan();
}
