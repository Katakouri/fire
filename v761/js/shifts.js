/* Fire Rescue Mobile Command Center — 4-Shift Continental Rotation (Alpha, Bravo, Charlie, Delta),
   12-Hour Daily Routine (06:00-18:00 / 18:00-06:00, 2M-2N-4Off), Automatic 12h Document Registration,
   Dual-Commander Digital Signature Pad, 4-Shift Scorecard, Muster Headcount & NFPA 25 Impairment Register */
(() => {
  'use strict';
  const A = window.APP;
  if (!A) return;
  const { $, esc, t, tl, toast, lsGet, lsSet } = A;

  const SHIFTS = ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA'];
  const SHIFT_OFFSETS = { ALPHA: 0, BRAVO: 6, CHARLIE: 4, DELTA: 2 };
  const SHIFT_COLORS = { ALPHA: '#ea580c', BRAVO: '#3898ec', CHARLIE: '#22c55e', DELTA: '#a855f7' };
  const SHIFT_NAMES_AR = { ALPHA: 'ألفا (ALPHA)', BRAVO: 'برافو (BRAVO)', CHARLIE: 'تشارلي (CHARLIE)', DELTA: 'دلتا (DELTA)' };

  const DEFAULT_SHIFT_ROSTERS = Object.fromEntries(SHIFTS.map(sh => [sh, {commander:'', safety:'', engine:'', rescue:'', hazmat:''}]));

  const ROUTINE_STEPS = [
    { id: 'rt1', dayTime: '06:00', nightTime: '18:00', key: 'sh_rt_1', to: 'shifts' },
    { id: 'rt2', dayTime: '06:30', nightTime: '18:30', key: 'sh_rt_2', to: 'fleet' },
    { id: 'rt3', dayTime: '07:30', nightTime: '19:30', key: 'sh_rt_3', to: 'dashboard' },
    { id: 'rt4', dayTime: '08:30', nightTime: '20:30', key: 'sh_rt_4', to: 'ptw' },
    { id: 'rt5', dayTime: '10:00', nightTime: '22:00', key: 'sh_rt_5', to: 'simulation' },
    { id: 'rt6', dayTime: '13:00', nightTime: '01:00', key: 'sh_rt_6', to: 'equipment' },
    { id: 'rt7', dayTime: '16:00', nightTime: '04:00', key: 'sh_rt_7', to: 'ba' },
    { id: 'rt8', dayTime: '17:30', nightTime: '05:30', key: 'sh_rt_8', to: 'reports' }
  ];

  const DEFAULT_MUSTER_POINTS = [
    { id: 'MP-A', nameEn: 'Muster A · Main North Gate (Upwind Primary)', nameAr: 'نقطة تجمع A · البوابة الشمالية الرئيسية', grid: 'A1', x: 145, y: 80, expected: null, accounted: null },
    { id: 'MP-B', nameEn: 'Muster B · Main Control Room & Admin', nameAr: 'نقطة تجمع B · مبنى التحكم والإدارة', grid: 'E8', x: 470, y: 695, expected: null, accounted: null },
    { id: 'MP-C', nameEn: 'Muster C · Marine LNG Jetty & Berth', nameAr: 'نقطة تجمع C · رصيف تحميل الغاز المسال البحري', grid: 'I8', x: 760, y: 695, expected: null, accounted: null },
    { id: 'MP-D', nameEn: 'Muster D · East Tank Farm Perimeter', nameAr: 'نقطة تجمع D · محيط حظيرة الخزانات الشرقية', grid: 'J4', x: 890, y: 360, expected: null, accounted: null },
    { id: 'MP-E', nameEn: 'Muster E · West Process Trains 1–3', nameAr: 'نقطة تجمع E · غرب خطوط الإنتاج 1–3', grid: 'A4', x: 95, y: 360, expected: null, accounted: null },
    { id: 'MP-F', nameEn: 'Muster F · Contractor & Maintenance Yard', nameAr: 'نقطة تجمع F · ساحة المقاولين والصيانة', grid: 'C8', x: 295, y: 695, expected: null, accounted: null }
  ];

  const DEFAULT_IMPAIRMENTS = [];

  function pad2(n) { return String(Math.floor(Math.max(0, n))).padStart(2, '0'); }

  function getShiftRosters(info) {
    if (!A.S.shiftRosters) {
      try {
        A.S.shiftRosters = Object.assign(JSON.parse(JSON.stringify(DEFAULT_SHIFT_ROSTERS)), JSON.parse(lsGet('station650.shiftRosters', '{}')));
      } catch (e) {
        A.S.shiftRosters = JSON.parse(JSON.stringify(DEFAULT_SHIFT_ROSTERS));
      }
    }
    return A.staff.rosterMap(DEFAULT_SHIFT_ROSTERS,info);
  }

  function getMusterState() {
    if (!A.S.musterPoints) {
      try {
        const parsed = JSON.parse(lsGet('station650.musterPoints', 'null'));
        if (Array.isArray(parsed) && parsed.length) A.S.musterPoints = parsed;
      } catch (e) { /* ignore */ }
      if (!A.S.musterPoints) A.S.musterPoints = JSON.parse(JSON.stringify(DEFAULT_MUSTER_POINTS));
    }
    return A.S.musterPoints;
  }
  function saveMusterState() {
    lsSet('station650.musterPoints', JSON.stringify(getMusterState()));
  }

  function getImpairmentList() {
    if (!A.S.impairmentTags) {
      try {
        const parsed = JSON.parse(lsGet('station650.impairmentTags', 'null'));
        if (Array.isArray(parsed)) A.S.impairmentTags = parsed;
      } catch (e) { /* ignore */ }
      if (!A.S.impairmentTags) A.S.impairmentTags = JSON.parse(JSON.stringify(DEFAULT_IMPAIRMENTS));
    }
    return A.S.impairmentTags;
  }
  function saveImpairmentList() {
    lsSet('station650.impairmentTags', JSON.stringify(getImpairmentList()));
  }

  function getHandoverSignature(shiftCode,outgoing,incoming) {
    try {
      const saved = JSON.parse(lsGet('station650.shiftSig.' + shiftCode, 'null'));
      return saved?.manual && saved.outCommander===outgoing && saved.inCommander===incoming && saved.certified && saved.outSig && saved.inSig ? saved : null;
    } catch (e) {
      return null;
    }
  }
  function saveHandoverSignature(shiftCode, sigObj) {
    localStorage.setItem('station650.shiftSig.' + shiftCode, JSON.stringify(sigObj));
  }

  function statusForCycleIndex(cIdx) {
    const idx = ((cIdx % 8) + 8) % 8;
    if (idx === 0 || idx === 1) return { state: 'MORNING', dayNum: idx + 1, span: 2, hours: '06:00–18:00' };
    if (idx === 2 || idx === 3) return { state: 'NIGHT', dayNum: idx - 1, span: 2, hours: '18:00–06:00' };
    return { state: 'OFF', dayNum: idx - 3, span: 4, hours: 'OFF' };
  }

  function computeShiftAt(nowMs) {
    const ms = nowMs || Date.now();
    const d = new Date(ms);
    const hr = d.getHours();
    const isMorning = hr >= 6 && hr < 18;
    const period = isMorning ? 'MORNING' : 'NIGHT';
    const hoursStr = isMorning ? '06:00–18:00' : '18:00–06:00';

    /* Operational day starts at 06:00 local time */
    const opDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (hr < 6) opDate.setDate(opDate.getDate() - 1);
    const opDateStr = opDate.getFullYear() + '-' + pad2(opDate.getMonth() + 1) + '-' + pad2(opDate.getDate());

    /* Window start and end timestamps (exact 06:00 or 18:00 boundaries) */
    const winStart = new Date(opDate.getFullYear(), opDate.getMonth(), opDate.getDate(), isMorning ? 6 : 18, 0, 0, 0).getTime();
    const winEnd = winStart + 12 * 3600 * 1000;
    const remainSec = Math.max(0, Math.floor((winEnd - ms) / 1000));
    const remainHhMmSs = pad2(remainSec / 3600) + ':' + pad2((remainSec % 3600) / 60) + ':' + pad2(remainSec % 60);

    /* Anchor date for 8-day cycle (2026-11-23 = Cycle Day 1 where ALPHA is Morning Day 1) */
    const epochMs = new Date(2026, 10, 23, 0, 0, 0, 0).getTime();
    const opMidMs = new Date(opDate.getFullYear(), opDate.getMonth(), opDate.getDate(), 0, 0, 0, 0).getTime();
    const diffDays = Math.round((opMidMs - epochMs) / 86400000);
    const cycleDayIdx = ((diffDays % 8) + 8) % 8; // 0..7

    const allStatuses = {};
    let autoMorningShift = 'ALPHA', autoNightShift = 'DELTA';
    for (const sh of SHIFTS) {
      const st = statusForCycleIndex(cycleDayIdx + SHIFT_OFFSETS[sh]);
      allStatuses[sh] = st;
      if (st.state === 'MORNING') autoMorningShift = sh;
      if (st.state === 'NIGHT') autoNightShift = sh;
    }

    const override = lsGet('station650.shiftOverride', '');
    const activeShift = (override && SHIFTS.includes(override)) ? override : (isMorning ? autoMorningShift : autoNightShift);

    /* Next shift after current 12h window ends */
    let nextShift = isMorning ? autoNightShift : 'ALPHA';
    if (!isMorning) {
      for (const sh of SHIFTS) {
        if (statusForCycleIndex(cycleDayIdx + 1 + SHIFT_OFFSETS[sh]).state === 'MORNING') {
          nextShift = sh;
          break;
        }
      }
    }

    const shiftCode = activeShift + '-' + opDateStr + '-' + period;
    return {
      activeShift,
      period,
      hoursStr,
      opDateStr,
      cycleDay: cycleDayIdx + 1,
      shiftCode,
      winStart,
      winEnd,
      remainSec,
      remainHhMmSs,
      nextShift,
      nextPeriod: isMorning ? 'NIGHT (18:00–06:00)' : 'MORNING (06:00–18:00)',
      allStatuses,
      override
    };
  }
  A.computeShiftAt = computeShiftAt;

  function getRoutineState(shiftCode) {
    const key = 'station650.routine.' + shiftCode;
    try { return JSON.parse(lsGet(key, '{}')) || {}; } catch (e) { return {}; }
  }
  function saveRoutineState(shiftCode, obj) {
    localStorage.setItem('station650.routine.'+shiftCode, JSON.stringify(obj||{}));
  }
  A.getShiftRoutineState = getRoutineState;
  const L694=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const all694=state=>[...ROUTINE_STEPS,...(Array.isArray(state.extra694)?state.extra694:[])];
  const label694=s=>s.key?t(s.key):s.title;
  const status694=v=>v.done?L694('مكتملة','Done'):v.started?L694('قيد التنفيذ','In progress'):L694('معلّقة','Pending');
  const due694=(s,i)=>s.origin?L694('مرحّلة','Carried'):s.time||(i.period==='MORNING'?s.dayTime:s.nightTime)||'—';
  const types615=()=>({general:L694('حدث عام','General'),crew:L694('الطاقم','Crew'),vehicle:L694('المركبات','Vehicles'),equipment:L694('المعدات','Equipment'),training:L694('التدريب','Training'),incident:L694('بلاغ','Incident'),visit:L694('زيارة','Visit')});
  const entries615=(s,key='book615')=>Array.isArray(s[key])?s[key]:[];
  const flags615=s=>entries615(s).filter(r=>r.pass);
  const clock615=at=>new Date(at).toLocaleTimeString(A.prefs.lang==='ar'?'ar-QA':'en-GB',{hour:'2-digit',minute:'2-digit',hour12:false});
  function card615(r){
    return '<article class="entry615"><div class="row wrap"><bdi>'+esc(clock615(r.at))+'</bdi><b>'+esc(types615()[r.kind]||r.kind)+'</b> · '+esc(r.by)+
      (r.pass?'<span class="bd bd-warn">'+L694('للتسليم','Handover')+'</span>':'')+'</div><p>'+esc(r.body)+'</p>'+
      (r.ref?'<small>'+esc(r.ref)+'</small>':'')+'</article>';
  }
  function hand615(state){
    const rows=flags615(state),received=entries615(state,'incoming615'),L=L694;
    return '<div id="handover615"><a class="btn sm" href="#log615" data-jump615>'+L('سجل المحطة','Station logbook')+' · '+entries615(state).length+'</a>'+
      (rows.length?'<h4>'+L('أحداث للطاقم المستلم','For the incoming crew')+' · '+rows.length+'</h4>'+rows.map(card615).join(''):'')+
      (received.length&&!state.ack615?'<p class="bd bd-warn">'+L('لم يُسجل الاطلاع على أحداث المناوبة السابقة','Previous shift entries not acknowledged')+'</p>':'')+'</div>';
  }
  function book615(info,state,locked){
    const L=L694,rows=entries615(state),received=entries615(state,'incoming615'),ack=state.ack615;
    return '<section class="card" id="log615"><div class="row between wrap"><h3>'+L('سجل المحطة','Station logbook')+' · <bdi>'+esc(info.activeShift)+'</bdi></h3>'+
      '<div class="row wrap">'+(!locked&&A.prefs.role!=='readonly'?'<button class="btn pri sm" data-add615>+ '+L('تسجيل حدث','Log event')+'</button>':'')+
      '<button class="btn sm" data-sign615>'+L('عرض التسليم','View handover')+'</button></div></div>'+
      (locked?'<p class="muted">'+L('سجل المناوبة مقفل بعد التوقيع','Log locked after signing')+'</p>':'')+
      (received.length?'<details class="incoming615" '+(!ack?'open':'')+'><summary>'+L('وارد من المناوبة السابقة','From previous shift')+' · '+esc(state.origin615)+' · '+received.length+'</summary>'+received.map(card615).join('')+
        (ack?'<p>'+L('اطّلع','Acknowledged by')+' · '+esc(ack.by)+' · '+esc(A.fmtDate(ack.at,true))+'</p>':(!locked&&A.can('personnel')?'<button class="btn sm" data-ack615>'+L('تأكيد الاطلاع','Acknowledge receipt')+'</button>':''))+'</details>':'')+
      '<div class="row wrap"><input type="search" aria-label="'+L('بحث في سجل المحطة','Search station log')+'" placeholder="'+L('الحدث أو الاسم أو المرجع','Event, name or reference')+'"><select aria-label="'+L('التصنيف','Category')+'"><option value="">'+L('كل الأحداث','All events')+'</option>'+Object.entries(types615()).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+
      '<label><input type="checkbox"> '+L('للتسليم فقط','Handover only')+' · '+flags615(state).length+'</label></div>'+
      '<div class="list615" aria-live="polite"></div></section>';
  }
  function bind615(host,info,state,locked){
    const root=host.querySelector('#log615'),L=L694;
    if(!root)return;
    const search=root.querySelector('[type=search]'),select=root.querySelector('select'),flag=root.querySelector('[type=checkbox]');
    function draw(){
      const q=search.value.trim().toLowerCase();
      const rows=entries615(state).filter(r=>(!flag.checked||r.pass)&&(!select.value||r.kind===select.value)&&[r.by,r.ref,r.body].join(' ').toLowerCase().includes(q));
      root.querySelector('.list615').innerHTML=rows.map(card615).join('')||'<p class="muted">'+(entries615(state).length?esc(t('no_match')):L('لم تسجّل أحداث لهذه المناوبة بعد.','No entries for this shift yet.'))+'</p>';
    }
    search.oninput=select.onchange=flag.onchange=draw;draw();
    host.querySelector('[data-jump615]').onclick=e=>{e.preventDefault();root.scrollIntoView({block:'start'})};
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-sign615'))return host.querySelector('#sign694').scrollIntoView({block:'start'});
      if(locked||A.prefs.role==='readonly')return;
      const ack=b.hasAttribute('data-ack615');
      if(host.querySelector('canvas[data-ink="1"]'))return toast(L('امسح مسودات التوقيع قبل تحديث السجل','Clear draft signatures before changing the log'));
      const m=A.modal('<form id="form615"><h3>'+b.textContent+'</h3><label class="fl">'+L('اسم المدوّن','Your name')+'<input required name="author" maxlength="90"></label>'+
        (ack?'':'<label class="fl">'+L('نوع الحدث','Event category')+'<select name="kind">'+select.innerHTML.slice(select.innerHTML.indexOf('</option>')+9)+'</select></label>'+
        '<label class="fl">'+L('تفاصيل الحدث','Event details')+'<textarea required name="body" rows="4" maxlength="1600"></textarea></label>'+
        '<label class="fl">'+L('مرجع اختياري','Optional reference')+'<input name="ref" maxlength="100"></label>'+
        '<label><input type="checkbox" name="pass"> '+L('إدراج في التسليم للطاقم التالي','Include in handover for the next crew')+'</label>')+
        '<p class="muted">'+L('يسجّل الوقت عند الحفظ. الاسم مدخل يدويًا.','Time recorded on save. Name entered manually.')+'</p><p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn">'+esc(t('cancel'))+'</button><button class="btn pri">'+esc(t('save'))+'</button></div></form>');
      const form=m.querySelector('form');form.querySelector('button').onclick=()=>A.closeModal();
      form.onsubmit=async ev=>{
        ev.preventDefault();
        const x=form.elements,by=x.author.value.trim(),fail=msg=>form.querySelector('.ferr').textContent=msg;
        if(!by||(!ack&&!x.body.value.trim()))return fail(L('أكمل الحقول المطلوبة','Complete required fields'));
        const at=Date.now(),current=getRoutineState(info.shiftCode);
        if(!root.isConnected||A.prefs.role==='readonly'||(ack&&(!A.can('personnel')||current.ack615))||computeShiftAt(at).shiftCode!==info.shiftCode||A.shiftSummary().signed||JSON.stringify(current)!==JSON.stringify(state))return fail(t('err_conflict'));
        if(ack)current.ack615={by,at};
        else current.book615=[{id:DB.uid('log'),by,at,kind:x.kind.value,body:x.body.value.trim(),ref:x.ref.value.trim(),pass:x.pass.checked},...entries615(current)];
        try{saveRoutineState(info.shiftCode,current)}catch{return fail(L('تعذر حفظ السجل على الجهاز','Unable to save local log'))}
        Object.assign(state,current);A.closeModal();
        root.outerHTML=book615(info,state,false);host.querySelector('#handover615').outerHTML=hand615(state);bind615(host,info,state,false);
        try{await DB.log(ack?'logbook-received':'logbook-entry',info.shiftCode+' · '+(ack?by:current.book615[0].id),A.prefs.role)}catch{toast(L('حُفظ السجل وتعذر تحديث سجل النظام','Log saved, audit update failed'))}
      };
    };
  }

  function carry694(prev,cur,source,target){
    if(prev.winStart>=cur.winStart||prev.shiftCode===cur.shiftCode)return target;
    const extra694=[...(target.extra694||[])],next={...target,extra694};
    if(!target.origin615&&flags615(source).length){
      next.incoming615=flags615(source).map(r=>({...r}));
      next.origin615=prev.shiftCode;
    }
    if(source.notes694&&!next.received694)next.received694={from:prev.shiftCode,note:source.notes694};
    const seen=new Set(extra694.map(s=>s.id));
    for(const s of all694(source)){
      const v=source[s.id]||{};
      const id=s.origin?s.id:'carry-'+prev.shiftCode+'-'+s.id;
      if(v.done||seen.has(id))continue;
      seen.add(id);
      extra694.push({id,key:s.key,title:s.title,to:s.to,origin:s.origin||prev.shiftCode});
      next[id]={done:false,started:false,note:v.note||'',previousOwner:v.owner||v.previousOwner||'',from:prev.shiftCode};
    }
    return next;
  }
  function routine614(info,state,now=Date.now()){
    const start=info.period==='MORNING'?360:1080;
    const rows=all694(state).map(step=>{
      const value=state[step.id]||{},time=due694(step,info);
      const parts=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
      const offset=parts?(Number(parts[1])*60+Number(parts[2])-start+1440)%1440:null;
      const at=offset!==null&&offset<720?info.winStart+offset*60000:null;
      const open=!value.done;
      return {step,value,time,at,open,carry:!!step.origin&&open,unassigned:open&&!value.owner,
        due:open&&at!==null&&at<=now,upcoming:open&&at!==null&&at>now};
    });
    const open=rows.filter(r=>r.open).sort((a,b)=>Number(b.carry)-Number(a.carry)||(a.at??Infinity)-(b.at??Infinity));
    return {rows,open,done:rows.length-open.length,due:open.filter(r=>r.due),unassigned:open.filter(r=>r.unassigned),
      carried:open.filter(r=>r.carry),next:open.find(r=>r.upcoming)};
  }
  A.routine694={all:all694,carry:carry694,summary:routine614};
  function certificateReview637(staff){
    const present=staff?.present||[],today=A.today();
    const missing=present.filter(p=>!p.certs639?.length);
    const expired=present.filter(p=>p.certs639?.some(c=>c.expires<today));
    return {missing,expired};
  }
  A.station614=function(shift,staff){
    const info=computeShiftAt(Date.now()),routine=routine614(info,getRoutineState(info.shiftCode)),L=L694;
    const {missing:noDocs,expired:expiredDocs}=certificateReview637(staff);
    const vehicles=Object.values(A.APPARATUS_CONFIGS),checks=A.checklist693();
    const drivers=(staff?.present||[]).filter(p=>p.seat==='driver'&&p.desk634==='driver');
    const coverage=vehicles.filter(v=>drivers.some(p=>p.vehicle===v.id)).length;
    const needsReview=[...noDocs,...expiredDocs].map(p=>p.name).join(' · ');
    const reviews=(A.cache.training||[]).filter(r=>r.period637===info.shiftCode&&r.run68);
    let linked=0,available=0,signed=0,flagged=0;
    for(const cfg of vehicles){
      const r=A.fleet.match(cfg).asset;if(!r)continue;
      linked++;if(A.effStatus(r)==='available')available++;
      const p=A.fleet.progress(cfg,checks,A.assets.linked(r.id));
      if(p.signed&&p.signed.vehicleChecks.length===p.total){signed++;if(p.signed.result!=='pass')flagged++}
    }
    const gear=A.scba.all(),certs=gear.map(r=>A.scba.certificate(r));
    const missing=certs.filter(k=>k==='missing').length,expired=certs.filter(k=>k==='expired').length;
    const jobs=A.assets.orders().filter(r=>r.status!=='done'),late=jobs.filter(r=>r.due&&r.due<A.today()).length;
    const ratio=(a,b)=>b?a+' / '+b:'—',none=L('لا بيانات','No data');
    const tile=(url,title,value,note,attention)=>'<a href="#/'+url+'" class="'+(attention?'attention614':'')+'"><span>'+title+'</span><bdi>'+esc(String(value))+'</bdi><small>'+esc(note)+'</small></a>';
    const tasks=routine.open.slice(0,3);
    return '<section class="card readiness614" id="station614"><div class="row between wrap"><div><h2>'+L('جاهزية المحطة','Station readiness')+' · <bdi>'+esc(shift.name)+'</bdi></h2><small>'+esc(shift.hours)+' · '+L('القائد','Commander')+' '+esc(shift.commander||L('غير محدد','Unassigned'))+'</small></div>'+
      '<a class="btn sm" href="#/shifts?routine=all">'+L('الروتين اليومي','Daily routine')+'</a></div>'+
      '<p class="muted">'+L('ملخص سجلات للتدريب فقط، ولا يثبت أهلية الأفراد.','Training records only. Qualifications are not verified.')+'</p>'+
      (needsReview?'<details><summary>'+L('شهادات ناقصة أو منتهية','Missing or expired certificates')+'</summary>'+esc(needsReview)+'</details>':'')+
      '<p>'+L('تمارين المناوبة','Shift drills')+' · '+reviews.length+' · '+L('بانتظار تقييم','Awaiting assessment')+' '+reviews.filter(r=>!r.assessments637?.length).length+'</p>'+
      '<div class="metrics614">'+
      tile('personnel?current',L('الحضور المؤكد','Confirmed attendance'),ratio(staff?.present.length||0,staff?.members.length),staff?.members.length?L('من طاقم المناوبة','Of shift crew'):none,!staff?.members.length||staff.present.length!==staff.members.length)+
      tile('personnel?current',L('شهادات الحاضرين','Crew certificates'),L('منتهية لدى ','Expired for ')+expiredDocs.length,L('بلا سجل · ','No record · ')+noDocs.length,!!needsReview)+
      tile('fleet',L('مركبات لها سائق حاضر','Vehicles with present drivers'),ratio(coverage,vehicles.length),L('بحسب التكليف لا الترخيص','Assignment only, not licence verification'),coverage<vehicles.length)+
      tile('fleet',L('المركبات المتاحة بالسجل','Listed available'),ratio(available,linked),L('غير مرتبطة أو ملتبسة · ','Unlinked or ambiguous · ')+(vehicles.length-linked),linked!==vehicles.length||available!==linked)+
      tile('fleet',L('فحوص المركبات الموثّقة','Recorded vehicle checks'),ratio(signed,vehicles.length),L('بملاحظات أو إخفاق · ','With findings or failure · ')+flagged,flagged||signed<vehicles.length)+
      tile('ba?registry',L('شهادات أجهزة التنفس والأسطوانات','BA and cylinder certificates'),ratio(gear.length-missing-expired,gear.length),gear.length?L('مفقودة · ','Missing · ')+missing+L('، منتهية · ',' · Expired · ')+expired:none,!gear.length||missing||expired)+
      tile('equipment?orders',L('أوامر الصيانة المفتوحة','Open work orders'),jobs.length,L('متأخرة · ','Overdue · ')+late,late)+
      tile('shifts?routine=all',L('المهام المكتملة','Tasks completed'),ratio(routine.done,routine.rows.length),shift.signed?L('التسليم موقّع','Handover signed'):L('بانتظار توقيع التسليم','Handover pending'),routine.due.length)+
      '</div><small class="muted">'+L('تعكس الأرقام السجلات المحلية. توثيق الفحص أو سريان الشهادة لا يؤكد جاهزية المعدة.','Local records only. A logged check or dated certificate does not establish serviceability.')+'</small>'+
      '<div class="row wrap links614"><a class="btn sm" href="#/shifts?logbook">'+L('سجل المحطة','Station logbook')+' · '+entries615(getRoutineState(info.shiftCode)).length+'</a>'+''+[['due',L('حان وقتها','Due now'),routine.due],['unassigned',L('غير مسندة','Unassigned'),routine.unassigned],['carry',L('مرحّلة مفتوحة','Open carryovers'),routine.carried]].map(([key,label,rows])=>'<a class="btn sm" href="#/shifts?routine='+key+'">'+label+' · '+rows.length+'</a>').join('')+'</div>'+
      (tasks.length?tasks.map(r=>'<a class="line614" href="#/shifts?routine=pending"><bdi>'+esc(r.time)+'</bdi><strong>'+esc(label694(r.step))+'</strong><small>'+esc(r.value.owner||L('غير مسندة','Unassigned'))+'</small></a>').join(''):'<p>'+L('اكتملت مهام هذه المناوبة','All shift tasks completed')+'</p>')+
      (routine.next?'<small>'+L('الموعد القادم · ','Next scheduled · ')+esc(routine.next.time+' · '+label694(routine.next.step))+'</small>':'')+'</section>';
  };
  function taskPanel694(info,state,locked){
    const L=L694,steps=all694(state),assign=A.can('personnel')&&!locked;
    const done=steps.filter(s=>state[s.id]?.done).length;
    const pending=steps.length-done,carried=steps.filter(s=>s.origin).length;
    const filter=A.S.tasks694||'all',summary=routine614(info,state);
    const options=[['all',L('الكل','All'),steps.length],['pending',L('غير مكتملة','Open'),pending],['due',L('حان وقتها','Due now'),summary.due.length],['unassigned',L('غير مسندة','Unassigned'),summary.unassigned.length],['carry',L('مرحّلة مفتوحة','Open carryovers'),summary.carried.length],['done',L('مكتملة','Done'),done]];
    const visible=(filter==='all'?summary.rows:filter==='done'?summary.rows.filter(r=>!r.open):filter==='carry'?summary.carried:filter==='due'?summary.due:filter==='unassigned'?summary.unassigned:summary.open).map(r=>r.step);
    return '<section class="card tasks694" id="tasks694"><div class="row between wrap"><h3>'+L('مهام المناوبة','Shift tasks')+' · '+esc(info.activeShift)+'</h3><div class="row wrap">'+
      (assign?'<button class="btn pri sm" data-edit694="">+ '+L('إضافة مهمة','Add task')+'</button>':'')+
      '<button class="btn sm" data-sign694>'+L('التسليم','Handover')+'</button></div></div>'+
      '<div class="row"><progress value="'+done+'" max="'+steps.length+'"></progress><bdi>'+done+' / '+steps.length+'</bdi></div>'+
      '<div class="row wrap">'+options.map(([k,n,c])=>'<button class="btn sm'+(k===filter?' pri':'')+'" aria-pressed="'+(k===filter)+'" data-filter694="'+k+'">'+n+' · '+c+'</button>').join('')+'</div>'+
      '<p class="muted sm">'+(locked?L('اعتمد التسليم. سجل المهام مقفل.','Handover signed. Tasks locked.'):L('تُنقل المهام غير المكتملة عند تغيّر المناوبة. يُعاد تكليفها من الطاقم الحاضر.','Open tasks carry forward at shift change. Reassign them to the incoming crew.'))+'</p>'+
      (state.received694?'<div class="bn info"><b>'+L('ملاحظات المناوبة السابقة','Previous shift notes')+' · '+esc(state.received694.from)+'</b><p class="pre">'+esc(state.received694.note)+'</p></div>':'')+
      (!visible.length?'<p class="muted">'+L('لا توجد مهام في هذا العرض','No tasks in this view')+'</p>':'')+
      visible.map(s=>{
        const v=state[s.id]||{};
        return '<article class="task694"><bdi>'+esc(due694(s,info))+'</bdi><div><b>'+esc(label694(s))+'</b>'+
          '<small>'+esc(v.owner||L('غير مسندة','Unassigned'))+(v.at?' · '+esc(A.fmtDate(v.at,true)):'')+'</small>'+
          (s.origin?'<small>'+L('المصدر','Origin')+' · <bdi>'+esc(s.origin)+'</bdi> '+esc(v.previousOwner||'')+'</small>':'')+
          (v.note?'<p class="pre">'+esc(v.note)+'</p>':'')+'</div>'+
          '<span class="bd bd-'+(v.done?'ok':v.started?'info':'warn')+'">'+status694(v)+'</span><div class="row wrap">'+
          (assign?'<button class="btn sm" data-edit694="'+esc(s.id)+'">'+L('تحديث','Update')+'</button>':'')+
          (s.to&&A.NAV.some(([id])=>id===s.to)?'<a class="btn sm" href="#/'+esc(s.to)+'">'+esc(t('open'))+'</a>':'')+'</div></article>';
      }).join('')+(!visible.length?'<p class="muted">'+esc(t('no_match'))+'</p>':'')+'</section>';
  }
  function bindTasks694(host,info,state,locked){
    const L=L694,root=host.querySelector('#tasks694');
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-sign694'))return $('#sign694')?.scrollIntoView({block:'center'});
      if(b.dataset.filter694){
        A.S.tasks694=b.dataset.filter694;
        root.outerHTML=taskPanel694(info,state,locked);
        return bindTasks694(host,info,state,locked);
      }
      if(!b.hasAttribute('data-edit694')||!A.can('personnel')||locked)return;
      if(host.querySelector('canvas[data-ink="1"]'))return toast(L('امسح التوقيعات غير المحفوظة قبل تعديل المهام.','Clear draft signatures before editing tasks.'),'info');
      const step=all694(state).find(s=>s.id===b.dataset.edit694);
      const v=step?state[step.id]||{}:{};
      const members=A.staff.team(info)?.present||[];
      const options=members.map(p=>'<option value="'+esc(p.id)+'" '+(v.ownerId===p.id?'selected':'')+'>'+esc(p.name+' · '+p.badge)+'</option>').join('');
      const m=A.modal('<form id="edit694"><h3>'+esc(step?label694(step):L('مهمة جديدة','New task'))+'</h3>'+
        (!step?'<label class="fl">'+L('المهمة','Task')+'<input required name="title" maxlength="130"></label><label class="fl">'+L('الوقت','Time')+'<input type="time" name="time"></label>':'')+
        '<label class="fl">'+L('المسؤول من الحضور','On-duty owner')+'<select name="owner"><option value="">'+L('غير مسندة','Unassigned')+'</option>'+options+
        (v.ownerId&&!members.some(p=>p.id===v.ownerId)?'<option selected disabled>'+esc(v.owner)+' · '+L('غير حاضر','Not present')+'</option>':'')+'</select></label>'+
        (!members.length?'<p class="muted">'+L('سجّل الحضور في قسم الأفراد لإتاحة التكليف.','Confirm attendance in Personnel to assign tasks.')+'</p>':'')+
        '<label class="fl">'+L('الحالة','Status')+'<select name="state"><option value="pending">'+L('معلّقة','Pending')+'</option><option value="started" '+(v.started&&!v.done?'selected':'')+'>'+L('قيد التنفيذ','In progress')+'</option><option value="done" '+(v.done?'selected':'')+'>'+L('مكتملة','Done')+'</option></select></label>'+
        '<label class="fl">'+L('ملاحظات والتسليم','Notes and handover')+'<textarea name="note" maxlength="700">'+esc(v.note||'')+'</textarea></label><p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn" data-cancel694>'+esc(t('cancel'))+'</button><button class="btn pri">'+esc(t('save'))+'</button></div></form>');
      m.onclick=ev=>{if(ev.target.closest('[data-cancel694]'))A.closeModal()};
      m.querySelector('form').onsubmit=async ev=>{
        ev.preventDefault();
        const f=ev.target.elements,fail=msg=>m.querySelector('.ferr').textContent=msg;
        const now=computeShiftAt(Date.now()),current=getRoutineState(info.shiftCode);
        if(!A.can('personnel')||now.shiftCode!==info.shiftCode||JSON.stringify(state)!==JSON.stringify(current)||A.shiftSummary().signed)
          return fail(L('تغيّر سجل المناوبة. أعد فتح الصفحة.','Shift changed. Reopen the page.'));
        if(!step&&!f.title.value.trim())return fail(L('أدخل المهمة','Enter the task'));
        if(!step&&f.time.value){
          const hour=Number(f.time.value.slice(0,2));
          if((hour>=6&&hour<18)!==(info.period==='MORNING'))return fail(L('اختر وقتًا ضمن المناوبة','Choose a time within this shift'));
        }
        const owner=A.staff.team(now)?.present.find(p=>p.id===f.owner.value);
        if(!owner&&(f.owner.value||f.state.value!=='pending'))return fail(L('اختر مسؤولًا من الحضور','Select an on-duty owner'));
        const id=step?.id||DB.uid('task'),done=f.state.value==='done';
        if(!step)current.extra694=[...(current.extra694||[]),{id,title:f.title.value.trim(),time:f.time.value}];
        current[id]={...v,ownerId:owner?.id||'',owner:owner?owner.name+' · '+owner.badge:'',done,started:f.state.value==='started',at:done?(v.done&&v.at||Date.now()):0,note:f.note.value.trim(),updatedAt:Date.now()};
        try{saveRoutineState(info.shiftCode,current)}catch{return fail(L('تعذّر حفظ المهمة','Could not save task'))}
        A.closeModal();A.S.tasks694='all';
        await DB.log('shift-task',info.shiftCode+' · '+id+' · '+f.state.value+' · '+(owner?.id||'—'),A.prefs.role);
        await A.render();
      };
    };
  }
  A.shiftSummary = () => {
    const info = computeShiftAt(Date.now());
    const roster = getShiftRosters()[info.activeShift];
    const tasks = getRoutineState(info.shiftCode);
    const done = all694(tasks).filter(s=>tasks[s.id]?.done).length;
    const next = getShiftRosters()[info.nextShift];
    return {name:info.activeShift, hours:info.hoursStr, commander:roster.commander,
      progress:done+' / '+all694(tasks).length,
      signed:!!getHandoverSignature(info.shiftCode,roster.commander,next.commander)};
  };
  /* Compute 4-Shift Readiness & Performance Metrics for Scorecard */
  function computeFourShiftScorecard(info, allReports) {
    const rosters = getShiftRosters();
    const baseMetrics = Object.fromEntries(SHIFTS.map(sh => [sh, {routinePct:null, appReady:'—', drillScore:'—', dossiers:0}]));

    const rtState = getRoutineState(info.shiftCode);
    const activeDone = all694(rtState).filter((s) => rtState[s.id] && rtState[s.id].done).length;
    {
      baseMetrics[info.activeShift].routinePct = Math.round((activeDone / all694(rtState).length) * 100);
    }
    (allReports || []).forEach((r) => {
      if (r && r.shiftName && baseMetrics[r.shiftName]) baseMetrics[r.shiftName].dossiers++;
    });
    return SHIFTS.map((sh) => {
      const m = baseMetrics[sh];
      const st = info.allStatuses[sh];
      const r = rosters[sh] || DEFAULT_SHIFT_ROSTERS[sh];
      return {
        shift: sh,
        commander: r.commander,
        safety: r.safety,
        status: sh === info.activeShift ? 'ON DUTY NOW' : st.state + ' (' + st.dayNum + '/' + st.span + ')',
        isActive: sh === info.activeShift,
        routinePct: m.routinePct,
        appReady: m.appReady,
        drillScore: m.drillScore,
        dossiers: m.dossiers
      };
    });
  }

  /* Build and automatically register the 12-Hour Shift Dossier into IndexedDB `reports` store */
  async function registerShiftDossier(info, triggerReason) {
    const sh = info.activeShift;
    const rosters = getShiftRosters(info);
    const roster = rosters[sh] || DEFAULT_SHIFT_ROSTERS.ALPHA;
    const nextRoster = rosters[info.nextShift] || DEFAULT_SHIFT_ROSTERS.BRAVO;
    const rtState = getRoutineState(info.shiftCode);
    const rtDone = all694(rtState).filter((s) => rtState[s.id] && rtState[s.id].done).length;
    const sigObj = getHandoverSignature(info.shiftCode,roster.commander,nextRoster.commander);
    const musterList = getMusterState();
    const impList = getImpairmentList();
    const c = A.cache || {};
    const isAr = A.prefs && A.prefs.lang === 'ar';
    const lang = isAr ? 'ar' : 'en';
    const L2 = (k) => tl(k, 'ar') + ' / ' + tl(k, 'en');

    const inShift = (r) => {
      if (!r) return false;
      if (r.shiftCode) return r.shiftCode === info.shiftCode;
      const ts = Number(r.updatedAt || r.createdAt || r.at || Date.parse(r.datetime || r.entry || r.date || '') || 0);
      return ts >= info.winStart && ts < info.winEnd;
    };

    const shiftIncs = (c.incidents || []).filter((i) => i.status !== 'closed' || inShift(i));
    const shiftBa = (c.ba || []).filter((b) => !b.actualExit || inShift(b));
    const shiftPtw = A.getActivePtwList ? A.getActivePtwList() : [];
    const shiftEq = (c.equipment || []);
    const availEq = shiftEq.filter((e) => (A.effStatus ? A.effStatus(e) : e.status) === 'available').length;
    const shiftActions = (A.training68.split(c).actions || []).filter((a) => a.status !== 'done' || inShift(a));
    const shiftLogs = (c.logs || []).filter(inShift).slice(0, 40);

    const sections = [
      {
        title: '1. SHIFT REGISTRATION & COMMAND ROSTER — ' + sh + ' SHIFT (' + info.hoursStr + ')',
        cols: [L2('rep_field'), L2('rep_value')],
        rows: [
          ['Registered Shift / الوردية المسجلة', sh + ' SHIFT — ' + SHIFT_NAMES_AR[sh]],
          ['Shift Code / رمز المناوبة', info.shiftCode],
          ['12-Hour Window / فترة المناوبة (12 ساعة)', info.opDateStr + ' · ' + info.hoursStr + ' (' + info.period + ')'],
          ['Registration Mode / طريقة التسجيل', triggerReason === 'auto-12h' ? 'AUTOMATIC 12-HOUR CLOSEOUT (06:00 / 18:00)' : 'MANUAL REGISTRATION'],
          ['Outgoing Shift Commander / قائد الوردية المسلّمة', roster.commander + ' (' + sh + ')'],
          ['Incoming Shift Commander / قائد الوردية المستلمة', nextRoster.commander + ' (' + info.nextShift + ')'],
          ['Digital Handover Sign-Off / التوقيع الرقمي للتسليم', sigObj ? '✓ DUAL-COMMANDER SIGNED & CERTIFIED (' + A.fmtDate(sigObj.signedAt, true) + ')' : 'Unsigned / غير موقّع'],
          ['Handover Watch Notes / ملاحظات التسليم الحرجة', (sigObj && sigObj.notes) || rtState.notes694 || '—'],
          ['Fire Engine E-01 Crew / طاقم سيارة الإطفاء E-01', roster.engine],
          ['Rescue Truck R-01 Crew / طاقم سيارة الإنقاذ R-01', roster.rescue],
          ['HazMat Trailer Crew / طاقم المواد الخطرة', roster.hazmat],
          ['Daily Routine Completion / إنجاز الروتين اليومي', rtDone + ' / ' + all694(rtState).length + ' (' + Math.round((rtDone / all694(rtState).length) * 100) + '%)'],
          ['Fleet Readiness / جاهزية الآليات والمعدات', availEq + ' / ' + shiftEq.length]
        ]
      },
      {
        title: '2. 12-HOUR DAILY ROUTINE VERIFICATION (' + info.hoursStr + ')',
        cols:['Time / الوقت','Task / المهمة','Owner / المسؤول','Status / الحالة','Updated / التحديث','Notes / ملاحظات','Origin / المصدر'],
        rows:all694(rtState).map(s=>{
          const v=rtState[s.id]||{};
          return [due694(s,info),s.key?tl(s.key,'en')+' — '+tl(s.key,'ar'):s.title,v.owner||'—',
            v.done?'Completed / مكتملة':v.started?'In progress / قيد التنفيذ':'Pending / معلّقة',
            v.at||v.updatedAt?A.fmtDate(v.at||v.updatedAt,true):'—',v.note||'—',s.origin||'—'];
        })

      },
      {
        title: '3. INCIDENTS & EMERGENCY RESPONSES (' + shiftIncs.length + ')',
        cols: ['No.', 'Type', 'Location', 'Severity', 'Status', 'Shift Tag'],
        rows: shiftIncs.map((i) => [i.no, i.type, i.location || '—', i.severity, i.status, i.shiftName || sh])
      },
      {
        title: '4. SCBA BREATHING APPARATUS ENTRIES (' + shiftBa.length + ')',
        cols: ['BA Set', 'Wearer', 'Pressure', 'Facility Place', 'Team', 'Shift Tag'],
        rows: shiftBa.map((b) => [b.setId, b.wearer, b.pressure + ' bar', b.location || '—', b.team || '—', b.shiftName || sh])
      },
      {
        title: '5. ACTIVE WORK PERMITS — PTW (' + shiftPtw.length + ')',
        cols: ['Permit No.', 'Type', 'Facility Location', 'Gas Test (% LFL)', 'Fire Watch'],
        rows: shiftPtw.map((p) => [p.no, p.type, p.location, p.gas || 'Not recorded / غير مسجل', p.watch || '—'])
      },
      {
        title: '6. MUSTER POINT EVACUATION & HEADCOUNT SUMMARY (' + musterList.length + ' Muster Points)',
        cols: ['Muster ID', 'Assembly Point Location', 'Grid', 'Expected', 'Accounted', 'Status'],
        rows: musterList.map(m => [m.id,m.nameEn,m.grid,String(m.expected ?? '—'),String(m.accounted ?? '—'),m.expected == null || m.accounted == null ? 'Not recorded' : m.accounted === m.expected ? 'Matched' : 'Review / مراجعة'])
      },
      {
        title: '7. NFPA 25 FIREWATER & ROAD IMPAIRMENT TAGS (' + impList.length + ')',
        cols: ['Tag ID', 'Impaired Asset / Road', 'Issued By Shift', 'Reason', 'Compensatory Measure', 'Status'],
        rows: impList.map((im) => [im.id, im.asset, im.shiftName + ' SHIFT', im.reason, im.compensatory, im.status.toUpperCase()])
      },
      {
        title: '8. OPEN CAPA & SHIFT AUDIT TRAIL (' + shiftActions.length + ' CAPA / ' + shiftLogs.length + ' Logs)',
        cols: ['Timestamp / Due', 'Shift / Responsible', 'Action / CAPA', 'Detail / Status'],
        rows: shiftActions.map((a) => a.phase697 ? [a.due||'—',a.responsible||'—',a.orderNo+' '+a.title,window.APP.defects.label(a.phase697,'bi')] : [a.due || info.opDateStr, a.responsible || roster.commander, '[CAPA] ' + a.title, a.status])
          .concat(shiftLogs.slice(0, 15).map((l) => [A.fmtDate(l.at, true), (l.who || '') + ' [' + (l.shiftName || sh) + ']', l.action, String(l.detail || '').slice(0, 120)]))
      }
    ];
    sections.push({
      title:'9. PERSONNEL / سجل الأفراد',
      cols:['ID / الرقم','Name / الاسم','Role / الدور','Attendance / الحضور','Planned seat / التكليف'],
      rows:A.staff.reportRows(info)
    });
    sections.push({
      title:'10. VEHICLE CHECKS / فحوص المركبات',
      cols:['Vehicle / المركبة','Ref / المرجع','Inspector / الفاحص','Result / النتيجة','Notes / التسليم'],
      rows:(c.inspections||[]).filter(i=>i.period693===info.shiftCode&&i.vehicleChecks).map(i=>[i.area,i.ref,i.inspector,i.result,i.handover693||'—'])
    });
    const fields615=r=>[A.fmtDate(r.at,true),types615()[r.kind]||r.kind,r.by,r.body,r.ref||'—',r.pass?'Yes / نعم':'—'];
    const columns615=['Time / الوقت','Category / الفئة','By / الاسم','Event / الحدث','Reference / المرجع','Handover / للتسليم'];
    sections.push({title:'11. STATION LOGBOOK / سجل المحطة',cols:columns615,rows:entries615(rtState).slice().reverse().map(fields615)});
    if(entries615(rtState,'incoming615').length){
      sections.push({title:'12. RECEIVED / وارد من '+rtState.origin615,cols:columns615,rows:rtState.incoming615.map(fields615)});
      sections[0].rows.push(['Receipt / الاطلاع',rtState.ack615?rtState.ack615.by+' · '+A.fmtDate(rtState.ack615.at,true):'Pending / لم يسجل']);
    }
    const drills637=(c.training||[]).filter(r=>r.period637===info.shiftCode&&r.run68);
    if(drills637.length)sections.push({
      title:'DRILL REVIEWS / تقييم تمارين المناوبة',
      cols:['Drill / التمرين','Quiz / الأسئلة','Subject / المشارك','Rating / التقييم','Coach / المدرب','Next action / التحسين'],
      rows:drills637.flatMap(s=>{
        const base=[s.title,s.quiz?.answered?s.quiz.percent+'%':'—'];
        return s.assessments637?.length?s.assessments637.map(a=>[...base,a.name,a.score+'%',a.by,a.note]):
          [[...base,'—','Pending / بانتظار التقييم','—','—']];
      })
    });
    const safeSig = (u) => (A.safePhotoDataUrl ? A.safePhotoDataUrl(u) : (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(String(u || '')) ? u : ''));
    const outSigImg = safeSig(sigObj && sigObj.outSig) || '';
    const inSigImg = safeSig(sigObj && sigObj.inSig) || '';

    const title = '[' + sh + ' SHIFT] ' + info.opDateStr + ' · ' + (info.period === 'MORNING' ? '06:00–18:00 Morning' : '18:00–06:00 Night') + ' — 12h Shift Dossier';
    const html = '<!doctype html><html dir="' + (isAr ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>body{font:13px/1.5 "Segoe UI",Tahoma,sans-serif;color:#111;margin:22px}h1{font-size:18px;margin:0;color:#0f172a}h2{font-size:14px;margin:16px 0 6px;border-bottom:2px solid #ea580c;padding-bottom:3px;color:#0f172a}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #94a3b8;padding:5px 7px;text-align:start}th{background:#e2e8f0;font-weight:700}.hdr{display:flex;justify-content:space-between;border-bottom:3px solid #ea580c;padding-bottom:8px;margin-bottom:10px}.sigs{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px;padding-top:12px;border-top:2px solid #cbd5e1}.sigbox{border:1px solid #94a3b8;border-radius:8px;padding:10px;background:#f8fafc}</style></head><body>' +
      '<div class="hdr"><div><h1>' + esc(title) + '</h1><div>Khor Samar LNG Terminal — Fire Rescue Mobile Command Center</div></div><div><b>' + esc(info.shiftCode) + '</b><br>' + esc(A.fmtDate(Date.now(), true)) + '</div></div>' +
      sections.map((s) => '<h2>' + esc(s.title) + '</h2>' + (s.rows.length ? '<table><thead><tr>' + s.cols.map((col) => '<th>' + esc(col) + '</th>').join('') + '</tr></thead><tbody>' + s.rows.map((r) => '<tr>' + r.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' : '<p>No entries</p>')).join('') +
      '<div class="sigs">' +
        '<div class="sigbox"><b>Outgoing Shift Commander (' + esc(sh + ' SHIFT — ' + roster.commander) + ')</b><div style="margin-top:6px">' + (outSigImg ? '<img src="' + outSigImg + '" alt="Outgoing Signature" style="max-height:72px;border-radius:6px">' : 'Unsigned / غير موقّع') + '</div></div>' +
        '<div class="sigbox"><b>Incoming Shift Commander (' + esc(info.nextShift + ' SHIFT — ' + nextRoster.commander) + ')</b><div style="margin-top:6px">' + (inSigImg ? '<img src="' + inSigImg + '" alt="Incoming Signature" style="max-height:72px;border-radius:6px">' : 'Unsigned / غير موقّع') + '</div></div>' +
      '</div>' +
      '</body></html>';

    let existing = (await window.DB.all('reports')).find((r) => r.type === 'handover' && r.shiftCode === info.shiftCode);
    if (existing?.signed && triggerReason !== 'dual-commander-signed') return existing;
    // Keep an earlier signed handover as a separate revision if the team re-signs.
    if (existing?.signed) existing=null;
    const saved = await window.DB.put('reports', {
      id: existing ? existing.id : undefined,
      rev: existing ? existing.rev : undefined,
      title,
      type: 'handover',
      lang: lang,
      from: info.opDateStr,
      to: info.opDateStr,
      shiftName: sh,
      shiftCode: info.shiftCode,
      shiftPeriod: info.hoursStr,
      autoRegistered: triggerReason === 'auto-12h',
      signed: Boolean(sigObj),

      html,
      sections,
      at: Date.now()
    }, { force: true });

    await window.DB.log('shift-auto-register', info.shiftCode + ' (' + triggerReason + ') — ' + sections.length + ' sections archived', sh + ' SHIFT');
    lsSet('station650.lastRegisteredShiftCode', info.shiftCode);
    return saved;
  }
  A.registerShiftDossier = registerShiftDossier;

  /* Automatic 12-hour boundary watcher */
  let _checkingShiftBoundary = false;
  async function checkAutoShiftBoundary() {
    if(A.access635&&!A.access635.allows('shifts')&&!A.access635.admin())return;
    if (_checkingShiftBoundary || !window.DB || !A.ready) return;
    const cur = computeShiftAt(Date.now());
    const lastActiveStr = lsGet('station650.activeShiftSnapshot', '');
    if (!lastActiveStr) {
      lsSet('station650.activeShiftSnapshot', JSON.stringify(cur));

      return;
    }
    try {
      const prev = JSON.parse(lastActiveStr);
      if (prev && prev.shiftCode && prev.shiftCode !== cur.shiftCode) {
        _checkingShiftBoundary = true;
        await registerShiftDossier(prev, 'auto-12h');
        if(prev.winStart<cur.winStart&&!A.shiftSummary().signed){
          const before=getRoutineState(cur.shiftCode);
          const after=carry694(prev,cur,getRoutineState(prev.shiftCode),before);
          if(JSON.stringify(after)!==JSON.stringify(before))saveRoutineState(cur.shiftCode,after);
        }
        lsSet('station650.activeShiftSnapshot', JSON.stringify(cur));

        toast(t('sh_auto_reg_toast', { s: prev.activeShift, p: prev.hoursStr }), 'ok');
        if (A.render) A.render();
      }
    } catch (error) {
      if(error instanceof SyntaxError)lsSet('station650.activeShiftSnapshot',JSON.stringify(cur));
      else if(A.S.boundaryError694!==cur.shiftCode){
        A.S.boundaryError694=cur.shiftCode;
        toast(L694('لم يكتمل نقل المناوبة. ستُعاد المحاولة.','Shift transfer incomplete. Retrying.'),'bad');
      }

    } finally {
      _checkingShiftBoundary = false;
    }
  }
  A.checkAutoShiftBoundary = checkAutoShiftBoundary;

  /* Wrap DB.put so every created/edited document is automatically stamped with the active Shift Name & Shift Code */
  function installDbShiftStamping() {
    if (!window.DB || window.DB._shiftStamped) return;
    const origPut = window.DB.put.bind(window.DB);
    window.DB.put = async function (store, rec, opts) {
      if (rec && typeof rec === 'object' && !['settings', 'syncq', 'conflicts'].includes(store)) {
        const info = computeShiftAt(Date.now());
        if (!rec.shiftName) rec.shiftName = info.activeShift;
        if (!rec.shiftCode) rec.shiftCode = info.shiftCode;
        if (!rec.shiftPeriod) rec.shiftPeriod = info.hoursStr;
      }
      return origPut(store, rec, opts);
    };
    window.DB._shiftStamped = true;
  }

  /* Update live shift badge in the Top Tactical Header every second */
  function updateHeaderShiftBadge() {
    if(A.access635)return;
    const info = computeShiftAt(Date.now());
    let badgeEl = $('#topShiftBadge');
    const tbar = $('#top .top-center') || $('#tbar .tbar-inner');
    if (!badgeEl && tbar) {
      badgeEl = document.createElement('a');
      badgeEl.id = 'topShiftBadge';
      badgeEl.href = '#/shifts';
      badgeEl.className = 'chip sm';
      badgeEl.style.cssText = 'text-decoration:none;cursor:pointer;font-weight:800;border-width:1.5px;display:inline-flex;align-items:center;gap:5px';
      tbar.insertBefore(badgeEl, tbar.firstChild);
    }
    if (badgeEl) {
      const col = SHIFT_COLORS[info.activeShift] || '#ea580c';
      badgeEl.style.borderColor = col;
      badgeEl.innerHTML = '🛡️ <b style="color:' + col + '">' + esc(info.activeShift) + '</b> · ' +
        esc(info.hoursStr) + ' · <span style="font-family:monospace;color:var(--ink)">-' + esc(info.remainHhMmSs) + '</span>';
    }
  }

  /* Initialize an interactive HTML5 canvas signature pad */
  function initSignatureCanvas(canvasId, initialDataUrl, strokeColor) {
    const cv = document.getElementById(canvasId);
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.strokeStyle = strokeColor || '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => { if (cv.dataset.dirty) return; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height); };
      img.src = initialDataUrl;
    }

    let drawing = false;
    const pt = (ev) => {
      const r = cv.getBoundingClientRect();
      const src = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      return {
        x: (src.clientX - r.left) * (cv.width / r.width),
        y: (src.clientY - r.top) * (cv.height / r.height)
      };
    };
    const start = (ev) => {
      drawing = true;
      cv.dataset.dirty = '1';
      const p = pt(ev);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ev.preventDefault();
    };
    const move = (ev) => {
      if (!drawing) return;
      const p = pt(ev);
      ctx.lineTo(p.x, p.y);
      ctx.stroke(); cv.dataset.ink = '1';
      ev.preventDefault();
    };
    const stop = () => { drawing = false; };

    cv.addEventListener('mousedown', start);
    cv.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    cv.addEventListener('touchstart', start, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    cv.addEventListener('touchend', stop);
  }

  /* Dedicated #/shifts Command View */
  A.views.shifts = async (host) => {
    installDbShiftStamping();
    const info = computeShiftAt(Date.now());
    const rosters = getShiftRosters();
    const activeRoster = rosters[info.activeShift] || DEFAULT_SHIFT_ROSTERS.ALPHA;
    const nextRoster = rosters[info.nextShift] || DEFAULT_SHIFT_ROSTERS.BRAVO;
    const rtState = getRoutineState(info.shiftCode);
    const rtDoneCount = all694(rtState).filter((s) => rtState[s.id] && rtState[s.id].done).length;
    const rtPct = Math.round((rtDoneCount / all694(rtState).length) * 100);
    const allReports = (await window.DB.all('reports')).filter((r) => r.type==='handover').sort((a, b) => b.at - a.at);
    const filterShift = A.S.shiftVaultFilter || '';
    const filteredReports = allReports.filter((r) => !filterShift || r.shiftName === filterShift);
    const activeCol = SHIFT_COLORS[info.activeShift] || '#ea580c';
    const nextCol = SHIFT_COLORS[info.nextShift] || '#3898ec';
    const isAr = A.prefs && A.prefs.lang === 'ar';

    const scorecard = computeFourShiftScorecard(info, allReports);
    const sigObj = getHandoverSignature(info.shiftCode,activeRoster.commander,nextRoster.commander) || { notes:'', certified:false };
    const locked694=!!sigObj.certified||allReports.some(r=>r.shiftCode===info.shiftCode&&r.signed);
    const write694=A.can('personnel')&&!locked694;

    const musterPoints = getMusterState();
    const totalExpected = musterPoints.reduce((s, m) => s + (Number(m.expected) || 0), 0);
    const totalAccounted = musterPoints.reduce((s, m) => s + (Number(m.accounted) || 0), 0);
    const musterPct = totalExpected ? Math.round((totalAccounted / totalExpected) * 100) : 0;
    const complete = musterPoints.every(m => Number.isInteger(m.expected) && Number.isInteger(m.accounted));
    const missingByPoint = musterPoints.reduce((sum, m) => sum + Math.max(0, (Number(m.expected) || 0) - (Number(m.accounted) || 0)), 0);
    const impList = getImpairmentList();

    /* Build 8-Day Continental Rotation Table (Days 1..8) */
    const matrixRowsHtml = [0, 1, 2, 3, 4, 5, 6, 7].map((dIdx) => {
      const isToday = (dIdx + 1) === info.cycleDay;
      return '<tr style="' + (isToday ? 'background:rgba(56,152,236,0.16);outline:1.5px solid var(--blue)' : '') + '">' +
        '<td data-label="' + esc(t('sh_day_col')) + '"><b>Day ' + (dIdx + 1) + (isToday ? ' (TODAY)' : '') + '</b></td>' +
        SHIFTS.map((sh) => {
          const st = statusForCycleIndex(dIdx + SHIFT_OFFSETS[sh]);
          const badgeCls = st.state === 'MORNING' ? 'bd-warn' : st.state === 'NIGHT' ? 'bd-info' : 'bd-mute';
          const lbl = st.state === 'MORNING'
            ? t('sh_morning') + ' [' + st.dayNum + '/2]'
            : st.state === 'NIGHT'
              ? t('sh_night') + ' [' + st.dayNum + '/2]'
              : t('sh_off') + ' [' + st.dayNum + '/4]';
          return '<td data-label="' + sh + '"><span class="bd ' + badgeCls + '">' + esc(lbl) + '</span></td>';
        }).join('') +
      '</tr>';
    }).join('');

    host.innerHTML =
      '<section class="card head62"><h3>'+esc(t('n_personnel'))+' · '+esc(info.activeShift)+'</h3><a class="btn pri" href="#/personnel?current">'+(isAr?'الحضور وتوزيع الطاقم':'Attendance and assignments')+'</a></section>' +
      A.station614({name:info.activeShift,hours:info.hoursStr,commander:activeRoster.commander,signed:locked694},A.staff.team(info))+
      book615(info,rtState,locked694)+
      taskPanel694(info,rtState,locked694)+
      '<section class="card"><h3>' + (isAr ? 'متابعة التجمع' : 'Muster accountability') + '</h3><p>' + (isAr ? 'العجز المسجل حسب نقاط التجمع: ' : 'Recorded shortfall across muster points: ') + (complete ? missingByPoint : (isAr ? 'بيانات غير مكتملة' : 'Incomplete counts')) + '</p><p class="muted sm">' + (isAr ? 'قد تتضمن السجلات بيانات تدريبية؛ تحقق ميدانياً من جميع الأفراد.' : 'Records may include training defaults; verify all personnel independently in the field.') + '</p></section>' +
      /* 1. Active Shift Hero Banner & Live 12-Hour Auto-Registration Countdown */
      '<section class="card" style="border:2px solid ' + activeCol + ';background:linear-gradient(155deg,var(--card),var(--navy))">' +
        '<div class="row between wrap" style="gap:12px">' +
          '<div>' +
            '<span class="bd bd-info">' + esc(t('sh_active_banner')) + ' · CYCLE DAY ' + info.cycleDay + ' / 8</span>' +
            '<h2 style="margin:6px 0 2px;color:' + activeCol + '">🛡️ ' + esc(info.activeShift + ' SHIFT — ' + SHIFT_NAMES_AR[info.activeShift]) + '</h2>' +
            '<p class="muted sm" style="margin:0">' + esc(t('sh_sub')) + '</p>' +
          '</div>' +
          '<div class="row wrap" style="gap:10px;align-items:center">' +
            '<div style="background:var(--navy);padding:10px 14px;border-radius:10px;border:1px solid var(--line-hi);text-align:center">' +
              '<small class="muted" style="display:block;font-size:10.5px">' + esc(t('sh_handover_in')) + ' (' + esc(info.hoursStr) + ')</small>' +
              '<b id="shLiveCountdown" style="font-size:22px;font-family:monospace;color:var(--accent)">' + esc(info.remainHhMmSs) + '</b>' +
              '<small class="muted" style="display:block;font-size:10.5px">' + esc(t('sh_next_shift')) + ': <b>' + esc(info.nextShift) + '</b></small>' +
            '</div>' +
            '<div style="display:grid;gap:6px">' +
              '<button type="button" class="btn pri" id="shAutoRegNowBtn">' + esc(t('sh_auto_reg_now')) + '</button>' +
              '<label class="row" style="font-size:11.5px;gap:5px"><span class="muted">' + esc(t('sh_override_lbl')) + '</span>' +
                '<select id="shOverrideSelect" style="min-height:28px;padding:2px 6px;font-size:11.5px;font-weight:700">' +
                  '<option value="">' + esc(t('sh_override_auto')) + '</option>' +
                  SHIFTS.map((sh) => '<option value="' + sh + '"' + (info.override === sh ? ' selected' : '') + '>Force ' + sh + ' SHIFT</option>').join('') +
                '</select>' +
              '</label>' +
            '</div>' +
          '</div>' +
        '</div>' +
        /* 4-Shift Status Strip Today */
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-top:12px">' +
          SHIFTS.map((sh) => {
            const st = info.allStatuses[sh];
            const isAct = sh === info.activeShift;
            const col = SHIFT_COLORS[sh];
            const r = rosters[sh] || DEFAULT_SHIFT_ROSTERS[sh];
            return '<div style="background:var(--navy);padding:10px 12px;border-radius:10px;border:' + (isAct ? '2px solid ' + col : '1px solid var(--line)') + '">' +
              '<div class="row between wrap"><b style="color:' + col + '">🛡️ ' + sh + ' SHIFT</b>' +
                '<span class="bd ' + (isAct ? 'bd-ok' : st.state === 'OFF' ? 'bd-mute' : 'bd-info') + '">' + esc(isAct ? 'ON DUTY NOW' : st.state + ' (' + st.dayNum + '/' + st.span + ')') + '</span>' +
              '</div>' +
              '<div style="font-size:12px;margin-top:4px"><b>👑 ' + esc(r.commander) + '</b></div>' +
              '<small class="muted">' + esc(st.state === 'MORNING' ? '06:00–18:00 (Day ' + st.dayNum + '/2)' : st.state === 'NIGHT' ? '18:00–06:00 (Night ' + st.dayNum + '/2)' : '4-Day Rest (Day ' + st.dayNum + '/4)') + '</small>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</section>' +

      /* 2. NEW: 4-Shift Readiness & Performance Scorecard + Dual-Commander Digital Signature Pad (2-Column Grid) */
      '<div class="sh-grid-2" style="margin-bottom:14px">' +
        /* 2A. 4-Shift Readiness & Performance Scorecard */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_scorecard_title')) + '</h3><p class="muted sm">' + esc(t('sh_scorecard_sub')) + '</p></div>' +
          '</div>' +
          '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Shift</th><th>Commander</th><th>12h Routine</th><th>Apparatus</th><th>Drill Grade</th><th>Dossiers</th></tr></thead><tbody>' +
            scorecard.map((sc) => {
              const col = SHIFT_COLORS[sc.shift];
              return '<tr style="' + (sc.isActive ? 'background:rgba(234,88,12,0.12)' : '') + '">' +
                '<td data-label="Shift"><b style="color:' + col + '">🛡️ ' + sc.shift + '</b></td>' +
                '<td data-label="Commander">' + esc(sc.commander) + '</td>' +
                '<td data-label="12h Routine"><span class="bd ' + (sc.routinePct >= 90 ? 'bd-ok' : 'bd-info') + '">' + (sc.routinePct == null ? '—' : sc.routinePct + '%') + '</span></td>' +
                '<td data-label="Apparatus"><span class="bd bd-info">' + esc(sc.appReady) + '</span></td>' +
                '<td data-label="Drill Grade"><b>' + esc(sc.drillScore) + '</b></td>' +
                '<td data-label="Dossiers"><button type="button" class="btn sm" data-filtershift="' + sc.shift + '">🗂️ ' + sc.dossiers + '</button></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</section>' +

        /* 2B. Digital Shift Handover Sign-Off & Dual-Commander Signature Pad */
        '<section id="sign694" class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_sig_title')) + '</h3><p class="muted sm">' + esc(t('sh_sig_sub')) + '</p></div>' +
      (sigObj.certified ? '<span class="bd bd-ok">' + esc(t('sh_sig_verified_badge')) + '</span>' : '<span class="bd bd-warn">' + (isAr ? 'بانتظار التوقيعين' : 'Both signatures pending') + '</span>') +
          '</div>' +
      hand615(rtState)+
      '<p class="muted">'+(isAr?'المهام غير المكتملة التي ستنتقل إلى المناوبة التالية':'Open tasks for the incoming shift')+' · '+(all694(rtState).length-rtDoneCount)+'</p>'+
          '<div class="sh-sig-grid" style="margin-top:8px">' +
            '<div style="background:var(--navy);padding:8px 10px;border-radius:9px;border:1px solid ' + activeCol + '">' +
              '<div class="row between wrap"><small style="color:' + activeCol + ';font-weight:700">' + esc(t('sh_sig_out_lbl')) + ' (' + info.activeShift + ')</small><button type="button" class="btn sm" data-clearsig="shSigOutCanvas" style="min-height:22px;padding:1px 6px;font-size:10.5px">' + esc(t('sh_sig_clear')) + '</button></div>' +
              '<canvas id="shSigOutCanvas" width="320" height="84" style="width:100%;height:74px;background:#07111f;border-radius:6px;margin-top:4px;cursor:crosshair;touch-action:none"></canvas>' +
            '</div>' +
            '<div style="background:var(--navy);padding:8px 10px;border-radius:9px;border:1px solid ' + nextCol + '">' +
              '<div class="row between wrap"><small style="color:' + nextCol + ';font-weight:700">' + esc(t('sh_sig_in_lbl')) + ' (' + info.nextShift + ')</small><button type="button" class="btn sm" data-clearsig="shSigInCanvas" style="min-height:22px;padding:1px 6px;font-size:10.5px">' + esc(t('sh_sig_clear')) + '</button></div>' +
              '<canvas id="shSigInCanvas" width="320" height="84" style="width:100%;height:74px;background:#07111f;border-radius:6px;margin-top:4px;cursor:crosshair;touch-action:none"></canvas>' +
            '</div>' +
          '</div>' +
          '<div class="fl" style="margin-top:8px">' +
            '<label class="muted sm">' + esc(t('sh_sig_notes_lbl')) + '</label>' +
            '<input id="shSigNotesInput" value="' + esc(sigObj.notes || rtState.notes694 || '') + '" placeholder="' + esc(t('sh_sig_notes_ph')) + '">' +
          '</div>' +
          '<div class="row between wrap" style="margin-top:8px">' +
            '<small class="muted">' + esc(activeRoster.commander + ' (' + info.activeShift + ') → ' + nextRoster.commander + ' (' + info.nextShift + ')') + '</small>' +
            '<button type="button" class="btn sm pri" id="shCertifyHandoverBtn">' + esc(t('sh_sig_save_btn')) + '</button>' +
          '</div>' +
        '</section>' +
      '</div>' +

      /* 4. NEW: Muster Point Evacuation Headcount Tracker + NFPA 25 Firewater Impairment Register (2-Column Grid) */
      '<div class="sh-grid-2" style="margin-top:14px">' +
        /* 4A. Muster Point Evacuation & Personnel Headcount Tracker */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_muster_title')) + '</h3><p class="muted sm">' + esc(t('sh_muster_sub')) + '</p></div>' +
            '<div class="row wrap">' +
        '<span class="bd bd-info">' + (complete ? totalAccounted + ' / ' + totalExpected : (isAr ? 'إحصاء غير مكتمل' : 'Incomplete')) + '</span>' +

            '</div>' +
          '</div>' +
          '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Muster Point</th><th>Grid</th><th>Accounted / Expected</th><th>Status</th><th>Adjust</th></tr></thead><tbody>' +
            musterPoints.map((m, idx) => {
              const missing = Math.max(0, m.expected - m.accounted);
              return '<tr>' +
                '<td data-label="Muster Point"><b>' + esc(isAr ? m.nameAr : m.nameEn) + '</b></td>' +
                '<td data-label="Grid"><span class="bd bd-info">' + esc(m.grid) + '</span></td>' +
            '<td data-label="Headcount">' + ['accounted','expected'].map(key => '<input type="number" min="0" step="1" style="width:78px" aria-label="' + esc(m.id + ' ' + key) + '" placeholder="' + (key==='expected' ? (isAr?'متوقع':'Expected') : (isAr?'حاضر':'Present')) + '" data-count="' + key + '" data-point="' + idx + '" value="' + esc(String(m[key] ?? '')) + '">').join(' / ') + '</td>' +
            '<td data-label="Status">' + (m.expected == null || m.accounted == null ? '—' : m.accounted === m.expected ? (isAr?'متطابق':'Matched') : (isAr?'فرق ':'Difference ') + (m.accounted - m.expected)) + '</td>' +
                '<td class="ra">' +
                  '<button type="button" class="btn sm" data-musteradj="' + idx + '" data-d="-1">-1</button> ' +
                  '<button type="button" class="btn sm" data-musteradj="' + idx + '" data-d="1">+1</button> ' +

                '</td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</section>' +

        /* 4B. NFPA 25 Firewater, Hydrant & Road Impairment Tag Register */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_imp_title')) + ' (' + impList.length + ')</h3><p class="muted sm">' + esc(t('sh_imp_sub')) + '</p></div>' +
            '<button type="button" class="btn sm pri" id="shAddImpBtn">' + esc(t('sh_imp_add_btn')) + '</button>' +
          '</div>' +
          '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Tag & Asset</th><th>Shift</th><th>Reason & Compensatory Measure</th><th>Action</th></tr></thead><tbody>' +
            (impList.length ? impList.map((im) => {
              const col = SHIFT_COLORS[im.shiftName] || '#ea580c';
              return '<tr>' +
                '<td data-label="Asset"><span class="bd bd-warn">' + esc(im.id) + '</span><br><b>' + esc(im.asset) + '</b> <small class="muted">(' + esc(im.grid || 'Map') + ')</small></td>' +
                '<td data-label="Shift"><span class="bd" style="border:1px solid ' + col + ';color:' + col + '">🛡️ ' + esc(im.shiftName) + '</span></td>' +
                '<td data-label="Compensatory"><small><b>Reason:</b> ' + esc(im.reason) + '<br><b style="color:var(--ok)">Compensatory:</b> ' + esc(im.compensatory) + '</small></td>' +
                '<td class="ra"><button type="button" class="btn sm pri" data-imprestore="' + esc(im.id) + '">' + esc(t('sh_imp_restore_btn')) + '</button></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="4" class="muted">No active firewater or road impairments — 100% of ring-main hydrants, pumps, and roads are in service.</td></tr>') +
          '</tbody></table></div>' +
        '</section>' +
      '</div>' +

      /* 5. Auto-Registered 12-Hour Shift Document Vault (Filtered by Shift Name) */
      '<section class="card" style="margin-top:14px">' +
        '<div class="row between wrap">' +
          '<h3>' + esc(t('sh_archive_title')) + ' (' + filteredReports.length + ')</h3>' +
          '<div class="row wrap">' +
            '<select id="shVaultFilter" style="min-height:32px;font-weight:700">' +
              '<option value="">' + esc(t('sh_filter_all')) + '</option>' +
              SHIFTS.map((sh) => '<option value="' + sh + '"' + (filterShift === sh ? ' selected' : '') + '>🛡️ ' + sh + ' SHIFT (' + SHIFT_NAMES_AR[sh] + ')</option>').join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        (filteredReports.length
          ? '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Shift</th><th>Shift Code & Window</th><th>Document Title</th><th>Sign-Off</th><th>Registered At</th><th></th></tr></thead><tbody>' +
            filteredReports.map((r) => {
              const col = SHIFT_COLORS[r.shiftName] || '#3898ec';
              return '<tr>' +
                '<td data-label="Shift"><span class="bd" style="background:#0b1729;border:1.5px solid ' + col + ';color:' + col + ';font-weight:800">🛡️ ' + esc(r.shiftName || 'SHIFT') + '</span></td>' +
                '<td data-label="Window"><code style="font-size:11.5px">' + esc(r.shiftCode || r.from || '12h') + '</code></td>' +
                '<td data-label="Document"><b>' + esc(r.title) + '</b></td>' +
                '<td data-label="Sign-Off"><span class="bd bd-ok">✓ Dual-Signed</span></td>' +
                '<td data-label="Registered At">' + esc(A.fmtDate(r.at, true)) + '</td>' +
                '<td class="ra"><button type="button" class="btn sm pri" data-openshiftrep="' + esc(r.id) + '">' + esc(t('open')) + ' / PDF</button></td>' +
              '</tr>';
            }).join('') +
            '</tbody></table></div>'
          : '<p class="muted" style="margin-top:8px">No shift dossiers registered yet — click "⚡ Auto-Register Shift Documents Now" above (or wait for the automatic 06:00 / 18:00 12h cycle).</p>') +
      '</section>' +

      /* 6. 8-Day Continental Rotation Schedule Matrix */
      '<section class="card">' +
        '<h3>' + esc(t('sh_matrix_title')) + '</h3>' +
        '<div class="tw"><table class="tbl"><thead><tr><th>' + esc(t('sh_day_col')) + '</th><th>🛡️ ALPHA</th><th>🛡️ BRAVO</th><th>🛡️ CHARLIE</th><th>🛡️ DELTA</th></tr></thead><tbody>' +
          matrixRowsHtml +
        '</tbody></table></div>' +
      '</section>' +

      /* 7. 4-Shift Commander & Crew Roster Configuration */
      '<section class="card"><div class="head62"><h3>'+esc(t('sh_crew_title'))+'</h3><a class="btn" href="#/personnel">'+esc(t('n_personnel'))+'</a></div>'+
      '<p class="muted">'+(isAr?'التكليفات مخططة. تُعرض أسماء الحاضرين فقط لمركبات المناوبة الحالية.':'Assignments are planned. Current vehicle lists include confirmed personnel only.')+'</p>'+
      '<div class="fgrid">'+SHIFTS.map(sh=>{
        const r=rosters[sh],legacy=A.S.shiftRosters[sh]||{};
        const previous=Object.values(legacy).filter(Boolean);
        return '<article class="card"><div class="head62"><b>'+sh+'</b><a class="btn sm" href="#/personnel?'+sh+'">'+(isAr?'عرض الطاقم':'View crew')+'</a></div><p>'+esc(r.commander||'—')+'</p>'+
          [['E-01',r.engine],['R-01',r.rescue],['HM-TR-01',r.hazmat]].map(([code,names])=>'<p><bdi>'+code+'</bdi> · '+esc(names||'—')+'</p>').join('')+
          (previous.length?'<details><summary>'+ (isAr?'الأسماء السابقة':'Legacy roster')+'</summary>'+esc(previous.join(' · '))+'</details>':'')+'</article>';
      }).join('')+'</div></section>';

    bind615(host,info,rtState,locked694);
    bindTasks694(host,info,rtState,locked694);
    const note694=$('#shSigNotesInput');
    note694.disabled=!write694;
    if(write694)note694.onchange=()=>{
      const snapshot=getRoutineState(info.shiftCode);
      if(computeShiftAt(Date.now()).shiftCode!==info.shiftCode||JSON.stringify(snapshot)!==JSON.stringify(rtState)||A.shiftSummary().signed)return toast(t('err_conflict'),'bad');
      try{snapshot.notes694=note694.value.trim();saveRoutineState(info.shiftCode,snapshot);rtState.notes694=snapshot.notes694}
      catch{toast(L694('تعذر حفظ الملاحظات','Could not save notes'),'bad')}
    };
    if(!write694)host.querySelectorAll('[data-clearsig],#shSigOutCanvas,#shSigInCanvas').forEach(el=>{el.disabled=true;el.style.pointerEvents='none'});

    const defaultOutSig = sigObj.outSig || '';
    const defaultInSig = sigObj.inSig || '';
    initSignatureCanvas('shSigOutCanvas', defaultOutSig, activeCol);
    initSignatureCanvas('shSigInCanvas', defaultInSig, nextCol);

    host.querySelectorAll('[data-clearsig]').forEach((btn) => {
      btn.onclick = () => {
        const cv = document.getElementById(btn.dataset.clearsig);
        if (cv) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv.dataset.dirty = '1'; cv.dataset.ink = ''; }
      };
    });

    const certBtn = $('#shCertifyHandoverBtn');
    if (certBtn && !write694) certBtn.disabled=true;
    if (certBtn && write694) {
      certBtn.onclick = async () => {
        if(certBtn.disabled||!A.can('personnel')||A.shiftSummary().signed||JSON.stringify(getRoutineState(info.shiftCode))!==JSON.stringify(rtState))return toast(t('err_conflict'),'bad');
        const current=computeShiftAt(Date.now());
        const fresh=getShiftRosters(current);
        if (current.shiftCode!==info.shiftCode || fresh[info.activeShift].commander!==activeRoster.commander || fresh[info.nextShift].commander!==nextRoster.commander) {
          toast(isAr?'تغيّرت المناوبة أو القيادة. راجع السجل.':'Shift or commander changed. Review the roster.','bad');return A.render();
        }
        const cvOut = document.getElementById('shSigOutCanvas');
        const cvIn = document.getElementById('shSigInCanvas');
        const notes = ($('#shSigNotesInput') && $('#shSigNotesInput').value.trim()) || '';
        const signed = (cv, old) => cv && (cv.dataset.dirty ? cv.dataset.ink : old);
        if (!signed(cvOut,defaultOutSig) || !signed(cvIn,defaultInSig) || !activeRoster.commander.trim() || !nextRoster.commander.trim()) return toast(isAr?'أدخل اسمي القائدين وأضف التوقيعين':'Enter both commanders and both signatures','bad');
        const newSig = { manual:true,
          outCommander: activeRoster.commander,
          inCommander: nextRoster.commander,
          outSig: (cvOut && cvOut.dataset.dirty === '1') ? cvOut.toDataURL('image/png') : defaultOutSig,
          inSig: (cvIn && cvIn.dataset.dirty === '1') ? cvIn.toDataURL('image/png') : defaultInSig,
          notes,
          signedAt: Date.now(),
          certified: true
        };
        certBtn.disabled=true;
        try{
          saveHandoverSignature(info.shiftCode,newSig);
          await registerShiftDossier(info,'dual-commander-signed');
        }catch(err){
          localStorage.removeItem('station650.shiftSig.'+info.shiftCode);
          certBtn.disabled=false;
          return toast(isAr?'تعذر حفظ التسليم':'Could not save handover','bad');
        }

        toast(t('sh_sig_saved_toast', { out: info.activeShift, in: info.nextShift }), 'ok');
        A.render();
      };
    }

    /* Muster Headcount event bindings */
    host.querySelectorAll('[data-count]').forEach(input => { input.onchange = () => {
      if (!input.checkValidity()) return input.reportValidity();
      const m = getMusterState()[Number(input.dataset.point)];
      m[input.dataset.count] = input.value === '' ? null : input.valueAsNumber;
      saveMusterState(); A.render();
    }; });

    host.querySelectorAll('[data-musteradj]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.musteradj), d = Number(b.dataset.d);
        const list = getMusterState();
        if (list[idx]) {
          list[idx].accounted = Math.max(0, (Number(list[idx].accounted) || 0) + d);
          saveMusterState();
          A.render();
        }
      };
    });

    /* NFPA 25 Impairment Register bindings */
    const addImpBtn = $('#shAddImpBtn');
    if (addImpBtn) {
      addImpBtn.onclick = () => {
        const m = A.modal(
          '<h3>🔥 ' + esc(t('sh_imp_add_btn')) + '</h3>' +
          '<form id="shImpForm"><div class="fgrid">' +
            '<div class="fl wide"><label>Impaired Firewater Asset / Hydrant / Road</label><input id="shImpAsset" value="FH-24 · Ring-Main Hydrant (Train 3)" required maxlength="200"></div>' +
            '<div class="fl"><label>Map Grid</label><input id="shImpGrid" value="E4" maxlength="24"></div>' +
            '<div class="fl wide"><label>Reason for Isolation / Impairment</label><input id="shImpReason" value="Main isolation valve packing replacement" required maxlength="250"></div>' +
            '<div class="fl wide"><label>Mandatory Compensatory Measure Staged</label><input id="shImpComp" value="Adjacent hydrant FH-23 pre-rigged with twin 65mm hose lines" required maxlength="250"></div>' +
          '</div><div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button><button type="submit" class="btn pri">' + esc(t('save')) + '</button></div></form>'
        );
        m.onclick = (ev) => { if (ev.target.closest('[data-x=c]')) A.closeModal(); };
        const form = document.getElementById('shImpForm');
        if (form) form.onsubmit = async (ev) => {
          ev.preventDefault();
          const asset = (document.getElementById('shImpAsset').value || '').trim();
          if (!asset) return;
          const grid = (document.getElementById('shImpGrid').value || 'E4').trim();
          const reason = (document.getElementById('shImpReason').value || 'Scheduled NFPA 25 maintenance').trim();
          const comp = (document.getElementById('shImpComp').value || 'Standby hose relay staged').trim();
          const list = getImpairmentList();
          const tagId = 'IMP-2026-0' + (list.length + 1);
          list.unshift({
            id: tagId,
            asset,
            type: 'NFPA 25 Impairment',
            grid,
            shiftName: info.activeShift,
            reason,
            compensatory: comp,
            status: 'active',
            issuedAt: A.nowLocal().replace('T', ' ')
          });
          saveImpairmentList();
          A.closeModal();
          await window.DB.log('nfpa25-impairment', tagId + ' issued for ' + asset, info.activeShift + ' SHIFT');
          toast(t('sh_imp_added_toast', { a: asset, s: info.activeShift }), 'warn');
          A.render();
        };
      };
    }
    host.querySelectorAll('[data-imprestore]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.imprestore;
        const list = getImpairmentList();
        const item = list.find((x) => x.id === id);
        A.S.impairmentTags = list.filter((x) => x.id !== id);
        saveImpairmentList();
        await window.DB.log('nfpa25-restore', id + ' (' + (item ? item.asset : '') + ') restored to service', info.activeShift + ' SHIFT');
        toast(t('sh_imp_restored_toast', { a: item ? item.asset : id }), 'ok');
        A.render();
      };
    });

    /* Scorecard filter button */
    host.querySelectorAll('[data-filtershift]').forEach((b) => {
      b.onclick = () => {
        A.S.shiftVaultFilter = b.dataset.filtershift;
        A.render();
      };
    });

    /* Existing event bindings for #/shifts */
    const regBtn = $('#shAutoRegNowBtn');
    if(regBtn && !A.can('personnel')) regBtn.disabled=true;
    if(regBtn && A.can('personnel')) {
      regBtn.onclick = async () => {
        if (computeShiftAt(Date.now()).shiftCode!==info.shiftCode) return A.render();
        if (allReports.some(r=>r.shiftCode===info.shiftCode && r.signed)) return toast(isAr?'تقرير الفترة موقّع ومحفوظ':'Signed handover already archived','info');
        await registerShiftDossier(info, 'manual-trigger');
        toast(t('sh_auto_reg_toast', { s: info.activeShift, p: info.hoursStr }), 'ok');
        A.render();
      };
    }
    const ovSel = $('#shOverrideSelect');
    if(ovSel && !A.can('personnel')) ovSel.disabled=true;
    if(ovSel && A.can('personnel')) {
      ovSel.onchange = () => {
        lsSet('station650.shiftOverride', ovSel.value);
        const updated = computeShiftAt(Date.now());
        lsSet('station650.activeShiftSnapshot', JSON.stringify(updated));

        updateHeaderShiftBadge();
        A.render();
      };
    }

    const vf = $('#shVaultFilter');
    if (vf) {
      vf.onchange = () => { A.S.shiftVaultFilter = vf.value; A.render(); };
    }

    host.querySelectorAll('[data-openshiftrep]').forEach((b) => {
      b.onclick = async () => {
        const rep = await window.DB.get('reports', b.dataset.openshiftrep);
        if (rep) {
          A.S.repDraft = Object.assign({ saved: true }, rep);
          location.hash = '#/reports';
          A.render();
        }
      };
    });

  };

  /* Hook into app render & 1-second clock to update top header shift badge and check 06:00/18:00 auto-registration */
  A.hooks.push(() => {
    installDbShiftStamping();
    setTimeout(updateHeaderShiftBadge, 30);
  });
  setInterval(() => {
    updateHeaderShiftBadge();
    const cd = $('#shLiveCountdown');
    if (cd) cd.textContent = computeShiftAt(Date.now()).remainHhMmSs;
    checkAutoShiftBoundary();
  }, 1000);
  window.addEventListener('load', () => {
    setTimeout(() => {
      installDbShiftStamping();
      updateHeaderShiftBadge();
      checkAutoShiftBoundary();
    }, 600);
  });
})();
