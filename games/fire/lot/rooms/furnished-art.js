import {furnitureHeight} from './contents.js';
import {surfaceDetail} from './surface-detail.js';
const hash=n=>{const v=Math.sin(n*451.9+8.1)*6130.33;return v-Math.floor(v);};
const cloth=[[107,142,133],[98,128,119],[125,148,134]];
export function furnitureStrip(g,hit,x,w,mid,k,u,eye=1.56){
 const o=hit.cell.item,height=furnitureHeight(o,hit.cell),top=mid+k*(eye-height),h=k*height;
 const faceLight=hit.side?.98:.79;
 const char= Math.min(.92,Math.max(0,o.char||0));
 const tone=(a,f=1)=>`rgb(${a.map((v,i)=>Math.round(Math.max(0,Math.min(255,v*(1-char*(.69-i*.045))*faceLight*f)))).join(',')})`;
 const strip=(a,b,c)=>{g.fillStyle=c;g.fillRect(x,top+a*h,w,Math.max(.7,(b-a)*h));};
 const soft=(a,b,colors)=>{
  const c=g.createLinearGradient(0,top+a*h,0,top+b*h);
  colors.forEach(([pos,ink,amount])=>c.addColorStop(pos,tone(ink,amount)));strip(a,b,c);
 };
 if(o.fallen){
  const n=hash(Math.floor(u*19)+33),rise=.10+.16*Math.sin(u*12)*Math.sin(u*7)+n*.09;
  strip(rise,.98,tone([83,65,51]));
  strip(rise,rise+.087,tone([142,108,73]));
  strip(.49,.62,tone([132,98,67],.86));
  strip(.62,.654,tone([64,48,35],.83));
  if(n>.60){strip(.34,.46,tone([174,147,100]));strip(.446,.47,tone([74,57,40]));}
  surfaceDetail(g,'wood',u+.03,x,top+rise*h,w,h*(1-rise));
 }else if(o.kind==='bookshelf'){
  const wood=[139,98,64];
  strip(0,1,tone(wood,.53));
  if(!hit.side){
   soft(0,1,[[0,wood,1.19],[.56,wood,.91],[1,wood,.67]]);
   if(u>.08&&u<.94)strip(.046,.916,tone(wood,.88));
   surfaceDetail(g,'wood',u*.66,x,top,w,h);
   if(u>.08&&u<.087||u>.929&&u<.941)strip(.046,.916,tone(wood,.57));
  }else if(u<.075||u>.932){
   strip(0,1,tone(wood,1.04));
   if(u<.019||u>.984)strip(0,1,tone(wood,1.31));
   surfaceDetail(g,'wood',u*.77,x,top,w,h);
  }else for(let i=0;i<4;i++){
   const row=i*.245,book=Math.floor(u*13+i*.83),n=hash(book*19+i*7),space=(u*13+i*.83)%1;
   const start=row+.044+n*.082,foot=row+.208;
   const bookTones=[[102,138,117],[153,86,64],[181,154,99],[84,107,133],[150,125,84],[180,160,127],[111,84,103]];
   soft(row+.016,row+.232,[[0,[86,61,46],.71],[.55,[108,80,58],.76],[1,[60,45,34],.74]]);
   if(space<.88&&n>.13&&foot>start+.02){
    const rgb=bookTones[Math.floor(n*bookTones.length)];
    strip(start,foot,tone(rgb,.98+(space-.5)*.38));
    strip(start,start+.009,tone(rgb,1.46));
    if(space<.061)strip(start,foot,tone(rgb,.68));
    if(space>.17&&space<.78&&n>.26){
     strip(start+.035,start+.047,tone([221,194,146]));
     if(n>.61)strip(start+.056,start+.066,tone([213,190,159],.83));
    }
    if(n>.82&&space>.38)strip(start+.017,foot-.006,tone([209,194,165]));
    strip(foot-.009,foot,tone(rgb,.72));
   }
   strip(row+.211,row+.231,tone(wood,1.27));
   strip(row+.231,row+.254,tone(wood,.92));
   strip(row+.254,row+.262,tone(wood,.57));
  }
 }else if(o.kind==='sofa'){
  const rounded=Math.sin(u*Math.PI),edge=Math.min(u,1-u),a=.075+(1-rounded)*.19;
  const cushion=cloth[u<.5?0:1],piping=cloth[2],dim=.92+.12*rounded;
  soft(a,.65,[[0,piping,dim*1.12],[.31,cushion,dim],[.74,cushion,dim*.94],[1,cushion,dim*.72]]);
  strip(a+.031,a+.044,tone(piping,1.11));
  strip(.598,.649,tone(cushion,.55));
  soft(.65,.84,[[0,piping,dim],[.39,cushion,dim],[1,cushion,dim*.67]]);
  strip(.84,.92,tone(cushion,.62));
  if(edge<.115){
   soft(.32+.12*(1-rounded),.855,[[0,piping,1.14],[.40,cushion,1],[1,cushion,.66]]);
   strip(.58,.61,tone(piping,1));
  }
  if(Math.abs(u-.5)<.014)strip(.16,.83,tone(cushion,.55));
  if(edge>.08&&edge<.18)strip(.91,1,tone([63,48,39]));
 }else if(o.kind==='boxes'){
  const n=hash(Math.floor(u*3));strip(.115+n*.086,1,tone([160,129,90]));
  strip(.115+n*.086,.14+n*.086,tone([207,183,136],1.14));
  strip(.56,.614,tone([109,81,53],.72));strip(.615,.644,tone([207,176,126]));
  if(u>.46&&u<.57)strip(.19,.56,tone([209,188,151]));
  if(u>.61&&u<.784){strip(.69,.81,tone([211,195,158]));if(u<.744)strip(.725,.740,tone([75,65,48]));}
  if(Math.abs((u*3)%1-.015)<.026)strip(.115+n*.086,1,tone([117,92,65],.69));
 }else{
  const lobe=Math.abs(Math.sin(u*8.5)),a=.07+(1-lobe)*.27;
  soft(a,1,[[0,[103,113,103],1.15],[.25,[74,85,74],1],[.72,[66,70,64],.86],[1,[42,50,44],.84]]);
  if(u>.25&&u<.43)strip(a-.026,a+.058,tone([126,127,107]));
  if(lobe>.72)strip(a+.18,a+.24,tone([121,129,116],.82));
  if(hash(Math.floor(u*96))>.87)strip(a+.42,a+.48,tone([108,104,87],.79));
 }
}
