import test from 'node:test';
import assert from 'node:assert/strict';
import {FlightTouch} from '../touch.js';
import {Game} from '../core.js';

function tick(input,game,now){
  const s=game.stats.shots,b=game.stats.bombs;
  game.update(1/60,{dx:input.x,dy:input.y,fire:input.active('fire',now),bomb:input.active('bomb',now)});
  if(game.stats.shots>s)input.consume('fire');
  if(game.stats.bombs>b)input.consume('bomb');
}
function fixture(){const i=new FlightTouch(),g=new Game({difficulty:'relaxed'});g.start();return [i,g];}
test('a FIRE or BOMB tap released before the next frame still fires exactly once',()=>{
  const [i,g]=fixture();
  for(const [kind,id] of [['fire',12],['bomb',13]]){i.press(kind,id,1);i.release(kind,id);}
  for(let t=16;t<1500;t+=16)tick(i,g,t);
  assert.equal(g.stats.shots,1);assert.equal(g.stats.bombs,1);
});
test('brief taps during cooldown buffer one action, not a burst or an indefinite hold',()=>{
  const [i,g]=fixture();
  i.tap('bomb',0);tick(i,g,1);i.tap('bomb',11);i.tap('bomb',29);
  for(let t=32;t<1300;t+=16)tick(i,g,t);
  assert.equal(g.stats.bombs,2);
});
test('three simultaneous pointers steer, fire, and bomb independently',()=>{
  const [i,g]=fixture();
  assert.equal(i.beginStick(10),true);assert.equal(i.beginStick(99),false);
  assert.equal(i.moveStick(10,1,-1),true);assert.ok(Math.abs(Math.hypot(i.x,i.y)-1)<1e-9);
  i.press('fire',11,0);i.press('bomb',12,0);
  for(let t=16;t<880;t+=16)tick(i,g,t);
  assert.ok(g.stats.shots>5);assert.equal(g.stats.bombs,2);
  assert.ok(g.player.x>390);assert.ok(g.player.y<440);
  assert.equal(i.release('fire',99),false);i.release('fire',11);i.release('bomb',12);
  i.endStick(10);assert.equal(i.x,0);assert.equal(i.y,0);
  const shots=g.stats.shots;const bombs=g.stats.bombs;
  for(let t=900;t<1800;t+=16)tick(i,g,t);
  assert.equal(g.stats.shots,shots);assert.equal(g.stats.bombs,bombs);
});
test('a canceled finger and a cleared menu never carry an action into resumed play',()=>{
  const [i,g]=fixture();assert.ok(i.beginStick(2));
  i.moveStick(2,.08,.02);assert.equal(i.x,0);
  i.press('fire',4,0);i.release('fire',4,true);
  i.press('bomb',3,0);i.clear();tick(i,g,16);
  assert.equal(g.stats.shots,0);assert.equal(g.stats.bombs,0);assert.equal(i.steer,null);
});
