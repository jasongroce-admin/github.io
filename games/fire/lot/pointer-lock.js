/** Request only inside a trusted Start/Resume gesture. Touch never locks. */
export function wantsMouseLock(event, hasMouse, touchPreview=false){
 return !touchPreview&&(event?.pointerType==='mouse'||!event?.pointerType&&hasMouse);
}

export function attachMouseLock(canvas, button, {active,change,fail}){
 let wasLocked=false,pending=false,blocked=false;
 const doc=canvas.ownerDocument;
 const locked=()=>doc.pointerLockElement===canvas;
 function reportFailure(){
  if(!pending)return;
  pending=false;blocked=true;
  if(active())fail();
 }
 function capture(){
  if(!active()||locked())return false;
  if(pending)return true;
  pending=true;
  if(!canvas.requestPointerLock){reportFailure();return true;}
  try{canvas.requestPointerLock()?.catch(reportFailure);}catch{reportFailure();}
  return true;
 }
 function captureOnPress(event,touch=false){
  // A resume press is never also a spray, scan, or pike swing. If a host
  // refuses pointer lock, don't swallow the next click: allow absolute
  // aim and the button can still explicitly retry.
  return !touch&&event.button===0&&event.pointerType==='mouse'&&!blocked&&capture();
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
  if(yes)blocked=false;
  change(yes);
 });
 button.onclick=capture;
 return {locked,capture,captureOnPress,release};
}

export function attachMouseNotice(stage){
 const notice=stage.querySelector('.mouse-notice'),open=notice.querySelector('a');
 open.href=location.href;
 function show(state){
  const locked=state==='locked',blocked=state==='blocked';
  notice.hidden=locked||state==='off';
  notice.querySelector('span').textContent=blocked
   ?'Mouse capture is unavailable in this view. Right-drag to look.'
   :'Mouse released. Right-drag to look or click the scene to recapture.';
  open.hidden=!blocked||window===window.top;
 }
 return show;
}
