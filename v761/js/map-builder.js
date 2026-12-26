/* Fire Rescue Mobile Command Center V6 — Code-Driven Facility Map Builder & Blueprint Studio (100% Offline) */
(() => {
  'use strict';
  const A = window.APP;
  if (!A) return;
  const { $, esc, t, toast, modal, closeModal, download, lsGet, lsSet } = A;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const DEFAULT_BLUEPRINT = {
    name: 'Khor Samar LNG Terminal',
    space: 'aerial-1536x864',

    entities: []
  };

  const TEMPLATES={default:()=>({...DEFAULT_BLUEPRINT,entities:[]})};
  function validLayer(bp){
    const inside=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=1536&&y>=0&&y<=864;
    return (!bp?.background||(typeof bp.background==='string'&&bp.background.length<5000000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(bp.background)))&&bp?.space===DEFAULT_BLUEPRINT.space&&Array.isArray(bp.entities)&&bp.entities.length<=2000&&
      bp.entities.every(e=>e&&typeof e.id==='string'&&typeof e.label==='string'&&['pip','pda'].every(k=>e[k]==null||typeof e[k]==='string')&&
        (e.units==null||Array.isArray(e.units)&&e.units.every(id=>typeof id==='string'))&&
        (e.floors==null||Array.isArray(e.floors)&&e.floors.every(f=>typeof f?.name==='string'&&typeof f.src==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(f.src)))&&
        ['vehicle','tank','unit','building','road','esd','hydrant','muster'].includes(e.type)&&
        /^#[0-9a-f]{6}$/i.test(e.color)&&inside(e.x,e.y)&&(e.type!=='road'||inside(e.x2,e.y2)))&&
      new Set(bp.entities.map(e=>e.id)).size===bp.entities.length;
  }

  let draft629=null;
  const msg629=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const activeDraft=()=>editor610()&&A.S.mapBuilderOn&&draft629;
  function draftRoute630(roads,start,end,closed){
    if(roads.length>250)return null;
    const graph=new Map(),lines=roads.filter(r=>r.x===r.x2||r.y===r.y2).map(r=>({
      id:r.id,x:Math.min(r.x,r.x2),y:Math.min(r.y,r.y2),X:Math.max(r.x,r.x2),Y:Math.max(r.y,r.y2),nodes:new Set()
    }));
    function add(r,x,y){
      const key=x+','+y;
      if(!graph.has(key))graph.set(key,{x,y,edges:new Set(),d:Infinity});
      const p=graph.get(key);r.nodes.add(p);return p
    }
    function attach(p){
      let best=Infinity,n;
      for(const r of lines){
        const x=Math.max(r.x,Math.min(p.x,r.X)),y=Math.max(r.y,Math.min(p.y,r.Y)),d=Math.hypot(x-p.x,y-p.y);
        if(d<best){best=d;n=add(r,x,y)}
      }
      return best<=Math.max(40,(+p.w||0)/2+18,(+p.h||0)/2+18,(+p.r||0)+18)?n:null
    }
    const a=attach(start),b=attach(end);
    if(!a||!b)return null;
    for(const r of lines)for(const s of lines){
      const x=Math.max(r.x,s.x),y=Math.max(r.y,s.y),X=Math.min(r.X,s.X),Y=Math.min(r.Y,s.Y);
      if(x>X||y>Y)continue;
      add(r,x,y);add(s,x,y);add(r,X,Y);add(s,X,Y)
    }
    for(const r of lines)if(!closed.has(r.id)){
      const ns=[...r.nodes].sort((a,b)=>a.x-b.x||a.y-b.y);
      for(let i=1;i<ns.length;i++){ns[i].edges.add(ns[i-1]);ns[i-1].edges.add(ns[i])}
    }
    if(!a.edges.size||!b.edges.size)return null;
    a.d=0;const queue=new Set([a]);
    while(queue.size){
      let u;for(const v of queue)if(!u||v.d<u.d)u=v;
      queue.delete(u);
      if(u===b){const path=[];for(let n=b;n;n=n.prev)path.push([n.x,n.y]);return path.reverse()}
      for(const v of u.edges){
        const d=u.d+Math.hypot(u.x-v.x,u.y-v.y);
        if(d<v.d){v.d=d;v.prev=u;queue.add(v)}
      }
    }
    return null
  }
  function preview630(){
    if(!activeDraft())return;
    const L=msg629,items=draft629.entities,roads=items.filter(i=>i.type==='road'),fleet=items.filter(i=>i.type==='vehicle'),sites=items.filter(i=>['building','tank','unit'].includes(i.type)&&!i.station);
    if(!sites.length||!fleet.length||!roads.length||roads.length>250)return toast(L('أضف موقعاً وآلية وطريقاً. الحد 250 طريقاً.','Add a site, a vehicle and 1–250 roads'),'info');
    const dlg=document.createElement('dialog');document.body.append(dlg);
    dlg.style.cssText='width:min(1100px,96vw);max-width:96vw;max-height:94dvh;overflow:auto;background:#0d1d2e;color:#fff;border:1px solid #46667c;border-radius:16px;padding:12px';
    const add=(p,t,v)=>{const e=document.createElement(t);e.textContent=v||'';p.append(e);return e};
    const bar=add(dlg,'div');bar.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';
    add(bar,'strong',L('تمرين بصري · أقرب نقطة طريق','Visual drill · nearest road point'));
    const select=add(bar,'select');sites.forEach((s,i)=>select.add(new Option(s.label,i)));
    const btn=(label,fn)=>{const b=add(bar,'button',label);b.className='btn';b.onclick=fn;return b};
    const plan=add(dlg,'p'),status=add(dlg,'div');status.style.color='#87ead3';
    const board=svgEl(document,'svg',{viewBox:'0 0 1536 864',style:'width:100%;display:block;margin:10px auto'});
    dlg.append(board);
    const src=A.getMapSvgDoc().querySelector('svg');
    for(const defs of src.querySelectorAll('defs'))board.append(document.importNode(defs,true));
    const layer=document.importNode(src.querySelector('#aerialEntities'),true);board.append(layer);
    const paths=svgEl(document,'g',{'pointer-events':'none'});board.append(paths);
    const nodes=new Map([...layer.querySelectorAll('[data-mbid]')].map(n=>[n.dataset.mbid,n]));
    const closed=new Set(),off=new Set();
    let frame,started=false;
    add(dlg,'small',L('اضغط على طريق أو هايدرانت لتغيير حالته. يعاد حساب المسارات من المواقف عند تغيير الطرق.','Tap roads or hydrants to toggle status. Road changes restart routes from parking.'));
    const floors=add(dlg,'div');
    function draw(run=false){
      cancelAnimationFrame(frame);paths.replaceChildren();floors.replaceChildren();started=run;
      const target=sites[+select.value],moves=[];
      const assigned=fleet.filter(v=>!target.units?.length||target.units.includes(v.id));
      plan.textContent='PIP · '+(target.pip||'—')+' | PDA · '+(target.pda||'—')+' · '+assigned.map(v=>v.label).join(', ');
      for(const f of target.floors||[]){
        const section=add(floors,'details');add(section,'summary',f.name);
        const image=add(section,'img');image.style.width='100%';image.src=f.src
      }
      for(const v of fleet)nodes.get(v.id).removeAttribute('transform');
      for(const v of assigned){
        const route=draftRoute630(roads,v,target,closed);
        if(!route)continue;
        const path=svgEl(document,'path',{d:'M'+route.map(p=>p.join(' ')).join(' L'),stroke:'#54ffe1','stroke-width':5,fill:'none','stroke-dasharray':'10 5'});
        paths.append(path);moves.push({v,path,len:path.getTotalLength(),origin:route[0]})
      }
      let count=-1;
      const report=n=>{if(n===count)return;count=n;status.textContent=L('وصلت ','Arrived ')+n+'/'+assigned.length+L(' · بلا مسار ',' · No route ')+(assigned.length-moves.length)+L(' · مغلق ',' · Closed ')+closed.size};
      report(0);if(!run||!moves.length)return;
      const begin=performance.now();
      function tick(now){
        if(!dlg.open)return;
        let done=0;
        for(const [i,m] of moves.entries()){
          const d=(now-begin-i*450)*.09;if(d<0)continue;
          const p=m.len?m.path.getPointAtLength(Math.min(d,m.len)):{x:m.origin[0],y:m.origin[1]};
          nodes.get(m.v.id).setAttribute('transform','translate('+(p.x-m.v.x)+' '+(p.y-m.v.y)+')');
          if(d>=m.len)done++
        }
        report(done);if(done<moves.length)frame=requestAnimationFrame(tick)
      }
      frame=requestAnimationFrame(tick)
    }
    const offline=add(dlg,'p');
    for(const i of items.filter(i=>['hydrant','road'].includes(i.type))){
      const g=nodes.get(i.id),set=i.type==='road'?closed:off;
      g.onclick=()=>{
        if(set.has(i.id))set.delete(i.id);else set.add(i.id);
        if(i.type==='road'){g.querySelector('line').setAttribute('stroke',set.has(i.id)?'#e33b3b':i.color);draw(started)}
        else{g.style.opacity=set.has(i.id)?'.25':'1';offline.textContent=L('خارج الخدمة · ','Offline · ')+items.filter(v=>off.has(v.id)).map(v=>v.label).join(', ')}
      }
    }
    select.onchange=()=>draw();
    btn(L('إرسال للمحاكاة','Send to simulation'),()=>draw(true)).classList.add('pri');
    btn(L('عودة للمواقف','Return to bays'),()=>draw());
    btn(L('إغلاق','Close'),()=>dlg.close());
    dlg.onclose=()=>{cancelAnimationFrame(frame);dlg.remove()};
    dlg.showModal();draw()
  }
  function entity630(item,form,bp){
    const L=msg629,box=document.createElement('fieldset');
    form.prepend(box);
    function check(label,on){
      const row=document.createElement('label'),c=document.createElement('input');
      c.type='checkbox';c.checked=on;row.append(c,' '+label);box.append(row);return c
    }
    const station=item.type==='building'?check(L('محطة إطفاء','Fire station'),item.station):null;
    const choices=[];
    if(['tank','unit','building'].includes(item.type)){
      const title=document.createElement('p');title.textContent=L('آليات PDA · عدم الاختيار يرسل الجميع','PDA vehicles · leave empty for all');box.append(title);
      for(const v of bp.entities.filter(e=>e.type==='vehicle'))choices.push([v.id,check(v.label,item.units?.includes(v.id))]);
    }
    let files;
    if(item.type==='building'){
      const row=document.createElement('label');row.textContent=L('مخططات الطوابق · اسم الملف هو اسم الطابق','Floor plans · filenames identify floors');
      files=document.createElement('input');files.type='file';files.multiple=true;files.accept='image/png,image/jpeg,image/webp';row.append(files);box.append(row);
      for(const f of item.floors||[]){
        const d=document.createElement('details'),summary=document.createElement('summary'),img=document.createElement('img');
        summary.textContent=f.name;img.src=f.src;img.style.width='100%';d.append(summary,img);box.append(d)
      }
    }
    if(!box.children.length)box.remove();
    return async()=>{
      const floors=[...(item.floors||[])];
      for(const f of files?.files||[]){
        if(f.size>2000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
        const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
        const old=floors.findIndex(p=>p.name===f.name);
        floors[old<0?floors.length:old]={name:f.name,src}
      }
      if(station){item.station=station.checked;item.floors=floors}
      if(choices.length)item.units=choices.filter(c=>c[1].checked).map(c=>c[0])
    }
  }

  let draftKey='facility_draft629';
  function switch629(bp){
    draft629=bp;
    undo610.length=redo610.length=0;last610=null;_roadStartPt=null;
    A.S.mapBuilderTool='select';
    syncBuilderBar();renderCustomMapLayer();
  }
  async function reference629(file){
    if(!file||!editor610())return;
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12582912)throw Error();
      const img=await createImageBitmap(file);
      const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=864;
      const ctx=canvas.getContext('2d'),scale=Math.min(1536/img.width,864/img.height);
      const w=img.width*scale,h=img.height*scale;
      ctx.fillStyle='#102236';ctx.fillRect(0,0,1536,864);
      ctx.drawImage(img,(1536-w)/2,(864-h)/2,w,h);img.close();
      const background=canvas.toDataURL('image/jpeg',.93);
      if(!editor610()||!A.S.mapBuilderOn)return;
      if(!draft629){
        const saved=await window.DB.get('settings',draftKey);
        if(saved?.data&&!window.confirm(msg629('استبدال صورة المسودة المحفوظة مع الاحتفاظ بعناصرها؟','Replace saved draft image and retain its elements?')))return;
        if(!editor610()||!A.S.mapBuilderOn)return;
        switch629(validLayer(saved?.data)?saved.data:{...DEFAULT_BLUEPRINT,entities:[],background});
      }
      await saveBlueprint({...draft629,background});
    }catch{toast(msg629('تعذر فتح الصورة. اختر PNG أو JPEG أو WebP حتى 12 ميغابايت.','Choose a PNG, JPEG or WebP up to 12 MB.'),'bad')}
  }
  function bindDrag629(svg){
    if(!svg.addEventListener||svg.dataset.drag629)return;
    svg.dataset.drag629='1';
    let drag;
    const point=e=>new window.DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.addEventListener('pointerdown',e=>{
      if(!editor610()||!A.S.mapBuilderOn||A.S.mapBuilderTool!=='select'||e.button!==0)return;
      const node=e.target.closest('[data-mbid]');
      if(!node)return;
      const item=getBlueprint().entities.find(i=>i.id===node.dataset.mbid);
      if(!item)return;
      e.stopImmediatePropagation();
      if(drag)return;
      svg.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,item,node,p:point(e),x:e.clientX,y:e.clientY};
    },true);
    svg.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      e.stopImmediatePropagation();
      if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
      const p=point(e),i=drag.item,step=snap610?10:1;
      for(const axis of ['x','y']){
        const a=i[axis],b=i.type==='road'?i[axis+'2']:a;
        const delta=Math.round((a+p[axis]-drag.p[axis])/step)*step-a;
        drag[axis]=Math.max(-Math.min(a,b),Math.min((axis==='x'?1536:864)-Math.max(a,b),delta));
      }
      drag.moved=true;
      drag.node.setAttribute('transform','translate('+drag.x+' '+drag.y+')');
    },true);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,e=>{
      if(drag?.id!==e.pointerId)return;
      e.stopImmediatePropagation();
      const d=drag;drag=null;d.node.removeAttribute('transform');
      if(event!=='pointerup'||!editor610()||!A.S.mapBuilderOn||!getBlueprint().entities.includes(d.item))return;
      if(!d.moved)return openEntityEditModal(d.item);
      const bp=getBlueprint();
      for(const axis of ['x','y']){
        d.item[axis]+=d[axis];
        if(d.item.type==='road')d.item[axis+'2']+=d[axis];
      }
      saveBlueprint(bp);
    },true);
  }

  function getBlueprint() {
    if(activeDraft())return draft629;
    if (A.S.mapBlueprint?.space===DEFAULT_BLUEPRINT.space) return A.S.mapBlueprint;
    try {
      const raw = lsGet('station650.aerial.layer621', '');
      if (raw) {
        const layer=JSON.parse(raw);if(validLayer(layer))return A.S.mapBlueprint=layer;

      }
    } catch (e) { /* ignore */ }
    A.S.mapBlueprint = JSON.parse(JSON.stringify(DEFAULT_BLUEPRINT));
    return A.S.mapBlueprint;
  }

  const undo610=[],redo610=[],editor610=()=>A.prefs.role==='admin'&&location.hash.startsWith('#/map');
  let last610=null,snap610=false;
  const copy610=bp=>({...bp,entities:bp.entities.map(e=>({...e}))});
  async function saveBlueprint(bp,replay=false) {
    if(!editor610())return;
    if(!replay && last610){undo610.push(last610);if(undo610.length>20)undo610.shift();redo610.length=0}
    const clean={...DEFAULT_BLUEPRINT,entities:bp.entities};
    if(!validLayer(clean))throw new Error('Invalid aerial layer');

    if(activeDraft()){
      clean.background=bp.background||draft629.background;
      draft629=clean;last610=copy610(clean);
      renderCustomMapLayer();syncBuilderBar();
      try{await window.DB.put('settings',{id:draftKey,data:clean},{force:true})}
      catch{toast(msg629('لم تحفظ المسودة. صدّر نسخة JSON.','Draft save failed. Export JSON.'),'bad')}
      return;
    }
    last610=copy610(clean);A.S.mapBlueprint = clean;
    try { lsSet('station650.aerial.layer621', JSON.stringify(clean)); } catch (e) { /* quota fallback to IDB */ }
    try { await window.DB.put('settings', { id: 'aerial_layer621', data: clean }, { force: true }); } catch (e) { /* ignore */ }
    renderCustomMapLayer();
    syncBuilderBar();
  }

  async function loadBlueprintFromDb() {
    try {
      const rec = await window.DB.get('settings', 'aerial_layer621');
      if (!A.S.mapBuilderOn && validLayer(rec?.data)) {
        A.S.mapBlueprint=rec.data;

        renderCustomMapLayer();
      }
    } catch (e) { /* ignore */ }
  }

  function svgEl(doc, tag, attrs, text) {
    const el = doc.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = String(text);
    return el;
  }

  function renderCustomMapLayer() {
    const d = A.getMapSvgDoc && A.getMapSvgDoc();
    if (!d) return;
    const svg=d.querySelector('svg');
    if (!svg) return;
    const bp = getBlueprint();

    const anchor=svg.querySelector('#drillScene');
    svg.querySelector('#aerialEntities')?.remove();

    /* 2. Custom vector entities layer */
    const entG = svgEl(d, 'g', { id: 'aerialEntities' });
    bindDrag629(svg);
    d.body?.classList.toggle('draft629',!!activeDraft());
    if(activeDraft()){
      entG.appendChild(svgEl(d,'image',{href:bp.background,x:0,y:0,width:1536,height:864}));
    }
    const roads = bp.entities.filter((e) => e.type === 'road');
    const others = bp.entities.filter((e) => e.type !== 'road');

    for (const rd of roads) {
      const g = svgEl(d, 'g', { 'data-mbid': rd.id, style: 'cursor:pointer' });
      g.appendChild(svgEl(d, 'line', {
        x1: rd.x, y1: rd.y, x2: rd.x2 ?? rd.x + 120, y2: rd.y2 ?? rd.y,
        stroke: rd.color || '#334155', 'stroke-width': 22, 'stroke-linecap': 'round'
      }));
      g.appendChild(svgEl(d, 'line', {
        x1: rd.x, y1: rd.y, x2: rd.x2 ?? rd.x + 120, y2: rd.y2 ?? rd.y,
        stroke: '#f8fafc', 'stroke-width': 1.5, 'stroke-dasharray': '10 8', opacity: 0.55
      }));
      const mx = (Number(rd.x) + Number(rd.x2 ?? rd.x + 120)) / 2;
      const my = (Number(rd.y) + Number(rd.y2 ?? rd.y)) / 2;
      if (rd.label) {
        g.appendChild(svgEl(d, 'text', {
          x: mx, y: my - 13, fill: '#cbd5e1', 'font-size': 10, 'font-weight': 700,
          'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif'
        }, rd.label));
      }
      entG.appendChild(g);
    }

    for (const item of others) {
      const g = svgEl(d, 'g', { 'data-mbid': item.id, style: 'cursor:pointer' });
      const col = item.color || '#3898ec';
      const x = Number(item.x), y = Number(item.y);

      if(item.type==='vehicle'){
        g.appendChild(svgEl(d,'use',{href:'#engine627',transform:'translate('+x+' '+y+') scale(1.35)'}));
        g.appendChild(svgEl(d,'text',{x,y:y+21,fill:'white',stroke:'#152331','stroke-width':3,'paint-order':'stroke','font-size':11,'text-anchor':'middle'},item.label));
      } else if (item.type === 'tank') {
        const r = Number(item.r) || 44;
        /* Containment bund */
        g.appendChild(svgEl(d, 'rect', {
          x: x - r - 12, y: y - r - 12, width: (r + 12) * 2, height: (r + 12) * 2,
          rx: 10, fill: 'rgba(15,23,42,0.55)', stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
        }));
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r: r, fill: col, 'fill-opacity': 0.28, stroke: col, 'stroke-width': 2.5 }));
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r: r * 0.65, fill: 'none', stroke: '#fff', 'stroke-width': 0.8, opacity: 0.4 }));
        g.appendChild(svgEl(d, 'text', { x, y: y + 4, fill: '#f8fafc', 'font-size': 11, 'font-weight': 800, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label || 'Tank'));
      } else if (item.type === 'unit' || item.type === 'building') {
        const w = Number(item.w) || 130, h = Number(item.h) || 74;
        g.appendChild(svgEl(d, 'rect', {
          x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 8,
          fill: item.station?'#dc2020':col, 'fill-opacity': item.station?.85:.28, stroke: col, 'stroke-width': 2.4
        }));
        if (item.type === 'unit') {
          g.appendChild(svgEl(d, 'line', { x1: x - w / 2 + 8, y1: y - h / 2 + 14, x2: x + w / 2 - 8, y2: y - h / 2 + 14, stroke: col, 'stroke-width': 1.2, opacity: 0.7 }));
        }
        g.appendChild(svgEl(d, 'text', { x, y: y + 4, fill: '#f8fafc', 'font-size': 11, 'font-weight': 800, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label || 'Unit'));
      } else if (item.type === 'hydrant') {
        g.appendChild(svgEl(d,'circle',{cx:x,cy:y,r:14,fill:'transparent'}));
        if(A.S.mapBuilderOn||!A.refreshWater629)g.appendChild(svgEl(d,'use',{href:'#hydrant627',x,y}));
      } else if (item.type === 'esd') {
        const r = Number(item.r) || 13;
        g.appendChild(svgEl(d, 'polygon', {
          points: `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`,
          fill: '#dc2626', stroke: '#fef08a', 'stroke-width': 2
        }));
        g.appendChild(svgEl(d, 'text', { x, y: y + r + 13, fill: '#fca5a5', 'font-size': 9.5, 'font-weight': 800, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label || 'ESD'));
      } else if (item.type === 'muster') {
        const r = Number(item.r) || 18;
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r, fill: '#16a34a', stroke: '#dcfce7', 'stroke-width': 2.2 }));
        g.appendChild(svgEl(d, 'text', { x, y: y + 4, fill: '#fff', 'font-size': 11, 'font-weight': 900, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, 'M'));
        if (item.label) g.appendChild(svgEl(d, 'text', { x, y: y + r + 13, fill: '#86efac', 'font-size': 10, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label));
      }
      entG.appendChild(g);
    }

    svg.insertBefore(entG,activeDraft()?null:anchor);
    if(!activeDraft())A.refreshWater629?.();

  }
  A.renderCustomMapLayer = renderCustomMapLayer;

  function openEntityEditModal(item) {
    const bp = getBlueprint();
    const isRoad = item.type === 'road';
    const isCircle = item.type === 'tank' || item.type === 'hydrant' || item.type === 'esd' || item.type === 'muster';
    const m = modal(
      '<h3>🛠️ ' + esc(t('mb_edit_entity')) + '</h3>' +
      '<form id="mbEntForm">' +
        '<div class="fgrid">' +
          '<div class="fl"><label>' + esc(t('f_name')) + '</label><input name="label" value="' + esc(item.label || '') + '" required maxlength="60"></div>' +
          '<div class="fl"><label>' + esc(t('f_type')) + '</label><select name="type">' +
            ['vehicle','tank', 'unit', 'building', 'hydrant', 'esd', 'muster', 'road'].map((tp) => '<option value="' + tp + '"' + (item.type === tp ? ' selected' : '') + '>' + esc(tp==='vehicle'?msg629('آلية','Vehicle'):t('mb_t_'+tp)) + '</option>').join('') +
          '</select></div>' +
          '<div class="fl"><label>X (0–1536)</label><input type="number" name="x" value="' + Math.round(item.x ?? 768) + '"></div>' +
          '<div class="fl"><label>Y (0–864)</label><input type="number" name="y" value="' + Math.round(item.y ?? 432) + '"></div>' +
          (isRoad
            ? '<div class="fl"><label>X2</label><input type="number" name="x2" value="' + Math.round(item.x2 ?? (item.x + 120)) + '"></div><div class="fl"><label>Y2</label><input type="number" name="y2" value="' + Math.round(item.y2 ?? item.y) + '"></div>'
            : (isCircle
              ? '<div class="fl"><label>Radius</label><input type="number" name="r" min="8" max="150" value="' + Math.round(item.r || 40) + '"></div>'
              : '<div class="fl"><label>Width</label><input type="number" name="w" min="24" max="400" value="' + Math.round(item.w || 130) + '"></div><div class="fl"><label>Height</label><input type="number" name="h" min="24" max="300" value="' + Math.round(item.h || 74) + '"></div>')) +
          '<div class="fl"><label>Color</label><input type="color" name="color" value="' + esc(item.color || '#3898ec') + '" style="height:38px;padding:2px"></div>' +
        '</div>' +
        '<div class="mact">' +
          '<button type="button" class="btn danger" id="mbDelEnt">' + esc(t('delete')) + '</button>' +
          '<div class="grow"></div>' +
          '<button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button>' +
          '<button class="btn pri">' + esc(t('save')) + '</button>' +
        '</div>' +
      '</form>'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    for(const key of ['pip','pda']){
      const field=document.createElement('label');field.className='fl';
      field.textContent=key==='pip'?msg629('PIP · خطة ما قبل الحادث','PIP · Pre-incident plan'):msg629('PDA · آليات وفرق الديمو','PDA · Demo attendance');
      const area=document.createElement('textarea');area.name=key;area.rows=2;area.maxLength=2000;area.value=item[key]||'';
      field.append(area);$('#mbEntForm').prepend(field);
    }
    $('#mbEntForm select[name=type]').disabled=true;
    $('#mbDelEnt').onclick = async () => {
      bp.entities = bp.entities.filter((x) => x.id !== item.id);
      await saveBlueprint(bp);
      closeModal();
      toast(t('deleted'), 'info');
    };
    const extra=entity630(item,$('#mbEntForm'),bp);
    $('#mbEntForm').onsubmit = async (e) => {
      e.preventDefault();
      try{await extra()}catch{return toast(msg629('كل مخطط صورة حتى 2 ميغابايت','Each floor image must be under 2 MB'),'bad')}
      const fd = new FormData(e.target);
      item.pip=fd.get('pip').trim();item.pda=fd.get('pda').trim();
      item.label = String(fd.get('label') || '').trim();
      item.type = String(fd.get('type') || item.type);
      const clamp=(k,max)=>Math.max(0,Math.min(max,Number(fd.get(k))));
      item.x=clamp('x',1536);item.y=clamp('y',864);
      if(fd.has('x2'))item.x2=clamp('x2',1536);
      if(fd.has('y2'))item.y2=clamp('y2',864);

      if (fd.has('r')) item.r = Math.max(8, Number(fd.get('r')) || 40);
      if (fd.has('w')) item.w = Math.max(24, Number(fd.get('w')) || 130);
      if (fd.has('h')) item.h = Math.max(24, Number(fd.get('h')) || 74);
      item.color = String(fd.get('color') || '#3898ec');
      await saveBlueprint(bp);
      closeModal();
      toast(t('saved'), 'ok');
    };
  }

  function openMapCodeModal() {
    const bp = getBlueprint();
    const exportObj = Object.assign({}, bp);
    const jsonStr = JSON.stringify(exportObj, null, 2);
    const m = modal(
      '<h3>📐 ' + esc(t('mb_code_title')) + '</h3>' +
      '<p class="muted sm">' + esc(t('mb_code_desc')) + '</p>' +
      '<form id="mbCodeForm">' +
        '<div class="fl"><textarea id="mbCodeText" rows="13" style="font-family:monospace;font-size:12px">' + esc(jsonStr) + '</textarea></div>' +
        '<div class="row wrap" style="margin-top:8px">' +
          '<button type="button" class="btn sm" id="mbExportJson">⬇️ ' + esc(t('mb_export_json')) + '</button>' +
          '<label class="btn sm">⬆️ ' + esc(t('mb_import_json')) + '<input type="file" id="mbImportJson" accept=".json,application/json" hidden></label>' +
          '<div class="grow"></div>' +
          '<button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button>' +
          '<button class="btn pri">' + esc(t('mb_apply_code')) + '</button>' +
        '</div>' +
      '</form>',
      'wide'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    $('#mbExportJson').onclick = () => download('facility-map-blueprint-' + A.today() + '.json', $('#mbCodeText').value, 'application/json');
    $('#mbImportJson').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      $('#mbCodeText').value = await f.text();
    };
    $('#mbCodeForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const parsed = JSON.parse($('#mbCodeText').value);
        if(!validLayer(parsed))throw new Error(A.prefs.lang==='ar'?'يلزم ملف طبقة الصورة الجوية الجديد':'Expected a valid aerial-1536x864 layer');
        if(!!parsed.background!==!!activeDraft()){
          if(!window.confirm(msg629('استيراد الملف في مساحة العمل المطابقة واستبدال عناصرها؟','Replace the contents of the matching workspace?')))return;
          switch629(parsed.background?parsed:null);
        }
        await saveBlueprint(parsed);
        closeModal();
        toast(t('mb_saved_toast'), 'ok');
      } catch (err) {
        toast(err.message, 'bad');
      }
    };
  }
  A.openMapCodeModal = openMapCodeModal;

  let _roadStartPt = null;
  function handleMapBuilderClick(ev, pt) {
    const bp = getBlueprint();
    const targetEnt = ev.target && ev.target.closest ? ev.target.closest('[data-mbid]') : null;

    /* Normal ops mode: clicking custom tank/unit/building opens its Pre-Fire Plan */
    if (!editor610()||!A.S.mapBuilderOn) {
      if (targetEnt) {
        const item = bp.entities.find((x) => x.id === targetEnt.dataset.mbid);
        if(item&&(item.pip||item.pda)){
          const box=modal('<h3>'+esc(item.label)+'</h3><b>PIP</b><p style="white-space:pre-wrap">'+esc(item.pip||'—')+'</p><b>PDA</b><p style="white-space:pre-wrap">'+esc(item.pda||'—')+'</p><button class="btn" data-x="c">'+esc(t('close'))+'</button>');
          box.onclick=e=>{if(e.target.closest('[data-x=c]'))closeModal()};return true
        }
        if (item && A.openUnitPfpByName) {
          ev.stopImmediatePropagation(); ev.preventDefault();
          A.openUnitPfpByName(item.label || item.type);
          return true;
        }
      }
      return false;
    }

    /* Builder mode is ON */
    ev.stopImmediatePropagation(); ev.preventDefault();
    const tool = A.S.mapBuilderTool || 'select';
    if (tool === 'select') {
      if (targetEnt) {
        const item = bp.entities.find((x) => x.id === targetEnt.dataset.mbid);
        if (item) openEntityEditModal(item);
      }
      return true;
    }

    const step=snap610?10:1,x=Math.min(1536,Math.round(pt.x/step)*step),y=Math.min(864,Math.round(pt.y/step)*step);
    if (tool === 'road') {
      if (!_roadStartPt) {
        _roadStartPt = { x, y };
        toast(t('mb_road_pt2'), 'info');
        return true;
      }
  
      const horizontal=Math.abs(x-_roadStartPt.x)>=Math.abs(y-_roadStartPt.y);
      const near=(n,list)=>{
        const nearest=list.reduce((best,v)=>Math.abs(n-v)<Math.abs(n-best)?v:best);
        return Math.abs(nearest-n)<=12?nearest:n
      };
      const axes=activeDraft()?[0, horizontal?1536:864]:horizontal?[43,396,851,1348,1516]:[41,141,185,238,261,334,335,430,485,526,635];
      const start=near(horizontal?_roadStartPt.x:_roadStartPt.y,axes);
      const end=near(horizontal?x:y,axes);
      if(start===end){_roadStartPt=null;return}
      const newRoad = {
        id: 'rd_' + Date.now().toString(36),
        type: 'road',
        label: 'Road ' + (bp.entities.filter((e) => e.type === 'road').length + 1),
        x:horizontal?start:_roadStartPt.x, y:horizontal?_roadStartPt.y:start, x2:horizontal?end:_roadStartPt.x, y2:horizontal?_roadStartPt.y:end, color: '#334155'
      };
      _roadStartPt = null;
      bp.entities.push(newRoad);
      saveBlueprint(bp);
      toast(t('mb_added_toast', { n: newRoad.label }), 'ok');
      return true;
    }

    const defaults = {
      tank: { label: 'TK-' + (bp.entities.filter((e) => e.type === 'tank').length + 101), r: 46, color: '#0284c7' },
      unit: { label: 'Unit ' + (bp.entities.filter((e) => e.type === 'unit').length + 1), w: 150, h: 84, color: '#ea580c' },
      building: { label: 'Bldg ' + (bp.entities.filter((e) => e.type === 'building').length + 1), w: 115, h: 70, color: '#2563eb' },
      vehicle:{label:'V-'+(bp.entities.filter(e=>e.type==='vehicle').length+1),color:'#d32221',w:40,h:20},
      hydrant: { label: 'FH-' + (bp.entities.filter((e) => e.type === 'hydrant').length + 1), r: 12, color: '#06b6d4' },
      esd: { label: 'ESD-' + (bp.entities.filter((e) => e.type === 'esd').length + 1), r: 13, color: '#ef4444' },
      muster: { label: 'Muster ' + (bp.entities.filter((e) => e.type === 'muster').length + 1), r: 18, color: '#16a34a' }
    };
    const def = defaults[tool] || defaults.unit;
    const ent = Object.assign({ id: tool + '_' + Date.now().toString(36), type: tool, x, y }, def);
    bp.entities.push(ent);
    saveBlueprint(bp);
    toast(t('mb_added_toast', { n: ent.label }), 'ok');
    return true;
  }
  A.handleMapBuilderClick = handleMapBuilderClick;

  function buildBuilderBarHtml() {
    if (!editor610()||!A.S.mapBuilderOn) return '';
    const bp = getBlueprint();
    if(!last610)last610=copy610(bp);
    const ar=A.prefs.lang==='ar';
    const cur = A.S.mapBuilderTool || 'select';
    const tools = [
      ['vehicle',ar?'آلية':'Vehicle'],
      ['select', '👆 ' + t('mb_select')],
      ['tank', '🛢️ ' + t('mb_t_tank')],
      ['unit', '🏭 ' + t('mb_t_unit')],
      ['building', '🏢 ' + t('mb_t_building')],
      ['hydrant', '💧 ' + t('mb_t_hydrant')],
      ['esd', '🔴 ' + t('mb_t_esd')],
      ['muster', '🟢 ' + t('mb_t_muster')],
      ['road', '🛣️ ' + t('mb_t_road')]
    ];
    return '<div id="mapBuilderBar" class="card" style="margin:0 0 8px;padding:10px 12px;border:1.5px solid var(--blue);background:var(--navy)">' +
      '<div class="row between wrap" style="gap:8px;margin-bottom:8px">' +
        '<b>🛠️ ' + esc(t('mb_studio_title')) + ' <span class="muted sm">(' + bp.entities.length + ' ' + esc(t('mb_items')) + ')</span></b>' +
        '<div class="row wrap" style="gap:6px">' +
          '<select id="mbWorkspace" aria-label="Map">'+Array.from({length:6},(_,i)=>'<option value="'+i+'" '+(draftKey==='facility_draft629'+(i||'')?'selected':'')+'>'+(ar?'خريطة ':'Map ')+(i+1)+'</option>').join('')+'</select>'+
          (activeDraft()?'<button id="mbPreview" class="btn pri sm">'+(ar?'محاكاة المسودة':'Draft simulation')+'</button>':'')+
          '<label class="btn sm">'+(ar?'رفع صورة':'Upload image')+'<input type="file" hidden id="mbPhoto" accept="image/png,image/jpeg,image/webp"></label>'+
          '<button class="btn sm" id="mbDraft">'+(activeDraft()?(ar?'العودة للديمو':'Back to demo'):(ar?'فتح المسودة':'Open draft'))+'</button>'+
          '<small>'+(activeDraft()?(ar?'مسودة مستقلة':'Independent draft'):(ar?'طبقة الديمو':'Demo layer'))+' · '+(ar?'اختر التحديد للسحب أو اضغط للتعديل':'Select to drag or tap to edit')+'</small>'+
          '<button class="btn sm" id="mbUndo" '+(!undo610.length?'disabled':'')+'>'+(ar?'تراجع':'Undo')+'</button>'+
          '<button class="btn sm" id="mbRedo" '+(!redo610.length?'disabled':'')+'>'+(ar?'إعادة':'Redo')+'</button>'+
          '<label><input type="checkbox" id="mbSnap" '+(snap610?'checked':'')+'>'+(ar?'محاذاة الشبكة':'Grid snap')+'</label>'+

          '<button type="button" class="btn sm" id="mbCodeBtn">📐 ' + esc(t('mb_code_btn')) + '</button>' +
          '<button type="button" class="btn sm danger" id="mbCloseBtn">' + esc(t('close')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="muted sm">'+(ar?'المحاكاة تستخدم الطرق الأفقية والرأسية المتصلة خارج حدود المنشآت والبحر':'Drills use connected horizontal or vertical roads clear of mapped sites and water')+'</div><div class="row wrap" style="gap:6px;align-items:center">' +
        tools.map(([id, lbl]) => '<button type="button" class="btn sm' + (cur === id ? ' pri' : '') + '" data-mbtool="' + id + '">' + esc(lbl) + '</button>').join('') +

      '</div>' +
    '</div>';
  }
  A.buildBuilderBarHtml = buildBuilderBarHtml;

  function syncBuilderBar() {
    const slot = $('#mapBuilderSlot');
    if (!slot) return;
    slot.innerHTML = buildBuilderBarHtml();
    if(editor610()&&!A.S.mapBuilderOn&&slot.ownerDocument){
      const open=slot.ownerDocument.createElement('button');open.className='btn sm';open.textContent=msg629('تحرير خريطة المنشأة','Edit facility map');
      open.onclick=()=>{const bar=A.getMapSvgDoc()?.querySelector('#exerciseBar');if(bar&&!bar.hidden)return toast(msg629('أنه التدريب أولاً','Exit drill first'),'info');A.toggleMapBuilder()};
      slot.append(open)
    }
    if (!editor610()||!A.S.mapBuilderOn) return;
    slot.querySelector('#mbWorkspace').onchange=e=>{
      draftKey='facility_draft629'+(+e.target.value||'');switch629(null);
      slot.querySelector('#mbDraft').onclick()
    };
    if(activeDraft())slot.querySelector('#mbPreview').onclick=preview630;
    slot.querySelector('#mbPhoto').onchange=e=>reference629(e.target.files[0]);
    slot.querySelector('#mbDraft').onclick=async()=>{
      if(activeDraft())return switch629(null);
      const bp=(await window.DB.get('settings',draftKey).catch(()=>null))?.data;
      if(!editor610()||!A.S.mapBuilderOn)return;
      if(!validLayer(bp)||!bp.background)return toast(msg629('ارفع صورة لبدء مسودة','Upload an image to start a draft'),'info');
      switch629(bp)
    };
    const restore=(src,dst)=>{if(!src.length)return;dst.push(last610);_roadStartPt=null;saveBlueprint(copy610(src.pop()),true)};
    slot.querySelector('#mbUndo').onclick=()=>restore(undo610,redo610);
    slot.querySelector('#mbRedo').onclick=()=>restore(redo610,undo610);
    slot.querySelector('#mbSnap').onchange=e=>snap610=e.target.checked;
    slot.querySelectorAll('[data-mbtool]').forEach((b) => {
      b.onclick = () => { _roadStartPt = null; A.S.mapBuilderTool = b.dataset.mbtool; syncBuilderBar(); };
    });

    const codeBtn = $('#mbCodeBtn');
    if (codeBtn) codeBtn.onclick = openMapCodeModal;
    const closeBtn = $('#mbCloseBtn');
    if (closeBtn) closeBtn.onclick = () => { A.S.mapBuilderOn = false;switch629(null); };
  }
  A.syncBuilderBar = syncBuilderBar;

  A.toggleMapBuilder = () => {if(!editor610())return;
    A.S.mapBuilderOn = !A.S.mapBuilderOn;
    if(!A.S.mapBuilderOn&&draft629)return switch629(null);
    if (!A.S.mapBuilderTool) A.S.mapBuilderTool = 'select';
    _roadStartPt = null;
    syncBuilderBar();
    renderCustomMapLayer();
  };

  A.resetMapBlueprintToDefault = async () => {
    A.S.mapBuilderOn = false;
    A.S.mapBuilderTool = 'select';
    _roadStartPt = null;
    await saveBlueprint(TEMPLATES.default());
  };

  /* Auto-load saved blueprint once DB is ready */
  A.hooks.push((ev) => {
    if(ev==='render'&&!editor610()&&draft629){
      draft629=null;A.S.mapBuilderOn=false;last610=null;undo610.length=redo610.length=0;
    }
    if (ev === 'render' && (location.hash === '#/map' || location.hash === '#/simulation')) {
      setTimeout(() => { syncBuilderBar(); renderCustomMapLayer(); }, 80);
    }
  });
  A.loadAerialLayer=loadBlueprintFromDb;
})();
