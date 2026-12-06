import {PANEL,equipPractice,nearPanel} from './practice.js';
import {chasePose,pitchForView} from './locomotion.js';
import {WIDTH as W,HEIGHT as H,CY,MID,camera,project,horizontal,pick,frameTarget} from './view.js';
import {point as P,EN,HANDOFF,TRUCK,LOWER,UPPER,STEP,add,mul,clamp,dist,groundDist,createLot,createWalkablePractice,stepLot,readyRescue} from './world.js';
import {condition,missionSummary,incidentSignal} from './mission.js';
import {renderLot} from './render.js';
const $=id=>document.getElementById(id),cv=$('scene'),g=cv.getContext('2d');
const mg=$('map').getContext('2d');
const art=Object.fromEntries(Object.entries({yard:'landscape',atlas:'cottage-set',engine:'engine',resident:'civilian',crew:'crew-woman',backCrew:'back-crew-b',frontCrew:'crew-b-front',legKit:'turnout-leg-kit',carryBack:'carry-back',carrySide:'carry-side',carryFront:'carry-front',nozzle:'handline-first-person'}).map(([k,n])=>{const im=new Image();im.src=new URL(((['frontCrew','legKit'].includes(k)||k.startsWith('carry'))?'./assets/':'../assets/')+n+'.webp',import.meta.url).href;return [k,im];}));
const practiceMode=new URLSearchParams(location.search).get('drill')==='walkable';
const makeScene=()=>practiceMode?createWalkablePractice():createLot();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const states={third:{yaw:-.88,pitch:-.17},first:{yaw:-.88,pitch:.10}};
let view='third',s=makeScene(),phase='intro',aim=null,screenAim={x:MID,y:CY},gCam=null,last=0,lag=0,down=null,camAnchor=null,look=false,drag=null,lastHud='',use=false,lookTip=null,toolPulse=false,toolHold=false;
const keys=new Set(),pads=new Map();
function viewOf(){
 const a=states[view],walking=Math.hypot(s.v.x,s.v.z);
 return camera(camAnchor||s.p,a.yaw,a.pitch,view,reduced.matches?0:Math.sin(s.gait)*Math.min(.035,walking*.0071),s.p);
}
function facing(){
 const a=states[view];a.yaw=Math.atan2(-1.85-s.p.x,2.0-s.p.z);a.pitch=view==='first'?.15:-.16;gCam=null;
}
function setLook(v){look=v;$('look').setAttribute('aria-pressed',String(v));}
function setView(v){
 if(view!==v){
  const prev=states[view],next=states[v];next.yaw=prev.yaw;next.pitch=pitchForView(prev.pitch,v);
 }
 view=v;drag=null;setLook(false);gCam=camAnchor=null;
 for(const name of ['first','third'])$(name).setAttribute('aria-pressed',String(name===v));
 $('announce').textContent=v==='first'?'First person':'Third person';
}
function sprayMode(v){s.mode=v;for(const n of ['jet','fan'])$(n).setAttribute('aria-pressed',String(n===v));}
function setPhase(v){
 phase=v;lastHud='';$('intro').hidden=v!=='intro';$('hud').hidden=v==='intro';$('toolbar').hidden=v!=='play';$('result').hidden=v!=='clear';
 $('restart').hidden=v==='intro';
 if(v==='clear'&&s.practice){$('result').querySelector('h2').textContent='Practice complete.';$('result-info').textContent='You located the warm panel, opened it with an aimed pike swing, and cooled the exposed pocket.';$('result').focus();}
 else if(v==='clear'){$('result-info').textContent='Resident safe. Roof, porch, and rear wall cooled in '+Math.ceil(s.t)+' seconds.';$('result').focus();}
}
function focusPanel(){
 const target=P(PANEL.x,PANEL.y,PANEL.z);
 Object.assign(states[view],frameTarget(s.p,target,view));gCam=camAnchor=null;
 const c=viewOf(),q=project(c,target);
 if(q){screenAim={x:q.x,y:q.y};aim=pick(c,q.x,q.y);}
 cv.focus({preventScroll:true});
}
function start(){
 s=makeScene();lag=0;lookTip=null;view=practiceMode?'first':'third';gCam=camAnchor=null;down=drag=null;keys.clear();pads.clear();use=toolPulse=toolHold=false;
 for(const a of Object.values(states))a.yaw=practiceMode?0:-.88;
 states.third.pitch=-.17;states.first.pitch=.10;
 aim=null;screenAim={x:MID,y:CY};setView(view);sprayMode('jet');setPhase('play');
 if(practiceMode)focusPanel();
 else cv.focus({preventScroll:true});
}
if(practiceMode){
 document.title='Fire | Walkable tools drill';document.body.classList.add('walkable-practice');
 cv.setAttribute('aria-label','Walkable practice yard. Hold a movement arrow to approach the siding panel. Select a tool, aim, and use the tool button.');
 document.querySelector('.wordmark small').textContent='TRAINING YARD';
 $('walkable-link').textContent='Back to Porch Fire';$('walkable-link').href='./';
 $('intro').querySelector('.eyebrow').textContent='WALKABLE DRILL';
 $('brief-title').textContent='Use the pike pole';
 $('intro').querySelector('p').textContent='You start a few steps from the practice panel. Scan it, walk up to it, and aim and swing the pike. Then spray the heat pocket you opened.';
 $('intro').querySelector('.hint').textContent='On your phone, hold ▲ to walk. Tap Aim at panel, then the tool button. You can switch views any time.';
 document.querySelector('.keys').textContent='WASD / arrows or arrow buttons: move · Right-drag or Look: turn · Tap the panel, or use Aim at panel and the tool button. Hold Spray to cool the pocket.';
 $('practice-tools').hidden=false;for(const id of ['use','jet','fan'])$(id).hidden=true;
 $('aim-panel').onclick=focusPanel;
 $('center').hidden=true;
 for(const [id,name] of [['thermal','thermal'],['pike','pike'],['practice-nozzle','nozzle']]){
  $(id).onclick=()=>{equipPractice(s.practice,name,s.t);cv.focus({preventScroll:true});ui();};
 }
 const operate=$('operate');
 operate.onpointerdown=e=>{operate.setPointerCapture(e.pointerId);toolHold=true;toolPulse=true;};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])operate.addEventListener(ev,()=>{toolHold=false;});
 operate.onclick=e=>{if(e.detail===0){toolPulse=true;if(s.practice.tool==='nozzle'){toolHold=true;setTimeout(()=>{toolHold=false;},450);}}};
}
$('start').onclick=start;$('restart').onclick=start;$('again').onclick=start;
$('first').onclick=()=>{setView('first');if(practiceMode)focusPanel();else cv.focus({preventScroll:true});};$('third').onclick=()=>{setView('third');if(practiceMode)focusPanel();else cv.focus({preventScroll:true});};
$('look').onclick=()=>setLook(!look);$('center').onclick=facing;
$('jet').onclick=()=>sprayMode('jet');$('fan').onclick=()=>sprayMode('fan');$('use').onclick=()=>{use=true;};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('main').requestFullscreen();}catch{$('announce').textContent='Fullscreen is unavailable on this browser.';}};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';});
const lookHints={porch:'Porch · Get in front of the entry',roof:'Roof · Get a clear angle from the right side',rear:'Rear wall · Go around to the back',resident:'Resident · Get close, then press E or Escort'};
for(const id of Object.keys(lookHints)){
 $('check-'+id).onclick=()=>{
  const z=s.zones.find(z=>z.id===id);
  const target=z?z.p:s.resident.state!=='waiting'?add(HANDOFF,P(0,.30,0)):add(s.resident.p,P(0,.82,0));
  Object.assign(states[view],frameTarget(s.p,target,view));gCam=camAnchor=null;
  const cameraNow=viewOf(),q=project(cameraNow,target);
  screenAim=q?{x:q.x,y:q.y}:{x:MID,y:CY};aim=pick(cameraNow,screenAim.x,screenAim.y);
  lookTip={message:id==='resident'&&s.resident.state!=='waiting'?'Safe handoff · Follow the green marker by the engine':lookHints[id],until:s.t+3};
  cv.focus({preventScroll:true});
 };
}
const controls=new Set(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','KeyQ','KeyV','KeyF','ShiftLeft','ShiftRight']);
window.addEventListener('keydown',e=>{
 if(phase!=='play'||!controls.has(e.code)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return;
 e.preventDefault();keys.add(e.code);if(e.repeat)return;
 if(e.code==='KeyE'){if(practiceMode)toolPulse=true;else use=true;}
 if(e.code==='Space'&&practiceMode)toolPulse=true;
 if(e.code==='KeyQ')sprayMode(s.mode==='jet'?'fan':'jet');
 if(e.code==='KeyV')setView(view==='third'?'first':'third');
 if(e.code==='KeyF'){if(practiceMode)focusPanel();else facing();}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();pads.clear();down=drag=null;toolHold=toolPulse=false;});
for(const [id,x,z] of [['up',0,1],['left',-1,0],['down',0,-1],['right',1,0]]){
 const el=$(id);
 el.onpointerdown=e=>{if(phase==='play'){el.setPointerCapture(e.pointerId);pads.set(e.pointerId,{x,z});}};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>pads.delete(e.pointerId));
}
function axes(){
 let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
 z=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 for(const a of pads.values()){x+=a.x;z+=a.z;}
 const yaw=states[view].yaw;
 return {move:add(mul(horizontal(yaw),z),mul(horizontal(yaw+Math.PI/2),x)),sideInput:Math.abs(x)/(Math.hypot(x,z)||1),cameraYaw:yaw,forwardInput:z};
}
function point(e){
 const b=cv.getBoundingClientRect();
 screenAim={x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};
 aim=pick(gCam||viewOf(),screenAim.x,screenAim.y);
}
let dragAt=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.onpointerdown=e=>{
 if(phase!=='play')return;
 if((e.button===2||look)&&drag===null){e.preventDefault();cv.setPointerCapture(e.pointerId);drag=e.pointerId;dragAt={x:e.clientX,y:e.clientY};return;}
 if(e.button!==0||down!==null)return;
 e.preventDefault();document.activeElement?.blur();cv.setPointerCapture(e.pointerId);down=e.pointerId;point(e);if(practiceMode)toolPulse=true;
};
cv.onpointermove=e=>{
 if(phase!=='play')return;
 if(drag===e.pointerId){
  const b=cv.getBoundingClientRect(),a=states[view];
  a.yaw+=(e.clientX-dragAt.x)/b.width*4.7;
  a.pitch=clamp(a.pitch-(e.clientY-dragAt.y)/b.height*2.45,-.74,.73);
  dragAt={x:e.clientX,y:e.clientY};return;
 }
 if(down===null||down===e.pointerId)point(e);
};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>{
 if(down===e.pointerId)down=null;if(drag===e.pointerId)drag=null;
});
function ui(){
 if(s.practice){
  const d=s.practice,near=nearPanel(s.p);
  const mission={scan:'Scan the siding panel',pike:near?'Aim and swing the pike':'Walk closer to the panel',open:'Spray the exposed pocket',cool:'Practice complete'};
  const title=document.querySelector('.incident b');title.textContent='Practice panel';
  document.querySelector('.incident span').textContent='WALKABLE DRILL';
  $('mission').textContent=mission[d.step];$('stance').textContent=d.tool==='pike'&&near?'In reach':s.walkingSpeed>.35?'Walking':'';
  $('water').value=s.water;$('heat').value=s.zones[0].heat;$('supply').textContent=near?'PANEL IN REACH':'MOVE WITH ▲';
  $('signal').hidden=false;
  const cue=s.spraying&&s.lastWet&&s.t-s.lastWet.t<.55?'Water on exposed pocket':d.feedback;
  if($('signal').textContent!==cue)$('signal').textContent=cue;
  $('signal').dataset.tone=s.spraying&&s.lastWet&&s.t-s.lastWet.t<.55?'good':'action';
  for(const [id,tool] of [['thermal','thermal'],['pike','pike'],['practice-nozzle','nozzle']])$(id).setAttribute('aria-pressed',String(d.tool===tool));
  const verb={thermal:'Scan',pike:'Swing pike',nozzle:'Hold to spray'}[d.tool];
  if($('operate').textContent!==verb)$('operate').textContent=verb;
  return;
 }
 const s0=s.resident.state,near=readyRescue(s),ref=s.t>=32;
 const statuses=[...s.zones.map(condition),s0==='safe'?'Safe':s0==='following'?'Escorting':'Waiting'];
 const refill=ref&&groundDist(s.p,EN)<2.55;
 const next=[...statuses,near,refill,Math.ceil(s.t),view].join('|');
 if(next!==lastHud){
  $('mission').textContent=missionSummary(s);
  $('supply').textContent=ref?(refill?'Refilling':'Refill at engine'):'Supply '+Math.ceil(32-s.t)+'s';
  $('use').disabled=!near;
  ['porch','roof','rear','resident'].forEach((id,i)=>{
   const node=$('check-'+id),status=statuses[i];node.dataset.status=status;node.querySelector('b').textContent=status;
   node.setAttribute('aria-label','Look toward '+node.querySelector('span').textContent+': '+status);
  });
  lastHud=next;
 }
 $('water').value=s.water;$('heat').value=s.zones.reduce((a,z)=>a+z.heat,0)/3;
 const stance=s.spraying?'Braced':s.jogging?'Jogging':s.hustling?'Hustling':s.walkingSpeed>.30?'Walking':'Ready';
 if($('stance').textContent!==stance)$('stance').textContent=stance;
 const cue=incidentSignal(s,near,ref,lookTip?.until>s.t?lookTip.message:null);
 $('signal').hidden=!cue;
 if(cue){$('signal').dataset.tone=cue.tone;if($('signal').textContent!==cue.message)$('signal').textContent=cue.message;}

}
function map(){
 const X=x=>67+x*3.4,Z=z=>99-(z+10)*3.68;
 mg.fillStyle='#223729';mg.fillRect(0,0,137,113);
 mg.fillStyle='#52625f';mg.fillRect(0,Z(-4.4),137,17);
 mg.fillStyle='#a8ae92';mg.fillRect(X(LOWER.x),Z(UPPER.z),(UPPER.x-LOWER.x)*3.4,(UPPER.z-LOWER.z)*3.68);
 mg.fillStyle='#e67c69';mg.fillRect(X(TRUCK.min.x),Z(TRUCK.max.z),(TRUCK.max.x-TRUCK.min.x)*3.4,(TRUCK.max.z-TRUCK.min.z)*3.68);
 function dot(x,y,r,c){mg.beginPath();mg.arc(x,y,r,0,Math.PI*2);mg.fillStyle=c;mg.fill();}
 for(const z of s.zones)if(z.lit)dot(X(z.p.x),Z(z.p.z),3.0,'#ffb772');
 if(s.resident.state==='following')dot(X(HANDOFF.x),Z(HANDOFF.z),3.75,'#a4efae');
 if(s.resident.state!=='safe')dot(X(s.resident.p.x),Z(s.resident.p.z),2.5,'#ffe6b3');
 const a=states[view].yaw;
 mg.lineWidth=2;mg.strokeStyle='#b9f8ee';mg.beginPath();mg.moveTo(X(s.p.x),Z(s.p.z));mg.lineTo(X(s.p.x)+Math.sin(a)*11,Z(s.p.z)-Math.cos(a)*11);mg.stroke();
 dot(X(s.p.x),Z(s.p.z),3.4,'#b9f8ee');
}
function tick(now){
 const dt=last?Math.min(.08,(now-last)/1000):0;last=now;lag+=dt;
 if(phase==='play'){
  if(down!==null||keys.has('Space')||toolHold||toolPulse)aim=pick(gCam||viewOf(),screenAim.x,screenAim.y);
  while(lag>=STEP){
   lag-=STEP;
   stepLot(s,{view,...axes(),use,useTool:toolPulse,aim,jog:keys.has('ShiftLeft')||keys.has('ShiftRight'),spray:down!==null||keys.has('Space')||toolHold});use=toolPulse=false;
   if(s.status==='clear'){setPhase('clear');break;}
  }
  ui();map();
 }else lag=0;
 camAnchor=chasePose(camAnchor,s.p,dt,view,reduced.matches);
 gCam=viewOf();renderLot(g,gCam,s,art,{selection:phase==='intro'?null:aim,reduced:reduced.matches,look:look||drag!==null});
 requestAnimationFrame(tick);
}
Promise.all(Object.values(art).map(im=>im.decode())).then(()=>{$('start').disabled=false;$('start').textContent=practiceMode?'Enter walkable drill':'Respond to Porch Fire';},()=>{$('start').textContent='Scene could not load';});
requestAnimationFrame(tick);
