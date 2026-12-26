(() => {
'use strict';
const A=window.APP, {esc}=A;
const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
const all=()=>A.cache.equipment||[];
const title=r=>[r.eqId,r.name].filter(Boolean).join(' · ');
const detail=r=>A.assets.button('detail',title(r),r.id);
const valid=p=>typeof p?.id==='string' && p.id.startsWith('floor66-') &&
  [p.building,p.level].every(s=>typeof s==='string'&&s.trim()) &&
  typeof p.image==='string' && /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(p.image);
const point=p=>p && [p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100);
const matches=(name,id)=>!!id && String(name).toUpperCase().split(/[^A-Z0-9_-]+/).includes(String(id).trim().toUpperCase());
const picker=()=>'<select required name="asset" style="max-width:100%"><option value="">'+L('اختر المعدّة','Select asset')+'</option>'+
  all().map(r=>'<option value="'+esc(r.id)+'">'+esc(title(r))+'</option>').join('')+'</select>';
const link=(route,label)=>'<a class="btn sm" href="#/'+route+'">'+esc(label)+'</a>';
const controls=r=>link('floors?asset='+encodeURIComponent(r.id),r.floor66?L('موقع الطابق','Floor location'):A.t('n_floors'))+
  (r.site66?link('map?site66='+encodeURIComponent(r.site66),r.site66):'');
function assetSummary(r){
  const jobs=A.assets.orders().filter(o=>o.assetId===r.id&&o.status!=='done');
  return '<article class="mpAsset"><div class="row wrap">'+detail(r)+'<span class="bd bd-info">'+esc(A.t('e_eqStatus_'+A.effStatus(r)))+'</span>'+A.demoTag(r)+'</div>'+
    '<dl class="spec64">'+['location','responsible','lastInsp','nextInsp'].map(k=>'<div><dt>'+esc(A.t('f_'+k))+'</dt><dd>'+esc(r[k]||'—')+'</dd></div>').join('')+'</dl>'+
    '<div class="row wrap"><b>'+L('أوامر مفتوحة','Open orders')+' · '+jobs.length+'</b>'+
    jobs.map(o=>o.phase697?A.defects.link(o):'<span>'+esc(o.orderNo)+'</span>').join('')+'</div>'+
    '<div class="row wrap">'+A.defects.button('add',r.id)+(A.can('equipment')||A.can('hse')?A.assets.button('check',A.assets.label('check'),r.id):'')+
    link('floors?asset='+encodeURIComponent(r.id),r.floor66?L('موقع الطابق','Floor location'):A.t('n_floors'))+'</div></article>';
}
function site(name,eq){
  const rows=all().filter(r=>r.site66===name||r===eq);
  return '<div class="row wrap">'+link('floors?building='+encodeURIComponent(name),L('طوابق المبنى','Building floors'))+rows.map(r=>assetSummary(r)+(r.site66===name&&A.can('equipment')?'<button type="button" class="btn sm" data-unsite66="'+esc(r.id)+'">'+L('فك ربط الموقع','Unlink site')+'</button>':'')).join('')+
    (A.can('equipment')?'<form id="site66" class="row wrap" style="max-width:100%" data-site="'+esc(name)+'">'+picker()+
    '<button class="btn sm">'+L('ربط بهذا الموقع','Link to site feature')+'</button></form>':'')+'</div>';
}
async function change(id,key,value){
  if(!A.can('equipment'))return;
  const r=await DB.get('equipment',id);
  if(!r || r.deleted)throw Error(L('المعدّة غير متاحة','Asset unavailable'));
  if(r[key]&&!confirm(L('تغيير أو إزالة الموقع الحالي؟','Replace or remove existing location?')))return;
  await DB.put('equipment',{...r,[key]:value});
  await A.refresh();
  A.toast(L('تم حفظ الموقع','Location saved'));
  return true;
}
const fail=e=>A.toast(e.message,'err');
if(typeof document!=='undefined')document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-unsite66]');
  if(!b)return;
  try{if(await change(b.dataset.unsite66,'site66',null))await A.render()}catch(err){fail(err)}
});
if(typeof document!=='undefined')document.addEventListener('submit',async e=>{
  const f=e.target;
  if(f.id!=='site66')return;
  e.preventDefault();
  try{
    if(await change(f.elements.asset.value,'site66',f.dataset.site)){
      const route='#/map?site66='+encodeURIComponent(f.dataset.site);
      if(location.hash===route)await A.render();else location.hash=route;
    }
  }catch(err){fail(err)}
});
async function picture(file){
  if(!file||file.size>8388608||!['image/png','image/jpeg','image/webp'].includes(file.type))
    throw Error(L('اختر صورة PNG أو JPEG أو WebP حتى 8 ميغابايت','Select PNG, JPEG or WebP up to 8 MB'));
  const img=new Image(),url=URL.createObjectURL(file);
  try{
    img.src=url;await img.decode();
    const c=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(img.width,img.height));
    c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
    return c.toDataURL('image/webp',0.9);
  }finally{URL.revokeObjectURL(url)}
}
let selected='', focusId='';
A.views.floors=async host=>{
  const buildingKey=new URLSearchParams(location.hash.split('?')[1]).get('building');
  const plans=(await DB.all('settings')).filter(valid).filter(p=>!buildingKey||p.building===buildingKey||all().some(r=>r.site66===buildingKey&&r.floor66?.planId===p.id));
  const requested=new URLSearchParams(location.hash.split('?')[1]).get('asset');
  const target=all().find(r=>r.id===requested);
  if(target && focusId!==requested){focusId=requested;selected=target.floor66?.planId||selected}
  if(!target)focusId='';
  if(target?.floor66&&!plans.some(r=>r.id===target.floor66.planId))A.toast(L('المخطط المرتبط غير متاح على هذا الجهاز','Linked plan unavailable on this device'));
  const p=plans.find(r=>r.id===selected)||plans[0];
  const pins=all().filter(r=>p&&point(r.floor66)&&r.floor66.planId===p.id);
  const write=A.can('equipment'), name=r=>r.building+' / '+r.level;
  host.innerHTML='<section class="card" id="floor66"><div class="row between wrap">'+link(A.S.return610?'map?back610':'map',A.t('n_map'))+(buildingKey?link('floors',L('كل المباني','All buildings')):'')+
    '<h3>'+A.t('n_floors')+'</h3></div>'+
    '<nav class="mpCrumbs">'+[L('المنشأة','Facility'),p?.building||buildingKey,p?.level,target?.floor66?.planId===p?.id?target?.floor66?.room:'',target&&title(target)].filter(Boolean).map(esc).join(' / ')+'</nav>'+
    (write?'<details '+(!p?'open':'')+'><summary>'+L('إضافة مخطط','Add floor plan')+'</summary><form id="add66" class="grid2">'+
      '<label>'+L('المبنى','Building')+'<input name="building" value="'+esc(buildingKey||'')+'" maxlength="70" required></label><label>'+L('الطابق','Floor')+
      '<input name="level" maxlength="50" required></label><label>PNG / JPEG / WebP · 8 MB<input required type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>'+
      '<button class="btn pri">'+A.t('save')+'</button></form></details>':'')+
    (!p?'<p>'+L('لا توجد مخططات محفوظة على الجهاز.','No plans saved on this device.')+'</p>':
    '<div class="row wrap"><select aria-label="'+A.t('n_floors')+'" id="plans66">'+plans.map(r=>'<option value="'+esc(r.id)+'" '+(r===p?'selected':'')+'>'+esc(name(r))+'</option>').join('')+
    '</select><button class="btn sm" id="zoom66">＋</button><button class="btn sm" id="fit66">100%</button></div>'+
    (write?'<form id="place66" class="row wrap">'+picker()+'<label>'+L('الغرفة أو القطاع','Room or sector')+'<input name="room" maxlength="60"></label><span>'+L('اختر المعدّة ثم اضغط على المخطط واحفظ','Choose an asset, tap the plan and save')+'</span><button disabled class="btn pri">'+A.t('save')+'</button></form>':'')+
    '<div style="overflow:auto;max-height:58vh;direction:ltr"><div id="sheet66" style="position:relative;background:white"><img alt="'+esc(name(p))+'" style="display:block;width:100%">'+
    pins.map((r,i)=>'<button type="button" title="'+esc(title(r))+'" class="btn sm '+(r.id===focusId?'pri':'')+'" style="position:absolute;transform:translate(-50%,-50%);border:2px solid #e8590c;left:'+r.floor66.x+'%;top:'+r.floor66.y+'%">'+(i+1)+'</button>').join('')+
    '<span hidden style="position:absolute;color:#c2410c;font:bold 30px sans-serif;transform:translate(-50%,-50%);pointer-events:none">⊕</span></div></div>'+
    '<h3>'+A.t('n_equipment')+' · '+pins.length+'</h3>'+pins.map((r,i)=>'<div class="row wrap">'+(i+1)+' '+esc(r.floor66.room||'')+' '+detail(r)+(write?'<button class="btn sm" data-remove66="'+esc(r.id)+'">'+L('فك الربط','Unlink')+'</button>':'')+'</div>').join(''))+
    '</section>';
  const $=s=>host.querySelector(s);
  if(write)$('#add66').onsubmit=async e=>{
    e.preventDefault();const f=e.target,building=f.elements.building.value.trim(),level=f.elements.level.value.trim();
    if(!building||!level||plans.some(r=>r.building.toLowerCase()===building.toLowerCase()&&r.level.toLowerCase()===level.toLowerCase()))
      return A.toast(L('أدخل مبنى وطابقًا غير مكررين','Enter a unique building and floor'));
    f.querySelector('button').disabled=true;
    try{
      const image=await picture(f.elements.image.files[0]);
      if(!A.can('equipment'))return;
      const id='floor66-'+DB.uid('plan');
      await DB.put('settings',{id,building,level,image});
      selected=id;await A.render();
    }catch(err){fail(err)}finally{f.querySelector('button').disabled=false}
  };
  if(!p)return;
  const sheet=$('#sheet66'),form=$('#place66'),mark=sheet.querySelector('span');
  sheet.querySelector('img').src=p.image;
  $('#plans66').onchange=e=>{selected=e.target.value;A.render()};
  $('#zoom66').onclick=()=>sheet.style.width=Math.min(400,(parseInt(sheet.style.width)||100)+50)+'%';
  $('#fit66').onclick=()=>sheet.style.width='100%';
  sheet.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>host.querySelectorAll('#floor66 [data-act="asset64"]')[i].click());
  if(!write)return;
  let pos;
  form.elements.asset.value=target?.id||'';
  form.elements.room.value=target?.floor66?.room||'';
  form.elements.asset.onchange=()=>{form.elements.room.value=all().find(r=>r.id===form.elements.asset.value)?.floor66?.room||'';pos=null;mark.hidden=true;form.querySelector('button').disabled=true};
  sheet.querySelector('img').onclick=e=>{
    if(!form.elements.asset.value)return A.toast(L('اختر المعدّة أولاً','Select an asset first'));
    const b=e.target.getBoundingClientRect();
    pos={planId:p.id,x:100*(e.clientX-b.left)/b.width,y:100*(e.clientY-b.top)/b.height};
    if(!point(pos))return;
    mark.hidden=false;mark.style.left=pos.x+'%';mark.style.top=pos.y+'%';form.querySelector('button').disabled=false;
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    try{if(point(pos)&&await change(form.elements.asset.value,'floor66',{...pos,room:form.elements.room.value.trim()}))await A.render()}catch(err){fail(err)}
  };
  host.querySelectorAll('[data-remove66]').forEach(b=>b.onclick=async()=>{
    try{if(await change(b.dataset.remove66,'floor66',null))await A.render()}catch(err){fail(err)}
  });
};
A.floors={controls,site,matches,valid,point};
})();
