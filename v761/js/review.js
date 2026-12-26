(() => {
'use strict';
const A=window.APP,{esc,t}=A;
const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
const rows=k=>A.cache[k]||[];
const find=(k,id)=>rows(k).find(x=>x.id===id);
const reviews=id=>rows('aar').filter(r=>r.linkKind==='incident'&&r.linkId===id);
const jobs=id=>rows('actions').filter(r=>r.reviewId67===id);
const permits=i=>Array.isArray(i.permits67)?i.permits67:[];
const live=()=>{try{return A.permitRows67()}catch{return []}};
const state=p=>p.closedAt?L('مغلق','Closed'):L('نشط','Active');
function fields(key,r){
  if(key==='actions'&&r.reviewId67)return '<p class="wide">'+L('للإغلاق، وثّق النتيجة في الملاحظات.','Record the outcome in Notes before closing.')+'</p>';
  if(key!=='incidents')return '';
  const current=live(),options=new Map([...permits(r),...current].map(p=>[p.id,p]));
  if(!options.size)return '';
  return '<fieldset class="wide" style="min-width:0;max-height:170px;overflow:auto"><legend>'+esc(t('n_ptw'))+'</legend>'+
    ([...options.values()].map(p=>'<label style="display:block"><input style="width:auto" type="checkbox" name="permit67" value="'+esc(p.id)+'" '+
    (permits(r).some(x=>x.id===p.id)?'checked':'')+'> '+esc(p.no+' · '+p.location+' · '+(current.some(x=>x.id===p.id)?state(p):L('نسخة محفوظة','Snapshot')))+'</label>').join('')||L('لا توجد تصاريح','No permits'))+'</fieldset>';
}
function validate(key,out,base,fd,errs){
  if(key==='incidents'){
    const ids=fd.getAll('permit67');
    const options=new Map([...live(),...permits(base)].map(p=>[p.id,p]));
    out.permits67=ids.map(id=>options.get(id)).filter(Boolean).map(({id,no,type,location})=>({id,no,type,location}));
    if(ids.length!==out.permits67.length)errs.push(L('راجع التصاريح المحددة','Check selected permits'));
  }
  if(key==='aar'&&base.id&&jobs(base.id).length&&base.linkId!==out.linkId)
    errs.push(L('لا يمكن تغيير مرجع مراجعة مرتبطة بإجراءات','This review has actions and cannot be reassigned'));
  if(key!=='actions'||!base.reviewId67)return;
  out.reviewId67=base.reviewId67;
  if(!find('aar',out.reviewId67))errs.push(L('المراجعة غير متاحة','Review unavailable'));
  if(!out.responsible)errs.push(L('حدّد المسؤول','Assign an owner'));
  if(out.status==='done'&&!out.notes)errs.push(L('وثّق نتيجة الإجراء في الملاحظات','Record the outcome in Notes'));
  if(!errs.length&&(!base.id||base.status!==out.status)){
    out.history67=[...(base.history67||[]),{at:Date.now(),role:A.prefs.role,status:out.status,notes:out.notes}];
  }
}
const protectedRow=(k,id)=>k==='training'?rows('aar').some(r=>r.linkKind==='training'&&r.linkId===id):k==='incidents'?reviews(id).length>0:k==='aar'?jobs(id).length>0:k==='actions'&&!!find(k,id)?.reviewId67;
const button=(op,id,text)=>'<button type="button" class="btn sm" data-review67="'+op+'" data-id="'+esc(id)+'">'+esc(text)+'</button>';
const incidentLink=i=>button('incident',i.id,i.no);
function fromPermit(p){
  return rows('incidents').filter(i=>permits(i).some(x=>x.id===p.id)).map(incidentLink).join('');
}
function summary(list,date){
  return {done:list.filter(x=>x.status==='done').length,late:list.filter(x=>x.status!=='done'&&x.due&&x.due<date).length};
}
function card(r){
  const list=jobs(r.id),stats=summary(list,A.today());
  const i=r.linkKind==='incident'&&find('incidents',r.linkId);
  return '<section class="card" style="overflow-wrap:anywhere"><div class="row between wrap"><b>'+esc(r.title)+A.training68.tag('aar',r)+'</b>'+
    (i?incidentLink(i):'')+'</div><p>'+L('المكتمل','Completed')+' '+stats.done+' / '+list.length+' · '+L('المتأخر','Overdue')+' '+stats.late+'</p>'+
    (r.correctiveActions?'<p class="pre">'+esc(r.correctiveActions)+'</p>':'')+
    list.map(a=>'<article style="padding:10px 0;border-top:1px solid var(--line)"><div class="row wrap"><b>'+esc(a.title)+'</b>'+
      '<span>'+esc(a.responsible)+' · '+esc(a.due)+' · '+esc(t('e_actStatus_'+a.status))+'</span>'+
      (a.status!=='done'&&a.due&&a.due<A.today()?'<strong class="bd bd-warn">'+L('متأخر','Overdue')+'</strong>':'')+
      (A.can('hse')?button('update',a.id,t('edit')):'')+'</div>'+
      (a.notes?'<p>'+esc(a.notes)+'</p>':'')+
      (a.history67?.length?'<details><summary>'+L('سجل الحالة','Status history')+'</summary>'+a.history67.map(h=>'<p>'+esc(A.fmtDate(h.at,true)+' · '+t('e_role_'+h.role)+' · '+t('e_actStatus_'+h.status)+' · '+(h.notes||''))+'</p>').join('')+'</details>':'')+'</article>').join('')+
    '<div class="row wrap">'+(A.can('aar')?button('edit',r.id,t('edit')):'')+(A.can('hse')?button('action',r.id,L('إضافة إجراء تصحيحي','Add corrective action')):'')+'</div></section>';
}
function incident(i){
  const current=live(),linked=reviews(i.id);
  return '<section class="card">'+(permits(i).length?'<h3>'+esc(t('n_ptw'))+'</h3>'+
    (permits(i).map(p=>{const now=current.find(x=>x.id===p.id);return '<p>'+esc([p.no,p.type,p.location,now?state(now):L('نسخة محفوظة','Snapshot')].join(' · '))+'</p>'}).join('')||''):'')+
    '<div class="row between wrap"><h3>'+esc(t('n_aar'))+' · '+linked.length+'</h3>'+
    (A.can('aar')?button('new',i.id,L('بدء مراجعة','Start review')):'')+'</div>'+linked.map(card).join('')+'</section>';
}
function followup(key,r){
  if(key==='aar')return button('show',r.id,L('متابعة','Follow up')+' · '+jobs(r.id).length);
  if(key==='actions'&&r.reviewId67)return button('show',r.reviewId67,t('n_aar'));
  return '';
}
function handle(b){
  const id=b.dataset.id,op=b.dataset.review67;
  const i=find('incidents',id),r=find('aar',id);
  if(op==='incident'&&i){A.S.openInc=id;A.S.keepInc=location.hash!=="#/incidents";return location.hash==='#/incidents'?A.render():A.go('incidents')}
  if(op==='show'&&r){A.S.review67=id;return location.hash==='#/aar'?A.render():A.go('aar')}
  if(op==='hide'){A.S.review67=null;return A.render()}
  if(op==='edit'&&r)return A.openForm('aar',id);
  if(op==='update'&&A.can('hse'))return A.openForm('actions',id);
  if(op==='new'&&i&&A.can('aar')){
    A.prefill={title:t('n_aar')+' · '+i.no,linkKind:'incident',linkId:id,
      summary:[i.no,i.datetime,i.location,i.desc,i.actions,i.closure,...permits(i).map(p=>t('ptw_no')+' '+p.no)].filter(Boolean).join('\n')};
    return A.openForm('aar');
  }
  if(op==='action'&&r&&A.can('hse')){
    A.prefill={reviewId67:id,kind:'corrective',source:r.title,responsible:r.responsible,due:r.deadline};
    return A.openForm('actions');
  }
}
if(typeof document!=='undefined')document.addEventListener('click',e=>{
  const b=e.target.closest('[data-review67]');if(b)handle(b);
});
function panel(){
  const r=find('aar',A.S.review67);
  return r?button('hide',r.id,t('back'))+card(r):'';
}
A.review67={fields,validate,protectedRow,incident,followup,fromPermit,panel,summary};
})();
