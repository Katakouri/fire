import {getAll,put,remove,audit} from "./db.js";

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kinds=["building","tank","hydrant","esd","muster","gate","road"];
const colors={building:"#3b82f6",tank:"#06b6d4",hydrant:"#22d3ee",esd:"#ef4444",muster:"#22c55e",gate:"#f59e0b",road:"#94a3b8"};

function marker(feature){
  const x=feature.x,y=feature.y,label=esc(feature.label),color=colors[feature.type]||"#94a3b8",roadEnd=Math.min(x+110,988);
  if(feature.type==="road")return `<g><path d="M ${x} ${y} h ${roadEnd-x}" stroke="#475569" stroke-width="15" stroke-linecap="round"/><path d="M ${x} ${y} h ${roadEnd-x}" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="9 7"/><text x="${(x+roadEnd)/2}" y="${y-14}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="tank")return `<g><circle cx="${x}" cy="${y}" r="27" fill="${color}" fill-opacity=".3" stroke="${color}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#e2e8f0" stroke-opacity=".6"/><text x="${x}" y="${y+48}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="esd")return `<g><path d="M ${x} ${y-19} l 19 19 -19 19 -19 -19 z" fill="${color}" stroke="#fee2e2" stroke-width="2"/><text x="${x}" y="${y+39}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="hydrant")return `<g><circle cx="${x}" cy="${y}" r="17" fill="${color}" stroke="#e0f2fe" stroke-width="2"/><text x="${x}" y="${y+5}" fill="#082f49" font-size="15" font-weight="900" text-anchor="middle">H</text><text x="${x}" y="${y+36}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="muster")return `<g><circle cx="${x}" cy="${y}" r="20" fill="${color}" stroke="#dcfce7" stroke-width="2"/><text x="${x}" y="${y+5}" fill="#fff" font-size="15" font-weight="900" text-anchor="middle">M</text><text x="${x}" y="${y+40}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="gate")return `<g><rect x="${x-26}" y="${y-14}" width="52" height="28" rx="5" fill="${color}" stroke="#ffedd5" stroke-width="2"/><text x="${x}" y="${y+5}" fill="#172234" font-size="12" font-weight="900" text-anchor="middle">GATE</text><text x="${x}" y="${y+33}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  return `<g><rect x="${x-42}" y="${y-23}" width="84" height="46" rx="6" fill="${color}" fill-opacity=".32" stroke="${color}" stroke-width="2.5"/><text x="${x}" y="${y+5}" fill="#f8fafc" font-size="13" font-weight="700" text-anchor="middle">${label}</text></g>`;
}

export async function renderFacilityMap(t,lang){
  const features=(await getAll("mapFeatures")).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const markers=features.map(marker).join("");
  return `
  <div class="page-heading"><div><div class="eyebrow">${t("workspace",lang)}</div><h1>${t("facilityMap",lang)}</h1><p>${t("mapSub",lang)}</p></div></div>
  <div class="safety-note">${t("mapDisclaimer",lang)}</div>
  <div class="map-layout">
    <section class="panel map-canvas-panel">
      <div class="map-canvas-wrap">
        <svg class="facility-map-svg" viewBox="0 0 1000 700" role="img" aria-label="${t("facilityMap",lang)}">
          <defs><pattern id="map-grid-v6" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#7890aa" stroke-opacity=".18" stroke-width="1"/></pattern></defs>
          <rect width="1000" height="700" fill="#0b1728"/><rect width="1000" height="700" fill="url(#map-grid-v6)"/>
          <rect x="12" y="12" width="976" height="676" rx="12" fill="none" stroke="#45627e" stroke-width="2"/>
          <text x="28" y="38" fill="#91a2b8" font-size="15">${t("facilityMap",lang)} · USER-DEFINED LAYOUT</text>
          ${markers}
        </svg>
      </div>
    </section>
    <section class="panel"><div class="panel-head"><div><h2>${t("addMapFeature",lang)}</h2><p>${features.length} · ${t("mapFeatures",lang)}</p></div><span class="metric-icon">⌖</span></div>
      <form id="map-feature-form" class="ops-form">
        <label>${t("featureLabel",lang)}<input name="label" maxlength="55" required></label>
        <label>${t("featureType",lang)}<select name="type">${kinds.map(kind=>`<option value="${kind}">${t(kind,lang)}</option>`).join("")}</select></label>
        <div class="form-grid">
          <label>${t("xCoordinate",lang)}<input name="x" type="number" min="45" max="955" value="500" required></label>
          <label>${t("yCoordinate",lang)}<input name="y" type="number" min="65" max="650" value="350" required></label>
        </div>
        <button class="button primary" type="submit">${t("addMapFeature",lang)}</button>
      </form>
    </section>
  </div>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("mapFeatures",lang)}</h2><p>${features.length}</p></div></div>
    ${features.length?`<div class="table-wrap"><table><thead><tr><th>${t("featureLabel",lang)}</th><th>${t("featureType",lang)}</th><th>X</th><th>Y</th><th></th></tr></thead><tbody>${features.map(feature=>`<tr><td class="resource-name">${esc(feature.label)}</td><td>${t(feature.type,lang)}</td><td>${feature.x}</td><td>${feature.y}</td><td><button class="button secondary small" data-map-delete="${feature.id}">${t("deleteFeature",lang)}</button></td></tr>`).join("")}</tbody></table></div>`:`<div class="empty-state"><b>${t("noMapFeatures",lang)}</b></div>`}
  </section>`;
}

export function bindFacilityMap(root,{t,lang,toast,refresh}){
  root.querySelector("#map-feature-form")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const x=Number(data.x),y=Number(data.y);
    if(!data.label.trim()||!Number.isInteger(x)||!Number.isInteger(y)||x<45||x>955||y<65||y>650)return;
    const feature={id:crypto.randomUUID(),label:data.label.trim(),type:kinds.includes(data.type)?data.type:"building",x,y,createdAt:new Date().toISOString()};
    await put("mapFeatures",feature);await audit("facility.map.feature.created",feature.id);
    toast(t("mapSaved",lang));await refresh();
  });
  root.querySelectorAll("[data-map-delete]").forEach(button=>button.addEventListener("click",async()=>{
    await remove("mapFeatures",button.dataset.mapDelete);await audit("facility.map.feature.deleted",button.dataset.mapDelete);
    toast(t("featureDeleted",lang));await refresh();
  }));
}
