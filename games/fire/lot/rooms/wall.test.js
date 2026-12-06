import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoomGame,roomsStep,viewedWall,pikeWall,scan,blocked} from './model.js';
import {openCavity,advanceWall,wetCavity,wallFireShows,buildCavityWall,wallSectionAt,waterThroughFacing} from '../wall-cavity.js';

function tick(s,seconds,input={}){for(let i=0;i<seconds*60;i++)roomsStep(s,input);}
test('same reusable wall sockets fit different spans, with different dispatch seeds',()=>{
 const a=makeRoomGame('cottage','smoke').model.north,b=makeRoomGame('garage','smoke').model.north;
 assert.equal(a.sections.length,2);assert.equal(b.sections.length,2);
 assert.notEqual(a.sections[0].x,b.sections[0].x);
 assert.equal(a.sections[0].active,true);assert.equal(a.sections[1].active,false);
 const converted=buildCavityWall({start:12,end:25,row:4,slots:[.22,.58,.81]});
 assert.equal(converted.sections.length,3);
 assert.equal(wallSectionAt(converted,converted.sections[1].x,1.54),converted.sections[1]);
 const active=makeRoomGame('garage','active','outside');
 assert.equal(active.model.north.sections.every(z=>z.active),true);
 assert.ok(wallFireShows(active.model.north.sections[0],'outside'));
});
test('both smoke and after-knockdown calls ignite when residual heat is left alone',()=>{
 for(const dispatch of ['smoke','overhaul']){
  const s=makeRoomGame('cottage',dispatch),c=s.model.north.sections.find(c=>c.active);
  assert.equal(c.lit,false);assert.equal(wallFireShows(c,'outside'),false);
  if(dispatch==='overhaul')assert.ok(c.skin.outside.scorch>.3);
  assert.ok(scan(s));assert.ok(c.scanned);assert.equal(c.lit,false);
  tick(s,42);assert.equal(c.lit,true);assert.ok(c.health<.91);
 }
});
test('inside and outside aim resolve the same cavity, but openings are face-specific',()=>{
 const s=makeRoomGame('cottage','smoke','inside');
 const inside=viewedWall(s);assert.equal(inside.face,'inside');assert.ok(inside.section);assert.ok(scan(s));
 const c=inside.section;
 assert.equal(pikeWall(s),false);tick(s,.59,{go:1});
 assert.ok(pikeWall(s));tick(s,.87);assert.ok(c.skin.inside.opening>.8);
 assert.equal(c.skin.outside.opening,0);
 s.z=.82;s.yaw=Math.PI;
 assert.equal(viewedWall(s).face,'outside');assert.equal(viewedWall(s).section,c);
 assert.equal(wetCavity(c,'outside',.5),false);assert.ok(scan(s));assert.ok(pikeWall(s));tick(s,1);
 assert.ok(c.skin.outside.opening>.95);
 assert.equal(blocked(s.model,c.x,2.5),true);
});
test('burning first, then putting out the fire preserves char, condition and openings',()=>{
 const s=makeRoomGame('garage','active','outside'),wall=s.model.north,c=viewedWall(s).section;
 advanceWall(wall,12);
 const health=c.health,char=c.skin.outside.scorch;
 assert.ok(health<.8&&char>.6);
 s.tool='nozzle';tick(s,2.8,{spray:true});tick(s,2);
 assert.equal(c.lit,false);assert.equal(c.heat,0);assert.equal(c.cooled,true);
 assert.ok(c.skin.outside.scorch>=char&&c.health<=health);
 const after=c.skin.outside.scorch;
 advanceWall(wall,90);assert.equal(c.skin.outside.scorch,after);assert.equal(c.lit,false);
 assert.equal(c.skin.outside.opening,1);assert.equal(s.status,'active');
});
test('a thermal aim too high or on a different structure cannot target a north cavity',()=>{
 const s=makeRoomGame('cottage','overhaul');
 assert.ok(viewedWall(s,0,0).section);
 assert.equal(viewedWall(s,0,3),null);
 s.yaw=Math.PI;assert.equal(viewedWall(s),null);assert.equal(scan(s),false);
});

test('the player can walk around the same house after cooling and see the same cavity outside',()=>{
 const s=makeRoomGame('cottage','smoke');
 const c=viewedWall(s).section;
 tick(s,.61,{go:1});
 assert.ok(pikeWall(s));tick(s,.9);
 s.tool='nozzle';tick(s,2,{spray:true});tick(s,1.2);
 assert.ok(s.complete);
 const go=(x,z)=>{
  s.speed=s.strafe=0;
  s.yaw=Math.atan2(x-s.x,s.z-z);
  for(let i=0;i<600&&Math.hypot(x-s.x,z-s.z)>.075;i++)roomsStep(s,{go:1});
  assert.ok(Math.hypot(x-s.x,z-s.z)<.10,`route to ${x},${z}; got ${s.x},${s.z}`);
 };
 for(const p of [[7.5,4.70],[7.5,11.55],[13.65,11.55],[13.65,.75],[c.x,.75]])go(...p);
 s.yaw=Math.PI;
 const seen=viewedWall(s);
 assert.equal(seen.face,'outside');assert.equal(seen.section,c);assert.ok(seen.section.cooled);
 assert.ok(c.skin.inside.opening>.95);assert.equal(c.skin.outside.opening,0);
});

test('a wrong-place swing opens clean material at the exact aim and cannot cool the hot pocket',()=>{
 const s=makeRoomGame('cottage','smoke','inside'),wall=s.model.north,c=wall.sections[0];
 tick(s,.61,{go:1});
 const cold=viewedWall(s,.49,0);
 assert.ok(cold?.hit);assert.equal(cold.section,undefined);
 assert.ok(pikeWall(s,cold));tick(s,.94);
 const [hole]=wall.cuts.inside;
 assert.equal(hole.x,cold.hit.x);assert.equal(hole.y,cold.y);assert.equal(hole.section,null);
 assert.ok(hole.opening>.94);
 assert.equal(wall.cuts.outside.length,0);
 assert.equal(c.skin.inside.opening,0);assert.equal(wallFireShows(c,'inside'),false);
 const heat=c.heat;
 assert.equal(waterThroughFacing(wall,'inside',hole.x,hole.y,1),'empty');
 assert.equal(c.heat,heat);
 assert.match(s.feedback,/No fire/);
 assert.equal(pikeWall(s,cold),false);
 // A second swing off the hot pocket's center remains exactly where aimed.
 const hot=viewedWall(s,.20,.015);assert.equal(hot.section,c);
 assert.ok(pikeWall(s,hot));tick(s,.94);
 const [,warmHole]=wall.cuts.inside;
 assert.equal(warmHole.x,hot.hit.x);assert.notEqual(warmHole.x,c.x);
 assert.equal(warmHole.section,c);
 assert.equal(waterThroughFacing(wall,'inside',warmHole.x,warmHole.y,1),'hot');
 assert.ok(c.heat<heat);
 assert.equal(hole.opening,1);
});
test('an outside miss is its own hole and never appears on the indoor face',()=>{
 const s=makeRoomGame('garage','smoke','outside'),wall=s.model.north;
 const wrong=viewedWall(s,-.52,0);assert.ok(wrong?.hit);assert.equal(wrong.section,undefined);
 assert.ok(pikeWall(s,wrong));tick(s,.96);
 assert.equal(wall.cuts.outside[0].opening,1);assert.deepEqual(wall.cuts.inside,[]);
 assert.equal(s.complete,false);
});
