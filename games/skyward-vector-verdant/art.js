// Original Verdant terrain and sprites. Assets are bundled with the game.
const W=480, H=720, TILE=320, PAD=80, TAU=Math.PI*2;
const rand=(i,j=0,k=0)=>{const v=Math.sin(i*127.1+j*311.7+k*74.9)*43758.5453;return v-Math.floor(v);};
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const gradient=(c,x0,y0,x1,y1,...colors)=>{const g=c.createLinearGradient(x0,y0,x1,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;};
const ellipse=(c,x,y,a,b,fill,rot=0)=>{c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU);c.fillStyle=fill;c.fill();};
function polygon(c,pts,fill,r=0){
  c.beginPath();
  if(r){const prev=pts.at(-1),first=pts[0];c.moveTo((prev[0]+first[0])/2,(prev[1]+first[1])/2);pts.forEach(([x,y],i)=>{const b=pts[(i+1)%pts.length];c.arcTo(x,y,(x+b[0])/2,(y+b[1])/2,r);});}
  else pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();c.fillStyle=fill;c.fill();
}
const edges=(y)=>[276+Math.sin(y*.005+2)*93+Math.sin(y*.011)*24,43+Math.sin(y*.006+1)*10];
function band(c,oy,h,left,right,fill){
  const a=[],b=[];for(let y=-8;y<=h+8;y+=4){const [x,w]=edges(oy+y);a.push([x-w+left,y]);b.push([x+w+right,y]);}
  polygon(c,[...a,...b.reverse()],fill);
}
function pine(c,x,y,s,variant){
  c.save();c.translate(x,y);c.scale(s,s);
  polygon(c,[[-7,8],[0,-4],[12,-1],[39,18],[50,33],[31,31]],'rgba(28,46,26,.23)',3);
  ellipse(c,4,6,13,6,'#303f25',.28);
  const dark=variant>.78?'#526038':'#324e32', light=variant>.78?'#aba663':'#80915a';
  for(let i=0;i<3;i++){
    const h=i*7,r=15-i*3.7,g=gradient(c,-r,-h,r,-h,light,'#567145',dark);
    polygon(c,[[-r,1-h],[-r*.60,-4-h],[-5,-8-h],[0,-14-h],[6,-7-h],[r*.61,-3-h],[r,0-h],[r*.53,4-h],[-r*.43,5-h]],g,2.7);
  }
  c.restore();
}
function stone(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  polygon(c,[[-8,3],[9,-5],[28,4],[44,18],[26,19],[-10,13]],'rgba(33,47,29,.22)',4);
  polygon(c,[[-12,5],[-9,-8],[2,-15],[16,-13],[23,-4],[18,8],[4,13]],'#89785a',4);
  polygon(c,[[-12,4],[-9,-8],[2,-15],[16,-13],[18,-7],[7,-1],[-1,7]],gradient(c,0,-15,10,7,'#ded2a0','#ab9a70'),3);
  polygon(c,[[18,-7],[23,-4],[18,8],[4,13],[-1,7],[7,-1]],'#91805e',3);c.restore();
}
function createTerrain(index,wide=false,biome='forest'){
  const half=wide?1420:W/2,worldLeft=W/2-half,width=half*2, density=wide?5:1;
  const tile=cv(width,TILE),ext=cv(width,TILE+PAD*2),c=ext.getContext('2d'),oy=index*TILE-PAD,h=ext.height;
  c.translate(-worldLeft,0);
  const colors=biome==='desert'?['#b3794e','#c89061','#956343']:biome==='glacier'?['#93adba','#c6dde2','#849fae']:['#728b49','#8c9955','#597641'];
  c.fillStyle=gradient(c,worldLeft,0,width+worldLeft,0,...colors);c.fillRect(worldLeft,0,width,h);
  for(let b=index-2;b<=index+2;b++) {
    for(let i=0;i<32*density;i++){
      const x=worldLeft+rand(b,i,1)*width,y=b*TILE+rand(b,i,2)*TILE-oy,a=15+rand(b,i,3)*65;
      const g=c.createRadialGradient(x,y,0,x,y,a);g.addColorStop(0,i%5===0?'rgba(230,205,119,.33)':i%3===0?'rgba(151,178,83,.33)':'rgba(40,78,35,.28)');g.addColorStop(1,'rgba(100,125,70,0)');
      c.fillStyle=g;c.fillRect(x-a,y-a,2*a,2*a);
    }
  }
  band(c,oy,h,-15,19,'#a89866');
  band(c,oy,h,-10,13,'#c0af76');
  band(c,oy,h,-3,5,'#879c86');
  band(c,oy,h,1,-1,gradient(c,80,0,405,0,'#617e78','#557e7c','#335f66'));
  band(c,oy,h,8,-9,'rgba(36,81,91,.36)');
  for(let b=index-2;b<=index+2;b++){
    for(let i=0;i<26;i++){
      const wy=b*TILE+rand(b,i,11)*TILE,y=wy-oy,[x,w]=edges(wy),u=x+(rand(b,i,12)-.5)*w*1.5;
      c.beginPath();c.moveTo(u-9,y+1);c.quadraticCurveTo(u,y-2,u+6,y+.5);c.strokeStyle=i%3?'rgba(163,192,171,.21)':'rgba(201,218,179,.38)';c.lineWidth=1;c.stroke();
    }
    for(let i=0;i<370*density;i++){
      const x=worldLeft+rand(b,i,13)*width,wy=b*TILE+rand(b,i,14)*TILE,y=wy-oy,[rx,rw]=edges(wy);
      if(y<0||y>h||Math.abs(x-rx)<rw+8)continue;
      if(i%5===0)ellipse(c,x,y,5,2,'rgba(56,77,36,.20)',-.21);
      if(i%31===0) ellipse(c,x+1,y-2,1.25,.85,'rgba(232,208,124,.47)');
      c.beginPath();c.moveTo(x-1,y+2);c.quadraticCurveTo(x-1,y-2,x+2,y-4);c.moveTo(x+1,y+2);c.lineTo(x+4,y-2);
      c.strokeStyle=i%4===0?'rgba(213,200,114,.31)':'rgba(46,78,34,.34)';c.lineWidth=.85;c.stroke();
    }
  }
  const props=[];
  for(let b=index-2;b<=index+2;b++)for(let i=0;i<58*density;i++){
    const wy=b*TILE+rand(b,i,18)*TILE,y=wy-oy,x=worldLeft+rand(b,i,17)*width,[rx,rw]=edges(wy);
    if(y<-65||y>h+55||Math.abs(x-rx)<rw+15)continue;
    if(i%4!==0&&((x>100&&x<360)&&rand(b,i,21)>.29))continue; // keep the flight corridor readable
    props.push({x,y,s:.48+rand(b,i,19)*.66,v:rand(b,i,20),rock:i%4===0});
  }
  props.sort((a,b)=>a.y-b.y).forEach(({x,y,s,v,rock})=>rock?stone(c,x,y,s):biome==='desert'?stone(c,x,y,s*.85):pine(c,x,y,s,v));
  tile.getContext('2d').drawImage(ext,0,PAD,width,TILE,0,0,width,TILE);return tile;
}
function metal(c,points,a,b,d,r=6){
  polygon(c,points,gradient(c,-57,-37,65,53,a,b,d),r);
}
function fighter(c,kind){
  const player=kind==='player', red=kind==='swoop';
  if(!player)c.rotate(Math.PI);
  const lit=player?'#f1eddb':red?'#edab77':'#e5ac66', mid=player?'#abb9af':red?'#c97445':'#b77739', sha=player?'#5c7070':'#694c38';
  polygon(c,[[0,-58],[-13,-35],[-20,-17],[-53,21],[-55,38],[-24,34],[-17,46],[17,46],[24,34],[55,38],[53,21],[20,-17],[13,-35]],'#324144',5.3);
  metal(c,[[0,-59],[-13,-37],[-20,-15],[-51,19],[-52,33],[-25,28],[-15,42],[15,42],[25,28],[52,33],[51,19],[20,-15],[13,-37]],lit,mid,sha);
  metal(c,[[-50,30],[-46,22],[-20,6],[-29,28]],player?'#7ac8cc':'#fad89d',player?'#369aab':'#df9852',player?'#30646c':'#976041',2);
  metal(c,[[50,30],[46,22],[20,6],[29,28]],player?'#67bcc4':'#ebb57e',player?'#3e8f9b':'#c8834d','#564a39',2);
  for(const a of [-1,1]){
    const x=a*21;
    polygon(c,[[x-8,9],[x-7,-7],[x+5,-10],[x+9,6],[x+10,38],[x-8,42]],gradient(c,x-9,0,x+10,0,'#586667','#acb0a2','#475350'),4);
    ellipse(c,x+1,38,9,4,'#283334');ellipse(c,x+1,39,5.5,2,player?'#80d5dc':'#d6904d');
  }
  metal(c,[[0,-56],[-10,-34],[-13,11],[-10,29],[0,42],[10,29],[13,11],[10,-34]],lit,mid,'#647470',7);
  polygon(c,[[0,-34],[-7,-25],[-9,-6],[-4,9],[5,7],[8,-7],[6,-26]],gradient(c,-8,-30,8,5,'#8cbbc2','#375a69','#1b383f'),4);
  polygon(c,[[-4,-27],[-6,-14],[2,-21],[5,-26]],'#9dc3c5',2);
}
const oct=(r,y=0)=>Array.from({length:8},(_,i)=>[Math.sin((i+.5)*TAU/8)*r,y+Math.cos((i+.5)*TAU/8)*r]);
function reactor(c,kind){
  const boss=kind==='boss';
  polygon(c,oct(53,7),'#403e35',5);
  metal(c,oct(53,0),'#b7b398','#78776a','#56564e',7);
  metal(c,oct(boss?42:34,-2),'#66685c','#55594f','#333e39',5);
  for(let i=0;i<(boss?8:4);i++){
    c.save();c.rotate(i*TAU/(boss?8:4));
    metal(c,[[-13,-42],[13,-42],[10,-27],[-10,-27]],'#ead18b','#c1a25c','#8a703c',3);
    ellipse(c,-8,-39,1.1,1.2,'#5e5947');ellipse(c,8,-39,1.1,1.2,'#5e5947');c.restore();
  }
  if(boss){
    polygon(c,oct(22,1),'#302d25',4);polygon(c,oct(17,-2),'#e6a44d',4);
    ellipse(c,-2,-2,9,9,'#ffdb77');ellipse(c,-4,-5,3,3,'#fff1aa');
  }else{
    metal(c,oct(21,-3),'#bcb69a','#777b69','#454d43',3);
    for(const x of kind==='battery'?[-9,9]:[0]){
      polygon(c,[[x-5,-5],[x+5,-5],[x+5,27],[x-5,27]],gradient(c,x-5,0,x+5,0,'#b9bcaa','#666e63','#414a43'),3);
      ellipse(c,x,27,4.6,2.2,'#29332e');
    }
    ellipse(c,-2,-9,5,3,'#d8a54b');
  }
}
function campaignSprite(c,kind){
  const frost=['drone','tender','sentry','relay'].includes(kind);
  const top=frost?'#e2f1f3':'#efc97c',mid=frost?'#82aab9':'#ad7543',dark=frost?'#344d62':'#563929';
  const light=frost?'#b2f5ff':'#f9ae54';
  const plate=(pts,r=5)=>metal(c,pts,top,mid,dark,r);
  if(kind==='skimmer'){
    polygon(c,[[0,51],[-52,-4],[-44,-28],[-16,-21],[0,-43],[16,-21],[44,-28],[52,-4]],dark,8);
    plate([[0,46],[-47,-5],[-42,-23],[-15,-14],[0,-40],[15,-14],[42,-23],[47,-5]]);
    for(const x of [-26,26]){ellipse(c,x,-17,8,11,'#503030');ellipse(c,x,-23,5,4,light);}
    plate([[0,37],[-11,9],[-10,-17],[0,-29],[10,-17],[11,9]]);
    ellipse(c,0,3,5,14,'#2a5360');
  }else if(kind==='tender'||kind==='drone'){
    const small=kind==='drone';
    for(const x of [-37,37]){
      polygon(c,[[x-13,-27],[x+13,-27],[x+17,21],[x-17,21]],dark,6);
      plate([[x-12,-23],[x+12,-23],[x+15,14],[x-15,14]],6);
      ellipse(c,x,-21,7,4,light);
      if(!small){ellipse(c,x,7,9,9,'#233b4b');ellipse(c,x,7,3,3,'#ffe1a1');}
    }
    plate([[-26,-34],[26,-34],[34,-3],[21,34],[0,small?41:49],[-21,34],[-34,-3]],10);
    polygon(c,[[0,31],[-12,4],[-10,-9],[10,-9],[12,4]],'#244b62',3);
    ellipse(c,0,-13,small?6:9,5,light);
  }else if(kind==='convoy'){
    for(const x of [-31,31]){
      polygon(c,[[x-12,-47],[x+12,-47],[x+13,46],[x-13,46]],'#3f372b',6);
      for(let y=-37;y<=37;y+=10)polygon(c,[[x-10,y],[x+10,y],[x+9,y+4],[x-9,y+4]],'#72624a',1.5);
    }
    plate([[-28,-47],[26,-47],[32,-22],[31,32],[19,46],[-21,46],[-32,33],[-32,-24]],7);
    plate([[-18,-27],[18,-27],[22,13],[13,28],[-15,28],[-21,13]]);
    polygon(c,[[-6,-9],[6,-9],[7,43],[-7,43]],'#574638',2);ellipse(c,0,-9,12,9,light);
  }else if(kind==='sentry'||kind==='gate'||kind==='relay'){
    const big=kind!=='sentry';
    polygon(c,oct(big?57:53,5),dark,5);plate(oct(big?55:50));
    plate(oct(big?40:32,-2));polygon(c,oct(22),dark,3);
    for(const x of [-30,30]){
      plate([[x-10,-38],[x+10,-38],[x+7,27],[x-7,27]],4);
      for(const y of [-19,1,19])ellipse(c,x,y,5,3,light);
    }
    ellipse(c,0,0,big?17:11,big?17:11,'#cc762e');ellipse(c,-3,-3,big?10:6,big?10:6,'#ffd379');
    if(big)for(const y of [-42,42]){plate([[-20,y-8],[20,y-8],[25,y+8],[-25,y+8]],3);ellipse(c,0,y,7,3,light);}
  }
}
const campaignNames=['skimmer','convoy','tender','drone','sentry','gate','relay'];
const names=['player','scout','swoop','interceptor','disc','turret','battery','bunker','boss'];
const atlasRects={
  player:[31,128,387,387],scout:[486,174,284,320],swoop:[874,162,306,345],
  interceptor:[874,162,306,345],turret:[81,762,270,308],
  battery:[421,726,348,360],bunker:[421,726,348,360],boss:[814,702,424,405],
};
const imageAsset=(name)=>new Promise(resolve=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);
  img.src=new URL('./assets/'+name,import.meta.url).href;
});
const span=524, seam=48;
// Extract an overhead river reach; align the ends of the channel before
// feathering the join. The crop is drawn once, not once per animation frame.
function paintedReach(image){
  const w=W*2,h=(span+seam)*2,tile=cv(w,h),c=tile.getContext('2d');
  c.imageSmoothingQuality='high';
  const sw=820,sh=896;
  for(let y=0;y<h;y+=2){
    const u=y/h, q=Math.max(0,Math.min(1,(u-.47)/.39));
    const sx=106*(1-q*q*(3-2*q));
    c.drawImage(image,sx,u*sh,sw,sh*2/h,0,y,w,2);
  }
  const alpha=c.createLinearGradient(0,0,0,seam*2);
  alpha.addColorStop(0,'transparent');alpha.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-in';c.fillStyle=alpha;c.fillRect(0,0,w,h);
  return tile;
}
// One authored panorama across the entire field of view. The ground is
// sampled at a constant world scale, not expanded separately on either side.
const panoramaWidth=1760, panoramaOverlap=52, panoramaEdge=32;
function paintedPanorama(image, startRiver=0.526, endRiver=0.453){
  const h=Math.round(panoramaWidth*image.height/image.width),w=panoramaWidth;
  const tile=cv(w,h),c=tile.getContext('2d'),bend=(startRiver-endRiver)*w;
  c.imageSmoothingQuality='high';
  for(let y=0;y<h;y++){
    const u=y/(h-1),shift=bend*(u*u*(3-2*u)),sy=y*image.height/h;
    c.drawImage(image,0,sy,image.width,image.height/h,shift,y,w,1);
  }
  const topFade=c.createLinearGradient(0,0,0,panoramaOverlap);
  topFade.addColorStop(0,'transparent');topFade.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-in';c.fillStyle=topFade;c.fillRect(0,0,w,h);
  const side=c.createLinearGradient(0,0,w,0);
  const fade=panoramaEdge+Math.abs(bend);
  side.addColorStop(0,'transparent');side.addColorStop(fade/w,'#000');
  side.addColorStop(1-fade/w,'#000');side.addColorStop(1,'transparent');
  c.fillStyle=side;c.fillRect(0,0,w,h);
  return tile;
}
function imageSprite(image,[x,y,w,h],rotate=false){
  const edge=Math.max(w,h),sprite=cv(edge,edge),c=sprite.getContext('2d');
  c.translate(edge/2,edge/2);if(rotate)c.rotate(Math.PI);
  c.drawImage(image,x,y,w,h,-w/2,-h/2,w,h);
  const shadow=cv(edge,edge),s=shadow.getContext('2d');
  s.drawImage(sprite,0,0);s.globalCompositeOperation='source-in';
  s.fillStyle='#27322a';s.fillRect(0,0,edge,edge);
  return {image:sprite,shadow};
}
export class ArtLibrary{
  constructor(){
    this.sprites=new Map();
    this.tiles=new Map();
    for(const name of [...names,...campaignNames]){
      const image=cv(128,128),c=image.getContext('2d');c.translate(64,64);
      if(campaignNames.includes(name))campaignSprite(c,name);
      else if(['boss','turret','battery','bunker'].includes(name))reactor(c,name);else if(name==='disc'){ellipse(c,0,0,42,41,'#77644b');ellipse(c,-3,-4,34,32,'#b6a080');ellipse(c,0,-3,14,13,'#5d7c88');}else fighter(c,name);
      const shadow=cv(128,128),s=shadow.getContext('2d');s.drawImage(image,0,0);s.globalCompositeOperation='source-in';s.fillStyle='#283826';s.fillRect(0,0,128,128);
      this.sprites.set(name,{image,shadow});
    }
    this.reach=null;this.panoramas=new Map();
    const scenery=[
      ['forest','river-valley-wide.webp',.526,.453],
      ['desert','copper-canyon.webp',.522,.461],
      ['glacier','frostline-pass.webp',.519,.445],
    ];
    this.ready=Promise.all([
      imageAsset('flight-atlas.webp').then(atlas=>{
        if(atlas)for(const [name,rect] of Object.entries(atlasRects))this.sprites.set(name,imageSprite(atlas,rect,name==='turret'||name==='battery'));
      }),
      imageAsset('river-valley.webp').then(river=>{if(river)this.reach=paintedReach(river);}),
      ...scenery.map(async([biome,file,top,bottom])=>{
        const img=await imageAsset(file);if(img)this.panoramas.set(biome,paintedPanorama(img,top,bottom));
      }),
    ]);
  }
  sprite(c,name,x,y,width,{angle=0,alpha=1,shadow=false}={}){
    const a=this.sprites.get(name);if(!a)return false;
    const size=width*(name==='player'?1.06:name==='boss'?1.08:1);
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
    if(shadow)c.transform(1,.13,.17,.85,0,0);
    c.drawImage(shadow?a.shadow:a.image,-size/2,-size/2,size,size);
    c.restore();return true;
  }
  drawTerrain(c,biome,scroll,view){
    const top=view?.top??0,bottom=view?.bottom??H,left=view?.left??0,right=view?.right??W;
    c.fillStyle=biome==='desert'?'#a86e4a':biome==='glacier'?'#8da4af':'#546b3c';c.fillRect(left-1,top-1,right-left+2,bottom-top+2);
    const wide=left<-1||right>W+1, picture=this.panoramas.get(biome);
    const pictureLeft=(W-panoramaWidth)/2;
    const drawGround=()=>{
      const keyMode=wide?'w':'n',first=Math.floor((top-scroll)/TILE);
      for(let i=first;i*TILE+scroll<bottom;i++){
        const key=biome+keyMode+i;
        if(!this.tiles.has(key)){this.tiles.set(key,createTerrain(i,wide,biome));if(this.tiles.size>12)this.tiles.delete(this.tiles.keys().next().value);}
        const tile=this.tiles.get(key);
        c.drawImage(tile,(W-tile.width)/2,Math.floor(i*TILE+scroll),tile.width,TILE+1);
      }
    };
    if(picture){
      if(left<pictureLeft+panoramaEdge+100||right>pictureLeft+panoramaWidth-panoramaEdge-100)drawGround();
      const length=picture.height-panoramaOverlap,first=Math.floor((top-scroll)/length)-1;
      for(let i=first;i*length+scroll<bottom;i++)
        c.drawImage(picture,pictureLeft,i*length+scroll);
      return true;
    }
    drawGround();
    if(this.reach&&!wide&&biome==='forest'){
      const first=Math.floor((top-scroll)/span)-1;
      for(let i=first;i*span+scroll<bottom;i++)c.drawImage(this.reach,0,i*span+scroll,W,span+seam);
    }
    return true;
  }
}
