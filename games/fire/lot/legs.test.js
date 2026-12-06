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
 assert.ok(Math.abs(b.hip.x-a.hip.x-.152)<1e-9);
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
test('left, right and diagonal commands keep both bones at the same length',async()=>{
 const {THIGH,SHIN}=await import('./legs.js');
 const {createLot,stepLot}=await import('./world.js');
 const commands=[[0,1,0],[1,1,Math.SQRT1_2],[1,0,1],[1,-1,Math.SQRT1_2],
  [0,-1,0],[-1,-1,Math.SQRT1_2],[-1,0,1],[-1,1,Math.SQRT1_2],[0,0,0]];
 for(const jog of [false,true])for(const aim of [null,P(-8,1,-3)]){
  const s=createLot();s.p=P(-8,0,-8);s.feet=legState(s.p);
  for(const [x,z,sideInput] of commands)
   for(let i=0;i<32;i++){
    stepLot(s,{view:'third',move:P(x,0,z),sideInput,jog:Boolean(jog),aim,spray:Boolean(aim)},1/60);
    for(const b of worldLegs(s.p,s.bodyYaw,s.feet,s.pace)){
     assert.ok(b.hip.y>.76,`deep dip for ${x},${z}, got ${b.hip.y}`);
     assert.ok(Math.abs(d(b.hip,b.knee)-THIGH)<1e-8,`thigh stretched for ${x},${z}`);
     assert.ok(Math.abs(d(b.knee,b.ankle)-SHIN)<1e-8,`shin stretched for ${x},${z}`);
    }
   }
 }
});
test('side and diagonal foot plants stay closer than the straight-ahead stride',async()=>{
 const {createLot,stepLot}=await import('./world.js');
 function stride(x,z,sideInput){
  const s=createLot();s.p=P(-9,0,-8);s.feet=legState(s.p);
  let sum=0,n=0;
  for(let i=0;i<80;i++){
   const before=s.feet.swing;
   stepLot(s,{view:'third',move:P(x,0,z),sideInput},1/60);
   if(i>25&&before!==s.feet.swing&&s.feet.walking){sum+=d(...s.feet.boots);n++;}
  }
  assert.ok(n>=2);
  return sum/n;
 }
 const forward=stride(0,1,0);
 for(const x of [-1,1]){
  assert.ok(stride(x,0,1)<forward*.84);
  assert.ok(stride(x,1,Math.SQRT1_2)<forward*.89);
 }
});

test('grounded turnout gait uses heel contact and toe push-off without moving its planted footprint',async()=>{
 const {createStructureCall,stepLot}=await import('./world.js');
 const s=createStructureCall('easy','sage',true);s.p=P(-10,0,-8);
 s.bodyYaw=0;s.aimYaw=0;s.feet=legState(s.p,0);
 const input={view:'third',cameraYaw:0,forwardInput:1,move:P(0,0,1)};
 let heel=0,toe=0,checked=0,transfer=0;
 for(let i=0;i<119;i++){
  const r=s.feet,planted=1-r.swing,boot=r.boots[planted],walking=r.walking;
  stepLot(s,input);
  const {foot,heel:h,toe:t}=worldLegs(s.p,s.bodyYaw,s.feet,s.pace)[planted];
  if(i>20&&walking&&planted===1-r.swing&&r.walking){
   assert.deepEqual(foot,boot);
   assert.ok(h.y===0||t.y===0,'the support foot keeps a heel or a toe on the ground');
   heel=Math.max(h.y,heel);toe=Math.max(t.y,toe);checked++;
   transfer=Math.max(Math.hypot(r.hips.x,r.hips.z),transfer);
  }
 }
 assert.ok(checked>70&&heel>.010&&toe>.008,JSON.stringify({checked,heel,toe,transfer}));
 assert.ok(transfer>.012&&transfer<.061);
 for(let i=0;i<40;i++)stepLot(s);
 const visible=worldLegs(s.p,s.bodyYaw,s.feet,0);
 assert.ok(visible.every(x=>x.heel.y===0&&x.toe.y===0));
});

test('a move pressed during a standing pivot resumes the airborne boot and keeps the other fixed',async()=>{
 const {setStandingFeet}=await import('./legs.js');
 const p=P(0,0,0),r=legState(p,0);
 walkFeet(r,p,0,0,false,1/60,0,false,0,false,false,true);
 r.idle=.2;
 for(let i=0;i<8;i++)setStandingFeet(r,p,Math.PI/2,0,1/60);
 assert.ok(r.replant&&r.boots[r.replant.i].y>.018);
 const index=r.replant.i,held={...r.boots[1-index]};
 walkFeet(r,P(.019,0,0),.019,0,false,1/60,Math.PI/2,false,0,false,false,true);
 assert.equal(r.swing,index);assert.deepEqual(r.boots[1-index],held);
 assert.equal(r.replant,null);
});
