import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoomGame,roomsStep,moveRoom,forward} from './model.js';
import {roomResponderState,stepRoomResponder,roomStrideSupport} from './room-responder.js';
import {worldLegs,THIGH,SHIN} from '../legs.js';
import {insideRoom,projectRoomView,roomView,viewportAim,easeRoomBoom} from './room-view.js';

const dt=1/60;
const setup=()=>{
 const s=makeRoomGame('cottage','smoke','approach');
 Object.assign(s,{x:8,z:14,yaw:0});
 return [s,roomResponderState(s)];
};
const time=(s,r,input,n,work=null)=>{
 for(let i=0;i<n;i++){
  roomsStep(s,{...input,support:(x,z)=>roomStrideSupport(r,x,z)},dt);
  stepRoomResponder(r,s,dt,work);
 }
};
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const res=s=>roomView(s,{W:1120,H:600,mid:289,focal:445});

test('starts with a short step, accelerates, and visibly decelerates through reverse',()=>{
 const [s,r]=setup();
 time(s,r,{go:1},1);
 assert.ok(r.walkingSpeed>.1&&r.walkingSpeed<.6);
 time(s,r,{go:1},20);
 assert.ok(r.walkingSpeed>2.25);
 const facing=r.yaw;
 time(s,r,{go:-1},1);assert.ok(s.speed>0);
 time(s,r,{go:-1},5);assert.ok(Math.abs(s.speed)<1);
 time(s,r,{go:-1},17);assert.ok(s.speed< -1.3&&r.reversing);
 assert.ok(Math.abs(delta(facing,r.yaw))<.12,'backpedaling does not spin the firefighter');
 time(s,r,{},36);
 assert.equal(s.speed,0);assert.equal(s.strafe,0);
 assert.equal(r.feet.walking,false);assert.ok(Math.hypot(r.carry.x,r.carry.y)<.01);
});
test('left and right turn feet and hips in travel without rotating the tool view',()=>{
 for(const side of [-1,1]){
  const [s,r]=setup();const facing=r.yaw;
  time(s,r,{side},1);
  assert.ok(Math.abs(delta(r.yaw,facing))<.16,'body does not snap');
  time(s,r,{side},23);
  assert.ok(Math.abs(delta(r.yaw,side*Math.PI*.5))<.15);
  assert.equal(s.yaw,0);
  assert.equal(Math.sign(s.x-8),side);
 }
});
test('walking at speed holds the support boot on turf and keeps both leg lengths',()=>{
 const [s,r]=setup();
 Object.assign(s,{x:7,z:14.1});Object.assign(r,roomResponderState(s));
 let anchors=0,maxSpan=0;
 for(let i=0;i<118;i++){
  const planted=1-r.feet.swing,boot={...r.feet.boots[planted]};
  time(s,r,{side:1,sprint:true},1);
  if(r.feet.walking&&planted===1-r.feet.swing){
   anchors++;
   assert.equal(d(boot,r.feet.boots[planted]),0);
   assert.equal(r.feet.boots[planted].y,0);
  }
  for(const l of worldLegs(r.root,r.yaw,r.feet,r.pace)){
   maxSpan=Math.max(maxSpan,d(l.hip,l.ankle));
   assert.ok(Math.abs(d(l.hip,l.knee)-THIGH)<1e-6);
   assert.ok(Math.abs(d(l.knee,l.ankle)-SHIN)<1e-6);
  }
 }
 assert.ok(anchors>90);assert.ok(maxSpan<THIGH+SHIN-.005);
});
test('camera rotation cannot instantly swing freely moving momentum onto a new axis',()=>{
 const [s]=setup();for(let i=0;i<15;i++)moveRoom(s,{go:1},dt);
 s.yaw=Math.PI*.5;
 const x=s.x,z=s.z;
 moveRoom(s,{go:1},dt);
 assert.ok(s.x-x>0&&z-s.z>(s.x-x)*2);
});
test('braced aim can orient the body, with first-person crosshair independent of tool carry',()=>{
 const [s,r]=setup();
 const [fx,fz]=forward(s.yaw);const target={x:s.x+2+fx,y:1.4,z:s.z+3*fz};
 s.tool='nozzle';time(s,r,{side:1,spray:true},24,target);
 assert.ok(Math.abs(delta(r.yaw,Math.PI-s.yaw))<.65);
 assert.ok(Math.abs(r.carry.x)<.05&&Math.abs(r.carry.y)<.05);
 Object.assign(s,{x:7.5,z:8.4,yaw:0});
 assert.equal(insideRoom(s.model,s.x,s.z),true);
 const view=res(s);assert.equal(view.mode,'first');
 const pix={x:620,y:340},a=viewportAim(s,view,pix);
 assert.deepEqual(projectRoomView(view,a.world.x,a.world.y,a.world.z).x,pix.x);
 assert.deepEqual(projectRoomView(view,a.world.x,a.world.y,a.world.z).y,pix.y);
});

test('stopping a side step leaves the body facing travel, not snapping toward the camera',()=>{
 for(const side of [-1,1]){
  const [s,r]=setup();
  time(s,r,{side},27);
  time(s,r,{},50);
  assert.ok(Math.abs(delta(r.yaw,side*Math.PI*.5))<.09);
  s.yaw+=.45;
  time(s,r,{},45);
  assert.ok(Math.abs(delta(r.yaw,side*Math.PI*.5-.45))<.09);
 }
});

test('the shoulder camera pulls in before a wall and eases out after the corner',()=>{
 let boom=easeRoomBoom(1,.17,dt);
 assert.equal(boom,.17);
 boom=easeRoomBoom(boom,1,dt);
 assert.ok(boom>.17&&boom<.35);
 for(let i=0;i<36;i++)boom=easeRoomBoom(boom,1,dt);
 assert.ok(boom>.98&&boom<1);
 assert.equal(easeRoomBoom(boom,1,dt,true),1);
});
