import {getAll,put,audit} from "./db.js";

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=(value,lang)=>value?new Intl.DateTimeFormat(lang==="ar"?"ar-QA":"en-GB",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)):"—";
const rescueStates=["planned","inProgress","paused","completed"];
const assignmentStates=["requested","assigned","deployed","released"];
const rescueKinds=["rescue","confinedSpace","ropeRescue","vehicleRescue","waterRescue","other"];
const resourceKinds=["personnel","vehicleResource","equipmentResource","support"];

async function optionsForIncidents(t){
 const incidents=(await getAll("incidents")).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return '<option value="">—</option>'+incidents.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.reference)+' · '+esc(x.title)+'</option>').join("");
}

export async function renderRescue(t,lang){
 const [records,incidents]=await Promise.all([getAll("rescueRecords"),getAll("incidents")]);
 records.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return '<div class="page-heading"><div><div class="eyebrow">'+t("workspace",lang)+'</div><h1>'+t("rescueOps",lang)+'</h1><p>'+t("rescueOpsSub",lang)+'</p></div></div>'+
 '<div class="safety-note">'+t("rescueSafetyNote",lang)+'</div>'+
 '<section class="panel"><div class="panel-head"><div><h2>'+t("addRescueRecord",lang)+'</h2><p>'+t("localData",lang)+'</p></div><span class="metric-icon">✚</span></div>'+
 '<form id="rescue-record-form" class="ops-form">'+
 '<div class="form-grid"><label>'+t("incidentLink",lang)+'<select name="incidentId">'+await optionsForIncidents(t)+'</select></label>'+
 '<label>'+t("rescueType",lang)+'<select name="type">'+rescueKinds.map(k=>'<option value="'+k+'">'+t(k,lang)+'</option>').join("")+'</select></label></div>'+
 '<div class="form-grid"><label>'+t("rescueLead",lang)+'<input name="lead" maxlength="90" required></label><label>'+t("team",lang)+'<select name="team">'+["alpha","bravo","charlie","delta"].map(k=>'<option value="'+k+'">'+t("team"+k[0].toUpperCase()+k.slice(1),lang)+'</option>').join("")+'</select></label></div>'+
 '<label>'+t("rescueLocation",lang)+'<input name="location" maxlength="120" required></label>'+
 '<label>'+t("rescueNotes",lang)+'<textarea name="notes" maxlength="1000" rows="3"></textarea></label>'+
 '<label>'+t("rescueStatus",lang)+'<select name="status">'+rescueStates.map(k=>'<option value="'+k+'">'+t(k,lang)+'</option>').join("")+'</select></label>'+
 '<button class="button primary" type="submit">'+t("addRescueRecord",lang)+'</button></form></section>'+
 '<section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>'+t("rescueRecords",lang)+' · '+records.length+'</h2></div></div>'+
 (records.length?'<div class="table-wrap"><table><thead><tr><th>'+t("incidentLink",lang)+'</th><th>'+t("rescueType",lang)+'</th><th>'+t("rescueLead",lang)+'</th><th>'+t("rescueLocation",lang)+'</th><th>'+t("rescueStatus",lang)+'</th><th>'+t("createdAt",lang)+'</th></tr></thead><tbody>'+records.map(r=>{const inc=incidents.find(x=>x.id===r.incidentId);return '<tr><td>'+esc(inc?.reference||"—")+'</td><td>'+t(r.type,lang)+'</td><td>'+esc(r.lead)+'</td><td>'+esc(r.location)+'</td><td><select class="incident-status-select" data-rescue-status="'+r.id+'">'+rescueStates.map(s=>'<option value="'+s+'" '+(r.status===s?"selected":"")+'>'+t(s,lang)+'</option>').join("")+'</select></td><td>'+date(r.createdAt,lang)+'</td></tr>';}).join("")+'</tbody></table></div>':'<div class="empty-state"><b>'+t("noRescueRecords",lang)+'</b></div>')+'</section>';
}

export async function renderAssignments(t,lang){
 const [records,incidents]=await Promise.all([getAll("incidentResources"),getAll("incidents")]);
 records.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return '<div class="page-heading"><div><div class="eyebrow">'+t("workspace",lang)+'</div><h1>'+t("resourceAssignments",lang)+'</h1><p>'+t("assignmentsSub",lang)+'</p></div></div>'+
 '<div class="safety-note">'+t("assignmentSafetyNote",lang)+'</div>'+
 '<section class="panel"><div class="panel-head"><div><h2>'+t("addAssignment",lang)+'</h2><p>'+t("localData",lang)+'</p></div><span class="metric-icon">⇄</span></div>'+
 '<form id="resource-assignment-form" class="ops-form">'+
 '<label>'+t("incidentLink",lang)+'<select name="incidentId" required>'+await optionsForIncidents(t)+'</select></label>'+
 '<div class="form-grid"><label>'+t("resourceName",lang)+'<input name="resourceName" maxlength="100" required></label><label>'+t("resourceKind",lang)+'<select name="kind">'+resourceKinds.map(k=>'<option value="'+k+'">'+t(k,lang)+'</option>').join("")+'</select></label></div>'+
 '<div class="form-grid"><label>'+t("quantity",lang)+'<input name="quantity" type="number" min="1" max="999" value="1" required></label><label>'+t("assignedTo",lang)+'<input name="assignedTo" maxlength="90" required></label></div>'+
 '<label>'+t("assignmentStatus",lang)+'<select name="status">'+assignmentStates.map(k=>'<option value="'+k+'">'+t(k,lang)+'</option>').join("")+'</select></label>'+
 '<label>'+t("notes",lang)+'<textarea name="notes" maxlength="500" rows="2"></textarea></label>'+
 '<button class="button primary" type="submit">'+t("addAssignment",lang)+'</button></form></section>'+
 '<section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>'+t("assignmentRecords",lang)+' · '+records.length+'</h2></div></div>'+
 (records.length?'<div class="table-wrap"><table><thead><tr><th>'+t("incidentLink",lang)+'</th><th>'+t("resourceName",lang)+'</th><th>'+t("resourceKind",lang)+'</th><th>'+t("quantity",lang)+'</th><th>'+t("assignedTo",lang)+'</th><th>'+t("assignmentStatus",lang)+'</th></tr></thead><tbody>'+records.map(r=>{const inc=incidents.find(x=>x.id===r.incidentId);return '<tr><td>'+esc(inc?.reference||"—")+'</td><td>'+esc(r.resourceName)+'</td><td>'+t(r.kind,lang)+'</td><td>'+r.quantity+'</td><td>'+esc(r.assignedTo)+'</td><td><select class="incident-status-select" data-assignment-status="'+r.id+'">'+assignmentStates.map(s=>'<option value="'+s+'" '+(r.status===s?"selected":"")+'>'+t(s,lang)+'</option>').join("")+'</select></td></tr>';}).join("")+'</tbody></table></div>':'<div class="empty-state"><b>'+t("noAssignments",lang)+'</b></div>')+'</section>';
}

export function bindRescueAndAssignments(root,{t,lang,toast,refresh}){
 root.querySelector("#rescue-record-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget).entries());
  if(!data.lead.trim()||!data.location.trim()||!rescueKinds.includes(data.type)||!rescueStates.includes(data.status))return;
  const now=new Date().toISOString();const record={id:crypto.randomUUID(),...data,lead:data.lead.trim(),location:data.location.trim(),notes:data.notes.trim(),createdAt:now,updatedAt:now,history:[{status:data.status,at:now}]};
  await put("rescueRecords",record);await audit("rescue.record.created",{id:record.id,incidentId:record.incidentId,type:record.type});
  toast(t("rescueCreated",lang));await refresh();
 });
 root.querySelector("#resource-assignment-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget).entries());
  const quantity=Number(data.quantity);
  if(!data.incidentId||!data.resourceName.trim()||!data.assignedTo.trim()||!Number.isInteger(quantity)||quantity<1||quantity>999||!resourceKinds.includes(data.kind)||!assignmentStates.includes(data.status))return;
  const now=new Date().toISOString();const record={id:crypto.randomUUID(),...data,resourceName:data.resourceName.trim(),assignedTo:data.assignedTo.trim(),quantity,notes:data.notes.trim(),createdAt:now,updatedAt:now,history:[{status:data.status,at:now}]};
  await put("incidentResources",record);await audit("incident.resource.assigned",{id:record.id,incidentId:record.incidentId,resourceName:record.resourceName,status:record.status});
  toast(t("assignmentSaved",lang));await refresh();
 });
 root.querySelectorAll("[data-rescue-status]").forEach(select=>select.addEventListener("change",async()=>{
  const records=await getAll("rescueRecords");const record=records.find(x=>x.id===select.dataset.rescueStatus);if(!record||!rescueStates.includes(select.value)||record.status===select.value)return;
  const now=new Date().toISOString();record.status=select.value;record.updatedAt=now;record.history=[...(record.history||[]),{status:record.status,at:now}];
  await put("rescueRecords",record);await audit("rescue.record.status.changed",{id:record.id,status:record.status});toast(t("statusUpdated",lang));await refresh();
 }));
 root.querySelectorAll("[data-assignment-status]").forEach(select=>select.addEventListener("change",async()=>{
  const records=await getAll("incidentResources");const record=records.find(x=>x.id===select.dataset.assignmentStatus);if(!record||!assignmentStates.includes(select.value)||record.status===select.value)return;
  const now=new Date().toISOString();record.status=select.value;record.updatedAt=now;record.history=[...(record.history||[]),{status:record.status,at:now}];
  await put("incidentResources",record);await audit("incident.resource.status.changed",{id:record.id,status:record.status});toast(t("statusUpdated",lang));await refresh();
 }));
}
