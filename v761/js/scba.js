/* V6.5. Registry items share the equipment master and its revision history. */
(() => {
  'use strict';
  const A=window.APP, {esc,t,today,nowLocal}=A;
  const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const key=s=>String(s??'').trim().normalize('NFKC').toUpperCase();
  const registered=r=>['scba','cylinder'].includes(r.category);
  const all=()=> (A.cache.equipment||[]).filter(registered);
  const uses=(asset,rows=A.cache.ba||[])=>rows.filter(r=>asset.category==='cylinder'?
    r.cylinderId===asset.id : r.setAssetId ? r.setAssetId===asset.id : !!key(asset.eqId)&&key(r.setId)===key(asset.eqId));
  const inUse=r=>uses(r).some(u=>!u.actualExit);
  const events=r=>Array.isArray(r.baEvents)?r.baEvents:[];
  const latest=(r,kind)=>events(r).filter(x=>x.kind===kind).sort((a,b)=>b.when.localeCompare(a.when)||b.at-a.at)[0];
  function certificate(r,day=today()){
    const cert=latest(r,'cert');
    if(!cert)return 'missing';
    if(cert.expires<day)return 'expired';
    const until=new Date(day+'T00:00:00Z');
    until.setUTCDate(until.getUTCDate()+30);
    return cert.expires<=until.toISOString().slice(0,10)?'due':'dated';
  }
  function certLabels(){
    return {missing:L('لا شهادة مسجلة','No certificate'),expired:L('منتهية','Expired'),
      due:L('تنتهي خلال 30 يوماً','Expires within 30 days'),dated:L('انتهاء بعد 30 يوماً','Expires in over 30 days')};
  }
  function link(d,inventory,entries,existing){
    const id=key(d.setId),cylinderId=d.cylinderId||'';
    const set=inventory.find(r=>key(r.eqId)===id);
    const cylinder=inventory.find(r=>r.id===cylinderId);
    if(!id||!String(d.wearer||'').trim())throw Error(L('أدخل رقم الجهاز واسم المستخدم','Enter a set ID and wearer'));
    if(set && set.category!=='scba')throw Error(L('الرقم يخص فئة أخرى','ID belongs to a different asset category'));
    if(cylinderId&&cylinder?.category!=='cylinder')throw Error(L('راجع رقم الأسطوانة','Check cylinder ID'));
    if(existing && (existing.actualExit || key(existing.setId)!==id || (existing.cylinderId||'')!==cylinderId))
      throw Error(L('لا يمكن تبديل الجهاز أو الأسطوانة في سجل مفتوح','An open entry cannot be reassigned to different equipment'));
    const occupied=entries.some(r=>r.id!==existing?.id&&!r.actualExit&&
      (key(r.setId)===id || (set && r.setAssetId===set.id) || (cylinderId && r.cylinderId===cylinderId)));
    if(occupied)throw Error(L('الجهاز أو الأسطوانة مرتبط بسجل دخول مفتوح','Set or cylinder already has an open entry'));
    return {setId:set?.eqId||String(d.setId).trim(),setAssetId:set?.id||'',cylinderId,cylinderCode:cylinder?.eqId||''};
  }
  function pickers(selected=''){
    const options=all().filter(r=>r.category==='cylinder'&&(!inUse(r)||r.id===selected));
    return '<datalist id="sets65">'+all().filter(r=>r.category==='scba').map(r=>'<option value="'+esc(r.eqId)+'">'+esc(r.name)+'</option>').join('')+'</datalist>'+
      '<label class="fl">'+esc(t('ba_cylinder65'))+'<select name="cylinderId" class="scba-input"><option value="">'+
      L('غير مرتبط','Not linked')+'</option>'+options.map(r=>'<option value="'+esc(r.id)+'"'+(r.id===selected?' selected':'')+'>'+esc(r.eqId+' · '+r.name)+'</option>').join('')+'</select></label>';
  }
  function record(r,event,day=today()){
    if(!registered(r)||!['fill','cert'].includes(event.kind)||!event.by?.trim()||!event.ref?.trim()||
      !event.when ||event.when.slice(0,10)>day)throw Error(L('راجع البيانات والتاريخ','Review details and date'));
    if(event.kind==='cert' && (!event.expires||event.expires<=event.when))
      throw Error(L('الانتهاء يجب أن يكون بعد تاريخ الإصدار','Expiry must follow issue date'));
    if(event.kind==='fill' && (r.category!=='cylinder'||!Number.isFinite(event.pressure)||event.pressure<=0))
      throw Error(L('تحقق من الأسطوانة والقراءة','Check cylinder and reading'));
    if(events(r).some(x=>x.kind===event.kind && key(x.ref)===key(event.ref)))
      throw Error(L('المرجع مسجّل لهذا الأصل','Reference already recorded for this asset'));
    return {...r,baEvents:[...events(r),{...event,at:Date.now()}]};
  }
  const nameOf=r=>[r.eqId,r.name].filter(Boolean).join(' · ')||'—';
  function facts(r){
    const cert=latest(r,'cert'),fill=r.category==='cylinder'&&latest(r,'fill');
    const rows=[[L('الموقع','Location'),r.location],[L('انتهاء الشهادة','Certificate expiry'),cert?.expires]];
    if(r.category==='cylinder')rows.push([L('آخر تعبئة مسجلة','Last logged fill'),fill?fill.when.replace('T',' ')+' · '+fill.pressure+' bar':'']);
    return '<span class="facts636">'+rows.map(([label,value])=>'<span>'+label+'<bdi>'+esc(value||'—')+'</bdi></span>').join('')+'</span>';
  }
  const named=kind=>kind==='fill'?L('تسجيل تعبئة','Log fill'):L('إضافة شهادة','Add certificate');
  function entry(asset,kind){
    if(!A.can('equipment'))return;
    const fill=kind==='fill';
    const field=(k,label,type='text',more='')=>'<label class="fl">'+label+'<input name="'+k+'" type="'+type+'" required maxlength="120" '+more+'></label>';
    const m=A.modal('<form id="service65"><h3>'+named(kind)+'</h3><p>'+esc(nameOf(asset))+'</p><div class="fgrid">'+
      field('ref',fill?L('مرجع التعبئة','Fill reference'):L('رقم الشهادة','Certificate number'))+
      field('by',fill?L('اسم المسؤول','Operator'):L('جهة الإصدار','Issuer'))+
      field('when',fill?L('تاريخ ووقت التعبئة','Fill date and time'):L('تاريخ الإصدار','Issue date'),fill?'datetime-local':'date','max="'+(fill?nowLocal():today())+'"')+
      (fill?field('pressure',L('الضغط المسجّل بالبار','Recorded pressure (bar)'),'number','step="any" min="0"'):field('expires',L('تاريخ الانتهاء','Expiry date'),'date'))+
      '</div><p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn" data-x="c">'+esc(t('cancel'))+'</button><button type="submit" class="btn pri">'+esc(t('save'))+'</button></div></form>');
    m.onclick=e=>{if(e.target.closest('[data-x=c]'))A.closeModal();};
    const form=m.querySelector('form');
    form.onsubmit=async e=>{
      e.preventDefault();
      const submit=form.querySelector('[type=submit]');
      if(submit.disabled)return;
      submit.disabled=true;
      try{
        const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
        if(fill)data.pressure=Number(data.pressure);
        const fresh=await DB.get('equipment',asset.id);
        if(!fresh||fresh.rev!==asset.rev)throw Error(t('err_conflict'));
        if(fill && (data.when>nowLocal()||uses(fresh,await DB.all('ba')).some(r=>!r.actualExit)))
          throw Error(L('راجع الوقت وسجل الاستخدام المفتوح','Review timestamp and active usage'));
        await DB.put('equipment',record(fresh,{kind,...data}));
        await A.logAct('scba-'+kind,asset.eqId+' · '+data.ref);
        A.closeModal();await A.refresh();A.toast(t('saved'),'ok');
      }catch(err){m.querySelector('[role=alert]').textContent=err.message;submit.disabled=false;}
    };
  }
  function history(r){
    const active=inUse(r);
    const usage=uses(r).sort((a,b)=>String(b.entry).localeCompare(String(a.entry)));
    const rows=events(r).slice().sort((a,b)=>b.when.localeCompare(a.when)||b.at-a.at);
    const jobs=A.assets.orders().filter(o=>o.assetId===r.id);
    const actions=['cert',...(r.category==='cylinder'&&!active?['fill']:[])];
    return '<article class="card"><div class="head62"><h3>'+esc(nameOf(r))+'</h3><button type="button" class="btn sm" data-back65>'+L('العودة للسجل','Registry')+'</button></div>'+
      '<p>'+esc([r.serial64,r.maker64,r.model64].filter(Boolean).join(' · ')||'—')+'</p>'+facts(r)+
      '<p>'+esc(certLabels()[certificate(r)])+' · '+(active?L('دخول مفتوح','Open entry'):L('لا دخول مفتوح','No open entry'))+'</p>'+
      '<div class="row wrap">'+A.assets.button('detail',L('الفحوص والصيانة','Inspections and maintenance'),r.id)+
      (A.can('equipment')?actions.map(k=>'<button type="button" class="btn sm" data-service="'+k+'">'+named(k)+'</button>').join(''):'')+'</div>'+
      '<p class="muted">'+esc(t('m_inspections'))+' · '+A.assets.linked(r.id).length+' / '+A.assets.label('orders')+' · '+jobs.length+'</p></article>'+
      '<div class="grid2"><section class="card"><h3>'+L('سجل الاستخدام','Usage history')+' · '+usage.length+'</h3>'+
      usage.map(u=>'<div class="line64"><b>'+esc(u.wearer)+'</b><span>'+esc(u.setId+' / '+(u.cylinderCode||'—'))+'</span><bdi>'+esc(A.fmtDate(u.entry,true))+' → '+(u.actualExit?esc(A.fmtDate(u.actualExit,true)):L('مفتوح','Open'))+'</bdi></div>').join('')+'</section>'+
      '<section class="card"><h3>'+L('الشهادات والتعبئة','Certificates and fills')+' · '+rows.length+'</h3>'+
      rows.map(x=>'<div class="line64"><b>'+esc(x.ref)+'</b><span>'+esc(x.by)+'</span><bdi>'+esc(x.when.replace('T',' '))+' · '+esc(x.kind==='fill'?x.pressure+' bar':'→ '+x.expires)+'</bdi></div>').join('')+'</section></div>';
  }
  function render(host){
    const items=all(),selected=items.find(r=>r.id===A.S.unit65);
    if(selected){
      host.innerHTML=history(selected);
      host.querySelector('[data-back65]').onclick=()=>{A.S.unit65=null;render(host);};
      host.querySelectorAll('[data-service]').forEach(b=>b.onclick=()=>entry(selected,b.dataset.service));
      return;
    }
    const filters={all:()=>true,scba:r=>r.category==='scba',cylinder:r=>r.category==='cylinder',busy:inUse,
      due:r=>['expired','due'].includes(certificate(r)),missing:r=>certificate(r)==='missing'};
    const labels={all:L('الكل','All'),scba:L('الأجهزة','Sets'),cylinder:L('الأسطوانات','Cylinders'),busy:L('قيد الاستخدام','In use'),
      due:L('منتهية أو خلال 30 يوماً','Expired or due in 30 days'),missing:certLabels().missing};
    const mode=Object.hasOwn(filters,A.S.filter65)?A.S.filter65:'all';
    host.innerHTML='<section class="card"><div class="head62"><h3>'+esc(t('ba_register65'))+'</h3><div class="row wrap">'+
      (A.can('equipment')?['scba','cylinder'].map(k=>'<button class="btn sm" data-create65="'+k+'">＋ '+(k==='scba'?L('جهاز','Set'):L('أسطوانة','Cylinder'))+'</button>').join(''):'')+
      '</div></div><p class="muted">'+L('المواعيد حسب السجل المحلي. لا تثبت الشهادة أو التعبئة الجاهزية.','Dates reflect local records. Certificates and fills do not establish readiness.')+'</p>'+
      '<div class="tiles635">'+Object.entries(filters).map(([k,fn])=>{
        const count=items.filter(fn).length;
        return '<button type="button" class="'+(count&&['due','missing'].includes(k)?'attention635':'')+'" data-filter65="'+k+'" aria-pressed="'+(k===mode)+'"><b>'+count+'</b>'+labels[k]+'</button>';
      }).join('')+'</div>'+
      '<div class="find635"><input id="search65" type="search" aria-label="'+esc(t('search'))+'" placeholder="'+L('الرقم أو الاسم أو التسلسل أو الموقع','ID, name, serial or location')+'" value="'+esc(A.S.query65||'')+'">'+
      '<button type="button" class="btn sm" data-reset636>'+L('إعادة ضبط','Reset')+'</button><output for="search65"></output></div></section><div class="units65"></div>';
    const input=host.querySelector('#search65'),grid=host.querySelector('.units65');
    function show(){
      A.S.query65=input.value;
      const query=key(input.value);
      const matches=items.filter(filters[mode]).filter(r=>key([nameOf(r),r.serial64,r.location].join(' ')).includes(query));
      host.querySelector('output[for=search65]').textContent=L('المعروض ','Showing ')+matches.length+L(' من ',' of ')+items.length;
      grid.innerHTML=matches.map(r=>{
        const state=certificate(r);
        return '<button type="button" data-unit65="'+esc(r.id)+'"><small>'+labels[r.category]+' · '+esc(r.serial64||'—')+'</small><b>'+esc(nameOf(r))+'</b>'+
          '<span>'+esc(t('e_eqStatus_'+A.effStatus(r)))+' · '+(inUse(r)?labels.busy:L('لا دخول مفتوح','No open entry'))+'</span>'+
          '<span class="bd bd-'+(state==='expired'?'crit':state==='dated'?'info':'warn')+'">'+certLabels()[state]+'</span>'+facts(r)+'</button>';
      }).join('')||'<p class="muted">'+L('لا توجد سجلات مطابقة','No matching records')+'</p>';
    }
    input.oninput=show;show();
    host.querySelector('[data-reset636]').onclick=()=>{A.S.query65='';A.S.filter65='all';render(host);host.querySelector('#search65').focus();};
    grid.onclick=e=>{const b=e.target.closest('[data-unit65]');if(b){A.S.unit65=b.dataset.unit65;render(host);}};
    host.querySelectorAll('[data-filter65]').forEach(b=>b.onclick=()=>{A.S.filter65=b.dataset.filter65;render(host);});
    host.querySelectorAll('[data-create65]').forEach(b=>b.onclick=()=>{
      A.S.filter65='all';A.S.query65='';
      A.prefill={category:b.dataset.create65,qty:1,status:'unverified'};A.openForm('equipment');
    });
  }
  A.scba={all,latest,certificate,record,events,link,pickers,render,registered,uses,inUse,certLabels};
})();
