import {getAll,put,audit} from "./db.js";

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const stamp = (value,lang) => value ? new Intl.DateTimeFormat(lang==="ar"?"ar-QA":"en-GB",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)) : "—";
const teams = ["alpha","bravo","charlie","delta"];
const roles = ["firefighter","crewCommander","operator","rescue","medical"];

export async function renderCrews(t,lang){
  const crew=(await getAll("crews")).sort((a,b)=>a.name.localeCompare(b.name));
  const counts=Object.fromEntries(teams.map(team=>[team,crew.filter(person=>person.team===team).length]));
  return `
  <div class="page-heading"><div><div class="eyebrow">${t("workspace",lang)}</div><h1>${t("crews",lang)}</h1><p>${t("memberList",lang)} · ${crew.length}</p></div></div>
  <div class="dashboard-grid">
    <section class="panel"><div class="panel-head"><div><h2>${t("addFirefighter",lang)}</h2><p>${t("localData",lang)}</p></div><span class="metric-icon">＋</span></div>
      <form id="crew-form" class="ops-form">
        <label>${t("fullName",lang)}<input name="name" maxlength="90" required></label>
        <div class="form-grid">
          <label>${t("role",lang)}<select name="role">${roles.map(role=>`<option value="${role}">${t(role,lang)}</option>`).join("")}</select></label>
          <label>${t("team",lang)}<select name="team">${teams.map(team=>`<option value="${team}">${t("team"+team[0].toUpperCase()+team.slice(1),lang)}</option>`).join("")}</select></label>
        </div>
        <label>Call sign / ID<input name="callsign" maxlength="32" placeholder="Optional"></label>
        <button class="button primary" type="submit">${t("addFirefighter",lang)}</button>
      </form>
    </section>
    <section class="panel"><div class="panel-head"><div><h2>${t("responseTeams",lang)}</h2><p>${t("configured",lang)}</p></div></div>
      <div class="readiness-list">${teams.map(team=>`<div class="readiness-item"><header><span>${t("team"+team[0].toUpperCase()+team.slice(1),lang)}</span><span>${counts[team]}</span></header><div class="progress"><span style="width:${Math.min(counts[team]*10,100)}%"></span></div></div>`).join("")}</div>
    </section>
  </div>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("memberList",lang)}</h2><p>${t("records",lang)} · ${crew.length}</p></div></div>
  ${crew.length?`<div class="table-wrap"><table><thead><tr><th>${t("fullName",lang)}</th><th>${t("role",lang)}</th><th>${t("team",lang)}</th><th>Call sign / ID</th></tr></thead><tbody>${crew.map(person=>`<tr><td class="resource-name">${escapeHtml(person.name)}</td><td>${t(person.role,lang)}</td><td>${t("team"+person.team[0].toUpperCase()+person.team.slice(1),lang)}</td><td>${escapeHtml(person.callsign||"—")}</td></tr>`).join("")}</tbody></table></div>`:`<div class="empty-state"><b>${t("noCrew",lang)}</b></div>`}
  </section>`;
}

export async function renderBA(t,lang){
  const entries=(await getAll("baEntries")).sort((a,b)=>b.entryAt.localeCompare(a.entryAt));
  const open=entries.filter(entry=>!entry.exitAt).length;
  return `
  <div class="page-heading"><div><div class="eyebrow">${t("workspace",lang)}</div><h1>${t("baTitle",lang)}</h1><p>${t("baSub",lang)}</p></div><span class="status-pill">${open} · ${t("active",lang)}</span></div>
  <div class="safety-note">${t("safetyCaution",lang)}</div>
  <section class="panel"><div class="panel-head"><div><h2>${t("logEntry",lang)}</h2><p>${t("baSub",lang)}</p></div><span class="metric-icon">◉</span></div>
    <form id="ba-form" class="ops-form">
      <div class="form-grid">
        <label>${t("wearer",lang)}<input name="wearer" maxlength="90" required></label>
        <label>${t("cylinderId",lang)}<input name="cylinderId" maxlength="40" required></label>
        <label>${t("pressure",lang)}<input name="pressure" type="number" min="0" max="400" step="1" required></label>
        <label>${t("entryTime",lang)}<input name="entryAt" type="datetime-local" required></label>
        <label>${t("expectedCheck",lang)}<input name="plannedCheckAt" type="datetime-local"></label>
      </div>
      <button class="button primary" type="submit">${t("logEntry",lang)}</button>
    </form>
  </section>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("baRecords",lang)}</h2><p>${entries.length} · ${t("records",lang)}</p></div></div>
  ${entries.length?`<div class="table-wrap"><table><thead><tr><th>${t("wearer",lang)}</th><th>${t("cylinderId",lang)}</th><th>${t("pressure",lang)}</th><th>${t("entryTime",lang)}</th><th>${t("status",lang)}</th><th></th></tr></thead><tbody>${entries.map(entry=>`<tr><td class="resource-name">${escapeHtml(entry.wearer)}</td><td>${escapeHtml(entry.cylinderId)}</td><td>${entry.startPressure} bar</td><td>${stamp(entry.entryAt,lang)}</td><td><span class="status-pill ${entry.exitAt?"closed":""}">${entry.exitAt?t("exited",lang):t("entered",lang)}</span></td><td>${entry.exitAt?"—":`<button class="button secondary small" data-ba-exit="${entry.id}">${t("markExit",lang)}</button>`}</td></tr>`).join("")}</tbody></table></div>`:`<div class="empty-state"><b>${t("noBa",lang)}</b></div>`}
  </section>`;
}

export function bindOperations(root,{t,lang,toast,refresh}){
  root.querySelector("#crew-form")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const record={id:crypto.randomUUID(),name:data.name.trim(),role:data.role,team:data.team,callsign:data.callsign.trim(),createdAt:new Date().toISOString()};
    if(!record.name)return;
    await put("crews",record);await audit("crew.member.created",record.id);
    toast(t("crewSaved",lang));await refresh();
  });
  root.querySelector("#ba-form")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const pressure=Number(data.pressure);
    if(!Number.isFinite(pressure)||pressure<0||pressure>400){toast(t("pressure",lang)+" · 0–400 bar","error");return;}
    const entryAt=new Date(data.entryAt);
    if(Number.isNaN(entryAt.getTime()))return;
    const planned=data.plannedCheckAt?new Date(data.plannedCheckAt):null;
    if(planned&&(!Number.isFinite(planned.getTime())||planned<=entryAt)){toast(t("expectedCheck",lang),"error");return;}
    const record={id:crypto.randomUUID(),wearer:data.wearer.trim(),cylinderId:data.cylinderId.trim(),startPressure:pressure,entryAt:entryAt.toISOString(),plannedCheckAt:planned?planned.toISOString():null,exitAt:null,createdAt:new Date().toISOString()};
    await put("baEntries",record);await audit("ba.entry.logged",record.id);
    toast(t("baSaved",lang));await refresh();
  });
  root.querySelectorAll("[data-ba-exit]").forEach(button=>button.addEventListener("click",async()=>{
    const entries=await getAll("baEntries");const entry=entries.find(item=>item.id===button.dataset.baExit);
    if(!entry||entry.exitAt)return;
    entry.exitAt=new Date().toISOString();await put("baEntries",entry);await audit("ba.exit.logged",entry.id);
    toast(t("exitSaved",lang));await refresh();
  }));
}
