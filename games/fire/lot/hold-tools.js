// Momentary tool menu: key repeats never toggle it; losing focus ends
// the gesture without trying to acquire capture in an inactive window.
const wheelKeys={Tab:'Tab',KeyQ:'Q'};
export const fireToolShortcut=code=>({Digit1:'thermal',Digit2:'pike',Digit3:'nozzle'})[code]??null;
export function bindHoldTools(target,{enabled,open,close,cancel,surface,allowTab=()=>false}){
 let held=null;
 const begin=(source,event)=>{if(held)return;held=source;open(source,event);};
 const end=source=>{if(held!==source)return;held=null;close(source);};
 const abort=()=>{if(held){held=null;cancel();}};
 target.addEventListener('keydown',e=>{
  if(e.code==='Escape'){if(held)e.preventDefault();abort();return;}
  const key=Object.hasOwn(wheelKeys,e.code)?wheelKeys[e.code]:null;
  if(!key||e.ctrlKey||e.altKey||e.metaKey)return;
  if(held===key){e.preventDefault();return;}
  if(!enabled()||key==='Tab'&&(e.shiftKey||!allowTab(e)))return;
  e.preventDefault();
  if(!e.repeat)begin(key);
 });
 target.addEventListener('keyup',e=>{
  const key=Object.hasOwn(wheelKeys,e.code)?wheelKeys[e.code]:null;
  if(!key||held!==key)return;
  e.preventDefault();end(key);
 });
 surface?.addEventListener('mousedown',e=>{
  if(e.button!==2||!enabled())return;
  e.preventDefault();begin('Right mouse',e);
 });
 target.addEventListener('mouseup',e=>{if(e.button===2)end('Right mouse');});
 target.addEventListener('blur',abort);
 return {held:()=>Boolean(held),reset:()=>{held=null;}};
}
