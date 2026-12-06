// Original procedural fabric for turnout gear. The height/angle UVs on the
// articulated legs let a few seams and folds move with the cloth itself.
const cache=new Map(),W=240,H=384;
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const speck=(x,y)=>((Math.imul(x+229,1597334677)^Math.imul(y+103,3812015801))>>>8)%251/250;
export function clothShade(u,v){
 const a=u*Math.PI*2, signed=Math.abs(Math.sin(a/2)), side=Math.abs(Math.cos(a));
 const ridge=(k,w,drop)=>Math.exp(-(((v-k)/w)**2))*drop;
 // Mostly smooth twill, with loose gathering only near fly, knee, cuffs.
 const fly=ridge(.140+Math.sin(a+1)*.026,.012,5)*Math.pow(1-signed,2);
 const knee=ridge(.508+Math.sin(a*2+.4)*.037,.014,7);
 const under=ridge(.620+Math.sin(a-1)*.035,.019,-8);
 const ankle=ridge(.885+Math.cos(a*2)*.026,.017,-8);
 const modeling=4*Math.sin(a*3+v*6)+2.6*Math.sin(a*6-v*14)+4*Math.cos(v*7.6+.9);
 const seam=side<.033?-8:side<.057?4:0;
 return fly+knee+under+ankle+modeling+seam;
}
export function twill(shade){
 const key=Math.max(0,Math.min(12,Math.round((shade-.62)*24)));
 if(cache.has(key))return cache.get(key);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const g=cv.getContext('2d'),pixels=g.createImageData(W,H),light=.62+key/24;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const f=clothShade(x/W,y/H), weave=(x%4===0?2:-.2)+(y%3===0?1.8:-.1)+(speck(x,y)-.5)*6;
  const dust=(speck(x>>5,y>>5)-.5)*5.5;
  const i=(y*W+x)*4;
  pixels.data[i]=byte(169*light+f+weave+dust);
  pixels.data[i+1]=byte(143*light+f+weave+dust);
  pixels.data[i+2]=byte(106*light+f*.83+weave*.7+dust);
  pixels.data[i+3]=255;
 }
 g.putImageData(pixels,0,0);cache.set(key,cv);return cv;
}
