// Repeating material detail is baked once into small transparent canvases.
// A ray samples one column per face, so grain stays attached while walking.
const W=192,H=256;
const hash=n=>{const t=Math.sin(n*187.523+4.63)*36518.13;return t-Math.floor(t);};
const cache=new Map();
const seeds={plaster:17,wood:37,siding:71,foundation:97};
function bake(kind){
 const tex=document.createElement('canvas');tex.width=W;tex.height=H;
 const ctx=tex.getContext('2d'),img=ctx.createImageData(W,H),seed=seeds[kind];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const a=x/W,b=y/H,i=(y*W+x)*4;
  const fleck=hash(x*123.4+y*763.8+seed)-.5;
  const broad=Math.sin(a*Math.PI*2+b*6.14)*.35+Math.cos(a*Math.PI*6-b*7.21)*.25;
  let n=0;
  if(kind==='plaster')n=fleck*.52+broad*.27+Math.sin(a*Math.PI*14+b*36)*.12;
  else if(kind==='wood')n=Math.sin(a*Math.PI*38+Math.sin(b*13+a*5)*1.25)*.24+Math.sin(a*Math.PI*22+b*7)*.23+fleck*.22;
  else if(kind==='siding')n=Math.sin(b*42+a*8.21)*.21+Math.cos(a*Math.PI*6+b*17)*.31+fleck*.18;
  else n=(hash((x>>3)*72+(y>>2)*9+seed)-.5)*.45+fleck*.50+broad*.20;
  const dark=n<0;
  img.data[i]=dark?48:250;img.data[i+1]=dark?39:231;img.data[i+2]=dark?31:190;
  img.data[i+3]=Math.min(101,Math.abs(n)*(kind==='plaster'?52:kind==='siding'?64:85));
 }
 ctx.putImageData(img,0,0);
 if(kind==='siding'||kind==='wood'){
  ctx.lineCap='round';
  for(let i=0;i<85;i++){
   const a=hash(seed+i*3),b=hash(seed+i*3+1),c=hash(seed+i*3+2);
   ctx.strokeStyle=i%2?'#382b2224':'#f3dbb82a';ctx.lineWidth=.55+b*.78;ctx.beginPath();
   if(kind==='siding'){
    ctx.moveTo(a*W,b*H);ctx.quadraticCurveTo((a+.055)*W,b*H+(c-.5)*7,(a+.10+c*.16)*W,b*H+(c-.5)*4);
   }else{
    ctx.moveTo(a*W,b*H);ctx.quadraticCurveTo(a*W+(c-.5)*7,(b+.09)*H,a*W+(c-.5)*5,(b+.10+c*.17)*H);
   }
   ctx.stroke();
  }
 }
 return tex;
}
export function surfaceDetail(g,kind,coordinate,x,y,w,h){
 if(h<16)return;
 let tex=cache.get(kind);if(!tex){tex=bake(kind);cache.set(kind,tex);}
 const f=coordinate-Math.floor(coordinate),u=Math.min(W-1,Math.floor(f*W));
 g.drawImage(tex,u,0,1,H,x,y,w,h);
}
