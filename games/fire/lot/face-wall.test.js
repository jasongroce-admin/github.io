import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,point as P,stepLot,facePointInPlace} from './world.js';

test('a wall request turns body, boots and nozzle without translating',()=>{
 const s=createStructureCall('easy','cottage',true);const p={...s.p};
 const target=P(p.x-4,1.4,p.z);
 assert.ok(facePointInPlace(s,target));
 for(let i=0;i<125;i++)stepLot(s);
 assert.deepEqual(s.p,p);
 assert.ok(s.heading.x<-.99&&Math.sin(s.bodyYaw)<-.99);
 assert.ok(s.feet.dirs.every(z=>z.x<-.95));
 assert.ok(s.feet.boots.every(z=>z.y===0));
});
test('movement cancels wall-facing; the action is unavailable on the ladder',()=>{
 const s=createStructureCall('easy','cottage',true);
 assert.ok(facePointInPlace(s,P(s.p.x-4,1.4,s.p.z)));
 stepLot(s,{move:P(0,0,1),view:'third',forwardInput:1,cameraYaw:0});
 assert.equal(s.faceYaw,null);
 s.structure.access='ladder';
 assert.equal(facePointInPlace(s,P(1,1,1)),false);
});
