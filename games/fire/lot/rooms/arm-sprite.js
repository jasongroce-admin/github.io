// Rig anchors are screen-space projections of the tool contact and wrist.
// The art does not control aiming, tool reach, recoil, or damage.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const img=path=>{
 if(typeof Image==='undefined')return null;
 const i=new Image();i.src=new URL(path,import.meta.url).href;return i;
};
const sleeve=img('./art/turnout-sleeve.webp'),grip=img('./art/turnout-grip.webp');
const ready=i=>i?.complete&&i.naturalWidth>0;
export function armLine(elbow,wrist){
 const dx=wrist.x-elbow.x,dy=wrist.y-elbow.y,len=Math.max(1,Math.hypot(dx,dy));
 return {angle:Math.atan2(dy,dx),length:len};
}
export function glovedContact(wrist,hand,size,mirror=false){
 const p=armLine(wrist,hand),height=size*1.02;
 // Contact is centered across the curled fingers, not at the knuckle tip.
 return {angle:p.angle,length:clamp(p.length+size*.52,size*.86,size*1.75),height,mirror,anchorX:.79,anchorY:.61};
}
export function drawTexturedSleeve(g,elbow,wrist,width,flip=false){
 if(!ready(sleeve))return false;
 const a=armLine(elbow,wrist);
 const h=width*1.34,w=(a.length+width*.19)/.88;
 g.save();g.translate(wrist.x,wrist.y);g.rotate(a.angle);
 if(flip)g.scale(1,-1);
 g.drawImage(sleeve,-w*.95,-h*.56,w,h);g.restore();
 return true;
}
export function drawTexturedGrip(g,wrist,hand,size,flip=false){
 if(!ready(grip))return false;
 const p=glovedContact(wrist,hand,size,flip);
 g.save();g.translate(hand.x,hand.y);g.rotate(p.angle);
 if(flip)g.scale(1,-1);
 g.drawImage(grip,-p.length*p.anchorX,-p.height*p.anchorY,p.length,p.height);
 g.restore();return true;
}
