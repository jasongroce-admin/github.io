import {test} from 'node:test';
import assert from 'node:assert/strict';
import {turnoutArmPose,gripAnatomy} from './arm-sprite.js';
import {handPose,nozzleGripPose} from './tool-hands.js';
import {nozzlePose} from './room-water.js';

const W=1120,H=600;
const vec=(a,b)=>({x:b.x-a.x,y:b.y-a.y});
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const length=a=>Math.hypot(a.x,a.y);
const near=(a,b,margin=1e-7)=>assert.ok(length(vec(a,b))<margin);
const corners=[{x:15,y:19},{x:1101,y:20},{x:35,y:550},{x:1085,y:546},{x:560,y:285}];

test('turnout sleeve narrows toward the wrist and bends without separating from it',()=>{
 for(const side of [0,1]){
  const start={x:side?847:456,y:650},wrist={x:673,y:505};
  const arm=turnoutArmPose(start,wrist,80,side);
  near(arm.center(0),start);near(arm.center(1),wrist);
  const d=vec(start,wrist),out={x:-d.y/length(d),y:d.x/length(d)};
  assert.equal(Math.sign(dot(vec(start,arm.elbow),out)),side===0?-1:1);
  assert.ok(arm.width(0)>arm.width(.5)&&arm.width(.5)>arm.width(1));
  assert.ok(Math.abs(dot(arm.axis,arm.cross))<1e-8);
 }
});
test('four individual grasps curl across the tool, with a distinct connected thumb',()=>{
 const hand={x:60,y:70},wrist={x:45,y:94},axis={x:.8,y:.6};
 for(const side of [0,1])for(const kind of ['shaft','barrel','thermal']){
  const g=gripAnatomy(wrist,hand,axis,38,side,kind,side===0?1:-1);
  const axialPositions=g.fingers.map(f=>dot(vec(hand,f[1]),axis));
  assert.equal(new Set(axialPositions).size,4);
  for(const f of g.fingers){
   assert.ok(dot(vec(hand,f[0]),g.wrap)<0);
   assert.ok(dot(vec(hand,f[2]),g.wrap)>0);
   assert.ok(length(vec(f[2],f[3]))<5);
  }
  assert.ok(length(vec(g.thumb[0],wrist))<15);
  near(g.at(0,0),hand);
 }
});
test('pike stays in a consistent two-hand grip through the pullback and strike',()=>{
 for(const a of corners)for(const progress of [null,.21,.38,.55,.73,.90]){
  const p=handPose('pike',a,W,H,{progress});
  const grips=p.hands.map((h,i)=>gripAnatomy(p.cuffs[i],h,p.axis,i?37:31,i,'shaft',i?-1:1));
  assert.ok(dot(grips[0].wrap,grips[1].wrap)<-.999);
  near(grips[0].at(0,0),p.hands[0]);near(grips[1].at(0,0),p.hands[1]);
  assert.ok(p.starts[0].x<p.starts[1].x);
  if(progress===.55)near(p.tip,a);
 }
});
test('nozzle grip keeps its support and bail wrist on their assigned face at steep aim',()=>{
 for(const a of corners)for(const flow of [0,.25,.65,1]){
  const p=nozzlePose(a,W,H,{flow}),q=nozzleGripPose(p,W,H);
  assert.ok(dot(vec(q.cuffs[0],q.hands[0]),p.cross)>9);
  const valveCross={x:q.bailAxis.y,y:-q.bailAxis.x};
  assert.ok(dot(vec(q.cuffs[1],q.hands[1]),valveCross)>9);
  assert.ok(q.hands.every((h,i)=>Math.abs(length(vec(q.cuffs[i],h))-35)<1e-8));
 }
});
