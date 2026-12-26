/* V6.3. One station directory. Planned assignments and roll calls are separate. */
(() => {
  'use strict';
  const A = window.APP;
  const {esc, t} = A;
  const key = 'station650.staff63';
  const shifts = ['ALPHA','BRAVO','CHARLIE','DELTA'];
  const vehicles = {firetruck:'E-01',rescuetruck:'R-01',hazmattrailer:'HM-TR-01'};
  const seats = ['officer','driver','ff1','ff2'];
  const L = (ar,en) => A.prefs.lang==='ar' ? ar : en;
  const duty = () => ({member:L('فرد','Member'),commander:L('قائد المناوبة','Shift commander'),safety:L('مسؤول السلامة','Safety officer')});
  const attendance = () => ({pending:L('لم يُسجّل','Unconfirmed'),present:L('حاضر','Present'),absent:L('غائب','Absent'),leave:L('إجازة','Leave')});
  const editAllowed = () => A.can('personnel');
  const now = () => A.computeShiftAt(Date.now());
  const clean = v => String(v||'').normalize('NFKC').trim();
  const badge = v => clean(v).toUpperCase().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632));
  const display = p => p.name+' · '+p.badge;
  const status = (p,info) => p.period===info.shiftCode ? p.attendance : 'pending';
  const empty = () => ({people:[],managed:[],revision:0});
  // One commander plus ten fictional people per shift. Period attendance is independent.
  const demoNames = {
    ALPHA:['راشد المنصوري','سالم الكواري','فيصل الهاجري','عمر النعيمي','يوسف السليطي','بدر العتيبي','جاسم الدوسري','سعد الكعبي','ناصر الشمري','علي الغانم','فهد المري'],
    BRAVO:['خالد الأنصاري','محمد البلوشي','طارق العلي','حسن العبيدلي','عبدالله الخالدي','زيد المهندي','إبراهيم الحارثي','وليد المالكي','حمد السعدي','عادل الحمادي','مازن الجابر'],
    CHARLIE:['عبدالعزيز القحطاني','سيف المناعي','أحمد الشيباني','سلمان الرشيدي','أنس الحربي','سلطان البوعينين','هلال المسند','زياد السهلي','عيسى العبدلي','ياسر المطيري','خليل الدرويش'],
    DELTA:['مبارك السويدي','مروان الزهراني','طلال الشامسي','مشعل السبيعي','عبدالرحمن الكندي','أسامة الغامدي','باسم السعد','هيثم الجهني','حاتم اليافعي','نواف العبدالله','ريان البكري']
  };
  const demoSeats = [
    ['commander','commander'],['safety',''],['member','ba'],
    ...['firetruck','rescuetruck'].flatMap(vehicle =>
      seats.map(seat=>['member',seat==='driver'?'driver':'firefighter',vehicle,seat]))
  ];
  const dutyLabel=p=>p.role==='member'&&['ba','firefighter','driver'].includes(p.desk634)
    ? A.desks634.names()[p.desk634] : duty()[p.role];
  function addDemo(data){
    const ids=new Set(data.people.map(p=>p.id)),badges=new Set(data.people.map(p=>p.badge));
    const names=new Set(data.people.map(p=>clean(p.name)));
    let added=0;
    for(const shift of shifts){
      if(!data.managed.includes(shift))data.managed.push(shift);
      const members=data.people.filter(p=>p.shift===shift);
      demoSeats.forEach(([role,desk634,vehicle='',seat=''],index)=>{
        const slot=shift[0]+'-'+String(index).padStart(2,'0');
        if(data.people.some(p=>p.demo636===slot))return;
        if(role==='commander'&&members.some(p=>p.role===role))return;
        if(role==='safety'&&members.some(p=>p.role===role))role='member';
        if(vehicle&&members.some(p=>p.vehicle===vehicle&&p.seat===seat)){
          vehicle='';seat='';
        }
        const base='DEMO-'+slot;
        let code=base,n=1;
        while(badges.has(code)||ids.has('staff-'+code))code=base+'-'+(++n);
        let name=demoNames[shift][index];
        while(names.has(name))name+=' '+code;
        const p={id:'staff-'+code,badge:code,name,shift,role,desk634,vehicle,seat,
          period:'',attendance:'pending',demo636:slot};
        data.people.push(p);members.push(p);ids.add(p.id);badges.add(code);names.add(name);added++;
      });
    }
    data.roster636='loaded';
    return added;
  }
  function demoRoster(mode='init'){
    if(!editAllowed()||(mode!=='init'&&A.prefs.role!=='admin'))return 0;
    const expected=localStorage.getItem(key),data=expected===null?empty():read();
    if(mode==='init'&&data.roster636)return 0;
    let count;
    if(mode==='remove'){
      count=data.people.filter(p=>p.demo636).length;
      data.people=data.people.filter(p=>!p.demo636);
      data.roster636='removed';
    }else count=addDemo(data);
    save(data,expected);
    return count;
  }
  const validDay=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  const validCert=c=>c&&[c.id,c.name,c.issuer,c.ref].every(v=>typeof v==='string'&&v.trim()&&v.length<=120)&&
    validDay(c.issued)&&validDay(c.expires)&&c.expires>c.issued;

  function problem(data) {
    if (!data || !Array.isArray(data.people) || !Array.isArray(data.managed) ||
        !data.managed.every(sh=>shifts.includes(sh)) || !Number.isSafeInteger(data.revision)) return 'format';
    const badges=new Set(), ids=new Set(), positions=new Set(), leaders=new Set();
    for (const p of data.people) {
      if (!p || typeof p.id!=='string' || !p.id || ids.has(p.id) ||
          typeof p.name!=='string' || !clean(p.name) || !/^[A-Z0-9_-]{1,32}$/.test(p.badge) ||
          typeof p.badge!=='string' || !data.managed.includes(p.shift) ||
          !['commander','safety','member'].includes(p.role) ||
          !['present','absent','leave','pending'].includes(p.attendance) ||
          !(p.vehicle==='' && p.seat==='' || Object.hasOwn(vehicles,p.vehicle) && seats.includes(p.seat))) return 'format';
      ids.add(p.id);
      if(p.certs639!==undefined&&(!Array.isArray(p.certs639)||!p.certs639.every(validCert)||
        new Set(p.certs639.map(c=>c.id)).size!==p.certs639.length))return 'format';
      if (badges.has(p.badge)) return 'badge';
      badges.add(p.badge);
      if (p.role!=='member') {
        const role=p.shift+p.role;
        if (leaders.has(role)) return 'leader';
        leaders.add(role);
      }
      if (p.vehicle) {
        const slot=p.shift+p.vehicle+p.seat;
        if (positions.has(slot)) return 'seat';
        positions.add(slot);
      }
    }
    return '';
  }
  function read() {
    const raw=localStorage.getItem(key);
    const data=raw===null ? empty() : JSON.parse(raw);
    // A first login as a driver or firefighter can pick a demo badge before an admin signs in.
    if(raw===null)addDemo(data);
    if (problem(data)) throw Error(L('تعذر قراءة سجل الأفراد','Invalid personnel directory'));
    return data;
  }
  function save(data,expected,permission='personnel') {
    if (!A.can(permission)) throw Error(L('القراءة فقط','Read only'));
    if (localStorage.getItem(key)!==expected) throw Error(L('تغير السجل. أعد فتح الصفحة.','Directory changed. Reopen the page.'));
    const error=problem(data);
    if (error) throw Error({
      badge:L('الرقم الوظيفي مسجل من قبل. عدّل السجل الموجود.','Employee ID already registered. Edit the existing entry.'),
      seat:L('المقعد مشغول في هذه المناوبة.','This seat is occupied on this shift.'),
      leader:L('هذا الدور مخصص لشخص آخر في المناوبة.','This shift role is already assigned.'),
      format:L('تحقق من الاسم والرقم والمقعد. استخدم أحرفاً لاتينية أو أرقاماً للرقم الوظيفي.','Check name, seat and employee ID. Use letters A–Z or digits for the ID.')
    }[error]);
    data.revision++;
    localStorage.setItem(key,JSON.stringify(data));
  }
  function team(info=now(),shift=info.activeShift,data=read()) {
    if (!data.managed.includes(shift)) return null;
    const members=data.people.filter(p=>p.shift===shift);
    const present=members.filter(p=>status(p,info)==='present');
    const assigned=shift===info.activeShift ? present : members;
    const crew={};
    for (const id of Object.keys(vehicles)) {
      crew[id]={};
      for (const seat of seats) {
        const person=assigned.find(p=>p.vehicle===id && p.seat===seat);
        crew[id][seat]=person ? display(person) : '';
      }
    }
    const role=k=>members.filter(p=>p.role===k).map(display).join('');
    const names=id=>Object.values(crew[id]).filter(Boolean).join(' · ');
    return {members,present,crew,roster:{commander:role('commander'),safety:role('safety'),
      engine:names('firetruck'),rescue:names('rescuetruck'),hazmat:names('hazmattrailer')}};
  }
  function rosterMap(legacy,info=now()) {
    const data=read(), result={...legacy};
    shifts.forEach(sh=>{const group=team(info,sh,data);if(group) result[sh]=group.roster;});
    return result;
  }
  function reportRows(info) {
    const group=team(info);
    return group?.members.map(p=>[p.badge,p.name,dutyLabel(p),attendance()[status(p,info)],
      p.vehicle ? vehicles[p.vehicle]+' · '+t('crew_'+p.seat) : '—']) || [];
  }
  const options=(obj,value)=>Object.entries(obj).map(([id,label])=>'<option value="'+esc(id)+'"'+(value===id?' selected':'')+'>'+esc(label)+'</option>').join('');
  const vehicleOptions=()=>({'':L('بدون مركبة','Unassigned'),...vehicles});
  function editor(person,shift,expected,slot={}) {
    const p={...(person || {shift,role:'member',vehicle:'',seat:'',name:'',badge:''}),...slot};
    const label=(name,body)=>'<label class="fl"><span>'+name+'</span>'+body+'</label>';
    const select=(name,choices)=>'<select name="'+name+'">'+options(choices,p[name])+'</select>';
    const m=A.modal('<form id="staffForm"><div class="row between"><h3>'+L('بطاقة فرد','Personnel record')+'</h3><button type="button" class="btn" data-close>×</button></div>'+
      '<div class="fgrid">'+
      label(L('الرقم الوظيفي','Employee ID'),'<input required maxlength="32" dir="ltr" name="badge" value="'+esc(p.badge)+'" '+(person?'readonly':'')+'>')+
      label(L('الاسم الكامل','Full name'),'<input required maxlength="90" name="name" value="'+esc(p.name)+'">')+
      label(L('المناوبة','Shift'),select('shift',Object.fromEntries(shifts.map(sh=>[sh,sh]))))+
      label(L('الدور','Role'),select('role',duty()))+
      (A.prefs.role==='admin'?label(L('لوحة الرقم الوظيفي','Employee workspace'),select('desk634',{'':L('غير محددة','Unassigned'),...A.desks634.names()})):'')+
      label(L('المركبة','Vehicle'),select('vehicle',vehicleOptions()))+
      label(L('المقعد','Seat'),select('seat',{'':'—',...Object.fromEntries(seats.map(k=>[k,t('crew_'+k)]))}))+
      '</div><p class="muted">'+L('تُحفظ التكليفات حسب المناوبة. راجع الأسماء القديمة في صفحة المناوبات وأدخل الرقم الوظيفي لكل فرد.','Assignments are saved by shift. Review legacy names in Shifts and register each employee ID.')+
      '</p><p role="alert" class="staff-error"></p><button class="btn pri" type="submit">'+L('حفظ التكليف','Save assignment')+'</button></form>');
    const f=m.querySelector('form'), fields=f.elements;
    m.querySelector('[data-close]').onclick=A.closeModal;
    const changeVehicle=()=>{
      fields.seat.disabled=!fields.vehicle.value;
      fields.seat.required=!fields.seat.disabled;
      if(fields.seat.disabled) fields.seat.value='';
    };
    fields.vehicle.onchange=changeVehicle;
    changeVehicle();
    f.onsubmit=e=>{
      e.preventDefault();
      try {
        const data=read(), next={...p,id:p.id||window.DB.uid('staff'),name:clean(fields.namedItem('name').value),
          badge:badge(fields.badge.value),shift:fields.shift.value,role:fields.role.value,vehicle:fields.vehicle.value,seat:fields.seat.value};
        if (A.prefs.role==='admin'&&fields.desk634)next.desk634=fields.desk634.value;
        if (!person || next.shift!==person.shift) {next.period='';next.attendance='pending';}
        data.people=data.people.filter(x=>x.id!==next.id).concat(next);
        if (!data.managed.includes(next.shift)) data.managed.push(next.shift);
        save(data,expected);
        A.S.staffShift=next.shift; A.S.staffQuery='';A.S.staffFilter='all';
        A.closeModal(); A.logAct('staff-assignment',next.id+' '+next.shift); A.render();
      } catch(err) {m.querySelector('[role=alert]').textContent=err.message;}
    };
  }
  A.views.personnel=async host=>{
    const expected=localStorage.getItem(key), data=read(), info=now();
    const sh=A.S.staffShift||info.activeShift, current=sh===info.activeShift;
    const group=team(info,sh,data), people=group?.members||[];
    const live=current && editAllowed();
    const demo=people.filter(p=>p.demo636);
    const pending=demo.filter(p=>status(p,info)==='pending');
    const vehicle=p=>p.vehicle ? vehicles[p.vehicle]+' · '+t('crew_'+p.seat) : L('بدون مركبة','Unassigned');
    const stats={all:[L('الأفراد','Personnel'),()=>true],
      ...(current?Object.fromEntries(Object.entries(attendance()).map(([k,label])=>[k,[label,p=>status(p,info)===k]])):{}),
      unassigned:[L('بدون مركبة','Unassigned'),p=>!p.vehicle]};
    if(!Object.hasOwn(stats,A.S.staffFilter))A.S.staffFilter='all';
    function vehicleCard([id,code]){
      const assigned=people.filter(p=>p.vehicle===id);
      const present=assigned.filter(p=>status(p,info)==='present').length;
      return '<article><header><bdi>'+code+'</bdi><small>'+L('مخطط','Planned')+' '+assigned.length+' / '+seats.length+
        (current?' · '+L('حاضر','Present')+' '+present:'')+'</small></header>'+
        seats.map(seat=>{
          const p=assigned.find(x=>x.seat===seat);
          const label=esc(t('crew_'+seat));
          const body='<span>'+label+'</span><b>'+ (p?esc(p.name):L('شاغر','Vacant'))+'</b>'+
            (current&&p?'<small class="'+status(p,info)+'">'+attendance()[status(p,info)]+'</small>':'');
          return editAllowed()?'<button type="button" data-vehicle="'+id+'" data-seat="'+seat+'">'+body+'</button>':'<div>'+body+'</div>';
        }).join('')+'</article>';
    }
    host.innerHTML='<section class="card staff63"><div class="head62"><h2>'+t('n_personnel')+'</h2>'+
      (editAllowed()?'<button class="btn pri" id="staffNew">＋ '+L('إضافة فرد','Add person')+'</button>':'')+'</div>'+
      '<p class="muted">'+L('الفترة الحالية','Current period')+' · <bdi>'+esc(info.shiftCode)+'</bdi> · <a href="#/shifts">'+esc(t('n_shifts'))+'</a></p>'+
      '<div class="switch62">'+shifts.map(s=>'<button data-team="'+s+'" aria-pressed="'+(s===sh)+'">'+s+' · '+data.people.filter(p=>p.shift===s).length+(s===info.activeShift?' ●':'')+'</button>').join('')+'</div>'+
      '<div class="row between wrap"><strong>'+L('قائد المناوبة','Shift commander')+' · '+esc(group?.roster.commander||'—')+'</strong>'+
        (demo.length?'<small class="muted">'+L('سجلات تجريبية','Demo records')+' · '+demo.length+'</small>':'')+
        (live&&pending.length?'<button type="button" class="btn sm" id="roll636">'+L('تأكيد حضور أفراد الديمو','Mark pending demo staff present')+' ('+pending.length+')</button>':'')+'</div>'+
      '<p>'+ (current?L('يتجدد الحضور كل فترة. تظهر أسماء الحاضرين فقط في طاقم المركبات.','Attendance resets each period. Only confirmed personnel appear on vehicles.'):L('جدول مخطّط. يتاح تسجيل الحضور عند بدء المناوبة.','Planned roster. Attendance opens when the shift starts.'))+'</p>'+
      '<div class="crew638">'+Object.entries(vehicles).map(vehicleCard).join('')+'</div>'+
      '<div class="tiles635">'+Object.entries(stats).map(([k,[label,test]])=>'<button type="button" data-stafffilter="'+k+'"><b>'+people.filter(test).length+'</b>'+label+'</button>').join('')+'</div>'+
      '<div class="find635"><input type="search" id="staffSearch" aria-label="'+L('بحث في المناوبة','Search shift')+'" placeholder="'+L('الاسم أو الرقم أو الدور أو المركبة','Name, ID, role or vehicle')+'" value="'+esc(A.S.staffQuery||'')+'">'+
      '<button type="button" class="btn sm" id="staffReset">'+L('إعادة ضبط','Reset')+'</button><output for="staffSearch"></output></div>'+
      '<div id="staffRows"></div></section>';
    const query=host.querySelector('#staffSearch'),rows=host.querySelector('#staffRows');
    function list(){
      const term=badge(query.value);
      A.S.staffQuery=query.value;
      const visible=people.filter(stats[A.S.staffFilter][1]).filter(p=>badge(display(p)+' '+vehicle(p)+' '+dutyLabel(p)).includes(term));
      host.querySelectorAll('[data-stafffilter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stafffilter===A.S.staffFilter)));
      host.querySelector('output[for=staffSearch]').textContent=L('المعروض ','Showing ')+visible.length+L(' من ',' of ')+people.length;
      rows.innerHTML=visible.map(p=>'<article class="staff-row"><div><b>'+esc(p.name)+'</b><small><bdi>'+esc(p.badge)+'</bdi> · '+esc(dutyLabel(p))+'</small></div><span>'+esc(vehicle(p))+'</span>'+
        (live?'<select data-attend="'+esc(p.id)+'" aria-label="'+esc(L('حضور ','Attendance ')+p.name)+'">'+options(attendance(),status(p,info))+'</select>':'<span>'+(current?attendance()[status(p,info)]:'—')+'</span>')+
        (editAllowed()?'<button class="btn sm" data-staffedit="'+esc(p.id)+'">'+L('تعديل','Edit')+'</button>':'')+'</article>').join('')||
        '<p class="muted">'+(people.length?L('لا نتائج','No matches'):L('لا يوجد أفراد مسجلون لهذه المناوبة.','No personnel registered for this shift.'))+'</p>';
    }
    query.oninput=list;list();
    host.querySelectorAll('[data-stafffilter]').forEach(b=>b.onclick=()=>{A.S.staffFilter=b.dataset.stafffilter;list();});
    host.querySelector('#staffReset').onclick=()=>{A.S.staffFilter='all';query.value='';list();query.focus();};
    host.querySelectorAll('[data-team]').forEach(b=>b.onclick=()=>{A.S.staffShift=b.dataset.team;A.S.staffQuery='';A.S.staffFilter='all';A.render();});
    if (!editAllowed()) return;
    if(live&&pending.length)host.querySelector('#roll636').onclick=()=>{
      try{
        const active=now();
        if(active.shiftCode!==info.shiftCode||active.activeShift!==sh)throw Error(L('تغيّرت المناوبة','Shift changed'));
        pending.forEach(p=>{p.period=info.shiftCode;p.attendance='present'});
        save(data,expected);
        A.logAct('staff-demo-attendance',info.shiftCode+' · '+pending.map(p=>p.badge).join(', '));
      }catch(err){A.toast(err.message,'bad')}
      A.render();
    };
    host.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>{
      const {vehicle,seat}=b.dataset,slot={vehicle,seat};
      const assigned=people.find(p=>p.vehicle===vehicle&&p.seat===seat);
      const free=people.filter(p=>!p.vehicle);
      if(assigned||!free.length)return editor(assigned,sh,expected,slot);
      const m=A.modal('<h3>'+vehicles[vehicle]+' · '+esc(t('crew_'+seat))+'</h3>'+
        '<label class="fl">'+L('فرد بدون مركبة','Unassigned person')+'<select id="pick638">'+free.map((p,j)=>'<option value="'+j+'">'+esc(display(p))+'</option>').join('')+'</select></label>'+
        '<div class="mact"><button class="btn" data-cancel638>'+esc(t('cancel'))+'</button><button class="btn" data-new638>'+L('إضافة فرد','Add person')+'</button><button class="btn pri" data-pick638>'+L('مراجعة التكليف','Review assignment')+'</button></div>');
      m.querySelector('[data-cancel638]').onclick=A.closeModal;
      m.querySelector('[data-new638]').onclick=()=>editor(null,sh,expected,slot);
      m.querySelector('[data-pick638]').onclick=()=>editor(free[m.querySelector('#pick638').value],sh,expected,slot);
    });
    host.querySelector('#staffNew').onclick=()=>editor(null,sh,expected);
    rows.onclick=e=>{const id=e.target.dataset.staffedit;if(id) editor(people.find(p=>p.id===id),sh,expected);};
    rows.onchange=e=>{
      const p=people.find(p=>p.id===e.target.dataset.attend);
      if (!p || !live) return;
      try {
        if (info.shiftCode!==now().shiftCode) throw Error(L('تغيّرت المناوبة','Shift changed'));
        p.period=info.shiftCode;p.attendance=e.target.value;
        save(data,expected); A.logAct('staff-attendance',info.shiftCode+' '+p.id+' '+p.attendance);
      } catch(err){A.toast(err.message,'bad');}
      A.render();
    };
  };
  window.addEventListener?.('storage',e=>{
    if (e.key===key && document.querySelector('#modal')?.hidden &&
      ['#/personnel','#/dashboard','#/equipment'].includes(location.hash)) A.render();
  });
  function saveCert(personId,fields,id,revision){
    const expected=localStorage.getItem(key),data=read(),p=data.people.find(r=>r.id===personId);
    if(!p||data.revision!==revision)throw Error(t('err_conflict'));
    const {name,issuer,ref,issued,expires}=fields;
    const cert={name,issuer,ref,issued,expires,id:id||window.DB.uid('cert')};
    if(!validCert(cert)||issued>A.today())throw Error(L('راجع الحقول وتاريخ الإصدار والانتهاء','Check fields, issue and expiry dates'));
    const records=p.certs639||[];
    if(records.some(c=>c.id!==cert.id&&badge(c.ref)===badge(ref)&&badge(c.issuer)===badge(issuer)))
      throw Error(L('رقم الشهادة مسجّل لهذا الفرد والجهة','Duplicate certificate for this person and issuer'));
    p.certs639=records.filter(c=>c.id!==cert.id).concat(cert);
    save(data,expected,'training');
    return cert.id;
  }
  A.staff={team,rosterMap,reportRows,problem,read,saveCert,demoRoster};
})();
