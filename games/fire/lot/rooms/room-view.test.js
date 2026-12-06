import assert from 'node:assert/strict';
import {test} from 'node:test';
import {castRoom,makeRoomGame,nearEngine,roomsStep,viewedFacing} from './model.js';
import {homeYawOffset,insideRoom,projectRoomView,roomView,viewportAim,firstPersonRoom,cursorRoomTurn} from './room-view.js';

const setup={W:1120,H:600,mid:289,focal:445};

test('the front threshold keeps third person outdoors and changes on entry without replacing the incident',()=>{
 const s=makeRoomGame('cottage','furniture','approach'),incident=s.model,wall=s.model.north,fire=s.model.contents[0];
 assert.equal(roomView(s,setup).mode,'third');
 let changed=false;
 for(let i=0;i<164;i++){
  const wasInside=insideRoom(s.model,s.x,s.z);
  roomsStep(s,{go:1});
  if(!wasInside&&insideRoom(s.model,s.x,s.z)){
   changed=true;
   assert.ok(s.z<=s.model.entrance[1]+.025);
   assert.equal(roomView(s,setup).mode,'first');
  }
 }
 assert.ok(changed);assert.equal(s.model,incident);assert.equal(s.model.north,wall);assert.equal(s.model.contents[0],fire);
 for(let i=0;i<163;i++)roomsStep(s,{go:-1});
 assert.equal(roomView(s,setup).mode,'third');
});

test('a shoulder camera never crosses the wall it backs into',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:6.5,z:11.65,yaw:Math.PI});
 const v=roomView(s,setup);
 assert.equal(v.mode,'third');assert.ok(v.x<s.x-1.5);
 assert.ok(v.z>11);
 const dx=v.x-s.x,dz=v.z-s.z;
 assert.equal(castRoom(s.model,s.x,s.z,dx,dz,Math.hypot(dx,dz)),null);
});

test('the outdoor cursor aims a pike at the same visible point without inventing reach',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:6.50,z:12.42,yaw:0});
 let v=roomView(s,setup),target={x:6.31,y:1.43,z:11};
 const pixel=projectRoomView(v,target.x,target.y,target.z),aim=viewportAim(s,v,pixel);
 const wall=viewedFacing(s,aim.lateral,aim.vertical);
 assert.ok(Math.abs(wall.hit.x-target.x)<1e-6);
 assert.ok(Math.abs(wall.y-target.y)<1e-6);
 assert.ok(wall.hit.t<1.78);
 s.z=14;v=roomView(s,setup);
 const far=viewportAim(s,v,projectRoomView(v,target.x,target.y,target.z));
 assert.ok(viewedFacing(s,far.lateral,far.vertical).hit.t>1.78);
});

test('the engine is accessible in side staging rather than the front walk framing',()=>{
 const s=makeRoomGame('cottage','furniture','approach'),v=roomView(s,setup);
 const [x,z]=s.model.engine,q=projectRoomView(v,x,0,z);
 assert.ok(!q||q.x>setup.W);
 assert.ok(!nearEngine(s));
 Object.assign(s,{x,z});
 assert.ok(nearEngine(s));
});

test('house guidance modestly favors the wall but never alters interior or retreat heading',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:1.5,z:9.2,yaw:.43});
 const offset=homeYawOffset(s);
 assert.ok(offset>.08&&offset<=.27);
 assert.ok(roomView(s,{...setup,homeOffset:offset}).yaw>s.yaw);
 s.yaw=-1.6;
 assert.equal(homeYawOffset(s),0);
 Object.assign(s,{x:7.53,z:8.9,yaw:.33});
 assert.equal(homeYawOffset(s),0);
 assert.equal(roomView(s,{...setup,homeOffset:.27}).yaw,.33);
});

test('front and rear doors retain indoor view until clear and never swallow the player camera',()=>{
 for(const id of ['cottage','garage','trailer']){
  const s=makeRoomGame(id,'furniture','approach');
  for(const door of s.model.doors.filter(d=>d.id!=='interior')){
   const front=door.id==='entry';
   const x=door.x+.50,yaw=front?Math.PI:0,inJamb=door.z+.50;
   Object.assign(s,{x,z:inJamb,yaw});
   assert.equal(firstPersonRoom(s,true),true);
   assert.equal(firstPersonRoom(s,false),false);
   assert.equal(roomView(s,{...setup,firstPerson:true}).x,x);
   s.z=door.z+(front?1.225:-.225);
   assert.equal(firstPersonRoom(s,true),false);
   const transition=roomView(s,{...setup,firstPerson:false,exitEase:0});
   const mid=roomView(s,{...setup,firstPerson:false,exitEase:.5});
   const finish=roomView(s,{...setup,firstPerson:false});
   assert.equal(transition.x,s.x);assert.equal(transition.z,s.z);assert.equal(transition.yaw,s.yaw);
   assert.equal(castRoom(s.model,s.x,s.z,finish.x-s.x,finish.z-s.z,Math.hypot(finish.x-s.x,finish.z-s.z),false,true),null,'camera stays outside the open doorway');
   assert.ok(Math.abs(finish.x-s.x)>1,'camera uses shoulder room beside the jamb');
   assert.ok(Math.abs(mid.x-(s.x+finish.x)/2)<1e-8);
   const boots=projectRoomView(finish,s.x,0,s.z);
   assert.ok(boots&&boots.y<=setup.H*.92,'doorway orbit keeps the full figure visible');
  }
 }
});
test('center mouse aim stays steady; each edge pans continuously and symmetrically',()=>{
 for(const x of [350,560,800])assert.equal(cursorRoomTurn(x,1120),0);
 assert.ok(cursorRoomTurn(0,1120)<-1.6);
 assert.ok(cursorRoomTurn(1120,1120)>1.6);
 assert.ok(cursorRoomTurn(1010,1120)>cursorRoomTurn(930,1120));
 assert.ok(Math.abs(cursorRoomTurn(1010,1120)+cursorRoomTurn(110,1120))<1e-8);
});

test('the tucked shoulder view uses actual boom length, not a tall overhead shot',()=>{
 const s=makeRoomGame('cottage','house','approach');
 const open=roomView(s,setup);
 Object.assign(s,{x:7.5,z:11.40,yaw:Math.PI});
 const close=roomView(s,setup);
 assert.ok(close.eye<open.eye-.65);
 assert.ok(close.z>=11);
 assert.ok(projectRoomView(close,s.x,0,s.z)?.y<=setup.H*.92);
});
