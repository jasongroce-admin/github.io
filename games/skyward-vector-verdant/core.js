import {authoredWaves, sectorRules} from './sectors.js';
import {flightBounds} from './airspace.js';
// SKYWARD VECTOR — deterministic, browser-independent simulation. No network or runtime dependencies.
export const BUILD = '20261211-verdant4';
export const BOMB_DAMAGE = 3;
export const LEVELS = [
  { name:'Verdant Approach', biome:'forest', tagline:'Find the river. Silence the uplink.', duration:64, scrollSpeed:44, palette:{land:'#294c3c',land2:'#3d6449',water:'#184553',accent:'#79e4c2'} },
  { name:'Copper Canyon', biome:'desert', tagline:'Watch the flanks. Bomb the armored convoys.', duration:66, scrollSpeed:53, palette:{land:'#a3633e',land2:'#c78456',water:'#2a5360',accent:'#ffd7a2'} },
  { name:'Frostline Pass', biome:'glacier', tagline:'Take out drone tenders early. Wait for the relay shield to drop.', duration:71, scrollSpeed:42, palette:{land:'#99b6c4',land2:'#c4d9df',water:'#386180',accent:'#c5f3ff'} },
].map((level,i)=>({...level,...sectorRules[i]}));
const GROUND = new Set(['turret','battery','bunker','boss','convoy','sentry']);
export function relayShielded(boss,{lead=0,difficulty='arcade'}={}){
  if(boss?.variant!=='relay')return false;
  const phase=(boss.age+lead)%6.4;
  return boss.age+lead>=2&&phase>=2&&phase<(difficulty==='relaxed'?3.25:difficulty==='veteran'?4.25:3.75);
}
const DIFFICULTY = {
  relaxed:{lives:6,speed:0.75,rate:1.35,enemyHp:0.8,bossHp:0.75,reactor:96,bossBase:24,bossVolley:2.05},
  arcade:{lives:4,speed:1,rate:1,enemyHp:1,bossHp:1,reactor:82,bossBase:24,bossVolley:1.8},
  veteran:{lives:3,speed:1.18,rate:0.82,enemyHp:1.15,bossHp:1.25,reactor:52.6,bossBase:42,bossVolley:1.15},
};
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const dist2 = (a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function segmentHit(x0,y0,x1,y1,x,y,r) {
  const dx=x1-x0, dy=y1-y0, den=dx*dx+dy*dy;
  const t=den?clamp(((x-x0)*dx+(y-y0)*dy)/den,0,1):0;
  return (x0+t*dx-x)**2+(y0+t*dy-y)**2<r*r;
}
function makeWaves(index) {
  if(index>0)return authoredWaves(index);
  const waves=[]; const end=LEVELS[index].duration;
  for(let t=3,n=0;t<end-4;t+=Math.max(3.3,5.4-index*.3),n++) {
    const kinds=index===0?['scout','scout','swoop']:index<3?['scout','swoop','interceptor','scout']:['swoop','interceptor','disc','scout'];
    waves.push({t,kind:kinds[n%kinds.length],count:3+Math.min(2,index),side:n%2?-1:1,pattern:n%3});
  }
  for(let t=6,n=0;t<end-7;t+=Math.max(4.2,7-index*.45),n++) {
    waves.push({t,kind:index>1&&n%4===3?'bunker':n%3===2?'battery':'turret',count:index>2&&n%2===0?2:1,side:n%2?-1:1,pattern:n%3});
  }
  // Guaranteed early equipment, then supply beacons earned by bombing marked bunkers.
  waves.push({t:11,kind:'supply',count:1});
  return waves.sort((a,b)=>a.t-b.t);
}
export class Game {
  constructor({difficulty='arcade',sector=0,onEvent=()=>{},seed=71937}={}) {
    this.width=480; this.height=720; this.flight=flightBounds(); this.difficulty=difficulty; this.onEvent=onEvent;
    this.initialSeed=seed; this.seed=seed; this.bestScore=0; this.unlocked=0;
    this.levelIndex=clamp(sector,0,LEVELS.length-1); this.totalTime=0; this.reset();
  }
  setFlightView(view){
    this.flight=flightBounds(view);
    this.player.x=clamp(this.player.x,this.flight.left,this.flight.right);
  }
  get level(){return LEVELS[this.levelIndex];}
  get rules(){return DIFFICULTY[this.difficulty]||DIFFICULTY.arcade;}
  get reactorRadius(){return this.rules.reactor;}
  get reticle(){return {x:this.player.x,y:this.player.y-126};}
  get boss(){return this.enemies.find(e=>e.kind==='boss'&&e.hp>0)||null;}
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  emit(type,detail={}){this.onEvent(type,detail);}
  clearObjects(){this.enemies=[];this.shots=[];this.hostile=[];this.bombs=[];this.blasts=[];this.particles=[];this.pickups=[];this.explosions=[];this.effectSerial=0;}
  reset(){
    this.practice=false;this.preview=false;this.state='title';this.time=0;this.scroll=0;this.totalTime=0;this.score=0;this.lives=this.rules.lives;
    this.clearObjects();this.player={x:240,y:590,r:6,invulnerable:0,weapon:1,shield:false,tilt:0,alive:true,fireCooldown:0,bombCooldown:0};
    this.stats={airKills:0,groundKills:0,shots:0,bombs:0,hits:0,deaths:0};this.lastBonus=0;
    this.nextLife=20000;this.killCount=0;this.banner='';this.bannerTime=0;
  }
  start(sector=0,{preview=false}={}){
    this.reset();this.preview=preview;this.seed=this.initialSeed;this.levelIndex=clamp(Number(sector)||0,0,LEVELS.length-1);
    if(!this.preview)this.unlocked=Math.max(this.unlocked,this.levelIndex);this.beginSector();
  }
  startPractice(sector=0){
    this.reset();this.practice=true;this.seed=this.initialSeed;
    this.levelIndex=clamp(Number(sector)||0,0,LEVELS.length-1);this.beginSector();
  }
  beginSector(){
    this.time=0;this.scroll=0;this.clearObjects();this.state='playing';
    Object.assign(this.player,{x:240,y:590,alive:true,invulnerable:3,fireCooldown:0,bombCooldown:0,tilt:0});
    this.waves=makeWaves(this.levelIndex);this.waveIndex=0;this.bossSpawned=false;this.escortTimer=5;
    this.banner=`SECTOR ${String(this.levelIndex+1).padStart(2,'0')} · ${this.level.name.toUpperCase()}`;this.bannerTime=3.5;
    if(this.practice){
      this.player.y=420;
      this.waves=[];this.bossSpawned=true;
      this.spawnBoss(145);
      this.banner='FORTRESS PRACTICE · LINE UP THE GOLD SIGHT';this.bannerTime=3.5;
    }
    this.checkpoint={score:this.score,lives:this.lives,weapon:this.player.weapon,shield:this.player.shield,stats:{...this.stats},nextLife:this.nextLife,killCount:this.killCount,seed:this.seed};
    this.emit('sectorStart',{sector:this.levelIndex});
  }
  pause(){if(this.state==='playing'){this.state='paused';this.emit('pause');}}
  resume(){if(this.state==='paused'){this.state='playing';this.emit('resume');}}
  nextSector(){if(this.state==='sectorClear'&&this.levelIndex<LEVELS.length-1){this.levelIndex++;this.lives=Math.max(this.lives,this.rules.lives);if(!this.preview)this.unlocked=Math.max(this.unlocked,this.levelIndex);this.beginSector();}}
  retrySector(){
    if(!['gameover','paused','sectorClear'].includes(this.state))return;
    const c=this.checkpoint;if(!c)return;
    this.score=c.score;this.lives=Math.max(3,c.lives);this.player.weapon=c.weapon;this.player.shield=c.shield;
    this.stats={...c.stats};this.nextLife=c.nextLife;this.killCount=c.killCount;this.seed=c.seed;this.beginSector();
  }
  addScore(value){
    this.score+=value;if(!this.practice&&!this.preview)this.bestScore=Math.max(this.bestScore,this.score);
    while(this.score>=this.nextLife){this.lives=Math.min(9,this.lives+1);this.nextLife+=20000;this.emit('extraLife');this.banner='EXTRA SHIP';this.bannerTime=2;}
  }
  spawnBoss(y){return this.spawn('boss',240,y,{fireTimer:2,variant:['fortress','gate','relay'][this.levelIndex]});}
  spawn(kind,x,y,extra={}){
    const ground=GROUND.has(kind);
    const base={scout:1,swoop:2,interceptor:3,disc:4,turret:2,battery:4,bunker:5,skimmer:2,convoy:5,drone:1,tender:8,sentry:4,boss:this.rules.bossBase+this.levelIndex*6}[kind]||1;
    const hp=Math.max(1,Math.ceil(base*(kind==='boss'?this.rules.bossHp:this.rules.enemyHp)));
    const enemy={kind,x,y,baseX:x,hp,maxHp:hp,r:kind==='boss'?68:kind==='bunker'?24:kind==='battery'?20:kind==='disc'?21:kind==='turret'?17:kind==='tender'?29:kind==='drone'?10:kind==='convoy'?25:kind==='sentry'?19:16,
      ground,age:0,phase:this.random()*Math.PI*2,vx:0,vy:ground?this.level.scrollSpeed:76+this.levelIndex*6,
      fireTimer:1.2+this.random()*1.8,damageFlash:0,...extra};
    this.enemies.push(enemy);return enemy;
  }
  spawnWave(wave){
    if(wave.kind==='supply'||wave.kind==='resupply') {this.pickups.push({x:240,y:-20,kind:wave.kind==='supply'?'weapon':'shield',age:0});return;}
    if(wave.kind==='convoy'){
      for(let i=0;i<wave.count;i++){
        const side=wave.side??1,x=side>0?108+i*32:372-i*32;
        this.spawn('convoy',x,-40-i*62,{side,supply:i===0,fireTimer:3.1+i*.24});
      }
      return;
    }
    if(wave.kind==='skimmer'){
      for(let i=0;i<wave.count;i++){
        const side=wave.side??1,x=side>0?32+i*30:448-i*30;
        this.spawn('skimmer',x,-36-i*42,{side,fireTimer:1.5+i*.2});
      }
      return;
    }
    if(GROUND.has(wave.kind)){
      for(let i=0;i<wave.count;i++)this.spawn(wave.kind,wave.count>1?85+i*310:80+this.random()*320,-45-i*70,{supply:wave.kind==='bunker'});
      return;
    }
    const base=wave.pattern===0?85:wave.pattern===1?240:395;
    for(let i=0;i<wave.count;i++){
      const x=clamp(base+(i-(wave.count-1)/2)*45,32,448);
      this.spawn(wave.kind,x,-35-i*48,{side:wave.side,formation:wave.pattern,phase:i*.52,fireTimer:1.7+i*.18});
    }
  }
  fireAir(){
    const p=this.player;if(p.fireCooldown>0)return;
    p.fireCooldown=.14;this.stats.shots++;
    const spread=p.weapon===1?[0]:p.weapon===2?[-8,8]:[-15,0,15];
    for(const off of spread)this.shots.push({x:p.x+off,y:p.y-22,vx:off*(p.weapon>=3?2:0),vy:-650,r:3,damage:1,prevX:p.x+off,prevY:p.y-22});
    this.emit('shot');
  }
  dropBomb(){
    const p=this.player;if(p.bombCooldown>0)return;
    p.bombCooldown=.5;this.stats.bombs++;
    this.bombs.push({x:p.x,y:p.y-6,startX:p.x,startY:p.y-6,targetX:this.reticle.x,targetY:this.reticle.y,age:0,duration:.44});
    this.emit('bomb');
  }
  enemyFire(e){
    if(this.hostile.length>=220||e.y<22||e.y>this.player.y-48||e.y>650)return;
    if(this.levelIndex>0&&this.difficulty==='relaxed'&&this.hostile.length>22)return;
    const angle=Math.atan2(this.player.y-e.y,this.player.x-e.x);
    const speed=(e.kind==='boss'?132:e.ground?128:116)*this.rules.speed+this.levelIndex*6;
    const offsets=e.variant==='gate'?(e.volley%2?[-.41,-.22,.02]:[-.02,.22,.41]):
      e.kind==='boss'?[-.32,-.16,0,.16,.32]:e.kind==='sentry'?[-.24,0,.24]:
      e.kind==='battery'||e.kind==='disc'?[-.13,.13]:[0];
    e.volley=(e.volley||0)+1;
    for(const offset of offsets)this.hostile.push({x:e.x,y:e.y+12,vx:Math.cos(angle+offset)*speed,vy:Math.sin(angle+offset)*speed,r:e.kind==='boss'?4.5:3.8,color:e.ground?'#ffc278':'#ff7d7d',age:0});
    if(e.variant==='relay'&&e.volley%2===0&&this.difficulty!=='relaxed'){
      for(let i=0;i<6;i++){const a=e.age*.6+i*Math.PI/3;this.hostile.push({x:e.x,y:e.y,vx:Math.cos(a)*speed*.75,vy:Math.sin(a)*speed*.75,r:4,color:'#d8a0ff',age:0});}
    }
  }
  burst(x,y,color='#ffbd70',count=14){
    for(let i=0;i<count;i++){
      const a=this.random()*Math.PI*2,s=25+this.random()*115;
      this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,age:0,life:.35+this.random()*.55,size:1+this.random()*4,color});
    }
    if(this.particles.length>360)this.particles.splice(0,this.particles.length-360);
  }
  // Visual effects have their own deterministic seed. They never consume the
  // combat random stream, enlarge a hitbox, or change damage and cooldowns.
  explode(x,y,{kind='air',r=54,ground=false,duration=1.45}={}){
    const serial=++this.effectSerial;
    const seed=((Math.imul(Math.round(x*31+y*71),2654435761)^Math.imul(serial,2246822519))>>>0)/4294967296;
    this.explosions.push({x,y,age:0,duration,r,kind,ground,seed,spawnScroll:this.scroll});
    if(this.explosions.length>32)this.explosions.splice(0,this.explosions.length-32);
  }
  advanceExplosions(dt){
    for(const effect of this.explosions)effect.age+=dt;
    this.explosions=this.explosions.filter(effect=>effect.age<effect.duration);
  }
  damageEnemy(e,damage){
    if(e.hp<=0)return;e.hp-=damage;e.damageFlash=.1;this.stats.hits++;
    if(e.hp>0)return;
    this.killCount++;if(e.ground)this.stats.groundKills++;else this.stats.airKills++;
    const values={scout:100,swoop:150,interceptor:220,disc:300,skimmer:180,convoy:440,tender:550,drone:90,sentry:370,turret:250,battery:400,bunker:600,boss:3500+this.levelIndex*1000};
    this.addScore(values[e.kind]||100);this.burst(e.x,e.y,e.ground?'#ffbd70':'#9cf5ef',e.kind==='boss'?90:18);
    this.explode(e.x,e.y,{kind:e.kind==='boss'?'boss':e.ground?'ground':'air',r:e.kind==='boss'?178:e.ground?e.kind==='bunker'?90:78:e.kind==='disc'?65:54,ground:e.ground,duration:e.kind==='boss'?3.6:e.ground?2:1.5});
    this.emit('explosion',{boss:e.kind==='boss'});
    if(e.kind==='boss'){this.completeSector();return;}
    if(e.supply||this.killCount%9===0){
      const kind=e.supply?'shield':this.player.weapon<3?'weapon':this.killCount%18===0?'life':'shield';
      this.pickups.push({x:e.x,y:e.y,kind,age:0});
    }
  }
  hurtPlayer(){
    const p=this.player;if(p.invulnerable>0||this.state!=='playing')return;
    if(p.shield){p.shield=false;p.invulnerable=1.5;this.burst(p.x,p.y,'#6df9e4',24);this.hostile=this.hostile.filter(b=>dist2(b,p)>150**2);this.emit('hit',{shield:true});return;}
    this.lives--;this.stats.deaths++;this.burst(p.x,p.y,'#fff0cd',35);this.explode(p.x,p.y,{kind:'player',r:76,duration:1.7});this.emit('hit',{shield:false});
    this.hostile=[];this.shots=[];this.bombs=[];
    if(this.lives<=0){p.alive=false;this.state='gameover';this.emit('gameover',{score:this.score,sector:this.levelIndex});return;}
    Object.assign(p,{x:240,y:605,invulnerable:3.2,weapon:Math.max(1,p.weapon-1),fireCooldown:.3,bombCooldown:.3});
  }
  completeSector(){
    this.lastBonus=1000+this.lives*150;this.addScore(this.lastBonus);this.hostile=[];this.shots=[];this.bombs=[];
    this.enemies=[];if(!this.practice&&!this.preview)this.unlocked=Math.max(this.unlocked,Math.min(LEVELS.length-1,this.levelIndex+1));
    this.state=this.practice||this.levelIndex===LEVELS.length-1?'victory':'sectorClear';this.emit(this.state,{score:this.score,sector:this.levelIndex,bonus:this.lastBonus,unlocked:this.unlocked});
  }
  update(dt,input={}){
    dt=clamp(Number(dt)||0,0,.05);
    // Terminal screens keep the final detonation moving while combat stays
    // stopped. Pause freezes both the simulation and every visual effect.
    if(['playing','gameover','sectorClear','victory'].includes(this.state))this.advanceExplosions(dt);
    if(this.state!=='playing')return;
    // Small integration steps keep collisions consistent across 30/60/120 Hz screens.
    const steps=Math.max(1,Math.ceil(dt/(1/120)));const h=dt/steps;
    for(let i=0;i<steps&&this.state==='playing';i++)this.step(h,input);
  }
  step(dt,input){
    this.time+=dt;this.totalTime+=dt;this.scroll+=this.level.scrollSpeed*dt;this.bannerTime=Math.max(0,this.bannerTime-dt);
    const p=this.player;p.invulnerable=Math.max(0,p.invulnerable-dt);p.fireCooldown=Math.max(0,p.fireCooldown-dt);p.bombCooldown=Math.max(0,p.bombCooldown-dt);
    let dx=Number(input.dx)||0,dy=Number(input.dy)||0;
    if(input.pointer&&Number.isFinite(input.pointer.x)&&Number.isFinite(input.pointer.y)){
      const ax=input.pointer.x-p.x,ay=input.pointer.y-p.y,d=Math.hypot(ax,ay);dx=d?ax/d:0;dy=d?ay/d:0;
      const move=Math.min(d,330*dt);p.x+=dx*move;p.y+=dy*move;
    }else{const d=Math.max(1,Math.hypot(dx,dy));dx/=d;dy/=d;p.x+=dx*282*dt;p.y+=dy*282*dt;}
    p.x=clamp(p.x,this.flight.left,this.flight.right);p.y=clamp(p.y,155,684);p.tilt+=(dx*.35-p.tilt)*Math.min(1,dt*12);
    if(input.fire)this.fireAir();if(input.bomb)this.dropBomb();
    while(this.waveIndex<this.waves.length&&this.time>=this.waves[this.waveIndex].t)this.spawnWave(this.waves[this.waveIndex++]);
    if(!this.bossSpawned&&this.time>=this.level.duration){
      this.bossSpawned=true;this.spawnBoss(-90);this.banner=this.level.bossName.toUpperCase()+' · BOMB THE REACTOR';this.bannerTime=4;this.emit('boss');
    }
    if(this.bossSpawned&&!this.practice){this.escortTimer-=dt;if(this.escortTimer<=0){this.escortTimer=7;this.spawnWave({kind:['scout','skimmer','drone'][this.levelIndex],count:2,side:1,pattern:this.levelIndex%3});}}
    for(const e of this.enemies){
      if(e.hp<=0)continue;e.age+=dt;e.damageFlash=Math.max(0,e.damageFlash-dt);
      if(e.kind==='boss'){
        e.y=Math.min(145,e.y+42*dt);
        if(this.difficulty==='veteran')e.x=240+Math.sin(e.age*.43)*(65+this.levelIndex*6);
        else{
          // Visible openings, not continuous tracking. Ease to a new position
          // over about a second, then stay still for the rest of the beat.
          const stops=e.variant==='gate'?[240,184,296,240]:e.variant==='relay'?[240,212,268,240]:[240,282,198,240],beat=4.2,k=Math.floor(e.age/beat);
          const f=clamp((e.age%beat)/1.15,0,1),smooth=f*f*(3-2*f);
          e.x=k===0?240:stops[(k-1)%stops.length]+(stops[k%stops.length]-stops[(k-1)%stops.length])*smooth;
        }
      }else if(e.ground){
        e.y+=this.level.scrollSpeed*dt;
        if(e.kind==='convoy')e.x=clamp(e.baseX+(e.side||1)*Math.min(e.age*21,128),44,436);
      }
      else{
        e.y+=e.vy*dt;
        if(e.kind==='skimmer'){e.y+=40*dt;e.x=clamp(e.baseX+(e.side||1)*(e.age*51+Math.sin(e.age*2)*20),-80,560);}
        else if(e.kind==='drone'){e.y+=48*dt;e.x=e.baseX+Math.sin(e.age*2.1+e.phase)*27;}
        else if(e.kind==='tender'){
          e.y-=38*dt;e.x=e.baseX+Math.sin(e.age*.8+e.phase)*44;
          if(!e.deployed&&e.y>140){
            e.deployed=true;for(const x of [-31,31])this.spawn('drone',e.x+x,e.y+10,{fireTimer:1.6,phase:x>0?2:0});
          }
        }
        else if(e.kind==='swoop')e.x=e.baseX+Math.sin(e.age*1.9+e.phase)*68;
        else if(e.kind==='interceptor')e.x=clamp(e.baseX+Math.sin(e.age*1.1+e.phase)*95,20,460);
        else if(e.kind==='disc')e.x=e.baseX+Math.sin(e.age*1.4+e.phase)*42;
        else e.x=e.baseX+Math.sin(e.age*1.5+e.phase)*18;
      }
      e.fireTimer-=dt;if(e.fireTimer<=0){this.enemyFire(e);e.fireTimer=(e.kind==='boss'?this.rules.bossVolley*(this.level.fireBeat??1):e.kind==='sentry'?4.7:e.kind==='convoy'?4.4:e.ground?2.8:e.kind==='scout'?4.2:3.1)*this.rules.rate;}
    }
    for(const b of this.shots){
      if(b.dead)continue;const oldX=b.x,oldY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
      for(const e of this.enemies){if(e.ground||e.hp<=0)continue;
        if(segmentHit(oldX,oldY,b.x,b.y,e.x,e.y,e.r+b.r)){b.dead=true;this.damageEnemy(e,b.damage);break;}}
    }
    for(const b of this.bombs){
      b.age+=dt;b.targetY+=this.level.scrollSpeed*dt;
      const t=clamp(b.age/b.duration,0,1);b.x=b.startX+(b.targetX-b.startX)*t;b.y=b.startY+(b.targetY-b.startY)*t;
      if(t>=1&&!b.dead){
        b.dead=true;const radius=31;this.blasts.push({x:b.targetX,y:b.targetY,r:radius,age:0,duration:.36});this.burst(b.targetX,b.targetY,'#ffbf73',8);
        this.explode(b.targetX,b.targetY,{kind:'bomb',r:72,ground:true,duration:1.5});
        // The fortress's visible center is its bomb-only reactor; other ground structures have hull collisions.
        for(const e of this.enemies){if(!e.ground||e.hp<=0)continue;const aimRadius=e.kind==='boss'?this.reactorRadius:radius+e.r*.6;
          if(dist2(e,{x:b.targetX,y:b.targetY})<aimRadius**2){
            if(e.kind==='boss'&&relayShielded(e,{difficulty:this.difficulty})){this.emit('shieldImpact');continue;}
            if(e.kind==='boss')this.emit('reactorHit');
            this.damageEnemy(e,BOMB_DAMAGE);
            if(this.state!=='playing')return;
          }}
      }
    }
    if(this.state!=='playing')return;
    for(const b of this.hostile){
      const x=b.x,y=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.age+=dt;
      if(!b.dead&&segmentHit(x,y,b.x,b.y,p.x,p.y,p.r+b.r)){b.dead=true;this.hurtPlayer();if(this.state!=='playing')break;}
    }
    if(this.state!=='playing')return;
    for(const e of this.enemies){if(!e.ground&&e.hp>0&&dist2(e,p)<(e.r*.7+p.r)**2){this.hurtPlayer();break;}}
    for(const item of this.pickups){
      item.age+=dt;item.y+=70*dt;if(!item.dead&&dist2(item,p)<28**2){
        item.dead=true;if(item.kind==='weapon')p.weapon=Math.min(3,p.weapon+1);else if(item.kind==='shield')p.shield=true;else this.lives=Math.min(9,this.lives+1);
        this.addScore(250);this.burst(item.x,item.y,'#9cffe2',10);this.emit('pickup',{kind:item.kind});this.banner=item.kind==='weapon'?'AIR WEAPON UPGRADED':item.kind==='shield'?'SHIELD ONLINE':'EXTRA SHIP';this.bannerTime=1.5;
      }
    }
    for(const b of this.blasts){b.age+=dt;b.y+=this.level.scrollSpeed*dt;}
    for(const a of this.particles){a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vx*=1-dt*1.7;a.vy*=1-dt*1.7;}
    this.enemies=this.enemies.filter(e=>e.hp>0&&e.y<790&&e.x>-120&&e.x<600).slice(-80);
    this.shots=this.shots.filter(b=>!b.dead&&b.y>-30&&b.x>this.flight.left-42&&b.x<this.flight.right+42).slice(-100);
    this.hostile=this.hostile.filter(b=>!b.dead&&b.y>-40&&b.y<760&&b.x>this.flight.left-62&&b.x<this.flight.right+62&&b.age<12).slice(-240);
    this.bombs=this.bombs.filter(b=>!b.dead);this.blasts=this.blasts.filter(b=>b.age<b.duration);
    this.particles=this.particles.filter(a=>a.age<a.life);this.pickups=this.pickups.filter(a=>!a.dead&&a.y<760);
  }
}
