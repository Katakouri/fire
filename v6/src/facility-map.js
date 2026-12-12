import {getAll,put,remove,audit} from "./db.js";

const kinds=["fireStation","building","process","compressor","control","tank","loading","utility","power","generator","workshop","warehouse","firewater","foam","hydrant","monitor","esd","muster","gate","road","ambulance","parking","checkpoint","pipeRack"];
const colors={fireStation:"#f97316",building:"#3b82f6",process:"#a78bfa",compressor:"#8b5cf6",control:"#38bdf8",tank:"#06b6d4",loading:"#f59e0b",utility:"#14b8a6",power:"#eab308",generator:"#eab308",workshop:"#64748b",warehouse:"#64748b",firewater:"#0ea5e9",foam:"#ec4899",hydrant:"#22d3ee",monitor:"#fb7185",esd:"#ef4444",muster:"#22c55e",gate:"#f59e0b",road:"#94a3b8",ambulance:"#f43f5e",parking:"#94a3b8",checkpoint:"#fbbf24",pipeRack:"#c084fc"};
const short={fireStation:"FIRE",building:"BLDG",process:"PROC",compressor:"COMP",control:"CCR",tank:"TANK",loading:"LOAD",utility:"UTIL",power:"ELEC",generator:"GEN",workshop:"WORK",warehouse:"STORE",firewater:"FW",foam:"FOAM",hydrant:"H",monitor:"MON",esd:"ESD",muster:"M",gate:"GATE",road:"",ambulance:"MED",parking:"PARK",checkpoint:"SEC",pipeRack:"PIPE"};
const demo=[
["West Main Gate","gate",65,112],["Security Checkpoint","checkpoint",145,112],["Fire & Rescue Station","fireStation",205,218],["Fire Appliance Bay","building",205,280],["Ambulance Bay","ambulance",310,218],["Administration Building","building",385,218],["Emergency Control Room","control",510,218],["Maintenance Workshop","workshop",205,345],["Central Warehouse","warehouse",365,345],["Utilities Building","utility",520,345],["Electrical Substation","power",665,218],["Standby Generator","generator",790,218],["Gas Process Train A","process",565,445],["Gas Process Train B","process",700,445],["Compressor Station A","compressor",825,365],["Compressor Station B","compressor",825,455],["Gas Dehydration Unit","process",565,535],["Separator Area","process",700,535],["Storage Tank T-101","tank",835,555],["Storage Tank T-102","tank",925,555],["Condensate Tank","tank",925,635],["Truck Loading Area","loading",740,635],["Firewater Tank A","firewater",185,500],["Firewater Tank B","firewater",300,500],["Fire Pump House","utility",395,500],["Foam Store & Skid","foam",485,585],["Hydrant H-01","hydrant",300,280],["Hydrant H-02","hydrant",470,280],["Hydrant H-03","hydrant",640,280],["Hydrant H-04","hydrant",785,280],["Hydrant H-05","hydrant",470,410],["Hydrant H-06","hydrant",755,505],["Fire Monitor M-01","monitor",615,380],["Fire Monitor M-02","monitor",890,475],["ESD Station E-01","esd",500,395],["ESD Station E-02","esd",755,395],["ESD Station E-03","esd",900,510],["Muster Point A","muster",115,610],["Muster Point B","muster",470,640],["Muster Point C","muster",950,220],["South Service Gate","gate",500,675],["North-South Access Road","road",480,150,"v"],["North Perimeter Road","road",500,112,"h"],["Central Access Road","road",500,315,"h"],["Process Access Road","road",700,395,"h"],["South Service Road","road",500,610,"h"],["West Access Road","road",145,390,"v"],["East Access Road","road",940,390,"v"],["Pipe Rack Corridor 1","pipeRack",640,325,"h"],["Pipe Rack Corridor 2","pipeRack",640,485,"h"]
];

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function seedDemoMap(){
  const current=await getAll("mapFeatures");
  if(current.some(record=>record.demo))return current;
  const createdAt=new Date().toISOString();
  const records=demo.map(([label,type,x,y,orientation])=>({id:crypto.randomUUID(),label,type,x,y,orientation,createdAt,demo:true}));
  for(const record of records)await put("mapFeatures",record);
  await audit("facility.map.demo.seeded",{count:records.length,layout:"fictional-gas-facility"});
  return records;
}
function marker(feature){
  const x=feature.x,y=feature.y,label=esc(feature.label),color=colors[feature.type]||"#94a3b8",type=feature.type;
  const attrs=`class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="${type}" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"`;
  if(type==="road")return `<g ${attrs}>${feature.orientation==="v"?`<path d="M ${x} ${y-45} v 90" stroke="#475569" stroke-width="17" stroke-linecap="round"/><path d="M ${x} ${y-45} v 90" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="9 7"/>`:`<path d="M ${x-55} ${y} h 110" stroke="#475569" stroke-width="17" stroke-linecap="round"/><path d="M ${x-55} ${y} h 110" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="9 7"/>`}<text x="${x}" y="${feature.orientation==="v"?y-52:y-16}" fill="#f8fafc" font-size="11" text-anchor="middle">${label}</text></g>`;
  if(type==="pipeRack")return `<g ${attrs}><path d="M ${x-55} ${y} h 110" stroke="#c084fc" stroke-width="5" stroke-dasharray="5 4"/><text x="${x}" y="${y-11}" fill="#e9d5ff" font-size="11" text-anchor="middle">${label}</text></g>`;
  if(type==="tank"||type==="firewater")return `<g ${attrs}><circle cx="${x}" cy="${y}" r="25" fill="${color}" fill-opacity=".25" stroke="${color}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#e2e8f0" stroke-opacity=".65"/><text x="${x}" y="${y+4}" fill="#fff" font-size="10" font-weight="800" text-anchor="middle">${short[type]}</text><text x="${x}" y="${y+42}" fill="#f8fafc" font-size="11" text-anchor="middle">${label}</text></g>`;
  if(type==="hydrant"||type==="monitor"||type==="muster")return `<g ${attrs}><circle cx="${x}" cy="${y}" r="${type==="hydrant"?13:17}" fill="${color}" stroke="#e2e8f0" stroke-width="2"/><text x="${x}" y="${y+4}" fill="#102033" font-size="11" font-weight="900" text-anchor="middle">${short[type]}</text><text x="${x}" y="${y+31}" fill="#f8fafc" font-size="10" text-anchor="middle">${label}</text></g>`;
  if(type==="esd")return `<g ${attrs}><path d="M ${x} ${y-16} l 16 16 -16 16 -16 -16 z" fill="${color}" stroke="#fee2e2" stroke-width="2"/><text x="${x}" y="${y+4}" fill="#fff" font-size="9" font-weight="900" text-anchor="middle">ESD</text><text x="${x}" y="${y+31}" fill="#f8fafc" font-size="10" text-anchor="middle">${label}</text></g>`;
  if(type==="gate"||type==="checkpoint")return `<g ${attrs}><rect x="${x-24}" y="${y-13}" width="48" height="26" rx="5" fill="${color}" stroke="#ffedd5" stroke-width="2"/><text x="${x}" y="${y+4}" fill="#172234" font-size="9" font-weight="900" text-anchor="middle">${short[type]}</text><text x="${x}" y="${y+29}" fill="#f8fafc" font-size="10" text-anchor="middle">${label}</text></g>`;
  const width=type==="fireStation"?104:92,height=type==="fireStation"?50:42;
  return `<g ${attrs}><rect x="${x-width/2}" y="${y-height/2}" width="${width}" height="${height}" rx="6" fill="${color}" fill-opacity=".25" stroke="${color}" stroke-width="${type==="fireStation"?3:2}"/><text x="${x}" y="${y-2}" fill="#fff" font-size="10" font-weight="900" text-anchor="middle">${short[type]||"SITE"}</text><text x="${x}" y="${y+height/2+13}" fill="#f8fafc" font-size="10" text-anchor="middle">${label}</text></g>`;
}
export async function renderFacilityMap(t,lang){
  const features=(await seedDemoMap()).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const markers=features.map(marker).join("");
  const counts={fire:features.filter(x=>["fireStation","hydrant","monitor","firewater","foam"].includes(x.type)).length,process:features.filter(x=>["process","compressor","tank","loading"].includes(x.type)).length,utility:features.filter(x=>["utility","power","generator","workshop","warehouse","control"].includes(x.type)).length,safety:features.filter(x=>["esd","muster","gate","checkpoint"].includes(x.type)).length};
  return `
  <div class="page-heading"><div><div class="eyebrow">${t("workspace",lang)}</div><h1>${t("facilityMap",lang)}</h1><p>${t("mapSub",lang)}</p></div><span class="badge demo-map-badge">${t("demoLayout",lang)}</span></div>
  <div class="safety-note demo-map-note"><strong>${t("demoLayout",lang)}:</strong> ${t("demoMapNotice",lang)}</div>
  <div class="map-stats">
    <div><b>${features.length}</b><span>${t("mapFeatures",lang)}</span></div><div><b>${counts.fire}</b><span>${t("fireProtection",lang)}</span></div><div><b>${counts.process}</b><span>${t("processAreas",lang)}</span></div><div><b>${counts.utility}</b><span>${t("utilities",lang)}</span></div><div><b>${counts.safety}</b><span>${t("safetyPoints",lang)}</span></div>
  </div>
  <div class="map-toolbar">
    <div class="map-tool-group"><button class="button secondary small" id="map-zoom-in" type="button">＋ ${t("zoomIn",lang)}</button><button class="button secondary small" id="map-zoom-out" type="button">− ${t("zoomOut",lang)}</button><button class="button secondary small" id="map-reset" type="button">${t("resetMap",lang)}</button></div>
    <label class="map-place-toggle"><input id="map-place-mode" type="checkbox"> ${t("placeByClick",lang)}</label><span class="map-hint">${t("mapDragHint",lang)}</span>
  </div>
  <div class="map-layout">
    <section class="panel map-canvas-panel">
      <div class="map-canvas-wrap" id="map-canvas-wrap">
        <svg class="facility-map-svg" id="facility-map-svg" viewBox="0 0 1000 700" role="img" aria-label="${t("facilityMap",lang)}">
          <defs><pattern id="map-grid-v6" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#7890aa" stroke-opacity=".18" stroke-width="1"/></pattern></defs>
          <rect width="1000" height="700" fill="#0b1728"/><rect width="1000" height="700" fill="url(#map-grid-v6)"/>
          <rect x="12" y="12" width="976" height="676" rx="12" fill="none" stroke="#45627e" stroke-width="2"/>
          <g pointer-events="none">
            <rect x="35" y="150" width="365" height="270" rx="14" fill="#2563eb" fill-opacity=".055" stroke="#60a5fa" stroke-opacity=".35" stroke-dasharray="7 5"/><text x="50" y="174" fill="#93c5fd" font-size="13">${t("supportZone",lang)}</text>
            <rect x="430" y="360" width="545" height="260" rx="14" fill="#8b5cf6" fill-opacity=".06" stroke="#c4b5fd" stroke-opacity=".35" stroke-dasharray="7 5"/><text x="445" y="384" fill="#c4b5fd" font-size="13">${t("processZone",lang)}</text>
            <rect x="630" y="145" width="340" height="150" rx="14" fill="#0d9488" fill-opacity=".05" stroke="#5eead4" stroke-opacity=".3" stroke-dasharray="7 5"/><text x="645" y="169" fill="#99f6e4" font-size="13">${t("powerUtilitiesZone",lang)}</text>
            <path d="M 55 112 H 945 M 55 315 H 945 M 55 610 H 945 M 145 80 V 650 M 480 80 V 650 M 940 80 V 650" stroke="#64748b" stroke-opacity=".18" stroke-width="2" stroke-dasharray="4 9"/>
            <path d="M 500 350 H 950" stroke="#c084fc" stroke-opacity=".2" stroke-width="8" stroke-dasharray="3 8"/>
            <text x="950" y="45" fill="#f8fafc" font-size="18" text-anchor="end">N ↑</text><text x="35" y="670" fill="#94a3b8" font-size="10">SCHEMATIC · NOT TO SCALE</text>
          </g>
          <g id="map-markers">${markers}</g>
        </svg>
      </div>
      <div class="map-legend">${kinds.map(kind=>`<label><input type="checkbox" data-map-layer="${kind}" checked><i style="--legend-color:${colors[kind]}"></i>${t(kind,lang)}</label>`).join("")}</div>
    </section>
    <section class="panel"><div class="panel-head"><div><h2>${t("addMapFeature",lang)}</h2><p>${t("demoMapEditable",lang)}</p></div><span class="metric-icon">⌖</span></div>
      <form id="map-feature-form" class="ops-form">
        <label>${t("featureLabel",lang)}<input name="label" maxlength="55" required></label>
        <label>${t("featureType",lang)}<select name="type">${kinds.map(kind=>`<option value="${kind}">${t(kind,lang)}</option>`).join("")}</select></label>
        <div class="form-grid"><label>X<input name="x" type="number" min="45" max="955" value="500" required></label><label>Y<input name="y" type="number" min="65" max="650" value="350" required></label></div>
        <button class="button primary" type="submit">${t("addMapFeature",lang)}</button>
      </form>
      <div class="map-zone-key"><b>${t("mapZones",lang)}</b><span><i style="--legend-color:#60a5fa"></i>${t("supportZone",lang)}</span><span><i style="--legend-color:#c4b5fd"></i>${t("processZone",lang)}</span><span><i style="--legend-color:#5eead4"></i>${t("powerUtilitiesZone",lang)}</span></div>
    </section>
  </div>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("mapFeatures",lang)}</h2><p>${features.length} · ${t("demoRecords",lang)}</p></div></div>
    <div class="table-wrap"><table><thead><tr><th>${t("featureLabel",lang)}</th><th>${t("featureType",lang)}</th><th>X</th><th>Y</th><th></th></tr></thead><tbody>${features.map(feature=>`<tr><td class="resource-name">${esc(feature.label)}</td><td>${t(feature.type,lang)}</td><td>${feature.x}</td><td>${feature.y}</td><td><button class="button secondary small" data-map-delete="${esc(feature.id)}">${t("deleteFeature",lang)}</button></td></tr>`).join("")}</tbody></table></div>
  </section>`;
}
export function bindFacilityMap(root,{t,lang,toast,refresh}){
  const svg=root.querySelector("#facility-map-svg"),form=root.querySelector("#map-feature-form"),placeMode=root.querySelector("#map-place-mode");
  let view={x:0,y:0,w:1000,h:700},gesture=null;
  const drawView=()=>svg?.setAttribute("viewBox",`${view.x} ${view.y} ${view.w} ${view.h}`);
  const point=event=>{const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  root.querySelector("#map-zoom-in")?.addEventListener("click",()=>{const cx=view.x+view.w/2,cy=view.y+view.h/2;view.w=Math.max(250,view.w*.8);view.h=view.w*.7;view.x=clamp(cx-view.w/2,0,1000-view.w);view.y=clamp(cy-view.h/2,0,700-view.h);drawView();});
  root.querySelector("#map-zoom-out")?.addEventListener("click",()=>{const cx=view.x+view.w/2,cy=view.y+view.h/2;view.w=Math.min(1000,view.w*1.25);view.h=view.w*.7;view.x=clamp(cx-view.w/2,0,1000-view.w);view.y=clamp(cy-view.h/2,0,700-view.h);drawView();});
  root.querySelector("#map-reset")?.addEventListener("click",()=>{view={x:0,y:0,w:1000,h:700};drawView();});
  svg?.addEventListener("wheel",event=>{event.preventDefault();const p=point(event),factor=event.deltaY<0?.88:1.14;const w=clamp(view.w*factor,250,1000),h=w*.7;view.x=clamp(p.x-(p.x-view.x)*w/view.w,0,1000-w);view.y=clamp(p.y-(p.y-view.y)*h/view.h,0,700-h);view.w=w;view.h=h;drawView();},{passive:false});
  svg?.addEventListener("pointerdown",event=>{
    const markerNode=event.target.closest("[data-map-marker]"),p=point(event);
    if(markerNode){gesture={kind:"marker",id:markerNode.dataset.mapMarker,startX:p.x,startY:p.y,clientX:event.clientX,clientY:event.clientY,originX:Number(markerNode.dataset.x),originY:Number(markerNode.dataset.y),node:markerNode};}
    else if(placeMode?.checked){const x=Math.round(clamp(p.x,45,955)),y=Math.round(clamp(p.y,65,650));form.elements.x.value=x;form.elements.y.value=y;form.elements.label.focus();placeMode.checked=false;toast(t("mapPointSelected",lang));return;}
    else gesture={kind:"pan",clientX:event.clientX,clientY:event.clientY,viewX:view.x,viewY:view.y};
    svg.setPointerCapture(event.pointerId);
  });
  svg?.addEventListener("pointermove",event=>{
    if(!gesture)return;
    if(gesture.kind==="pan"){const rect=svg.getBoundingClientRect();view.x=clamp(gesture.viewX-(event.clientX-gesture.clientX)*view.w/rect.width,0,1000-view.w);view.y=clamp(gesture.viewY-(event.clientY-gesture.clientY)*view.h/rect.height,0,700-view.h);drawView();}
    else {const rect=svg.getBoundingClientRect(),dx=(event.clientX-gesture.clientX)*view.w/rect.width,dy=(event.clientY-gesture.clientY)*view.h/rect.height;gesture.node.setAttribute("transform",`translate(${dx} ${dy})`);}
  });
  const finish=async event=>{
    if(!gesture)return;const done=gesture;gesture=null;
    if(done.kind==="marker"){const all=await getAll("mapFeatures"),feature=all.find(item=>item.id===done.id);if(feature){const rect=svg.getBoundingClientRect();feature.x=Math.round(clamp(done.originX+(event.clientX-done.clientX)*view.w/rect.width,45,955));feature.y=Math.round(clamp(done.originY+(event.clientY-done.clientY)*view.h/rect.height,65,650));await put("mapFeatures",feature);await audit("facility.map.feature.moved",feature.id);await refresh();}}
  };
  svg?.addEventListener("pointerup",finish);svg?.addEventListener("pointercancel",finish);
  root.querySelectorAll("[data-map-layer]").forEach(input=>input.addEventListener("change",()=>root.querySelectorAll(`[data-map-type="${input.dataset.mapLayer}"]`).forEach(node=>node.style.display=input.checked?"":"none")));
  form?.addEventListener("submit",async event=>{
    event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget).entries()),x=Number(data.x),y=Number(data.y);
    if(!data.label.trim()||!Number.isInteger(x)||!Number.isInteger(y)||x<45||x>955||y<65||y>650)return;
    const feature={id:crypto.randomUUID(),label:data.label.trim(),type:kinds.includes(data.type)?data.type:"building",x,y,createdAt:new Date().toISOString()};
    await put("mapFeatures",feature);await audit("facility.map.feature.created",feature.id);toast(t("mapSaved",lang));await refresh();
  });
  root.querySelectorAll("[data-map-delete]").forEach(button=>button.addEventListener("click",async()=>{await remove("mapFeatures",button.dataset.mapDelete);await audit("facility.map.feature.deleted",button.dataset.mapDelete);toast(t("featureDeleted",lang));await refresh();}));
}
