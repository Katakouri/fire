/* Shared shell and illustrative site overview. The surveyed grid stays in the map engine. */
(()=>{
'use strict';
const A=window.APP,{esc,ico}=A;
const L=(ar,en)=>A.S.lang==='ar'?ar:en;
const view=A.plan616;
const brand='<div dir="ltr" class="logo638"><svg viewBox="0 0 256 256" aria-hidden="true"><g fill="#e4eaf2"><path transform="rotate(0 128 128)" d="M62 19Q108 -3 147 8Q172 16 196 11L169 62Q128 38 87 62Z"/><path transform="rotate(90 128 128)" d="M62 19Q108 -3 147 8Q172 16 196 11L169 62Q128 38 87 62Z"/><path transform="rotate(180 128 128)" d="M62 19Q108 -3 147 8Q172 16 196 11L169 62Q128 38 87 62Z"/><path transform="rotate(270 128 128)" d="M62 19Q108 -3 147 8Q172 16 196 11L169 62Q128 38 87 62Z"/></g><path fill="#f51b32" d="M127 67C151 83 158 100 157 119Q165 113 167 101C192 143 175 176 139 185C156 163 143 146 133 127C126 150 101 153 116 185C80 175 66 148 86 113Q86 126 95 132C93 106 137 95 127 67Z"/></svg><b>ERT <span style="color:#ff5362">PRO</span></b></div>';
const paths={
  commander:'M2 14h20M4 14a8 8 0 0 1 16 0M10 9V4h4v5M6 14v2a6 6 0 0 0 12 0v-2',
  people:'M16 21v-3a5 5 0 0 0-10 0v3M11 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 5a3 3 0 0 1 0 6M18 14q4 0 4 6M5 5a3 3 0 0 0 0 6M4 14q-3 0-3 6',
  truck:'M2 17V5h12v12H8m-5 0H2m12-9h5l3 5v4h-2m-5 0h-1M17 9v4h5M8 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m12 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M5 9h6m-6 3h6',
  ba:'M6 5V2h2v3M16 5V2h2v3M4 8a3 3 0 0 1 6 0v11a3 3 0 0 1-6 0zM14 8a3 3 0 0 1 6 0v11a3 3 0 0 1-6 0zM4 16h6m4 0h6',
  equipment:'M14 6a5 5 0 0 0-5 6l-6 6a2 2 0 0 0 3 3l6-6a6 6 0 0 0 8-8l-4 4-3-3 4-4z',
  driver:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20M2 11q9 0 10 11 1-11 10-11M10 11h4',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
};
const icons={admin:'set',chief:'people',firefighter:'inc',readonly:'eye',training:'trn',personnel:'people',dashboard:'dash',shifts:'aar',reports:'rep',simulation:'sim',fleet:'truck',incidents:'inc',access:'set',settings:'set',records:'rep',notices:'bell',documents:'aar',defects:'equipment',floors:'map',tools:'calc'};
function symbol(id){
  const k=icons[id]||id;
  return paths[k]?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>':ico(k);
}
function shell(h,route,role,pages,label){
  const head=h.querySelector('.head635'), info=A.computeShiftAt(Date.now());
  const name=k=>k==='dashboard'?L('الرئيسية','Home'):label(k);
  const order=['dashboard','shifts','personnel','fleet','ba','map','simulation','incidents','training','reports'];
  const rank=k=>order.includes(k)?order.indexOf(k):99;
  const links=pages.sort((a,b)=>rank(a)-rank(b)).map(k=>'<a href="#/'+k+'" title="'+esc(name(k))+'" '+(route===k?'aria-current="page"':'')+'>'+symbol(k)+'<span>'+esc(name(k))+'</span></a>').join('');
  const menu=L('القائمة','Menu');
  document.body.classList.remove('show638');
  h.insertAdjacentHTML('beforeend','<nav id="rail638" aria-label="'+menu+'">'+brand+links+'</nav><button class="scrim638" aria-label="'+L('إغلاق','Close')+'"></button>');
  head.querySelector('.brand635')?.remove();
  head.insertAdjacentHTML('afterbegin','<button class="btn" id="menu638" aria-controls="rail638" aria-label="'+menu+'">'+ico('menu')+'</button>');
  head.querySelector('[data-lang]').insertAdjacentHTML('beforebegin','<span class="shift638">'+L('مناوبة ','Shift ')+esc(info.activeShift)+'</span><time id="clock631" dir="ltr">'+new Date().toTimeString().slice(0,8)+'</time>');
  const toggle=head.querySelector('#menu638');
  function sync(){toggle.setAttribute('aria-expanded',String(matchMedia('(max-width:900px)').matches?document.body.classList.contains('show638'):!document.body.classList.contains('mini638')))}
  function close(){document.body.classList.remove('show638');sync()}
  toggle.onclick=()=>{document.body.classList.toggle(matchMedia('(max-width:900px)').matches?'show638':'mini638');sync()};
  h.querySelector('.scrim638').onclick=close;
  h.querySelector('nav').onclick=close;
  h.onkeydown=e=>{if(e.key==='Escape')close()};
  sync();
}
function command(host,staff,shift,record){
  const ok=A.access635.allows, panel=host.querySelector('.role634');
  const task=A.routine694.summary(shift,A.getShiftRoutineState(shift.shiftCode));
  const trucks=A.fleet.list().filter(r=>r.cfg);
  const sets=A.scba.all().filter(r=>r.category==='scba');
  const data=[
    ['personnel?current',L('الحضور','Attendance'),staff?.present.length,staff?.members.length],
    ['fleet',L('مركبات متاحة','Available vehicles'),trucks.filter(r=>r.asset&&A.effStatus(r.asset)==='available').length,trucks.length],
    ['ba?registry',L('أجهزة متاحة','Available BA sets'),sets.filter(r=>A.effStatus(r)==='available'&&!A.scba.inUse(r)).length,sets.length],
    ['shifts?routine=all',L('المهام المكتملة','Tasks done'),task.done,task.rows.length]
  ];
  const cards=data.filter(([path])=>ok(path.split("?")[0])).map(([path,title,n,total])=>{
    const key=path.split('?')[0],pct=total?100*n/total:0;
    return '<a href="#/'+path+'" style="--fill:'+pct+'%;--tone:'+(total&&n===total?'#32dec0':key==='shifts'?'#52bef5':'#ffb244')+'">'+symbol(key)+'<span>'+title+'</span><bdi dir="ltr">'+(total?n+' / '+total:'—')+'</bdi><i></i></a>';
  }).join('');
  const alerts=A.notifications().filter(x=>x.to&&ok(x.to.split('?')[0]));
  if(task.due.length&&ok('shifts'))alerts.push({to:'shifts?routine=due',lvl:'warn',text:L('مهام مستحقة','Tasks due')+' · '+task.due.length});
  const feed=alerts.map(x=>'<a class="'+esc(x.lvl)+'" href="#/'+esc(x.to)+'">'+symbol(x.to.split('?')[0])+'<span>'+esc(x.text)+'</span></a>').join('');
  const counts=panel.querySelector(':scope > .counts634'),board=panel.querySelector('.pair634');
  const current=record.incident;
  const team=record.demo?record.people:current?record.participants:record.people;
  const inside=team.filter(p=>p.entry&&!p.actualExit);
  const calls=inside.filter(p=>p.mayday).length;
  const title=current?L('وضع التدخل','Incident response'):L('جاهزية المناوبة','Shift readiness');
  const map=board.querySelector('.thumb634');
  panel.querySelector('header').hidden=true;
  const scope=record.demo?L('محاكاة','Exercise'):L('سجلات المحطة','Station records');
  counts.outerHTML='<div class="title638"><h2>'+title+'</h2><small>'+scope+'</small>'+
    (ok('simulation')?'<a class="go638" href="#/simulation">'+ico('sim')+L('فتح التمرين','Open drill')+'</a>':'')+'</div>';
  board.classList.add('response647');
  const info=board.querySelector('article');
  if(ok('ba'))info.insertAdjacentHTML('beforeend','<a class="safety647 '+(calls?'distress647':'')+'" href="#/ba?live">'+symbol('ba')+
    L('بالداخل','Inside')+' · '+inside.length+' <bdi>MAYDAY · '+calls+'</bdi></a>');
  if(map&&ok('map')){
    const wrap=document.createElement('section');wrap.className='scene638';
    map.replaceWith(wrap);
    const id=A.locate626(current?.location);
    const site=window.aerialSites626.find(p=>p.id===id);
    wrap.innerHTML='<a class="bar638" href="#/map'+(site?'?site66='+encodeURIComponent(id):'')+'">'+ico('map')+L('خريطة المنشأة','Facility map')+symbol('expand')+'</a>';
    wrap.append(map);
    const plans=info.querySelector('nav');
    if(plans?.childElementCount){plans.className='plans647';wrap.append(plans)}
  }else{map?.remove();board.style.gridTemplateColumns='1fr'}
  if(!current){
    const column=document.createElement('div');column.className='ready647';
    info.replaceWith(column);column.append(info);
    column.insertAdjacentHTML('beforeend','<div class="status638">'+cards+'</div>')
  }
  board.nextElementSibling.insertAdjacentHTML('afterend',(current?'<div class="status638">'+cards+'</div>':'')+
    (feed?'<section class="alert638"><div class="bar638">'+ico('bell')+L('التنبيهات','Alerts')+' · '+alerts.length+'</div><div>'+feed+'</div></section>':''));

}
// Percentages reference the illustration only, never routing or distance calculations.
const anchors={
 'TK-01':[10,16],'TK-02':[20,16],'TK-03':[10,29],'TK-04':[20,29],
 'TK-05':[9,43],'TK-06':[20,43],'TK-07':[9,56],'TK-08':[20,56],
 'TR-01':[40,12],'TR-02':[40,23],'TR-03':[40,34],'TR-04':[40,44],'TR-05':[40,55],
 'MT-A':[70,20],'MT-B':[70,41],'FL-01':[90,17],'FL-02':[93,10],'FL-03':[96,17],
 'FS-01':[40,63],'E-01':[39,71],'E-02':[43,71],'E-03':[47,71],'E-04':[51,71],
 'UT-01':[93,32],'UT-02':[93,47],'UT-03':[93,62],'SS-01':[76,62],'BL-01':[61,61],
 'JT-01':[51,84],'LNG-01':[74,86]
};
function pin(id,tag='button'){
  const [x,y]=anchors[id];
  const action=tag==='a'?'href="#/map?site66='+id+'"':'type="button" data-site="'+id+'"';
  return '<'+tag+' dir="ltr" class="pin638" '+action+' style="left:'+x+'%;top:'+y+'%">'+id+'</'+tag+'>';
}
// The route engine owns movement. Project its road centre lines onto the training illustration.
function exercise(slot,frame,options,sim,log,ask){
  const bar=slot.querySelector('.map637');
  const toggle=document.createElement('button');
  toggle.className='btn sm';
  toggle.id='switch639';
  bar.after(toggle);
  const box=document.createElement('section');
  box.className='live639';
  box.innerHTML='<div class="screen639"><img alt="" src="'+view+'"><canvas width="1536" height="864" aria-hidden="true"></canvas></div>'+
    '<div class="read639"><bdi></bdi><output></output></div>'+
    '<label>'+L('تخفيف اللهب بصريًا','Visual flame reduction')+' <input type="range" min="0" max="100" step="5" value="0"><b>0%</b></label>'+
    '<small>'+L('محاكاة تدريبية تقريبية · التقييم للأوامر والتأكيد فقط.','Illustrative only · Team points reflect decisions, orders and confirmation.')+'</small>';
  slot.append(box);
  const updateOrders=A.response640.controls(box,sim,log,ask);
  const q=s=>box.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d');
  const updateCrew=A.crew641.panel(box,sim,options.visual639,log);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const level=q('input');
  level.value=sim.reduction639||0;
  function switchView(){
    frame.style.display=sim.plan639?'block':'none';
    box.hidden=!!sim.plan639;
    toggle.textContent=sim.plan639?L('مشهد التمرين','Drill scene'):L('أدوات المسار','Route tools');
  }
  toggle.onclick=()=>{sim.plan639=!sim.plan639;switchView()};
  switchView();
  const [sx,sy]=anchors[options.site];
  const x=sx*15.36,y=sy*8.64;
  const project=([u,v])=>[u, v<=526?v*.94+8:502+(v-526)*1.21];
  function glow(a,b,r,c){
    const g=ctx.createRadialGradient(a,b,0,a,b,r);
    g.addColorStop(0,c);g.addColorStop(.56,c+'aa');g.addColorStop(1,c+'00');
    ctx.fillStyle=g;ctx.fillRect(a-r,b-r,2*r,2*r);
  }
  function truck(p,i,time){
    const [a,b]=project(p);
    ctx.save();ctx.translate(a,b);ctx.rotate(p[2]);
    ctx.fillStyle='#111b26';ctx.fillRect(-16,-10,33,22);
    ctx.fillStyle='#f03624';ctx.fillRect(-15,-8,30,16);
    ctx.fillStyle='#e7e4d7';ctx.fillRect(-13,-6,15,12);
    ctx.fillStyle='#263b42';ctx.fillRect(9,-7,4,14);
    ctx.fillStyle='#ffdf65';ctx.fillRect(-15,-8,30,2);
    glow(5,0,17,Math.sin(time*9+i)>0?'#36bcff':'#ff2920');
    ctx.fillStyle='white';ctx.fillRect(4,-5,3,10);ctx.restore();
  }
  function plume(time,wind,gas,strength){
    const angle=wind*Math.PI/180,dx=-Math.sin(angle),dy=Math.cos(angle);
    ctx.save();ctx.translate(x,y);
    for(let i=59;i>=0;i--){
      const t=(time*.29+i/60)%1,spread=(12+45*t)*Math.cos(i*32);
      const a=dx*196*t+dy*spread,b=dy*196*t-dx*spread-(gas?6:75)*t;
      ctx.globalAlpha=(1-t)*(.36+.51*strength);
      glow(a,b,18+48*t,gas?'#cbf6ea':i%3?'#303439':'#65656a');
    }
    if(!gas&&strength>0){
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=.8*strength;glow(0,0,86,'#fc5006');
      for(let i=0;i<56;i++){
        const t=(time*(.85+i%4*.1)+i*.618)%1;
        const a=25*Math.sin(i*13)*(1-t)+dx*32*t+6*Math.sin(7*t+i);
        const b=-t*(60+28*Math.cos(i))*strength+dy*20*t;
        ctx.globalAlpha=.32*(1-t)*strength;
        glow(a,b,4+13*(1-t),t>.42?'#ff3104':'#ffad12');
      }
      ctx.globalCompositeOperation='source-over';
      for(let i=-5;i<=5;i++){
        const u=i*5,phase=time*5+i*8;
        const height=(74-8*Math.abs(i)+16*Math.sin(phase))*strength;
        const tip=u+dx*height*.45+Math.sin(phase)*8;
        const gradient=ctx.createLinearGradient(0,6,0,-height);
        gradient.addColorStop(0,'#fff9a5');gradient.addColorStop(.48,'#ffac19');gradient.addColorStop(1,'#ff3b09');
        ctx.globalAlpha=.9*strength;
        ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(u-9,5);
        ctx.bezierCurveTo(u-19,-height*.38,tip+8,-height*.53,tip,-height);
        ctx.bezierCurveTo(tip+18,-height*.55,u+8,-height*.38,u+9,5);ctx.fill();
      }
    }
    ctx.restore();
  }
  let last=-Infinity,stamp=0,elapsed=0,prior='',seconds=0,out=0,ritTravel=0;
  function tick(now){
    if(!slot.isConnected||!frame.isConnected)return;
    requestAnimationFrame(tick);
    if(box.hidden||document.hidden||now-last<(reduce.matches?250:40)){stamp=now;return}
    last=now;
    const d=options.visual639();
    updateOrders(options.visual639);
    updateCrew(d,project,x,y);
    const response=sim.response640;
    const c=response?.crew;
    const rit=c?.rit?.at(-1);
    if(!rit?.travel)ritTravel=0;
    if(c&&!sim.paused&&!d.held&&d.state!=='blocked'){
      const step=reduce.matches?Infinity:Math.max(0,Math.min(150,now-stamp))*.001*sim.speed*1.6;
      if(rit)ritTravel=Math.min(rit.travel,ritTravel+step);
      seconds=response.seconds?Math.min(response.seconds,seconds+step):0;
      out+=Math.sign(c.distance-out)*Math.min(Math.abs(c.distance-out),step);
    }
    const deployed=response?.order&&response.order!=='hold';
    if(sim.on&&!sim.paused&&!d.held&&d.state!=='blocked'&&stamp)
      elapsed+=Math.min(150,now-stamp)*.001*Math.min(2,Math.sqrt(sim.speed));
    stamp=now;
    const fire=d.mode==='fire',motion=reduce.matches?0:elapsed;
    const status=d.held?L('توقف المجموعة','Group held'):d.state==='blocked'?L('مسار مغلق','Blocked'):
      !sim.on?L('جاهز','Ready'):sim.paused?L('متوقف','Paused'):L('التمرين جارٍ','Running');
    const key=[status,d.wind,d.arrived,d.mode,level.value,deployed].join('/');
    if(key!==prior){
      prior=key;
      level.disabled=!sim.on||sim.paused||!!deployed;
      q('label').hidden=!fire||!!deployed;
      q('b').textContent=level.value+'%';
      q('bdi').textContent=options.site+'  ·  '+d.wind+'°';
      q('output').textContent=status+' · '+L('وصلت ','Arrived ')+d.arrived+'/4';
    }
    if(motion===canvas.lastMotion && canvas.lastKey===key && (sim.paused||!sim.on||d.held))return;
    canvas.lastMotion=motion;canvas.lastKey=key;
    ctx.clearRect(0,0,1536,864);
    ctx.fillStyle='#0211234d';ctx.fillRect(0,0,1536,864);
    ctx.lineWidth=4;ctx.strokeStyle='#95eeff';ctx.setLineDash([12,8]);
    if(d.route){ctx.beginPath();ctx.moveTo(...project([d.route[0],635]));for(const pt of d.route[1])ctx.lineTo(...project(pt));ctx.stroke()}
    ctx.setLineDash([]);
    ctx.strokeStyle='#ffb354';ctx.beginPath();ctx.arc(x,y,53,0,2*Math.PI);ctx.stroke();
    // Demonstrate the scenario outcome independently of the manual preview slider.
    const progress=Math.min(1,(response?.seconds||0)/20);
    const strength=response?.order==='foam'&&sim.scIdx===2?1-.85*progress:
      deployed?1:1-Number(level.value)/100;
    if(sim.on&&d.mode!=='none')plume(motion,d.wind,!fire,strength);
    A.response640.draw(ctx,sim,d,project,x,y,motion,seconds);
    d.units.forEach((p,i)=>truck(p,i,motion));
    A.crew641.render(ctx,sim,d,project,x,y,motion,seconds,out);
    if(sim.on)A.crew641.drawRit(ctx,rit,project,motion,ritTravel);
  }
  level.oninput=()=>{sim.reduction639=Number(level.value)};
  requestAnimationFrame(tick);
}
A.studio638={exercise,brand,symbol,shell,command};
})();
