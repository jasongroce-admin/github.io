import {targets,createDrill,reading,setTool,useTool,stepBack,observeFailure,stepDrill} from './drill.js';
const $=x=>document.getElementById(x), cv=$('stage'), g=cv.getContext('2d'), W=cv.width,H=cv.height;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let s=createDrill(),last=0;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),fract=n=>n-Math.floor(n);
const hash=n=>fract(Math.sin(n*213.423+1)*43758.5453);
const colors={warning:'#e7a26b',panel:'#fae1a5',reference:'#a3c7bd'};
const bx=[231,442,661],by=165,bw=205,bh=226;
function polygon(pts,fill,stroke=null){
 g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();
 if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function text(t,x,y,c,px=14,align='left'){
 g.font=`700 ${px}px system-ui`;g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y);
}
function line(ps,c,w=2){
 g.beginPath();g.moveTo(...ps[0]);for(const p of ps.slice(1))g.lineTo(...p);g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.stroke();
}
function gradient(x,y,x2,y2,stops){const gg=g.createLinearGradient(x,y,x2,y2);for(const [k,c] of stops)gg.addColorStop(k,c);return gg;}
function glow(x,y,r,color){const gg=g.createRadialGradient(x,y,0,x,y,r);gg.addColorStop(0,color);gg.addColorStop(1,'#00000000');g.fillStyle=gg;g.fillRect(x-r,y-r,r*2,r*2);}
function bay(x,i,thermal){
 const c=thermal?['#633a70','#322e61','#282b55'][i]:['#9a7458','#bd9b75','#aa9a81'][i];
 const shadow=thermal?'#222143':'#635444',shine=thermal?'#8262a0':'#d4b58f';
 rect(x,by,bw,bh,c);rect(x,by+bh-9,bw,9,shadow);rect(x,by,4,bh,shine);
 for(let y=by+13;y<by+bh-5;y+=15){
  rect(x,y,bw,1,shadow+'81');rect(x,y+1,bw,1,shine+'45');
 }
 for(let n=0;n<85;n++){
  const px=x+6+hash(4+n)*193,py=by+4+hash(n+385)*215;
  rect(px,py,3+hash(n*7)*5,.7,shadow+'56');
 }
 if(i!==2){rect(x+17,by+25,171,146,shadow+'55');g.strokeStyle=shine+'9a';g.lineWidth=1;g.strokeRect(x+18,by+26,169,144);}
}
function warning(thermal){
 let progress=s.wall==='down'?1:s.wall==='falling'?s.failure:0;
 if(reduced.matches&&s.wall==='falling')progress=0;
 const bx0=bx[0],thermalWarm=thermal?'#ed77784f':'#5b372725';
 if(progress<.01){
  bay(bx0,0,thermal);
  glow(341,279,103,thermalWarm);
  for(const p of [
   [[257,172],[285,208],[282,223],[306,236],[297,267],[311,284],[305,314],[324,361]],
   [[427,180],[386,208],[388,233],[358,255],[361,275],[336,298],[347,321],[328,365]],
   [[280,224],[257,238],[245,258]],[[364,271],[400,268],[428,284]]
  ]){
   line(p,'#432d2b',4);line(p.map(([x,y])=>[x+2,y+1]),'#d097704f',1);
  }
  rect(bx0+39,341,132,27,'#492c24');text('DAMAGED · NO ENTRY',bx0+105,355,'#ffe1a7',11,'center');
 }else{
  rect(bx0,by,bw,bh,thermal?'#231a36':'#3a3028');
  for(let j=0;j<19;j++){
   const startX=bx0+11+(j%5)*40,startY=by+3+Math.floor(j/5)*52;
   const delay=.17*hash(j+14),p=clamp((progress-delay)/(1-delay),0,1),fall=p*p;
   const x=startX+(hash(j*13)-.49)*76*p,y=startY+(391-startY)*fall+15*hash(j*7)*fall;
   const w=29+hash(j+20)*30,h=(23+hash(j*8)*24)*(1-.45*fall);
   g.save();g.translate(x,y);g.rotate((hash(j+24)-.49)*3.4*p);
   polygon([[-w*.47,0],[w*.45,-h*.09],[w*.52,h*.83],[-w*.34,h]],j%3?'#8b6450':'#a57b61','#513a31');g.restore();
  }
  if(progress<.96)glow(335,385,67+progress*31,`rgba(188,152,118,${.31*(1-progress*.55)})`);
 }
}
function pocket(thermal){
 const x=bx[1], p=s.opening;
 bay(x,1,thermal);
 if(!s.open){if(thermal){glow(x+101,by+102,102,'#e9568cec');glow(x+105,by+112,53,'#ffad66ba');}return;}
 rect(x+18,by+29,169,140,'#1b1d1c');rect(x+27,by+34,8,126,'#69574a');rect(x+171,by+34,8,125,'#6b574a');
 if(s.heat>.06){
  glow(x+108,by+105,82,`rgba(242,72,40,${s.heat*.85})`);glow(x+107,by+110,37,`rgba(255,188,63,${s.heat*.72})`);
  for(let j=0;j<7;j++){
   const n=hash(j*9+1),cx=x+66+j*12,y=by+151,h=(26+38*n)*s.heat*(.90+.12*Math.sin(s.t*7+j));
   g.beginPath();g.moveTo(cx-9,y);g.quadraticCurveTo(cx-4,y-h*.72,cx+7,y-h);g.quadraticCurveTo(cx+16,y-h*.35,cx+12,y+1);g.closePath();
   g.fillStyle=gradient(cx,y-h,cx,y,[[0,'#f1662800'],[.48,'#ec6e36da'],[1,'#ffe3a8']]);g.fill();
  }
 }
 const swing=reduced.matches?1:p;
 if(swing<.994){
  g.save();g.translate(x+20,by+28);g.rotate(-swing*.96);
  rect(0,0,167*(1-swing*.46),142,'#9d7759');rect(2,2,166*(1-swing*.46),6,'#c8956b');g.restore();
 }
}
function render(){
 const thermal=s.tool==='thermal',sky=thermal?'#202546':'#83a8b1',horizon=thermal?'#414368':'#c5cfad';
 rect(0,0,W,H,gradient(0,0,0,H,[[0,sky],[.59,horizon],[.60,thermal?'#37344b':'#6e7961'],[1,thermal?'#17192a':'#354239']]));
 for(let i=0;i<19;i++){
  const x=hash(i)*W,y=118+hash(i+59)*92;
  polygon([[x-74,y+90],[x-18,y],[x+54,y+90]],thermal?'#30364f':'#698874');
 }
 polygon([[185,393],[903,393],[1100,525],[0,525]],thermal?'#35314b':'#73776a');
 polygon([[210,151],[872,151],[899,125],[232,125]],thermal?'#323e56':'#54574d');
 polygon([[872,151],[899,125],[899,368],[872,400]],thermal?'#282e3f':'#62544b');
 rect(211,151,662,249,thermal?'#211f39':'#6e5949');
 warning(thermal);pocket(thermal);bay(bx[2],2,thermal);
 if(thermal)glow(752,243,87,'#7aa6cc33');
 for(let i=0;i<3;i++){
  const q=targets[i],x=bx[i];
  rect(x,123,205,26,thermal?'#232a45':'#304238');
  text(q.name.toUpperCase(),x+103,137,colors[q.id],11,'center');
 }
 if(s.wall!=='down'){
  const x=targets.find(x=>x.id===s.aim).x,y=263;
  const c=colors[s.aim];line([[x-21,y],[x-10,y]],c);line([[x+10,y],[x+21,y]],c);line([[x,y-20],[x,y-10]],c);line([[x,y+10],[x,y+20]],c);
 }
 line([[244,450],[858,450]],s.atMarker?'#bbf2a2':'#e7c662',4);
 text(s.atMarker?'AT OBSERVATION MARKER':'OBSERVATION MARKER',554,478,s.atMarker?'#d5ffc1':'#f8dfa0',14,'center');
 if(thermal){
  rect(26,26,221,54,'#191c30e8');text('THERMAL CAMERA',39,43,'#c2c4ec',11);text(reading(s),39,63,'#ffe3ad',16);
 }else{
  rect(27,25,192,53,'#1a2924ed');text('IN HAND',39,42,'#b4c5b0',11);text(s.tool==='pike'?'PIKE POLE':'NOZZLE',39,62,'#f3e1b0',16);
  if(s.tool==='pike'){
   line([[930,518],[1009,307]],'#47382b',14);line([[930,518],[1009,307]],'#d5a05e',8);line([[1009,307],[1023,281],[1043,279]],'#98a9a4',8);
  }else{
   polygon([[884,525],[875,487],[919,454],[955,455],[1006,525]],'#262e2b','#6d7c73');
   line([[875,486],[916,455]],'#a8aaa4',5);
  }
 }
 if(s.stream>0){
  const f0=reduced.matches?.45:s.t;
  for(let i=0;i<31;i++){
   const p=fract(i*.069+f0*1.72),x=898+(551-898)*p,y=469+(283-469)*p-(50+hash(i)*20)*Math.sin(Math.PI*p)+(hash(i+34)-.5)*17*p;
   line([[x+8,y+4],[x,y]],i%3?'#9bdeeae0':'#e8fcfde9',1.5+hash(i)*2.3);
  }
  glow(551,288,40,'#d9fbf958');
 }
 if(s.clear){
  rect(W-269,24,245,54,'#264b38ed');text('DRILL COMPLETE',W-143,43,'#c7f4c4',16,'center');text('Debris area remains off limits',W-143,65,'#e4eed8',12,'center');
 }
}
function sync(){
 for(const t of targets)$('bay-'+t.id).setAttribute('aria-pressed',String(s.aim===t.id));
 for(const id of ['thermal','pike','nozzle'])$('tool-'+id).setAttribute('aria-pressed',String(s.tool===id));
 const verb={thermal:'Scan surface',pike:'Open practice panel',nozzle:'Spray pocket'}[s.tool];
 if($('use').textContent!==verb)$('use').textContent=verb;
 const step=s.atMarker?'Return to equipment station':'Step back to marker';
 if($('back').textContent!==step)$('back').textContent=step;
 const node=$('instruction');node.dataset.clear=String(s.clear);
 if(node.textContent!==s.feedback)node.textContent=s.feedback;
}
for(const t of targets)$('bay-'+t.id).onclick=()=>{s.aim=t.id;sync();};
for(const id of ['thermal','pike','nozzle'])$('tool-'+id).onclick=()=>{setTool(s,id);sync();};
cv.addEventListener('pointerdown',e=>{
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 if(x<216||x>874||y<120||y>401)return;
 s.aim=targets[x<440?0:x<659?1:2].id;sync();
});
$('use').onclick=()=>{useTool(s);sync();};
$('back').onclick=()=>{stepBack(s);sync();};
$('observe').onclick=()=>{observeFailure(s);sync();};
$('reset').onclick=()=>{s=createDrill();sync();};
function tick(now){
 const d=last?Math.min(.07,(now-last)/1000):0,old=s.feedback;last=now;stepDrill(s,d);
 if(old!==s.feedback)sync();
 render();requestAnimationFrame(tick);
}
sync();requestAnimationFrame(tick);
