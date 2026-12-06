import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLadderLevel,point as P,stepLot,sub,dot} from './world.js';
import {camera,figureProject,project} from './view.js';
import {worldLegs} from './legs.js';
import {responderPose} from './responder-art.js';
import {turnoutCoat,turnoutSleeve,turnoutTrousers,turnoutInk} from './turnout-coat.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const center=v=>v.reduce((r,p)=>P(r.x+p.x/v.length,r.y+p.y/v.length,r.z+p.z/v.length),P(0,0,0));
const pose=(s)=>{
 const c=camera(s.p,-Math.PI*.5,-.17,'third');
 return responderPose(s,c,figureProject(c,s.p),null,p=>project(c,p),worldLegs(s.p,s.bodyYaw,s.feet,s.pace));
};
const valid=faces=>faces.every(f=>f.v.length>=3&&f.v.every(p=>[p.x,p.y,p.z].every(Number.isFinite))&&
 Math.abs(Math.hypot(f.n.x,f.n.y,f.n.z)-1)<1e-8);

test('the turnout coat covers the hip and wraps each visible angle in integrated reflective fabric',()=>{
 const s=createLadderLevel('easy');
 for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  s.bodyYaw=yaw;
  const {world,motion}=pose(s),coat=turnoutCoat(world,motion);
  assert.ok(valid(coat.faces));
  for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   const p=coat.pos(0,a);
   assert.ok(p.y<world.baseHip.y-.09);
   assert.ok(p.y>world.baseHip.y-.204);
   assert.ok(distance(p,coat.pos(0,a+2*Math.PI))<1e-8);
  }
  const band=coat.faces.filter(x=>x.color===turnoutInk.silver&&!x.detail);
  assert.equal(band.length,20,'silver shares the main mesh and runs through every quadrant');
  assert.ok(coat.faces.some(x=>x.color===turnoutInk.flap&&x.detail));
  assert.ok(coat.faces.some(x=>x.color===turnoutInk.brass&&x.detail));
  assert.ok(coat.faces.filter(x=>dot(sub(center(x.v),s.p),world.d)<-.08&&x.detail).length>=15,'back and side tailoring are not front-only');
 }
});

test('the two elbow sleeves and trouser shells remain sewn to the rig during movement',()=>{
 const s=createLadderLevel('easy');
 for(let frame=0;frame<106;frame++){
  const direction=frame<37?P(.36,0,.92):frame<76?P(1,0,0):P(0,0,0);
  stepLot(s,{move:direction,cameraYaw:0});
  if(frame%6!==0)continue;
  const {world,limbs}=pose(s);
  for(let i=0;i<2;i++){
   const elbow=world.elbows[i],h=world.hands[i];
   const cuff=P(elbow.x+(h.x-elbow.x)*.85,elbow.y+(h.y-elbow.y)*.85,elbow.z+(h.z-elbow.z)*.85);
   const sleeve=turnoutSleeve(world.shoulders[i],elbow,cuff,world.r,world.d,i);
   const leg=turnoutTrousers(limbs[i],world.d,world.r,i);
   assert.ok(valid(sleeve.faces)&&valid(leg.faces));
   assert.ok(distance(center(sleeve.faces.find(x=>x.v.length===12&&x.color===turnoutInk.cuff).v),cuff)<1e-8);
   assert.ok(distance(center(leg.faces.find(x=>x.v.length===12&&x.color===turnoutInk.inside).v),limbs[i].ankle)<.03);
   assert.ok(sleeve.faces.filter(x=>x.color===turnoutInk.silver&&!x.detail).length>=24);
   assert.equal(leg.faces.filter(x=>x.color===turnoutInk.silver&&!x.detail).length,12);
  }
 }
});
