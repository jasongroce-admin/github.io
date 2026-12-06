import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoomGame,roomsStep,viewedFurniture,blocked,buildRooms,BUILDINGS,furnishedRoutes} from './model.js';
import {handPose} from './tool-hands.js';
const run=(s,n,input={})=>{for(let i=0;i<n*60;i++)roomsStep(s,input);};
test('forward first-person grips follow aim without crossing the player view',()=>{
 const w=1120,h=600,a=handPose('thermal',{x:200,y:180},w,h),b=handPose('thermal',{x:900,y:430},w,h);
 assert.ok(a.center.x<b.center.x&&a.center.y<b.center.y);
 for(const p of [a,b])assert.ok(p.hands[0].x<p.center.x&&p.hands[1].x>p.center.x&&p.cuffs[0].y>p.hands[0].y);
 const aim={x:382,y:250},swing=handPose('pike',aim,w,h,1);
 assert.ok(Math.hypot(swing.tip.x-aim.x,swing.tip.y-aim.y)<22);
});
test('cottage and trailer have different shell shapes and share furnishings',()=>{
 assert.ok(BUILDINGS.includes('trailer'));
 const home=buildRooms('cottage','furniture'),trailer=buildRooms('trailer','furniture','clutter');
 assert.equal(home.roof.kind,'gable');assert.equal(trailer.roof.kind,'low');
 assert.ok(trailer.contents.length>home.contents.length);
 assert.ok(home.doors.find(d=>d.id==='rear-exit').open);
});
test('cooling the bookshelf prevents blocking the exit and preserves existing damage',()=>{
 const s=makeRoomGame('cottage','furniture'),o=s.model.contents[0];
 const target=viewedFurniture(s,0,-.1);
 assert.equal(target?.cell.item,o);
 run(s,5);const char=o.char;assert.ok(char>.1);
 s.tool='nozzle';run(s,2.9,{spray:true,lateral:0,vertical:-.1});run(s,5);
 assert.equal(o.lit,false);assert.ok(o.cooled);assert.equal(o.fallen,undefined);
 assert.ok(o.char>=char);assert.equal(blocked(s.model,o.fall.x+.5,o.fall.z+.5),false);
});
test('the fire spreads and a fallen bookshelf actually blocks front-route movement',()=>{
 const s=makeRoomGame('cottage','furniture'),o=s.model.contents[0];
 run(s,23);
 assert.ok(o.fallen);
 assert.ok(s.model.contents.some(c=>c!==o&&c.active));
 assert.ok(blocked(s.model,o.fall.x+.5,o.fall.z+.5));
 const rear=s.model.doors.at(-1);
 assert.equal(blocked(s.model,rear.x+.5,rear.z+.5),false);
 assert.equal(s.status,'active');
});
test('heavy clutter can lose both routes while an early retreat does not trap the player',()=>{
 const inside=makeRoomGame('trailer','furniture','inside','clutter'),outside=makeRoomGame('trailer','furniture','inside','clutter');
 outside.z=1.2;
 run(inside,30);run(outside,30);
 assert.equal(inside.status,'trapped');assert.equal(outside.status,'active');
 assert.ok(inside.model.contents.find(o=>o.id==='rear-shelf').fallen);
});

test('a front-room player still has the front door when a shelf falls behind them',()=>{
 const s=makeRoomGame('cottage','furniture','approach','clutter');
 s.x=7.51;s.z=8.6;run(s,30);
 assert.equal(s.status,'active');
 assert.equal(furnishedRoutes(s).label,'Front door open · Rear passage blocked');
});
