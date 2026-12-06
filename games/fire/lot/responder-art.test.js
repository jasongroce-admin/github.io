import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,point as P,stepLot} from './world.js';
import {camera,figureProject,project} from './view.js';
import {worldLegs} from './legs.js';
import {equipStructure} from './structure.js';
import {responderPose} from './responder-art.js';
test('nozzle support hand stays in front of the bail hand along its actual axis',()=>{
 const s=createStructureCall('easy','cottage',true);equipStructure(s,'nozzle');
 for(const yaw of [-1.4,0,.55,1.57,2.75]){
  const c=camera(s.p,yaw,-.17,'third');
  const p=responderPose(s,c,figureProject(c,s.p),null,q=>project(c,q),worldLegs(s.p,s.bodyYaw,s.feet,0));
  assert.ok(p.nozzle);
  const along=(a,b)=>(a.x-b.x)*p.dx+(a.y-b.y)*p.dy;
  assert.ok(along(p.tip,p.hands[0])>4);
  assert.ok(along(p.hands[0],p.hands[1])>4);
  assert.ok(along(p.hands[1],p.inlet)>4);
 }
});
test('the deposited nozzle stays on the ground while the player walks with Thermal',()=>{
 const s=createStructureCall('easy','cottage',true);
 equipStructure(s,'nozzle');equipStructure(s,'thermal');
 const park={...s.structure.nozzlePark};
 for(let i=0;i<85;i++)stepLot(s,{move:P(1,0,0),cameraYaw:0});
 assert.notEqual(s.p.x,park.x);
 assert.deepEqual(s.structure.nozzlePark,park);
});
