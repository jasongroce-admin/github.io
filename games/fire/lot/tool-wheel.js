export const FIRE_TOOL_SLOTS=Object.freeze([
 {id:'thermal',label:'Thermal',icon:'THERM',action:'Scan here'},
 {id:'pike',label:'Pike',icon:'PIKE',action:'Swing pike here'},
 {id:'kit',label:'First aid',icon:'+',utility:true},
 {id:'extinguisher',label:'Extinguisher',icon:'EXT',utility:true},
 {id:'nozzle',label:'Nozzle',icon:'JET',action:'Hold to spray',hold:true}
]);
export const FIRE_ROOF_WHEEL_SLOTS=Object.freeze([...FIRE_TOOL_SLOTS, {id:'steady',label:'Steady aim',icon:'X',toggle:true}]);
const NS='http://www.w3.org/2000/svg';
const clamp=(x,m,M)=>Math.max(m,Math.min(M,x));
const point=(r,d)=>[144+Math.cos(d*Math.PI/180)*r,144+Math.sin(d*Math.PI/180)*r];
export function wheelSector(slot,count=FIRE_TOOL_SLOTS.length){
 const step=360/count,angle=-90+slot*step,a=angle-step/2+2,b=angle+step/2-2;
 const [o1,o2,i1,i2]=[point(139,a),point(139,b),point(57,a),point(57,b)];
 return {at:point(100,angle),d:'M '+o1.join(' ')+' A 139 139 0 0 1 '+o2.join(' ')+' L '+i2.join(' ')+' A 57 57 0 0 0 '+i1.join(' ')+' Z'};
}
export function wheelPosition(box,aim){
 const size=Math.max(128,Math.min(298,box.width-12,(box.height-50)*.94));
 const margin=size/2+4;
 return {size,x:clamp(aim.x,margin,Math.max(margin,box.width-margin)),
  y:clamp(aim.y,margin,Math.max(margin,box.height-margin-31))};
}
// A relative cursor lives inside the wheel while Pointer Lock stays on.
export function wheelVector(previous,dx,dy,size){
 const x=previous.x+clamp(dx,-180,180)*288/size,y=previous.y+clamp(dy,-180,180)*288/size;
 const k=Math.min(1,116/(Math.hypot(x,y)||1));
 return {x:x*k,y:y*k};
}
export function wheelChoice({x,y},slots=FIRE_TOOL_SLOTS){
 if(Math.hypot(x,y)<23)return null;
 const step=360/slots.length,angle=(Math.atan2(y,x)*180/Math.PI+450+step/2)%360;
 return slots[Math.floor(angle/step)]?.id??null;
}
export function createToolWheel(stage,{aim,available,unavailable,selected,equip,act,hold,endHold,slots=FIRE_TOOL_SLOTS,toggle,toggled,equipOnly=false,onPick}){
 const el=document.createElement('div');el.className='fire-tool-wheel';el.hidden=true;
 el.setAttribute('role','group');el.setAttribute('aria-label','Fire tool wheel');
 const disk=document.createElementNS(NS,'svg');disk.setAttribute('viewBox','0 0 288 288');disk.setAttribute('aria-hidden','true');el.append(disk);
 const hub=document.createElement('div');hub.className='tool-wheel-hub';
 const headline=document.createElement('b'),description=document.createElement('small');description.textContent='Release to equip';hub.append(headline,description);el.append(hub);
 const operation=document.createElement('button');operation.className='tool-wheel-use primary';operation.type='button';el.append(operation);
 const needle=document.createElement('span');needle.className='tool-wheel-needle';needle.hidden=true;el.append(needle);
 let hovered=null,holding=false,relative=false,pos={x:0,y:0},wheelSize=288,explicit=false;
 const setNeedle=()=>{needle.style.left=(50+pos.x/2.88)+'%';needle.style.top=(50+pos.y/2.88)+'%';};
 function choose(id){
  if(!id||!available(id))return;
  const slot=slots.find(s=>s.id===id);
  if(slot?.toggle)toggle?.(id);
  else if(slot?.utility||id!==selected())equip(id);
 }
 function explicitPick(id){if(id&&available(id)){stop();explicit=true;choose(id);sync();onPick?.(id);}}


 const stop=()=>{if(holding){holding=false;endHold();}};
 operation.addEventListener('pointerdown',e=>{
  if(e.button!==0||!slots.find(s=>s.id===selected())?.hold||!available(selected()))return;
  e.preventDefault();operation.setPointerCapture(e.pointerId);holding=true;hold();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])operation.addEventListener(event,stop);
 operation.onclick=e=>{const slot=slots.find(s=>s.id===selected());if(slot?.action&&available(slot.id)&&(!slot.hold||e.detail===0))act(slot.id);};
 const controls=slots.map((slot,i)=>{
  const sector=wheelSector(i,slots.length);
  const shape=document.createElementNS(NS,'path');shape.setAttribute('d',sector.d);disk.append(shape);
  const b=document.createElement('button');b.type='button';b.className='tool-wheel-slot';b.dataset.tool=slot.id;
  b.style.left=sector.at[0]/2.88+'%';b.style.top=sector.at[1]/2.88+'%';
  const icon=document.createElement('b');icon.className='wheel-tool-icon';icon.textContent=slot.icon;icon.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=slot.label;
  b.append(icon,label);el.append(b);
  let status=null;
  if(slot.toggle){
   status=document.createElement('span');status.className='wheel-toggle-state';
   const dot=document.createElement('i'),word=document.createElement('span');
   dot.className='wheel-toggle-dot';dot.setAttribute('aria-hidden','true');status.append(dot,word);b.append(status);
   status=word;
  }
  const over=()=>{if(!relative&&!b.disabled){hovered=slot.id;sync();}};
  const leave=()=>{if(!relative&&hovered===slot.id){hovered=null;sync();}};
  for(const item of [b,shape]){
   item.addEventListener('pointermove',over);item.addEventListener('pointerleave',leave);
   item.addEventListener('click',()=>{if(!b.disabled)explicitPick(slot.id);});
  }
  return {slot,b,shape,status};
 });
 function position(){
  const bounds=stage.getBoundingClientRect(),a=wheelPosition(bounds,aim(bounds));
  wheelSize=a.size;el.style.setProperty('--wheel-size',a.size+'px');el.style.left=a.x+'px';el.style.top=a.y+'px';
 }
 function sync(){
  if(el.hidden)return;
  const active=selected();
  for(const {slot,b,shape,status} of controls){
   const enabled=!slot.reserved&&available(slot.id),use=slot.toggle?enabled&&Boolean(toggled?.(slot.id)):slot.id===active;
   if(slot.toggle){
    const state=enabled?use?'On':'Off':'Roof only';
    if(status.textContent!==state)status.textContent=state;
    b.dataset.toggleState=enabled?use?'on':'off':'unavailable';
    b.setAttribute('aria-label',slot.label+' (X): '+state);
   }
   b.disabled=!enabled;b.title=enabled?slot.label:(unavailable?.(slot.id)||slot.label+' is not available on this call');
   b.setAttribute('aria-pressed',String(use));shape.classList.toggle('chosen',use);
   shape.classList.toggle('hover',slot.id===hovered&&enabled);shape.classList.toggle('unavailable',!enabled);
  }
  const shown=slots.find(s=>s.id===(hovered??active)),action=slots.find(s=>s.id===active);
  if(headline.textContent!==(shown?.label??'Tools'))headline.textContent=shown?.label??'Tools';
  operation.hidden=equipOnly||!action?.action||!available(active);
  if(operation.textContent!==action?.action)operation.textContent=action?.action??'';
 }
 stage.append(el);
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(!el.hidden)position();}).observe(stage);
 return {
  show({locked=false,trigger='Q'}={}){
   relative=locked;pos={x:0,y:0};hovered=null;explicit=false;needle.hidden=!relative;setNeedle();
   el.toggleAttribute('data-relative-wheel',relative);
   description.textContent=trigger==='Tools'?'Select a tool':'Click or release to equip';
   el.hidden=false;position();sync();
  },
  move(dx,dy){if(!relative||el.hidden)return;pos=wheelVector(pos,dx,dy,wheelSize);setNeedle();
   const slot=wheelChoice(pos,slots);hovered=slot&&available(slot)?slot:null;sync();
  },
  pick(id=hovered){explicitPick(id);},clearHover(){hovered=null;pos={x:0,y:0};setNeedle();sync();},
  hide({commit=false}={}){stop();if(commit&&!explicit)choose(hovered);hovered=null;explicit=false;el.hidden=true;relative=false;},
  sync
 };
}
