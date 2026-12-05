import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,step,toggleMount,solve} from './sim.js';
import {makeCamera,aimOnWall,incidentScreen} from './camera.js';

test('perspective aiming round-trips to the same hotspot coordinates in both cameras and all prototype scenes',()=>{
 for(let i=0;i<3;i++){
  const s=create(i);toggleMount(s);
  for(const pos of [889,630,440]){
   s.person=pos;
   for(const mode of ['first','third']){
    const c=makeCamera(s,mode);
    for(const z of s.zones){
     const point=incidentScreen(c,z.x,z.y);assert.ok(point.x>0&&point.x<1200&&point.y>0&&point.y<620);
     const mapped=aimOnWall(c,point.x,point.y);
     assert.ok(Math.hypot(mapped.x-z.x,mapped.y-z.y)<1e-7);
     const a=solve(s,mapped),b=solve(s,z);
     assert.ok(Math.hypot(a.vx-b.vx,a.vy-b.vy)<1e-6);
    }
   }
  }
 }
});
test('camera switching does not modify mission time, water, player or hotspot state',()=>{
 const s=create(0);toggleMount(s);
 for(let i=0;i<90;i++)step(s,{move:-1,aim:{x:559,y:387},spray:true});
 const snapshot=JSON.stringify(s);
 for(const name of ['third','first','third','first']){
  const c=makeCamera(s,name),p=incidentScreen(c,559,387);
  aimOnWall(c,p.x,p.y);
 }
 assert.equal(JSON.stringify(s),snapshot);
});
