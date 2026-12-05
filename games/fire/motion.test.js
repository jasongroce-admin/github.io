import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WALK,MAX_DEPTH,TETHER,walkBasis,legalWalk,followCamera} from './motion.js';
import {create,step,toggleMount,solve} from './sim.js';
import {makeCamera,incidentScreen,aimOnWall} from './camera.js';
const run=(s,n,i)=>{for(let k=0;k<n;k++)step(s,i);};

test('perspective walking accelerates in depth, coasts, and stays behind the façade',()=>{
 const s=create();toggleMount(s);const start=s.depth;
 const cam=makeCamera(s,'third');const forward=walkBasis(0,1,'third',cam);
 step(s,{walk:forward,view:'third'});
 assert.ok(s.depth>start&&s.depth<start+2);
 run(s,40,{walk:forward,view:'third'});assert.ok(s.depth>start+46&&s.gait>5);
 const move=s.depth;
 run(s,25,{walk:{x:0,z:0},view:'third'});assert.ok(s.depth>move&&s.depth<move+18);
 run(s,210,{walk:{x:0,z:1},view:'third'});assert.equal(s.depth,MAX_DEPTH);
});
test('perspective rescue requires spatial proximity; side view rescue uses its visible axis',()=>{
 const s=create();toggleMount(s);s.person=s.resident.x;s.depth=MAX_DEPTH;
 run(s,120,{walk:{x:0,z:0},view:'third'});assert.equal(s.resident.status,'waiting');assert.equal(s.depth,MAX_DEPTH);
 run(s,20,{move:0,view:'side'});assert.equal(s.resident.status,'following');assert.equal(s.depth,MAX_DEPTH);
});
test('tether is radial, mount requires proximity, and camera damping does not move the player',()=>{
 const s=create();toggleMount(s);
 const p=legalWalk(-100,143,s.truck);
 assert.ok(Math.abs(Math.hypot(p.x-s.truck,p.z-WALK)-TETHER)<1e-7);
 s.person=s.truck-48;s.depth=WALK+88;assert.equal(toggleMount(s),false);
 const old={x:400,z:-60},dest={x:450,z:5};const a=followCamera(old,dest,1/60,false);
 assert.ok(a.x>old.x&&a.x<dest.x&&a.z>old.z&&a.z<dest.z);
 assert.deepEqual(followCamera(old,dest,1/60,true),dest);
});
test('after an independent camera look, the reticle still resolves to the same fire',()=>{
 const s=create();toggleMount(s);s.person=697;s.depth=0;
 for(const mode of ['first','third']){
  const cam=makeCamera(s,mode,{yaw:.21,pitch:.15}),fire=s.zones[0];
  const p=incidentScreen(cam,fire.x,fire.y);
  const a=aimOnWall(cam,p.x,p.y);assert.ok(Math.hypot(a.x-fire.x,a.y-fire.y)<1e-7);
 }
});
test('spatial spray cools a fire and moving toward it improves fan reach',()=>{
 const s=create();toggleMount(s);s.person=742;
 const z=s.zones[1],before=z.heat;
 s.mode='jet';run(s,115,{view:'first',aim:z,spray:true});
 assert.ok(z.heat<before-25);
 s.mode='fan';s.person=632;s.depth=WALK;
 const far=solve(s,s.zones[1],true);s.depth=100;
 const near=solve(s,s.zones[1],true);assert.ok(near.z>=far.z);
 assert.ok(s.water<98);
});
