import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handPose,nozzleGripPose,visibleThumb} from './tool-hands.js';
import {gripAnatomy} from './arm-sprite.js';
import {nozzlePose} from './room-water.js';
import {ladderHandFrame} from '../structure-art.js';
import {LADDER} from '../structure.js';

const W=1120,H=600,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dot=(a,b)=>a.x*b.x+a.y*b.y,between=(a,b)=>({x:b.x-a.x,y:b.y-a.y});

test('pike strikes leave both gloves in the same material grips through the full action',()=>{
 for(const w of [232,440,1120,1700])for(const left of [true,false]){
  const a={x:w*(left?.13:.89),y:280};
  const baseline=handPose('pike',a,w,H).gripAt;
  for(const progress of [null,.25,.4,.55,.8,1]){
   const p=handPose('pike',a,w,H,{progress}),len=dist(p.base,p.tip);
   assert.deepEqual(p.gripAt,baseline);
   for(const [i,h] of p.hands.entries()){
    const v=between(p.base,h);
    assert.ok(Math.abs(dot(v,p.axis)/len-baseline[i])<1e-8);
    assert.ok(Math.abs(dot(v,p.cross))<1e-8);
   }
   if(progress===.55)assert.ok(dist(p.tip,a)<1e-8);
  }
 }
});

test('portrait scale keeps scanner contacts and nozzle cuffs proportional without altering aim',()=>{
 const wide=handPose('thermal',{x:W*.5,y:295},W,H);
 for(const w of [232,380,720]){
  const target={x:w*.5,y:295}, t=handPose('thermal',target,w,H);
  assert.ok(t.scale<=1&&t.scale>0);
  assert.ok(Math.abs(dist(...t.hands)/dist(...wide.hands)-t.scale)<1e-8);
  assert.ok(t.hands.every(p=>p.x>0&&p.x<w&&p.y<H));
  for(const flow of [0,1]){
   const n=nozzlePose(target,w,H,{flow}),r=nozzleGripPose(n,w,H);
   assert.deepEqual(n.target,target);
   assert.ok(r.hands.every((h,i)=>Math.abs(dist(h,r.cuffs[i])-35*r.scale)<1e-8));
   assert.ok(r.hands.every(h=>Number.isFinite(h.y)&&h.x>0&&h.x<w));
  }
 }
});

test('one climbing glove is fixed to a real rung while the other opens',()=>{
 const highest=.18+Math.floor((LADDER.topY-.18)/LADDER.rung)*LADDER.rung;
 const advancing=[-1,1].map(()=>[]);
 for(let n=0;n<=290;n++){
  const climb=n*LADDER.topY/290,frames=[-1,1].map(side=>ladderHandFrame(climb,side));
  assert.ok(frames.some(x=>x.ready),'never both hands leave their support');
  for(const [i,f] of frames.entries()){
   assert.ok(f.h>=.18&&f.h<=highest+1e-8);
   assert.ok(f.reach>=0&&f.reach<=1+1e-8);
   if(f.ready)assert.ok(Math.abs((f.h-.18)/LADDER.rung-Math.round((f.h-.18)/LADDER.rung))<1e-8);
   if(advancing[i].length)assert.ok(f.h+1e-8>=advancing[i].at(-1));
   advancing[i].push(f.h);
  }
 }
});

test('the visible thumb remains inside and above the grip through steep changes of aim',()=>{
 for(const w of [232,390,W])for(const y of [35,282,548])for(const pos of [.05,.5,.95]){
  const aim={x:w*pos,y},p=handPose('pike',aim,w,H,{progress:.55});
  const n=nozzlePose(aim,w,H,{flow:1}),q=nozzleGripPose(n,w,H);
  for(const [pose,axes] of [[p,[p.axis,p.axis]],[q,[n.axis,q.bailAxis]]]){
   for(const [i,hand] of pose.hands.entries()){
    const r=gripAnatomy(pose.cuffs[i],hand,axes[i],40*pose.scale,i);
    for(const open of [0,.55,1]){
     const t=visibleThumb(r,open);
     assert.equal(Math.sign(t[3].x-hand.x),i===0?1:-1);
     assert.ok(t[3].y<hand.y-r.size*.22);
     assert.ok(dist(t[0],r.wrist)<r.size*.88);
    }
   }
  }
 }
});
