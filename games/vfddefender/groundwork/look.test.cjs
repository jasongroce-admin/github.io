const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const source=fs.readFileSync(require.resolve('./look.js'),'utf8');
function setup(overrides={}){
 const calls=[],g={console,URL,window:{},document:{currentScript:{src:'https://example.test/groundwork/look.js'}},
  baseLevels:[{name:'Cottage Front Fire 1'}],currentLevel:1,timeOfDay:0,gameState:'playing',
  drawBackground(){calls.push(['old-bg']);},drawSprite(...a){calls.push(['old-sprite',...a]);return true;},
  Particle:class {update(){this.life--;}draw(){calls.push(['old-particle']);}},
  Image:class {complete=true;naturalWidth=1200;naturalHeight=600;},
  ctx:new Proxy({filter:'none'},{get(o,k){return k in o?o[k]:(...args)=>{calls.push([k,...args]);};}}),...overrides};
 const update=g.Particle.prototype.update;
 vm.runInNewContext(source,g);
 return {g,calls,update};
}
test('the art pass paints only with the right level, mode and assets',()=>{
 for(const overrides of [{},{currentLevel:2},{gameState:'builder'},{timeOfDay:4},{baseLevels:[{name:'Builder Test'}]},{Image:class{complete=false;naturalWidth=0;}}]){
  const {g,calls}=setup(overrides);g.drawBackground();
  assert.equal(calls.some(a=>a[0]==='drawImage'),Object.keys(overrides).length===0);
 }
});
test('keeps original destination coordinates and falls back immediately in Classic',()=>{
 const {g,calls}=setup();
 g.drawSprite('normalHouseWhiteCottage',80,220,300,200);
 assert.deepEqual(calls.find(a=>a[0]==='drawImage').slice(-4),[80,220,300,200]);
 g.window.groundworkLook.setEnabled(false);
 g.drawSprite('normalHouseWhiteCottage',80,220,300,200);
 assert.ok(calls.some(a=>a[0]==='old-sprite'));
});
test('only particle painting changes; lifetime and physics remain untouched',()=>{
 const {g,calls,update}=setup();
 assert.equal(g.Particle.prototype.update,update);
 const p=new g.Particle();
 Object.assign(p,{x:11,y:17,type:'water',life:15,vx:9,vy:-1,size:3,color:'#9de3ff'});
 p.draw();assert.equal(p.life,15);
 assert.ok(calls.some(a=>a[0]==='ellipse'&&a[1]===11&&a[2]===17));
 p.update();assert.equal(p.life,14);
});
