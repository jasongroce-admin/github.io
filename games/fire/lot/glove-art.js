// The two climbing cutouts are sampled from the actual handline artwork.
// Source coordinates (868 x 535) define masks excluding the nozzle, red
// bail, and hose. No duplicate or mismatched glove textures are loaded.
const mask={anchor:[513,116],wrist:[665,222],outline:[[436,105],[445,91],[463,79],[495,63],[522,58],[552,59],[576,65],[603,82],[623,100],[641,108],[660,119],[683,131],[701,145],[714,169],[713,205],[688,232],[649,250],[628,247],[609,230],[594,214],[582,202],[570,190],[574,176],[580,158],[566,146],[553,144],[541,155],[534,171],[526,184],[513,192],[496,190],[479,177],[465,159],[451,144],[445,130]]};
const sheets=new WeakMap();
function source(im){
 if(!im?.naturalWidth)return null;
 let ready=sheets.get(im);if(ready)return ready;
 ready=[mask,mask].map(m=>{
  const canvas=document.createElement('canvas');canvas.width=868;canvas.height=535;
  const ctx=canvas.getContext('2d');ctx.save();ctx.beginPath();
  for(const [i,[x,y]] of m.outline.entries())if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  ctx.closePath();ctx.clip();ctx.drawImage(im,0,0,868,535);ctx.restore();
  // Remove traces of the red nozzle handle from the sewn-in grip mask.
  const pixels=ctx.getImageData(425,56,290,206);
  for(let i=0;i<pixels.data.length;i+=4){
   const [r,g,b,a]=pixels.data.subarray(i,i+4);
   if(a&&r>79&&r-g>27&&r-b>29&&g<r*.68)pixels.data[i+3]=0;
  }
  ctx.putImageData(pixels,425,56);
  return {...m,canvas};
 });
 sheets.set(im,ready);return ready;
}
export function drawClimbGlove(g,im,i,hand,elbow,span,flex=0){
 const rows=source(im);if(!rows)return false;
 const {anchor:[x,y],wrist:[ex,ey],canvas}=rows[i],angle=Math.atan2(elbow.y-hand.y,elbow.x-hand.x);
 const a=Math.atan2(ey-y,ex-x);
 g.save();g.translate(hand.x,hand.y);g.rotate(angle+flex);
 if(i===0)g.scale(1,-1);
 g.scale(span,span);g.rotate(-a);g.drawImage(canvas,-x,-y);g.restore();
 return true;
}
