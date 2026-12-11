import test from 'node:test';
import assert from 'node:assert/strict';
import {ladderArmRig,ladderHandFrame} from './structure-art.js';
import {turnoutFabricPose} from './rooms/arm-sprite.js';
import {waterNotice} from './rooms/water-status.js';
import {makeRoomGame,roomsStep} from './rooms/model.js';
test('ladder sleeves stay proportionate and the rig bends toward either elbow',()=>{
 for(const w of [10,27,55])for(const side of [-1,1])for(const reach of [0,.5,1]){
  const hand={x:300,y:225};
  const {elbow,cuff,base}=ladderArmRig(hand,side,reach,w);
  assert.ok(Math.hypot(base.x-hand.x,base.y-hand.y)<w*4.5);
  assert.ok(Math.sign(elbow.x-hand.x)===side&&base.y>elbow.y&&elbow.y>cuff.y);
  const coat=turnoutFabricPose(base,cuff,hand,w,side<0?0:1,reach,elbow);
  assert.deepEqual(coat.center(0),base);
  assert.deepEqual(coat.center(1),cuff);
  assert.ok(Number.isFinite(coat.at(.5,1).x));
 }
 const planted=ladderHandFrame(.18,-1);
 assert.equal(planted.h,ladderHandFrame(.19,-1).h);
 assert.equal(planted.reach,0);
});
test('sustained indoor spray runs to empty and can refill without restarting',()=>{
 const state=makeRoomGame('cottage','overhaul','inside');
 state.tool='nozzle';
 for(let i=0;i<25*60;i++)roomsStep(state,{spray:true},1/60);
 assert.equal(state.waterOn,false);
 assert.match(waterNotice(state.water,false),/Out of water/);
 [state.x,state.z]=state.model.engine;
 for(let i=0;i<8*60;i++)roomsStep(state,{},1/60);
 assert.equal(state.water,100);
 assert.equal(waterNotice(state.water,true),'');
 roomsStep(state,{spray:true},1/60);
 assert.equal(state.waterOn,true);
});

test('one glove stays planted while the other crosses between rungs',()=>{
 for(let h=0;h<3.7;h+=.003){
  const states=[-1,1].map(side=>ladderHandFrame(h,side));
  assert.ok(states.some(x=>x.ready&&x.reach===0));
 }
 for(const side of [-1,1]){
  const hand={x:300,y:225}, w=32;
  const r=ladderArmRig(hand,side,.5,w);
  assert.ok(Math.hypot(r.base.x-hand.x,r.base.y-hand.y)<w*3.3);
 }
});

test('porch ignition is left of door trim and scorch stays after cooling',async()=>{
 const {createLot,stepLot,LOWER,UPPER}=await import('./world.js');
 const s=createLot(),z=s.zones.find(z=>z.id==='porch');
 assert.ok(z.p.x+.28<LOWER.x+(UPPER.x-LOWER.x)*.365);
 const before=z.scorch;stepLot(s);
 assert.ok(z.scorch>before);
 z.heat=0;z.lit=false;const after=z.scorch;
 for(let i=0;i<360;i++)stepLot(s);
 assert.equal(z.scorch,after);
});
