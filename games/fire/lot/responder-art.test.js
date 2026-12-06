import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,point as P,stepLot,dot,sub,coupling} from './world.js';
import {camera,figureProject,project} from './view.js';
import {worldLegs} from './legs.js';
import {equipStructure} from './structure.js';
import {responderPose} from './responder-art.js';

const renderPose=(s,yaw,selection=null)=>{
 const c=camera(s.p,yaw,-.17,'third');
 return responderPose(s,c,figureProject(c,s.p),selection,p=>project(c,p),worldLegs(s.p,s.bodyYaw,s.feet,0));
};
test('the 3D nozzle, support glove and bail glove stay in physical order from every camera angle',()=>{
 const s=createStructureCall('easy','cottage',true);equipStructure(s,'nozzle');
 for(const yaw of [-1.4,0,.55,1.57,2.75]){
  const p=renderPose(s,yaw);
  assert.ok(p.nozzle);
  const w=p.world, along=(a,b)=>dot(sub(a,b),w.toolDirection);
  assert.ok(along(w.tip,w.hands[0])>.09);
  assert.ok(along(w.hands[0],w.hands[1])>.11);
  assert.ok(along(w.hands[1],w.inlet)>.051);
 }
});
test('helmet/body heading, shoulders and thermal handset all follow the same yaw',()=>{
 const s=createStructureCall('easy','cottage',true);
 for(const bodyYaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  s.bodyYaw=bodyYaw;const {world:w}=renderPose(s,.21);
  const dir=P(Math.sin(bodyYaw),0,Math.cos(bodyYaw));
  assert.ok(dot(w.d,dir)>.999);
  assert.ok(dot(sub(w.item.center,s.p),dir)>.28);
  assert.ok(dot(sub(w.hands[0],w.shoulders[0]),dir)>.18);
  assert.ok(Math.abs(dot(sub(w.shoulders[0],w.shoulders[1]),dir))<.002);
 }
});
test('while spraying, the world-space rendered muzzle is the water source',()=>{
 const s=createStructureCall('easy','cottage',true);equipStructure(s,'nozzle');
 const aim={p:P(-3.65,1.4,-.1),surface:'front'};
 stepLot(s,{aim,spray:true});
 assert.ok(s.spraying);
 const p=renderPose(s,.2,aim);
 assert.deepEqual(p.world.tip,coupling(s));
});
test('the deposited nozzle stays on the ground while the player walks with Thermal',()=>{
 const s=createStructureCall('easy','cottage',true);
 equipStructure(s,'nozzle');equipStructure(s,'thermal');
 const park={...s.structure.nozzlePark};
 for(let i=0;i<85;i++)stepLot(s,{move:P(1,0,0),cameraYaw:0});
 assert.notEqual(s.p.x,park.x);
 assert.deepEqual(s.structure.nozzlePark,park);
});
