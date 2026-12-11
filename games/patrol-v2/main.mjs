import {withAlleys} from './alley-network.mjs';
import {Network,Shift,MARKERS,guidance,MPH,roadHalfWidth,shoulder} from './sim.mjs?v=terrain10';
import {TownArt} from './art.mjs?v=terrain10';
import {VIEWS} from './camera.mjs?v=terrain10';
const $=id=>document.getElementById(id);
const keys=new Set(),held=new Map();
let shift,art,engaged=false,practice=false,savedShift=null,last=0,hud=0,renderedState='';
const help=$('controls'),scene=$('sceneModal'),canvas=$('map');
const noOverview=()=>engaged&&!practice&&shift.mode==='solo';
const drivingCodes={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright',Space:' '};
const drivingKeys=new Set(Object.values(drivingCodes));
const driveKey=e=>drivingCodes[e.code]??e.key.toLowerCase();
function focusDrive(){canvas.focus({preventScroll:true});}
function clearInputs(){
  keys.clear();held.clear();document.querySelectorAll('[data-hold]').forEach(x=>x.classList.remove('active'));
}
const is=(...names)=>names.some(n=>keys.has(n)||[...held.values()].includes(n));
function setMap(value){art.overview=value;$('view').textContent=value?'Cruiser view':'Town map';$('view').setAttribute('aria-pressed',String(value));}
function map(){if(noOverview()){shift.warn('Town map is off for this shift');return;}setMap(!art.overview);}
function startShift(){
  engaged=true;shift.mode=$('guidance').value;
  if(noOverview())setMap(false);
  shift.accept();
}
function sceneButton(label,action){
  const b=document.createElement('button');
  b.type='button';b.className='response';b.textContent=label;
  b.addEventListener('click',action);$('sceneActions').append(b);return b;
}
function showScene(c){
  clearInputs();
  $('sceneBadge').textContent='ON SCENE · CALL '+(shift.callIndex+1)+' OF '+MARKERS.length;
  $('sceneTitle').textContent=c.title;
  $('sceneWhere').textContent=c.directions;
  $('sceneText').textContent=c.scene+' What do you log for dispatch?';
  $('sceneReview').hidden=true;
  const actions=$('sceneActions');actions.replaceChildren();
  for(const [i,label] of c.answers.entries())sceneButton(label,()=>{
    if(!shift.respond(i))return;
    const result=shift.lastOutcome;actions.replaceChildren();
    $('sceneBadge').textContent='CALL LOGGED · +'+result.points+' POINTS';
    $('sceneTitle').textContent='Outcome';
    $('sceneText').textContent=result.text;
    $('sceneReview').textContent=result.review;$('sceneReview').hidden=!result.review;
    if(!shift.complete)sceneButton('Take next call',()=>{scene.close();shift.accept();refresh();}).classList.add('action');
    sceneButton(shift.complete?'Finish shift':'Back to patrol',()=>{scene.close();refresh();}).focus();
    refresh();
  });
  scene.showModal();
}
function zoom(){
  if(art.overview)map();
  else art.zoom=(art.zoom+1)%VIEWS.length;
  $('zoom').textContent=VIEWS[art.zoom].name;
  $('zoom').setAttribute('aria-label','Camera: '+VIEWS[art.zoom].name+'. Change zoom (Z)');
}
function lights(){shift.toggleLights();$('light').setAttribute('aria-pressed',String(shift.car.lights));}
function dispatch(){
  if(practice){practice=false;({shift,engaged}=savedShift);savedShift=null;if(noOverview())setMap(false);clearInputs();$('practice').setAttribute('aria-pressed','false');}
  else if(!engaged){startShift();}
  else if(shift.complete){shift.start();startShift();}
  else shift.interact();
  refresh();focusDrive();
}
function buttonLabel(text){
  const button=$('dispatchBtn');button.replaceChildren(document.createTextNode(text));const k=document.createElement('kbd');k.textContent='↵';button.append(k);
}
function refresh(){
  const p=shift.car,c=shift.call,speed=Math.round(Math.abs(p.v)*MPH),position=shift.net.nearby(p.x,p.y);
  $('street').textContent=position.distance>roadHalfWidth(position.e.road)+shoulder(position.e.road)+3?'Off road':position.e.road.name;
  $('speed').textContent=String(speed).padStart(2,'0');
  $('score').textContent=String(shift.score).padStart(3,'0');
  $('condition').textContent=p.condition+'%';
  const range=c?Math.round(Math.hypot(p.x-c.x,p.y-c.y)):null;
  $('range').textContent=c?(range<21?'AT SCENE':guidance(shift.mode,shift.callIndex)==='full'?range+' m':'—'):'—';
  $('toast').hidden=shift.warningTime<=0;
  $('toast').textContent=shift.warning;
  const state=practice?'practice':!engaged?'start':shift.complete?'end':c?`${shift.callIndex}:${c.ready}`:'gap';
  if(state!==renderedState){
    renderedState=state;
    $('sequence').textContent=practice?'STREET PRACTICE':!engaged?'OFF DUTY':shift.complete?'SHIFT COMPLETE':c?`CALL ${shift.callIndex+1} / ${MARKERS.length}`:'ON DUTY';
    $('call').textContent=practice?'Explore Kennard':!engaged?'Evening shift':shift.complete?'Shift complete':c?c.title:'Back on the road';
    const mode=c?guidance(shift.mode,shift.callIndex):null;
    $('guidanceNote').hidden=!mode;
    $('guidanceNote').textContent=mode==='full'?'Full route':mode==='short'?'Short hint ahead':'Directions only · marker appears nearby';
    $('brief').textContent=practice?'No dispatch or route arrows. Watch the street name change as you drive. Open Town map to find the next street.':!engaged?'Drive Kennard’s roads, watch for traffic and respond to '+MARKERS.length+' fictional calls.':shift.complete?`${MARKERS.length} calls logged · ${shift.penalties} vehicle contacts · ${(shift.distance/1000).toFixed(1)} km driven.`:c?(c.ready?'Choose how you want to handle this call.':c.directions):shift.lastResult+' You can keep driving or take the next call.';
    if(c?.ready&&!scene.open)showScene(c);
    $('dispatchBtn').hidden=!!c?.ready;
    $('guidanceSetup').hidden=practice||(engaged&&!shift.complete);
    $('view').disabled=noOverview();
    $('view').title=noOverview()?'Town map disabled for this shift':'Toggle town map (M)';
  }
  const label=practice?'End practice':!engaged?'Begin shift':shift.complete?'Start another shift':!c?'Take next call':range<21?'Respond at scene':'Head to the scene';
  if($('dispatchBtn').firstChild?.textContent!==label)buttonLabel(label);
  $('dispatchBtn').disabled=!!(c&&!c.ready&&range>=21);
}
function frame(ms){
  const dt=Math.min(.05,(ms-(last||ms))/1000);last=ms;
  if(!help.open&&!scene.open&&!document.hidden){
    shift.update({go:engaged&&is('w','arrowup','go'),back:engaged&&is('s','arrowdown','back'),brake:is(' ','brake'),steer:Number(is('d','arrowright','right'))-Number(is('a','arrowleft','left'))},dt);
  }
  art.draw(shift);if(ms-hud>90){refresh();hud=ms;}requestAnimationFrame(frame);
}
async function boot(){
  const [data,alleys]=await Promise.all(['./map.json?v=vine8','./alleys.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.json();})));
  const net=new Network(withAlleys(data,alleys));art=new TownArt($('map'),net);shift=new Shift(net,{houses:art.houses,driveways:art.driveways});art.resize();
  $('view').addEventListener('click',map);$('zoom').addEventListener('click',zoom);$('light').addEventListener('click',lights);
  canvas.addEventListener('pointerdown',focusDrive);
  help.addEventListener('close',focusDrive);
  scene.addEventListener('cancel',e=>{e.preventDefault();if(!shift.call?.ready){scene.close();refresh();}});
  scene.addEventListener('close',focusDrive);
  $('pedals').addEventListener('click',()=>{
    const shown=document.querySelector('main').classList.toggle('show-pedals');
    $('pedals').setAttribute('aria-pressed',String(shown));
  });
  $('help').addEventListener('click',()=>{clearInputs();help.showModal();});
  $('dispatchBtn').addEventListener('click',dispatch);
  $('practice').addEventListener('click',()=>{
    if(practice){dispatch();if(noOverview())setMap(false);return;}
    savedShift={shift,engaged};practice=true;engaged=true;clearInputs();shift=new Shift(net,{houses:art.houses,driveways:art.driveways});
    $('practice').setAttribute('aria-pressed','true');refresh();focusDrive();
  });
  $('roadNames').textContent=[...new Set(net.roads.map(r=>r.name))].sort().join(' · ');
  for(const button of document.querySelectorAll('[data-hold]')){
    button.addEventListener('pointerdown',e=>{e.preventDefault();held.set(e.pointerId,button.dataset.hold);button.classList.add('active');button.setPointerCapture(e.pointerId);});
    for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>{held.delete(e.pointerId);button.classList.remove('active');});
  }
  window.addEventListener('keydown',e=>{
    const k=driveKey(e);if(help.open||scene.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
    if((k===' '||k==='enter')&&e.target instanceof HTMLButtonElement)return;
    if(k==='enter'){e.preventDefault();if(!e.repeat)dispatch();return;}
    if(drivingKeys.has(k)){e.preventDefault();keys.add(k);}
    if(!e.repeat){if(k==='e')dispatch();if(k==='l')lights();if(k==='m')map();if(k==='z')zoom();}
  },{capture:true});
  window.addEventListener('keyup',e=>keys.delete(driveKey(e)),{capture:true});
  window.addEventListener('blur',clearInputs);document.addEventListener('visibilitychange',clearInputs);
  window.addEventListener('resize',()=>art.resize());
  refresh();requestAnimationFrame(frame);
}
boot().catch(err=>{console.error(err);$('brief').textContent='The road map could not load. Reload this preview to try again.';$('dispatchBtn').disabled=true;});
