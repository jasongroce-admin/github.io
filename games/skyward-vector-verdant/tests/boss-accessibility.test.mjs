import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../core.js';
const dt=1/60;
test('Arcade can clear the boss with wide steering targets changed only every 800 ms',()=>{
  const game=new Game({difficulty:'arcade'});game.start();
  for(let n=0;n<125*60&&game.state==='playing';n++){
    const t=n/60,mark=Math.floor(t/.8)*.8;
    const x=t<65?240+150*Math.sin(mark*Math.PI/4.1):240+(Math.floor((mark-65)/1.15)%2===0?-38:38);
    game.update(dt,{pointer:{x,y:t<65?640:284},fire:true,bomb:true});
  }
  assert.equal(game.state,'sectorClear');
  assert.ok(game.lives>=1);
});
test('off-center bombs count on Arcade, but not Veteran; passing well outside still misses',()=>{
  for(const [difficulty,offset,expected] of [['arcade',69,3],['veteran',69,0],['arcade',110,0]]){
    const g=new Game({difficulty});g.start();g.waves=[];
    const b=g.spawn('boss',240,145,{fireTimer:99});const hp=b.hp;
    g.player.x=240+offset;g.player.y=249;g.dropBomb();
    for(let i=0;i<30;i++)g.update(dt);
    assert.equal(hp-b.hp,expected);
  }
});
test('Arcade fortress holds still and has eight bomb hits of health; Veteran keeps original health',()=>{
  const a=new Game();a.start();a.waves=[];
  const e=a.spawn('boss',240,145);assert.equal(e.hp,24);
  for(let i=0;i<120;i++)a.update(dt);
  assert.equal(e.x,240);
  const v=new Game({difficulty:'veteran'});v.start();
  assert.equal(v.spawn('boss',240,145).maxHp,53);
});
