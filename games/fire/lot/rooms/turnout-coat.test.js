import {test} from 'node:test';
import assert from 'node:assert/strict';
import {turnoutFabricPose,gripAnatomy,drawWovenTurnout} from './arm-sprite.js';
import {handPose,nozzleGripPose} from './tool-hands.js';
import {nozzlePose} from './room-water.js';

const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=p=>Number.isFinite(p.x)&&Number.isFinite(p.y);
const dot=(a,b)=>a.x*b.x+a.y*b.y,delta=(a,b)=>({x:b.x-a.x,y:b.y-a.y});

test('the cloth has room for the arm while the inner cuff stays attached to the wrist',()=>{
 for(const side of [0,1])for(const tension of [0,.45,1])for(const width of [27,60,82]){
  const start={x:side?858:440,y:650},wrist={x:676,y:517},hand={x:645,y:490};
  const p=turnoutFabricPose(start,wrist,hand,width,side,tension);
  assert.deepEqual(p.center(0),start);
  assert.deepEqual(p.center(1),wrist);
  assert.deepEqual(p.wristlet(0,0),wrist);
  const sleeve=(t)=>length(p.at(t,-1),p.at(t,1));
  assert.ok(sleeve(.22)>sleeve(.90)*1.22);
  assert.ok(length(p.wristlet(0,-1),p.wristlet(0,1))<sleeve(.99));
  assert.ok(dot(delta(wrist,p.wristlet(.175,0)),delta(wrist,hand))>0);
  assert.ok(p.end>.92&&p.end<.96);
 }
});

test('stretching changes folds and body shape but does not slide the knit or glove',()=>{
 const start={x:540,y:655},wrist={x:793,y:423},hand={x:836,y:407},width=76;
 for(const side of [0,1]){
  const rest=turnoutFabricPose(start,wrist,hand,width,side,0),stretch=turnoutFabricPose(start,wrist,hand,width,side,1);
  assert.ok(length(rest.at(.31,-.88),stretch.at(.31,-.88))>2);
  assert.ok(rest.bent>stretch.bent+.04);
  assert.deepEqual(rest.wristlet(.18,1),stretch.wristlet(.18,1));
 }
});

test('room tool carry and action sleeves have finite outlines in desktop and portrait',()=>{
 let vertices=0;
 const g={beginPath(){},closePath(){},fill(){},stroke(){},
  moveTo(x,y){assert.ok(valid({x,y}));vertices++;},lineTo(x,y){assert.ok(valid({x,y}));vertices++;},
  createLinearGradient(...p){assert.ok(p.every(Number.isFinite));return {addColorStop(){}}}
 };
 const H=600;
 for(const W of [232,390,1120,1900])for(const u of [.07,.49,.89])for(const i of [0,1]){
  const aim={x:W*u,y:220+u*133},pike=handPose('pike',aim,W,H,{progress:.55}),q=nozzlePose(aim,W,H,{flow:.9}),nz=nozzleGripPose(q,W,H);
  for(const [pose,axis] of [[pike,pike.axis],[nz,i?nz.bailAxis:q.axis]]){
   const grip=gripAnatomy(pose.cuffs[i],pose.hands[i],axis,40*pose.scale,i);
   drawWovenTurnout(g,grip,pose.starts[i],80*pose.scale,.7);
  }
 }
 assert.ok(vertices>15000);
});
