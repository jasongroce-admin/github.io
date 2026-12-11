import {test} from 'node:test';
import assert from 'node:assert/strict';
import {point as P,EN,RES,LOWER,UPPER,FRONT,BACK,TARGETS,trace,groundDist,moveBody,inside,hoseRoute,rescue,readyRescue,createLot,stepLot} from './world.js';
import {camera,project,pick} from './view.js';
const frame=(s,count,input)=>{for(let n=0;n<count;n++)stepLot(s,input);};
test('the front and side of the actual house can block water aimed at the rear',()=>{
 const target=TARGETS[2].p;
 assert.equal(trace(P(.50,1.65,-4),target).surface,'front');
 assert.equal(trace(P(7,1.3,3.45),target).surface,'right');
 assert.equal(trace(P(.50,1.65,9),target).surface,'back');
 const s=createLot();s.p=P(.50,0,-4);
 frame(s,117,{view:'first',aim:{p:target},spray:true});
 assert.ok(s.zones[2].heat>=TARGETS[2].heat);assert.equal(s.lastHit.label,'Blocked by siding');
});
test('walk collision stops you at the wall, while a free corner and a hose route remain walkable',()=>{
 let p=P(-4,0,-1);
 for(let i=0;i<60;i++)p=moveBody(p,0,.12);
 assert.ok(p.z<=FRONT-.35);assert.equal(inside(p),false);
 for(let i=0;i<100;i++)p=moveBody(p,-.054,0);
 for(let i=0;i<90;i++)p=moveBody(p,0,.12);
 assert.ok(p.x<LOWER.x-.35&&p.z>BACK);
 const route=hoseRoute(P(8,.55,-5),P(-4,1,9));assert.ok(route.length>2);
 assert.ok(route.slice(1).every((q,i)=>!trace(P(route[i].x,.12,route[i].z),P(q.x,.12,q.z),false)));
});
test('actual pick points land on the visible porch and roof, not a flat shared plane',()=>{
 const front=P(0,0,-8),side=P(9,0,1.75);
 for(const [p,yaw,pitch,zone] of [[front,0,0,TARGETS[0]],[side,-Math.PI/2,.3,TARGETS[1]]]){
  const c=camera(p,yaw,pitch,'first'),q=project(c,zone.p);assert.ok(q);
  const hit=pick(c,q.x,q.y);assert.equal(hit.surface,zone.surface);
  assert.ok(Math.hypot(hit.p.x-zone.p.x,hit.p.y-zone.p.y,hit.p.z-zone.p.z)<.005);
 }
});
test('rescue validity is identical across views and the resident follows an actual route',()=>{
 const s=createLot();s.p=P(RES.x,0,BACK+2);
 assert.ok(!readyRescue(s));assert.equal(rescue(s),false);
 s.p=P(RES.x,0,RES.z+.4);assert.equal(rescue(s),true);
 const way=[P(-8,0,-5),P(.0,0,-5),P(EN.x,0,EN.z+1.5)];
 for(const [j,t] of way.entries())for(let k=0;k<460;k++){
  if(s.resident.state==='safe')break;
  const dx=t.x-s.p.x,dz=t.z-s.p.z,l=Math.hypot(dx,dz);
  stepLot(s,{view:j===0?'third':'first',move:l>.16?P(dx/l,0,dz/l):P(0,0,0)});
 }
 assert.equal(s.resident.state,'safe');
});
test('one whole call can be cleared across both views with finite water',()=>{
 const s=createLot();
 function go(target,spec='third'){
  for(let n=0;n<450;n++){
   const dx=target.x-s.p.x,dz=target.z-s.p.z,d=Math.hypot(dx,dz);
   if(d<.25){frame(s,14,{view:spec});return;}
   stepLot(s,{view:spec,move:P(dx/d,0,dz/d)});
  }
  throw Error('waypoint not reachable '+JSON.stringify(target));
 }
 const goal=(i,v)=>{
  const z=s.zones[i],p=z.p;
  frame(s,143,{view:v,aim:{p},spray:true});
  assert.equal(z.lit,false,z.name);
 };
 go(P(9,0,1.4));goal(1,'first');
 go(P(9,0,8.8));go(P(.6,0,8.8));goal(2,'third');
 go(P(-8.25,0,8.5));go(P(-8.25,0,-2.8));assert.equal(rescue(s),true);
 go(P(-5.9,0,-3.8));goal(0,'first');
 go(P(EN.x-.75,0,EN.z+1.73),'first');frame(s,250,{view:'third'});
 assert.equal(s.resident.state,'safe');assert.equal(s.status,'clear');assert.ok(s.water>0);
});
test('hose clears the tree and parked engine around the far side',async()=>{
 const {TREE,TRUCK}=await import('./world.js');
 const from=P(EN.x-.5,.61,TRUCK.max.z+.021);
 for(const to of [P(5.5,1,8.6),P(13,1,-9.4),P(-8,1,-6.8)]){
  const route=hoseRoute(from,to);
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((TREE.x-a.x)*dx+(TREE.z-a.z)*dz)/(dx*dx+dz*dz)));
   assert.ok(Math.hypot(a.x+dx*t-TREE.x,a.z+dz*t-TREE.z)>.64);
   assert.equal(trace(P(a.x,.11,a.z),P(b.x,.11,b.z),false,true),null);
  }
 }
});

test('ground nozzle aims above the eave and puts out an opened roof pocket from the ladder landing',async()=>{
 const {createLadderLevel,launch}=await import('./world.js');
 const {frameTarget,MID,CY}=await import('./view.js');
 const s=createLadderLevel('easy'),z=s.zones[0];
 s.p=P(4.55,0,2.24);s.structure.tool='nozzle';s.safety.command='assigned';
 Object.assign(z,{heat:94,lit:true,breached:true,exposed:true,opened:1});
 const {yaw,pitch}=frameTarget(s.p,z.p,'third',0,true);
 const view=camera(s.p,yaw,pitch,'third',0,s.p,1,0,true),q=project(view,z.p);
 assert.ok(Math.hypot(q.x-MID,q.y-CY)<48);
 const aim=pick(view,q.x,q.y);
 assert.equal(aim.surface,z.surface);assert.ok(launch(s,aim).t>.65);
 frame(s,190,{view:'third',aim,spray:true});
 assert.equal(z.lit,false);assert.ok(z.heat<10);assert.equal(s.lastWet.label,z.name);
});

test('ground nozzle strikes a sealed roof without wetting the hidden pocket',async()=>{
 const {createLadderLevel}=await import('./world.js');
 const s=createLadderLevel('easy'),z=s.zones[0];
 s.p=P(4.55,0,2.24);s.structure.tool='nozzle';
 Object.assign(z,{heat:94,lit:true,breached:true});
 frame(s,180,{view:'third',aim:{p:z.p,surface:z.surface},spray:true});
 assert.equal(z.lit,true);assert.equal(z.wet,0);assert.match(s.lastHit.label,/pocket is still sealed/);
});
