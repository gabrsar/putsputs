// Local studio surface. The score describes the hand, never owns pixels.
window.PutsAtelierPaint=(()=>{
 const {sin,cos,sqrt,abs,min,max,ceil,floor}=Math;
 const clamp=x=>max(0,min(1,x));
 function paperContext(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
 }
 // A height sample is shared by the pencil ground and every later coat.
 // Use a periodic tile so the weave stays registered as the eye moves.
 function ground(style,seed){
  const g=paperContext(256,256),img=g.createImageData(256,256);
  const teeth=new Int8Array(65536);
  const panel=style==='sfumato'||style==='panel';
  const wall=style==='fresco'||style==='secco';
  const stock=style==='dry'||style==='woodcut';
  const weave=panel||wall||stock?0:style==='impasto'?1:.72;
  const paper=style==='dry'?[220,192,149]:style==='woodcut'?[247,236,214]:
   wall?[230,219,197]:panel?[237,222,195]:[238,227,204];
  const freq=Math.PI/128;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const k=y*256+x;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const pore=(seed>>>24)/255-.5;
   const u=x*freq,v=y*freq;
   const warp=sin(u*58+.26*sin(5*v)+.14*sin(13*u));
   const weft=sin(v*52+.23*sin(4*u)+.2*sin(7*v));
   const crossed=sin(u*29+v*26);
   const thread=warp*(.48+.25*crossed)+weft*(.47-.27*crossed);
   const fibre=panel?sin(v*43+sin(u*2))*.13:stock?sin(u*53+sin(v*7))*.18:0;
   const value=thread*weave+fibre+pore*(wall||stock?1.8:panel?.65:1.12);
   teeth[k]=value*64;
   const light=value*(weave?6.5:4.8)+1.1*sin(4*u+cos(7*v));
   for(let c=0;c<3;c++)img.data[k*4+c]=paper[c]+light;
   img.data[k*4+3]=255;
  }
  g.putImageData(img,0,0);
  return {tile:g.canvas,teeth};
 }
 function surface(art,seed,prior){
  const {w,h,style}=art;
  const paper=paperContext(w,h);
  const {tile,teeth}=ground(style,seed);
  paper.fillStyle=paper.createPattern(tile,'repeat');paper.fillRect(0,0,w,h);
  if(prior&&style!=='woodcut'){
   // Sparse offset on the facing page. Transfer only two soft scuffs;
   // neither the finished sheet nor the proportions of the next one change.
   const tint=paperContext(24,24);
   tint.drawImage(prior,0,0,24,24);
   paper.save();paper.translate(w,0);paper.scale(-1,1);
   for(const [x,y,size] of [[.22,.81,.3],[.82,.24,.2]]){
    const r=min(w,h)*size;
    const stain=paper.createRadialGradient(w*x,h*y,0,w*x,h*y,r);
    const mark=paperContext(ceil(2*r),ceil(2*r));
    mark.translate(r-w*x,r-h*y);
    mark.drawImage(tint.canvas,0,0,w,h);
    mark.globalCompositeOperation='destination-in';
    stain.addColorStop(0,'#000');stain.addColorStop(1,'#0000');
    mark.fillStyle=stain;mark.fillRect(0,0,w,h);
    paper.globalAlpha=.105;
    paper.drawImage(mark.canvas,w*x-r,h*y-r);
   }
   paper.restore();
  }
  const washW=ceil(w/4),wash=new Uint8Array(washW*ceil(h/4));
  function protect(x,y,r){
   const left=max(0,floor((x-r)/4)),right=min(washW,ceil((x+r)/4));
   for(let row=max(0,floor((y-r)/4));row<min(ceil(h/4),ceil((y+r)/4));row++)
    wash.fill(1,row*washW+left,row*washW+right);
  }
  const isPainted=(x,y)=>!!wash[(y>>2)*washW+(x>>2)];
  const slow=style==='impasto'||style==='leaf',powder=style==='dry';
  const soft=style==='sfumato'||style==='glaze';
  const open=slow?18:powder?1.4:style==='tempera'||style==='fresco'?3.4:soft?8:6;
  const texture=slow?1:powder?1.2:soft?.34:style==='panel'?.46:.72;
  let image,pixels,wet,height;
  let left=w,right=0,top=h,bottom=0,lastX=-w,lastY=-h;
  const stats={pickup:0,smudges:0,reloads:0,prints:0};
  // At the first oil stroke the graphite and the first stain become the
  // permanent bed. One read per painting, no readback during the show.
  function begin(){
   if(image)return;
   image=paper.getImageData(0,0,w,h);pixels=image.data;
   if(style!=='woodcut'){
    wet=new Uint16Array(w*h);height=new Uint8Array(w*h);
   }
  }
  function dirty(x0,y0,x1,y1){
   left=min(left,x0);top=min(top,y0);right=max(right,x1);bottom=max(bottom,y1);
  }
  // Optical finish only. Store time, coverage and position across a ridge
  // independently of the pigment mobility used by the brush.
  const block=style==='woodcut';
  const gloss=block?.09:powder?.27:soft?.64:slow?1:.78;
  const duration=block?.66:powder?.52:slow?1:.88;
  let clock=0,force=0,fade=0,coat,active,backup,rgba,count=0;
  const lines=[];
  function contact(dt,accent,visibility){
   clock+=dt;
   force=clamp(accent);
   fade=visibility;
   while(lines.length&&clock-lines[0].at>=1.65)lines.shift();
  }
  function trace(path,g,fill=false){
   if(!fade)return;
   const shape=new Path2D();
   shape.addPath(path,g.getTransform());
   lines.push({shape,at:clock,width:g.lineWidth,alpha:g.globalAlpha,fill});
  }
  function showTraces(ctx,x,y,scale){
   if(!lines.length||!fade)return;
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
   ctx.strokeStyle=ctx.fillStyle='#241625';ctx.lineCap=ctx.lineJoin='round';
   for(const line of lines){
    ctx.globalAlpha=fade*(1-(clock-line.at)/1.65)**2*min(.12,line.alpha*.45);
    ctx.lineWidth=line.width*1.32;
    if(line.fill)ctx.fill(line.shape);else ctx.stroke(line.shape);
   }
   ctx.restore();
  }
  function deposit(i,coverage,ridge){
   if(!coat){
    coat=new Uint32Array(w*h);
    rgba=new Uint32Array(pixels.buffer);
    active=new Uint32Array(16384);
   }
   if(!coat[i]){
    if(count===active.length){
     const next=new Uint32Array(count*2);
     next.set(active);active=next;
    }
    active[count++]=i;
   }
   const load=1+floor(254*clamp(coverage)*(.68+.32*force));
   coat[i]=(floor(clock*64)&65535)|(load<<16)|(floor(255*clamp(ridge))<<24);
  }
  function flush(){
   // Temporarily light only the fresh pixels. Restore the dry bed immediately
   // after upload so sampling, mixing and future brushwork never see the light.
   if(count&&(!backup||backup.length<count))backup=new Uint32Array(active.length);
   const now=floor(clock*64),shine=gloss*fade;
   let live=0;
   for(let n=0;n<count;n++){
    const i=active[n],v=coat[i],j=i*4;
    const y=floor(i/w),x=i-y*w;
    dirty(x,y,x+1,y+1);
    const load=((v>>>16)&255)/255;
    const age=((now-v)&65535)/64;
    const t=age/(duration*(2+6*load));
    if(t>=1||!fade){coat[i]=0;continue}
    active[live]=i;backup[live++]=rgba[i];
    const wet=load*(1-t)*(1-t);
    const r=pixels[j],g=pixels[j+1],b=pixels[j+2],l=.26*r+.62*g+.12*b;
    const depth=wet*fade;
    // The reflection slides down one side of each bundle as it settles.
    const crest=max(0,1-abs((v>>>24)/255-.75+min(.23,age*.12))*2.6);
    const flash=shine*wet*max(0,1-t*1.9)*(.38+.62*max(0,1-age*1.7));
    const spec=flash*(.10+(1-l/255)*.16+.68*crest*crest);
    const gain=(1-.18*depth)*(1+.22*depth)*(1-spec);
    const absorption=.45+.26*max(0,1-t*2);
    const bias=-l*absorption*.53*depth*(1-.18*depth)*(1-spec);
    pixels[j]=r*gain+bias+255*spec;
    pixels[j+1]=g*gain+bias+250*spec;
    pixels[j+2]=b*gain+bias+231*spec;
   }
   count=live;
   if(right>left&&bottom>top)paper.putImageData(image,0,0,left,top,right-left,bottom-top);
   for(let n=0;n<count;n++)rgba[active[n]]=backup[n];
   left=w;right=0;top=h;bottom=0;
  }
  function sample(x,y){
   const k=(min(h-1,max(0,floor(y)))*w+min(w-1,max(0,floor(x))))*4;
   return [pixels[k],pixels[k+1],pixels[k+2]];
  }
  // Print a span of a registered matrix. Pressure can vary along a baren
  // pass, but it cannot ink the white paper beyond the cut.
  function print(x,y,L,D,c,pressure){
   const x0=max(0,Math.round(x-L*.5)),x1=min(w,Math.round(x+L*.5));
   const y0=max(0,Math.round(y-D*.5)),y1=min(h,Math.round(y+D*.5));
   dirty(x0,y0,x1,y1);stats.prints++;
   for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
    const j=(v*w+u)*4;
    const a=clamp(pressure+teeth[(v&255)*256+(u&255)]*.0015);
    if(fade)deposit(j/4,a,0);
    for(let k=0;k<3;k++)pixels[j+k]+=(c[k]-pixels[j+k])*a;
   }
  }
  // Fine brushes carry narrow fibres. Large brushes lay fewer, wider
  // bundles. Each brush size keeps its own pickup from the last stroke.
  const memory=new Map([3,5,7].map(n=>[n,new Float32Array(n*3)]));
  const pool=[];
  const sum=new Float32Array(35);
  function load(m){
   const tip=m.tip=pool.pop()||new Float32Array(21);
   m.bundles=m.D<5?7:m.D<14?5:3;
   const previous=memory.get(m.bundles);
   const trip=abs(m.x-lastX)+abs(m.y-lastY);
   const carry=m.clean?0:.23*clamp(1-trip/(90+m.L));
   if(!carry)stats.reloads++;
   for(let k=0;k<previous.length;k++)tip[k]=m.color[k%3]*(1-carry)+previous[k]*carry;
   m.steps=max(1,ceil(m.L/(m.precise?.52:max(2.6,m.D*.23))));
   m.part=0;
  }
  // The tangent coordinate partitions pixels into non-overlapping strips.
  // Read the old charge and incoming colour before exchanging either one.
  // Subdivision is tied to travel rather than the number of display frames.
  function paint(m,until,time){
   if(!m.tip)load(m);
   const {dx,dy,L,D,bend,tip,steps,bundles}=m;
   const previous=memory.get(bundles);
   const stop=until>=1?steps:floor(steps*until);
   const stamp=1+floor(time*64),life=64*open;
   const dry=m.dry??(powder?.64:m.glaze?.08:.19);
   const raised=m.relief?1:slow?.48:.12;
   const rough=texture*(.38+dry),power=m.alpha;
   const pickup=m.rub?.92:powder?.02:m.glaze?.09:m.clean?.035:.21;
   const travel=L/steps;
   const broad=D>10,feather=(broad?(soft?.51:.21):.083)*(m.spread??1);
   // The pixel covers a wider interval when projected diagonally across
   // the bristles. Filter both the edge coverage and unresolved fibres.
   const pixel=abs(dx)+abs(dy);
   const aa=.54*pixel;
   const spread=.15*sin(m.seed*17.31);
   const filter=2/(bundles*pixel*2.5);
   const ridge=sin(m.seed*51)*.068;
   const lean=.023*sin(m.seed*41),drift=.026*cos(m.seed*41);
   for(;m.part<stop;m.part++){
    const step=m.part,t=(step+.5)/steps;
    const center=(t-.5)*L,curve=bend*(2*t-1)**2;
    const X=m.x+center*dx-curve*dy,Y=m.y+center*dy+curve*dx;
    const R=D*(m.flat?.61:.69)+abs(bend)*2.1/steps+1.5;
    const rx=abs(dx)*(travel*.5+1)+abs(dy)*R,ry=abs(dy)*(travel*.5+1)+abs(dx)*R;
    const x0=max(0,floor(X-rx)),x1=min(w,ceil(X+rx)),y0=max(0,floor(Y-ry)),y1=min(h,ceil(Y+ry));
    dirty(x0,y0,x1,y1);
    sum.fill(0);
    const start=step*travel,finish=(step+1)*travel;
    const depletion=m.rub?.63:dry*.56;
    for(let y=y0;y<y1;y++){
     const py=y+.5-m.y;
     let along=(x0+.5-m.x)*dx+py*dy+L*.5;
     let across=py*dx-(x0+.5-m.x)*dy;
     for(let x=x0;x<x1;x++,along+=dx,across-=dy){
      if(along<start||along>=finish)continue;
      const u=along/L,v=2*u-1;
      // The heel has a flatter shoulder than the lifting tip. A few
      // bundles reach further than the rest, particularly at low charge.
      const arc=sqrt(1-v*v);
      const shape=m.flat?.466+.072*arc:.045+.51*arc*(1.15-.36*u);
      const radius=D*(broad?shape*(1+v*ridge):shape);
      const d=across-bend*v*v-(lean+(drift*v+ridge*.44)*(1-v*v))*D;
      if(abs(d)>radius+aa+.24)continue;
      const lane=max(-1,min(1,d/max(.001,radius)));
      // Uneven spacing breaks up the rows. Rounded peaks vanish into
      // their average as a bundle becomes narrower than the pixel.
      const unit=clamp((lane+1)*.5+spread*(1-lane*lane));
      const position=unit*bundles;
      const phase=position-floor(position);
      const lobe=4*phase*(1-phase);
      const grain=min(1,radius*filter)**2;
      const bristle=.53+grain*(lobe*lobe-.53);
      const centerBundle=max(0,min(bundles-1,position-.5));
      const bundle=floor(centerBundle),next=min(bundles-1,bundle+1);
      const mix=centerBundle-bundle,keep=1-mix;
      const k=bundle*3,neighbor=next*3,z=bundle*5,zNext=next*5;
      const idx=y*w+x,j=idx*4;
      const tooth=teeth[(y&255)*256+(x&255)]/72;
      const topography=height[idx]/255;
      const wetness=wet[idx]?clamp(1-(stamp-wet[idx])/life):0;
      const edge=clamp(min(2*radius,radius+aa-abs(d)+tooth*rough*.16)/(2*aa+feather*radius))*
       clamp(min((along+.6)/pixel,(L-along+.6)/pixel))*
       (broad?clamp(min(u*6.6,(1-u)*4.8)+bristle*.24):1);
      const a=clamp(power*edge*(1-u*depletion)*(1+rough*tooth*(.24-.14*topography)+
       (bristle-.53)*((broad?.23:.12)+dry*.22)))*(m.rub?.12+.88*wetness:1);
      if(a<=.001)continue;
      if(fade&&!m.rub&&!m.quiet){
       const relief=grain*(lobe*lobe-.53);
       deposit(idx,min(1,a*1.55),.56+.25*relief+.15*lane+.045*tooth);
      }
      const uptake=pickup*wetness*edge;
      const shade=texture*tooth*(2.1-1.4*topography)+
       raised*(bristle*10-4.8-lane*4.2+(lane<-.68?7:0));
      for(let i=0;i<3;i++){
       const old=pixels[j+i];
       sum[z+i]+=old*uptake*keep;sum[zNext+i]+=old*uptake*mix;
       const color=tip[k+i]+(tip[neighbor+i]-tip[k+i])*mix,diff=color-old;
       // Leave more of the lower tone on fresh, yielding pigment.
       pixels[j+i]=old+(diff*(1-uptake*.37)+shade)*a;
      }
      sum[z+3]+=uptake*keep;sum[z+4]+=edge*keep;
      sum[zNext+3]+=uptake*mix;sum[zNext+4]+=edge*mix;
      if(m.rub){
       height[idx]*=1-a*.58;
      }else height[idx]=min(255,height[idx]*(1-a*.33)+a*(m.glaze?4:15+raised*32));
      if(!m.rub||wetness>.14)wet[idx]=stamp;
     }
    }
    for(let i=0;i<bundles;i++){
     const k=i*3,z=i*5;
     const picked=sum[z+3],ratio=clamp(travel/(D*.36+2));
     const fraction=picked?min(.82,picked/max(.01,sum[z+4])*ratio*1.8):0;
     if(fraction>.001)stats.pickup++;
     for(let j=0;j<3;j++){
      let value=tip[k+j];
      if(fraction)value+=(sum[z+j]/picked-value)*fraction;
      // Clean paint behind the tip gradually feeds each bundle again.
      if(!m.rub)value+=(m.color[j]-value)*ratio*.38;
      tip[k+j]=previous[k+j]=value;
     }
    }
    lastX=X;lastY=Y;
   }
   if(until>=1){
    if(m.rub)stats.smudges++;
    if(pool.length<128)pool.push(tip);
    m.tip=null;
   }
  }
  return {paper,canvas:paper.canvas,ground:art.ground,protect,isPainted,contact,trace,showTraces,begin,paint,print,flush,sample,stats};
 }

function turnPage(ctx,width,height,oldSheet,t,reduced){
  const src=oldSheet.canvas;
  const scale=Math.min(width/src.width,height/src.height);
  const W=src.width*scale,H=src.height*scale;
  t=Math.max(0,Math.min(1,t));
  ctx.save();
  ctx.globalAlpha=1;
  // The entire new support is already drawn behind the old sheet.
  if(reduced)t=t>=.5?1:0;
  if(t===1){ctx.restore();return}
  const draw=sheet=>ctx.drawImage(sheet.canvas,0,0,W,H);
  ctx.translate((width-W)*.5,(height-H)*.5);
  if(t===0){draw(oldSheet);ctx.restore();return}
  // Distance from the lower right corner, measured perpendicular to the crease.
  const a=.82,b=Math.sqrt(1-a*a),nx=-a,ny=-b,D=a*W+b*H;
  const u=p=>a*(W-p[0])+b*(H-p[1]);
  const rect=[[0,0],[W,0],[W,H],[0,H]];
  function cut(poly,limit,keepHigh){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],dp=u(p)-limit,dq=u(q)-limit;
      const inside=keepHigh?dp>=0:dp<=0;
      if(inside)out.push(p);
      if((dp<0&&dq>0)||(dp>0&&dq<0)){
        const f=dp/(dp-dq);
        out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]);
      }
    }
    return out;
  }
  function path(poly){
    ctx.beginPath();
    if(!poly.length)return;
    ctx.moveTo(...poly[0]);
    for(let i=1;i<poly.length;i++)ctx.lineTo(...poly[i]);
    ctx.closePath();
  }
  // Ease only the travel. The bend retains a finite radius throughout.
  const e=t*t*(3-2*t),R=Math.min(W,H)*(.025+.045*Math.sin(Math.PI*e));
  const k=e*(D+Math.PI*R+Math.min(W,H)*.025);
  const q=s=>s<Math.PI*R?R*Math.sin(s/R):-(s-Math.PI*R);
  const offset=s=>s-q(s);
  // A soft cast shadow on the next sheet follows the lifted corner.
  ctx.save();
  // The shadow belongs to the physical spread. Without this clip a long
  // diagonal crosses the empty stage before the corner has even lifted.
  path(rect);ctx.clip();
  ctx.translate(W,H);
  ctx.rotate(Math.atan2(ny,nx));
  const shadow=ctx.createLinearGradient(k-R*2.2,0,k-R*.55,0);
  shadow.addColorStop(0,'rgba(35,24,18,0)');
  shadow.addColorStop(.24,'rgba(35,24,18,.21)');
  shadow.addColorStop(.55,'rgba(35,24,18,.12)');
  shadow.addColorStop(1,'rgba(35,24,18,0)');
  ctx.fillStyle=shadow;
  ctx.fillRect(k-R*2.2,-2*D,1.65*R,4*D);
  ctx.restore();
  const flat=cut(rect,k,true);
  if(flat.length){ctx.save();path(flat);ctx.clip();draw(oldSheet);ctx.restore()}
  // Approximate the cylindrical surface with short affine strips. The flat
  // reverse beyond the bend needs just one draw.
  const bendStart=Math.max(0,k-Math.PI*R);
  // Resolve the angle through which the visible paper has bent. At
  // either tip a tiny triangle needs only one or two texture samples.
  const arc=Math.min(k,D)-bendStart;
  const bands=Math.max(1,Math.ceil(14*arc/(Math.PI*R)));
  const bounds=[bendStart];
  for(let i=1;i<=bands;i++)bounds.push(bendStart+arc*i/bands);
  const ranges=[];
  if(bendStart>0)ranges.push([0,Math.min(bendStart,D)]);
  for(let i=0;i<bounds.length-1;i++){
    if(bounds[i+1]>bounds[i] && bounds[i]<D)ranges.push([bounds[i],Math.min(D,bounds[i+1])]);
  }
  // The reverse passes in front of both the stationary page and the bend.
  for(const [lo,hi] of ranges.reverse()){
    if(hi<=lo)continue;
    const poly=cut(cut(rect,lo,true),hi,false);
    if(poly.length<3)continue;
    const s0=k-lo,s1=k-hi,off0=offset(s0),off1=offset(s1);
    const slope=(off1-off0)/(hi-lo);
    const base=off0-slope*lo;
    // p' = p + n * (base + slope * u(p)).
    const m00=1+slope*nx*nx,m01=slope*nx*ny,m11=1+slope*ny*ny;
    const tx=nx*(base+slope*D),ty=ny*(base+slope*D);
    ctx.save();
    ctx.transform(m00,m01,m01,m11,tx,ty);
    path(poly);ctx.clip();
    const angle=Math.min(Math.PI,((s0+s1)*.5)/R);
    const back=angle>Math.PI/2;
    if(back){
      ctx.fillStyle='#e8dfcf';ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=.075;draw(oldSheet);ctx.globalAlpha=1;
    }else draw(oldSheet);
    const light=Math.sin(angle);
    ctx.fillStyle=back?'rgba(255,248,232,'+(.16*light)+')':'rgba(46,31,22,'+(.22*light)+')';
    ctx.fillRect(0,0,W,H);
    ctx.restore();
  }
  ctx.restore();
}
 return {surface,turnPage};
})();
