// World-space artwork inside the existing one-cell gameplay footprints.
// Unlike billboard facades a camera above furniture sees real seat and
// tabletop surfaces, leg openings, and the far lip disappear behind the near arm.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const oak=[158,106,68],walnut=[94,62,46],linen=[217,196,151],jade=[91,138,126];
const box=(x1,z1,x2,z2,lo,hi,palette,material='wood',rounded=0)=>({x1,z1,x2,z2,lo,hi,palette,material,rounded});
const turned=(x,z,a,b,lo,hi,palette,material)=>({...box(x-a,z-b,x+a,z+b,lo,hi,palette,material),ellipse:true});
const legs=(x1,z1,x2,z2,a,b,pad,d,m)=>[
 box(x1+pad,z1+pad,x1+pad+d,z1+pad+d,a,b,m),box(x2-pad-d,z1+pad,x2-pad,z1+pad+d,a,b,m),
 box(x1+pad,z2-pad-d,x1+pad+d,z2-pad,a,b,m),box(x2-pad-d,z2-pad-d,x2-pad,z2-pad,a,b,m)
];
const sofa=[
 ...legs(.045,.025,.91,.975,0,.16,.063,.055,walnut),
 box(.075,.045,.923,.954,.085,.267,[65,101,94],'cloth',.024),
 box(.042,.049,.257,.954,.21,.815,[68,114,107],'cloth',.043),
 box(.21,.147,.353,.48,.43,.85,[108,152,132],'upholstery',.088),
 box(.21,.514,.353,.847,.43,.855,[101,144,124],'upholstery',.088),
 box(.268,.147,.847,.486,.245,.427,jade,'upholstery',.041),
 box(.268,.514,.847,.854,.245,.429,[98,146,131],'upholstery',.041),
 box(.149,.038,.929,.163,.182,.610,[83,129,111],'upholstery',.075),
 box(.149,.842,.929,.968,.182,.610,[80,126,109],'upholstery',.075),
 box(.335,.245,.509,.427,.45,.716,[212,150,77],'pillow',.082),
 box(.340,.686,.529,.839,.452,.655,[169,100,86],'pillow',.076),
 box(.570,.043,.817,.174,.580,.638,[191,128,96],'throw',.025),
 box(.570,.022,.816,.075,.327,.606,[182,117,82],'throw',.018)
];
const table=[
 ...legs(.035,.092,.962,.90,0,.515,.11,.075,walnut),
 box(.12,.157,.88,.827,.36,.474,[120,76,51]),box(.044,.093,.964,.900,.474,.544,oak,'wood',.026),
 box(.259,.30,.485,.533,.545,.568,[84,127,112],'bound-book',.006),
 box(.308,.345,.501,.537,.568,.593,[154,79,57],'bound-book',.005),
 turned(.706,.696,.086,.077,.545,.553,[217,198,154],'porcelain'),
 turned(.706,.696,.052,.051,.551,.649,[209,193,151],'mug'),
 turned(.706,.696,.054,.053,.641,.652,[229,210,162],'rim'),
 box(.747,.673,.795,.696,.568,.627,[222,203,157],'cup-handle',.006)
];
const cabinet=[
 ...legs(.075,.118,.93,.881,0,.123,.085,.073,walnut),
 box(.063,.13,.923,.883,.099,1.545,[124,116,92],'wood'),
 box(.047,.110,.935,.895,1.533,1.616,[151,129,97],'wood',.012),
 box(.097,.869,.483,.908,.192,1.486,[88,113,97],'panel',.015),
 box(.513,.869,.897,.908,.192,1.486,[85,108,91],'panel',.015),
 turned(.448,.927,.020,.018,.807,.947,[173,140,78],'brass'),
 turned(.549,.927,.020,.018,.807,.947,[173,140,78],'brass'),
 turned(.448,.933,.032,.024,.935,.968,[213,174,103],'brass'),
 turned(.549,.933,.032,.024,.935,.968,[213,174,103],'brass')
];
const bed=[
 ...legs(.04,.039,.967,.955,0,.315,.048,.065,walnut),
 box(.057,.048,.953,.945,.13,.29,oak,'wood',.02),
 box(.069,.030,.939,.142,.22,.714,[150,105,70],'panel',.043),
 box(.073,.120,.934,.916,.264,.457,[223,207,171],'cloth',.027),
 box(.128,.153,.489,.356,.436,.615,linen,'pillow',.055),
 box(.526,.153,.874,.356,.434,.606,[207,195,160],'pillow',.050),
 box(.077,.366,.944,.938,.396,.502,[95,137,147],'quilt',.024),
 box(.074,.878,.942,.952,.283,.499,[83,124,139],'quilt',.015)
];
const shelf=[
 box(.065,.076,.931,.21,.055,1.888,[125,80,50]),box(.044,.086,.145,.878,.058,1.901,oak),
 box(.851,.086,.952,.878,.058,1.901,oak),box(.027,.065,.968,.894,1.848,1.92,[174,117,72],'wood',.012),
 box(.046,.102,.95,.88,.036,.143,oak),
];
const books=[[97,124,109],[144,85,69],[181,148,97],[92,115,144],[188,164,114],[141,108,82],[113,81,104]];
for(let i=0;i<4;i++){
 const start=.15+i*.423;
 if(i>0)shelf.push(box(.122,.158,.884,.864,start-.061,start+.01,[157,102,61]));
 // The book case texture gets a real recessed front plane. One mesh per
 // shelf, with narrower alternating spines painted in the face's UV.
 shelf.push(box(.154,.276,.841,.636,start+.006,start+.312,[129,93,65],'books'));
}
const models={sofa,table,cabinet,bed,bookshelf:shelf};
export const furnitureParts=kind=>models[kind]||null;

function range(p,d,a,b){
 if(Math.abs(d)<1e-9)return p>=a&&p<=b?[-Infinity,Infinity]:null;
 const n=(a-p)/d,f=(b-p)/d;return n<f?[n,f]:[f,n];
}
function ellipseRange(x,z,dx,dz,centerX,centerZ,rx,rz){
 const p=(x-centerX)/rx,q=(z-centerZ)/rz,u=dx/rx,v=dz/rz;
 const a=u*u+v*v,b=p*u+q*v,c=p*p+q*q-1,d=b*b-a*c;
 if(a<=1e-12||d<=0)return null;
 const root=Math.sqrt(d);return [(-b-root)/a,(-b+root)/a];
}
export function slicePart(part,cx,cz,px,pz,dx,dz){
 const xl=cx+part.x1,xr=cx+part.x2,zl=cz+part.z1,zr=cz+part.z2;
 const a=range(px,dx,xl,xr),b=range(pz,dz,zl,zr);
 if(!a||!b)return null;
 let n=Math.max(.23,a[0],b[0]),f=Math.min(a[1],b[1]),nx=0,nz=0;
 if(f<=n+1e-5)return null;
 const side=b[0]>a[0],r=Math.min(part.rounded||0,(xr-xl)*.48,(zr-zl)*.48);
 if(part.ellipse){
  const rx=(xr-xl)*.5,rz=(zr-zl)*.5,mx=xl+rx,mz=zl+rz,s=ellipseRange(px,pz,dx,dz,mx,mz,rx,rz);
  if(!s)return null;
  n=Math.max(n,s[0]);f=Math.min(f,s[1]);
  nx=(px+dx*n-mx)/(rx*rx);nz=(pz+dz*n-mz)/(rz*rz);
 }else if(r>.0005){
  // A rounded rectangle, split into two bars and four corner disks.
  // Only solve for the end's disk if the ray hits the cut-off corner;
  // the common straight-face path stays two slab intersections.
  const corner=t=>{
   const x=px+dx*t,z=pz+dz*t,mx=clamp(x,xl+r,xr-r),mz=clamp(z,zl+r,zr-r);
   return ((x-mx)**2+(z-mz)**2)>r*r+1e-10?[mx,mz]:null;
  };
  const head=corner(n),tail=corner(f);
  if(head){
   const s=ellipseRange(px,pz,dx,dz,head[0],head[1],r,r);
   if(!s)return null;
   n=Math.max(n,s[0]);nx=px+dx*n-head[0];nz=pz+dz*n-head[1];
  }
  if(tail){
   const s=ellipseRange(px,pz,dx,dz,tail[0],tail[1],r,r);
   if(!s)return null;
   f=Math.min(f,s[1]);
  }
 }
 if(f<=n+1e-5)return null;
 const local=side?(px+dx*n-xl)/(xr-xl):(pz+dz*n-zl)/(zr-zl);
 const norm=Math.hypot(nx,nz);
 const curvature=norm?{x:nx/norm,z:nz/norm}:null;
 return {part,n,f,side,curvature,u:clamp(local,0,1)};
}
const hash=n=>{const v=Math.sin(n*141.61+1.94)*13533.18;return v-Math.floor(v);};
const shades=new Map();
function tint(palette,shadow,amount,afire,wet){
 const shade=(amount*shadow*34+.5)|0,black=(afire*8+.5)|0,shine=(wet*4+.5)|0,tag=palette.join()+','+shade+','+black+','+shine;
 let ink=shades.get(tag);
 if(!ink){
  ink='rgb('+palette.map((v,i)=>clamp(Math.floor(v*(shade/34)*(1-black*(.074-i*.007))+shine*(1+i*.65)),0,255)).join(',')+')';
  if(shades.size>9000)shades.clear();
  shades.set(tag,ink);
 }
 return ink;
}
// Reuse tiny transparent finish maps. Their lighting remains attached
// to each world-aligned face, with no per-slice gradient allocation.
const finishes=new Map();
function finishTexture(kind){
 if(finishes.has(kind))return finishes.get(kind);
 const tex=document.createElement('canvas');tex.width=40;tex.height=96;
 const g=tex.getContext('2d'),pixels=g.createImageData(tex.width,tex.height);
 for(let y=0;y<tex.height;y++)for(let x=0;x<tex.width;x++){
  const u=x/(tex.width-1),v=y/(tex.height-1),i=4*(x+y*tex.width);
  const weave=((x+y)%2?-.21:.12)+Math.sin(x*1.1+y*.7)*.09;
  const grain=.19*Math.sin(u*64+Math.sin(v*9)*2.2)+.14*Math.sin(u*103-v*5)+.17*(hash(x*19+y*7)-.5);
  const lobe=Math.max(0,Math.sin(Math.PI*clamp((v+.09)/.83,0,1)));
  let cast=kind==='wood'?grain:(lobe*.59-v*.67+weave*.41);
  if(kind==='quilt'||kind==='throw')cast+=Math.sin(x*1.51+y*.11)*.085;
  const highlight=cast>0;
  pixels.data[i]=highlight?248:27;pixels.data[i+1]=highlight?228:38;pixels.data[i+2]=highlight?182:32;
  pixels.data[i+3]=Math.min(105,Math.round(Math.abs(cast)*(kind==='wood'?78:102)));
 }
 g.putImageData(pixels,0,0);finishes.set(kind,tex);return tex;
}
export function drawFurnitureVolume(g,hit,x,w,view,dx,dz){
 const o=hit.cell.item,parts=furnitureParts(o.kind);
 if(!parts||o.fallen||!view||!Number.isFinite(dx)||!Number.isFinite(dz))return false;
 const [fx,fz]=view.basis,forward=dx*fx+dz*fz;if(forward<=0)return false;
 const lens=view.focal/forward,art=[];
 for(const part of parts){
  const s=slicePart(part,hit.cell.x,hit.cell.z,view.x,view.z,dx,dz);
  if(s)art.push(s);
 }
 // Furniture rests below the eye. The platform's foreshortened cap
 // always goes behind the supported pieces, even where the platform's
 // near edge is closer along the horizontal ray.
 const level=p=>{
  if(o.kind==='table'&&p.lo>=.545)return 2;
  if(o.kind==='sofa'&&p.lo<.12)return -1;
  if(o.kind==='bed'&&p.hi<=.315)return -1;
  return 0;
 };
 art.sort((a,b)=>level(a.part)-level(b.part)||b.n-a.n);
 for(const {part,n,f,side,u,curvature} of art){
  const {eye,mid}=view,k=lens/n,depth=lens/f,edge=Math.min(u,1-u);
  const rounded=part.rounded,bevel=rounded*Math.pow(Math.max(0,1-edge/.28),1.85)*.83;
  const hi=part.hi-bevel,lo=part.lo+(part.material==='pillow'?bevel*.42:0);
  const top=mid+(eye-hi)*k,bottom=mid+(eye-lo)*k,farTop=mid+(eye-hi)*depth;
  if(bottom<-3||farTop>view.H+6)continue;
  const cloth=['cloth','upholstery','pillow','quilt','throw'].includes(part.material);
  const front=curvature
   ?.72+clamp((curvature.x*.46+curvature.z*.69+.78)*.31,0,.39):side?.99:.78;
  const falloff=clamp(1.055-n*.041,.62,1),light=front*falloff,grain=hash(Math.floor(u*143)+part.lo*18),trim=.89+Math.min(.14,edge*.72);
  const ink=(m=1,p=part.palette)=>tint(p,light,m*trim,o.char||0,o.wet||0);
  const strip=(a,b,m,p)=>{if(b<=a)return;g.fillStyle=ink(m,p);g.fillRect(x,a,w,Math.max(.72,b-a));};
  const h=bottom-top,band=(a,b,m,p)=>strip(top+h*a,top+h*b,m,p);
  if(top>farTop){
   strip(farTop,top+.5,1.32);
   const capH=top-farTop;
   if(part.material==='upholstery'||part.material==='pillow'||part.material==='wood'){
    if(capH>10&&typeof document!=='undefined'){
     const tex=finishTexture(part.material==='wood'?'wood':'fabric');
     g.drawImage(tex,Math.min(tex.width-1,u*tex.width|0),0,1,tex.height,x,farTop,w,capH);
    }
    strip(farTop+.18*capH,farTop+.53*capH,1.36+grain*.025);
    strip(top-.05*capH,top+.35,1.14);
   }else if(part.material==='rim'&&capH>1.5){
    // The fired clay lip is kept bright and the darker coffee sits
    // inset, so the tiny asset does not read as a solid peg.
    const inside=.11+Math.pow(Math.abs(u-.5)*2,2.8)*.40;
    if(inside<.42)strip(farTop+capH*inside,top-capH*inside,.78,[77,48,35]);
   }else if(part.material==='bound-book'&&capH>1.2){
    strip(farTop+capH*.23,farTop+capH*.32,1.41,[225,177,105]);
    if(edge>.13&&edge<.35)strip(farTop+capH*.45,farTop+capH*.59,1.32,[208,164,102]);
   }else if(['quilt','throw'].includes(part.material)){
    for(let i=1;i<4;i++){
     const q=farTop+capH*i*.25;
     strip(q,q+.85,(i%2?.98:1.39));
    }
   }
  }
  if(part.material==='books'&&side&&dz<0){
   const n=Math.floor(u*11),slot=u*11-n,d=hash(n*34+part.lo*72),p=books[Math.floor(d*books.length)];
   band(0,1,.67,[93,59,43]);
   if(slot<.91&&d>.11){
    const crown=.09+d*.27;
    band(crown,.985,slot<.075?.80:1.13,p);
    band(crown,crown+.035,1.36,p);
    if(slot>.20&&slot<.75){band(crown+.13,crown+.17,1.30,linen);if(d>.45)band(.74,.78,1.17,linen);}
    band(.935,.980,.71,p);
   }
   continue;
  }
  if(part.material==='cup-handle'){
   const arc=Math.sqrt(Math.max(0,1-(2*u-1)**2)),outside=.48;
   band(.50-outside*arc,.50-outside*arc+.15,1.31);
   band(.50+outside*arc-.14,.50+outside*arc,1.06);
   if(u<.13||u>.85)band(.345,.685,1.05);
   continue;
  }
  band(0,1,cloth?1.02:.96);
  if(part.material==='mug'||part.material==='porcelain'||part.material==='rim'){
   const gleam=curvature?.z??0;
   band(.06,.19,1.43,[231,220,187]);band(.27,.44,1.03+gleam*.11);
   if(part.material==='mug'){band(.58,.67,.84,[95,137,129]);band(.82,.95,.77);}
  }else if(part.material==='brass'){
   band(.04,.26,1.29,[216,173,96]);band(.69,.94,.68,[120,85,44]);
  }else if(part.material==='bound-book'){
   band(.126,.78,.95,[218,201,161]);
   if(h>4){band(.37,.40,.78,[193,173,128]);band(.58,.61,.78,[193,173,128]);}
   band(.864,1,.78);
  }else if(cloth){
   const welting=.045+bevel*.9;
   if(h>7&&typeof document!=='undefined'){
    const tex=finishTexture(part.material==='quilt'||part.material==='throw'?part.material:'fabric');
    g.drawImage(tex,Math.min(tex.width-1,u*tex.width|0),0,1,tex.height,x,top,w,h);
   }else if(h>3)band(.82,1,.76);
   band(welting,welting+.028,1.26);
   band(.885,.902,.75);
   if(u>.09&&u<.91&&h>12){
    if(edge<.145)band(.153,.79,.87);
    if(part.material==='pillow'&&edge>.26)band(.44,.49,1.08);
    if(part.material==='quilt'||part.material==='throw'){
     const seam=(u*5.4)%1;
     if(seam<.049)band(.07,.96,.80);
     if(seam>.08&&seam<.12)band(.08,.94,1.16);
     band(.669,.737,1.19,part.material==='throw'?[219,175,118]:[157,164,148]);
    }
   }
   // Scorch remains on the upholstery after the flames leave. Feather
   // between charcoal tint and unburned fabric; no HUD state dependency.
   if(o.char>.08&&h>10){
    const burnt=.22+Math.sin(u*11+part.lo*11)*.12+grain*.10,depth=.30+grain*.11;
    const profile=Math.max(0,1-Math.abs(u-.48)*1.55);
    g.fillStyle='rgba(24,21,18,'+Math.min(.72,(.19+o.char*.78)*profile)+')';
    g.fillRect(x,top+h*burnt,w,h*depth);
    g.fillStyle='rgba(100,67,43,'+Math.min(.38,o.char*profile*.5)+')';
    g.fillRect(x,top+h*(burnt+depth),w,h*.065);
   }
  }else if(part.material==='panel'){
   if(edge>.085){
    band(.082,.89,.69);band(.106,.853,1.11);
    band(.112,.142,1.24);band(.818,.855,.85);
   }
  }else if(part.material==='wood'){
   if(h>9&&typeof document!=='undefined'){
    const tex=finishTexture('wood');
    g.drawImage(tex,Math.min(tex.width-1,u*tex.width|0),0,1,tex.height,x,top,w,h);
   }
   if(h>3){band(0,.034,1.21);band(.034,.076,1.10);band(.911,1,.73);}
  }
 }
 return true;
}
