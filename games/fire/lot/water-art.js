import {add,clamp,mul,point as P,trace} from './world.js';
import {visualDrop} from './handline.js';

export function waterPoint(origin,velocity,t){
 return add(origin,add(mul(velocity,t),P(0,-4.9*t*t,0)));
}
// Visual envelope only. Damage, reach and consumption still come from the
// original droplets. The visible core stops on the first solid surface.
export function streamPath(flight,age,{pr,device=null,joinTime=.16,join=null,blocked=()=>false}){
 const velocity=add(flight.v,P(0,flight.lift,0));
 const end=Math.min(Math.max(0,age),flight.t);
 if(end<=0)return [];
 const out=[];let prior=flight.start;
 const n=Math.max(3,Math.min(20,Math.ceil(end*70)));
 for(let i=0;i<=n;i++){
  let time=end*i/n,p=waterPoint(flight.start,velocity,time);
  const hit=i>0?trace(prior,p):null;
  if(hit){time-=end/n*(1-clamp(hit.t/(Math.hypot(p.x-prior.x,p.y-prior.y,p.z-prior.z)||1),0,1));p=hit.p;}
  const projected=pr(p);
  const q=device&&join?visualDrop(device,join,projected,time,joinTime):projected;
  const visible=q&&(i===0||!blocked(p));
  out.push(visible?{x:q.x,y:q.y,k:projected?.k??210,u:clamp(time/flight.t,0,1)}:null);
  if(hit)break;
  prior=p;
 }
 return out;
}

export function drawStream(g,points,fan,phase=0){
 // A falloff across the ribbon avoids hard, laser-like bands. Small
 // variations along and across the plume show a moving, aerated stream.
 const spread=u=>fan?.050+.37*u:.051+.098*u;
 const edge=(p,ux,uy,side)=>{
  const norm=Math.hypot(ux,uy)||1;
  const clock=phase-p.u*40, ripples=.85+.14*Math.sin(clock+side*1.19)+.079*Math.sin(clock*1.71+side*2.7);
  const width=clamp(p.k*spread(p.u)*ripples,.68,fan?44:25);
  return [p.x+side*uy/norm*width,p.y-side*ux/norm*width];
 };
 g.save();
 for(let i=0;i<points.length;i++){
  if(!points[i]||!points[i+1])continue;
  const a=points[i],b=points[i+1],v=points[i-1]||a,d=points[i+2]||b;
  const A=edge(a,b.x-v.x,b.y-v.y,1),B=edge(b,d.x-a.x,d.y-a.y,1);
  const C=edge(b,d.x-a.x,d.y-a.y,-1),D=edge(a,b.x-v.x,b.y-v.y,-1);
  const l=[(A[0]+B[0])*.5,(A[1]+B[1])*.5],r=[(C[0]+D[0])*.5,(C[1]+D[1])*.5];
  if(Math.hypot(l[0]-r[0],l[1]-r[1])<.10)continue;
  const paint=g.createLinearGradient(...l,...r);
  for(const [at,ink] of [[0,'#adc9ce00'],[.15,'#b9d5d42b'],[.32,'#d0e2dfad'],[.5,'#f2f8f3ef'],[.67,'#ddebe5c5'],[.84,'#a4c5cd43'],[1,'#a4c5cd00']])paint.addColorStop(at,ink);
  const breakup=Math.max(0,b.u-.50);
  g.globalAlpha=(fan?.54:.94)*(1-breakup*(.70+.61*Math.sin(phase-points[i].u*79)));
  g.fillStyle=paint;
  // A tiny overlap prevents canvas antialias cracks between segments.
  const len=Math.hypot(b.x-a.x,b.y-a.y)||1, dx=(b.x-a.x)/len*.43,dy=(b.y-a.y)/len*.43;
  g.beginPath();g.moveTo(...A);g.lineTo(B[0]+dx,B[1]+dy);g.lineTo(C[0]+dx,C[1]+dy);g.lineTo(...D);g.closePath();g.fill();
 }
 g.restore();
}
