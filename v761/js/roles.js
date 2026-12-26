/* V6.34. Role home screens and an isolated incident exercise. */
(() => {
'use strict';
const A=window.APP,{esc,t,ico}=A;
const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
const roles={
  admin:['مدير النظام','Administrator','set'],chief:['مدير الإدارة','Fire Chief','rep'],
  training:['المدرّب','Instructor','trn'],
  commander:['قائد المناوبة','Shift Commander','people'],equipment:['مسؤول المعدات','Equipment Officer','eq'],
  ba:['مسؤول التنفس','BA Controller','ba'],driver:['سائق الآلية','Driver','fleet'],
  firefighter:['الإطفائي','Firefighter','inc'],readonly:['مشاهدة فقط','Viewer','dash']
};
const names=()=>Object.fromEntries(Object.entries(roles).map(([key,[ar,en]])=>[key,L(ar,en)]));
const areas={
  training:'training simulation',
  chief:'shifts reports incidents fleet training equipment documents ba map',
  commander:'incidents shifts map fleet ba equipment documents reports',
  equipment:'equipment fleet ba map documents reports',
  ba:'ba incidents map equipment shifts',
  driver:'fleet equipment shifts incidents map reports',
  firefighter:'incidents map equipment shifts ba',
  readonly:'map incidents ba reports shifts fleet notices'
};
const visible=id=>A.access635?A.access635.allows(id):id==='dashboard'||!Object.hasOwn(areas,A.prefs.role)||areas[A.prefs.role].split(' ').includes(id);
const badge=v=>String(v||'').trim().normalize('NFKC').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).toUpperCase();
function siteOf(value){
  const raw=String(value||'').trim();
  const stored=A.BA_MAP_PLACES?.find(p=>p.id===raw||p.ar===raw);
  const id=stored&&A.locate626?A.locate626(stored.id):raw.toUpperCase();
  return (window.aerialSites626||[]).find(p=>p.id===id);
}
const exerciseRoles=['commander','firefighter','ba','readonly'];
function activeKey(){
  const incidents=A.cache.incidents.filter(i=>i.status!=='closed');
  const entries=A.cache.ba.filter(b=>!b.actualExit);
  return incidents.length||entries.length?JSON.stringify([incidents,entries].map(rows=>rows.map(r=>[r.id,r.rev,r.updatedAt,r.mayday]))):'';
}
const link=(to,label,primary=false)=>'<a class="btn '+(primary?'pri':'')+'" href="#/'+esc(to)+'">'+esc(label)+'</a>';
const action=(cmd,label,primary=false)=>'<button type="button" class="btn '+(primary?'pri':'')+'" data-desk="'+cmd+'">'+esc(label)+'</button>';
function staffPicker(input){
  if(!input||input.list)return;
  const people=A.staff.team()?.present||[];
  if(!people.length)return;
  const list=document.createElement('datalist');list.id='members634'+input.id;
  for(const p of people)list.append(new Option(p.name,p.name+' · '+p.badge));
  input.setAttribute('list',list.id);input.after(list);
}
function sample(){
  const state=A.S.drill634??={start:Date.now()-444000,exits:{},entries:{}};
  const people=[L('يوسف','Yusuf'),L('علي','Ali')].map((name,j)=>({
    id:'sim'+j,name,badge:j?'FF-031':'FF-025',face:j?'ali634':'yusuf634',unit:j?'R-01':'E-01',
    setId:'BA-0'+(j+1),cylinderCode:'CY-01'+(j+2),team:'BA-01',pressure:j?290:280,
    entry:state.entries[j]||state.start,actualExit:state.exits[j],location:'TK-02',xy:j?[400,320]:[400,212],warn:[],index:j
  }));
  if(state.report&&siteOf(state.report.site))Object.assign(people[0],{xy:point(siteOf(state.report.site)),location:state.report.site,updatedAt:state.report.at});
  const units=people.map((p,j)=>({code:p.unit,name:j?L('إنقاذ','Rescue'):L('إطفاء','Fire engine'),crew:[p]}));
  return {demo:true,people,incident:{no:'DEMO-633',type:'gas',status:'onscene',location:'TK-02',command626:{units,ba:people}},self:A.prefs.role==='firefighter'?people[0]:null};
}
function snapshot(baRows,forced){
  const sessions=A.cache.incidents.filter(i=>i.status!=='closed');
  const all=baRows.filter(x=>x.inside).sort((a,b)=>Number(!!b.r.mayday)-Number(!!a.r.mayday)||b.warn.length-a.warn.length);
  const directory=A.staff.read().people;
  const profile=directory.find(p=>p.id===A.prefs.person634);
  if(A.S.preview634&&A.S.preview634!==activeKey())A.S.preview634='';
  if(!forced&&!profile&&exerciseRoles.includes(A.prefs.role)){
    if(A.S.preview634)return {...sample(),temporary:true};
    if(!sessions.length&&!all.length&&A.prefs.exercise634)return sample();
  }
  const role=A.prefs.role,own=['firefighter','driver'].includes(role);
  const byBadge=new Map(directory.map(x=>[x.badge,x]));
  const links=new Map();
  for(const i of sessions)for(const b of A.ic626.team(i).ba)links.set(b.id,i);
  const people=all.map(({r,warn})=>{
    const p=byBadge.get(badge(String(r.wearer||'').split(' · ').pop()));
    const linked=links.get(r.id);
    const unit=p&&linked&&A.ic626.team(linked).units.find(u=>u.crew.some(m=>m.badge===p.badge));
    return {...r,name:p?.name||r.wearer,badge:p?.badge,unit:unit?.code,warn,linked:linked?.id};
  });
  const assigned=own?sessions.filter(i=>profile&&(A.ic626.team(i).units.some(u=>u.crew.some(m=>m.badge===profile.badge))||
    people.some(p=>p.linked===i.id&&p.badge===profile.badge))):sessions;
  const incident=forced||assigned.find(i=>i.id===A.S.case634)||assigned[0];
  const team=incident?A.ic626.team(incident):{units:[],ba:[]};
  const participants=people.filter(p=>p.linked===incident?.id&&incident);
  for(const u of team.units)for(const p of u.crew){
    if(p.badge&&participants.some(b=>b.badge===p.badge))continue;
    const last=p.report634;
    const superseded=last&&team.ba.some(b=>{
      const current=A.cache.ba.find(r=>r.id===b.id)||b;
      return badge(String(current.wearer||'').split(' · ').pop())===p.badge&&new Date(current.actualExit||current.entry).getTime()>=last.at;
    });
    const manual=last&&!superseded&&siteOf(last.site);
    participants.push({name:byBadge.get(p.badge)?.name||p.name,badge:p.badge,unit:u.code,location:manual?.id||'',updatedAt:manual?last.at:null,manual:!!manual,warn:[]});
  }
  const self=role==='firefighter'&&profile&&(incident?participants:people).find(p=>p.badge===profile.badge);
  return {profile,incident,people,participants,self,assigned,forced:!!forced};
}
function point(site){
  const [x,y,w,h]=site?.box||[];
  return w?[x+w/2,y+h/2]:null;
}
function reportForm(data){
  const {self,incident,demo}=data;
  if(!incident||!self||self.actualExit||(!demo&&(self.entry||!self.unit))||!A.can('incidents:timeline'))return '';
  const options=(window.aerialSites626||[]).filter(s=>point(s)).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.id+' · '+L(s.a,s.b))+'</option>').join('');
  return '<form class="report634"><label>'+L('تحديد موقعي يدويًا','Report my location manually')+(demo?' · DEMO':'')+
    '<select required name="site"><option value="">'+L('اختر موقعًا على الخريطة','Select a mapped site')+'</option>'+options+
    (self.manual||demo&&self.updatedAt?'<option value="clear">'+L('إلغاء التحديد اليدوي','Clear manual report')+'</option>':'')+'</select></label>'+
    '<button class="btn" disabled>'+L('تأكيد','Confirm')+'</button><small role="alert"></small></form>';
}
function bindReport(host,data){
  const form=host.querySelector('.report634');
  if(!form)return;
  const {demo,incident,profile,self}=data,button=form.querySelector('button'),select=form.elements.site;
  const preview=host.querySelector('.thumb634');
  select.onchange=()=>{
    preview.querySelector('.preview634')?.remove();
    button.disabled=!select.value;
    const xy=point(siteOf(select.value));
    if(xy)preview.insertAdjacentHTML('beforeend','<i class="preview634" style="left:'+xy[0]/15.36+'%;top:'+xy[1]/8.64+'%">'+esc(select.value)+'</i>');
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    if(button.disabled||A.prefs.role!=='firefighter'||!A.can('incidents:timeline'))return;
    const site=siteOf(select.value)?.id;
    if(!site&&select.value!=='clear')return;
    const at=Date.now(),report=site?{site,at}:null;
    if(demo){A.S.drill634.report=report;A.render();return}
    button.disabled=true;
    try{
      const current=await window.DB.get('incidents',incident.id);
      const person=current&&A.ic626.team(current).units.find(u=>u.code===self.unit)?.crew.find(p=>p.badge===profile.badge);
      if(!form.isConnected||!person||current.rev!==incident.rev||current.status==='closed'||profile.id!==A.prefs.person634||
          !A.staff.read().people.some(p=>p.id===profile.id&&p.badge===profile.badge&&p.desk634==='firefighter'))throw Error(t('err_conflict'));
      if(report)person.report634=report;else delete person.report634;
      const note=site?L('تحديد موقع يدوي','Manual location report')+' · '+site:L('إلغاء تحديد الموقع اليدوي','Manual location cleared');
      current.timeline=[...(current.timeline||[]),{at,who:profile.name+' · '+profile.badge,what:'note',note}];
      await window.DB.put('incidents',current);
      await A.logAct('personnel-location',current.no+' · '+profile.badge+' · '+note);
      await A.refresh();
      A.toast(t('saved'),'ok');
    }catch(err){form.querySelector('[role=alert]').textContent=err.message;button.disabled=false}
  };
}
function photo(p){
  return '<span class="member634 '+(p?.face?'art634 '+p.face:'')+'">'+(p?.face?'':ico('people'))+'</span>';
}
function personButton(p,j,active){
  return '<button class="person634" data-person634="'+j+'" aria-pressed="'+(p===active)+'">'+photo(p)+
    '<span><strong>'+esc(p.name)+'</strong><small>'+esc([p.badge,p.unit,p.setId].filter(Boolean).join(' · '))+'</small></span>'+
    '<span class="log634">'+(p.warn.length?'<em class="danger634">'+esc(p.warn.map(w=>w==='mayday'?'MAYDAY':t('ba_w_'+w)).join(' · '))+'</em>':'')+
    (p.entry?'<small>'+L('دخول','Entry')+' · '+esc(A.fmtDate(p.entry,true).split(' ').slice(1).join(' '))+'</small>':'')+
    (p.actualExit?L('خرج','Exited'):p.entry?'<bdi data-clock634="'+esc(new Date(p.entry).getTime())+'"></bdi>':esc(p.unit||''))+'</span></button>';
}
function clock(){
  for(const el of document.querySelectorAll('[data-exit647]')){
    const delta=Date.parse(el.dataset.exit647)-Date.now();
    const sec=Math.ceil(Math.abs(delta)/1000);
    el.classList.toggle('txt-crit',delta<=0);
    el.textContent=!Number.isFinite(delta)?L('غير محدد','Not set'):(delta<=0?L('تأخر ','Overdue '):'')+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
  }
  for(const el of document.querySelectorAll('[data-clock634]')){
    let s=Math.floor((Date.now()-Number(el.dataset.clock634))/1000);
    el.textContent=s>=0?[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':'):'—';
  }
}
function mapThumb(data){
  const xy=point(siteOf(data.incident?.location));
  const own=data.self&&!data.self.actualExit&&(data.self.xy||point(siteOf(data.self.location)));
  const overlap=own&&xy&&Math.abs(own[0]-xy[0])<240&&Math.abs(own[1]-xy[1])<170;
  return '<button class="thumb634" data-desk="map" aria-label="'+L('توسيع الخريطة','Expand map')+'"><img src="'+esc(A.plan616)+'" alt="">'+
    (xy?'<b style="left:'+xy[0]/15.36+'%;top:'+xy[1]/8.64+'%">'+esc(siteOf(data.incident.location).id)+'</b>':'')+
    (data.demo?'<i style="left:41%;top:65%">FS-01</i>':'')+
    (own?'<span style="left:'+own[0]/15.36+'%;top:'+own[1]/8.64+'%;margin-top:'+(overlap?(own[1]>650?-28:28):0)+'px">'+L('موقعي','My location')+'</span>':'')+'<strong>⛶</strong></button>';
}
function peopleMap(data,selected,host){
  if(A.access635&&!A.access635.allows('map'))return;
  if(!data.demo&&!data.forced&&A.prefs.role==='ba'){
    const incident=selected?.linked&&A.cache.incidents.find(i=>i.id===selected.linked);
    data={...data,incident,participants:data.people.filter(p=>p.linked===selected?.linked)};
  }
  let roster=data.participants;
  if(data.demo)roster=data.people;
  else if(!data.incident&&A.prefs.role!=='ba')roster=A.prefs.role==='firefighter'?[data.self].filter(Boolean):data.people;
  const rows=roster.filter(p=>!p.actualExit);
  const site=point(siteOf(data.incident?.location));
  const markup='<section class="locator634"><header><strong>'+L('خريطة البلاغ','Incident map')+' · '+esc(data.incident?.no||'BA')+'</strong><em>'+
   (data.demo?L('محاكاة','DEMO'):L('مواقع مسجّلة · بلا GPS','Recorded sites · No GPS'))+'</em>'+action('close',t('close'))+'</header>'+
   '<div class="view634"><div class="canvas634" dir="ltr"><img draggable="false" src="'+esc(A.plan616)+'" alt="">'+
   (site?'<b class="spot634" style="left:'+site[0]/15.36+'%;top:'+site[1]/8.64+'%">'+esc(siteOf(data.incident.location).id)+'</b>':'')+
   (data.demo?'<small class="post634">FS-01</small><span class="trucks634">E-01　R-01</span>':'')+
   '</div><div class="zoom634">'+action('plus','＋')+action('minus','−')+action('reset','⛶')+'</div></div>'+
   '<footer><select aria-label="'+L('اختيار الفرد','Select person')+'"><option value="">'+L('الأفراد','Personnel')+' · '+rows.length+'</option>'+
   rows.map((p,j)=>'<option value="'+j+'">'+esc(p.name+' · '+(p.badge||p.setId||p.unit))+'</option>').join('')+'</select>'+
   (data.self&&!data.self.actualExit?action('my',L('موقعي','My location')):'')+
   (host||['readonly','ba','firefighter','chief'].includes(A.prefs.role)?'':link('map'+(site?'?site66='+encodeURIComponent(data.incident.location):''),L('خريطة المنشأة','Facility map')))+'</footer><div class="info634" aria-live="polite"></div></section>';
  const m=host||A.modal(markup,'full634');
  if(host)host.innerHTML=markup;
  const view=m.querySelector('.view634'),canvas=m.querySelector('.canvas634'),select=m.querySelector('select'),detail=m.querySelector('.info634');
  let z=1,cx=768,cy=432,drag;
  function draw(){
    const scale=Math.min(view.clientWidth/1536,view.clientHeight/864)*z;
    const bound=(v,max,span)=>Math.min(max-span,Math.max(span,v));
    if(!scale)return;
    cx=bound(cx,1536,Math.min(768,view.clientWidth/(2*scale)));
    cy=bound(cy,864,Math.min(432,view.clientHeight/(2*scale)));
    Object.assign(canvas.style,{width:1536*scale+'px',height:864*scale+'px',left:view.clientWidth/2-cx*scale+'px',top:view.clientHeight/2-cy*scale+'px'});
  }
  const places=rows.map(p=>p.xy||point(siteOf(p.location)));
  function focus(p){
    const j=rows.indexOf(p),loc=places[j];
    select.value=j<0?'':String(j);
    canvas.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.mark===j)));
    if(loc){[cx,cy]=loc;z=Math.max(2.25,Math.min(6,view.clientHeight*1536/(view.clientWidth*864)))}
    else z=1;
    draw();
    detail.innerHTML=p?photo(p)+'<div><strong>'+esc(p.name)+'</strong> · '+esc([p.badge,p.unit,p.setId].filter(Boolean).join(' · '))+
      '<small>'+esc(p.actualExit?L('تم تسجيل الخروج','Exit recorded'):loc?(data.demo?L('موقع تجريبي','Simulated position'):p.manual?L('تحديد يدوي','Manual report'):L('الموقع المسجّل','Recorded site'))+' · '+p.location:L('لا يوجد موقع مرتبط بالخريطة','No mapped position'))+
      (p.updatedAt?' · '+esc(A.fmtDate(p.updatedAt,true)):'')+'</small></div>':'';
  }
  rows.forEach((p,j)=>{
    const xy=places[j];if(!xy)return;
    const index=places.slice(0,j).filter(q=>q&&q[0]===xy[0]&&q[1]===xy[1]).length;
    const b=document.createElement('button');b.type='button';b.dataset.mark=j;
    b.innerHTML=esc(p.name)+'<small>'+esc(p.badge||p.setId||'')+'</small>';
    const incidentSpot=site&&site[0]===xy[0]&&site[1]===xy[1];
    const offset=(incidentSpot?18:-17)+index*43;
    Object.assign(b.style,{left:xy[0]/15.36+'%',top:xy[1]/8.64+'%',marginTop:(xy[1]>610?-offset-42:offset)+'px',transform:xy[0]>1100?'translateX(-100%)':''});
    b.onclick=()=>focus(p);canvas.append(b);
  });
  const observer=new ResizeObserver(()=>view.isConnected?draw():observer.disconnect());observer.observe(view);
  const close=()=>{observer.disconnect();if(host)A.go('dashboard');else A.closeModal()};
  select.onchange=()=>focus(select.value===''?null:rows[+select.value]);
  if(m.querySelector('a'))m.querySelector('a').onclick=close;
  m.querySelectorAll('[data-desk]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.desk;
    if(k==='close')return close();
    if(k==='my')return focus(data.self);
    if(k==='reset')return focus(null);
    z=Math.max(1,Math.min(6,z*(k==='plus'?1.4:1/1.4)));draw();
  });
  view.onpointerdown=e=>{if(e.target.closest('button'))return;view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cy]};
  view.onpointermove=e=>{if(!drag)return;cx=drag[2]-(e.clientX-drag[0])*1536/canvas.clientWidth;cy=drag[3]-(e.clientY-drag[1])*864/canvas.clientHeight;draw()};
  view.onlostpointercapture=()=>{drag=null};
  focus(selected);
}

function incidentPanel(data,role){
  const {incident:i,assigned=[],demo}=data;
  if(!i)return '<article><h2>'+L('لا يوجد بلاغ مسند','No assigned incident')+'</h2>'+link('map',t('n_map'))+
    (A.can('incidents')?'<button class="btn pri" data-act="new" data-k="incidents">'+esc(t('new_incident'))+'</button>':'')+'</article>';
  const target=siteOf(i.location)||siteOf(A.locate626?.(i.location));
  const plans=target?['PIP','PDA'].map(k=>link('map?site66='+encodeURIComponent(target.id)+'&plan='+k,k)).join(''):'';
  const crew=A.ic626.team(i).units;
  return '<article class="incident634">'+(assigned.length>1?'<select aria-label="'+esc(t('n_incidents'))+'" id="case634">'+assigned.map(r=>'<option value="'+esc(r.id)+'" '+(r===i?'selected':'')+'>'+esc(r.no+' · '+r.location)+'</option>').join('')+'</select>':'')+
    '<small>'+esc(i.no)+' · '+esc(t('e_incStatus_'+i.status))+'</small><h2>'+esc(t('e_incType_'+i.type))+' · <bdi>'+esc(i.location)+'</bdi></h2>'+
    (role==='commander'&&i.datetime?'<bdi class="timer647" data-clock634="'+esc(Date.parse(i.datetime))+'"></bdi>':'')+
    (role==='firefighter'?'<small>'+esc([data.self?.team,data.self?.actualExit?L('تم تسجيل الخروج','Exit recorded'):''].filter(Boolean).join(' · '))+'</small>':
    (role==='commander'?'<h3>'+L('الآليات المكلّفة','Assigned vehicles')+' · '+crew.length+'</h3>':'')+
    crew.map(u=>'<div class="unit634">'+ico('fleet')+'<bdi>'+esc(u.code)+'</bdi><span>'+esc(u.name)+'</span></div>').join('')+'<nav>'+plans+'</nav>')+
    (['firefighter','readonly'].includes(role)?(demo?'':action('brief',L('ملخص البلاغ','Incident brief'))):
      demo?action('exercise',L('عرض مراحل البلاغ','Incident walkthrough'),true):action('incident',L('فتح البلاغ','Open incident'),true))+'</article>';
}
function metric(title,value,url){
  return '<a href="#/'+esc(url)+'"><bdi>'+esc(value)+'</bdi>'+esc(title)+'</a>';
}
function baContent(data){
  const {people,demo}=data;
  const selected=people.find(p=>p.id===A.S.focus634)||people[0];
  const linked=selected&&A.cache.incidents.find(i=>i.id===selected.linked);
  const count=people.filter(p=>!p.actualExit).length;
  const pressure=selected?.pressure;
  const equipment=selected?.setAssetId&&A.cache.equipment.find(r=>r.id===selected.setAssetId);
  const photoUrl=A.safePhotoDataUrl(equipment?.photo693);
  return '<div class="summary634"><strong>'+L('بالداخل','Inside')+' · '+count+'</strong><span>'+esc(selected?.team||'BA')+'</span><bdi>'+esc(selected?.location||'—')+'</bdi><bdi>'+esc(demo?'DEMO-633':linked?.no||L('غير مرتبط ببلاغ','Unlinked'))+'</bdi></div>'+
    '<div class="pair634 control634"><article><h2>'+L('متابعة الأفراد','Personnel tracking')+'</h2>'+
    (people.map((p,j)=>personButton(p,j,selected)).join('')||'<p>'+L('لا توجد إدخالات مفتوحة','No open entries')+'</p>')+
    '<nav>'+action('map',L('خريطة الأفراد','Personnel map'))+
    (demo?action('toggle',selected.actualExit?L('دخول تجريبي','Demo entry'):L('خروج تجريبي','Demo exit'),true):
    '')+'</nav>'+
    '<nav>'+link('ba?registry',L('الأجهزة والأسطوانات','Sets & cylinders'))+(demo?action('resetDrill',L('إعادة التمرين','Restart')):'')+'</nav></article>'+
    '<article class="gear634" aria-live="polite"><div>'+(photoUrl?'<img src="'+esc(photoUrl)+'" alt="SCBA">':'<div class="art634 pack634" role="img" aria-label="SCBA"></div><small>'+L('صورة توضيحية','Illustrative image')+'</small>')+'</div>'+
    '<div><h3><bdi>'+esc(selected?.setId||'SCBA')+'</bdi> · <bdi>'+esc(selected?.cylinderCode||'—')+'</bdi></h3><small>'+L('آخر ضغط مسجّل','Last recorded pressure')+'</small>'+
    '<strong dir="ltr">'+(pressure==null||pressure===''?'—':esc(pressure)+' bar')+'</strong></div></article></div>';
}
function vehicleList(data){
  const units=A.fleet.list().filter(r=>r.cfg&&(!data.profile||r.cfg.id===data.profile.vehicle));
  if(!units.length)return '<article>'+L('لم تُسند إليك آلية. راجع قائد المناوبة.','No vehicle assigned. Contact your shift commander.')+'</article>';
  return '<div class="vehicles634">'+units.map(r=>{
    const p=r.progress;
    return '<article><div class="truck634">'+A.fleet.illustration(r)+'</div><h3>'+esc(r.cfg.code+' · '+L(r.cfg.nameAr,r.cfg.nameEn))+'</h3>'+
      '<p>'+esc(r.asset?.location||L('نموذج فحص','Checklist'))+'</p><progress value="'+p.count+'" max="'+p.total+'"></progress><small>'+L('بنود الفحص','Check items')+' · '+p.count+' / '+p.total+'</small>'+
      link('equipment?'+r.cfg.id,L('فتح فحص الآلية','Inspect vehicle'),true)+'</article>';
  }).join('')+'</div><nav>'+link('fleet',t('n_fleet'))+link('defects',L('بلاغات الأعطال','Defects'))+link('reports',t('n_reports'))+'</nav>';
}
function home(host,baRows){
  const role=A.prefs.role;
  if(!Object.hasOwn(roles,role)||role==='admin')return false;
  const data=snapshot(baRows),shift=A.computeShiftAt(Date.now()),staff=A.staff.team();
  const {demo,people,incident,profile,self}=data;
  let content='';
  const incidents=metric(L('بلاغات نشطة','Active incidents'),demo?1:A.cache.incidents.filter(r=>r.status!=='closed').length,'incidents');
  const attendance=metric(L('الحضور','Attendance'),staff?staff.present.length+' / '+staff.members.length:'—','personnel?current');
  const fleet=metric(L('الآليات المسجّلة','Registered vehicles'),demo?3:A.fleet.list().filter(r=>r.asset).length,'fleet');
  const inside=metric(L('أفراد التنفس بالداخل','BA inside'),people.filter(p=>!p.actualExit).length,'ba?live');
  const alerts=people.filter(p=>p.warn.length>0&&(role!=='firefighter'||p===self));
  const alarm=alerts.length&&['commander','ba','firefighter','readonly'].includes(role)?'<div class="alarm633" role="alert">'+alerts.map(p=>esc(p.name+' · '+p.warn.map(k=>k==='mayday'?'MAYDAY':t('ba_w_'+k)).join(' · '))).join(' / ')+'</div>':'';
  if(role==='ba'){
    const desk=visible('ba')?'<nav class="desk647">'+link('ba?live',L('لوحة التنفّس','BA board'),true)+
      (A.can('ba')?link('ba?scan',L('مسح للدخول','Scan entry'))+link('ba?exitScan',L('مسح للخروج','Scan exit'))+link('ba?labels',L('ملصقات الباركود','Barcode labels')):'')+'</nav>':'';
    content=desk+baContent(data)
  }
  if(role==='commander'||role==='readonly'){
    const participants=demo?people:data.participants;
    content='<div class="counts634">'+incidents+attendance+fleet+inside+'</div><div class="pair634">'+incidentPanel(data,role)+mapThumb(data)+'</div>'+
    '<nav>'+action('map',L('خريطة الأفراد','Personnel map'))+link('incidents',t('n_incidents'))+link('ba?live',t('n_ba'))+
      (role==='commander'?link('personnel?current',L('توزيع الطاقم','Crew assignments')):link('reports',t('n_reports')))+'</nav>'+
    (participants.length?'<article><h3>'+L('الأفراد في البلاغ','Incident personnel')+'</h3>'+participants.map((p,j)=>personButton(p,j,null)).join('')+'</article>':'');
  }
  if(role==='firefighter'){
    const unit=self?.unit||A.APPARATUS_CONFIGS[profile?.vehicle]?.code;
    const target=profile?.vehicle||A.access635?.vehicles?.()[0]||'firetruck';
    content='<nav class="desk647">'+link('equipment?'+target,L('فحص معدات الآلية','Vehicle equipment check')+' · '+(A.APPARATUS_CONFIGS[target]?.code||target),true)+'</nav><div class="pair634 field634"><div><article class="who634">'+photo(self)+'<div><strong>'+esc(profile?.name||self?.name||names().firefighter)+'</strong><small>'+esc(profile?.badge||self?.badge||L('اختر رقمك الوظيفي لعرض التكليفات','Enter your employee ID for assignments'))+'</small></div><bdi>'+esc(unit||'—')+'</bdi></article>'+
    incidentPanel(data,role)+'</div><div>'+mapThumb(data)+
    (self&&!self.actualExit&&(self.xy||siteOf(self.location))?action('mine',L('أظهر موقعي على الخريطة','Show my location'),true):
     '<button type="button" class="btn" disabled>'+L('لا يوجد موقع مسجّل على الخريطة','No mapped position')+'</button>')+
    reportForm(data)+'</div></div><nav>'+
    (self?.setId?'<div class="kit634"><span class="art634 pack634"></span>'+L('جهازي','My set')+' · '+esc(self.setId)+'</div>':'')+'</nav>';
  }
  if(role==='driver')content=vehicleList(data);
  if(role==='equipment'){
    const items=A.cache.equipment;
    content='<nav class="desk647">'+Object.entries(A.APPARATUS_CONFIGS).map(([id,c])=>link('equipment?'+id,L('فحص معدات ','Inspect ')+c.code)).join('')+'</nav><div class="counts634">'+metric(L('المخزون','Inventory'),items.length,'equipment?inventory')+
      metric(L('فحص مستحق','Due inspections'),items.filter(r=>r.nextInsp&&r.nextInsp<=A.today()).length,'equipment?due')+
      metric(L('مخزون منخفض','Low stock'),items.filter(r=>A.assets.low(r)).length,'equipment?lowStock')+
      metric(L('أوامر مفتوحة','Open orders'),A.assets.orders().filter(r=>r.status!=='done').length,'equipment?orders')+'</div>'+
      '<div class="roleCards634">'+[['inventory','eq',L('المعدات والمخزون','Equipment & stock')],['orders','permit691',L('أوامر الصيانة','Work orders')],['checks635','calendar691',L('الفحوص والإجراءات','Inspections & actions')]].map(([to,icon,label])=>'<a href="#/equipment?'+to+'">'+ico(icon)+esc(label)+'</a>').join('')+'</div>'+
      '<nav>'+link('defects',L('بلاغات الأعطال','Defects'))+link('ba?registry',t('n_ba'))+link('reports',t('n_reports'))+'</nav>';
  }
  if(role==='chief'){
    const split=A.training68.split(A.cache);
    content='<div class="counts634">'+incidents+attendance+fleet+metric(L('إجراءات مفتوحة','Open actions'),split.actions.filter(r=>r.status!=='done').length,'equipment?openActions')+'</div>'+
      '<div class="pair634"><article><h2>'+L('تقارير الإدارة','Management reports')+'</h2><nav>'+link('reports',t('n_reports'),true)+
      '<button class="btn" data-act="supbrief">'+L('إيجاز المشرف','Supervisor brief')+'</button><button class="btn" data-act="handover">'+L('تقرير التسليم','Handover')+'</button></nav><nav>'+link('aar',t('n_aar'))+link('training?sessions',t('n_training'))+'</nav></article>'+mapThumb(data)+'</div>';
  }
  if(role==='training'){
    const sessions=A.cache.training.filter(r=>r.run68);
    content='<div class="counts634">'+metric(L('محاكاة محفوظة','Saved drills'),sessions.length,'training')+
      metric(L('بانتظار التقييم','Awaiting assessment'),sessions.filter(r=>!r.assessments637?.length).length,'training')+'</div>'+
      '<nav>'+link('simulation',L('إدارة التمرين','Run a drill'),true)+link('training',L('التقييم والشهادات','Assessments and certificates'))+'</nav>';
  }
  if(role==='commander')content+='<nav>'+link('shifts',L('جاهزية المناوبة','Shift readiness'))+link('simulation',L('التدريب','Drills'))+link('reports',t('n_reports'))+link('notices',t('n_notices'))+'</nav>';
  if(['ba','equipment','driver'].includes(role))content+='<nav>'+link('records',role==='ba'?L('سجل التنفّس','BA reports'):role==='driver'?L('تقارير الآلية','Vehicle reports'):L('تقارير المعدات','Equipment reports'))+'</nav>';
  const operator=role==='commander'?staff?.roster?.commander:profile?.name;
  host.innerHTML='<section class="role634" data-profile="'+role+'"><header><div><h2>'+names()[role]+'</h2><small>'+esc([operator,shift.activeShift,shift.hoursStr].filter(Boolean).join(' · '))+'</small></div>'+
    (demo?'<em>'+L('محاكاة · DEMO-633','DEMO-633 · Simulation')+'</em>':'')+'</header>'+alarm+
    (data.temporary?'<div class="return634">'+L('معاينة مؤقتة · توجد سجلات نشطة بالمحطة','Temporary preview · Station records are active')+action('station',L('العودة لسجلات المحطة','Return to station data'))+'</div>':
     demo?'<div class="source6340">'+L('محاكاة فقط · روابط السجلات تعرض بيانات المحطة','Simulation only · Record links open station data')+'</div>':'')+content+'</section>';
  if(role==='commander' && A.studio638)A.studio638.command(host,staff,shift,data);
  const select=host.querySelector('#case634');
  bindReport(host,data);
  if(select)select.onchange=()=>{A.S.case634=select.value;A.render()};
  const chosen=people.find(p=>p.id===A.S.focus634)||people[0];
  host.querySelectorAll('[data-person634]').forEach(b=>b.onclick=e=>{
    const p=(role==='ba'||demo?people:data.participants)[+b.dataset.person634];
    if(role==='ba'&&!e.target.closest('.member634')){A.S.focus634=p.id;A.render();return}
    peopleMap(data,p);
  });
  host.querySelectorAll('[data-desk]').forEach(b=>b.onclick=e=>{
    switch(b.dataset.desk){
      case 'brief':{
        if(!incident)return;
        const m=A.modal('<h2>'+esc(incident.no)+'</h2><p>'+esc([t('e_incType_'+incident.type),incident.location,t('e_incStatus_'+incident.status)].join(' · '))+'</p>'+
          [incident.desc,incident.hazards,incident.precautions].filter(Boolean).map(v=>'<p>'+esc(v)+'</p>').join('')+action('close',t('close')));
        m.querySelector('button').onclick=A.closeModal;break;
      }
      case 'incident':e.stopPropagation();A.S.keepInc=true;A.S.openInc=incident.id;A.go('incidents');break;
      case 'exercise':A.ic626.present();break;
      case 'map':if(role==='chief'||!demo&&!incident&&!people.length)A.go('map');else peopleMap(data,role==='ba'?chosen:null);break;
      case 'mine':peopleMap(data,self);break;
      case 'station':A.S.preview634='';A.S.focus634=null;A.render();break;
      case 'resetDrill':delete A.S.drill634;A.render();break;
      case 'toggle':
        if(!demo||!chosen||role!=='ba')return;
        if(chosen.index===0)delete A.S.drill634.report;
        if(chosen.actualExit){delete A.S.drill634.exits[chosen.index];A.S.drill634.entries[chosen.index]=Date.now()}
        else A.S.drill634.exits[chosen.index]=Date.now();
        A.render();break;
    }
  });
  clock();
  return true;
}
const incidentMap=(incident,baRows)=>peopleMap(snapshot(baRows,incident));
function mapPage(host,rows){
  const data=snapshot(rows),target=new URLSearchParams(location.hash.split('?')[1]).get('ba');
  peopleMap(data,A.prefs.role==='ba'?(data.people.find(p=>p.id===target)||data.people[0]):data.self,host);
}
A.desks634={roles,home,clock,staffPicker,names,visible,incidentMap,activeKey,mapPage};
})();
