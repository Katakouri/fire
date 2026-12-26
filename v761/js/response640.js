// Scripted team exercise. These targets are illustrative, not extinguishing calculations.
(()=>{
'use strict';
const A=window.APP;
const L=(ar,en)=>A.S.lang==='ar'?ar:en;
const expected=['foam','water','foam','hold','hold','hold'];
const labels=()=>({
  foam:L('خط الرغوة','Foam line'),water:L('تبريد المجاورات','Exposure cooling'),
  hold:L('انتظار التحقق','Hold for verification')
});
function initial(){
  return {crew:A.crew641.initial(),first:null,order:null,seconds:0,confirmed:false,reviewed:false,events:[]};
}
function summary(s){
  const r=s.response640;
  if(!r)return null;
  const command=s.decisionResult?.correct??null;
  const match=r.first===expected[s.scIdx];
  return {...r,crew:JSON.parse(JSON.stringify(r.crew)),events:r.events.slice(),command,match,expected:expected[s.scIdx],
    points:Number(command===true)+Number(match)+Number(r.confirmed)};
}
function describe(r){
  const mark=v=>v==null?'—':v?'✓':'✗';
  return [L('أداء الفريق في التمرين','Team drill performance')+' '+r.points+'/3',
    L('قرار القائد','Command')+' '+mark(r.command),
    L('الأمر الأول','First order')+' '+(labels()[r.first]||'—')+' '+mark(r.first?r.match:null),
    L('تأكيد الفريق','Team confirmation')+' '+mark(r.confirmed),
    L('زمن التنفيذ','Execution time')+' '+r.seconds+L(' ث',' s')].join(' · ')+(r.crew?' · '+A.crew641.describe(r.crew):'');
}
function canRun(s,d){
  return s.on&&!s.paused&&!s.saved68&&!d.held&&d.state!=='blocked'&&d.arrived>0;
}
function action(s,d,k,log){
  const r=s.response640;
  if(!r||!canRun(s,d)||!s.decisionResult||r.confirmed)return;
  let message;
  if(!s.decisionResult.correct&&!r.reviewed){
    if(k!=='review')return;
    r.reviewed=true;message=L('مراجعة ملاحظة القرار','Decision feedback reviewed');
  }else if(k==='confirm'){
    if(!r.order||r.seconds<20)return;
    r.confirmed=true;message=L('أكد الفريق تنفيذ الأمر','Team confirmed the order');
  }else if(k==='stop'){
    if(!r.order)return;
    message=L('إيقاف التنفيذ','Execution stopped');r.order=null;r.seconds=0;
  }else{
    if(r.order||!Object.hasOwn(labels(),k))return;
    if(!r.first)r.first=k;
    if(k===expected[s.scIdx]){r.order=k;message=labels()[k]}
    else message=labels()[k]+' · '+L('لم ينفذ، لا يطابق تكليف التمرين','Not executed, does not match the drill brief');
  }
  r.events.push({time:s.vt,action:k,accepted:k===r.order||['confirm','stop','review'].includes(k)});
  log(message);
}
function advance(s,d,dt,log){A.crew641.advance(s,d,dt,log)}
function controls(box,s,log,ask){
  const section=document.createElement('div');
  section.className='response640';
  section.innerHTML='<div><strong></strong><bdi></bdi></div><p role="status"></p><div class="orders640"></div><progress max="20" value="0"></progress>';
  box.querySelector('.read639').after(section);
  const q=k=>section.querySelector(k);
  const brief=[
    L('غطاء رغوي على حوض التدريب','Foam blanket on the exercise basin'),
    L('حماية المنشآت المجاورة مع بقاء اللهب','Protect nearby structures while the flame remains'),
    L('تغطية حوض التدريب بالرغوة','Cover the practice basin with foam'),
    L('انتظار تأكيد رقم الرصيف','Await berth verification'),
    L('انتظار التحقق من البلاغ','Await report verification'),
    L('انتظار التحقق من حالة العزل','Await isolation verification')
  ];
  let last='',state;
  section.onclick=e=>{
    const k=e.target.closest('button')?.dataset.order;
    if(!k||!s.on||s.paused||s.saved68)return;
    if(k==='ask')ask();
    else action(s,state(),k,log);
    last='';
  };
  return read=>{
    state=read;
    const r=s.response640;
    section.hidden=!s.on||!r;
    if(section.hidden)return;
    const d=read(),ready=canRun(s,d),result=s.decisionResult;
    const key=[ready,s.paused,d.held,d.state,!!result,r.seconds,r.events.length].join('/');
    if(key===last)return;
    last=key;
    const choices=labels();
    q('strong').textContent=L('تكليف التمرين','Drill brief')+' · '+brief[s.scIdx];
    q('bdi').textContent=L('الفريق ','Team ')+summary(s).points+'/3';
    let message='',buttons=[];
    if(s.paused)message=L('التمرين متوقف مؤقتًا','Exercise paused');
    else if(!result){message=L('ابدأ بقرار قائد التدخل','Start with the command decision');buttons=[['ask',L('فتح القرار','Open decision')]]}
    else if(!ready)message=L('بانتظار وصول آلية وإتاحة المسار','Waiting for an arrival and an open route');
    else if(!result.correct&&!r.reviewed){
      message=L('القرار يحتاج تصحيحًا. راجع التكليف قبل التنفيذ.','Decision needs correction. Review the brief before proceeding.');
      buttons=[['review',L('راجعت التكليف','Brief reviewed')]];
    }else if(r.confirmed)message=describe(summary(s));
    else if(r.order){
      message=choices[r.order]+' · '+r.seconds+L(' ثانية من وقت التمرين',' exercise seconds');
      if(r.seconds>=20)buttons.push(['confirm',L('تأكيد الفريق','Confirm execution')]);
      buttons.push(['stop',L('إيقاف','Stop')]);
    }else{
      message=r.events.at(-1)?.accepted===false?L('لم ينفّذ الأمر. راجع التكليف واختر مجددًا.','Order rejected. Check the brief and retry.'):L('اختر أمر الفريق','Select a team order');
      buttons=Object.entries(choices);
    }
    q('p').textContent=message;
    q('progress').hidden=!r.order;
    q('progress').value=Math.min(20,r.seconds);
    const row=q('.orders640'),ids=buttons.map(b=>b[0]).join(',');
    if(row.dataset.ids!==ids){
      row.dataset.ids=ids;
      row.replaceChildren(...buttons.map(([id,text])=>{
        const b=document.createElement('button');b.type='button';b.className='btn sm';b.dataset.order=id;b.textContent=text;return b;
      }));
    }
  };
}
// Anchor each stream to the corresponding arrived vehicle. Water targets an offset exposure.
function draw(ctx,s,d,project,x,y,time,seconds){
  const r=s.response640;
  if(!s.on||!r?.order||r.confirmed||r.order==='hold'||A.crew641.empty(r)||d.held||d.state==='blocked'||d.mode==='none')return;
  const foam=r.order==='foam',tx=foam?x:x+90,ty=foam?y+18:y+28;
  ctx.save();
  ctx.lineCap='round';
  function stroke(color,w){ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()}
  if(foam){
    ctx.fillStyle='#efffffcb';
    for(let i=0;i<36;i++){
      ctx.beginPath();ctx.ellipse(tx+Math.sin(i*7)*32,ty+Math.cos(i*4)*14,4+Math.min(10,r.seconds/2),6,0,0,Math.PI*2);ctx.fill();
    }
  }else{
    ctx.strokeStyle='#90e6ff';ctx.lineWidth=3;ctx.strokeRect(tx-27,ty-19,54,38);
  }
  d.units.filter(p=>p[3]).slice(0,2).forEach((p,i)=>{
    const [a,b]=project(p),[u,v]=A.crew641.nozzle(r,a,b,x,y,i);
    const f=Math.min(1,seconds/6),side=i?1:-1;
    const nx=a+(u-a)*f,ny=b+(v-b)*f;
    ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(a+side*20,b+23,nx,ny);
    stroke('#37272a',9);stroke('#ffbf47',5);
    ctx.beginPath();ctx.moveTo(nx,ny);
    ctx.quadraticCurveTo((nx+tx)/2,(ny+ty)/2-Math.min(130,Math.hypot(tx-nx,ty-ny)*.43),tx+side*10,ty);
    stroke(foam?'#f7ffffbb':'#009effc9',foam?11:8);
    ctx.setLineDash(foam?[7,9]:[20,10]);ctx.lineDashOffset=-time*120;
    stroke(foam?'white':'#bdf6ff',foam?8:4);ctx.setLineDash([]);
    ctx.fillStyle=foam?'#fff':'#93edff';
    for(let j=0;j<20;j++){
      const f=(j/20+time*1.7)%1;
      ctx.beginPath();ctx.arc(tx+side*10+Math.sin(j*9)*22*f,ty-33*f*(1-f)+f*f*16,3*(1-f)+1,0,Math.PI*2);ctx.fill();
    }
  });
  ctx.restore();
}
A.response640={initial,summary,describe,advance,controls,draw,action};
})();
