import {getAll,put,remove,audit} from "./db.js";

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kinds=["building","tank","hydrant","esd","muster","gate","road"];
const colors={building:"#3b82f6",tank:"#06b6d4",hydrant:"#22d3ee",esd:"#ef4444",muster:"#22c55e",gate:"#f59e0b",road:"#94a3b8"};

function marker(feature){
  const x=feature.x,y=feature.y,label=esc(feature.label),color=colors[feature.type]||"#94a3b8";
  if(feature.type==="road")return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="road" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><path d="M ${x-48} ${y} h 96" stroke="#475569" stroke-width="15" stroke-linecap="round"/><path d="M ${x-48} ${y} h 96" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="9 7"/><text x="${x}" y="${y-14}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="tank")return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="tank" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><circle cx="${x}" cy="${y}" r="27" fill="${color}" fill-opacity=".3" stroke="${color}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#e2e8f0" stroke-opacity=".6"/><text x="${x}" y="${y+48}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="esd")return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="esd" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><path d="M ${x} ${y-19} l 19 19 -19 19 -19 -19 z" fill="${color}" stroke="#fee2e2" stroke-width="2"/><text x="${x}" y="${y+39}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="hydrant")return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="hydrant" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><circle cx="${x}" cy="${y}" r="17" fill="${color}" stroke="#e0f2fe" stroke-width="2"/><text x="${x}" y="${y+5}" fill="#082f49" font-size="15" font-weight="900" text-anchor="middle">H</text><text x="${x}" y="${y+36}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="muster")return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="muster" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><circle cx="${x}" cy="${y}" r="20" fill="${color}" stroke="#dcfce7" stroke-width="2"/><text x="${x}" y="${y+5}" fill="#fff" font-size="15" font-weight="900" text-anchor="middle">M</text><text x="${x}" y="${y+40}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  if(feature.type==="gate")return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="gate" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><rect x="${x-26}" y="${y-14}" width="52" height="28" rx="5" fill="${color}" stroke="#ffedd5" stroke-width="2"/><text x="${x}" y="${y+5}" fill="#172234" font-size="12" font-weight="900" text-anchor="middle">GATE</text><text x="${x}" y="${y+33}" fill="#f8fafc" font-size="13" text-anchor="middle">${label}</text></g>`;
  return `<g class="map-marker" data-map-marker="${esc(feature.id)}" data-map-type="building" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${label}"><rect x="${x-42}" y="${y-23}" width="84" height="46" rx="6" fill="${color}" fill-opacity=".32" stroke="${color}" stroke-width="2.5"/><text x="${x}" y="${y+5}" fill="#f8fafc" font-size="13" font-weight="700" text-anchor="middle">${label}</text></g>`;
}

export async function renderFacilityMap(t,lang){
  const features=(await getAll("mapFeatures")).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const markers=features.map(marker).join("");
  return `
  <div class="page-heading"><div><div class="eyebrow">${t("workspace",lang)}</div><h1>${t("facilityMap",lang)}</h1><p>${t("mapSub",lang)}</p></div></div>
  <div class="safety-note">${t("mapDisclaimer",lang)}</div>
  <div class="map-toolbar">
    <div class="map-tool-group"><button class="button secondary small" id="map-zoom-in" type="button">＋ ${t("zoomIn",lang)}</button><button class="button secondary small" id="map-zoom-out" type="button">− ${t("zoomOut",lang)}</button><button class="button secondary small" id="map-reset" type="button">${t("resetMap",lang)}</button></div>
    <label class="map-place-toggle"><input id="map-place-mode" type="checkbox"> ${t("placeByClick",lang)}</label>
    <span class="map-hint">${t("mapDragHint",lang)}</span>
  </div>
  <div class="map-layout">
    <section class="panel map-canvas-panel">
      <div class="map-canvas-wrap" id="map-canvas-wrap">
        <svg class="facility-map-svg" id="facility-map-svg" viewBox="0 0 1000 700" role="img" aria-label="${t("facilityMap",lang)}">
          <defs><pattern id="map-grid-v6" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#7890aa" stroke-opacity=".18" stroke-width="1"/></pattern></defs>
          <rect width="1000" height="700" fill="#0b1728"/><rect width="1000" height="700" fill="url(#map-grid-v6)"/>
          <rect x="12" y="12" width="976" height="676" rx="12" fill="none" stroke="#45627e" stroke-width="2"/>
          <text x="28" y="38" fill="#91a2b8" font-size="15">${t("facilityMap",lang)} · USER-DEFINED LAYOUT</text>
          <g id="map-markers">${markers}</g>
        </svg>
      </div>
      <div class="map-legend">${kinds.map(kind=>`<label><input type="checkbox" data-map-layer="${kind}" checked><i style="--legend-color:${colors[kind]}"></i>${t(kind,lang)}</label>`).join("")}</div>
    </section>
    <section class="panel"><div class="panel-head"><div><h2>${t("addMapFeature",lang)}</h2><p>${features.length} · ${t("mapFeatures",lang)}</p></div><span class="metric-icon">⌖</span></div>
      <form id="map-feature-form" class="ops-form">
        <label>${t("featureLabel",lang)}<input name="label" maxlength="55" required></label>
        <label>${t("featureType",lang)}<select name="type">${kinds.map(kind=>`<option value="${kind}">${t(kind,lang)}</option>`).join("")}</select></label>
        <div class="form-grid">
          <label>X<input name="x" type="number" min="45" max="955" value="500" required></label>
          <label>Y<input name="y" type="number" min="65" max="650" value="350" required></label>
        </div>
        <button class="button primary" type="submit">${t("addMapFeature",lang)}</button>
      </form>
    </section>
  </div>
  <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>${t("mapFeatures",lang)}</h2><p>${features.length}</p></div></div>
    ${features.length?`<div class="table-wrap"><table><thead><tr><th>${t("featureLabel",lang)}</th><th>${t("featureType",lang)}</th><th>X</th><th>Y</th><th></th></tr></thead><tbody>${features.map(feature=>`<tr><td class="resource-name">${esc(feature.label)}</td><td>${t(feature.type,lang)}</td><td>${feature.x}</td><td>${feature.y}</td><td><button class="button secondary small" data-map-delete="${esc(feature.id)}">${t("deleteFeature",lang)}</button></td></tr>`).join("")}</tbody></table></div>`:`<div class="empty-state"><b>${t("noMapFeatures",lang)}</b></div>`}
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
    if(!gesture)return;const p=point(event);
    if(gesture.kind==="pan"){view.x=clamp(gesture.viewX-(p.x-gesture.x),0,1000-view.w);view.y=clamp(gesture.viewY-(p.y-gesture.y),0,700-view.h);drawView();}
    else {const dx=p.x-gesture.startX,dy=p.y-gesture.startY;gesture.node.setAttribute("transform",`translate(${dx} ${dy})`);}
  });
  svg?.addEventListener("pointerup",async event=>{
    if(!gesture)return;const done=gesture;gesture=null;
    if(done.kind==="marker"){const p=point(event),all=await getAll("mapFeatures"),feature=all.find(item=>item.id===done.id);if(feature){const node=root.querySelector(`[data-map-marker="${CSS.escape(done.id)}"]`);const prior=node?.getAttribute("transform");if(prior?.startsWith("translate(")){const match=prior.match(/translate\(([-\d.]+) ([-\d.]+)\)/);if(match){feature.x=Math.round(clamp(Number(match[1]),45,955));feature.y=Math.round(clamp(Number(match[2]),65,650));await put("mapFeatures",feature);await audit("facility.map.feature.moved",feature.id);await refresh();}}}}
  });
  root.querySelectorAll("[data-map-layer]").forEach(input=>input.addEventListener("change",()=>root.querySelectorAll(`[data-map-type="${input.dataset.mapLayer}"]`).forEach(node=>node.style.display=input.checked?"":"none")));
  form?.addEventListener("submit",async event=>{
    event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget).entries());const x=Number(data.x),y=Number(data.y);
    if(!data.label.trim()||!Number.isInteger(x)||!Number.isInteger(y)||x<45||x>955||y<65||y>650)return;
    const feature={id:crypto.randomUUID(),label:data.label.trim(),type:kinds.includes(data.type)?data.type:"building",x,y,createdAt:new Date().toISOString()};
    await put("mapFeatures",feature);await audit("facility.map.feature.created",feature.id);toast(t("mapSaved",lang));await refresh();
  });
  root.querySelectorAll("[data-map-delete]").forEach(button=>button.addEventListener("click",async()=>{await remove("mapFeatures",button.dataset.mapDelete);await audit("facility.map.feature.deleted",button.dataset.mapDelete);toast(t("featureDeleted",lang));await refresh();}));
}
