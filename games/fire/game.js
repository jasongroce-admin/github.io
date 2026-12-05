import {drawRollingWheels,ENGINE_WHEELS,TANKER_WHEELS} from './animation.js';
import {W,H,GROUND,G,STEP,CALLS,create,step,nozzle,solve,toggleMount,canMount,hose} from './sim.js';
import {makeCamera,aimOnWall,paintPerspective} from './camera.js';
import {walkBasis,followCamera,rootPose} from './motion.js';
const $=id=>document.getElementById(id), canvas=$('scene'), g=canvas.getContext('2d');
const assetNames={yard:'landscape',atlas:'cottage-set',truck:'engine',tanker:'tanker',man:'crew',woman:'crew-woman',resident:'civilian',backMan:'back-crew-a',backWoman:'back-crew-b',fpsNozzle:'handline-first-person'};
const art=Object.fromEntries(Object.entries(assetNames).map(([key,name])=>{const im=new Image();im.src=new URL('./assets/'+name+'.webp',import.meta.url).href;return [key,im];}));
const rects={house:[15,159,663,477],oak:[682,49,560,615],shrub:[691,880,544,218]};
let view='third', s=create(), phase='menu', intro=0, aim={x:260,y:335}, pointer=null, crew='man', last=0, lag=0, currentCall=0, lastHUD='', assets=false;
const keys=new Set(), touchMoves=new Map();
const angles={third:{yaw:0,pitch:0},first:{yaw:0,pitch:0}};
let renderCam=null,camAnchor=null,lookToggle=false,looking=null,lookAt=null;
const camNow=()=>makeCamera(s,view,{...angles[view],anchor:camAnchor||rootPose(s),bob:!reduce.matches&&view==='first'?Math.sin(s.gait)*Math.min(3.6,Math.hypot(s.vx,s.vz)*.023):0});
function setLook(active){
 lookToggle=active;
 $('look').setAttribute('aria-pressed',String(lookToggle));
}
function describeControls(){
 const side=view==='side';
 $('advance').hidden=side;$('retreat').hidden=side;
 $('look').hidden=side;$('center-look').hidden=side;
 $('keys').textContent=side?'A / D or arrows: move · E: enter / exit · Q: jet / fan · V: view · Aim and hold to spray.':
 (view==='first'?'First person: WASD or arrows to walk and strafe. ':'Third person: WASD or arrows to move. ')+
 'Right-drag to look (or tap Look, then drag). Aim and hold to spray. E: mount · Q: spray mode · V: view.';
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const P=(x,y)=>({x,y});
function paint(c){g.fillStyle=c;g.fill();}
function shape(points,color){g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();paint(color);}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function round(x,y,w,h,r,c){g.beginPath();g.roundRect(x,y,w,h,r);paint(c);}
function oval(x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);paint(c);}
function line(x,y,a,b,c,w=2){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();}
function gradient(x0,y0,x1,y1,stops){const p=g.createLinearGradient(x0,y0,x1,y1);for(const [n,c] of stops)p.addColorStop(n,c);return p;}
function glow(x,y,r,a,b){const p=g.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,a);p.addColorStop(1,b);return p;}
function sprite(name,x,y,w,h){if(!assets)return;g.drawImage(art.atlas,...rects[name],x,y,w,h);}
function label(t,x,y,c='#ffedce',font='800 14px system-ui',align='center'){
 g.save();g.font=font;g.textAlign=align;g.lineWidth=3;g.strokeStyle='#26332baf';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);g.restore();
}
function contact(x,y,w){oval(x+w*.52,y,w*.49,Math.max(2,w*.025),'#1b271d57');oval(x+w*.46,y,w*.33,Math.max(1.5,w*.013),'#18251b52');}
function drawVehicle(im,cx,y,w,h,face=-1,labelText='',roll=0){
 const x=cx-w/2;contact(x,y-1,w);
 if(!assets)return;
 g.save();g.translate(face<0?x+w:x,y-h);g.scale(face<0?-1:1,1);g.drawImage(im,0,0,w,h);drawRollingWheels(g,im,w,h,roll,im===art.tanker?TANKER_WHEELS:ENGINE_WHEELS,face);g.restore();
 if(labelText)label(labelText,cx+(face<0?w*.11:-w*.11),y-h*.50,'#ffe0ad','900 11px system-ui');
 if((s.t%1.03)<.57&&phase==='play'){
  const lx=x+w*(face<0?.22:.78);
  oval(lx,y-h*.94,18,16,glow(lx,y-h*.94,18,'#ff82689f','#df452200'));
  round(lx-5,y-h*.94-2,10,4,1.7,'#ff9c75');
 }
}
function actor(im,x,y,face=1,moving=false){
 if(!assets)return;
 const h=77,w=h*im.naturalWidth/im.naturalHeight, stride=moving&&!reduce.matches?Math.sin(s.t*21+x*.04):0;
 contact(x-17,y+1,34);
 g.save();g.translate(x,y);g.scale(face<0?-1:1,1);
 if(!stride)g.drawImage(im,-w/2,-h,w,h);
 else {
  const ih=im.naturalHeight,iw=im.naturalWidth,cut=Math.round(ih*.72),mid=Math.round(iw*.50),leg=h*(ih-cut)/ih;
  g.drawImage(im,0,cut,mid,ih-cut,-w/2-stride*4,-leg-Math.max(0,stride)*3,w*mid/iw,leg);
  g.drawImage(im,mid,cut,iw-mid,ih-cut,-w/2+w*mid/iw+stride*4,-leg-Math.max(0,-stride)*3,w*(iw-mid)/iw,leg);
  g.drawImage(im,0,0,iw,cut,-w/2,-h-Math.abs(stride)*1.6,w,h-leg+1.5);
 }
 g.restore();
}
const patches=Array.from({length:190},(_,i)=>[(i*379.221)%1200,(i*19.21)%62,1+(i*1.43)%3]);
function terrain(){
 if(assets){
  const im=art.yard,y=Math.round(im.naturalHeight*.754);
  g.drawImage(im,0,0,im.naturalWidth,y,0,0,W,431);
  g.drawImage(im,0,y,im.naturalWidth,im.naturalHeight-y,0,431,W,H-431);
 }else rect(0,0,W,H,gradient(0,0,0,H,[[0,'#96b7ce'],[.66,'#d5dac1'],[.67,'#829646'],[1,'#4a632e']]));
 const shoulder=gradient(0,503,0,600,[[0,'#74765900'],[.2,'#8c8b69'],[.3,'#6d6b56'],[.85,'#5b6556'],[1,'#50664100']]);
 shape([[0,524],[1200,506],[1200,590],[0,603]],shoulder);
 const asphalt=gradient(0,522,0,588,[[0,'#656b62'],[.11,'#4b544e'],[.68,'#59615a'],[1,'#7d7971']]);
 shape([[0,536],[1200,522],[1200,574],[0,589]],asphalt);
 for(const [x,y,r] of patches){const base=536-x*.012;if(y<48)rect(x,base+y,r,1,y<15?'#b2af8f29':'#252b292a');}
}
function fence(x,y,w){
 const color=gradient(0,y-42,0,y,[[0,'#e3dbc3'],[1,'#a4a186']]);
 for(const ht of [12,29])round(x,y-ht,w,6,1,'#8d866c');
 for(let px=x+2;px<x+w-8;px+=15){
  shape([[px,y],[px,y-34],[px+4,y-40],[px+9,y-34],[px+9,y]],color);rect(px+1,y-31,1,29,'#f2e8cf90');
 }
}
function building(x,y,w,h,small=false){
 contact(x,y+h,w);
 const c=gradient(x,y,x+w,y+h,[[0,small?'#a88a64':'#bc7253'],[1,'#744938']]);
 rect(x,y+h*.27,w,h*.73,c);
 for(let yy=y+h*.35;yy<y+h;yy+=12)line(x,yy,x+w,yy,'#4e3e34a0',1.4);
 shape([[x-12,y+h*.32],[x+w*.41,y],[x+w+10,y+h*.31]],gradient(0,y,0,y+h*.35,[[0,'#5b6360'],[1,'#353e3b']]));
 line(x-9,y+h*.32,x+w*.41,y+3,'#b9ab8a',2.5);
 const dx=x+w*.56,dy=y+h*.57;round(dx,dy,w*.31,h*.42,4,'#5d4937');rect(dx+4,dy+5,w*.31-8,h*.42-6,'#87745b');
 for(let j=1;j<=4;j++)line(dx+4,dy+j*h*.08,dx+w*.31-4,dy+j*h*.08,'#5a4d3c',1.7);
 round(x+w*.15,y+h*.48,w*.19,h*.21,3,'#ece0bf');rect(x+w*.163,y+h*.51,w*.165,h*.16,'#516b6d');
}
function drawProps(){
 if(s.c.scene==='cottage'){
  fence(44,521,199);fence(429,524,147);
  contact(99,520,411);sprite('house',92,287,423,235);contact(473,522,175);sprite('oak',463,311,211,220);sprite('shrub',439,479,117,47);
 }else if(s.c.scene==='workshop'){
  fence(51,523,205);building(170,320,264,202);sprite('oak',473,305,205,219);
  for(let r=0;r<3;r++)for(let j=0;j<5-r;j++){
   const x=446+r*9+j*16,y=506-r*10;oval(x,y,8,8,'#69422f');oval(x-1,y-1,5.7,5.7,'#bc986b');oval(x-1,y-1,3.6,3.6,'#a27d53');
  }
 }else{
  fence(58,523,583);
  sprite('oak',131,297,196,221);sprite('oak',323,316,190,210);sprite('oak',469,303,182,214);
  building(557,402,116,121,true);sprite('shrub',132,486,110,43);sprite('shrub',453,483,100,44);
 }
}
const puff=document.createElement('canvas');puff.width=puff.height=96;
{
 const cc=puff.getContext('2d'),p=cc.createRadialGradient(44,42,4,48,48,48);
 [[0,'#514b44bb'],[.35,'#5e5650a1'],[.68,'#655b5247'],[1,'#574c4200']].forEach(([a,c])=>p.addColorStop(a,c));
 cc.fillStyle=p;cc.fillRect(0,0,96,96);
}
function flame(x,y,w,h,bend,c){
 g.beginPath();g.moveTo(x-w*.6,y);
 g.bezierCurveTo(x-w*.83,y-h*.34,x-w*.04,y-h*.55,x+bend,y-h);
 g.bezierCurveTo(x+bend+w*.40,y-h*.72,x+w*.75,y-h*.52,x+w*.40,y-h*.29);
 g.quadraticCurveTo(x+w*.61,y-h*.45,x+w*.66,y-h*.26);
 g.bezierCurveTo(x+w*.85,y-h*.10,x+w*.32,y+h*.08,x-w*.6,y);g.closePath();paint(c);
}
function fire(){
 const t=phase==='menu'?0.28:s.t;
 for(const [k,z] of s.zones.entries()){
  const power=clamp(z.heat/100,0,1);
  if(z.pending)continue;
  if(z.heat>5)for(let i=0;i<(z.lit?10:4);i++){
   const seed=i*1.35+k*2.21,p=((t*.55+seed*.559)%1),ofs=Math.sin(seed*2.9+p*3)*21;
   const d=18+p*65+power*20,x=z.x+s.c.wind*p*.75+ofs,y=z.y-14-p*(98+power*122);
   g.globalAlpha=(1-p)*(.17+power*.59);
   g.drawImage(puff,x-d*.5,y-d*.5,d,d);g.globalAlpha=1;
  }
  if(!z.lit)continue;
  const h=14+power*58,r=38+power*34;
  g.save();g.globalCompositeOperation='screen';oval(z.x,z.y-7,r,r,glow(z.x,z.y-7,r,'#ff9a515e','#ff612000'));g.restore();
  for(let i=0;i<5;i++){
   const seed=k*3.2+i*2.62,fp=reduce.matches?0:Math.sin(t*(8+i*.7)+seed);
   const x=z.x+(i-2)*z.rx*.33,y=z.y+z.ry*.22+Math.sin(seed)*z.ry*.18,hh=h*(.63+.42*Math.sin(1+seed)**2)*(1+fp*.17),ww=11+power*13;
   const b=Math.sin(seed+t*4)*ww*.38+s.c.wind*.24;
   const color=gradient(x,y-hh,x,y,[[0,'#ff632000'],[.17,'#fa6724ce'],[.58,'#ff9620'],[.84,'#ffc04a'],[1,'#ed7624']]);
   flame(x,y,ww,hh,b,color);
   if(i%2===0)flame(x+2,y+1,ww*.55,hh*.72,b*.6,gradient(x,y-hh*.72,x,y,[[0,'#ffc14400'],[.33,'#ffcf56'],[1,'#fff1a5']]));
  }
 }
}
function drawHose(){
 const p=hose(s), n=p[7];g.lineCap='round';g.lineJoin='round';
 for(const [w,c,dy] of [[9,'#303a30',0],[6,'#ab8a5b',0],[1.7,'#f2ca8b',-1.5]]){
  g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(p[0].x,p[0].y+dy);
  g.bezierCurveTo(p[1].x,p[1].y+dy,p[2].x,p[2].y+dy,p[3].x,p[3].y+dy);
  g.bezierCurveTo(p[4].x,p[4].y+dy,p[5].x,p[5].y+dy,n.x-(n.x-p[6].x)*1.34,p[5].y+dy);
  g.quadraticCurveTo(p[6].x,p[6].y+dy,n.x,n.y+dy);g.stroke();
 }
 oval(p[0].x,p[0].y,5,4,'#d6c095');oval(n.x,n.y,4,3.3,'#e7c38a');
}
function aimGuide(){
 const a=solve(s,aim);if(!a.t)return;
 const fan=s.mode==='fan',wind=s.c.wind*(fan?1:.39);
 if(!s.pressing){
  g.save();g.globalAlpha=.40;
  for(let i=1;i<9;i++){const t=a.t*i/9;oval(a.p.x+a.vx*t+.5*wind*t*t,a.p.y+a.vy*t+.5*G*t*t,i<7?1.4:1.8,1.4,'#ddfbff');}
  g.restore();
 }
 g.save();g.lineWidth=fan?1.2:1.75;g.strokeStyle='#e2f8f6ae';
 g.beginPath();g.arc(a.x,a.y,fan?18:9,0,Math.PI*2);g.stroke();g.restore();
}
function waterFX(){
 g.lineCap='round';
 for(const d of s.drops){
  g.globalAlpha=clamp(d.life*2.2,.23,.87);
  line(d.px,d.py,d.x,d.y,d.spent?'#e0fafc':'#84dbed',d.fan?2.5:3.7);
  if(!d.fan&&!d.spent)line(d.px,d.py,d.x,d.y,'#efffff',1.05);
 }
 g.globalAlpha=1;
 if(s.contact&&s.t-s.contact.t<.11){
  const {x,y}=s.contact;oval(x,y,24,22,glow(x,y,24,'#dbe4d891','#cee9df00'));
 }
}
function scene(move=0){
 terrain();drawProps();fire();
 if(phase==='play'||phase==='clear'){
  if(s.t>=s.c.tanker){
   const x=1350-clamp((s.t-s.c.tanker)/3,0,1)*294;
   drawVehicle(art.tanker,x,590,302,112,-1,'SUPPLY',x-1350);
  }
  drawVehicle(art.truck,s.truck,539,290,128,-1,'FIRE • 01',s.truckOdo);
  if(s.resident&&s.resident.status!=='safe'){
   actor(art.resident,s.resident.x,GROUND,s.resident.facing,s.resident.moving);
   label(s.resident.status==='waiting'?'HELP':'FOLLOWING',s.resident.x,GROUND-87,'#ffe3a5','800 11px system-ui');
  }
  if(!s.mounted)actor(art[crew],s.person,GROUND,s.facing,!!move);
  drawHose();waterFX();if(phase==='play')aimGuide();
 }else{
  drawVehicle(art.truck,938,539,290,128,-1,'FIRE • 01');
 }
}
function arrival(){
 // A cab-view lead-in, not a first-person firefighting mode.
 rect(0,0,W,H,gradient(0,0,0,H,[[0,'#8faec7'],[.56,'#d2d4b7'],[.67,'#647849'],[1,'#384b37']]));
 if(assets){
  const y=art.yard.naturalHeight*.7;
  g.drawImage(art.yard,0,0,art.yard.naturalWidth,y,0,0,W,348);
 }
 const shift=reduce.matches?0:Math.sin(intro*.65)*24;
 const hx=622+shift,hy=343;
 shape([[hx-20,hy],[hx+24,hy],[1190,H],[34,H]],'#777268');
 shape([[hx-17,hy],[hx+21,hy],[1100,H],[119,H]],gradient(0,hy,0,H,[[0,'#656b68'],[1,'#3c4948']]));
 for(let i=0;i<12;i++){
  const travel=(i/12+(reduce.matches?0:intro*.91))%1,depth=travel**2.7;
  const x=hx-18*depth,y=hy+depth*234,w=1+depth*8,h=2+depth*29;
  shape([[x-w/2,y],[x+w/2,y],[x+w/2+1,y+h],[x-w/2-1,y+h]],'#f6ce80c9');
 }
 sprite('house',785-intro*35,240+intro*3,142+intro*28,106+intro*13);
 sprite('oak',923-intro*30,212+intro*3,86+intro*19,113+intro*17);
 const cabin=gradient(0,0,0,H,[[0,'#1b2527'],[1,'#0d1315']]);
 shape([[0,0],[1200,0],[1200,73],[1071,39],[119,39],[0,96]],cabin);
 shape([[0,67],[76,51],[208,560],[0,H]],cabin);shape([[1123,45],[1200,65],[1200,H],[1000,560]],cabin);
 round(57,561,1086,90,25,cabin);
 g.strokeStyle='#253333';g.lineWidth=26;g.beginPath();g.arc(351,614,80,Math.PI,2*Math.PI);g.stroke();
 label('DISPATCH / '+String(currentCall+1).padStart(2,'0'),974,590,'#edbe87','800 14px system-ui');
}
const views=['third','first','side'];
function setView(next){
 if(!views.includes(next))return;
 view=next;renderCam=null;camAnchor=null;looking=null;setLook(false);describeControls();
 for(const name of views)$('view-'+name).setAttribute('aria-pressed',String(name===view));
 $('announce').textContent=view==='third'?'Over-the-shoulder view':view==='first'?'First-person view':'Side view';
}
for(const name of views)$('view-'+name).onclick=()=>setView(name);
$('look').onclick=()=>setLook(!lookToggle);
function recenter(){if(angles[view]){angles[view].yaw=angles[view].pitch=0;renderCam=null;}}
$('center-look').onclick=recenter;
function mode(v){if(phase!=='play')return;s.mode=v;$('jet').setAttribute('aria-pressed',String(v==='jet'));$('fan').setAttribute('aria-pressed',String(v==='fan'));}
function swap(){
 if(phase!=='play')return;
 if(!toggleMount(s,view))$('announce').textContent='Move closer to the engine door.';
}
function sync(){
 const cur=s.resident?.status, burning=s.zones.filter(z=>z.lit).length;
 const status=cur==='waiting'?'Find the resident':cur==='following'?'Escort back to the engine':cur==='safe'?'Resident safe':'No rescue required';
 const sentence=burning?burning+' active '+(burning===1?'hotspot':'hotspots'):'Cooling / checking for spread';
 const key=[status,sentence,s.tanker,s.mounted,Math.round(s.t),canMount(s,view)].join('/');
 if(key===lastHUD)return;lastHUD=key;
 $('mission').textContent=s.c.name;$('objective').textContent=status+' · '+sentence;
 const tank=$('supply');
 tank.textContent=s.tanker==='on scene'?(s.truck>=874?'Refilling': 'Supply on scene · move engine right'):s.tanker==='approaching'?'Supply approaching':'Supply '+Math.ceil(s.c.tanker-s.t)+'s';
 $('mount').textContent=s.mounted?'Exit engine':canMount(s,view)?'Enter engine':'Enter engine (move closer)';
}
function setPhase(v){
 phase=v;lastHUD='';
 $('brief').hidden=v!=='menu';$('skip-wrap').hidden=v!=='arrival';
 $('hud').hidden=v!=='play';$('controls').hidden=v!=='play';$('keys').hidden=v!=='play';$('view-controls').hidden=v!=='play';
 $('restart').hidden=v==='menu';$('mission-result').hidden=v!=='clear';
 if(v==='play'){mode('jet');describeControls();sync();}
 if(v==='clear'){
  $('result-detail').textContent=s.c.name+' · '+s.score+' points · '+(s.resident?'Resident safe and fire cooled.':'Fire cooled and spread stopped.');
  $('next').textContent=currentCall<CALLS.length-1?'Next call':'Call selection';
  $('mission-result').focus();
 }
}
function start(index,showIntro=false){currentCall=index;s=create(index);aim=P(270,328);keys.clear();touchMoves.clear();pointer=null;looking=null;setLook(false);camAnchor=renderCam=null;for(const o of Object.values(angles))o.pitch=o.yaw=0;intro=0;setPhase(showIntro?'arrival':'play');}
$('call').replaceChildren(...CALLS.map((c,i)=>new Option(String(i+1).padStart(2,'0')+' · '+c.name,i)));
$('call').onchange=()=>{s=create(Number($('call').value));currentCall=s.index;$('brief-text').textContent=s.c.goal;};
$('start').onclick=()=>start(Number($('call').value),$('arrival').checked);
$('skip').onclick=()=>setPhase('play');
$('restart').onclick=()=>start(currentCall,false);
$('replay').onclick=()=>start(currentCall,false);
$('next').onclick=()=>{if(currentCall<CALLS.length-1){$('call').value=String(currentCall+1);start(currentCall+1,$('arrival').checked);}else{setPhase('menu');$('start').focus();}};
$('mount').onclick=swap;$('jet').onclick=()=>mode('jet');$('fan').onclick=()=>mode('fan');
$('crew').onclick=()=>{crew=crew==='man'?'woman':'man';$('crew').setAttribute('aria-pressed',String(crew==='woman'));};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('main').requestFullscreen();}catch{$('announce').textContent='Fullscreen is unavailable on this browser.';}};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';});
const scrollKeys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyE','KeyQ','KeyV','KeyF','Space']);
window.addEventListener('keydown',e=>{
 if(phase!=='play'||e.altKey||e.ctrlKey||e.metaKey||!scrollKeys.has(e.code))return;
 if(e.code==='Space'&&/^(BUTTON|SELECT|INPUT)$/.test(document.activeElement?.tagName))return;
 e.preventDefault();keys.add(e.code);if(e.repeat)return;
 if(e.code==='KeyE')swap();if(e.code==='KeyQ')mode(s.mode==='jet'?'fan':'jet');if(e.code==='KeyV')setView(views[(views.indexOf(view)+1)%views.length]);if(e.code==='KeyF')recenter();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();touchMoves.clear();pointer=null;looking=null;});
for(const [id,axis,val] of [['left','x',-1],['right','x',1],['advance','z',1],['retreat','z',-1]]){
 const el=$(id);
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);touchMoves.set(e.pointerId,{axis,val});};
 for(const n of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,e=>touchMoves.delete(e.pointerId));
 el.onclick=e=>{
  if(e.detail!==0||phase!=='play')return;
  const x=axis==='x'?val:0,z=axis==='z'?val:0;
  for(let i=0;i<10;i++)step(s,inputState({x,z}));
 };
}
function point(e){
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H;
 if(view==='side'){aim=P(x,y);return;}
 const hit=aimOnWall(renderCam||camNow(),x,y);
 if(hit)aim=P(clamp(hit.x,18,W-18),clamp(hit.y,80,GROUND+9));
}
canvas.addEventListener('contextmenu',e=>{if(phase==='play')e.preventDefault();});
canvas.onpointermove=e=>{
 if(phase!=='play')return;
 if(e.pointerId===looking&&view!=='side'){
  const b=canvas.getBoundingClientRect(),dx=(e.clientX-lookAt.x)/b.width,dy=(e.clientY-lookAt.y)/b.height,o=angles[view];
  o.yaw=clamp(o.yaw+dx*2.85,-.73,.65);
  o.pitch=clamp(o.pitch-dy*1.54,-.39,.40);
  lookAt=P(e.clientX,e.clientY);return;
 }
 if(pointer===null||e.pointerId===pointer)point(e);
};
canvas.onpointerdown=e=>{
 if(phase!=='play')return;
 const look=view!=='side'&&(e.button===2||lookToggle);
 if(look&&looking===null){
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  looking=e.pointerId;lookAt=P(e.clientX,e.clientY);return;
 }
 if(e.button!==0||pointer!==null)return;
 e.preventDefault();document.activeElement?.blur();canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{
 if(e.pointerId===pointer)pointer=null;
 if(e.pointerId===looking)looking=null;
});
function moveInput(){
 const x=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 const z=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'));
 const axes={x,z};for(const {axis,val} of touchMoves.values())axes[axis]+=val;return axes;
}
function inputState(move){
 return {move:move.x,walk:view==='side'?null:walkBasis(move.x,move.z,view,renderCam||camNow()),aim,
  view,spray:pointer!==null||keys.has('Space')};
}
function tick(now){
 const dt=last?Math.min(.085,(now-last)/1000):0;last=now;
 const move=moveInput();lag+=dt;
 while(lag>=STEP){
  lag-=STEP;
  if(phase==='play'){
   step(s,inputState(move));
   if(s.status==='clear'){setPhase('clear');break;}
  }else if(phase==='arrival'){intro+=STEP;if(intro>3.35)setPhase('play');}
 }
 if(phase==='arrival')arrival();
 else if((phase==='play'||phase==='clear')&&view!=='side'){
  camAnchor=followCamera(camAnchor,rootPose(s),dt,reduce.matches);
  renderCam=camNow();paintPerspective(g,art,s,view,aim,crew,reduce.matches,renderCam);
 }else scene(move.x);
 if(phase==='play'){
  $('water').value=100*s.water/s.c.capacity;
  $('heat').value=clamp(s.zones.reduce((a,z)=>a+(z.lit?z.heat:z.heat*.44),0)/(s.zones.length*.85),0,100);sync();
 }
 requestAnimationFrame(tick);
}
Promise.all(Object.entries(art).filter(([key])=>!key.startsWith('back')).map(([,im])=>im.decode())).then(()=>{assets=true;$('start').disabled=false;$('start').textContent='Respond';},()=>{$('start').textContent='Artwork failed to load';});
requestAnimationFrame(tick);
