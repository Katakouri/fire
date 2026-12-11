import {t,messages} from "./i18n.js";
import {getAll,put,audit,exportSnapshot} from "./db.js";
import {renderCrews,renderBA,bindOperations} from "./operations.js";
import {renderEquipment,bindEquipment} from "./equipment.js";
let lang = localStorage.getItem("frmcc-v6-lang") || "ar";
let theme = localStorage.getItem("frmcc-v6-theme") || "dark";
let currentView = "dashboard";
const root = document.querySelector("#view-root");
const dialog = document.querySelector("#incident-dialog");
const form = document.querySelector("#incident-form");
const $ = (selector,scope=document) => scope.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = value => new Intl.DateTimeFormat(lang==="ar"?"ar-QA":"en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(value));
function applyLanguage(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  $("#lang-toggle").textContent=lang==="ar"?"EN":"عربي";
  document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;el.textContent=t(key,lang);});
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{el.placeholder=t(el.dataset.i18nPlaceholder,lang);});
  $("#page-name").textContent=t(currentView,lang);
  render();
}
function applyTheme(){document.documentElement.dataset.theme=theme;localStorage.setItem("frmcc-v6-theme",theme);}
function toast(message,kind="success"){const el=document.createElement("div");el.className="toast "+kind;el.textContent=message;$("#toasts").append(el);setTimeout(()=>el.remove(),3200);}
function setView(view){currentView=view;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("#page-name").textContent=t(view,lang);$("#sidebar").classList.remove("open");render();}
function heading(kicker,title,sub,action=""){return `<div class="page-heading"><div><div class="eyebrow">${t(kicker,lang)}</div><h1>${t(title,lang)}</h1><p>${t(sub,lang)}</p></div>${action}</div>`;}
function metric(label,value,note,icon){return `<article class="metric-card"><div class="metric-top"><span>${t(label,lang)}</span><span class="metric-icon">${icon}</span></div><div class="metric-value">${value}</div><div class="metric-note">${t(note,lang)}</div></article>`;}
function empty(title,sub){return `<div class="empty-state"><b>${title}</b>${sub}</div>`;}
function incidentRow(item){const team=item.assignedTeam? t("team"+item.assignedTeam[0].toUpperCase()+item.assignedTeam.slice(1),lang):"—";return `<div class="incident-row"><span class="incident-stripe ${item.priority==="high"?"high":item.priority==="low"?"low":""}"></span><div><strong>${esc(item.title)}</strong><small>${esc(item.reference)} · ${esc(item.location||"—")} · ${esc(item.commander||"—")} · ${team} · ${fmtDate(item.createdAt)}</small></div><select class="incident-status-select" data-incident-status="${item.id}" aria-label="${t("updateStatus",lang)}">${["open","contained","resolved","closed"].map(status=>`<option value="${status}" ${item.status===status?"selected":""}>${t(status,lang)}</option>`).join("")}</select></div>`;}
async function dashboard(){
  const [incidents,equipment,crew]=await Promise.all([getAll("incidents"),getAll("equipment"),getAll("crews")]);
  const active=incidents.filter(x=>!["closed","resolved"].includes(x.status));
  const ready=equipment.filter(x=>x.status==="available"&&x.verified===true).length;
  const total=equipment.length;
  const rows=[...incidents].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
  return heading("overview","welcome","welcomeSub",`<button class="button primary" id="new-incident">${t("newIncident",lang)}</button>`)+
  `<div class="metric-grid">${metric("activeIncidents",active.length,"fromLocal","◎")}${metric("resourcesReady",total?`${ready}/${total}`:"—","verifiedOnly","▤")}${metric("openChecks",(await getAll("inspections")).filter(x=>x.status!=="closed").length,"pendingChecks","✓")}${metric("responseTeams",crew.length,"configured","♧")}</div>
  <div class="dashboard-grid"><section class="panel"><div class="panel-head"><div><h2>${t("incidentActivity",lang)}</h2><p>${t("incidentActivitySub",lang)}</p></div><button class="text-link" data-go="incidents">${t("viewAll",lang)} →</button></div><div class="incident-list">${rows.length?rows.map(incidentRow).join(""):empty(t("noIncidents",lang),t("noIncidentsSub",lang))}</div></section>
  <section class="panel"><div class="panel-head"><div><h2>${t("readiness",lang)}</h2><p>${t("readinessSub",lang)}</p></div><span class="metric-icon">▤</span></div><div class="readiness-list"><div class="readiness-item"><header><span>${t("available",lang)}</span><span>${total?Math.round(ready/total*100):0}%</span></header><div class="progress"><span style="width:${total?ready/total*100:0}%"></span></div></div><div class="readiness-item"><header><span>${t("maintenance",lang)}</span><span>${equipment.filter(x=>x.status==="maintenance").length}</span></header><div class="progress"><span style="width:${total?equipment.filter(x=>x.status==="maintenance").length/total*100:0}%"></span></div></div><div class="readiness-item"><header><span>${t("unverified",lang)}</span><span>${equipment.filter(x=>x.verified!==true).length}</span></header><div class="progress"><span style="width:${total?equipment.filter(x=>x.verified!==true).length/total*100:0}%"></span></div></div></div></section></div>
  <div class="lower-grid"><section class="panel"><div class="panel-head"><div><h2>${t("quickActions",lang)}</h2><p>${t("quickSub",lang)}</p></div></div><div class="quick-grid"><button class="quick-action" id="quick-incident"><span>＋</span><strong>${t("createIncident",lang)}</strong></button><button class="quick-action" data-go="resources"><span>▤</span><strong>${t("resources",lang)}</strong></button><button class="quick-action" data-go="safety"><span>⬡</span><strong>${t("safety",lang)}</strong></button><button class="quick-action" data-go="reports"><span>▧</span><strong>${t("reports",lang)}</strong></button></div></section><section class="panel"><div class="panel-head"><div><h2>${t("safetyTitle",lang)}</h2><p>${t("safetySub",lang)}</p></div></div><div class="safety-note">${t("safetyWarning",lang)}</div></section></div>`;
}
async function incidentsView(){
 const all=await getAll("incidents");all.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return heading("workspace","allIncidents","allIncidentsSub",`<button class="button primary" id="new-incident">${t("newIncident",lang)}</button>`)+
 `<section class="panel"><div class="panel-head"><div><h2>${t("records",lang)} · ${all.length}</h2></div><input id="incident-search" aria-label="${t("search",lang)}" placeholder="${t("search",lang)}" style="max-width:220px;background:var(--panel2);border:1px solid var(--line);color:var(--text);border-radius:9px;padding:9px;font-size:10px"></div><div class="incident-list" id="incident-results">${all.length?all.map(incidentRow).join(""):empty(t("noIncidents",lang),t("noIncidentsSub",lang))}</div></section>`;
}
async function resourcesView(){
 const items=await getAll("equipment");
 return heading("workspace","resources","readinessSub")+`<section class="panel"><div class="panel-head"><div><h2>${t("equipment",lang)}</h2><p>${t("verifiedOnly",lang)}</p></div></div>${items.length?`<div class="table-wrap"><table><thead><tr><th>${t("apparatus",lang)}</th><th>${t("status",lang)}</th><th>${t("reference",lang)}</th></tr></thead><tbody>${items.map(x=>`<tr><td><span class="resource-name">${esc(x.name)}</span><span class="resource-sub">${esc(x.category||"")}</span></td><td><span class="status-pill">${t(x.status,lang)}</span></td><td>${x.verified===true?"✓":"—"}</td></tr>`).join("")}</tbody></table></div>`:empty(t("noResources",lang),t("noRecords",lang))}</section>`;
}
async function safetyView(){return heading("workspace","safetyTitle","safetySub")+ `<div class="safety-note">${t("safetyWarning",lang)}</div><section class="panel"><h2 style="font-size:13px">${t("safety",lang)}</h2><p style="font-size:11px;color:var(--muted);line-height:1.8">${t("disclaimer",lang)}</p></section>`;}
async function reportsView(){return heading("workspace","reportsTitle","reportsSub")+ `<section class="page-card"><div class="panel-head"><div><h2>${t("exportData",lang)}</h2><p>${t("reportsSub",lang)}</p></div><span class="metric-icon">⇩</span></div><button class="button primary" id="export-backup">${t("exportData",lang)}</button></section>`;}
async function render(){
 try{
  const views={dashboard,incidents:incidentsView,resources:()=>renderEquipment(t,lang),crews:()=>renderCrews(t,lang),ba:()=>renderBA(t,lang),safety:safetyView,reports:reportsView};
  root.innerHTML=await views[currentView]();
  $("#incident-count").textContent=(await getAll("incidents")).filter(x=>!["closed","resolved"].includes(x.status)).length;
  $("#new-incident")?.addEventListener("click",()=>dialog.showModal());
  $("#quick-incident")?.addEventListener("click",()=>dialog.showModal());
  root.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.go)));
  if(currentView==="incidents"){const records=await getAll("incidents");$("#incident-search")?.addEventListener("input",e=>{const q=e.target.value.toLowerCase();const matches=records.filter(x=>[x.title,x.reference,x.location,x.type].join(" ").toLowerCase().includes(q));$("#incident-results").innerHTML=matches.length?matches.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(incidentRow).join(""):empty(t("noRecords",lang),"");});}
  bindOperations(root,{t,lang,toast,refresh:render});
  bindEquipment(root,{t,lang,toast,refresh:render});
  root.onchange=async event=>{
    const select=event.target.closest("[data-incident-status]");
    if(!select)return;
    const incidents=await getAll("incidents");
    const incident=incidents.find(item=>item.id===select.dataset.incidentStatus);
    if(!incident||incident.status===select.value)return;
    const previous=incident.status;
    incident.status=select.value;
    incident.updatedAt=new Date().toISOString();
    incident.commandLog=[...(incident.commandLog||[]),{id:crypto.randomUUID(),event:"status.changed",from:previous,to:incident.status,at:incident.updatedAt}];
    await put("incidents",incident);
    await audit("incident.status.changed",{reference:incident.reference,from:previous,to:incident.status});
    toast(t("incidentStatusUpdated",lang));
    await render();
  };
  $("#export-backup")?.addEventListener("click",exportBackup);
 }catch(error){root.innerHTML=`<section class="panel"><h2>Unable to load this view</h2><p>${esc(error.message)}</p></section>`;console.error(error);}
}
async function saveIncident(event){
 event.preventDefault();const data=Object.fromEntries(new FormData(form).entries());const now=new Date().toISOString();
 const all=await getAll("incidents");const incident={id:crypto.randomUUID(),commandLog:[{id:crypto.randomUUID(),event:"incident.created",at:now}],reference:`INC-${new Date().getFullYear()}-${String(all.length+1).padStart(4,"0")}`,...data,status:"open",createdAt:now,updatedAt:now};
 await put("incidents",incident);await audit("incident.created",incident.reference);form.reset();dialog.close();toast(t("newIncidentToast",lang));render();
}
async function exportBackup(){
 const snapshot=await exportSnapshot();const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`frmcc-v6-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);toast(t("exportReady",lang));
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("#lang-toggle").addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";localStorage.setItem("frmcc-v6-lang",lang);applyLanguage();});
$("#theme-toggle").addEventListener("click",()=>{theme=theme==="dark"?"light":"dark";applyTheme();});
$("#menu-toggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
form.addEventListener("submit",saveIncident);
document.addEventListener("click",e=>{if(e.target.matches("[data-go]"))setView(e.target.dataset.go);});
applyTheme();applyLanguage();
if("serviceWorker" in navigator && location.protocol!=="file:") navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("Offline worker registration failed",err));
