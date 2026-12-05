import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, LEVELS } from '../core.js';
import { Game as ClassicGame } from '../../skyward-vector/core.js';
const dt=1/60;
test('Verdant is one sector, and all base campaign inputs, scores and weapon behavior match Arcade before the endpoint',()=>{
  const a=new ClassicGame({difficulty:'relaxed'}),v=new Game({difficulty:'relaxed'});
  a.start();v.start(99);
  assert.equal(v.levelIndex,0);assert.equal(LEVELS.length,1);
  for(let i=0;i<2550;i++){
    const input={fire:true,bomb:i%37<12,dx:i%300<150?.5:-.5};
    // Hold flight height while testing the two weapons across many waves.
    input.dy=i%600<300?-.15:.15;
    a.update(dt,input);v.update(dt,input);
    assert.equal(v.score,a.score);assert.equal(v.lives,a.lives);assert.equal(v.scroll,a.scroll);
    assert.deepEqual(v.player,a.player);
  }
  assert.ok(v.stats.shots>0);assert.ok(v.stats.bombs>0);
});
test('the normal sector boss spawns, and destroying it with precision drops finishes Verdant',()=>{
  const v=new Game({difficulty:'relaxed'});v.start();
  for(let i=0;i<Math.ceil((LEVELS[0].duration+13)/dt)&&!v.boss;i++){v.player.invulnerable=4;v.update(dt);}
  const boss=v.boss;assert.ok(boss,'boss entered play');assert.equal(v.state,'playing');
  for(let i=0;i<1800&&v.state==='playing';i++){
    const target=v.boss;
    v.player.invulnerable=4;
    if(target){v.player.x=target.x;v.player.y=Math.min(684,Math.max(155,target.y+126));}
    v.update(dt,{bomb:true});
  }
  assert.equal(v.state,'victory');assert.equal(v.unlocked,0);assert.ok(v.stats.groundKills>0);
  v.nextSector();assert.equal(v.levelIndex,0);
});
