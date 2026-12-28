'use strict';
// Exercise geometry traced on the 1536 × 864 facility artwork. Not surveyed.
const Drill = (() => {
  const tanks=[[154,144],[319,144],[146,255],[317,255],[138,367],[314,367],[129,480],[312,480]];
  const directions={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
  const depot='637,585',gate='637,614';
  const xy=p=>p.split(',').map(Number);
  const distance=(p,q)=>{const [x,y]=xy(p),[a,b]=xy(q);return Math.hypot(x-a,y-b)};
  const length=path=>path.slice(1).reduce((sum,p,i)=>sum+distance(p,path[i]),0);
  // Split each side at a junction. Only segments in this graph are routable.
  const west=y=>Math.round(76-(y-65)*56/549);
  const edges=[],links=new Map(),roads={},places={};
  function join(a,b,id){
    edges.push([a,b]);
    for(const [p,q] of [[a,b],[b,a]]){
      if(!links.has(p))links.set(p,[]);
      links.get(p).push({q,id,weight:distance(p,q)});
    }
  }
  function side(key,points){
    const mid=(points.length-1)/2;
    places[key]=points.slice(1,-1);
    for(const [part,route] of [[1,points.slice(0,mid+1)],[2,points.slice(mid)]]){
      const id=key+part;
      roads[id]=route;
      for(let i=1;i<route.length;i++)join(route[i-1],route[i],id);
    }
  }
  const xs=[...new Set(tanks.map(v=>v[0]))].sort((a,b)=>a-b);
  const ys=[...new Set(tanks.map(v=>v[1]))];
  for(const y of [65,614])side(y===65?'N':'S',[west(y),...xs.slice(0,4),232,...xs.slice(4),398].map(x=>x+','+y));
  for(const key of ['W','E'])side(key,[65,...ys.slice(0,2),310,...ys.slice(2),614].map(y=>(key==='W'?west(y):398)+','+y));
  join(depot,gate,'FS');join(gate,'398,614','FS');
  function route(tank,wind,closed=[]){
    if(!Number.isInteger(tank)||tank<1||tank>8||!Object.hasOwn(directions,wind))return null;
    const [x,y]=tanks[tank-1],[dx,dy]=directions[wind],origin=x+','+y;
    const off=new Set(closed);
    const remaining=new Set(links.keys()),cost=new Map([[depot,0]]),previous=new Map();
    for(const p of off)remaining.delete(p);
    while(remaining.size){
      let p,best=Infinity;
      for(const k of remaining)if(cost.get(k)<best){p=k;best=cost.get(k)}
      if(!p)break;
      remaining.delete(p);
      for(const {q,id,weight} of links.get(p)){
        if(off.has(id)||!remaining.has(q))continue;
        const candidate=best+weight;
        if(candidate<(cost.get(q)??Infinity)){cost.set(q,candidate);previous.set(q,p)}
      }
    }
    // Training rule only. Rank reachable points on the wind-facing road by
    // straight-line separation from the tank, breaking ties by driving distance.
    const options=places[wind].filter(p=>{
      const [a,b]=xy(p);
      const axial=(a-x)*dx+(b-y)*dy, lateral=Math.abs((a-x)*dy-(b-y)*dx);
      return axial>0&&lateral<=axial;
    }).sort((a,b)=>distance(a,origin)-distance(b,origin)||(cost.get(a)??Infinity)-(cost.get(b)??Infinity));
    const p=options.find(point=>cost.has(point));
    if(!p)return null;
    const path=[];
    for(let k=p;k;k=previous.get(k))path.unshift(k);
    return {p,path,length:Math.round(cost.get(p)),distance:distance(p,origin),image:true,alternate:p!==options[0]};
  }
  function entry(pressure,minutes,now){
    if(!Number.isFinite(pressure)||pressure<=0||!Number.isInteger(minutes)||minutes<1||minutes>120)throw Error('Invalid drill input');
    return {pressure,measured:now,entered:now,due:now+minutes*60000};
  }
  function remaining(row,now){
    return Math.max(0,Math.ceil((row.due-now)/1000));
  }
  // Constant image-space speed, independent of segment lengths.
  const speed=0.21;
  function position(path,elapsed){
    let d=Math.max(0,elapsed)*speed;
    for(let i=1;i<path.length;i++){
      const segment=distance(path[i-1],path[i]);
      if(d+1e-7<segment){
        const [x,y]=xy(path[i-1]),[a,b]=xy(path[i]);
        return {x:x+(a-x)*d/segment,y:y+(b-y)*d/segment,done:false};
      }
      d-=segment;
    }
    const [x,y]=xy(path.at(-1));return {x,y,done:true};
  }
  return {edges,roads,places,route,entry,remaining,directions,depot,gate,tanks,position,length,speed,xy};
})();
if(typeof module!=='undefined')module.exports=Drill;
