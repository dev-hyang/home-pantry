import{a as $,d as b,i as g,t as f,u as m,x as h}from"./chunk-GOED2T2N.js";import"./chunk-UL4GTUBC.js";import{a as v}from"./chunk-34PZK5VE.js";import"./chunk-U7BPE6PK.js";import"./chunk-WK25NR6N.js";import{a as u}from"./chunk-MKBDNHQI.js";import"./chunk-ONWPSODS.js";import"./chunk-TZBLDSUG.js";import{a as n}from"./chunk-FAXFAEM3.js";import{f as s}from"./chunk-NW4RYLOM.js";import{j as p,l as a}from"./chunk-Q3XHWZ5Y.js";var d=()=>n.locUi||={q:""},y=(t,o)=>`<span class="ui-badge" data-size="sm"${o?` data-tone="${o}"`:""} data-soft>${s(t)}</span>`,x=t=>t.custom&&!f(t.name);function q(t){let o=g(n,t.name),e=m(t.name),i=x(t),l=[{label:a("重命名 / 英文名"),action:"loc-edit",data:{name:t.name}}],c=(t.custom?y(t.replaces?a("已改名"):a("自定义"),"accent"):"")+(i?y(a("缺英文名"),"caution"):""),r=`${o?a("{n} 件物品 / 设备",{n:o}):a("还没放东西")}${t.replaces?` · ${a("原为“{name}”",{name:a(t.replaces)})}`:""}`;return`<li class="ui-row spot-row2" data-variant="record" ${v(l,a(t.name))}>
    <div class="spot-main"><div class="spot-name"><b>${s(a(t.name))}</b>${c}</div>${e?`<small class="spot-sub">${s(e)}</small>`:""}<small class="spot-sub">${s(r)}</small></div>
    <span class="spot-quick"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="loc-edit" data-name="${s(t.name)}">${a("重命名")}</button></span>
    ${u(l,{label:`${a(t.name)} · ${a("更多操作")}`})}
  </li>`}function z(t){let o=[...window.LOCATION_GROUPS,$].map(e=>`<option value="${e.id}" ${(t.grp||"custom")===e.id?"selected":""}>${s(a(e.name))}</option>`).join("");return`<form id="locForm" class="panel">
    <div class="section-head" style="margin-bottom:8px"><h3 style="font-size:16px">${t.oldName?a("重命名：{name}",{name:a(t.oldName)}):a("新位置")}</h3>
      <p>${t.oldName?a("用到这个位置的物品和设备会一起改名"):a("会出现在物品 / 设备的位置下拉里，全家共用")}</p></div>
    <div class="form-grid">
      <label>${a("位置名")}<input name="name" required maxlength="20" placeholder="${a("例如：Emma 的房间、车库架子")}" value="${s(t.name||"")}"></label>
      <label>${a("英文名")}<input name="en" maxlength="60" placeholder="${s(a("英文名（选填）"))}" value="${s(p(t.name)?.en||"")}"></label>
      <label>${a("所在分组")}<select name="grp">${o}</select></label>
    </div>
    <div class="ui-acts" style="margin-top:10px"><button type="submit" class="ui-btn" data-size="sm" data-tone="primary">${a("保存")}</button>
      <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="loc-cancel">${a("取消")}</button>
      ${t.id?`<span class="spacer"></span><button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="loc-del" data-id="${t.id}">${a("删除")}</button>`:""}</div>
  </form>`}var L=t=>[t.name,a(t.name),m(t.name)].join(" ").toLowerCase();function w(){let t=d().q.trim().toLowerCase();return b().map(e=>{let i=e.locs.filter(r=>!t||L(r).includes(t));if(t&&!i.length)return"";let l=e.locs.filter(x).length,c=`${a("{n} 个位置",{n:e.locs.length})} · ${a("缺英文名 {n}",{n:l})}`;return`<details class="room-group" open><summary class="sub-legend"><span class="grp-title"><b>${s(a(e.name))}</b><small class="grp-stats">${s(c)}</small></span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
      <div class="cat-rows"><ul class="spot-list">${i.map(q).join("")}</ul>
        <p class="room-acts"><button type="button" class="ui-btn" data-size="sm" data-action="loc-new" data-grp="${e.id}">＋ ${a("新位置")}</button></p></div></details>`}).join("")||`<p class="muted">${a("没有匹配的位置")}</p>`}function O(){let t=n.locForm;return`${t?z(t):""}
    <p class="muted" style="margin:0 0 10px;font-size:13px">${a("按房间分组，物品 / 设备的位置下拉也按这个分组显示；下拉末尾的“＋ 新位置…”可以边填边加。")}</p>
    <div class="cat-bar"><input id="locQ" type="search" autocomplete="off" aria-label="${s(a("搜索位置"))}" placeholder="${s(a("搜索位置（中文 / English）"))}" value="${s(d().q)}"></div>
    <div id="locList">${w()}</div>`}document.addEventListener("input",t=>{if(t.target.id!=="locQ")return;d().q=t.target.value;let o=document.getElementById("locList");o&&(o.innerHTML=w())});function R(){return`<section class="section"><div class="settings">${n.route?.q?.get("sec")==="locations"?O():h()}</div></section>`}export{R as viewPantrySettings};
