// Momentary tool menu: key repeats never toggle it; losing focus ends
// the gesture without trying to acquire capture in an inactive window.
export function bindHoldTools(target,{enabled,open,close,cancel,surface}){
 let held=null;
 const begin=(source,event)=>{if(held)return;held=source;open(source,event);};
 const end=source=>{if(held!==source)return;held=null;close(source);};
 const abort=()=>{if(held){held=null;cancel();}};
 target.addEventListener('keydown',e=>{
  if(e.code==='Escape'){if(held)e.preventDefault();abort();return;}
  if(e.code!=='KeyQ'||e.ctrlKey||e.altKey||e.metaKey||!enabled())return;
  e.preventDefault();
  if(!e.repeat)begin('Q');
 });
 target.addEventListener('keyup',e=>{
  if(e.code!=='KeyQ'||held!=='Q')return;
  e.preventDefault();end('Q');
 });
 surface?.addEventListener('mousedown',e=>{
  if(e.button!==2||!enabled())return;
  e.preventDefault();begin('Right mouse',e);
 });
 target.addEventListener('mouseup',e=>{if(e.button===2)end('Right mouse');});
 target.addEventListener('blur',abort);
 return {held:()=>Boolean(held),reset:()=>{held=null;}};
}
