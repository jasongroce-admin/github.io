import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,point as P,stepLot,facePointInPlace,nearbySideWall} from './world.js';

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

test('walking past the left corner then releasing turns in place toward real siding',()=>{
 const s=createStructureCall('hard','sage',true);
 s.p=P(-7.84,0,-.8);
 const walk={view:'third',move:P(0,0,1),forwardInput:1,cameraYaw:0,wallAssist:true};
 for(let i=0;i<96;i++){
  stepLot(s,walk);
  assert.equal(s.wallTurn,null);
 }
 assert.ok(s.p.z>1.2);
 assert.ok(Math.cos(s.bodyYaw)>.95);
 const here={...s.p};
 stepLot(s,{wallAssist:true});
 assert.equal(s.wallTurn.surface,'left');
 assert.deepEqual(s.wallTurn.p,P(-6.5,1.35,here.z));
 for(let i=0;i<40;i++)stepLot(s,{wallAssist:true});
 assert.deepEqual(s.p,here);
 assert.ok(Math.sin(s.bodyYaw)>.99);
 assert.ok(s.zones.every(z=>!z.scanned));
 // Resuming movement is relative to the current camera, with no lock.
 for(let i=0;i<55;i++)stepLot(s,{...walk,cameraYaw:Math.PI/2,forwardInput:0});
 assert.ok(s.p.z>here.z+.45);
});
test('side assist stays off for manual camera use, before the corner, and at a distance',()=>{
 assert.equal(nearbySideWall(P(-7.6,0,0)),null);
 assert.equal(nearbySideWall(P(-11,0,3)),null);
 assert.equal(nearbySideWall(P(4,0,3)).surface,'right');
 const s=createStructureCall();s.p=P(-7.8,0,2.5);
 stepLot(s,{move:P(0,0,1),view:'third',forwardInput:1,cameraYaw:0,wallAssist:false});
 stepLot(s,{wallAssist:false});assert.equal(s.wallTurn,null);
 assert.equal(s.faceYaw,null);
});
test('scanning an aimed side wall turns the idle firefighter without needing a face button',()=>{
 const s=createStructureCall('hard');const z=s.zones.find(z=>z.surface==='left');
 s.p=P(z.p.x-1.4,0,z.p.z);
 assert.ok(!z.scanned);
 stepLot(s,{useTool:true,aim:{p:z.p,surface:z.surface}});
 for(let i=0;i<40;i++)stepLot(s);
 assert.ok(z.scanned);
 assert.ok(Math.sin(s.bodyYaw)>.99);
});
