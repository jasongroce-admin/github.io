import {furnitureHeight} from './contents.js';
const hash=n=>{const v=Math.sin(n*451.9+8.1)*6130.33;return v-Math.floor(v);};
export function furnitureStrip(g,hit,x,w,mid,k,u){
 const o=hit.cell.item,height=furnitureHeight(o,hit.cell),top=mid+k*(1.56-height),h=k*height;
 const color=(r,g,b)=>`rgb(${(r*(1-o.char*.72))|0},${(g*(1-o.char*.7))|0},${(b*(1-o.char*.64))|0})`;
 const strip=(a,b,c)=>{g.fillStyle=c;g.fillRect(x,top+a*h,w,Math.max(1,(b-a)*h));};
 if(o.fallen){
  strip(.22,.98,color(94,74,56));strip(.61,.72,color(143,113,74));
  if(hash(Math.floor(u*42))>.46)strip(.37,.72,color(125,95,76));
 }else if(o.kind==='bookshelf'){
  strip(0,1,color(70,52,41));
  if(u<.074||u>.926)strip(0,1,color(112,76,45));
  else for(let i=0;i<4;i++){
   const row=i*.245, book=Math.floor(u*15+i*.93),n=hash(book*13+i*6),space=(u*15+i*.93)%1;
   if(space<.89&&n>.10){
    const rgb=[[94,124,107],[149,102,77],[179,155,105],[91,116,134],[132,126,91]][Math.floor(n*5)];
    strip(row+.06+n*.055,row+.217,color(...rgb));
    if(n>.43)strip(row+.164,row+.179,color(212,190,139));
   }
   strip(row+.218,row+.254,color(128,91,58));
  }
 }else if(o.kind==='sofa'){
  const edge=Math.sin(u*Math.PI),a=.06+(1-edge)*.17;
  strip(a,.79,color(95,125,116));strip(.42,.65,color(117,145,131));strip(.72,1,color(68,88,77));
  if(Math.abs(u-.51)<.022)strip(.26,.74,color(66,88,77));
 }else if(o.kind==='boxes'){
  const n=hash(Math.floor(u*3));strip(.13+n*.12,1,color(162,134,91));strip(.61,.64,color(116,90,62));
  if(u>.46&&u<.57)strip(.19,.62,color(202,176,128));
 }else{
  const a=.12+Math.abs(Math.sin(u*13))*.16;
  strip(a,1,color(60,68,60));strip(a+.16,a+.24,color(89,93,78));
 }

}
export function roofStrip(g,model,hit,x,w,top,k,shade){
 if(hit.cell.kind!=='wall')return;
 const b=model.bounds,roof=model.roof;
 const u=(hit.x-b.loX)/(b.hiX+1-b.loX);
 const end=hit.side===1&&(hit.cell.z===b.loZ||hit.cell.z===b.hiZ);
 const profile=(roof.kind==='gable'?(end?Math.max(0,1-Math.abs(u*2-1)):.17):roof.kind==='shed'?(end?.30+u*.62:.36):.54);
 const h=k*(.11+roof.rise*profile);
 const surface=g.createLinearGradient(0,top-h,0,top);
 surface.addColorStop(0,roof.kind==='low'?'#aababb':'#737e7c');surface.addColorStop(1,'#4b5554');
 g.fillStyle=surface;g.fillRect(x,top-h,w,h);
 for(let k=1;k<5;k++){g.fillStyle='#343d3c44';g.fillRect(x,top-h*k/5,w,1);}
 g.fillStyle='#a9a991';g.fillRect(x,top-3,w,5);
}
