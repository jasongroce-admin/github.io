import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, BOMB_DAMAGE} from '../core.js';

test('practice spawns the real fortress immediately and never queues escorts',()=>{
  for(const [difficulty,hits] of [['relaxed',6],['arcade',8],['veteran',18]]){
    const g=new Game({difficulty});
    g.startPractice();
    assert.equal(g.state,'playing');
    assert.equal(Math.ceil(g.boss.hp/BOMB_DAMAGE),hits);
    assert.ok(g.hostile.length===0);
    for(let i=0;i<8*60;i++)g.update(1/60,{pointer:{x:24,y:640}});
    assert.equal(g.enemies.length,1);
    assert.equal(g.enemies[0].kind,'boss');
  }
});

test('practice retries at full hull and returns cleanly to a scoring campaign',()=>{
  const g=new Game();g.bestScore=2100;g.startPractice();
  g.boss.hp=3;g.pause();g.retrySector();
  assert.equal(g.boss.hp,24);assert.equal(g.score,0);assert.equal(g.practice,true);
  for(let i=0;i<18*60&&g.state==='playing';i++)g.update(1/60,{pointer:{x:240,y:247},bomb:true});
  assert.equal(g.state,'victory');assert.ok(g.score>2100);
  assert.equal(g.bestScore,2100);assert.equal(g.unlocked,0);
  g.start();assert.equal(g.practice,false);assert.equal(g.boss,null);
  assert.ok(g.waves.length>0);assert.equal(g.bestScore,2100);g.addScore(3000);assert.equal(g.bestScore,3000);
});

test('wide play grants both wing lanes, rotation restores bounds without restarting',()=>{
  const g=new Game();g.start();
  g.setFlightView({left:-400,right:880});
  for (let i=0;i<80;i++)g.update(1/60,{dx:-1});
  assert.equal(g.player.x,-60);
  for (let i=0;i<150;i++)g.update(1/60,{dx:1});
  assert.equal(g.player.x,540);
  const time=g.time;
  g.setFlightView({left:0,right:480});
  assert.equal(g.player.x,458);assert.equal(g.time,time);assert.equal(g.state,'playing');
});
