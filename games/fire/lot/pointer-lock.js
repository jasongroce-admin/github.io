/** Request only inside a trusted Start/Resume gesture. Touch never locks. */
export function wantsMouseLock(event, hasMouse, touchPreview=false){
 return !touchPreview&&(event?.pointerType==='mouse'||!event?.pointerType&&hasMouse);
}

export function attachMouseLock(canvas, button, {active,change,fail}){
 let wasLocked=false, pending=false;
 const doc=canvas.ownerDocument;
 const locked=()=>doc.pointerLockElement===canvas;
 function reportFailure(){
  if(!pending)return;
  pending=false;
  if(active())fail();
 }
 function capture(){
  if(!active()||locked()||pending)return;
  pending=true;
  if(!canvas.requestPointerLock){reportFailure();return;}
  try{canvas.requestPointerLock()?.catch(reportFailure);}catch{reportFailure();}
 }
 function release(){
  pending=false;
  if(locked())doc.exitPointerLock?.();
 }
 doc.addEventListener('pointerlockerror',reportFailure);
 doc.addEventListener('keydown',event=>{if(event.key==='Escape'&&locked())release();});
 doc.addEventListener('pointerlockchange',()=>{
  const yes=locked();
  pending=false;
  if(yes&&!active()){release();return;}
  if(yes===wasLocked)return;
  wasLocked=yes;
  change(yes);
 });
 button.onclick=capture;
 return {locked,capture,release};
}
