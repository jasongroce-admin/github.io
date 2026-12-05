const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/look.js','utf8');
async function fixture(){
  const events=[], noop=()=>{}, gradient={addColorStop:noop};
  const ctx=new Proxy({}, {get(t,key){
    if(key in t)return t[key];
    if(key==='drawImage')return (...a)=>events.push(['image',a[0].src,...a.slice(1)]);
    if(key==='moveTo')return (...a)=>events.push(['start',...a]);
    if(key==='quadraticCurveTo')return (...a)=>events.push(['curve',...a]);
    if(key==='fill')return ()=>events.push(['fill']);
    if(key==='createLinearGradient'||key==='createRadialGradient')return ()=>gradient;
    return noop;
  }});
  class Image{
    constructor(){this.complete=true;this.naturalWidth=500;this.naturalHeight=300;}
    decode(){return Promise.resolve();}
  }
  class Particle{
    draw(){events.push(['old particle']);}
    update(){this.x++;}
  }
  const initialUpdate=Particle.prototype.update;
  const display={
    updateAndDrawPointPopups:()=>events.push(['old popup']),
    drawBackground:()=>events.push(['old background']),
    drawSprite:(...a)=>events.push(['old sprite',...a]),
    drawFacingActorSprite:()=>events.push(['old actor']),
    drawSilhouetteSpriteFitted:noop,drawCivilianRescue:noop,
    drawSideFireTruck:()=>events.push(['old truck']),
    drawTankerConnection:noop,renderLevel1GuideStep:noop
  };
  const s={
    ctx,document:{currentScript:{src:'https://example.invalid/look.js'},createElement:()=>({getContext:()=>ctx}),getElementById:()=>null},
    URL,Image,Particle,window:{},canvas:{},gameState:'playing',currentLevel:1,timeOfDay:0,
    baseLevels:[{name:'Cottage Front Fire 1'}],...display,levelElapsedMs:15700,
    truckVisible:true,truckFacing:-1,truck:{x:800,minX:650,maxX:900},getTruckRenderScale:()=>1,
    getTruckY:()=>525,getTruckSpriteRenderSpec:()=>({key:'engineLeft',x:800,y:370,w:300,h:155}),
    SPRITE_READY:{engineLeft:true},ensureSpritesLoaded:noop,
    fireSpots:[],pendingDispatchLevel:null,truckEntryState:null,
    getTruckNozzlePoint:()=>({x:840,y:427}),getFirefighterHoseHandPoint:()=>null,
    getHoseSprayOriginPoint:()=>({x:590,y:330}),
    rescueState:{firefighter:{x:770,facing:-1,vx:-1}},isSpraying:true,
    score:27,tankerSupport:{state:'arrive',x:740},boroTankerSupport:null,
    ENTITY_LAYOUT:{engine:{x:0,w:290}},ROAD_LANE_Y:521,FIRETRUCK_LANE_Y:525,GRASS_Y:430
  };
  vm.runInNewContext(src,s);
  assert.equal(await s.window.firstCallLook.ready,true);
  return {s,events,initialUpdate};
}
test('first-call art is opt-in only through the preview and falls back for other missions',async()=>{
  const {s,events}=await fixture();
  assert.equal(s.window.firstCallLook.isActive(),true);
  for(const [state,level] of [['dispatch',1],['playing',2],['title',1]]){
    s.gameState=state;s.currentLevel=level;s.drawBackground();s.drawSideFireTruck();
    assert.deepEqual(events.splice(0),[['old background'],['old truck']]);
  }
  s.gameState='playing';s.currentLevel=1;s.window.firstCallLook.setEnabled(false);
  s.drawBackground();assert.deepEqual(events.splice(0),[['old background']]);
});
test('new props, trucks, crew and civilian paint inside their existing draw geometry',async()=>{
  const {s,events}=await fixture();
  s.drawBackground();events.length=0;
  s.drawSideFireTruck();
  s.drawSprite('semiTankRight',50,450,320,125);
  s.drawSprite('normalHouseWhiteCottage',125,280,350,200);
  s.drawSprite('treeOakRealistic',350,250,230,220);
  s.drawSprite('shrubCluster',395,390,150,55);
  s.drawFacingActorSprite('firefighter_running',{x:460,y:420,w:92,h:88},-1);
  s.drawFacingActorSprite('female_civilian',{x:396,y:435,w:72,h:81},1);
  s.drawSprite('fenceWhiteRow',20,420,220,62);
  s.drawSprite('benchWood',95,420,83,50);
  const images=events.filter(e=>e[0]==='image');
  assert.deepEqual(images[0],['image','https://example.invalid/engine.webp',0,0,300,155]);
  assert.deepEqual(images[1],['image','https://example.invalid/tanker.webp',50,450,320,125]);
  for(const name of ['cottage-set.webp','crew.webp','civilian.webp']){
    assert.ok(images.some(e=>e[1]?.endsWith(name)),name);
  }
  assert.ok(events.every(e=>!e[0].startsWith('old')));
});
test('flames respond to original fire status; visual switching leaves simulation and update untouched',async()=>{
  const {s,events,initialUpdate}=await fixture();
  s.fireSpots.push({x:200,y:260,w:58,h:43,active:true,health:77,maxHealth:100});
  const snap=()=>JSON.stringify([s.fireSpots,s.score,s.levelElapsedMs,s.truck,s.rescueState,s.tankerSupport,s.isSpraying]);
  const before=snap();
  const p=Object.assign(new s.Particle(),{type:'water',x:300,y:300,vx:6,vy:-4,size:4,life:28});
  const init={...p};
  s.drawBackground();events.length=0;
  p.draw();s.updateAndDrawPointPopups();
  const burning=events.filter(e=>e[0]==='fill').length;
  assert.ok(burning>=12);
  assert.ok(events.some(e=>e[0]==='curve'&&e[3]===590&&e[4]===330));
  assert.deepEqual({...p},init);
  s.window.firstCallLook.setEnabled(false);s.drawBackground();p.draw();
  assert.equal(snap(),before);
  assert.equal(s.Particle.prototype.update,initialUpdate);
  p.update();assert.equal(p.x,301);
  s.fireSpots[0].health=0;
  s.window.firstCallLook.setEnabled(true);s.drawBackground();events.length=0;p.draw();
  assert.ok(events.filter(e=>e[0]==='fill').length<burning-5);
});
