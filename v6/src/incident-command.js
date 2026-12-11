import {getAll,put,audit} from "./db.js";

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const states=["open","inProgress","completed","cancelled"];
let selectedIncidentId="";
const priorities=["high","medium","low"];
const stamp=(value,lang)=>value?new Intl.DateTimeFormat(lang==="ar"?"ar-QA":"en-GB",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)):"—";
async function incidentOptions(t){
 const incidents=(await getAll("incidents")).filter(x=>x.status!=="closed").sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return '<option value="">—</option>'+incidents.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.reference)+' · '+esc(x.title)+'</option>').join("");
}
const select=(name,values,t)=>'<select name="'+name+'">'+values.map(v=>'<option value="'+v+'">'+t(v,arguments[3])+'</option>').join("")+'</select>';
export async function renderIncidentCommand(t,lang){
 const [incidents,objectives,actions,sectors,handovers,timeline]=await Promise.all(["incidents","commandObjectives","commandActions","incidentSectors","handoverRecords","commandTimeline"].map(getAll));
 const active=incidents.filter(x=>!["closed","resolved"].includes(x.status)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const options='<option value="">—</option>'+active.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.reference)+' · '+esc(x.title)+'</option>').join("");
 const count=items=>items.length;
 const panel=(title,form,records,emptyKey)=>'<section class="panel command-panel"><div class="panel-head"><div><h2>'+title+'</h2><p>'+t("localData",lang)+'</p></div><span class="metric-icon">◎</span></div>'+form+(records.length?'<div class="command-record-list">'+records.map(r=>'<article class="command-record"><div><strong>'+esc(r.title||r.name||r.summary||r.outgoing||"")+'</strong><small>'+stamp(r.createdAt||r.at,lang)+' · '+esc(r.owner||r.supervisor||r.incoming||"")+'</small>'+(r.notes?'<p>'+esc(r.notes)+'</p>':"")+'</div>'+(r.status?'<select data-command-status="'+r.store+'" data-record-id="'+r.id+'">'+states.map(s=>'<option value="'+s+'" '+(r.status===s?"selected":"")+'>'+t(s,lang)+'</option>').join("")+'</select>':"")+'</article>').join("")+'</div>':'<div class="empty-state">'+t(emptyKey,lang)+'</div>')+'</section>';
 const incidentField='<label>'+t("incidentLink",lang)+'<select name="incidentId" required>'+options+'</select></label>';
 const objectiveForm='<form class="ops-form" data-command-form="objective">'+incidentField+'<label>'+t("objectiveTitle",lang)+'<input name="title" maxlength="140" required></label><div class="form-grid"><label>'+t("owner",lang)+'<input name="owner" maxlength="90" required></label><label>'+t("priority",lang)+'<select name="priority">'+priorities.map(x=>'<option value="'+x+'">'+t(x,lang)+'</option>').join("")+'</select></label></div><label>'+t("dueAt",lang)+'<input name="dueAt" type="datetime-local"></label><label>'+t("notes",lang)+'<textarea name="notes" rows="2" maxlength="800"></textarea></label><button class="button primary">'+t("addObjective",lang)+'</button></form>';
 const actionForm='<form class="ops-form" data-command-form="action">'+incidentField+'<label>'+t("actionTitle",lang)+'<input name="title" maxlength="140" required></label><div class="form-grid"><label>'+t("owner",lang)+'<input name="owner" maxlength="90" required></label><label>'+t("priority",lang)+'<select name="priority">'+priorities.map(x=>'<option value="'+x+'">'+t(x,lang)+'</option>').join("")+'</select></label></div><label>'+t("dueAt",lang)+'<input name="dueAt" type="datetime-local"></label><label>'+t("notes",lang)+'<textarea name="notes" rows="2" maxlength="800"></textarea></label><button class="button primary">'+t("addAction",lang)+'</button></form>';
 const sectorForm='<form class="ops-form" data-command-form="sector">'+incidentField+'<label>'+t("sectorName",lang)+'<input name="name" maxlength="80" required></label><div class="form-grid"><label>'+t("supervisor",lang)+'<input name="supervisor" maxlength="90" required></label><label>'+t("sectorStatus",lang)+'<select name="status">'+["open","inProgress","completed"].map(x=>'<option value="'+x+'">'+t(x,lang)+'</option>').join("")+'</select></label></div><label>'+t("sectorArea",lang)+'<input name="area" maxlength="120"></label><button class="button primary">'+t("addSector",lang)+'</button></form>';
 const handoverForm='<form class="ops-form" data-command-form="handover">'+incidentField+'<div class="form-grid"><label>'+t("outgoingCommander",lang)+'<input name="outgoing" maxlength="90" required></label><label>'+t("incomingCommander",lang)+'<input name="incoming" maxlength="90" required></label></div><label>'+t("situationSummary",lang)+'<textarea name="summary" rows="3" maxlength="1500" required></textarea></label><label>'+t("outstandingRisks",lang)+'<textarea name="risks" rows="2" maxlength="1000"></textarea></label><label>'+t("outstandingActions",lang)+'<textarea name="actions" rows="2" maxlength="1000"></textarea></label><button class="button primary">'+t("recordHandover",lang)+'</button></form>';
 const timelineForm='<form class="ops-form" data-command-form="timeline">'+incidentField+'<label>'+t("eventTitle",lang)+'<input name="title" maxlength="140" required></label><label>'+t("eventDetails",lang)+'<textarea name="notes" rows="2" maxlength="1000"></textarea></label><button class="button primary">'+t("addTimelineEvent",lang)+'</button></form>';
 const forIncident=(items,id)=>items.filter(x=>x.incidentId===id).sort((a,b)=>(b.createdAt||b.at).localeCompare(a.createdAt||a.at));
 const activeId=active.some(x=>x.id===selectedIncidentId)?selectedIncidentId:(active[0]?.id||"");
 selectedIncidentId=activeId;
 const objectiveRecords=forIncident(objectives,activeId),actionRecords=forIncident(actions,activeId),sectorRecords=forIncident(sectors,activeId),handoverRecords=forIncident(handovers,activeId),timelineRecords=forIncident(timeline,activeId);
 const card=(label,value)=>'<div class="metric-card"><div class="metric-top"><span>'+label+'</span></div><div class="metric-value">'+value+'</div></div>';
 const timelineHtml=timelineRecords.length?'<ol class="report-timeline">'+timelineRecords.map(x=>'<li><strong>'+esc(x.title)+'</strong><span>'+stamp(x.at,lang)+'</span></li>').join("")+'</ol>':'<div class="empty-state">'+t("noTimeline",lang)+'</div>';
 return '<div class="page-heading"><div><div class="eyebrow">'+t("workspace",lang)+'</div><h1>'+t("incidentCommand",lang)+'</h1><p>'+t("incidentCommandSub",lang)+'</p></div></div>'+
 '<div class="safety-note">'+t("commandSafetyNote",lang)+'</div>'+
 '<section class="panel"><div class="panel-head"><div><h2>'+t("commandOverview",lang)+'</h2><p>'+t("activeIncidentScope",lang)+'</p></div></div><label>'+t("selectIncident",lang)+'<select id="command-incident-filter">'+options+'</select></label><div class="metric-grid">'+card(t("objectives",lang),count(objectives)) + card(t("actions",lang),count(actions)) + card(t("sectors",lang),count(sectors)) + card(t("handovers",lang),count(handovers))+'</div></section>'+
 '<div class="command-grid">'+
 panel(t("objectives",lang),objectiveForm,objectiveRecords,"noObjectives")+
 panel(t("actions",lang),actionForm,actionRecords,"noActions")+
 panel(t("sectors",lang),sectorForm,sectorRecords,"noSectors")+
 panel(t("handovers",lang),handoverForm,handoverRecords,"noHandovers")+
 '<section class="panel command-panel"><div class="panel-head"><div><h2>'+t("operationalTimeline",lang)+'</h2><p>'+t("localData",lang)+'</p></div></div>'+timelineForm+timelineHtml+'</section></div>';
}
export function bindIncidentCommand(root,{t,lang,toast,refresh}){
 root.querySelectorAll("[data-command-form]").forEach(form=>form.addEventListener("submit",async event=>{
  event.preventDefault();const kind=form.dataset.commandForm,data=Object.fromEntries(new FormData(form).entries());
  if(!data.incidentId)return;
  const now=new Date().toISOString(),id=crypto.randomUUID();
  const configs={
   objective:{store:"commandObjectives",action:"command.objective.created",record:{title:data.title.trim(),owner:data.owner.trim(),priority:data.priority,dueAt:data.dueAt||"",notes:data.notes.trim(),status:"open"}},
   action:{store:"commandActions",action:"command.action.created",record:{title:data.title.trim(),owner:data.owner.trim(),priority:data.priority,dueAt:data.dueAt||"",notes:data.notes.trim(),status:"open"}},
   sector:{store:"incidentSectors",action:"command.sector.created",record:{name:data.name.trim(),supervisor:data.supervisor.trim(),area:data.area.trim(),status:data.status}},
   handover:{store:"handoverRecords",action:"command.handover.recorded",record:{outgoing:data.outgoing.trim(),incoming:data.incoming.trim(),summary:data.summary.trim(),risks:data.risks.trim(),actions:data.actions.trim()}},
   timeline:{store:"commandTimeline",action:"command.timeline.recorded",record:{title:data.title.trim(),notes:data.notes.trim(),at:now}}
  };
  const config=configs[kind];if(!config)return;
  if(!Object.values(config.record).some(v=>typeof v==="string"&&v.trim()))return;
  const record={id,incidentId:data.incidentId,...config.record,createdAt:now,updatedAt:now};
  await put(config.store,record);await audit(config.action,{id,incidentId:data.incidentId}); 
  if(kind!=="timeline"){await put("commandTimeline",{id:crypto.randomUUID(),incidentId:data.incidentId,title:t(kind==="handover"?"recordHandover":kind==="sector"?"addSector":kind==="objective"?"addObjective":"addAction",lang),notes:record.title||record.name||record.summary,at:now,createdAt:now});}
  toast(t("commandRecordSaved",lang));await refresh();
 }));
 root.querySelectorAll("[data-command-status]").forEach(control=>control.addEventListener("change",async()=>{
  const store=control.dataset.commandStatus,id=control.dataset.recordId;
  if(!["commandObjectives","commandActions","incidentSectors"].includes(store))return;
  const rows=await getAll(store),record=rows.find(x=>x.id===id);if(!record||!states.includes(control.value)||record.status===control.value)return;
  const previous=record.status,now=new Date().toISOString();record.status=control.value;record.updatedAt=now;
  await put(store,record);await audit("command.record.status.changed",{id,store,from:previous,to:record.status});
  await put("commandTimeline",{id:crypto.randomUUID(),incidentId:record.incidentId,title:t("statusUpdated",lang)+": "+(record.title||record.name||""),notes:previous+" → "+record.status,at:now,createdAt:now});
  toast(t("statusUpdated",lang));await refresh();
 }));
 const filter=root.querySelector("#command-incident-filter");
 filter?.addEventListener("change",()=>{selectedIncidentId=filter.value;refresh();});
 root.querySelectorAll("[data-command-form] [name=incidentId]").forEach(input=>{input.value=selectedIncidentId;});
}
