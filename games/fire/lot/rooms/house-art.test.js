import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoomGame,roomsStep} from './model.js';
import {clipRoomPoly,roomContains,openCasing} from './house-art.js';
test('the L-shaped cutout stays outdoors and the roof follows both spans',()=>{
 const s=makeRoomGame('cottage','furniture','approach'),m=s.model;
 assert.ok(!roomContains(m.outline,11.3,9.3));
 assert.ok(roomContains(m.outline,7.5,9.3));
 assert.equal(m.look.roof.filter(p=>p.type==='roof').length,4);
 assert.equal(m.look.footprint.length,2);
 const t=makeRoomGame('trailer','furniture').model;
 assert.ok(Math.max(...t.look.roof.flatMap(p=>p.points.map(q=>q.y)))<
  Math.max(...m.look.roof.flatMap(p=>p.points.map(q=>q.y))));
});
test('roof and floor polygons clip against the camera plane instead of exploding at a threshold',()=>{
 const world=[{x:-1,y:2,z:.6},{x:1,y:2,z:.6},{x:1,y:2,z:-.6},{x:-1,y:2,z:-.6}];
 const p=clipRoomPoly(world,{x:0,z:0},[0,-1]);
 assert.equal(p.length,4);
 assert.ok(p.every(q=>Number.isFinite(q.lat)&&q.d>=.19));
 assert.equal(p.filter(q=>q.d===.19).length,2);
});
test('open casing stays behind a nearer collision and out of the doorway walking path',()=>{
 const s=makeRoomGame('cottage','furniture','approach'),d=s.model.doors[0];
 const at=openCasing([d],s,0,-1,99);
 assert.equal(at.door.id,'entry');assert.ok(at.u>.02&&at.u<.99);
 assert.equal(openCasing([d],s,0,-1,at.t-.2),null);
 const contents=s.model.contents,wall=s.model.north;
 for(let i=0;i<170;i++)roomsStep(s,{go:1});
 assert.ok(roomContains(s.model.outline,s.x-.48,s.z-.47));
 assert.equal(s.model.contents,contents);assert.equal(s.model.north,wall);
 assert.ok(contents[0].health<1);
});
