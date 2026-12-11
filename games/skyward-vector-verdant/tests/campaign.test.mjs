import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, LEVELS, relayShielded} from '../core.js';
const dt=1/60;
test('authored sectors use different enemy and boss roles',()=>{
  const g=new Game(); assert.equal(new Set(LEVELS.map(v=>v.biome)).size,3);
  for(const [index,variant,kinds] of [[0,'fortress',['turret','scout']],[1,'gate',['convoy','skimmer']],[2,'relay',['sentry','tender','drone']]]){
    g.start(index);
    for(const kind of kinds)assert.ok(g.waves.some(w=>w.kind===kind));
    assert.equal(g.spawnBoss(145).variant,variant);
  }
  g.start(2);g.waves=[];
  const tender=g.spawn('tender',240,149);
  g.update(dt);
  assert.equal(tender.deployed,true);
  assert.equal(g.enemies.filter(e=>e.kind==='drone').length,2);
  for(let n=0;n<120;n++)g.update(dt);
  assert.equal(g.enemies.filter(e=>e.kind==='drone').length,2);
});
test('relay actually rejects a bomb on blue and takes damage when gold',()=>{
  const g=new Game();g.startPractice(2);
  const target=g.boss;
  g.player.x=240;g.player.y=247;target.age=2.1;target.fireTimer=100;
  assert.equal(relayShielded(target),true);
  g.dropBomb();for(let i=0;i<32;i++)g.update(dt);
  assert.equal(target.hp,target.maxHp);
  target.age=4;
  assert.equal(relayShielded(target),false);
  g.dropBomb();for(let i=0;i<32;i++)g.update(dt);
  assert.equal(target.hp,target.maxHp-3);
});
test('progress unlocks after a clear and preview never changes the campaign record',()=>{
  const g=new Game();g.start(2,{preview:true});g.addScore(1000);g.completeSector();
  assert.equal(g.unlocked,0);assert.equal(g.bestScore,0);assert.equal(g.state,'victory');
  g.start();
  for(let i=0;i<LEVELS.length;i++){
    g.completeSector();
    if(i<2){assert.equal(g.state,'sectorClear');assert.equal(g.unlocked,i+1);g.nextSector();}
  }
  assert.equal(g.state,'victory');assert.equal(g.levelIndex,2);assert.ok(g.bestScore>0);
});
function fly(g,{limit=125}={}){
 let target={x:240,y:620};
 for(let n=0;n<limit*60&&g.state==='playing';n++){
  if(n%42===0){
   const boss=g.boss, p=g.player, attacking=boss&&boss.y>50;
   const candidates=[];
   for(const y of attacking?[245,300,340]:[575,630,675]){
    for(const x of attacking?[160,200,240,280,320]:[62,150,240,330,418]){
     let cost=(Math.hypot(x-p.x,y-p.y))*.035;
     if(attacking)cost+=Math.max(0,Math.hypot(x-boss.x,y-126+g.level.scrollSpeed*.44-boss.y)-g.reactorRadius+14)*1.25;
     else for(const e of g.enemies){if(e.y>0&&e.y<y)cost-=Math.max(0,88-Math.abs(e.x-x))*0.10;}
     for(const pickup of g.pickups){if(pickup.y>490&&pickup.y<y+26)cost-=Math.max(0,140-Math.hypot(x-pickup.x,y-pickup.y-32))*(pickup.kind==='shield'?.28:.20);}
     for(let k=1;k<=6;k++){
      const t=.14*k, d=Math.hypot(x-p.x,y-p.y), f=Math.min(1,330*t/Math.max(1,d));
      const px=p.x+(x-p.x)*f,py=p.y+(y-p.y)*f;
      for(const b of g.hostile){const gap=Math.hypot(px-(b.x+b.vx*t),py-(b.y+b.vy*t));cost+=Math.max(0,52-gap)*1.7;}
      for(const e of g.enemies){if(!e.ground)cost+=Math.max(0,64-Math.hypot(px-e.x,py-(e.y+(e.vy??80)*t)))*1.05;}
     }
     candidates.push({x,y,cost});
    }
   }
   candidates.sort((a,b)=>a.cost-b.cost);target=candidates[0];
  }
  g.update(1/60,{pointer:target,fire:true,bomb:true});
 }
}

test('a pilot changing steering about every 700 ms clears all 3 sectors without invulnerability',()=>{
  for(const difficulty of ['relaxed','arcade']){
    const g=new Game({difficulty});g.start();
    for(let sector=0;sector<LEVELS.length;sector++){
      fly(g);
      assert.equal(g.state,sector===LEVELS.length-1?'victory':'sectorClear',difficulty+' '+LEVELS[sector].name);
      assert.ok(g.lives>0);g.nextSector();
    }
  }
});
