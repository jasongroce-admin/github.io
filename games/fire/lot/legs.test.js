import {test} from 'node:test';
import assert from 'node:assert/strict';
import {jointLeg,legState,walkFeet,worldLegs} from './legs.js';
const P=(x,y,z)=>({x,y,z});
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
test('the visible knee connects a fixed thigh and shin to the grounded ankle',()=>{
 const hip=P(0,.88,0),ankle=P(.18,.12,.33),knee=jointLeg(hip,ankle,P(0,0,1));
 assert.ok(Math.abs(d(hip,knee)-.485)<1e-9);
 assert.ok(Math.abs(d(knee,ankle)-.46)<1e-9);
 assert.ok(knee.z>0);
});
test('the supporting boot does not move while the other boot lifts and then plants',()=>{
 const start=P(0,0,0),rig=legState(start),stance={...rig.boots[0]};
 for(let i=1;i<=8;i++)walkFeet(rig,P(-i*.04,0,0),-.04,0,false,1/60);
 assert.deepEqual(rig.boots[0],stance);
 assert.ok(rig.boots[1].y>.05);
 for(let i=9;i<=20;i++)walkFeet(rig,P(-i*.04,0,0),-.04,0,false,1/60);
 assert.equal(rig.swing,0);assert.equal(rig.boots[1].y,0);
 const locked={...rig.boots[1]},out=worldLegs(P(-.8,0,0),-Math.PI/2,rig,.8);
 assert.deepEqual(out[1].foot,locked);assert.equal(out[1].heel.y,0);assert.equal(out[1].toe.y,0);
 assert.ok(out[1].ankle.y>0&&out[1].hip.y>out[1].ankle.y);
});
test('after a stop the rig repositions at most one boot, and the shin follows its projected bone',async()=>{
 const {setStandingFeet,segmentSpritePose}=await import('./legs.js');
 const p=P(3,0,1),r=legState(p);
 r.boots[0]=P(2.38,0,1.12);r.idle=.3;
 const locked={...r.boots[1]};
 for(let i=0;i<7;i++)setStandingFeet(r,p,Math.PI/2,0,1/60);
 assert.deepEqual(r.boots[1],locked);assert.ok(r.boots[0].y>0);
 const t=segmentSpritePose({x:0,y:0,k:111},{x:50,y:50,k:95},.27);
 assert.ok(Math.abs(t.angle+Math.PI/4)<1e-9);assert.ok(t.width>27&&t.width<30);
});
test('a quick reversal plants the closer boot and swings the other leg',()=>{
 const r=legState(P(0,0,0));
 r.boots[0]=P(-.26,0,.12);r.boots[1]=P(.02,0,-.12);
 r.dir=P(-1,0,0);r.swing=1;r.walking=true;
 const keep={...r.boots[1]};
 walkFeet(r,P(.034,0,0),.034,0,false,1/60);
 assert.equal(r.swing,0);assert.deepEqual(r.boots[1],keep);
});
test('in a neutral stance hips sit closer together and neither knee pushes outward',async()=>{
 const {worldLegs}=await import('./legs.js');
 const p=P(0,0,0),s=legState(p);
 s.boots=[P(-.092,0,0),P(.092,0,0)];
 const [a,b]=worldLegs(p,0,s,0);
 assert.ok(Math.abs(b.hip.x-a.hip.x-.166)<1e-9);
 assert.ok(a.knee.x>-.092&&b.knee.x<.092);
 assert.ok(a.knee.z>0&&b.knee.z>0);
});
test('a steady walk has human-scale cadence instead of tiny rapid steps',async()=>{
 const {createLot,stepLot}=await import('./world.js');
 const s=createLot();
 s.p=P(-8,0,-8);s.feet=legState(s.p);
 let steps=0,prev=s.feet.swing,lowest=0;
 for(let i=0;i<240;i++){
  stepLot(s,{view:'third',move:P(1,0,0)},1/60);
  if(i>60&&prev!==s.feet.swing)steps++;
  if(i>60)lowest=Math.min(lowest,s.feet.sway);
  prev=s.feet.swing;
 }
 assert.ok(steps>=7&&steps<=10,`expected natural cadence, got ${steps} plants in 3 s`);
 assert.ok(lowest>=-.0641);
});
test('walking through a right angle and stopping keeps a support boot on the ground',async()=>{
 const {createLot,stepLot}=await import('./world.js');
 const s=createLot();s.p=P(-8,0,-8);s.feet=legState(s.p);
 for(let i=0;i<186;i++){
  const [a,b]=s.feet.boots.map(x=>({...x}));
  stepLot(s,{view:'third',move:i<60?P(1,0,0):i<111?P(0,0,1):P(0,0,0)},1/60);
  const still=(x,y)=>x.y===0&&d(x,y)<1e-7;
  assert.ok(still(a,s.feet.boots[0])||still(b,s.feet.boots[1]),`lost both supports at frame ${i}`);
 }
 assert.ok(s.feet.boots.every(b=>b.y===0));
 assert.equal(s.feet.walking,false);
 const [a,b]=worldLegs(s.p,s.bodyYaw,s.feet,0);
 assert.ok(d(a.hip,b.hip)<.17);
});
