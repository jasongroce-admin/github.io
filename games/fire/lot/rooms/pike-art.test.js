import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawPikeHands,handPose,pikeMotion} from './tool-hands.js';

const W=1120,H=600,target={x:414,y:292};
const pose=(aim=target,phase=null)=>handPose('pike',aim,W,H,{progress:phase});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('the first-person pike retracts, contacts the aim at impact, and settles',()=>{
 const rest=pose(),pull=pose(target,.25),strike=pose(target,.55),recover=pose(target,.83);
 assert.ok(pull.tip.x>rest.tip.x&&pull.tip.y>rest.tip.y);
 assert.ok(dist(strike.tip,target)<1e-8);
 assert.ok(dist(recover.tip,rest.tip)<dist(recover.tip,target));
 assert.deepEqual(pose(target,1),rest);
 assert.deepEqual(handPose('pike',target,W,H,1).tip,target);
 assert.equal(pikeMotion({progress:.25,reduced:true}).drawback,0);
});

test('both grips stay on the same shaft, forward of distinct connected cuffs',()=>{
 for(const aim of [{x:94,y:95},target,{x:1033,y:535}])for(const phase of [null,.19,.55,.72]){
  const p=pose(aim,phase);
  const along=h=>(h.x-p.base.x)*p.axis.x+(h.y-p.base.y)*p.axis.y;
  const across=h=>(h.x-p.base.x)*p.cross.x+(h.y-p.base.y)*p.cross.y;
  assert.ok(Math.abs(across(p.hands[0]))<1e-8&&Math.abs(across(p.hands[1]))<1e-8);
  assert.ok(along(p.hands[0])>along(p.hands[1])&&along(p.hands[1])>0);
  assert.ok(p.starts[0].x<p.starts[1].x&&p.starts.every(s=>s.y>H));
  for(const i of [0,1]){
   assert.ok(dist(p.starts[i],p.cuffs[i])<dist(p.starts[i],p.hands[i]));
   assert.ok(dist(p.cuffs[i],p.hands[i])<32);
  }
 }
});

test('both grips stay visibly above the bottom edge during a forward idle pose and strike',()=>{
 for(const p of [pose(),pose(target,.55),pose(target,.83)])assert.ok(p.hands.every(h=>h.y<H-21));
});

test('the full drawn rig is finite at low, high, left, and right aim points',()=>{
 const path=[];
 const numbers=(...nums)=>{assert.ok(nums.every(Number.isFinite));path.push(nums);};
 const scalar=()=>{};
 const g={
  createLinearGradient(...nums){numbers(...nums);return {addColorStop:scalar};},
  save:scalar,restore:scalar,beginPath:scalar,closePath:scalar,
  moveTo:numbers,lineTo:numbers,arc:numbers,fill:scalar,stroke:scalar
 };
 for(const aim of [{x:0,y:0},{x:W,y:0},{x:0,y:H},{x:W,y:H}]){
  drawPikeHands(g,null,pose(aim,.55),W,H);
 }
 assert.ok(path.length>140);
});
