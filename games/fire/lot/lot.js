import {attachFieldNotes,roofNotes} from './field-notes.js';
import {attachMouseLock,attachMouseNotice,wantsMouseLock} from './pointer-lock.js';
import {attachTouchStick,isTouchSwipe,attachToolDrawer,roomFrameWidth} from './touch-stick.js';
import {activeThermal,thermalVisibleHeat} from './thermal-view.js';
import {lookAngles,recoverBoom} from './mouse-look.js';
import {createToolWheel} from './tool-wheel.js';
import {bindHoldTools,fireToolShortcut} from './hold-tools.js';
import {ladderCamera,ladderViewLocked} from './fire-view.js';
import {LADDER,LANDING,canMount,boundaryStatus,equipStructure,feedback,sampleThermalSweep} from './structure.js';
import {PANEL,equipPractice,nearPanel} from './practice.js';
import {chasePose,pitchForView,wrap} from './locomotion.js';
import {WIDTH as W,HEIGHT as H,CY,MID,camera,project,horizontal,pick,frameTarget,houseFocus,ladderExitFocus,setViewportWidth} from './view.js';
import {point as P,EN,HANDOFF,TRUCK,LOWER,UPPER,STEP,add,mul,clamp,dist,groundDist,createLot,createStructureCall,createLadderLevel,createWalkablePractice,stepLot,readyRescue,facePointInPlace,nearbySideWall} from './world.js';
import {condition,missionSummary,incidentSignal} from './mission.js';
import {renderLot} from './render.js';
import {LADDER_RUNS,ladderDifficulty,ladderObjective,ladderShortObjective} from './ladder-level.js';
const $=id=>document.getElementById(id),cv=$('scene'),g=cv.getContext('2d');
const mg=$('map').getContext('2d');
const art=Object.fromEntries(Object.entries({yard:'landscape',atlas:'cottage-set',engine:'engine',resident:'civilian',crew:'crew-woman',backCrew:'back-crew-b',frontCrew:'crew-b-front',legKit:'turnout-leg-kit',carryBack:'carry-back',carrySide:'carry-side',carryFront:'carry-front',nozzle:'handline-first-person'}).map(([k,n])=>{const im=new Image();im.src=new URL(((['frontCrew','legKit'].includes(k)||k.startsWith('carry'))?'./assets/':'../assets/')+n+'.webp',import.meta.url).href;return [k,im];}));
const route=new URLSearchParams(location.search),level2=route.get('level')==='2',
 practiceMode=!level2&&route.get('drill')==='walkable',structureMode=level2||route.get('call')==='structure';
if(level2){$('call-difficulty').value=ladderDifficulty(route.get('difficulty'));$('call-skin').value='sage';}
const stick=attachTouchStick($('touch-stick')),closeTools=attachToolDrawer($('mobile-tools'));
let noticeUntil=-Infinity;
function syncLotFrame(){
 const b=cv.getBoundingClientRect(),n=level2&&phase==='play'?roomFrameWidth(b.width,b.height,H):1280;
 if(n===W)return;
 screenAim={x:screenAim.x*n/W,y:screenAim.y};
 setViewportWidth(n);cv.width=n;gCam=null;sweepPointer=null;
}
if(level2){
 if(typeof ResizeObserver==='function')new ResizeObserver(syncLotFrame).observe(cv);
 window.addEventListener('resize',syncLotFrame);
}
const touchPreview=route.get('input')==='touch';
const finePointer=matchMedia('(any-pointer:fine)');
const stageTouch=e=>level2&&(e.pointerType==='touch'||touchPreview);
let touchAim=null;
if(level2)document.body.classList.add('touch-missions');
const makeScene=()=>practiceMode?createWalkablePractice():level2?createLadderLevel($('call-difficulty').value,$('call-skin').value):
 structureMode?createStructureCall($('call-difficulty').value,$('call-skin').value,true):createLot();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const states={third:{yaw:-.88,pitch:-.17},first:{yaw:-.88,pitch:.10}};
let view='third',s=makeScene(),phase='intro',aim=null,screenAim={x:MID,y:CY},gCam=null,last=0,lag=0,down=null,camAnchor=null,look=false,drag=null,lastHud='',use=false,lookTip=null,toolPulse=false,toolHold=false,ladderPulse=false,commandPulse=false,lastLadderView=null,mouseLook=false,camBoom=1;
const keys=new Set(),pads=new Map();
let wallTurn=null,manualLookAt=-Infinity,sweepPointer=null,wheelOpen=false,wheelSource=null;
let houseZoom=0,focusKey=null,approached=false;
function viewOf(boom=camBoom){
 const a=states[view],walking=Math.hypot(s.v.x,s.v.z),d=s.structure;
 const root=camAnchor||s.p;
 // Pull the first-person head away from the ladder plane. At the top,
 // blend that lean out as the player transfers weight onto the roof.
 const transfer=d?.transfer;
 const back=d?.access==='ladder'?.53:transfer?.kind==='mount'?.53*transfer.t:transfer?.kind==='disembark'?.53*(1-transfer.t):transfer?.kind==='leave-roof'?.53*transfer.t:transfer?.kind==='ground-step'?.53*(1-transfer.t):0;
 const head=view==='first'&&back?add(root,P(back,0,0)):root;
 return camera(head,a.yaw,a.pitch,view,reduced.matches?0:Math.sin(s.gait)*Math.min(.035,walking*.0071),s.p,boom,houseZoom,s.structure?.access==='ground'&&s.structure.tool==='nozzle');
}
function facing(){
 const a=states[view];a.yaw=Math.atan2(-1.85-s.p.x,2.0-s.p.z);a.pitch=view==='first'?.15:-.16;gCam=null;
}
function setLook(v){if(v&&mouseLook)mouse.release();look=v;$('look').setAttribute('aria-pressed',String(v));}
function setView(v){
 if(v!==(ladderViewLocked(s.structure?.access)?'first':'third'))return;
 if(view!==v){
  const prev=states[view],next=states[v];next.yaw=prev.yaw;next.pitch=pitchForView(prev.pitch,v);
 }
 view=v;cv.dataset.camera=v;houseZoom=0;wallTurn=null;approached=false;drag=null;camBoom=1;setLook(false);gCam=camAnchor=null;
 for(const name of ['first','third'])$(name).setAttribute('aria-pressed',String(name===v));
 $('announce').textContent=v==='first'?'First person':'Third person';
}
function sprayMode(v){s.mode=v;for(const n of ['jet','fan'])$(n).setAttribute('aria-pressed',String(n===v));}
function setPhase(v){
 if(v!=='play')closeLotWheel();
 phase=v;document.body.classList.toggle('fire-playing',v==='play');if(v!=='play'){stick.reset();touchAim=null;closeTools();}else if(level2){noticeUntil=2.5;closeTools();}if(v!=='play'){mouse.release();mouseNotice('off');}if(structureMode){document.body.dataset.callPhase=v;$('engine-kit').hidden=true;}lastHud='';$('intro').hidden=v!=='intro';$('hud').hidden=v==='intro';$('toolbar').hidden=v!=='play';$('result').hidden=v!=='clear';
 $('restart').hidden=v==='intro';if(level2)syncLotFrame();
 if(v==='clear'&&s.safety&&s.status!=='clear'){
  $('result').querySelector('h2').textContent=s.status==='fatal'?'Exercise ended: fatal exposure':'Exercise ended: EMS handoff';
  $('result-info').textContent=(s.safety.ems?.reason?s.safety.ems.reason+'. ':'')+s.structure.feedback+' The response timing is fictional.';$('result').focus();
 }else if(v==='clear'&&s.practice){$('result').querySelector('h2').textContent='Practice complete.';$('result-info').textContent='You located the warm panel, opened it with an aimed pike swing, and cooled the exposed pocket.';$('result').focus();}
 else if(v==='clear'&&level2){
  $('result').querySelector('h2').textContent=s.zones.every(z=>z.exposed)?'Level 2 cleared.':'Alternate assignment complete.';
  $('result-info').textContent=s.zones.every(z=>z.exposed)?(s.zones.every(z=>z.resolvedByCrew)?'The ground crew confirmed suppression after your report to Command.':'You opened the assigned pockets and cooled the exposed heat from the ground.'):'Command withdrew roof access. You stayed on the ground and handed the call to the alternate crew.';
  $('result').focus();
 }
 else if(v==='clear'&&s.structure){$('result').querySelector('h2').textContent='Call clear.';$('result-info').textContent=s.zones.length+' hot spots cooled. You returned to the ground in '+Math.ceil(s.t)+' seconds.';$('result').focus();}
 else if(v==='clear'){$('result-info').textContent='Resident safe. Roof, porch, and rear wall cooled in '+Math.ceil(s.t)+' seconds.';$('result').focus();}
}
function aimAt(target,wide=false){
 wallTurn=null;houseZoom=wide?1:0;approached=false;focusKey=houseFocus(s)?.key;
 Object.assign(states[view],frameTarget(s.p,target,view,houseZoom,s.structure?.access==='ground'&&s.structure.tool==='nozzle'));gCam=camAnchor=null;
 camBoom=1;const c=viewOf(),q=project(c,target);
 if(q){screenAim={x:q.x,y:q.y};aim=pick(c,q.x,q.y);}
 cv.focus({preventScroll:true});
}
const wallNames={front:'front wall',back:'rear wall',left:'left wall',right:'right wall','front-gable':'front wall','back-gable':'rear wall'};
function faceWall(){
 if(!s.structure||s.structure.access!=='ground')return;
 const hit=pick(gCam||viewOf(),screenAim.x,screenAim.y);
 let target,name;
 if(wallNames[hit?.surface]){target=hit.p;name=wallNames[hit.surface];}
 else{
  const side=nearbySideWall(s.p);
  if(side){target=side.p;name=wallNames[side.surface];}
  else{
   const z=s.zones.find(z=>z.surface==='front'&&z.id===s.structure.focus)||s.zones.find(z=>z.surface==='front');
   target=z?.p;name='front wall';
   if(s.p.x>UPPER.x+.15&&s.p.z>LOWER.z+.2&&s.p.z<UPPER.z-.2){target=P(UPPER.x,1.35,s.p.z);name='right wall';}
   else if(s.p.x<LOWER.x-.15&&s.p.z>LOWER.z+.2&&s.p.z<UPPER.z-.2){target=P(LOWER.x,1.35,s.p.z);name='left wall';}
   else if(s.p.z>UPPER.z+.16){target=P(clamp(s.p.x,LOWER.x+.45,UPPER.x-.45),1.35,UPPER.z);name='rear wall';}
  }
 }
 if(target&&facePointInPlace(s,target)){
  s.structure.guide=null;aimAt(target,true);
  feedback(s,'Facing the '+name+'.');
 }
}
function focusPanel(){aimAt(P(PANEL.x,PANEL.y,PANEL.z));}
function focusHouse(ease=false){
 const d=s.structure;
 d.guide=null;d.focus='house';lookTip=null;
 const exposed=d.level===2&&d.access==='ground'&&s.zones.every(z=>z.exposed)&&s.zones.find(z=>z.lit);
 if(ease&&exposed)equipStructure(s,'nozzle');
 const target=ease&&exposed?{p:exposed.p,key:'opened-roof'}:ladderExitFocus(s);
 if(!target)return;
 if(!ease){aimAt(target.p,true);return;}
 focusKey=target.key;approached=false;
 sweepPointer=null;
 wallTurn={p:target.p,frame:frameTarget(s.p,target.p,view,1,d.access==='ground'&&d.tool==='nozzle'),ends:s.t+.56,exit:true};
}
function focusStructure(id=s.structure.focus){
 const d=s.structure;
 if(d.access==='ladder'||d.access==='transfer')return;
 d.focus=id;
 if(id==='house'){focusHouse();return;}
 if(id==='engine'){
  d.guide=P(HANDOFF.x,.025,HANDOFF.z);aimAt(add(HANDOFF,P(0,.57,0)));
  lookTip={message:'Engine staging. Walk to the hose connection to refill and pick up equipment.',until:s.t+10};
 }else if(id==='ladder'){
  const around=d.access==='ground'&&s.p.x<3.17&&s.p.z<.13;
  d.guide=around?P(4.32,.025,-1.51):d.access==='roof'?LANDING:P(LADDER.x,.025,LADDER.z);
  const waypoint=around?P(4.32,.15,-1.51):d.access==='roof'?P(LADDER.topX+.24,LANDING.y,LADDER.z):P(LADDER.x,.36,LADDER.z);
  aimAt(waypoint);
  states[view].yaw=Math.atan2(waypoint.x-s.p.x,waypoint.z-s.p.z);gCam=camAnchor=null;
  lookTip={message:around?'Go around the front-right corner, then follow the side wall to the ladder.':d.access==='roof'?(level2?'Walk into the ladder opening to descend automatically.':'Walk toward the ladder opening, or select Descend when close.'):(level2?'Walk into the ladder area. The climb starts automatically.':'Walk straight toward the base and hold forward, or select Mount ladder.'),until:s.t+9};
 }else {
  d.guide=null;const z=s.zones.find(z=>z.id===id);
  if(z){aimAt(z.p,Boolean(d.access==='ground'&&wallNames[z.surface]));if(wallNames[z.surface]&&facePointInPlace(s,z.p))feedback(s,'Facing the '+z.name.toLowerCase()+'.');}
  lookTip=null;
 }
}
function start(event){
 closeLotWheel();s=makeScene();wallTurn=null;sweepPointer=null;manualLookAt=-Infinity;lastLadderView=null;camBoom=1;
 if(structureMode){
  const list=$('call-target');
  list.replaceChildren(new Option('Look toward…',''),new Option('House','house'),new Option('Ladder','ladder'),new Option('Engine staging','engine'),...s.zones.map(z=>new Option(z.name,z.id)));
 }
 stick.reset();touchAim=null;lag=0;lookTip=null;view='third';gCam=camAnchor=null;down=drag=null;keys.clear();pads.clear();use=toolPulse=toolHold=ladderPulse=commandPulse=false;
 for(const a of Object.values(states))a.yaw=practiceMode||structureMode?0:-.88;
 states.third.pitch=-.17;states.first.pitch=.10;
 aim=null;screenAim={x:MID,y:CY};setView(view);sprayMode('jet');setPhase('play');
 if(practiceMode)focusPanel();
 else if(structureMode){if(level2){focusStructure('ladder');lookTip=null;}else aimAt(s.zones[0].p);focusKey=houseFocus(s)?.key;}
 else cv.focus({preventScroll:true});
 if(route.get('look')!=='drag'&&wantsMouseLock(event,finePointer.matches,touchPreview))mouse.capture();
}
if(practiceMode){
 document.title='Fire | Walkable tools drill';document.body.classList.add('walkable-practice');
 cv.setAttribute('aria-label','Walkable practice yard. Hold a movement arrow to approach the siding panel. Select a tool, aim, and use the tool button.');
 document.querySelector('.wordmark small').textContent='TRAINING YARD';
 $('walkable-link').textContent='Back to Porch Fire';$('walkable-link').href='./';
 $('intro').querySelector('.eyebrow').textContent='WALKABLE DRILL';
 $('brief-title').textContent='Use the pike pole';
 $('intro').querySelector('p').textContent='You start a few steps from the practice panel. Scan it, walk up to it, and aim and swing the pike. Then spray the heat pocket you opened.';
 $('intro').querySelector('.hint').textContent='On your phone, hold ▲ to walk. Tap Aim at panel, then the tool button.';
 document.querySelector('.keys').textContent='WASD / arrows or arrow buttons: move · Right-drag or Look: turn · Tap the panel, or use Aim at panel and the tool button. Hold Spray to cool the pocket. Mouse look enables direct turning.';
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
if(structureMode){
 document.title='Fire | Behind the Wall';document.body.classList.add('structure-call');document.body.dataset.callPhase='intro';
 cv.setAttribute('aria-label','Behind the Wall. Move with WASD or arrows. Use Thermal, Pike and Nozzle. At the ladder select Mount and hold Up; to descend, return to the top and hold Down.');
 document.querySelector('.wordmark small').textContent='WALL & ROOF';
 $('structure-link').textContent='Back to Porch Fire';$('structure-link').href='./';
 $('intro').querySelector('.eyebrow').textContent='DISPATCH / HIDDEN HEAT';
 $('brief-title').textContent='Behind the Wall';
 $('intro').querySelector('p').textContent='Heat is building behind the siding and east roof. Handle the wall from the ground. Check in with Command at the ladder; the roof and suppression crews are separate assignments.';
 $('intro').querySelector('.hint').textContent='Round either side and release movement to face the siding. Use Look toward to find the ladder. Hold ▲ to climb and ▼ to descend. Fictional exercise: follow local procedures and qualified instruction on real calls.';
 document.querySelector('.keys').textContent='WASD / arrows or movement pad · Right-drag or Mouse look: turn · Shift: jog · 1 Thermal (sweep with mouse, click to record) · 2 Pike · 3 Nozzle · Space to use tool · Hold Tab for gear · E to mount or descend · F look toward current target.';
 $('call-config').hidden=false;$('player-condition').hidden=false;$('first').hidden=true;$('third').hidden=true;
 if(level2){
  document.title='Fire | Level 2: Up the Ladder';
  cv.setAttribute('aria-label','Up the Ladder. Walk into the marked ladder area to climb or descend automatically.');
  document.querySelector('.wordmark small').textContent='LEVEL 02';
  $('rooms-link').textContent='Level 1 · Whole cottage';$('level2-link').hidden=true;
  $('structure-link').textContent='Wall & roof practice';$('structure-link').href='?call=structure';
  $('intro').querySelector('.eyebrow').textContent='LEVEL 02 / ROOF ASSIGNMENT';
  $('brief-title').textContent='Up the Ladder';
  $('intro').querySelector('.hint').textContent='Walk into the ladder area and release the movement control. The climb starts after Command checks in. Returning to the top of the ladder starts the descent.';
  for(const opt of $('call-difficulty').options){
   const n=LADDER_RUNS[opt.value].count;
   opt.textContent=opt.value[0].toUpperCase()+opt.value.slice(1)+' · '+n+' roof '+(n===1?'pocket':'pockets');
  }
  $('call-nozzle').hidden=true;
  $('lot-touch-help').textContent='Joystick moves. Push ▲ to climb and ▼ to descend. Swipe to look; tap a spot to scan or swing the selected tool.';
  document.querySelector('.keys').textContent='WASD / arrows or movement pad · Walk to the ladder for automatic climbing · C reports to Command · Hold Tab for tools (Q also works) · Right mouse for fine aim · 1 Thermal · 2 Pike · 3 Nozzle on ground · click a surface to use your tool.';

 }
 const brief=()=>{if(level2)$('intro').querySelector('p').textContent=LADDER_RUNS[s.structure.difficulty].brief;};
 brief();
 for(const id of ['call-difficulty','call-skin'])$(id).onchange=()=>{s=makeScene();brief();};
 $('structure-tools').hidden=false;for(const id of ['use','jet','fan','center'])$(id).hidden=true;
 $('call-target').onchange=e=>{if(e.target.value)focusStructure(e.target.value);e.target.value='';if(level2)closeTools();};
 $('level2-menu').onclick=()=>setPhase('intro');
 $('face-wall').onclick=faceWall;
 for(const name of ['thermal','pike','nozzle'])$('call-'+name).onclick=()=>{useLotGear(name);cv.focus({preventScroll:true});ui();};
 $('call-ladder').onclick=()=>{ladderPulse=true;cv.focus({preventScroll:true});};
 $('call-command').onclick=()=>{commandPulse=true;cv.focus({preventScroll:true});};
 $('call-engine').onclick=()=>{$('engine-kit').hidden=!$('engine-kit').hidden;if(!$('engine-kit').hidden)$('take-aid').focus();};
 $('close-kit').onclick=()=>{$('engine-kit').hidden=true;$('call-engine').focus();};
 $('take-aid').onclick=()=>{s.structure.kit.aid=true;feedback(s,'First-aid kit added to your gear.');};
 $('take-ext').onclick=()=>{s.structure.kit.extinguisher=true;feedback(s,'Extinguisher added to your gear.');};
 $('staged-ladder').onclick=()=>{$('engine-kit').hidden=true;focusStructure('ladder');};
 const operate=$('call-operate');
 operate.onpointerdown=e=>{operate.setPointerCapture(e.pointerId);toolHold=true;toolPulse=true;};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])operate.addEventListener(ev,()=>{toolHold=false;});
 operate.onclick=e=>{if(e.detail===0){toolPulse=true;if(s.structure.tool==='nozzle'){toolHold=true;setTimeout(()=>{toolHold=false;},450);}}};
}
$('start').onclick=start;$('restart').onclick=start;$('again').onclick=start;
$('first').onclick=()=>{setView('first');if(practiceMode)focusPanel();else if(structureMode)focusStructure();else cv.focus({preventScroll:true});};$('third').onclick=()=>{setView('third');if(practiceMode)focusPanel();else if(structureMode)focusStructure();else cv.focus({preventScroll:true});};
$('look').onclick=()=>setLook(!look);$('center').onclick=facing;
const mouseNotice=attachMouseNotice(cv.parentElement);
const mouse=attachMouseLock(cv,$('mouse-look'),{
 active:()=>phase==='play',
 change:yes=>{
  mouseLook=yes;
  if(!yes&&wheelOpen)closeLotWheel();
  mouseNotice(phase!=='play'?'off':yes?'locked':'released');
  $('mouse-look').hidden=yes;
  if(!yes)keys.clear();
  down=drag=null;toolHold=toolPulse=false;sweepPointer=null;
  if(yes){setLook(false);centerAim();cv.focus({preventScroll:true});}
  else if(phase==='play')$('mouse-look').focus({preventScroll:true});
 },
 fail:()=>mouseNotice('blocked')
});
const isSupply=id=>id==='kit'||id==='extinguisher';
function useLotGear(id){
 if(!isSupply(id)){if(id==='pike'){setLook(false);drag=null;}equipStructure(s,id);return;}
 const d=s.structure,key=id==='kit'?'aid':'extinguisher',label=id==='kit'?'First-aid kit':'Extinguisher';
 const atEngine=d.access==='ground'&&groundDist(s.p,EN)<2.55;
 if(atEngine)d.kit[key]=true;
 feedback(s,d.kit[key]?label+' packed.':label+' is at engine staging.');
}
$('field-launch').hidden=!level2;
const notebook=attachFieldNotes($('field-launch'),{
 getNotes:()=>level2?roofNotes(s):null,
 suspend:()=>{const locked=mouse.locked();closeLotWheel();mouse.release();keys.clear();pads.clear();stick.reset();
  toolHold=toolPulse=commandPulse=ladderPulse=false;down=drag=null;lag=0;return locked;},
 resume:(locked,relock)=>{if(phase==='play'){cv.focus({preventScroll:true});if(locked&&relock)mouse.capture();}else $('field-launch').focus();}
});
const lotWheel=createToolWheel(cv.parentElement,{
 equipOnly:true,
 aim:bounds=>{const r=cv.getBoundingClientRect();return {x:r.left-bounds.left+screenAim.x/W*r.width,y:r.top-bounds.top+screenAim.y/H*r.height};},
 available:id=>phase==='play'&&structureMode&&!ladderViewLocked(s.structure?.access)&&!s.safety?.injury&&!s.safety?.fall&&
  (isSupply(id)||id==='thermal'||id==='pike'||id==='nozzle'&&s.structure.access==='ground'),
 selected:()=>s.structure?.tool,
 equip:useLotGear,
 onPick:()=>closeLotWheel()
});
function openLotWheel(source){
 if(wheelOpen||phase!=='play'||!structureMode||ladderViewLocked(s.structure?.access))return;
 wheelOpen=true;wheelSource=source;down=drag=null;toolHold=toolPulse=false;sweepPointer=null;
 s.v=P(0,0,0);s.momentum=0;
 mouseNotice('off');lotWheel.show({locked:mouse.locked(),trigger:source});
}
function closeLotWheel(commit=false){
 if(!wheelOpen)return;
 wheelOpen=false;wheelSource=null;lotWheel.hide({commit});
 cv.focus({preventScroll:true});
}
bindHoldTools(window,{allowTab:()=>mouse.locked()||document.activeElement===cv,enabled:()=>structureMode&&phase==='play'&&!wheelOpen&&!ladderViewLocked(s.structure?.access),open:openLotWheel,close:()=>closeLotWheel(true),cancel:()=>closeLotWheel()});
$('lot-tool-wheel').onclick=()=>wheelOpen?closeLotWheel():openLotWheel('Tools');
function centerAim(){
 screenAim={x:MID,y:CY};aim=pick(viewOf(),MID,CY);
}
function rotate(dx,dy,mode){
 if(!dx&&!dy)return;
 if(mode==='drag'||mode==='mouse'||mode==='precision'||wallTurn){manualLookAt=s.t;wallTurn=null;s.faceYaw=null;approached=false;focusKey=houseFocus(s)?.key;}
 const box=cv.getBoundingClientRect();
 Object.assign(states[view],lookAngles(states[view],dx,dy,box.width,box.height,mode));gCam=null;
 if(mode!=='drag')centerAim();
}
window.addEventListener('mousemove',e=>{
 if(wheelOpen){lotWheel.move(e.movementX,e.movementY);return;}
 if(phase==='play'&&mouseLook&&document.pointerLockElement===cv)rotate(e.movementX,e.movementY,e.buttons&2?'precision':'mouse');
});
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
$('portrait-target').onchange=e=>{if(e.target.value)$('check-'+e.target.value).click();e.target.value='';};
const controls=new Set(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','KeyC','KeyQ','KeyF','Digit1','Digit2','Digit3','ShiftLeft','ShiftRight']);
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&wheelOpen){closeLotWheel();return;}
 if(wheelOpen){const id=fireToolShortcut(e.code);if(id&&!e.repeat){e.preventDefault();lotWheel.pick(id);}return;}
 if(structureMode&&e.code==='KeyQ')return;
 if(phase!=='play'||!controls.has(e.code)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return;
 e.preventDefault();keys.add(e.code);if(e.repeat)return;
 if(e.code==='KeyC'&&structureMode)commandPulse=true;
 if(e.code==='KeyE'){if(structureMode)ladderPulse=true;else if(practiceMode)toolPulse=true;else use=true;}
 if(e.code==='Space'&&(practiceMode||structureMode))toolPulse=true;
 if(structureMode&&fireToolShortcut(e.code)){useLotGear(fireToolShortcut(e.code));cv.focus({preventScroll:true});}
 if(e.code==='KeyQ')sprayMode(s.mode==='jet'?'fan':'jet');
 if(e.code==='KeyF'){if(practiceMode)focusPanel();else if(structureMode)focusStructure();else facing();}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{closeLotWheel();keys.clear();pads.clear();stick.reset();touchAim=null;down=drag=null;sweepPointer=null;mouse.release();toolHold=toolPulse=ladderPulse=commandPulse=false;});
for(const [id,x,z] of [['up',0,1],['left',-1,0],['down',0,-1],['right',1,0]]){
 const el=$(id);
 el.onpointerdown=e=>{if(phase==='play'){el.setPointerCapture(e.pointerId);pads.set(e.pointerId,{x,z});}};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>pads.delete(e.pointerId));
}
function axes(){
 if(wheelOpen)return {move:P(0,0,0),sideInput:0,cameraYaw:states[view].yaw,forwardInput:0};
 let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
 z=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 for(const a of pads.values()){x+=a.x;z+=a.z;}
 x=clamp(x+stick.x,-1,1);z=clamp(z+stick.z,-1,1);
 const yaw=states[view].yaw;
 return {move:add(mul(horizontal(yaw),z),mul(horizontal(yaw+Math.PI/2),x)),sideInput:Math.abs(x)/(Math.hypot(x,z)||1),cameraYaw:yaw,forwardInput:z};
}
function point(e){
 const b=cv.getBoundingClientRect();
 screenAim={x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};
 aim=pick(gCam||viewOf(),screenAim.x,screenAim.y);
}
let dragAt=null;
cv.addEventListener('pointerleave',()=>{sweepPointer=null;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.onpointerdown=e=>{
 if(wheelOpen){if(mouse.locked()&&e.button===0){e.preventDefault();lotWheel.pick();}return;}
 if(phase!=='play')return;
 if(stageTouch(e)&&e.button===0){
  if(touchAim||drag!==null||ladderViewLocked(s.structure?.access))return;
  e.preventDefault();cv.setPointerCapture(e.pointerId);touchAim={id:e.pointerId,x:e.clientX,y:e.clientY};return;
 }
 if(route.get('look')!=='drag'&&s.structure?.tool!=='pike'&&mouse.captureOnPress(e,stageTouch(e))){e.preventDefault();return;}
 if(mouseLook&&e.button===2){e.preventDefault();return;}
 if((e.button===2||look&&s.structure?.tool!=='pike')&&drag===null){e.preventDefault();cv.setPointerCapture(e.pointerId);drag=e.pointerId;dragAt={x:e.clientX,y:e.clientY};return;}
 if(e.button!==0||down!==null)return;
 e.preventDefault();cv.focus({preventScroll:true});if(!mouseLook)cv.setPointerCapture(e.pointerId);down=e.pointerId;if(mouseLook&&e.pointerType==='mouse')centerAim();else point(e);if(practiceMode||structureMode)toolPulse=true;
};
cv.onpointermove=e=>{
 if(wheelOpen)return;
 if(phase!=='play')return;
 if(touchAim?.id===e.pointerId){
  if(!isTouchSwipe(touchAim,e.clientX,e.clientY))return;
  drag=e.pointerId;dragAt=touchAim;touchAim=null;
 }
 if(drag===e.pointerId){
  rotate(e.clientX-dragAt.x,e.clientY-dragAt.y,'drag');
  dragAt={x:e.clientX,y:e.clientY};return;
 }
 if(mouseLook&&e.pointerType==='mouse')return;
 if(down===null||down===e.pointerId){point(e);sweepPointer=e.pointerType==='touch'?null:{...screenAim};}
};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>{
 if(touchAim?.id===e.pointerId){
  touchAim=null;
  if(ev==='pointerup'&&phase==='play'&&!ladderViewLocked(s.structure?.access)){
   point(e);toolPulse=true;sweepPointer={...screenAim};
  }
 }
 if(down===e.pointerId)down=null;if(drag===e.pointerId){drag=null;if(stageTouch(e))centerAim();}
});
function ui(){
 if(s.structure){
  const d=s.structure,a=s.safety,climbing=d.access==='ladder'||d.access==='transfer';
  const ready=z=>z.stable>1.15,done=s.zones.filter(ready).length;
  const wall=s.zones[0],roof=s.zones[1],cooled=done===s.zones.length,can=canMount(s);
  const wallsCool=s.zones.filter(z=>wallNames[z.surface]).every(ready);
  const roofOpen=s.zones.some(z=>z.surface==='roof-east'&&z.exposed);
  const anyBurn=s.zones.some(z=>z.breached&&!ready(z));
  document.querySelector('.incident b').textContent=level2?'Up the Ladder':'Behind the Wall';
  document.querySelector('.incident span').textContent=level2?'LEVEL 02':'HIDDEN HEAT';
  const objective=s.zones.find(z=>z.id===d.focus);
  $('mission').textContent=level2?ladderObjective(s):s.zones.length===2?'Wall: '+boundaryStatus(wall)+' · Roof: '+boundaryStatus(roof):
   done+' / '+s.zones.length+' cool'+(objective?' · '+objective.name+': '+boundaryStatus(objective):'');
  if(level2){const short=ladderShortObjective(s);if($('roof-step').textContent!==short)$('roof-step').textContent=short;}
  $('stance').textContent=a.injury?'Out of action':a.fall?'Falling':climbing?'On ladder':d.access==='roof'?'On roof':cooled?'Back on ground':'On ground';
  $('water').value=s.water;$('heat').value=thermalVisibleHeat(s);$('crew-condition').value=a.condition;
  const atEngine=d.access==='ground'&&groundDist(s.p,EN)<2.55;
  $('call-engine').hidden=!atEngine;if(!atEngine)$('engine-kit').hidden=true;
  $('take-aid').textContent=d.kit.aid?'First-aid kit packed':'Take first-aid kit';
  $('take-ext').textContent=d.kit.extinguisher?'Extinguisher packed':'Take extinguisher';
  $('take-aid').disabled=d.kit.aid;$('take-ext').disabled=d.kit.extinguisher;
  $('supply').textContent=atEngine?(s.water<99?'Refilling':'At engine staging'):'';
  $('signal').hidden=false;
  const wet=s.spraying&&s.lastWet&&s.t-s.lastWet.t<.28;
  const msg=a.injury||a.fall||a.edge?d.feedback:climbing?(level2?(d.autoTravel<0?'Descending automatically':'Climbing automatically'):'Ladder · Hold ▲ to climb or ▼ to descend'):wet?'Water reaching the cavity':s.spraying&&s.lastHit?.label==='Water hit the roof, but the pocket is still sealed'&&s.t-s.lastHit.t<.45?s.lastHit.label:cooled&&d.access==='roof'?'All hot spots cool. Select Look toward → Ladder, then Descend.':d.feedbackAt>s.t-4?d.feedback:lookTip?.until>s.t?lookTip.message:level2?ladderObjective(s):wallsCool&&!roofOpen&&d.access==='ground'?'Walls cool. Look toward the ladder to reach the roof.':s.spraying&&s.lastHit&&s.t-s.lastHit.t<.30?s.lastHit.label:d.feedback;
  if($('signal').textContent!==msg){$('signal').textContent=msg;$('announce').textContent=msg;noticeUntil=s.t+2.15;}
  $('signal').classList.toggle('quiet',s.t>=noticeUntil||climbing);
  $('signal').dataset.tone=wet||cooled?'good':anyBurn?'warn':'action';
  const btn=$('call-ladder'),lText=d.access==='roof'?'Descend':'Mount ladder';
  btn.hidden=!can||climbing||Boolean(a.injury||a.fall)||d.access==='ground'&&a.command!=='assigned';
  if(btn.textContent!==lText)btn.textContent=lText;
  const cmd=$('call-command'),allRoofOpen=s.zones.filter(z=>z.surface==='roof-east').every(z=>z.exposed||z.stable>1.15);
  cmd.hidden=d.access!=='ground'||Boolean(a.injury)||!(a.command==='unassigned'&&can||a.command==='waiting'||a.command==='fallback'||a.command==='assigned'&&allRoofOpen||a.command==='suppression');
  cmd.disabled=a.command==='waiting'||a.command==='suppression';
  const verb2={unassigned:'Check in with Command',waiting:'Command checking',fallback:'Confirm alternate assignment',assigned:'Report roof team clear',suppression:'Crew suppressing'}[a.command];
  if(verb2&&cmd.textContent!==verb2)cmd.textContent=verb2;
  $('call-medic').hidden=!a.ems;$('call-medic').textContent=a.ems?.arrived?'EMS with firefighter':'Mayday sent · EMS responding';
  for(const name of ['thermal','pike','nozzle']){
   const b=$('call-'+name);b.disabled=climbing||Boolean(a.injury||a.fall)||d.access==='roof'&&name==='nozzle';if(level2&&name==='nozzle')b.hidden=d.access!=='ground';b.setAttribute('aria-pressed',String(d.tool===name));
  }
  $('call-target').disabled=climbing||Boolean(a.injury||a.fall);
  $('face-wall').hidden=level2||d.access!=='ground'||Boolean(a.injury||a.fall);
  $('first').disabled=climbing||Boolean(a.injury||a.fall);$('third').disabled=climbing||Boolean(a.injury||a.fall);
  const operate=$('call-operate'),verb={thermal:'Scan',pike:'Swing pike',nozzle:'Hold to spray'}[d.tool];
  operate.disabled=climbing||Boolean(a.injury||a.fall);if(operate.textContent!==verb)operate.textContent=verb;
  return;
 }
 if(s.practice){
  const d=s.practice,near=nearPanel(s.p);
  const mission={scan:'Scan the siding panel',pike:near?'Aim and swing the pike':'Walk closer to the panel',open:'Spray the exposed pocket',cool:'Practice complete'};
  const title=document.querySelector('.incident b');title.textContent='Practice panel';
  document.querySelector('.incident span').textContent='WALKABLE DRILL';
  $('mission').textContent=mission[d.step];$('stance').textContent=d.tool==='pike'&&near?'In reach':s.walkingSpeed>.35?'Walking':'';
  $('water').value=s.water;$('heat').value=s.practice.open>.75?s.zones[0].heat:(activeThermal(s)?.heat??0);$('supply').textContent=near?'PANEL IN REACH':'MOVE WITH ▲';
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
 const dt=last?Math.min(.08,(now-last)/1000):0;last=now;
 if(notebook.isOpen()){lag=0;requestAnimationFrame(tick);return;}
 lag+=dt;
 if(phase==='play'){
  if(mouseLook)centerAim();
  if(down!==null||keys.has('Space')||toolHold||toolPulse)aim=pick(gCam||viewOf(),screenAim.x,screenAim.y);
  while(lag>=STEP){
   lag-=STEP;
   const before=s.structure?.access;
   const input=axes(),moving=!s.structure?.ladderExitLock&&Math.hypot(input.move.x,input.move.z)>.04;
   const operating=!wheelOpen&&(down!==null||keys.has('Space')||toolHold);
   const action=operating||toolPulse||ladderPulse||commandPulse;
   const manual=wheelOpen||look||mouseLook||drag!==null||s.t-manualLookAt<.65;
   if(moving&&!manual)approached=true;
   if(moving||action)wallTurn=null;
   stepLot(s,{view,...input,use,useTool:toolPulse,ladder:ladderPulse,command:commandPulse,aim,jog:keys.has('ShiftLeft')||keys.has('ShiftRight'),spray:operating,
    wallAssist:view==='third'&&!level2&&!manual&&!s.structure?.guide&&!action});
   use=toolPulse=ladderPulse=commandPulse=false;
   const focus=view==='third'&&s.structure&&!level2&&houseFocus(s);
   if(!wallTurn?.exit&&!moving&&!action&&!manual&&focus&&(s.wallTurn||approached&&s.walkingSpeed<.18||focus.key!==focusKey)){
    wallTurn={p:focus.p,frame:frameTarget(s.p,focus.p,view,1),ends:s.t+.54};
    focusKey=focus.key;approached=false;
    if(s.wallTurn)feedback(s,'Facing the '+wallNames[focus.face]+'. Aim and use your tool.');
   }
   // Never re-center during a tool action, approach or manual look. The
   // wide shot stays put once framed; mouse/keys still control the player.
   if(manual&&focus&&!wallTurn?.exit){focusKey=focus.key;approached=false;wallTurn=null;}
   if(wheelOpen&&wallTurn?.exit)wallTurn=null;
   if(wallTurn){
    const a=states[view],snap=reduced.matches||s.t>=wallTurn.ends,gain=snap?1:1-Math.exp(-STEP*11);
    houseZoom+=(1-houseZoom)*gain;
    a.yaw=wrap(a.yaw+wrap(wallTurn.frame.yaw-a.yaw)*gain);
    a.pitch+=(wallTurn.frame.pitch-a.pitch)*gain;
    const c=viewOf(),q=project(c,wallTurn.p);
    if(q){
     screenAim=sweepPointer||{x:clamp(q.x,30,W-30),y:clamp(q.y,30,H-30)};
     aim=pick(c,screenAim.x,screenAim.y);
    }
    if(snap)wallTurn=null;
   }
   if(s.structure&&before!==s.structure.access&&!s.safety?.injury){
    const next=s.structure.access,plan=ladderCamera(view,lastLadderView,before,next);
    lastLadderView=plan.saved;setView(plan.view);
    if(ladderViewLocked(next)){
     states[view].yaw=-Math.PI/2;states[view].pitch=.25;gCam=camAnchor=null;
    }else if(ladderViewLocked(before)&&(next==='roof'||next==='ground'))focusHouse(true);
   }
   if(s.status!=='active'){setPhase('clear');break;}
  }
  ui();map();
 }else lag=0;
 camAnchor=chasePose(camAnchor,s.p,dt,view,reduced.matches);
 const optimal=viewOf(1);
 camBoom=reduced.matches?optimal.targetBoom:recoverBoom(camBoom,optimal.targetBoom,dt);
 gCam=camBoom>=optimal.targetBoom-.0001?optimal:viewOf(camBoom);
 const cursor=mouseLook?{x:MID,y:CY}:sweepPointer;
 const sweepHit=structureMode&&phase==='play'&&s.structure.tool==='thermal'&&!look&&drag===null&&cursor?pick(gCam,cursor.x,cursor.y):null;
 const sweep=sweepHit?sampleThermalSweep(s,sweepHit):null;
 renderLot(g,gCam,s,art,{selection:phase==='intro'?null:aim,reduced:reduced.matches,look:look||drag!==null,sweep});
 requestAnimationFrame(tick);
}
Promise.all(Object.values(art).map(im=>im.decode())).then(()=>{$('start').disabled=false;$('start').textContent=practiceMode?'Enter walkable drill':level2?'Start Level 2':structureMode?'Enter wall & roof call':'Respond to Porch Fire';},()=>{$('start').textContent='Scene could not load';});
requestAnimationFrame(tick);
