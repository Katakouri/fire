// Fictional exercise budgets. No station inventory, personnel or SCBA records are accessed.
(()=>{
'use strict';
const A=window.APP,L=(ar,en)=>A.S.lang==='ar'?ar:en;
const capacity={attack:100,rescue:100,water:1800,foam:90};
const names=()=>({attack:L('هواء التدخل','Attack air'),rescue:L('هواء الإنقاذ','Rescue air'),water:L('الماء','Water'),foam:L('مركّز الرغوة','Foam concentrate')});
const units=k=>['water','foam'].includes(k)?L(' ل',' L'):'%';
const phases=()=>({idle:L('جاهز','Ready'),out:L('يتقدم','Advancing'),carry:L('نقل الدمية','Carrying dummy'),back:L('عودة','Returning'),done:L('تم الإخلاء','Evacuated')});
function initial(){
  return {rit:[],left:{...capacity},used:{attack:0,rescue:0,water:0,foam:0},phase:'idle',distance:0,refills:0};
}
function describe(c){
  return L('الإنقاذ','Rescue')+' · '+phases()[c.phase]+' | '+L('استهلاك تدريبي','Exercise usage')+' · '+
    Object.entries(names()).map(([k,v])=>v+' '+c.used[k]+units(k)).join(' · ')+
    ' · '+L('مرات التزويد','Resupplies')+' '+c.refills+(c.rit?.length?' | '+c.rit.map(ritSummary).join(' | '):'');
}
const line=r=>r.order==='water'||r.order==='foam';
const away=c=>['out','carry','back'].includes(c.phase);
const empty=r=>line(r)&&(!r.crew.left.attack||!r.crew.left.water||(r.order==='foam'&&!r.crew.left.foam));
const ready=(s,d)=>s.on&&!s.paused&&!s.saved68&&!d.held&&d.state!=='blocked'&&d.arrived>0;
function record(s,k,msg,log){
  s.response640.events.push({action:k,time:s.vt,accepted:true});
  log?.(msg);
}
// Synthetic firefighter and RIT. No notifications, dispatches or personnel records leave the drill.
const ritTitles=()=>({mayday:L('نداء MAYDAY','MAYDAY'),lost:L('فقدان الاتصال','Radio contact lost')});
const ritPhase=()=>({
  alert:L('بانتظار الإقرار','Awaiting acknowledgment'),
  ack:L('بانتظار إرسال الفريق','Awaiting dispatch'),
  search:L('الفريق يبحث عن الفرد','RIT searching'),
  carry:L('عُثر على الفرد · جارٍ الإخلاء','Located · Evacuating'),
  returned:L('عاد الفريق · تحقق من وصول الفرد','Team returned · Verify accountability'),
  closed:L('تأكد وصول الفرد','Accounted for')
});
const sec=n=>n==null?'—':n+L(' ث',' s');
function ritSummary(e){
  const verdict=e.dispatch==null?L('لم يُرسل','Not dispatched'):e.dispatch<=e.goal?L('ضمن الهدف','Within target'):L('تجاوز الهدف','Over target');
  return [ritTitles()[e.kind]+' · '+e.id,ritPhase()[e.phase],
    L('الإقرار','Acknowledgment')+' '+sec(e.ack),
    L('الإرسال','Dispatch')+' '+sec(e.dispatch)+' / '+sec(e.goal)+' · '+verdict,
    L('العودة','Return')+' '+sec(e.returned),
    L('تأكيد الوصول','Accountability')+' '+sec(e.closed)].join(' · ');
}
function ritAction(s,d,k,log,goal=30){
  const list=s.response640?.crew?.rit;
  if(!list||!ready(s,d))return;
  let e=list.at(-1);
  if(k==='mayday'||k==='lost'){
    if((e&&e.phase!=='closed')||list.some(x=>x.kind===k))return;
    const unit=d.units.find(p=>p[3]);
    if(!unit)return;
    e={kind:k,id:k==='lost'?'F-02':'F-01',phase:'alert',start:s.vt,goal:[15,30,60].includes(goal)?goal:30,
      origin:unit.slice(0,2),travel:0,ack:null,dispatch:null,returned:null,closed:null};
    list.push(e);
  }else if(k==='ack'&&e?.phase==='alert'){
    e.ack=s.vt-e.start;e.phase='ack';
  }else if(k==='dispatch'&&e?.phase==='ack'){
    e.dispatch=s.vt-e.start;e.phase='search';
  }else if(k==='close'&&e?.phase==='returned'){
    e.closed=s.vt-e.start;e.phase='closed';
  }else return;
  record(s,'rit-'+k,ritTitles()[e.kind]+' · '+e.id+' · '+ritPhase()[e.phase],log);
}
function advanceRit(s,dt,log){
  const e=s.response640.crew.rit?.at(-1);
  if(!e||!['search','carry'].includes(e.phase))return;
  e.travel=Math.min(40,e.travel+dt);
  if(e.phase==='search'&&e.travel>=20){
    e.phase='carry';e.located=s.vt-e.start;
    record(s,'rit-found',e.id+' · '+ritPhase().carry,log);
  }
  if(e.travel===40){
    e.phase='returned';e.returned=s.vt-e.start;
    record(s,'rit-return',e.id+' · '+ritPhase().returned,log);
  }
}
function ritPanel(box,s,read,log){
  const panel=document.createElement('section');
  panel.className='rit642';panel.hidden=true;
  box.querySelector('.read639').after(panel);
  const buttons={...ritTitles(),ack:L('تأكيد استلام البلاغ','Acknowledge'),dispatch:L('إرسال فريق التدخل السريع','Dispatch RIT'),close:L('تأكيد وصول الفرد','Confirm accountability')};
  panel.innerHTML='<div class="row642"><strong></strong><output></output></div><p role="status"></p><div class="row642">'+
    '<span>'+L('هدف الإرسال','Dispatch target')+' <select aria-label="'+L('هدف الإرسال بالثواني','Dispatch target in seconds')+'">'+
    [15,30,60].map(n=>'<option value="'+n+'" '+(n===30?'selected':'')+'>'+sec(n)+'</option>').join('')+'</select></span>'+
    Object.entries(buttons).map(([k,v])=>'<button type="button" class="btn sm" data-rit="'+k+'">'+v+'</button>').join('')+'</div>';
  const q=k=>panel.querySelector(k);
  panel.onclick=ev=>{
    const k=ev.target.closest('button')?.dataset.rit;
    if(k){
      ritAction(s,read(),k,log,+q('select').value);
      if(k==='dispatch')box.querySelector('.screen639').scrollIntoView({block:'center'});
    }
  };
  let last='';
  return d=>{
    const list=s.response640?.crew?.rit;
    panel.hidden=!s.on||!list;
    if(panel.hidden)return;
    const e=list.at(-1),active=e&&e.phase!=='closed',available=ready(s,d);
    const key=[e?.phase,e?.kind,active?s.vt:0,available,d.held,s.paused].join('/');
    if(last===key)return;
    last=key;
    panel.dataset.phase=e?.phase||'idle';
    q('strong').textContent=L('تدريب','DRILL')+' · '+(e?ritTitles()[e.kind]+' · '+e.id:L('سلامة الأفراد','Firefighter safety'));
    q('output').textContent=active?'T+ '+sec(s.vt-e.start):'';
    const info=s.paused?L('التمرين متوقف','Paused'):!available?L('بانتظار وصول آلية وإتاحة المسار','Waiting for arrival and open route'):
      !e?L('فريق تدخل سريع افتراضي · الزمن حسب ساعة التمرين','Simulated RIT · Exercise clock'):
      active?ritPhase()[e.phase]+' · '+L('هدف الإرسال ','Dispatch target ')+sec(e.goal)+(e.dispatch!=null?' · '+L('أُرسل خلال ','Dispatched in ')+sec(e.dispatch):''):
      ritSummary(e);
    if(q('p').textContent!==info)q('p').textContent=info;
    q('span').hidden=!!active||list.length===2;
    const next={alert:'ack',ack:'dispatch',returned:'close'}[e?.phase];
    for(const b of panel.querySelectorAll('button')){
      const k=b.dataset.rit;
      b.hidden=active?k!==next:!['lost','mayday'].includes(k)||list.some(item=>item.kind===k);
      b.disabled=!available;
    }
  };
}
function ritRoute(e,project){
  const [a,b]=project(e.origin);
  return [a,b,a>900?-118:118,b<360?83:-83];
}
function drawRit(ctx,e,project,time,travel){
  if(!e||e.phase==='closed')return;
  const [a,b,dx,dy]=ritRoute(e,project);
  const f=Math.min(travel,40-travel)/20;
  const px=a+dx*f,py=b+dy*f,found=e.travel>=20;
  const x=found?px:a+dx,y=found?py:b+dy;
  ctx.save();
  ctx.lineWidth=4;ctx.strokeStyle='#ffb7c5';ctx.setLineDash([7,7]);
  ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+dx,b+dy);ctx.stroke();ctx.setLineDash([]);
  const lost=e.kind==='lost'&&!found;
  ctx.strokeStyle=lost?'#ffbf45':'#ff576b';
  ctx.fillStyle=lost?'#ffbf4526':'#ff284345';
  ctx.beginPath();ctx.arc(x,y,(lost?39:26)+3*Math.sin(time*4),0,Math.PI*2);ctx.fill();ctx.stroke();
  if(!lost)person(ctx,x,y,0,'#ff6574',0);
  if(e.dispatch!=null){
    const angle=Math.atan2(dy,dx)+(found?Math.PI:0);
    for(const side of [-1,1])person(ctx,px+side*11,py+side*17,angle,'#cfacff',e.travel===40?0:4*Math.sin(time*9)*side);
  }
  const tag=lost?e.id+' ?':e.id;
  const labelY=y<70?y+54:y-49;
  ctx.fillStyle='#250e1c';ctx.fillRect(x-47,labelY-18,94,32);
  ctx.fillStyle='#fff';ctx.font='bold 22px Arial';ctx.textAlign='center';ctx.fillText(tag,x,labelY+6);
  ctx.restore();
}
function command(s,d,k,log){
  const r=s.response640,c=r?.crew;
  if(!c||!ready(s,d))return;
  if(k==='deploy'&&c.phase==='idle'&&c.left.rescue>=40&&(line(r)||(r.order==='hold'&&r.confirmed))){
    c.phase='out';record(s,k,L('انتشار فريق الإنقاذ','Rescue team deployed'),log);
  }else if(k==='recall'&&c.phase==='out'){
    c.phase=c.distance?'back':'idle';record(s,k,L('استدعاء فريق الإنقاذ','Rescue team recalled'),log);
  }else if(k==='refill'&&!away(c)&&(empty(r)||c.left.rescue<40||(!r.order&&Object.keys(capacity).some(key=>c.left[key]===0)))){
    c.left={...capacity};c.refills++;
    record(s,k,L('إعادة تزويد تدريبية','Exercise resupply'),log);
  }
}
function advance(s,d,dt,log){
  const r=s.response640,c=r?.crew;
  if(!c||!ready(s,d))return;
  advanceRit(s,dt,log);
  function use(k,n){c.left[k]-=n;c.used[k]+=n}
  if(r.order&&!r.confirmed){
    if(!line(r))r.seconds+=dt;
    else if(!empty(r)){
      const foam=r.order==='foam',n=Math.min(dt,c.left.attack,Math.floor(c.left.water/15),foam?c.left.foam:Infinity);
      r.seconds+=n;
      use('attack',n);use('water',15*n);
      if(foam)use('foam',n);
      if(empty(r))record(s,'empty',L('نفد رصيد التدخل التدريبي','Attack exercise supply exhausted'),log);
    }
  }
  // Split accelerated ticks at phase boundaries. Do not charge air after the return.
  if(c.phase==='out'){
    const n=Math.min(dt,20-c.distance);
    c.distance+=n;dt-=n;use('rescue',n);
    if(c.distance===20){c.phase='carry';record(s,'pickup',L('استلام دمية التدريب','Training dummy collected'),log)}
  }
  if(c.phase==='back'||c.phase==='carry'){
    const n=Math.min(dt,c.distance);
    c.distance-=n;use('rescue',n);
    if(!c.distance){
      c.phase=c.phase==='carry'?'done':'idle';
      record(s,c.phase,c.phase==='done'?L('اكتمل إخلاء الدمية','Dummy evacuated'):L('عاد فريق الإنقاذ','Rescue team returned'),log);
    }
  }
}
function panel(box,s,read,log){
  const updateRit=ritPanel(box,s,read,log);
  const host=document.createElement('section');
  host.className='crew641';host.hidden=true;
  host.innerHTML='<div class="meters641">'+Object.entries(names()).map(([k,v])=>
    '<div data-budget="'+k+'"><span>'+v+'</span><output></output><meter aria-label="'+v+'" min="0" max="'+capacity[k]+'"></meter></div>').join('')+
    '</div><div class="row641"><span></span><button class="btn sm" data-crew="deploy">'+L('إرسال الإنقاذ','Deploy rescue')+'</button>'+
    '<button class="btn sm" data-crew="recall">'+L('استدعاء','Recall')+'</button>'+
    '<button class="btn sm" data-crew="refill">'+L('إعادة التزويد','Resupply')+'</button></div>'+
    '<small>'+L('الأرصدة المتبقية افتراضية للتدريب فقط.','Remaining budgets are fictional training values.')+'</small>';
  box.querySelector('.response640').after(host);
  const screen=box.querySelector('.screen639'),focus=document.createElement('button');
  focus.type='button';focus.className='btn sm zoom641';
  box.querySelector('.read639').append(focus);
  let zoom=false,last='';
  function toggle(){
    screen.classList.toggle('zoomed641',zoom);
    focus.setAttribute('aria-pressed',String(zoom));
    focus.textContent=zoom?L('كامل الموقع','Whole site'):L('تقريب الفرق','Crew view');
  }
  toggle();focus.onclick=()=>{zoom=!zoom;toggle()};
  host.onclick=e=>{const k=e.target.closest('[data-crew]')?.dataset.crew;if(k)command(s,read(),k,log)};
  return (d,project,x,y)=>{
    updateRit(d);
    const r=s.response640,c=r?.crew;
    host.hidden=!s.on||!c;
    focus.hidden=host.hidden;
    if(host.hidden)return;
    const active=ready(s,d);
    const key=[active,r.events.length,r.seconds,c.phase,c.distance,r.order,r.confirmed,d.arrived].join('/');
    if(key===last)return;
    last=key;
    const p=d.units.find(u=>u[3]);
    const [a,b]=p?project(p):[x,y];
    const clamp=(v,size)=>Math.max(size/6,Math.min(size*5/6,v));
    const alert=c.rit?.at(-1),rit=alert&&alert.phase!=='closed';
    const [ox,oy,dx,dy]=rit?ritRoute(alert,project):[a,b,x-a,y-b];
    const cx=ox+dx/2,cy=oy+dy/2;
    screen.style.setProperty('--cx',clamp(cx,1536)/15.36+'%');
    screen.style.setProperty('--cy',clamp(cy,864)/8.64+'%');
    for(const el of host.querySelectorAll('[data-budget]')){
      const k=el.dataset.budget,v=c.left[k];
      el.querySelector('output').textContent=v+units(k);
      el.querySelector('meter').value=v;
      el.classList.toggle('low641',v<=capacity[k]*.25);
    }
    const get=k=>host.querySelector('[data-crew='+k+']');
    get('deploy').hidden=c.phase!=='idle';
    get('deploy').disabled=!active||c.left.rescue<40||!(line(r)||(r.order==='hold'&&r.confirmed));
    get('recall').hidden=c.phase!=='out';get('recall').disabled=!active;
    get('refill').hidden=away(c)||!(empty(r)||c.left.rescue<40||(!r.order&&Object.values(c.left).includes(0)));
    get('refill').disabled=!active;
    const attack=!line(r)||r.confirmed?L('استعداد','Standby'):empty(r)?L('نفد الرصيد','Depleted'):L('منتشر','Deployed');
    host.querySelector('.row641 span').textContent=L('التدخل','Attack')+' · '+attack+'  /  '+L('الإنقاذ','Rescue')+' · '+phases()[c.phase];
  };
}
// Overhead PPE silhouettes with articulated stride, reflective bands and air packs.
function person(ctx,x,y,angle,color,step){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
  circle(0,1,10,'#00101999');
  for(const i of [-1,1]){
    rect(-8+i*step,i*3-2,8,4,'#070e19');
    rect(-4+i*step,i*3-2,3,4,color);
    rect(-2-i*step,i*7-2,10,4,'#111b2a');
    rect(2-i*step,i*7-2,2,4,color);
  }
  rect(-7,-6,14,12,'#172a42');rect(-5,-6,3,12,color);
  rect(-8,-3,10,6,'#a8bcc5');rect(-6,-3,2,6,'#3b4a55');
  circle(4,0,7,'#071523');circle(4,0,5.8,color);rect(7,-4,2,8,'#263646');rect(2,-4,1.5,8,'white');
  ctx.restore();
}
// All values below belong to the exercise clock. Never read operational BA records.
function badges(ctx,people,w,h,scale=1,occupied=null){
  if(!people.length)return;
  ctx.save();
  const s=Math.min(scale,w/(people.length*76));
  ctx.scale(s,s);
  const group=people.slice().sort((a,b)=>a.x-b.x);
  const mid=group.reduce((v,p)=>v+p.x,0)/group.length/s;
  const left=Math.max(0,Math.min(w/s-group.length*76,mid-group.length*38));
  const top=Math.min(...group.map(p=>p.y))/s,bottom=Math.max(...group.map(p=>p.y))/s;
  const y=top>=68?top-65:Math.min(h/s-38,bottom+26);
  if(occupied)occupied.push([left*s,y*s,(left+group.length*76)*s,(y+36)*s]);
  ctx.direction='ltr';ctx.textAlign='left';
  group.forEach(({x,y:py,id,value,fraction},i)=>{
    const a=left+76*i+2,color=fraction<=.25?'#ffc15e':'#65f5df';
    ctx.strokeStyle='#efffff';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(x/s,py/s+(y>py/s?12:-12));ctx.lineTo(a+36,y+(y>py/s?0:36));ctx.stroke();
    ctx.fillStyle='#051725';ctx.fillRect(a,y,72,36);
    ctx.strokeStyle=color;ctx.strokeRect(a,y,72,36);
    ctx.fillStyle=color;ctx.fillRect(a+8,y+5,5,3);ctx.strokeRect(a+5,y+9,11,22);
    ctx.fillRect(a+7,y+29-18*fraction,7,18*fraction);
    ctx.font='bold 10px Arial';ctx.fillText('BA'+id+' SIM',a+20,y+13);
    ctx.fillStyle='white';ctx.font='bold 15px monospace';ctx.fillText(value,a+20,y+30);
  });
  ctx.restore();
}
// Local screen offsets and fictional timer budgets. Rebuild from the playhead for seeking.
function motion655(vehicle,events,time){
  const crew=['A1','A2','B1','B2'].map((id,i)=>{
    const home=[i<2?24:-32,i%2?26:-26];
    return {id,home,from:home,to:home,start:0,duration:0,budget:[60,57,58,59][i],used:0,on:null};
  });
  function position(p,t){
    const f=p.duration?Math.min(1,Math.max(0,(t-p.start)/p.duration)):1;
    return p.from.map((n,i)=>n+(p.to[i]-n)*f*f*(3-2*f));
  }
  function move(p,to,t,duration){
    p.from=position(p,t);p.to=to;p.start=t;p.duration=duration;
  }
  let casualty=null;
  for(const e of Array.isArray(events)?events:[]){
    if(e?.vehicle!==vehicle||!Number.isFinite(e.time)||e.time>time)continue;
    const t=e.time;
    if(e.key==='enter'){
      crew.slice(0,2).forEach((p,i)=>{p.on=t;move(p,[86-i*10,i?24:-24],t,3+i*.6)});
    }else if(e.key==='mayday'){
      casualty=crew.slice(0,2).find(p=>p.id===e.member);
      if(casualty)move(casualty,position(casualty,t),t,0);
    }else if(e.key==='rit'&&casualty){
      const [x,y]=position(casualty,t);
      crew.slice(2).forEach((p,i)=>{p.on=t;move(p,[x-28,y+(i?19:-19)],t,3+i*.7)});
    }else if(e.key==='exit'||e.key==='out'){
      crew.forEach((p,i)=>{
        if(p.on===null)return;
        p.used+=t-p.on;p.on=null;move(p,p.home,t,2+i*.25);
      });
      casualty=null;
    }
  }
  return crew.map(p=>{
    const left=Math.max(0,Math.ceil(p.budget-p.used-(p.on===null?0:time-p.on)));
    const [x,y]=position(p,time);
    return {id:p.id,x,y,left,budget:p.budget,heading:Math.atan2(p.to[1]-p.from[1],p.to[0]-p.from[0]),active:p.on!==null,moving:time<p.start+p.duration,
      value:left===60?'01:00':'00:'+String(left).padStart(2,'0')};
  });
}
function mapLayer(svg){
  const host=svg.parentElement,canvas=host.ownerDocument.createElement('canvas');
  canvas.id='drillCrew';canvas.setAttribute('role','img');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  canvas.hidden=true;host.append(canvas);
  const ctx=canvas.getContext('2d');
  let current;
  const doc=host.ownerDocument,board=doc.createElement('section'),detail=doc.createElement('div');
  board.id='ba653';board.hidden=true;
  board.style.cssText='flex-basis:100%;font:13px system-ui;background:#071d2c;color:#e4ffff;padding:4px;border-inline-start:3px solid #65f5df';
  board.append(detail);
  doc.getElementById('exerciseBar').append(board);
  const buttons=new Map();
  const panel=doc.createElement('section'),members=doc.createElement('span'),actions=doc.createElement('span');
  const status654=doc.createElement('strong'),log=doc.createElement('details'),caption=doc.createElement('summary'),lines=doc.createElement('div');
  panel.id='teams654';status654.style.display='block';status654.setAttribute('role','status');
  log.append(caption,lines);panel.append(status654,members,actions,log);board.append(panel);
  board.style.maxHeight='26vh';board.style.overflow='auto';
  let member='A1';
  const labels654={enter:L('دخول A','A entry'),exit:L('خروج A','A exit'),mayday:'MAYDAY',rit:L('إرسال RIT · B','Deploy RIT · B'),out:L('تأكيد خروج A + B','Confirm A + B out')};
  function control654(parent,key,text,fn){
    const btn=doc.createElement('button');btn.type='button';btn.dataset.step654=key;
    btn.style.cssText='margin:2px;padding:6px;border:1px solid #588391;border-radius:6px;color:white;background:#203d50;cursor:pointer;min-height:32px';
    btn.textContent=text;btn.onclick=fn;parent.append(btn);return btn;
  }
  const roster=['A1','A2','B1','B2'];
  for(const id of roster)control654(members,id,id,()=>{member=id;redraw()});
  for(const [key,title] of Object.entries(labels654)){
    const btn=control654(actions,key,title,()=>{
      if(!current?.write||btn.hidden||btn.disabled)return;
      current.write({vehicle:btn.dataset.vehicle,member:key==='mayday'?member:key==='rit'?'B1+B2':key==='out'?'A1+A2+B1+B2':'A1+A2',key,time:current.time});
      redraw();
    });
    if(key==='mayday')btn.style.background='#b02036';
  }
  const room=doc.createElement('details'),headline=doc.createElement('summary');
  room.id='ic656';headline.style.cssText='cursor:pointer;padding:6px;background:#123748;color:#9ff7ec;font-weight:bold';
  room.append(headline);board.prepend(room);
  function line656(){
    const el=doc.createElement('div');el.style.cssText='white-space:pre-line;padding:4px';room.append(el);return el;
  }
  const overview=line656(),par=line656(),checks=line656(),inventory=line656(),inputs=line656(),notes=line656(),history656=line656();
  const names656={par:'PAR',check:L('تأكيد حضور','Accounted for'),missing:L('غير مؤكد','Unconfirmed'),note:L('قرار','Decision'),water:L('رصيد الماء L','Water balance L'),foam:L('رصيد مركز الرغوة L','Foam concentrate balance L')};
  function write656(key,value,vehicle='IC'){
    if(!current?.write)return;
    current.write({vehicle,member:String(value),time:current.time,key});redraw();
  }
  control654(par,'par656',L('بدء تحقق PAR جديد','New PAR'),()=>write656('par','—'));
  const progress=doc.createElement('span');par.append(progress);
  for(const id of roster){
    control654(checks,'confirm'+id,id+' ✓',()=>write656('check',id,checks.dataset.vehicle));
    control654(checks,'missing'+id,id+' ?',()=>write656('missing',id,checks.dataset.vehicle));
  }
  function input656(parent,key,title){
    const field=doc.createElement('input');field.id=key+'656';field.placeholder=title;field.setAttribute('aria-label',title);
    field.style.cssText='width:145px;max-width:70%;color:white;background:#102737;padding:6px;border:1px solid #628593';
    field.maxLength=160;
    if(key!=='note'){field.type='number';field.min='0';field.step='any'}
    parent.append(field);
    control654(parent,key+'Save',L('حفظ','Save'),()=>{
      if(!field.value.trim()||!field.validity.valid){field.focus();return}
      write656(key,field.value.trim());field.value='';
    });
  }
  input656(inputs,'water',names656.water);input656(inputs,'foam',names656.foam);input656(notes,'note',names656.note);
  const stamp656=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
  function command656(people,states,chosen){
    const events=(Array.isArray(current.events)?current.events:[]).filter(e=>e&&Number.isFinite(e.time)&&e.time<=current.time);
    const answers=new Map(),stock={water:'—',foam:'—'};
    let started=false;
    for(const e of events){
      if(e.key==='par'){started=true;answers.clear()}
      if(started&&['check','missing'].includes(e.key))answers.set(e.vehicle+e.member,e.key);
      if(Object.hasOwn(labels654,e.key))for(const id of roster)answers.delete(e.vehicle+id);
      if(Object.hasOwn(stock,e.key))stock[e.key]=e.member;
    }
    let inside=0,confirmed=0;
    const alerts=[],rows=[];
    for(const pose of current.poses){
      const v=pose[5],p=people.find(x=>x.vehicle===v),team=states.get(v);
      if(!p){rows.push(v+' · '+L('في الطريق','En route'));continue}
      const active=p.individuals.filter(q=>q.active);
      inside+=active.length;
      const pending=[];
      for(const q of p.individuals){
        if(answers.get(v+q.id)==='check')confirmed++;else pending.push(q.id);
        if(q.active&&q.left<=30)alerts.push(v+' '+q.id+' BA '+q.value);
      }
      if(team?.distress)alerts.push('MAYDAY '+v+' '+team.distress);
      rows.push(v+' · A '+(p.individuals[0].active?'IN':'OUT')+' · RIT '+(p.individuals[2].active?'IN':'OUT')+' · BA '+p.value+(started?' · PAR '+(pending.join(' ')||'✓'):''));
    }
    const n=people.length*4;
    const show=(el,str)=>{if(el.textContent!==str)el.textContent=str};
    show(headline,L('قيادة التمرين','Incident command · SIM')+' · '+L('داخل ','IN ')+inside+' · '+L('خارج ','OUT ')+(n-inside)+' · '+L('في الطريق ','En route ')+(current.poses.length*4-n)+(started?' · PAR '+confirmed+'/'+n:'')+(alerts.length?' ⚠ '+alerts.join(' · '):''));
    headline.style.color=alerts.length?'#ffb69e':'#9ff7ec';
    show(overview,rows.join('\n'));
    show(progress,started?chosen.vehicle+' · '+L('الحاضرون المؤكدون من الواصلين ','Confirmed among arrivals ')+confirmed+'/'+n:L('لم يبدأ','Not started'));
    checks.dataset.vehicle=chosen.vehicle;checks.hidden=!started;
    for(const b of checks.children){
      const key=b.dataset.step654;
      b.style.background=answers.get(chosen.vehicle+key.slice(-2))===(key.startsWith('confirm')?'check':'missing')?(key.startsWith('confirm')?'#006458':'#952439'):'#203d50';
    }
    show(inventory,L('رصيد تدريبي يدوي','Manual SIM balance')+' · '+names656.water+' '+stock.water+' · '+names656.foam+' '+stock.foam);
    for(const el of room.querySelectorAll('button,input'))if(el.disabled===!!current.write)el.disabled=!current.write;
    if(room.open)show(history656,events.slice().reverse().map(e=>stamp656(e.time)+' · '+e.vehicle+' · '+(names656[e.key]||labels654[e.key]||'')+' · '+e.member).join('\n'));
  }
  room.ontoggle=()=>{if(room.open)redraw()};
  function teamState654(){
    const events=Array.isArray(current.events)?current.events.filter(e=>e&&Number.isFinite(e.time)&&e.time<=current.time&&Object.hasOwn(labels654,e.key)):[];
    const state=new Map();
    for(const e of events){
      const prior=state.get(e.vehicle);
      state.set(e.vehicle,{phase:e.key,distress:e.key==='rit'?prior?.distress:e.key==='mayday'?e.member:null});
    }
    return {events,state};
  }
  function teams654(chosen){
    const {state,events}=teamState654(),v=chosen.vehicle,phase=state.get(v)?.phase;
    const alerts=[...state].filter(([,s])=>s.distress).map(([id,s])=>id+' '+s.distress+(s.phase==='rit'?' + RIT':''));
    const inside=['enter','mayday','rit'].includes(phase),rescue=phase==='rit';
    const message=(alerts.length?'⚠ MAYDAY '+alerts.join(', ')+' · ':'')+v+' · A '+(inside?L('داخل','IN'):L('خارج','OUT'))+' · B / RIT '+(rescue?L('داخل','IN'):L('خارج','OUT'))+' · '+L('BA الآلية = أقل وقت تدريبي','Vehicle BA = shortest SIM timer');
    if(status654.textContent!==message)status654.textContent=message;
    status654.style.color=alerts.length?'#ff9d91':'#8df4dc';
    for(const b of members.children){
      const id=b.dataset.step654,active=id===member;
      const person=chosen.individuals.find(p=>p.id===id);
      const text=id+' '+person.value+(person.active?' ▶':'');
      if(b.textContent!==text)b.textContent=text;
      b.style.color=person.left===0?'#ff907c':'white';
      b.style.background=active?'#007468':'#203d50';
      b.setAttribute('aria-pressed',String(active));
    }
    const allowed={enter:!inside,exit:phase==='enter',mayday:phase==='enter'&&member.startsWith('A'),rit:phase==='mayday',out:rescue};
    for(const b of actions.children){
      b.dataset.vehicle=v;b.hidden=!allowed[b.dataset.step654];b.style.display=b.hidden?'none':'';b.disabled=!current.write;
    }
    const title=L('سجل التمرين','Exercise log')+' ('+events.length+')';
    if(caption.textContent!==title||log.open){
      caption.textContent=title;
      const list=events.slice().reverse().map(e=>e.time.toFixed(1)+'s · '+e.vehicle+' · '+e.member+' · '+labels654[e.key]).join('\n');
      lines.style.whiteSpace='pre-line';
      if(lines.textContent!==list)lines.textContent=list;
    }
    return state;
  }
  let selected=null;
  function resetBoard(){
    for(const pair of buttons.values())pair.forEach(el=>el.remove());
    buttons.clear();selected=null;room.open=false;for(const el of room.querySelectorAll('input'))el.value='';member="A1";caption.textContent="";board.hidden=true;
  }
  function updateBoard(people){
    if(!people.length){resetBoard();return}
    board.hidden=false;
    for(const [id,pair] of buttons)if(!people.some(p=>p.id===id)){
      pair.forEach(el=>el.remove());buttons.delete(id);
    }
    const chosen=people.find(p=>p.id===selected)||people[0];
    selected=chosen.id;
    const states=teams654(chosen);
    command656(people,states,chosen);
    const text='BA'+selected+' · '+chosen.vehicle+' · '+chosen.phase+' · '+member+' '+chosen.individuals.find(p=>p.id===member).value+' · '+L('وقت تدريبي فقط، لا يقيس الهواء','SIM timer only, no air measurement');
    if(detail.textContent!==text)detail.textContent=text;
    for(const p of people){
      if(!buttons.has(p.id)){
        const pin=doc.createElement('button'),tab=doc.createElement('button');
        pin.dataset.person653=p.id;tab.dataset.ba653=p.id;
        pin.style.cssText='position:absolute;z-index:3;transform:translate(-50%,-50%);width:36px;height:36px;min-height:0;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer';
        tab.style.cssText='margin:3px;padding:6px;font:bold 13px monospace;direction:ltr;color:white;cursor:pointer';
        for(const btn of [pin,tab]){
          btn.type='button';
          btn.onpointerdown=e=>e.stopPropagation();
          btn.onclick=e=>{e.stopPropagation();selected=p.id;redraw()};
        }
        host.append(pin);panel.before(tab);buttons.set(p.id,[pin,tab]);
      }
      const [pin,tab]=buttons.get(p.id),active=p.id===selected;
      pin.style.left=p.x+'px';pin.style.top=p.y+'px';
      pin.style.boxShadow=active?'0 0 0 2px #6fffea,0 0 0 4px #09283d':'none';
      const team=states.get(p.vehicle);
      if(team?.distress)pin.style.boxShadow='0 0 0 4px #ff324e';
      const label=(team?.distress?'⚠ ':'')+'BA'+p.id+' · '+p.value;
      if(tab.textContent!==label){
        tab.textContent=label;
        pin.setAttribute('aria-label',label+' · '+p.vehicle);
      }
      if(tab.getAttribute('aria-pressed')!==String(active)){
        tab.style.background=active?'#006458':'#24394b';
        for(const btn of [tab,pin])btn.setAttribute('aria-pressed',String(active));
      }
    }
  }
  function clear(){resetBoard();current=null;canvas.hidden=true;canvas.removeAttribute('aria-label');canvas.dataset.streams='0'}
  function redraw(){
    if(!current)return;
    const {poses,target,fire,time}=current;
    const m=svg.getScreenCTM(),rect=host.getBoundingClientRect(),w=host.clientWidth,h=host.clientHeight;
    if(!m||!w||!h)return;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*ratio))canvas.width=Math.round(w*ratio);
    if(canvas.height!==Math.round(h*ratio))canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const project=([u,v])=>[u*m.a+m.e-rect.left,v*m.d+m.f-rect.top];
    const [tx,ty]=project(target),people=[];
    let streams=0;
    // Place the walking targets inside the visible photograph, clear of the convoy.
    const trucks=poses.map(project),destinations=[];
    const states=teamState654().state,still659=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pad=17,top=Math.max(0,project([0,0])[1])+pad,bottom=Math.min(h,project([1536,864])[1])-pad;
    const left=Math.max(0,project([0,0])[0])+pad,right=Math.min(w,project([1536,864])[0])-pad;
    poses.forEach((p,i)=>{
      if(!p[3])return;
      const [a,b]=project(p),age=p[4],f=Math.min(1,age/4);
      const angle=Math.atan2(b-ty,a-tx),side=(i-(poses.length-1)/2)*30;
      let best=Infinity,dx=0,dy=0;
      for(const radius of [42,60,78,96])for(let j=-6;j<=6;j++){
        const dir=angle+j*Math.PI/12,u=a+radius*Math.cos(dir),v=b+radius*Math.sin(dir);
        if(u<left||u>right||v<top||v>bottom)continue;
        const gap=Math.min(...trucks.concat(destinations).map(([x,y])=>Math.hypot(x-u,y-v)));
        const score=Math.abs(j*.26-Math.atan2(side,42))*20+radius+Math.max(0,38-gap)*8;
        if(score<best){best=score;dx=u-a;dy=v-b}
      }
      destinations.push([a+dx,b+dy]);
      const x=a+f*dx,y=b+f*dy;
      const individuals=motion655(p[5],current.events,time);
      const dir=Math.atan2(ty-y,tx-x),c=Math.cos(dir),s=Math.sin(dir);
      const expanded=p[5].slice(-1)===(selected||poses.find(v=>v[3])?.[5].slice(-1))||states.get(p[5])?.distress;
      const spread=f*f*(3-2*f);
      const coords=individuals.map(q=>({
        ...q,u:Math.max(20,Math.min(w-20,x+(q.x*c-q.y*s)*spread)),
        v:Math.max(26,Math.min(h-12,y+(q.x*s+q.y*c)*spread))
      }));
      if(fire){
        const nozzle=coords[0],nx=expanded?nozzle.u:x,ny=expanded?nozzle.v:y;
        const ox=a-11*Math.cos(p[2]),oy=b-11*Math.sin(p[2]);
        const lx=nx-ox,ly=ny-oy,slack=Math.min(15,Math.hypot(lx,ly)*.19);
        const ux=-ly/(Math.hypot(lx,ly)||1),uy=lx/(Math.hypot(lx,ly)||1);
        ctx.save();ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(ox,oy);
        ctx.bezierCurveTo(ox+lx*.26+ux*slack,oy+ly*.26+uy*slack,nx-lx*.35-ux*slack,ny-ly*.35-uy*slack,nx,ny);
        for(const [color,width] of [['#0a1f31ba',6],['#d98a22',4],['#ffe09a',1.6]]){
          ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
        }
        ctx.fillStyle='#c9dade';ctx.beginPath();ctx.arc(ox,oy,3,0,Math.PI*2);ctx.fill();
        if(f===1&&!states.get(p[5])?.distress&&nozzle.left>0){
          streams++;
          const clock=still659?0:time,px=tx+6*Math.sin(clock*2+i),py=ty+4*Math.cos(clock*3+i);
          const bend=Math.min(28,Math.hypot(px-nx,py-ny)*.16);
          ctx.beginPath();ctx.moveTo(nx,ny);ctx.quadraticCurveTo((nx+px)/2,(ny+py)/2-bend,px,py);
          ctx.lineWidth=4;ctx.strokeStyle='#139be9b0';ctx.stroke();
          ctx.setLineDash([11,4]);ctx.lineDashOffset=-clock*64;
          ctx.strokeStyle='#d9ffff';ctx.lineWidth=1.8;ctx.stroke();
          for(let j=0;j<10;j++){
            const z=(clock*1.8+j*.1)%1,theta=j*2.4+i;
            ctx.fillStyle='rgba(211,249,255,'+(.86*(1-z))+')';
            ctx.beginPath();ctx.arc(px+Math.cos(theta)*z*14,py+Math.sin(theta)*z*10,1+z,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.restore();
      }
      const remaining=Math.min(...individuals.map(q=>q.left));
      people.push({x,y,individuals,coords,dir,angle:angle+Math.PI,step:f<1?4*Math.sin(age*10):0,id:p[5].slice(-1),vehicle:p[5],
        phase:f<1?L('انتشار','Deploying'):fire?L('مكافحة الحريق','Fire attack'):L('في الموقع','On scene'),
        value:remaining===60?'01:00':'00:'+String(remaining).padStart(2,'0'),fraction:remaining/60});
    });
    updateBoard(people);
    for(const p of people){
      if(p.id===selected||states.get(p.vehicle)?.distress)continue;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(1.35,1.35);
      person(ctx,0,0,p.angle,'#ffdc46',p.step);ctx.restore();
    }
    const occupied=people.map(p=>[p.x-15,p.y-15,p.x+15,p.y+15]);
    badges(ctx,people,w,h,w>700?1.18:1,occupied);
    for(const p of people)if(p.id===selected||states.get(p.vehicle)?.distress){
      for(const {u,v} of p.coords)occupied.push([u-9,v-9,u+9,v+9]);
    }
    for(const p of people){
      const team=states.get(p.vehicle),focus=p.id===selected;
      if(!focus&&!team?.distress)continue;
      const {coords,dir}=p;
      ctx.save();
      const victim=coords.find(q=>q.id===team?.distress);
      if(victim&&team.phase==='rit'){
        ctx.save();ctx.strokeStyle='#76ebff';ctx.setLineDash([4,3]);ctx.lineWidth=2;
        for(const rescuer of coords.slice(2)){
          ctx.beginPath();ctx.moveTo(rescuer.u,rescuer.v);ctx.lineTo(victim.u,victim.v);ctx.stroke();
        }
        ctx.restore();
      }
      for(const q of coords){
        const {u,v,id}=q,active=focus&&id===member;
        const color=q===victim?'#ff5866':id[0]==='A'?'#ffd658':'#69deff';
        ctx.save();ctx.translate(u,v);ctx.scale(.8,.8);
        person(ctx,0,0,dir+(q.moving?q.heading:0),color,still659?0:q.moving?4*Math.sin(time*10+id.charCodeAt(1)):p.step);ctx.restore();
        const tag=id+' '+q.value;
        let x=u,y=v-17,best=Infinity;
        for(const [dx,dy] of [[0,-18],[0,18],[-36,0],[36,0],[-34,20],[34,20],[-34,-20],[34,-20],[0,36],[0,-36],[-54,0],[54,0]]){
          const cx=Math.max(25,Math.min(w-25,u+dx)),cy=Math.max(8,Math.min(h-8,v+dy));
          const penalty=occupied.reduce((n,[l,t,r,b])=>n+Math.max(0,Math.min(r,cx+24)-Math.max(l,cx-24))*Math.max(0,Math.min(b,cy+8)-Math.max(t,cy-8)),0);
          const cost=penalty*10+Math.hypot(cx-u,cy-v);
          if(cost<best){best=cost;x=cx;y=cy}
          if(cost<=18)break;
        }
        occupied.push([x-24,y-8,x+24,y+8]);
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();
        ctx.fillStyle=active?'#fff':'#071724';ctx.fillRect(x-23,y-7,46,14);
        ctx.fillStyle=active?'#071724':color;ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText(tag,x,y+3);
      }
      ctx.restore();
    }
    const label=people.map(p=>'BA'+p.id+' SIM '+p.value).join(' · ');
    if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
    canvas.dataset.streams=String(streams);canvas.hidden=!people.length;
  }
  new ResizeObserver(redraw).observe(host);
  new MutationObserver(redraw).observe(svg,{attributeFilter:['viewBox']});
  return {clear,show(poses,target,fire,time,events,write){current={poses,target,fire,time,events,write};redraw()}};
}
function render(ctx,s,d,project,x,y,time,seconds,secondsOut){
  const r=s.response640,c=r?.crew;
  if(!s.on||!c)return;
  const units=d.units.filter(p=>p[3]);
  if(!units.length)return;
  ctx.save();
  const people=[];
  units.forEach((u,i)=>{
    const [a,b]=project(u),active=i<2&&line(r)&&!r.confirmed&&!empty(r);
    const angle=Math.atan2(y-b,x-a)+(i%2?1:-1)*1.4;
    const [nx,ny]=active?nozzle(r,a,b,x,y,i):[a+Math.cos(angle)*40,b+Math.sin(angle)*40];
    const age=Math.max(u[4]??4,(s.vt??0)-(u[6]??0));
    const f=Math.min(1,active?seconds/6:age/4);
    const px=a+(nx-a)*f,py=b+(ny-b)*f;
    person(ctx,px,py,Math.atan2(y-py,x-px),'#ffdb45',f<1?Math.sin(time*10)*4:0);
    // Command exercises already use a shared attack budget, not a wall timer.
    people.push({x:px,y:py,id:u[5]?.slice(-1)??i+1,value:c.left.attack+'%',fraction:c.left.attack/100});
  });
  if(away(c)){
    const [a,b]=project(units.at(-1)),f=secondsOut/20;
    const angle=Math.atan2(y-b,x-a)+1.25;
    const tx=a+Math.cos(angle)*108,ty=b+Math.sin(angle)*108;
    const px=a+(tx-a)*f,py=b+(ty-b)*f;
    ctx.translate(px,py);ctx.rotate(angle);
    if(c.phase==='carry'){
      ctx.fillStyle='#ff783e';ctx.fillRect(-16,-7,32,14);
      ctx.fillStyle='#f8edda';ctx.fillRect(-11,-4,16,8);ctx.fillRect(6,-3,6,6);
    }else{
      ctx.fillStyle='#063648';ctx.fillRect(108*(1-f)-10,-10,20,20);
      ctx.fillStyle='#8dfff5';ctx.fillRect(108*(1-f)-7,-2,14,4);ctx.fillRect(108*(1-f)-2,-7,4,14);
    }
    for(const i of [-1,1]){
      person(ctx,0,i*16,c.phase==='out'?0:Math.PI,'#4df3e4',i*Math.sin(time*10)*4);
      people.push({x:px-i*16*Math.sin(angle),y:py+i*16*Math.cos(angle),id:i<0?'R1':'R2',value:c.left.rescue+'%',fraction:c.left.rescue/100});
    }
  }
  ctx.restore();
  if(ctx.canvas?.width>0){
    const rect=ctx.canvas.getBoundingClientRect(),clip=ctx.canvas.parentElement.getBoundingClientRect();
    if(!rect.width)return;
    const scale=1536/rect.width,ox=(clip.left-rect.left)*scale,oy=(clip.top-rect.top)*scale;
    ctx.save();ctx.translate(ox,oy);
    badges(ctx,people.map(p=>({...p,x:p.x-ox,y:p.y-oy})),clip.width*scale,clip.height*scale,Math.max(1,scale));
    ctx.restore();
  }
}
function nozzle(r,a,b,x,y,i){
  const dx=x+(r.order==='foam'?0:90)-a,dy=y+(r.order==='foam'?18:28)-b;
  const length=Math.hypot(dx,dy)||1,offset=Math.min(48,length*.35);
  return [a+offset*dx/length,b+offset*dy/length+(i?1:-1)*16];
}
A.crew641={motion655,mapLayer,ritAction,drawRit,initial,describe,advance,command,panel,render,nozzle,empty};
})();
