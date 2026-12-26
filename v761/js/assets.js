/* Asset history links by internal ID so editing an inventory label preserves history. */
(() => {
  'use strict';
  const A=window.APP;
  const {esc,t,today}=A;
  const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const list=k=>A.cache[k]||[];
  const find=(k,id)=>list(k).find(r=>r.id===id);
  const orders=()=>list('actions').filter(r=>r.assetId && r.orderNo);
  const linked=id=>list('inspections').filter(r=>r.assetId===id);
  const low=r=>r.minStock!=='' && r.minStock!=null && r.qty!=='' && r.qty!=null && Number(r.qty)<=Number(r.minStock);
  const open=r=>r.status!=='done';
  const canWork=()=>A.can('equipment')||A.can('hse');
  const title=r=>[r.eqId,r.name].filter(Boolean).join(' · ');
  const date=d=>d?esc(A.fmtDate(d,true)):'—';
  const note=text=>'<p class="muted sm">'+esc(text)+'</p>';
  const empty=()=>note(L('لا سجلات حتى الآن','No records yet'));
  const button=(act,label,id='',ref='')=>'<button type="button" class="btn sm" data-act="asset64" data-op="'+act+'" data-id="'+esc(id)+'" data-ref="'+esc(ref)+'">'+esc(label)+'</button>';
  const label=k=>({detail:L('ملف الأصل','Asset file'),check:L('تسجيل فحص','Log inspection'),order:L('أمر صيانة','Work order'),
    move:L('حركة مخزون','Stock movement'),start:L('بدء العمل','Start work'),close:L('إغلاق الأمر','Close order'),
    stock:L('مخزون منخفض','Low stock'),orders:L('أوامر الصيانة','Work orders')})[k];
  function stockChange(asset,kind,amount,reason,at=Date.now()){
    const before=Number(asset.qty), delta=kind==='in'?amount:-amount;
    if (!['in','out'].includes(kind) || !Number.isSafeInteger(amount) || amount<1 || !reason.trim() ||
        asset.qty==null || asset.qty==='' || !Number.isSafeInteger(before) || before<0 || !Number.isSafeInteger(before+delta) || before+delta<0)
      throw Error(L('تحقق من الرصيد والكمية والسبب. لا يمكن صرف أكثر من المتاح.','Check balance, quantity and reason. Issues cannot exceed stock.'));
    return {...asset,qty:before+delta,stockLog:[...(asset.stockLog||[]),{before,delta,after:before+delta,reason,at}]};
  }
  function transition(r,op,text,at=Date.now()){
    if (op==='start' && r.status==='open') return {...r,status:'progress',startedAt:at};
    if (op==='close' && r.status==='progress' && text.trim())
      return {...r,status:'done',closedAt:at,completion:text.trim(),notes:[r.notes,text.trim()].filter(Boolean).join('\n')};
    throw Error(L('راجع حالة الأمر وأدخل وصف الإنجاز.','Review the order status and enter completion details.'));
  }
  function orderRow(r,withAsset){
    const asset=find('equipment',r.assetId);
    const late=open(r)&&r.due&&r.due<today();
    return '<article class="line64"><div><bdi>'+esc(r.orderNo)+'</bdi> · <b>'+esc(r.title)+'</b>'+
      (withAsset&&asset?' '+button('detail',title(asset),asset.id):'')+
      note([r.responsible,r.due,r.inspectionRef].filter(Boolean).join(' · '))+
      (r.startedAt?note(L('البدء ','Started ')+A.fmtDate(r.startedAt,true)):'')+
      (r.closedAt?note(A.fmtDate(r.closedAt,true)+' · '+r.completion):'')+'</div>'+
      '<div class="row wrap"><span class="bd bd-'+(late?'crit':open(r)?'info':'ok')+'">'+esc(t('e_actStatus_'+r.status))+(late?L(' · متأخر',' · Overdue'):'')+'</span>'+
      (r.phase697?A.defects.link(r):canWork()&&open(r)&&asset?button(r.status==='open'?'start':'close',label(r.status==='open'?'start':'close'),r.assetId,r.id):'')+'</div></article>';
  }
  function desk(host,tabs){
    const all=orders().sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999')));
    const options={open:L('مفتوحة وقيد العمل','Outstanding'),late:L('متأخرة','Overdue'),done:L('مغلقة','Closed'),all:L('الكل','All')};
    const visible=k=>all.filter(r=>k==='all'||(k==='done'?!open(r):open(r)&&(k!=='late'||r.due&&r.due<today())));
    const active=A.S.workFilter||'open';
    host.innerHTML=tabs+'<section class="card"><div class="head62"><h3>'+label('orders')+'</h3>'+A.defects.button('add')+button('inventory',L('اختيار أصل','Choose asset'))+'</div>'+
      note(L('أنشئ الأمر من ملف الأصل أو من فحص مسجل.','Create an order from an asset file or a recorded inspection.'))+
      '<div class="tiles635">'+Object.entries(options).map(([k,v])=>'<button type="button" class="'+(k==='late'&&visible(k).length?'attention635':'')+'" data-work="'+k+'" aria-pressed="'+(active===k)+'"><b>'+visible(k).length+'</b>'+v+'</button>').join('')+'</div>'+
      (visible(active).map(r=>orderRow(r,true)).join('')||empty())+'</section>';
    host.querySelectorAll('[data-work]').forEach(b=>b.onclick=()=>{A.S.workFilter=b.dataset.work;A.render();});
  }
  function detail(host,tabs){
    const asset=find('equipment',A.S.asset64);
    if (!asset){host.innerHTML=tabs+button('inventory',L('المخزون','Inventory'));return;}
    const id=asset.id, jobs=orders().filter(o=>o.assetId===id);
    const checks=linked(id).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);
    const fields=['serial64','maker64','model64','location','responsible','qty','minStock','lastInsp','nextInsp'];
    host.innerHTML=tabs+'<section class="card"><div class="head62"><h2>'+esc(title(asset))+'</h2>'+button('back',L('رجوع','Back'))+'</div>'+
      '<div class="row wrap"><span class="bd bd-info">'+esc(t('e_eqStatus_'+A.effStatus(asset)))+'</span>'+
      (low(asset)?'<span class="bd bd-warn">'+label('stock')+'</span>':'')+
      (asset.demo?'<span class="bd bd-warn">'+esc(t('demo'))+'</span>':'')+'</div>'+
      '<dl class="spec64">'+fields.map(k=>'<div><dt>'+esc(t('f_'+k))+'</dt><dd>'+esc(asset[k]===0?0:asset[k]||'—')+'</dd></div>').join('')+'</dl>'+
      A.floors.controls(asset)+
      '<div class="row wrap">'+A.defects.button('add',id)+(canWork()?button('check',label('check'),id)+button('order',label('order'),id):'')+
      (A.can('equipment')?(A.scba.registered(asset)?'':button('move',label('move'),id))+button('edit',t('edit'),id):'')+'</div></section>'+
      '<div class="grid2"><section class="card"><h3>'+esc(t('m_inspections'))+' · '+checks.length+'</h3>'+
      (checks.map(r=>'<article class="line64"><div><bdi>'+esc(r.ref)+'</bdi> · '+esc(r.date)+' · '+esc(r.inspector)+
        '<p><b>'+esc(t('e_inspResult_'+r.result))+'</b> · '+esc(r.findings)+'</p></div>'+
        (!jobs.some(o=>o.inspectionId===r.id&&open(o))&&r.result!=='pass'?A.defects.button('add',id,r.id):'')+(canWork()&&!jobs.some(o=>o.inspectionId===r.id&&open(o))?button('order',label('order'),id,r.id):'')+'</article>').join('')||empty())+
      '</section><section class="card"><h3>'+label('orders')+' · '+jobs.length+'</h3>'+
      (jobs.slice().sort((a,b)=>b.updatedAt-a.updatedAt).map(o=>orderRow(o,false)).join('')||empty())+'</section></div>'+
      '<section class="card"><h3>'+L('سجل حركة المخزون','Stock history')+'</h3>'+
      ((asset.stockLog||[]).slice().reverse().map(m=>'<article class="line64"><span>'+date(m.at)+' · '+esc(m.reason)+'</span><bdi dir="ltr">'+esc(m.before+' '+(m.delta>0?'+':'')+m.delta+' → '+m.after)+'</bdi></article>').join('')||empty())+'</section>';
  }
  const field=(name,caption,type='text',extra='')=>'<label class="fl"><span>'+esc(caption)+'</span><input required name="'+name+'" type="'+type+'" '+extra+'></label>';
  const pick=(name,caption,values)=>'<label class="fl"><span>'+caption+'</span><select name="'+name+'" required><option value="">—</option>'+Object.entries(values).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label>';
  function entry(op,asset,ref){
    const check=ref&&op==='order'?find('inspections',ref):null;
    const job=ref&&op!=='order'?find('actions',ref):null;
    let fields='';
    if(op==='move') fields=pick('kind',L('الحركة','Movement'),{in:L('استلام','Receive'),out:L('صرف','Issue')})+
      field('qty',t('f_qty'),'number','min="1" step="1"')+field('reason',L('السبب أو المرجع','Reason or reference'));
    if(op==='check') fields=field('date',t('f_date'),'date','max="'+today()+'" value="'+today()+'"')+
      field('inspector',t('f_inspector'))+pick('result',t('f_result'),Object.fromEntries(['pass','obs','fail'].map(k=>[k,t('e_inspResult_'+k)])))+
      field('findings',t('f_findings'))+field('next',t('f_nextInsp'),'date');
    if(op==='order') fields=field('title',t('f_title'),'text','value="'+esc(check?.findings||'')+'"')+
      pick('kind',t('f_kind'),{corrective:t('e_actKind_corrective'),preventive:t('e_actKind_preventive')})+
      field('responsible',t('f_responsible'))+field('due',t('f_due'),'date');
    if(op==='close') fields=field('completion',L('وصف الإنجاز','Completion details'));
    const m=A.modal('<form id="assetEntry"><h3>'+label(op)+'</h3><p>'+esc(title(asset))+' · '+esc(check?.ref||job?.orderNo||'')+'</p>'+
      (op==='move'?note(t('f_qty')+' · '+asset.qty):note(L('لا يعيد هذا الإجراء المعدة للخدمة تلقائياً.','This entry does not automatically return the asset to service.')))+
      '<div class="fgrid">'+fields+'</div><p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn" data-x="c">'+esc(t('cancel'))+'</button><button class="btn pri" type="submit">'+esc(t('save'))+'</button></div></form>');
    m.onclick=e=>{if(e.target.closest('[data-x=c]')) A.closeModal();};
    const f=m.querySelector('form');
    f.onsubmit=async e=>{
      e.preventDefault();
      const submit=f.querySelector('[type=submit]');
      if(submit.disabled)return;
      submit.disabled=true;
      try {
        const d=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()]));
        if(Object.values(d).some(v=>!v))throw Error(L('أكمل الحقول المطلوبة','Complete all fields'));
        const fresh=await DB.get('equipment',asset.id);
        if(!fresh||fresh.rev!==asset.rev)throw Error(t('err_conflict'));
        const link={assetId:asset.id,demo:!!asset.demo};
        let saved;
        if(op==='move') saved=await DB.put('equipment',stockChange(asset,d.kind,Number(d.qty),d.reason));
        if(op==='check'){
          if(d.date>today()||d.next<=d.date||asset.lastInsp&&d.date<asset.lastInsp)
            throw Error(L('تحقق من ترتيب تواريخ الفحص.','Check the inspection date sequence.'));
          saved=await DB.put('inspections',{...link,...d,ref:A.assetNumber('INS',list('inspections'),'ref'),area:title(asset),type:'equipment'});
        }
        if(op==='order'){
          if(check && orders().some(o=>open(o)&&o.inspectionId===check.id))throw Error(L('يوجد أمر مفتوح','Order already open'));
          const orderNo=A.assetNumber('WO',list('actions'),'orderNo');
          saved=await DB.put('actions',{...link,...d,orderNo,source:[orderNo,asset.eqId,check?.ref].filter(Boolean).join(' · '),
            inspectionId:check?.id||'',inspectionRef:check?.ref||'',status:'open'});
        }
        if(op==='start'||op==='close'){
          if(!job||job.phase697||job.assetId!==asset.id||!(await DB.get('actions',job.id)))throw Error(t('err_conflict'));
          saved=await DB.put('actions',transition(job,op,d.completion||''));
        }
        await A.logAct('asset-'+op,asset.eqId+' · '+(saved.orderNo||saved.ref||saved.id));
        A.closeModal();await A.refresh();A.toast(t('saved'),'ok');
      }catch(err){m.querySelector('[role=alert]').textContent=err.message;submit.disabled=false;}
    };
  }
  function handle(el){
    const {op,id,ref}=el.dataset;
    if(op==='detail'){
      A.S.asset64=id;A.S.assetFrom=/^#\/(map|floors|fleet|defects)(?:[?]|$)/.test(location.hash)?location.hash:location.hash.startsWith('#/ba')?'scba':A.S.sub_equipment;A.S.sub_equipment='detail';
      if(!location.hash.startsWith('#/equipment'))return A.go('equipment');
      return A.render();
    }
    if(op==='back'&&/^#\/(map|floors|fleet|defects)/.test(A.S.assetFrom)){A.S.sub_equipment='inventory';location.hash=A.S.assetFrom;return;}
    if(op==='back'&&A.S.assetFrom==='scba'){A.S.sub_equipment='inventory';return A.go('ba');}
    if(op==='back'||op==='inventory'){A.S.sub_equipment=op==='back'&&A.S.assetFrom==='orders'?'orders':'inventory';return A.render();}
    const asset=find('equipment',id);
    if(!asset)return;
    if(op==='edit')return A.openForm('equipment',id);
    if(op==='move'?A.can('equipment'):canWork())entry(op,asset,ref);
  }
  function applyInspections(equipment,inspections){
    const latest=new Map();
    for(const i of inspections){
      if(!i.assetId||!i.next)continue;
      const old=latest.get(i.assetId);
      if(!old||i.date>old.date||i.date===old.date&&i.createdAt>old.createdAt)latest.set(i.assetId,i);
    }
    for(const r of equipment){
      const i=latest.get(r.id);
      if(i&&(!r.lastInsp||i.date>=r.lastInsp)){
        r.lastInsp=i.date;r.nextInsp=i.next;
        if(i.result==='fail'&&r.status==='available')r.status='unverified';
      }
    }
  }
  A.assets={handle,desk,detail,low,orders,linked,button,label,stockChange,transition,applyInspections};
})();
