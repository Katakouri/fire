(() => {
'use strict';
const A=window.APP;
const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
const exercise=r=>!!r&&(r.scope68==='training'||r.linkKind==='training'||(r.linkKind!=='incident'&&/^SIM-\d{4}-\d\d-\d\d/.test(r.title)&&/^Tactical Simulation Debrief:/.test(r.summary)));
function split(c){
  const reviews=c.aar||[], ids=new Set(reviews.filter(exercise).map(r=>r.id));
  const trainingAction=a=>a.scope68==='training'||(a.reviewId67&&ids.has(a.reviewId67));
  return { ...c,actions:(c.actions||[]).filter(a=>!trainingAction(a)),aar:reviews.filter(r=>!exercise(r)),
    practiceReviews:reviews.filter(exercise),practiceActions:(c.actions||[]).filter(trainingAction)};
}
function decimal(s){
  const v=String(s).trim().replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[٫,]/g,'.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)&&Number.isFinite(Number(v))?Number(v):NaN;
}
function validate(key,r,base,errs){
  if(key==='training'&&r.score!==''&&r.score!=null&&(!Number.isFinite(r.score)||r.score<0||r.score>100))
    errs.push(L('أدخل درجة من 0 إلى 100','Score must be between 0 and 100'));
  if(key==='aar'&&exercise(base)&&base.run68&&r.linkId!==base.linkId)errs.push(L('لا يمكن نقل مراجعة المحاكاة إلى سجل آخر','Simulation review must stay with its session'));
  if(key==='actions'&&r.reviewId67&&exercise(A.cache.aar.find(x=>x.id===r.reviewId67)))r.scope68='training';
  if(key!=='hazmat')return;
  if(r.un){
    const m=/^(?:UN\s*)?(\d{4})$/i.exec(r.un.trim());
    if(!m)errs.push(L('أدخل رقم UN من أربع خانات','Use a four-digit UN number'));
    else r.un='UN '+m[1];
  }
  if(r.reviewed&&r.reviewed>A.today())errs.push(L('تاريخ المراجعة لا يمكن أن يكون في المستقبل','Review date cannot be in the future'));
}
const incomplete=r=>!r.source||!r.edition||!r.reviewed||r.reviewed>A.today();
function header(key){
  const c=A.cache;
  if(key==='hazmat')return '<div class="card"><b>'+L('مراجع تحتاج استكمالًا','Incomplete references')+' · '+c.hazmat.filter(incomplete).length+'</b><p>'+L('راجع المصدر والإصدار وتاريخ المراجعة. اكتمال الحقول لا يثبت صحة المرجع.','Check source, edition and review date. Complete fields do not verify a reference.')+'</p></div>';
  const sessions=c.training,group=split(c);
  const f=A.S.f_training||{};
  return '<section class="card"><div class="head62"><h3>'+L('جلسات التدريب','Training sessions')+'</h3><small>'+L('المحاكاة','Simulation')+' · '+sessions.filter(r=>r.run68).length+'</small></div><div class="tiles635">'+
    ['','planned','completed'].map(k=>'<a href="#/training?'+(k||'sessions')+'"'+(!f.q&&!f.cat&&(f.status||'')===k?' aria-current="true"':'')+'><b>'+sessions.filter(r=>!k||r.status===k).length+'</b>'+(k?A.esc(A.t('e_trStatus_'+k)):L('كل الجلسات','All sessions'))+'</a>').join('')+
    '<a href="#/aar?training"><b>'+group.practiceReviews.length+'</b>'+L('مراجعات التدريب','Training reviews')+'</a>'+
    '<a href="#/aar?followup"><b>'+group.practiceReviews.filter(r=>group.practiceActions.some(a=>a.reviewId67===r.id&&a.status!=='done')).length+'</b>'+L('مراجعات بإجراءات مفتوحة','Reviews with open actions')+'</a></div></section>';
}
function skills(host,types){
  const done=A.cache.training.filter(r=>r.status==='completed');
  host.innerHTML='<section class="card"><h3>'+L('نتائج الجلسات المكتملة','Completed session results')+'</h3><p class="muted">'+
    L('النتائج تخص الجلسات ولا تثبت تأهيل الأفراد. اختر مجالاً لعرض جلساته المكتملة.','Results describe sessions, not individual qualifications. Select a field to see its completed sessions.')+'</p><div class="grid639">'+
    types.map(type=>{
      const rows=done.filter(r=>r.type===type);
      return '<button type="button" data-field639="'+type+'"><strong>'+A.esc(A.t('e_trType_'+type))+' · '+rows.length+'</strong>'+
        ['pass','needs','fail','none'].map(k=>'<span>'+A.esc(A.t('e_trResult_'+k))+'<b>'+rows.filter(r=>(r.result||'none')===k).length+'</b></span>').join('')+'</button>';
    }).join('')+'</div></section>';
  host.querySelectorAll('[data-field639]').forEach(b=>b.onclick=()=>{
    A.S.f_training={q:'',cat:b.dataset.field639,status:'completed'};A.S.sub_training='sessions';A.render();
  });
}
function certificateEditor(data,p,c){
  if(!A.can('training'))return;
  const {esc,t}=A;
  const field=(key,label,type='text')=>'<label class="fl">'+label+'<input required maxlength="120" name="'+key+'" type="'+type+'" value="'+esc(c?.[key])+'"'+(key==='issued'?' max="'+A.today()+'"':'')+'></label>';
  const m=A.modal('<form><h3>'+L('شهادة مهنية','Professional certificate')+'</h3><div class="fgrid"><label class="fl">'+L('الفرد','Person')+'<select required name="person" '+(p?'disabled':'')+'><option value="">—</option>'+
    data.people.map(r=>'<option value="'+esc(r.id)+'"'+(r===p?' selected':'')+'>'+esc(r.name+' · '+r.badge+' · '+r.shift)+'</option>').join('')+'</select></label>'+
    field('name',L('اسم الشهادة','Certificate name'))+field('issuer',L('جهة الإصدار','Issuer'))+field('ref',L('رقم الشهادة','Reference'))+
    field('issued',L('تاريخ الإصدار','Issued'),'date')+field('expires',L('تاريخ الانتهاء','Expires'),'date')+
    '</div><p role="alert" class="ferr"></p><div class="mact"><button class="btn" type="button">'+esc(t('cancel'))+'</button><button class="btn pri">'+esc(t('save'))+'</button></div></form>');
  m.querySelector('[type=button]').onclick=A.closeModal;
  m.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const v=Object.fromEntries([...new FormData(e.target)].map(([k,s])=>[k,s.trim()]));
    try{
      const id=A.staff.saveCert(p?.id||v.person,v,c?.id,data.revision);
      A.logAct(c?'edit-certificate':'add-certificate',id);
      A.closeModal();A.toast(t('saved'),'ok');A.render();
    }catch(err){m.querySelector('[role=alert]').textContent=err.message;}
  };
}
function certificates(host){
  const data=A.staff.read(),day=A.today(),limit=new Date(day+'T00:00:00Z'),{esc}=A;
  limit.setUTCDate(limit.getUTCDate()+30);
  const until=limit.toISOString().slice(0,10);
  const labels={all:L('كل الشهادات','All certificates'),expired:L('منتهية','Expired'),due:L('تنتهي خلال 30 يومًا','Due within 30 days'),later:L('بعد 30 يومًا','Over 30 days')};
  const rows=data.people.flatMap(p=>(p.certs639||[]).map(c=>({p,c,state:c.expires<day?'expired':c.expires<=until?'due':'later'}))).sort((a,b)=>a.c.expires.localeCompare(b.c.expires));
  const can=A.can('training');
  host.innerHTML='<section class="card"><div class="head62"><h3>'+L('شهادات الأفراد','Personnel certificates')+'</h3>'+
    (can&&data.people.length?'<button class="btn pri" id="add639">＋ '+L('إضافة شهادة','Add certificate')+'</button>':'')+
    '</div><p class="muted">'+L('تُحفظ الشهادات مع دليل المحطة المحلي. المواعيد حسب التواريخ المسجّلة.','Stored in the local station directory. Dates reflect recorded entries.')+'</p>'+
    (!data.people.length?'<a class="btn" href="#/personnel">'+L('افتح دليل المحطة لتسجيل الأفراد','Open the station directory to register personnel')+'</a>':'')+
    '<div class="tiles635">'+Object.entries(labels).map(([k,label])=>'<button data-cert639="'+k+'" class="'+(['expired','due'].includes(k)?'attention635':'')+'"><b>'+rows.filter(r=>k==='all'||r.state===k).length+'</b>'+label+'</button>').join('')+
    '</div><div class="find635"><input type="search" aria-label="'+esc(A.t('search'))+'" placeholder="'+L('الفرد أو الرقم أو الشهادة أو الجهة','Person, ID, certificate or issuer')+'"><button class="btn" id="reset639">'+L('إعادة ضبط','Reset')+'</button><output></output></div><div class="grid639"></div></section>';
  const input=host.querySelector('input'),grid=host.querySelector('.grid639'),buttons=host.querySelectorAll('[data-cert639]');
  let mode='all';
  function show(){
    const term=input.value.trim().toLowerCase();
    const matches=rows.filter(({p,c,state})=>(mode==='all'||mode===state)&&[p.name,p.badge,p.shift,c.name,c.ref,c.issuer].join(' ').toLowerCase().includes(term));
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cert639===mode)));
    host.querySelector('output').textContent=matches.length+' / '+rows.length;
    grid.innerHTML=matches.map(({p,c,state},j)=>'<article><strong>'+esc(c.name)+'</strong><div>'+esc(p.name+' · '+p.badge+' · '+p.shift)+'</div><small>'+esc(c.issuer+' · '+c.ref)+'</small><span>'+L('الإصدار','Issued')+'<bdi>'+esc(c.issued)+'</bdi></span><span class="bd bd-'+(state==='expired'?'crit':state==='due'?'warn':'info')+'">'+labels[state]+' <bdi>'+esc(c.expires)+'</bdi></span>'+
      (can?'<button class="btn sm" data-edit639="'+j+'">'+esc(A.t('edit'))+'</button>':'')+'</article>').join('')||'<p>'+L('لا توجد شهادات مطابقة','No matching certificates')+'</p>';
    grid.querySelectorAll('[data-edit639]').forEach(b=>b.onclick=()=>{const {p,c}=matches[b.dataset.edit639];certificateEditor(data,p,c)});
  }
  buttons.forEach(b=>b.onclick=()=>{mode=b.dataset.cert639;show()});
  input.oninput=show;show();
  host.querySelector('#reset639').onclick=()=>{mode='all';input.value='';show()};
  if(can&&data.people.length)host.querySelector('#add639').onclick=()=>certificateEditor(data);
}
function tag(k,r){
  if(k==='hazmat'&&incomplete(r))return ' <span class="bd bd-warn">'+L('مرجع ناقص','Incomplete reference')+'</span>';
  if(k==='training'&&r.run68)return ' <span class="bd bd-info">'+L('محاكاة','Simulation')+'</span>';
  if((k==='aar'&&exercise(r))||(k==='actions'&&(r.scope68==='training'||(r.reviewId67&&exercise(A.cache.aar.find(x=>x.id===r.reviewId67))))))return ' <span class="bd bd-info">'+L('تدريب','Training')+'</span>';
  return '';
}
// Keep instructor observations separate from automated quiz accuracy.
const criteria637=()=>[L('التواصل','Communication'),L('تنسيق الأدوار','Role coordination'),L('توثيق القرار','Decision logging')];
function assessments(host){
  const {esc}=A;
  const sessions=A.cache.training.filter(r=>r.run68).sort((a,b)=>b.createdAt-a.createdAt);
  if(!sessions.length)return;
  const box=document.createElement('section');
  box.className='card assessment637';
  box.innerHTML='<h3>'+L('تقييم التمارين','Exercise assessments')+'</h3>'+
    '<label>'+L('الجلسة','Session')+'<select id="session637">'+sessions.map((s,i)=>
      '<option value="'+i+'">'+esc(s.title+' · '+A.fmtDate(s.createdAt,true))+'</option>').join('')+'</select></label><div data-report637></div>';
  host.prepend(box);
  const select=box.querySelector('select'), report=box.querySelector('[data-report637]');
  function display(){
    const s=sessions[Number(select.value)], roster=s.roster637||[];
    const rows=s.assessments637||[];
    const review=A.cache.aar.find(r=>r.linkId===s.id&&exercise(r));
    report.innerHTML='<p>'+L('دقة الإجابات','Quiz accuracy')+' · '+(s.quiz?.answered?esc(s.quiz.percent)+'% ('+esc(s.quiz.correct)+'/'+esc(s.quiz.answered)+')':'—')+
      ' · '+esc(s.period637||'—')+'</p>'+
      (s.response640?'<p class="team640">'+esc(A.response640.describe(s.response640))+'</p>':'')+'<details><summary>'+L('السجل والمراجعة','Log and review')+'</summary><p style="white-space:pre-wrap">'+esc(review?.summary||s.comments)+'</p></details>'+
      rows.map(r=>'<article><strong>'+esc(r.name)+' · '+esc(r.score)+'%</strong><small> · '+esc(r.by)+' · '+esc(A.fmtDate(r.at,true))+'</small><p>'+
        criteria637().map((c,i)=>c+' '+esc(r.values[i])+'/5').join(' · ')+'</p><p>'+esc(r.note)+'</p></article>').join('')+
      (A.can('training')?'<form id="evaluate637"><label>'+L('من شارك في التمرين؟','Who took part?')+
        '<select name="target" required><option value="">—</option><option value="team">'+L('الفريق ككل','Whole team')+'</option>'+
        roster.map((p,i)=>'<option value="'+i+'">'+esc(p.name+' · '+p.badge)+'</option>').join('')+'</select></label>'+
        '<small>'+L('اختر المشاركين فقط من قائمة الحضور عند بدء التمرين. التقييم تدريبي من ١ إلى ٥ لكل بند.','Select only participants from the starting roster. Rate each item from 1 to 5 for practice.')+'</small>'+
        '<div class="ratings637">'+criteria637().map((label,i)=>'<label>'+label+'<select required name="rating'+i+'"><option value="">—</option>'+[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join('')+'</select></label>').join('')+'</div>'+
        '<label>'+L('اسم المدرب','Instructor name')+'<input required maxlength="80" name="coach"></label>'+
        '<label>'+L('ملاحظات وخطوة التحسين','Observations and next action')+'<textarea name="note" required maxlength="1200"></textarea></label>'+
        '<button class="btn pri">'+L('حفظ التقييم','Save assessment')+'</button></form>':'');
    const form=report.querySelector('form');
    if(form)form.onsubmit=async ev=>{
      ev.preventDefault();
      if(!A.can('training')||form.querySelector('button').disabled)return;
      const fd=new FormData(form), target=fd.get('target');
      const person=target==='team'?{id:null,name:L('الفريق','Team')}:roster[Number(target)];
      const values=criteria637().map((_,i)=>Number(fd.get('rating'+i)));
      const note=fd.get('note').trim(),by=fd.get('coach').trim();
      if(!person||!note||!by||!values.every(n=>Number.isInteger(n)&&n>=1&&n<=5))
        return A.toast(L('أكمل التقييم','Complete the assessment'),'bad');
      const score=Math.round(values.reduce((a,b)=>a+b,0)*100/(5*values.length));
      const row={personId:person.id,name:person.name,by,values,score,note,at:Date.now()};
      form.querySelector('button').disabled=true;
      try{
        const current=await DB.get('training',s.id);
        if(!current||current.rev!==s.rev)throw Error(A.t('err_conflict'));
        const saved=await DB.put('training',{...current,assessments637:[...rows,row]});
        Object.assign(s,saved);
        await A.logAct('exercise-assessment',s.id);
        display();A.toast(A.t('saved'),'ok');
      }catch(e){A.toast(e.message,'bad')}finally{form.querySelector('button').disabled=false}
    };
  }
  select.onchange=display;
  display();
}
const canRecord = () => A.access635.allows('simulation') && (A.prefs.role === 'commander' || (A.prefs.role==='training' && A.can('training')));
// Instructors can generate an exercise review without access to incident reviews.
const canReview = () => canRecord() && (A.prefs.role==='training'||A.can('aar'));
let busy=false;
async function save(s,sc,review){
  if(busy)return;
  if(!canRecord()||(review&&!canReview()))return A.toast(L('صلاحية التدريب مطلوبة','Training permission required'),'bad');
  if(!s.run68||s.vt<=0||!s.log.length)return A.toast(L('ابدأ جلسة قبل الحفظ','Start a session before saving'),'bad');
  busy=true;s.paused=true;
  const run68=s.run68, date=A.today(),title='SIM · '+L(sc.ar,sc.en),duration=s.vt;
  const timeline=s.log.slice().reverse().map(l=>l.t+' '+l.msg);
  if(s.quizTotal)timeline.push(L('دقة الإجابات','Quiz accuracy')+' · '+s.quizScore+'/'+s.quizTotal+' ('+s.score+'%)');
  const response640=A.response640?.summary(s);
  if(response640)timeline.push(A.response640.describe(response640));
  const lessons=timeline.join('\n');
  const common={run68,period637:s.period637,roster637:s.roster637,scope68:'training',date,title,
    quiz:{correct:s.quizScore,answered:s.quizTotal,percent:s.score},
    response640,decision:s.decisionResult, recordedBy:A.access635.who()};
  try{
    const trId='training-'+run68,drId='drill-'+run68,aarId='aar-'+run68;
    const drill=await DB.get('drills',drId)||await DB.put('drills',{...common,id:drId,scenario:sc.en,duration:duration/60,durationSeconds:duration,lessons});
    if(!await DB.get('training',trId))await DB.put('training',{...common,id:trId,type:'emergency',status:'completed',result:'none',comments:drill.lessons,durationSeconds:drill.durationSeconds,title:drill.title,date:drill.date});
    if(review&&!await DB.get('aar',aarId))await DB.put('aar',{...common,id:aarId,linkKind:'training',linkId:trId,summary:drill.lessons,title:drill.title,date:drill.date});
    if(s.run68===run68){s.saved68=true;s.on=false}
    await A.logAct('training',run68);
    if(review&&A.can('aar'))A.S.review67=aarId;
    await A.refresh();
    A.toast(L('حُفظت الجلسة في التدريب','Session saved to Training'),'ok');
    if(review)A.go(A.can('aar')?'aar':'training');
  }catch(e){A.toast(e.message,'bad')}finally{busy=false}
}
A.training68={assessments,canReview,canRecord,exercise,split,decimal,validate,header,tag,save,skills,certificates};
})();
