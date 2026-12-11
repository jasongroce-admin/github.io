import {Network,Shift,MARKERS,MPH,roadHalfWidth,SHOULDER} from './sim.mjs?v=road6';
import {TownArt} from './art.mjs?v=road6';
import {VIEWS} from './camera.mjs';
const $=id=>document.getElementById(id);
const keys=new Set(),held=new Map();
let shift,art,engaged=false,practice=false,savedShift=null,last=0,hud=0,renderedState='';
const help=$('controls'),canvas=$('map');
const drivingCodes={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright',Space:' '};
const drivingKeys=new Set(Object.values(drivingCodes));
const driveKey=e=>drivingCodes[e.code]??e.key.toLowerCase();
function focusDrive(){canvas.focus({preventScroll:true});}
function clearInputs(){
  keys.clear();held.clear();document.querySelectorAll('[data-hold]').forEach(x=>x.classList.remove('active'));
}
const is=(...names)=>names.some(n=>keys.has(n)||[...held.values()].includes(n));
function map(){art.overview=!art.overview; $('view').textContent=art.overview?'Cruiser view':'Town map'; $('view').setAttribute('aria-pressed',String(art.overview));}
function zoom(){
  if(art.overview)map();
  else art.zoom=(art.zoom+1)%VIEWS.length;
  $('zoom').textContent=VIEWS[art.zoom].name;
  $('zoom').setAttribute('aria-label','Camera: '+VIEWS[art.zoom].name+'. Change zoom (Z)');
}
function lights(){shift.toggleLights();$('light').setAttribute('aria-pressed',String(shift.car.lights));}
function dispatch(){
  if(practice){practice=false;({shift,engaged}=savedShift);savedShift=null;clearInputs();$('practice').setAttribute('aria-pressed','false');}
  else if(!engaged){engaged=true;shift.accept();}
  else if(shift.complete){shift.start();shift.accept();}
  else shift.interact();
  refresh();focusDrive();
}
function buttonLabel(text){
  const button=$('dispatchBtn');button.replaceChildren(document.createTextNode(text));const k=document.createElement('kbd');k.textContent='↵';button.append(k);
}
function refresh(){
  const p=shift.car,c=shift.call,speed=Math.round(Math.abs(p.v)*MPH),position=shift.net.nearby(p.x,p.y);
  $('street').textContent=position.distance>roadHalfWidth(position.e.road)+SHOULDER+3?'Off road':position.e.road.name;
  $('speed').textContent=String(speed).padStart(2,'0');
  $('score').textContent=String(shift.score).padStart(3,'0');
  $('condition').textContent=p.condition+'%';
  const range=c?Math.round(Math.hypot(p.x-c.x,p.y-c.y)):null;
  $('range').textContent=c?(range<21?'AT SCENE':range+' m'):'—';
  $('toast').hidden=shift.warningTime<=0;
  $('toast').textContent=shift.warning;
  const state=practice?'practice':!engaged?'start':shift.complete?'end':c?`${shift.callIndex}:${c.ready}`:'gap';
  if(state!==renderedState){
    renderedState=state;
    $('sequence').textContent=practice?'STREET PRACTICE':!engaged?'OFF DUTY':shift.complete?'SHIFT COMPLETE':c?`CALL ${shift.callIndex+1} / ${MARKERS.length}`:'ON DUTY';
    $('call').textContent=practice?'Explore Kennard':!engaged?'Evening shift':shift.complete?'Shift complete':c?c.title:'Back on the road';
    $('brief').textContent=practice?'No dispatch or route arrows. Watch the street name change as you drive. Open Town map to find the next street.':!engaged?'Drive Kennard’s roads, watch for traffic and respond to four fictional calls.':shift.complete?`${MARKERS.length} calls logged · ${shift.penalties} vehicle contacts · ${(shift.distance/1000).toFixed(1)} km driven.`:c?(c.ready?'Choose how you want to handle this call.':c.road+' · '+c.rule):shift.lastResult+' You can keep driving or take the next call.';
    const out=$('answer');out.replaceChildren();
    if(c?.ready)for(const [i,label] of c.answers.entries()){
      const b=document.createElement('button');b.className='response';b.type='button';b.textContent=label;
      b.addEventListener('click',()=>{shift.respond(i);refresh();focusDrive();});out.append(b);
    }
    $('dispatchBtn').hidden=!!c?.ready;
  }
  const label=practice?'End practice':!engaged?'Begin shift':shift.complete?'Start another shift':!c?'Take next call':range<21?'Respond at scene':'Follow the amber route';
  if($('dispatchBtn').firstChild?.textContent!==label)buttonLabel(label);
  $('dispatchBtn').disabled=!!(c&&!c.ready&&range>=21);
}
function frame(ms){
  const dt=Math.min(.05,(ms-(last||ms))/1000);last=ms;
  if(!help.open&&!document.hidden){
    shift.update({go:engaged&&is('w','arrowup','go'),back:engaged&&is('s','arrowdown','back'),brake:is(' ','brake'),steer:Number(is('d','arrowright','right'))-Number(is('a','arrowleft','left'))},dt);
  }
  art.draw(shift);if(ms-hud>90){refresh();hud=ms;}requestAnimationFrame(frame);
}
async function boot(){
  const data=await fetch('./map.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
  const net=new Network(data);shift=new Shift(net);art=new TownArt($('map'),net);art.resize();
  $('view').addEventListener('click',map);$('zoom').addEventListener('click',zoom);$('light').addEventListener('click',lights);
  canvas.addEventListener('pointerdown',focusDrive);
  help.addEventListener('close',focusDrive);
  $('pedals').addEventListener('click',()=>{
    const shown=document.querySelector('main').classList.toggle('show-pedals');
    $('pedals').setAttribute('aria-pressed',String(shown));
  });
  $('help').addEventListener('click',()=>{clearInputs();help.showModal();});
  $('dispatchBtn').addEventListener('click',dispatch);
  $('practice').addEventListener('click',()=>{
    if(practice){dispatch();return;}
    savedShift={shift,engaged};practice=true;engaged=true;clearInputs();shift=new Shift(net);
    $('practice').setAttribute('aria-pressed','true');refresh();focusDrive();
  });
  $('roadNames').textContent=[...new Set(net.roads.map(r=>r.name))].sort().join(' · ');
  for(const button of document.querySelectorAll('[data-hold]')){
    button.addEventListener('pointerdown',e=>{e.preventDefault();held.set(e.pointerId,button.dataset.hold);button.classList.add('active');button.setPointerCapture(e.pointerId);});
    for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>{held.delete(e.pointerId);button.classList.remove('active');});
  }
  window.addEventListener('keydown',e=>{
    const k=driveKey(e);if(help.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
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
