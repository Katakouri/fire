(() => {
'use strict';
const A=window.APP,{esc,t}=A;
const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
const aliases={firetruck:'E-01',rescuetruck:'R-01',hazmattrailer:'HM-TR-01'};
const normalized=v=>String(v||'').trim().toUpperCase();
function match(cfg,items=A.cache.equipment){
  const ids=[normalized(cfg.code),aliases[cfg.id]];
  const found=items.filter(e=>ids.includes(normalized(e.eqId))||e.vehicle693===cfg.id);
  return {asset:found.length===1?found[0]:null,ambiguous:found.length>1};
}
function latest(list){
  return list.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.createdAt||0)-(a.createdAt||0));
}
function progress(cfg,st,checks){
  const total=cfg.compartments.length;
  const entered=cfg.compartments.filter((_,i)=>['ok','warn','fail'].includes(st[cfg.id+'_'+i])).length;
  const signed=latest(checks).find(x=>x.period693===st.period&&Array.isArray(x.vehicleChecks));
  return {entered,total,signed,count:entered||Math.min(total,signed?.vehicleChecks.length||0)};
}
const name=cfg=>cfg?L(cfg.nameAr,cfg.nameEn):L('مركبة','Vehicle');
const title=(cfg,asset)=>asset?.name||name(cfg);
function record(cfg,asset,ambiguous,st){
  const checks=asset?latest(A.assets.linked(asset.id)):[];
  const jobs=asset?A.assets.orders().filter(r=>r.assetId===asset.id&&r.status!=='done'):[];
  const crew=cfg?A.getAppCrewState()[cfg.id]||{}:{};
  return {cfg,asset,ambiguous,checks,jobs,crew,progress:cfg?progress(cfg,st,checks):null};
}
function list(){
  const st=A.checklist693(),used=new Set();
  const result=Object.values(A.APPARATUS_CONFIGS).map(cfg=>{
    const {asset,ambiguous}=match(cfg);
    if(asset)used.add(asset.id);
    return record(cfg,asset,ambiguous,st);
  });
  for(const e of A.cache.equipment){
    if(!used.has(e.id)&&['engine','rescue'].includes(e.category))result.push(record(null,e,false,st));
  }
  return result.map((r,i)=>({...r,artId:i}));
}
const date=d=>d?esc(A.fmtDate(d)):'—';
const fact=(k,v)=>'<div><small>'+esc(k)+'</small><b dir="auto">'+esc(v||'—')+'</b></div>';
function resultLabel(i){
  return i?esc(t('e_inspResult_'+i.result))+' · '+date(i.date):'—';
}
function receipt(i){
  if(!i)return '';
  return '<div class="bn info"><b>'+L('فحص محفوظ لهذه المناوبة','Inspection saved this shift')+' · '+esc(i.ref)+'</b> · '+resultLabel(i)+' · '+esc(i.inspector)+
    '<br>'+L('أي إدخال جديد يبدأ فحصًا آخر ولا يغيّر السجل المحفوظ.','New entries start another inspection and retain the saved one.')+'</div>';
}
function illustration(r){
  const key=r.cfg?.id||(r.asset?.category==='rescue'?'rescuetruck':'firetruck');
  let svg=A.art693;
  if(key==='rescuetruck'){
    svg=svg.replace(/<g fill="none" stroke="#b6c9d8"[\s\S]*?<\/g>/,'<path d="M205 75V50H445V75Z" fill="#fafafa"/><path d="M226 50v-8h190v8" fill="#8ca4b8"/><path d="M210 60h230" stroke="#d93538" stroke-width="6"/>')
      .replace('<use href="#rescueWheel" x="146"', '<rect x="218" y="85" width="137" height="66" rx="2" fill="#f4f5f5"/><path d="M218 135h137" stroke="#d83c35" stroke-width="10"/><text x="285" y="116" text-anchor="middle" direction="ltr" font-size="21" font-weight="900" fill="#bc2831">RESCUE</text><path d="M60 122h130" stroke="#fff" stroke-width="7"/><use href="#rescueWheel" x="146"');
  }
  if(key==='hazmattrailer'){
    svg=svg.slice(0,svg.indexOf('<g transform="translate(18 1)'))+
      '<path d="M70 162h397v11H70zm17 10h5v18h-5z" fill="#7d93a6"/><rect x="139" y="48" width="323" height="115" rx="10" fill="url(#steelPaint)"/><rect x="144" y="53" width="313" height="101" rx="6" fill="#e7edf1"/><path d="M144 122h313v21H144z" fill="#e8a929"/><path d="M144 145h313v8H144z" fill="#b83129"/><path fill="url(#shutter)" stroke="#566679" stroke-width="4" d="M164 66h70v83h-70zm225 0h50v83h-50z"/><path d="M306 53v-9h56v9" fill="#f1af2a"/><text x="310" y="105" text-anchor="middle" direction="ltr" font-weight="900" font-size="25" fill="#192d43">HAZMAT</text><path d="M253 168q0-31 33-31h68q31 0 31 31" fill="#273643"/><use href="#rescueWheel" x="289" y="168"/><use href="#rescueWheel" x="351" y="168"/></svg>';
  }
  return svg.replace(/(cabPaint|steelPaint|glassPaint|shutter|grill|rescueWheel)/g,'$1-'+r.artId);
}
function card(r){
  const {cfg,asset,ambiguous,checks,jobs,crew,progress:p}=r;
  const photo=A.safePhotoDataUrl(asset?.photo693);
  const code=asset?.eqId||cfg?.code||'—';
  const state=asset?A.effStatus(asset):'unverified';
  const registered=asset?esc(t('e_eqStatus_'+state)):L('غير مرتبط بالمخزون','Not linked to inventory');
  const seats=Object.entries(crew).filter(([,v])=>v).map(([k,v])=>esc(t('crew_'+k))+' · '+esc(v));
  const canOrder=A.can('equipment')||A.can('hse');

  const status=p?.entered?L('مسودة','Draft'):p?.signed?L('محفوظ','Saved'):L('لم يبدأ','Not started');
  return '<article class="card vehicle693">'+
    '<header>'+(photo?'<img alt="'+esc(code)+'" src="'+photo+'">':illustration(r))+
    '<bdi>'+esc(code)+'</bdi></header><div class="body693">'+
    '<div class="row between wrap"><span class="bd '+(state==='available'?'bd-ok':'bd-warn')+'">'+registered+'</span><span class="muted sm">'+esc(asset?.location||cfg?.location||'—')+'</span></div>'+
    '<h3>'+esc(title(cfg,asset))+'</h3>'+
    (ambiguous?'<p class="bn warn">'+L('يوجد أكثر من أصل بنفس المرجع. راجع أرقام المخزون قبل الفحص.','Multiple matching assets. Review inventory identifiers before inspection.')+'</p>':'')+
    (p?'<div class="head62"><span>'+L('فحص المناوبة','Shift checks')+' · '+status+'</span><bdi>'+p.count+' / '+p.total+'</bdi></div><progress value="'+p.count+'" max="'+p.total+'"></progress>':'')+
    '<div class="facts693">'+fact(L('السائق','Driver'),crew.driver)+fact(L('موعد الفحص','Inspection due'),asset?.nextInsp)+
    fact(L('أوامر مفتوحة','Open orders'),asset?String(jobs.length):'—')+fact(L('اللوحة','Plate'),asset?.plate693)+'</div>'+
    '<div class="row wrap">'+(cfg&&!ambiguous?'<a class="btn pri sm" href="#/equipment?'+cfg.id+'">'+L('قائمة الفحص','Checklist')+'</a>':'')+
    (asset?A.assets.button('detail',A.assets.label('detail'),asset.id):'')+
    (A.can('equipment')&&!ambiguous?'<button class="btn sm" data-profile693="'+esc(asset?.id||'')+'" data-model="'+esc(cfg?.id||'')+'">'+(asset?L('الصورة والبيانات','Photo & details'):L('ربط بالمخزون','Register asset'))+'</button>':'')+
    (asset?A.defects.button('add',asset.id):'')+(asset&&canOrder?A.assets.button('order',A.assets.label('order'),asset.id):'')+'</div>'+
    '<details><summary>'+L('الطاقم والفحوص والصيانة','Crew, inspections and service')+'</summary>'+
    (cfg?'<p>'+ (seats.join('<br>')||L('لا يوجد حضور مسجّل للمركبة','No confirmed crew for this vehicle'))+'</p><a href="#/personnel?current">'+L('طاقم المناوبة','Shift roster')+'</a>':'')+
    '<p>'+esc(asset?.notes693||'')+'</p><h4>'+L('أوامر الصيانة المفتوحة','Open maintenance orders')+'</h4>'+
    (jobs.map(j=>'<p><bdi>'+esc(j.orderNo)+'</bdi> · '+esc(j.title)+' · '+esc(j.responsible)+' · '+(j.due?date(j.due):'—')+(j.phase697?A.defects.link(j):'')+'</p>').join('')||'—')+
    '<h4>'+L('سجل الفحوص','Inspection history')+'</h4>'+
    (checks.map(i=>'<details><summary>'+esc(i.ref)+' · '+resultLabel(i)+'</summary><p>'+esc(i.inspector)+' · '+esc(i.findings)+'</p><p>'+esc(Object.values(i.crew693||{}).filter(Boolean).join(' · '))+'</p>'+
      (i.handover693?'<p>'+esc(i.handover693)+'</p>':'')+
      (i.vehicleChecks||[]).map(c=>'<p>'+esc(L(c.itemAr||c.item,c.item))+' · '+esc(c.qty)+' · '+esc(c.result)+'</p>').join('')+'</details>').join('')||'—')+
    '</details></div></article>';
}
async function photoData(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8388608)throw Error(L('اختر صورة حتى 8 ميغابايت','Choose an image up to 8 MB'));
  const img=new Image(),url=URL.createObjectURL(file);
  try{
    img.src=url;await img.decode();
    const c=document.createElement('canvas'),scale=Math.min(1,960/Math.max(img.width,img.height));
    c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',0.82);
  }finally{URL.revokeObjectURL(url)}
}
function profile(b){
  if(!A.can('equipment'))return;
  const cfg=A.APPARATUS_CONFIGS[b.dataset.model],asset=A.cache.equipment.find(x=>x.id===b.dataset.profile693);
  if(!asset&&!cfg)return;
  const m=A.modal('<h3>'+esc(title(cfg,asset))+'</h3><form id="profile693"><div class="fgrid">'+
    '<label class="fl">'+L('رقم اللوحة','Plate')+'<input name="plate" maxlength="32" value="'+esc(asset?.plate693||'')+'"></label>'+
    '<label class="fl">'+L('الموقع','Location')+'<input name="location" required maxlength="100" value="'+esc(asset?.location||cfg?.location||'')+'"></label>'+
    '<label class="fl wide">'+L('ملاحظات المركبة','Vehicle notes')+'<textarea name="notes" maxlength="600">'+esc(asset?.notes693||'')+'</textarea></label>'+
    '<label class="fl wide">'+L('صورة المركبة','Vehicle photo')+'<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>'+
    (asset?.photo693?'<label><input type="checkbox" name="remove"> '+L('إزالة الصورة','Remove photo')+'</label>':'')+'</div>'+
    '<p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn" data-cancel693>'+esc(t('cancel'))+'</button><button class="btn pri" type="submit">'+esc(t('save'))+'</button></div></form>');
  m.onclick=e=>{if(e.target.closest('[data-cancel693]'))A.closeModal()};
  m.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const f=e.target,fields=f.elements,submit=f.querySelector('[type=submit]');
    if(submit.disabled)return;
    submit.disabled=true;
    try{
      const photo=fields.image.files[0]?await photoData(fields.image.files[0]):fields.remove?.checked?'':asset?.photo693||'';
      const plate=fields.plate.value.trim(),location=fields.location.value.trim();
      if(!location)throw Error(L('أدخل الموقع','Enter a location'));
      const inventory=await DB.all('equipment');
      if(!A.can('equipment')||!f.isConnected)return;
      if(plate&&inventory.some(r=>r.id!==asset?.id&&normalized(r.plate693)===normalized(plate)))throw Error(L('اللوحة مسجّلة مسبقًا','Plate already registered'));
      const old=asset&&inventory.find(r=>r.id===asset.id);
      if(asset?(!old||old.rev!==asset.rev):Object.values(match(cfg,inventory)).some(Boolean))throw Error(t('err_conflict'));
      const base=old||{eqId:cfg.code,name:name(cfg),category:cfg.category,qty:1,status:'unverified'};
      const saved=await DB.put('equipment',{...base,vehicle693:cfg?.id||'',photo693:photo,plate693:plate,location,notes693:fields.notes.value.trim()});
      await A.logAct('fleet',saved.eqId);A.closeModal();await A.refresh();
    }catch(err){f.querySelector('.ferr').textContent=err.message}finally{submit.disabled=false}
  };
}
function hub635(section){
  const pages=[
    ['fleet','fleet','الأسطول','Fleet'],
    ['checks','equipment?firetruck','فحص الآليات','Vehicle checks'],
    ['inventory','equipment?inventory','المخزون','Inventory'],
    ['orders','equipment?orders','أوامر العمل','Work orders'],
    ['nfpa','equipment?checks635','الفحوص والإجراءات','Inspections & actions']
  ];
  return '<nav class="hub635" aria-label="'+L('المركبات والمعدات','Vehicles and equipment')+'">'+pages.map(([k,to,ar,en])=>
    '<a href="#/'+to+'" '+(section===k?'aria-current="page"':'')+'>'+L(ar,en)+'</a>').join('')+'</nav>'
}
function inventory635(eqs,review){
  const entries=[
    ['inventory','جميع السجلات','All records',eqs.length],
    ['due','فحص مستحق أو متأخر','Due or overdue',eqs.filter(e=>e.nextInsp&&e.nextInsp<=A.today()).length],
    ['missingDate','بلا موعد فحص','Missing date',eqs.filter(e=>!e.nextInsp).length],
    ['unavailable','غير متاحة','Unavailable',eqs.filter(e=>A.effStatus(e)!=='available').length],
    ['lowStock','مخزون منخفض','Low stock',eqs.filter(A.assets.low).length]
  ];
  return '<section class="card desk635"><h3>'+L('حالة المخزون والفحوص','Inventory and inspections')+'</h3><div class="tiles635">'+entries.map(([key,ar,en,n])=>
    '<a href="#/equipment?'+key+'" '+((review||'inventory')===key?'aria-current="true"':'')+' class="'+(n&&key!=='inventory'?'attention635':'')+'"><b>'+n+'</b>'+L(ar,en)+'</a>').join('')+'</div><small>'+
    L('قد يظهر السجل في أكثر من فئة. غياب موعد الفحص لا يعني الجاهزية.','Categories may overlap. A missing inspection date does not indicate readiness.')+'</small></section>'
}
A.views.fleet=async host=>{
  const items=list(),filters={
    all:[L('جميع البطاقات','All cards'),()=>true],
    linked:[L('مرتبطة بالمخزون','Linked to inventory'),r=>!!r.asset],
    pending:[L('فحص غير معتمد','Unsigned checks'),r=>r.progress&&!r.progress.signed],
    orders:[L('آليات لها أوامر مفتوحة','Vehicles with open orders'),r=>r.jobs.length>0],
    due:[L('فحص مستحق أو متأخر','Due or overdue'),r=>!!r.asset?.nextInsp&&r.asset.nextInsp<=A.today()],
    unlinked:[L('تحتاج مراجعة الربط','Check asset link'),r=>!r.asset]
  };
  const label=L('بحث بالرمز أو اللوحة أو الطاقم أو الموقع','Search code, plate, crew or location');
  host.innerHTML=hub635('fleet')+'<section id="fleet693"><div class="card desk635"><div class="row between wrap"><h3>'+L('أسطول الوردية','Shift fleet')+' · '+esc(A.computeShiftAt(Date.now()).activeShift)+'</h3><a class="btn sm" href="#/personnel?current">'+L('توزيع الطاقم','Crew assignments')+'</a></div>'+
    '<div class="tiles635">'+Object.entries(filters).map(([key,[name,test]])=>'<button type="button" data-fleet693="'+key+'" class="'+(items.some(test)&&!["all","linked"].includes(key)?'attention635':'')+'"><b>'+items.filter(test).length+'</b>'+name+'</button>').join('')+'</div>'+
    '<small>'+L('تشمل البطاقات نماذج الفحص غير المرتبطة. اكتمال الفحص لا يثبت الجاهزية.','Cards include unlinked checklist templates. Checklist completion does not establish readiness.')+'</small>'+
    '<div class="find635"><input id="search693" type="search" aria-label="'+label+'" placeholder="'+label+'"><button class="btn sm" type="button" data-reset635>'+L('إعادة ضبط','Reset')+'</button><output aria-live="polite"></output></div></div><div class="grid693"></div></section>';
  const root=host.querySelector('#fleet693'),search=root.querySelector('input'),grid=root.querySelector('.grid693');
  let key='all';
  function draw(){
    const term=normalized(search.value);
    root.querySelectorAll('[data-fleet693]').forEach(b=>b.setAttribute('aria-pressed',String(key===b.dataset.fleet693)));
    const results=items.filter(r=>filters[key][1](r)&&normalized([r.cfg?.code,aliases[r.cfg?.id],r.cfg?.nameAr,r.cfg?.nameEn,r.asset?.eqId,r.asset?.name,r.asset?.plate693,r.asset?.location||r.cfg?.location,...Object.values(r.crew)].join(' ')).includes(term));
    root.querySelector('output').textContent=L('المعروض ','Showing ')+results.length+' / '+items.filter(filters[key][1]).length;
    grid.innerHTML=results.map(card).join('')||'<p>'+esc(t('no_match'))+'</p>';
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-fleet693]'),p=e.target.closest('[data-profile693]');
    if(b){key=b.dataset.fleet693;draw()}
    if(e.target.closest('[data-reset635]')){key='all';search.value='';draw()}
    if(p)profile(p)
  };
  search.oninput=draw;draw();
};
A.fleet={hub635,inventory635,list,illustration,match,progress,receipt,photoData};
})();
