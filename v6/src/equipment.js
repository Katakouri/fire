import {getAll,put,audit} from "./db.js";

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const stamp=(value,lang)=>value?new Intl.DateTimeFormat(lang==="ar"?"ar-QA":"en-GB",{dateStyle:"medium"}).format(new Date(value)):"—";

export async function renderEquipment(t,lang){
  const [items,checks]=await Promise.all([getAll("equipment"),getAll("inspections")]);
  items.sort((a,b)=>a.name.localeCompare(b.name));
  checks.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const latest=new Map();
  for(const check of checks){if(!latest.has(check.equipmentId))latest.set(check.equipmentId,check);}
  return `
  <div class="page-heading"><div><div class="eyebrow">${t("workspace",lang)}</div><h1>${t("resources",lang)}</h1><p>${t("readinessSub",lang)}</p></div></div>
  <div class="safety-note">${t("equipmentCaution",lang)}</div>
  <div class="dashboard-grid">
    <section class="panel"><div class="panel-head"><div><h2>${t("addEquipment",lang)}</h2><p>${t("localData",lang)}</p></div><span class="metric-icon">＋</span></div>
      <form id="equipment-form" class="ops-form">
        <label>${t("equipmentName",lang)}<input name="name" maxlength="100" required></label>
        <div class="form-grid">
          <label>${t("category",lang)}<input name="category" maxlength="60" required></label>
          <label>${t("assetId",lang)}<input name="assetId" maxlength="50"></label>
        </div>
        <button class="button primary" type="submit">${t("addEquipment",lang)}</button>
      </form>
    </section>
    <section class="panel"><div class="panel-head"><div><h2>${t("addInspection",lang)}</h2><p>${t("inspectionHistory",lang)}</p></div><span class="metric-icon">✓</span></div>
      ${items.length?`<form id="inspection-form" class="ops-form">
        <label>${t("equipment",lang)}<select name="equipmentId" required>${items.map(item=>`<option value="${item.id}">${esc(item.name)} · ${esc(item.assetId||"—")}</option>`).join("")}</select></label>
        <div class="form-grid">
          <label>${t("inspectionType",lang)}<select name="type"><option value="routine">${t("routine",lang)}</option><option value="postUse">${t("postUse",lang)}</option><option value="defect">${t("defect",lang)}</option></select></label>
          <label>${t("inspector",lang)}<input name="inspector" maxlength="90" required></label>
        </div>
        <label>${t("inspectionResult",lang)}<select name="result"><option value="pass">${t("pass",lang)}</option><option value="fail">${t("fail",lang)}</option></select></label>
        <label>${t("inspectionNotes",lang)}<input name="notes" maxlength="500"></label>
        <button class="button primary" type="submit">${t("addInspection",lang)}</button>
      </form>`:`<div class="empty-state"><b>${t("noResources",lang)}</b></div>`}
    </section>
  </div>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("equipment",lang)} · ${items.length}</h2><p>${t("verifiedOnly",lang)}</p></div></div>
  ${items.length?`<div class="table-wrap"><table><thead><tr><th>${t("equipmentName",lang)}</th><th>${t("category",lang)}</th><th>${t("status",lang)}</th><th>${t("lastInspection",lang)}</th><th>${t("inspector",lang)}</th></tr></thead><tbody>${items.map(item=>{const check=latest.get(item.id);return `<tr><td><span class="resource-name">${esc(item.name)}</span><span class="resource-sub">${esc(item.assetId||"—")}</span></td><td>${esc(item.category)}</td><td><span class="status-pill ${item.status==="available"?"closed":""}">${t(item.status==="available"?"available":item.status==="maintenance"?"maintenance":"unverified",lang)}</span></td><td>${check?stamp(check.createdAt,lang):t("neverInspected",lang)}</td><td>${check?esc(check.inspector):"—"}</td></tr>`;}).join("")}</tbody></table></div>`:`<div class="empty-state"><b>${t("noResources",lang)}</b></div>`}
  </section>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("inspectionHistory",lang)} · ${checks.length}</h2></div></div>
  ${checks.length?`<div class="table-wrap"><table><thead><tr><th>${t("equipment",lang)}</th><th>${t("inspectionType",lang)}</th><th>${t("inspector",lang)}</th><th>${t("inspectionResult",lang)}</th><th>${t("date",lang)}</th></tr></thead><tbody>${checks.map(check=>{const item=items.find(x=>x.id===check.equipmentId);return `<tr><td>${esc(item?.name||"—")}</td><td>${t(check.type,lang)}</td><td>${esc(check.inspector)}</td><td><span class="status-pill ${check.result==="pass"?"closed":""}">${t(check.result==="pass"?"passed":"failed",lang)}</span></td><td>${stamp(check.createdAt,lang)}</td></tr>`;}).join("")}</tbody></table></div>`:`<div class="empty-state"><b>${t("noInspections",lang)}</b></div>`}
  </section>`;
}

export function bindEquipment(root,{t,lang,toast,refresh}){
  root.querySelector("#equipment-form")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const record={id:crypto.randomUUID(),name:data.name.trim(),category:data.category.trim(),assetId:data.assetId.trim(),status:"unverified",verified:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    if(!record.name||!record.category)return;
    await put("equipment",record);await audit("equipment.created",record.id);
    toast(t("equipmentSaved",lang));await refresh();
  });
  root.querySelector("#inspection-form")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const equipment=await getAll("equipment");
    const item=equipment.find(x=>x.id===data.equipmentId);
    if(!item||!data.inspector.trim())return;
    const now=new Date().toISOString();
    const record={id:crypto.randomUUID(),equipmentId:item.id,type:data.type,inspector:data.inspector.trim(),result:data.result,notes:data.notes.trim(),createdAt:now};
    await put("inspections",record);
    item.verified=data.result==="pass";
    item.status=data.result==="pass"?"available":"maintenance";
    item.updatedAt=now;
    item.lastInspectionAt=now;
    await put("equipment",item);
    await audit("equipment.inspection.recorded",{equipmentId:item.id,inspectionId:record.id,result:record.result});
    toast(t("inspectionSaved",lang));await refresh();
  });
}
