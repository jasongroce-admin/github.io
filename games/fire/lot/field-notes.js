const note=(title,detail,done=false)=>({title,detail,done});

export function roofNotes(s){
 const d=s.structure,seen=d.access==='roof'||d.reachedRoof,alternate=s.safety.command==='fallback'||['suppression','complete'].includes(s.safety.command)&&s.zones.some(z=>!z.exposed);
 const opened=s.zones.filter(z=>z.exposed).length,total=s.zones.length,scanned=s.zones.filter(z=>z.readByThermal).length;
 const cleared=s.status==='clear',back=d.access==='ground'&&seen;
 const steps=[
  note('Approach the ladder','Walk toward the front of the ladder. The check-in and climb begin automatically when assigned.',seen),
  note('Scan the shingles',`Thermal (1). Aim at the shingles and click or tap to record a reading. Recorded: ${scanned}/${total}.`,scanned===total),
  note('Expose the marked heat',`Pike (2). Aim at the spot you scanned. A strike in the wrong place may not reveal heat. Opened: ${opened}/${total}.`,opened===total),
  note('Return to the ground','Approach the top of the ladder and let it take over. Release movement after you land.',back),
  note('Finish from the ground','With the pocket open, use Nozzle (3) on its base, or report clear to Command (C). Sealed shingles can block water.',cleared)
 ];
 return {code:'02 / ROOF ASSIGNMENT',title:'Up the Ladder',intro:'Find and open the assigned roof pockets, then finish the call from the ground.',steps:alternate?[
  note('Roof access withdrawn','Stay on the ground. In this exercise use Confirm alternate assignment or C to hand off to the crew.',s.safety.command!=='fallback'),
  note('Wait for the crew report','The call clears once Command confirms suppression.',cleared)
 ]:steps};
}

export function cottageNotes(s,hasEntered=false){
 const house=s.model.wholeHouse;
 if(!house)return {code:'ROOM PRACTICE',title:s.model.name,intro:s.feedback,steps:[
  note('Check your view and water','WASD or the joystick moves. Use the mouse or swipe to look. The engine can refill the hose.'),
  note('Select and use a tool','Open Tools or hold Tab. Aim, then click or tap. Switch tools when you need a different action.'),
  note('Check the call result','Watch the readout for remaining heat.',Boolean(s.complete||s.status==='clear'))
 ]};
 const contents=s.model.contents.filter(o=>o.active),heat=s.model.cavityWalls.flatMap(w=>w.sections).filter(o=>o.active);
 return {code:'01 / WHOLE COTTAGE',title:'Inside the Call',intro:house.brief,steps:[
  note('Find the front entry','Follow the front walk through the doorway. The camera switches to first person inside.',hasEntered),
  note('Cool visible fire','On Easy, look left into the living room for the burning couch. Select Nozzle (3), aim at the base, and hold to spray.',contents.every(o=>o.cooled)),
  ...(house.id==='easy'?[]:[note('Check for concealed heat','Sweep suspect surfaces with Thermal (1). When the game identifies heat, use Pike (2) at the spot, then Nozzle (3) on the opening.',heat.length>0&&heat.every(o=>o.cooled))]),
  note('Confirm all heat is out','Wait for House clear before continuing. A surface can stay blackened after it cools.',s.complete)
 ]};
}

export function attachFieldNotes(button,{getNotes,suspend,resume}){
 const dialog=document.createElement('dialog');
 dialog.className='field-notes';dialog.setAttribute('aria-labelledby','field-title');
 dialog.innerHTML=`<article class="field-paper">
 <div class="field-kicker">FIRE SERVICE / FIELD NOTEBOOK</div>
 <div class="field-heading"><span id="field-code"></span><span>CALL PAUSED</span></div>
 <h2 id="field-title"></h2><p id="field-intro"></p>
 <div class="field-rule"><b>Call checklist</b><span id="field-count"></span></div>
 <ol id="field-checks"></ol>
 <p class="field-tip"><b>Controls:</b> WASD or joystick to move. Hold Tab or Q for the tool wheel; tap Tools on touch. N reopens this notebook on desktop.</p>
 <div class="field-signoff"><small>Scenario notes only. Follow your department’s procedures and instructor on real calls.</small><button type="button" class="field-return">Back to call</button></div></article>`;
 document.querySelector('main').append(dialog);
 const at=id=>dialog.querySelector(id),close=at('.field-return');
 let previous=null;
 function open(){
  if(dialog.open)return;
  const page=getNotes();if(!page)return;
  const {code,title,intro,steps}=page;
  at('#field-code').textContent=code;at('#field-title').textContent=title;at('#field-intro').textContent=intro;
  at('#field-count').textContent=`${steps.filter(s=>s.done).length}/${steps.length} complete`;
  at('#field-checks').replaceChildren(...steps.map(({title,detail,done})=>{
   const li=document.createElement('li'),mark=document.createElement('span'),body=document.createElement('div'),b=document.createElement('b'),p=document.createElement('p');
   li.classList.toggle('done',done);mark.className='field-check';mark.textContent=done?'✓':'';
   mark.setAttribute('aria-label',done?'Complete':'Not complete');b.textContent=title;p.textContent=detail;body.append(b,p);li.append(mark,body);return li;
  }));
  previous=suspend();
  dialog.showModal();close.focus({preventScroll:true});
 }
 function dismiss(relock){
  if(!dialog.open)return;
  dialog.close();resume(previous,relock);previous=null;
 }
 button.onclick=open;
 button.setAttribute('aria-haspopup','dialog');
 close.onclick=()=>dismiss(true);
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss(false);});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyN'&&(!e.target?.matches?.('input,textarea,select,[contenteditable]')||dialog.open)&&getNotes()){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)dialog.open?dismiss(true):open();
  }else if(dialog.open&&!['Tab','Escape','Enter','Space'].includes(e.code))e.stopImmediatePropagation();
 },true);
 return {isOpen:()=>dialog.open};
}
