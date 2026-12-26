/* Defects are maintenance orders, not a second register. */
(() => {
  'use strict';
  const A=window.APP,{esc,t}=A;
  const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const words={
    new:['جديد','New'],assigned:['مسند','Assigned'],working:['قيد الإصلاح','In repair'],review:['بانتظار الاعتماد','Awaiting approval'],closed:['مغلق','Closed'],
    add:['تسجيل عطل','Report defect'],assign:['إسناد','Assign'],start:['بدء العمل','Start work'],submit:['توثيق الإصلاح','Record repair'],approve:['اعتماد الإغلاق','Approve closure'],back:['إعادة للعمل','Return for work'],
    urgent:['عاجل','Urgent'],normal:['عادي','Normal'],all:['الكل','All'],late:['متأخر','Overdue']
  };
  const label=(k,lang=A.prefs.lang)=>{const pair=words[k]||['—','—'];return lang==='bi'?pair.join(' / '):pair[lang==='ar'?0:1]};
  const manage=()=>A.can('equipment')||A.can('hse');
  const approver=()=>['admin','commander','chief','hse'].includes(A.prefs.role);
  const writer=()=>A.prefs.role!=='readonly';
  const transitions={new:{assign:'assigned'},assigned:{start:'working',assign:'assigned'},working:{submit:'review',assign:'assigned'},review:{approve:'closed',back:'working'},closed:{}};
  const allowed=(op)=>op==='add'?writer():['approve','back'].includes(op)?approver():manage();
  const assetName=a=>[a?.eqId,a?.name].filter(Boolean).join(' · ');
  const find=id=>A.cache.equipment.find(x=>x.id===id);
  const late=(r,day)=>r.status!=='done'&&!!r.due&&r.due<day;
  function transition(r,op,d,by,at){
    const phase=transitions[r.phase697]?.[op];
    if(!phase||!Object.hasOwn(words,phase))throw Error(t('err_conflict'));
    if(op==='assign'&&(!d.owner||!d.due))throw Error(L('حدد المسؤول والموعد','Set an owner and due date'));
    if(['submit','approve','back'].includes(op)&&!d.note)throw Error(L('أضف تفاصيل الإجراء','Enter the action details'));
    const result={...r,phase697:phase,status:phase==='closed'?'done':['assigned','new'].includes(phase)?'open':'progress'};
    if(op==='assign'){result.responsible=d.owner;result.due=d.due}
    if(op==='start')result.startedAt=at;
    if(op==='submit')result.repair697=d.note;
    if(op==='approve'){result.completion=r.repair697;result.closedAt=at;result.approved697=by}
    result.events697=[...r.events697,{op,by,at,...d}];
    result.notes=[r.notes,label(op)+' · '+by+' · '+[d.owner,d.due,d.note].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
    return result;
  }
  const link=r=>'<a class="btn sm" href="#/defects?'+encodeURIComponent(r.id)+'">'+esc(r.orderNo)+' · '+esc(label(r.phase697))+'</a>';
  const button=(op,id='',ref='')=>allowed(op)?'<button type="button" class="btn sm '+(['add','submit','approve'].includes(op)?'pri':'')+'" data-def697="'+op+'" data-id="'+esc(id)+'" data-ref="'+esc(ref)+'">'+label(op)+'</button>':'';
  const field=(name,caption,value='',type='text')=>'<label class="fl">'+esc(caption)+'<input required maxlength="140" type="'+type+'" name="'+name+'" value="'+esc(value)+'"></label>';
  const photoField=()=>'<label class="fl wide">'+L('صورة اختيارية حتى 8 ميغابايت','Optional photo up to 8 MB')+'<input type="file" name="photo" accept="image/png,image/jpeg,image/webp"></label>';
  function form(op,id,ref){
    if(!allowed(op))return;
    const adding=op==='add',r=adding?null:A.cache.actions.find(x=>x.id===id);
    const inspection=ref?A.cache.inspections.find(x=>x.id===ref&&x.assetId===id):null;
    if(!adding&&!r?.phase697)return;
    const fields=adding?'<label class="fl wide">'+esc(t('n_equipment'))+'<select required name="asset"><option value="">—</option>'+
      A.cache.equipment.filter(x=>!id||x.id===id).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===id?'selected':'')+'>'+esc(assetName(x))+'</option>').join('')+'</select></label>'+
      field('title',L('عنوان العطل','Defect title'),inspection?.ref||'')+'<label class="fl">'+L('الأولوية','Priority')+'<select name="priority"><option value="normal">'+label('normal')+'</option><option value="urgent">'+label('urgent')+'</option></select></label>':
      op==='assign'?field('owner',t('f_responsible'),r.responsible)+field('due',t('f_due'),r.due,'date'):'';
    const caption=op==='back'?L('سبب الإعادة','Reason for return'):op==='approve'?L('ملاحظات المراجعة','Review notes'):op==='submit'?L('ما الذي أُصلح؟','Repair details'):L('وصف العطل','Defect description');
    const m=A.modal('<form id="def697"><h3>'+label(op)+'</h3><p>'+esc(r?r.orderNo+' · '+r.title:inspection?.ref||'')+'</p><div class="fgrid">'+fields+
      field('by',L('اسم منفذ الإجراء','Your name'))+
      (['assign','start'].includes(op)?'':'<label class="fl wide">'+caption+'<textarea required name="note" rows="3" maxlength="1500">'+esc(inspection?.findings||'')+'</textarea></label>')+
      (adding||op==='submit'?photoField():'')+'</div><p class="muted sm">'+L('لا يغيّر إغلاق البلاغ حالة المعدّة تلقائيًا.','Closure does not change equipment status.')+'</p><p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn" data-cancel697>'+esc(t('cancel'))+'</button><button class="btn pri">'+esc(t('save'))+'</button></div></form>');
    m.onclick=e=>{if(e.target.closest('[data-cancel697]'))A.closeModal()};
    m.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      const f=e.target,b=f.querySelector('.pri');if(b.disabled)return;b.disabled=true;
      try{
        const {photo,by:raw,...d}=Object.fromEntries(new FormData(f));
        const by=raw.trim();
        for(const k in d)d[k]=d[k].trim();
        if(!by||Object.values(d).some(x=>!x))throw Error(L('أكمل الحقول المطلوبة','Complete all fields'));
        if(d.due&&d.due<A.today())throw Error(L('راجع موعد الاستحقاق','Check the due date'));
        const at=Date.now();
        if(photo?.size)d.photo=await A.fleet.photoData(photo);
        let row;
        if(adding){
          const a=await DB.get('equipment',d.asset);
          if(!a||id&&d.asset!==id)throw Error(t('err_conflict'));
          const existing=await DB.all('actions');
          if(ref&&(!inspection||existing.some(x=>x.inspectionId===ref&&x.status!=='done')))throw Error(L('راجع أمر الفحص المرتبط','Check the linked inspection order'));
          const orderNo=A.assetNumber('WO',existing,'orderNo');
          row={assetId:a.id,demo:!!a.demo,orderNo,source:[orderNo,a.eqId,inspection?.ref].filter(Boolean).join(' · '),title:d.title,kind:'corrective',status:'open',responsible:'',due:'',notes:d.note,inspectionId:ref||'',inspectionRef:inspection?.ref||'',phase697:'new',priority697:d.priority,events697:[{op,by,at,note:d.note,photo:d.photo||''}]};
        }else{
          const fresh=await DB.get('actions',id);
          if(!fresh||fresh.rev!==r.rev)throw Error(t('err_conflict'));
          row=transition(fresh,op,d,by,at);
        }
        if(!allowed(op)||!f.isConnected)return;
        const saved=await DB.put('actions',row);
        await A.logAct('defect-'+op,saved.orderNo+' · '+by);
        A.closeModal();
        A.S.filter697='all';A.S.query697='';
        if(location.hash.startsWith('#/defects'))history.replaceState(null,'','#/defects');
        await A.refresh();A.toast(t('saved')+' · '+saved.orderNo,'ok');
      }catch(err){f.querySelector('.ferr').textContent=err.message==='CONFLICT'?t('err_conflict'):err.message}finally{b.disabled=false}
    };
  }
  function card(r){
    const a=find(r.assetId),photo=x=>A.safePhotoDataUrl(x.photo);
    return '<article class="card item697"><div class="row between wrap"><bdi>'+esc(r.orderNo)+'</bdi><span class="bd bd-'+(r.status==='done'?'ok':r.priority697==='urgent'?'crit':'info')+'">'+label(r.priority697)+' · '+label(r.phase697)+'</span></div>'+
      '<h3>'+esc(r.title)+'</h3><p>'+esc(assetName(a)||r.source)+'</p><p class="pre">'+esc(r.events697[0]?.note)+'</p><p>'+esc(r.responsible||L('غير مسند','Unassigned'))+' · '+esc(r.due||'—')+(late(r,A.today())?' · <b class="bd bd-crit">'+label('late')+'</b>':'')+'</p>'+
      '<details><summary>'+L('سجل البلاغ والصور','History and photos')+' · '+r.events697.length+'</summary>'+
      r.events697.map(x=>'<div class="event697"><b>'+label(x.op)+'</b> · '+esc(x.by)+' · '+esc(A.fmtDate(x.at,true))+
        '<p class="pre">'+esc([x.owner,x.due,x.note].filter(Boolean).join(' · '))+'</p>'+(photo(x)?'<img loading="lazy" alt="'+label(x.op)+'" src="'+photo(x)+'">':'')+'</div>').join('')+'</details>'+
      '<div class="row wrap">'+Object.keys(transitions[r.phase697]||{}).map(op=>button(op,r.id)).join('')+(a?A.assets.button('detail',A.assets.label('detail'),a.id):'')+'</div></article>';
  }
  A.views.defects=async host=>{
    const list=A.assets.orders().filter(r=>r.phase697&&Array.isArray(r.events697)).sort((a,b)=>b.updatedAt-a.updatedAt);
    const selected=location.hash.split('?')[1];
    if(selected){A.S.query697=list.find(r=>encodeURIComponent(r.id)===selected)?.orderNo||'';A.S.filter697='all';history.replaceState(null,'','#/defects')}
    const test=(r,k)=>k==='all'||(k==='late'?late(r,A.today()):k===r.phase697);
    host.innerHTML='<section id="desk697"><section class="card"><div class="head62"><h3>'+esc(t('n_defects'))+' · '+list.length+'</h3>'+
      (A.cache.equipment.length?button('add'):'<a href="#/equipment?inventory">'+L('افتح المخزون لإضافة أصل','Open inventory to add an asset')+'</a>')+'</div>'+
      '<p class="muted">'+L('يستخدم البلاغ رقم أمر الصيانة نفسه. يبقى مفتوحًا حتى اعتماد الإغلاق.','Each defect shares its work order number and stays open until approved.')+'</p>'+
      '<div class="row wrap">'+['all','new','assigned','working','review','late','closed'].map(k=>'<button class="btn sm" data-phase697="'+k+'">'+label(k)+' · '+list.filter(r=>test(r,k)).length+'</button>').join('')+'</div>'+
      '<input type="search" value="'+esc(A.S.query697||'')+'" placeholder="'+L('بحث برقم الأمر أو الأصل أو المسؤول','Search order, asset or owner')+'"></section><div class="grid2"></div></section>';
    const root=host.querySelector('#desk697'),grid=root.querySelector('.grid2');
    function draw(){
      const k=A.S.filter697||'all',q=(A.S.query697||'').trim().toLowerCase();
      root.querySelectorAll('[data-phase697]').forEach(b=>{b.classList.toggle('pri',b.dataset.phase697===k);b.setAttribute('aria-pressed',String(b.dataset.phase697===k))});
      grid.innerHTML=list.filter(r=>test(r,k)&&[r.orderNo,r.title,r.responsible,assetName(find(r.assetId)),r.notes].join(' ').toLowerCase().includes(q)).map(card).join('')||'<p class="muted">'+(list.length?esc(t('no_match')):L('لا توجد بلاغات أعطال مسجّلة.','No defects reported.'))+'</p>';
    }
    root.querySelector('input').oninput=e=>{A.S.query697=e.target.value;draw()};
    root.onclick=e=>{const b=e.target.closest('[data-phase697]');if(b){A.S.filter697=b.dataset.phase697;draw()}};
    draw();
  };
  if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-def697]');if(b)form(b.dataset.def697,b.dataset.id,b.dataset.ref)});
  A.defects={button,link,transition,late,label};
})();
