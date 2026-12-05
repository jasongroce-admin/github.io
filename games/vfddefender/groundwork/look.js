// This optional Level 1 renderer is loaded only by the separate review page.
// The original game defines these globals. No update, geometry, or save
// function is replaced, and original sprite caches still serve all hit tests.
(() => {
  if(typeof drawBackground!=='function'||typeof drawSprite!=='function'||typeof ctx==='undefined')return;
  const script=document.currentScript;
  const asset=name=>new URL(name,script.src).href;
  const atlas=new Image(), backdrop=new Image();
  atlas.src=asset('cottage-set.webp');backdrop.src=asset('kennard-yard.webp');
  const original={background:drawBackground,sprite:drawSprite};
  let enabled=true;
  const valid=()=>{
    const level=baseLevels[currentLevel-1];
    return enabled&&gameState==='playing'&&currentLevel===1&&level?.name==='Cottage Front Fire 1'&&Number(timeOfDay||0)<=2;
  };
  const loaded=img=>img.complete&&img.naturalWidth>0;
  const ready=()=>loaded(atlas)&&loaded(backdrop);
  const rects={cottage:[15,159,663,477],oak:[682,49,560,615],engine:[17,801,663,353],shrubs:[691,880,544,218]};
  const keyMap={normalHouseWhiteCottage:'cottage',treeOakRealistic:'oak',engineLeft:'engine',engineRight:'engine',shrubCluster:'shrubs'};
  function timeTint(){
    const mode=Number(timeOfDay||0);
    return mode===1?'brightness(.84) sepia(.23) saturate(.96)':mode===2?'brightness(.54) saturate(.72) hue-rotate(9deg)':'';
  }
  drawBackground=function(){
    if(!valid()||!ready())return original.background.apply(this,arguments);
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const seam=Math.round(backdrop.naturalHeight*.754);
    // Align the meadow to the classic art's y=430 grass band, so the
    // original background props and foreground contact points stay grounded.
    ctx.drawImage(backdrop,0,0,backdrop.naturalWidth,seam,0,0,1200,430);
    ctx.drawImage(backdrop,0,seam,backdrop.naturalWidth,backdrop.naturalHeight-seam,0,430,1200,170);
    const mode=Number(timeOfDay||0);
    if(mode){ctx.fillStyle=mode===1?'rgba(117,55,31,.31)':'rgba(12,23,60,.58)';ctx.fillRect(0,0,1200,600);}
    ctx.restore();
  };
  drawSprite=function(key,x,y,w,h){
    const kind=keyMap[key],rect=Object.hasOwn(rects,kind)?rects[kind]:null;
    if(!valid()||!ready()||!rect)return original.sprite.apply(this,arguments);
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    // A low shadow sits behind the sprite; its extent is never collision data.
    if(w>90&&(kind==='cottage'||kind==='oak'||kind==='engine')){
      ctx.beginPath();
      ctx.ellipse(x+w*.62,y+h*.98,w*.54,Math.max(3,h*.035),.04,0,Math.PI*2);
      ctx.fillStyle='rgba(27,40,27,.29)';ctx.fill();
    }
    const tint=timeTint();
    if(tint)ctx.filter=(ctx.filter&&ctx.filter!=='none'?ctx.filter+' ':'')+tint;
    if(key==='engineRight'){ctx.translate(x+w,y);ctx.scale(-1,1);ctx.drawImage(atlas,...rect,0,0,w,h);}
    else ctx.drawImage(atlas,...rect,x,y,w,h);
    ctx.restore();
    if(kind==='engine'&&w>160){
      ctx.save();ctx.fillStyle='#ffedda';ctx.font=`900 ${Math.max(12,h*.19)}px Arial`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      const flipped=key==='engineRight';
      ctx.fillText('KVFD',x+w*(flipped?.32:.68),y+h*.62);
      ctx.restore();
    }
    return true;
  };
  if(typeof Particle==='function'){
    const previousDraw=Particle.prototype.draw;
    Particle.prototype.draw=function(){
      if(!valid()||!ready()||!['water','fire','smoke','spark'].includes(this.type))return previousDraw.apply(this,arguments);
      const type=this.type,smoke=type==='smoke',water=type==='water',spark=type==='spark';
      const min=smoke?.05:water?.34:.22;
      ctx.globalAlpha=Math.max(min,this.life/(smoke?180:spark?34:45))*(smoke?.78:1);
      ctx.fillStyle=this.color;
      const size=Math.max(1.5,this.size);
      let rx=size*.56,ry=size*.75,angle=0;
      if(water){rx=Math.max(1.8,size*.62);ry=Math.max(4,size*1.4);angle=Math.atan2(this.vy,this.vx)-Math.PI/2;}
      else if(smoke){rx=size*.62;ry=size*.53;angle=.14;}
      else if(spark){rx=size*.45;ry=size*.45;}
      ctx.beginPath();ctx.ellipse(this.x,this.y,rx,ry,angle,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;
    };
  }
  window.groundworkLook=Object.freeze({setEnabled(value){enabled=Boolean(value);}});
})();
