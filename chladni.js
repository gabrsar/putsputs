// A listener and a persistent bed of sand per shader instance. The analysis
// follows spectral ridges, not separated instrument stems.
const Chladni = (() => {
 const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
 const smooth=(dt,tau)=>-Math.expm1(-dt/tau);
 const distance=(a,b)=>Math.abs(Math.log2(a/b));
 function listener(){
  const floor=new Float32Array(64),history=new Float32Array(64),bands=new Float32Array(64);
  let hz=0,lock=0,mode=-1,age=0,gap=0,challenger=0,hold=0,register=0;
  const state={hz:0,level:0,attack:0,low:0,high:0,lowHz:0,highHz:0};
  function update(a,choice,tune,dt,separate=false){
   const detail=a.detailMagnitude?.length||a.sandMagnitude;
   const bins=a.detailMagnitude||a.spectrum;
   const step=(a.detailMagnitude?a.detailBinHz:a.binHz)||24000/(bins?.length||1024);
   const peaks=[];
   let tuned;
   bands.fill(0);
   const end=Math.min((bins?.length||0)-1,Math.ceil(12000/step));
   for(let i=1;i<end;i++){
    const v=bins[i],l=bins[i-1],r=bins[i+1];
    if(v<(detail ? .00006 : .065)||l>=v||r>v)continue;
    const f=(i+clamp(.5*(l-r)/(l+r-2*v),-.5,.5))*step;
    if(f<32)continue;
    const b=clamp(Math.floor(7*Math.log2(f/32)),0,63);
    const level=clamp(detail?Math.log1p(v*1200)/5.2:(v-.06)*1.2);
    bands[b]=Math.max(bands[b],level);
    if(level<=.035)continue;
    const peak={f,b,level,score:level};
    peaks.push(peak);
    // A manual lock must survive a mix with more than 32 louder peaks.
    const target=tune||lock||hz;
    if(choice===2&&Math.abs(f-target)<=Math.max(step*.8,target*.028)&&(!tuned||level>tuned.level))tuned=peak;
   }
   const rise=smooth(dt,.09),drift=smooth(dt,1.6);
   // Bound comparisons even for dense broadband input.
   peaks.sort((a,b)=>b.level-a.level);
   peaks.length=Math.min(32,peaks.length);
   for(const p of peaks){
    const contrast=p.level/(.18+floor[p.b]);
    const established=Math.min(1,history[p.b]/(.04+.55*p.level));
    const novelty=clamp((p.level-floor[p.b])/.55)*established;
    p.score=.6*p.level+.24*Math.min(1.8,contrast)+.15*established+.23*novelty;
    if(p.f>2400)p.score*=.62;
    for(const q of peaks){
     if(q.f>=p.f)continue;
     const n=Math.round(p.f/q.f);
     if(n>=2&&n<=6&&Math.abs(p.f-q.f*n)<Math.max(.7*step,p.f*.014)&&q.level>.48*p.level){
      p.score*=.68;break;
     }
    }
   }
   for(let i=0;i<64;i++){
    history[i]+=rise*(bands[i]-history[i]);
    floor[i]+=drift*(bands[i]-floor[i]);
   }
   if(choice!==mode){mode=choice;lock=0;age=gap=hold=0;register=hz;state.tune=0;}
   let best,near,current;
   let nearest=Infinity;
   for(const p of peaks){
    const d=hz?distance(p.f,hz):Infinity;
    const score=p.score*(choice===1&&register?Math.exp(-.8*distance(p.f,register)):1);
    if(!best||score>best.rank){best=p;p.rank=score;}
    if(d<nearest){near=p;nearest=d;}
   }
   age+=dt;
   if(choice===2){
    // Zero captures the line already in focus. Explicit Hz always wins.
    if(tune>0)lock=tune;
    else if(state.tune>0)lock=best?.f||0;
    else if(!lock)lock=hz||best?.f||0;
    state.tune=tune;
    const inRange=p=>Math.abs(p.f-lock)<=Math.max(step*.8,lock*.028);
    current=tuned&&inRange(tuned)?tuned:peaks.find(inRange);
    hz=lock;
   }else{
    const same=near&&Math.abs(near.f-hz)<=Math.max(.8*step,.035*hz);
    gap=same?0:gap+dt;
    if(same)current=near;
    if(!hz&&best)current=best;
    else if(!same&&best){
     hold=0;
     // Follow a change of note promptly, but bridge a brief masking event.
     if(nearest<.53&&near.score>.55*best.score)current=near;
     else if(gap>(choice===1?.38:.14))current=best;
    }else if(choice===0&&best&&best!==near&&age>.75&&best.score>near.score+.08){
     if(!challenger||distance(challenger,best.f)>.17)hold=0;
     challenger=best.f;hold+=dt;
     if(hold>=.22){current=best;age=0;hold=0;}
    }else hold=0;
    if(current){
     if(!same&&nearest>=.53)age=0;
     hz=same&&current===near?hz+(near.f-hz)*smooth(dt,.06):current.f;
     register=register?register+(hz-register)*smooth(dt,.42):hz;
     gap=0;
    }
   }
   // In the ensemble a single sustained tone excites just one plate.
   // The two liquids instead show the full bass and treble responses.
   let low,high;
   for(const p of peaks){
    if(separate&&current&&distance(p.f,hz)<.14)continue;
    if(p.f<245&&(!low||p.score>low.score))low=p;
    if(p.f>=245&&(!high||p.score>high.score))high=p;
   }
   const level=current?.level||0;
   state.attack=Math.max(0,level-state.level,choice===2?0:.65*(a.rhythm?.onset||0));
   state.level=level;state.hz=hz;
   state.low=low?.level||0;state.high=high?.level||0;
   if(low)state.lowHz=low.f;
   if(high)state.highHz=high.f;
   return state;
  }
  return {update,state};
 }

 // Each pair is a standing-wave basis on a virtual square plate. We use
 // octaves to cover the musical range rather than claim a calibrated plate.
 const modes=[[3,1],[4,1],[5,2],[5,3],[6,1],[7,2],[7,4],[8,3],[9,4],[10,3],[11,6],[12,5]];
 function resonance(hz,tension){
  return clamp(Math.round(2*Math.log2(hz/55)-1.6*(tension-.24)),0,modes.length-1);
 }
 const width=1024,height=832,grainStride=6;
 function bed(w,h,x0,y0,count,seed){
  const stride=w/4+1,rows=h/4+1;
  const fine=new Float32Array(stride*rows);
  const field=new Float32Array(stride*rows),fx=new Float32Array(field.length),fy=new Float32Array(field.length);
  const pos=new Float32Array(count*5);
  // Local xyz, radius and planar velocity. Vertical motion is integrated independently
  // of sliding over the plate so each impact can launch and settle a grain.
  const grains=new Float32Array(count*grainStride),vertical=new Float32Array(count);
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let i=0;i<pos.length;i+=5){
   pos[i]=w*(.017+.966*random());pos[i+1]=h*(.017+.966*random());
   grains[i/5*grainStride+3]=.000385+.00073*random()**2;
   pos[i+4]=(random()-.5)*(1+random()**4*12)*h/512;
  }
  // A scattered set of reference sites gives each new mode coverage even
  // after many notes sharing the same diagonal nodes. The remaining grains
  // follow the local force alone and can stay behind when the mode changes.
  const guided=Math.floor(count*.72)*5;
  const sites=new Float32Array(guided/5*4);
  for(let i=0,j=0;i<guided;i+=5,j+=4){
   sites[j]=pos[i];sites[j+1]=pos[i+1];
  }
  function sample(grid,x,y){
   const u=x*.25,v=y*.25,ix=u|0,iy=v|0;
   const k=ix+iy*stride,b=k+stride,l=u-ix,t=v-iy;
   return (grid[k]*(1-l)+grid[k+1]*l)*(1-t)+(grid[b]*(1-l)+grid[b+1]*l)*t;
  }
  let key,energy=0,kick=0,phase=0,index=2,note=null,flying=false,modeAge=1;
  function build(model,scale,tension,harmony){
   const [m,n]=modes[index];
   // Precompute a local first-order displacement to the nearest node.
   // It is shared by all grains until the selected resonance changes.
   for(let j=0,k=0;j<rows;j++)for(let i=0;i<stride;i++,k++){
    let x=(4*i-w*.5)*4.1/(scale*h),y=(4*j-h*.5)*4.1/(scale*h);
    if(model&1){
     const sector=Math.atan2(y,x)*4/Math.PI;
     const a=Math.abs(sector-Math.round(sector))*Math.PI/4;
     const r=Math.hypot(x,y);x=r*Math.cos(a)+.24;y=r*Math.sin(a)+.56;
    }
    if(model&2){const s=1.62/(1+.21*(x*x+y*y));x*=s;y*=s;}
    const u=x+.105*tension*Math.sin(3*y),v=y+.105*tension*Math.sin(3*x);
    field[k]=Math.cos(m*u)*Math.cos(n*v)-Math.cos(m*v)*Math.cos(n*u)
      +harmony*(Math.cos(3*u)*Math.cos(8*v)-Math.cos(3*v)*Math.cos(8*u));
   }
   for(let j=0,k=0;j<rows;j++)for(let i=0;i<stride;i++,k++){
    const dx=field[k+(i<stride-1?1:0)]-field[k-(i?1:0)];
    const dy=field[k+(j<rows-1?stride:0)]-field[k-(j?stride:0)];
    const norm=dx*dx+dy*dy;
    // Keep weak slopes near crossings effective, but limit each projection
    // to three grid cells so it cannot skip a nearby nodal branch.
    const cap=Math.min(180,12/Math.sqrt(.0001+norm));
    const step=clamp(-8*field[k]/(.0001+norm),-cap,cap);
    fx[k]=step*dx;fy[k]=step*dy;
   }
   // Project sites only when a resonance changes. These are destinations,
   // never positions: guided and free grains share inertia and impacts.
   for(let j=0;j<sites.length;j+=4){
    let x=sites[j],y=sites[j+1];
    for(let n=0;n<12;n++){
     const dx=sample(fx,x,y),dy=sample(fy,x,y);
     x=clamp(x+dx,1,w-2);y=clamp(y+dy,1,h-2);
     if(dx*dx+dy*dy<.04)break;
    }
    sites[j+2]=x;sites[j+3]=y;
   }
  }
  // The overlap is an envelope, not an audio-frequency oscillator sampled
  // at video rate. Each new attack starts from the current mixed field.
  const active=new Float32Array(field.length),ax=new Float32Array(field.length),ay=new Float32Array(field.length);
  const residue=new Float32Array(field.length),adhesion=new Float32Array(field.length);
  const falling=new Uint8Array(count);
  const activity={edge:0,x:0,y:0,side:0};
  const edges=new Float32Array(32),along=new Float32Array(32);
  let elapsed=0,ring=0,flex=0,flightCount=0;
  for(let k=0;k<adhesion.length;k++)adhesion[k]=.15+.85*random()**2;
  function blend(dt){
   if(modeAge>.48)return;
   const k=modeAge+dt>.48?1:smooth(dt,.062);
   for(let i=0;i<active.length;i++){
    active[i]+=(field[i]-active[i])*k;
    ax[i]+=(fx[i]-ax[i])*k;
    ay[i]+=(fy[i]-ay[i])*k;
   }
  }
  function move(dt,force,drive,burst,quiet){
   flying=false;
   const scale=h/512,drag=Math.exp(-dt*32),gravity=6.4;
   const rim=.484*h;
   modeAge+=dt;
   const releaseAge=modeAge*7;
   const decay=Math.exp(-dt*1.65);
   for(let e=0;e<edges.length;e++)edges[e]*=decay;
   // Bounded peak acceleration in g. Displacement response rolls off with
   // frequency, leaving the local mode shape to govern loss of contact.
   const gamma=drive*ring;
   for(let i=0;i<pos.length;i+=5){
    const particle=i/5,gi=particle*grainStride,j=particle*4;
    const x=pos[i],y=pos[i+1],vx=pos[i+2],vy=pos[i+3];
    let z=grains[gi+2],vz=vertical[particle];
    if(falling[particle]){
     // After clearing the lip no force, sampling or rim clamp applies.
     pos[i]+=vx*dt;pos[i+1]+=vy*dt;
     z+=dt*(vz-.5*gravity*dt);
     vertical[particle]=vz-gravity*dt;
     grains[gi+2]=z;
     if(z<(y0?-1.11:-.54)){
      falling[particle]=0;flightCount--;
      const a=random()*Math.PI*2,r=.08+.36*random();
      pos[i]=h*(.5+r*Math.cos(a));pos[i+1]=h*(.5+r*Math.sin(a));
      pos[i+2]=pos[i+3]=vertical[particle]=grains[gi+2]=0;
     }
     flying=true;
     continue;
    }
    const air=z>.000001||vz>0;
    const mobility=clamp((.00117-grains[gi+3])*1350);
    let ux=vx,uy=vy;
    if(!air){
     const dx=sample(ax,x,y),dy=sample(ay,x,y);
     const amplitude=Math.min(1,1.35*Math.abs(sample(active,x,y)));
     const accel=gamma*(.19+amplitude)+burst*1.2;
     const agitation=quiet?0:clamp((accel-.78)*.29);
     const release=clamp(releaseAge+mobility*.55+amplitude*.45-.5);
     const bias=.72*release;
     const tx=i<guided?dx+(sites[j+2]-x-dx)*bias:dx;
     const ty=i<guided?dy+(sites[j+3]-y-dy)*bias:dy;
     const distance=Math.sqrt(.01+tx*tx+ty*ty);
     const friction=Math.max(0,1-Math.abs(pos[i+4])/distance);
     const speed=force*release*friction*(6.5+6*mobility)/Math.sqrt(1+distance*distance/(225*scale*scale));
     ux=vx*drag+tx*speed*(1-drag);
     uy=vy*drag+ty*speed*(1-drag);
     if(agitation>0&&random()<dt*(4+24*agitation)*Math.min(1,agitation*9)){
      vz=(.073+(.16+.22*random())*agitation)*(.76+.32*mobility);
      const scatter=(12+111*agitation)*scale;
      ux+=(random()-.5)*scatter;uy+=(random()-.5)*scatter;
     }
    }
    if(air||vz>0){
     z+=dt*(vz-.5*gravity*dt);
     vz-=gravity*dt;
    }
    let nx=x+ux*dt,ny=y+uy*dt;
    const ex=nx-w*.5,ey=ny-h*.5;
    if(z<.000001){
     if(vz<-.25){ux*=.7;uy*=.7;}
     z=vz=0;
    }else flying=true;
    if(Math.abs(ex)>rim||Math.abs(ey)>rim){
     const horizontal=Math.abs(ex)>Math.abs(ey);
     const sign=Math.sign(horizontal?ex:ey);
     const e=(horizontal?0:2)+(sign>0?1:0);
     const outward=sign*(horizontal?ux:uy);
     // Only rare energetic crossings clear the rolled rim. Keep the faster
     // grains on their ballistic path past the actual outer edge at .5.
     if(!quiet&&flightCount<count*.0015&&z>.001&&outward>h*.047&&random()<.22*(drive+burst)){
      falling[particle]=1;flightCount++;
      const normalSpeed=Math.max(outward,h*.135);
      if(horizontal)ux=sign*normalSpeed;else uy=sign*normalSpeed;
      vz=Math.max(vz,.009*gravity*h/normalSpeed);
      const tangent=clamp((horizontal?ey:ex)/h,-.48,.48);
      const bin=e*8+Math.floor((tangent+.5)*8);
      edges[bin]+=1;
      along[bin]+=(tangent-along[bin])/edges[bin];
      flying=true;
     }else{
      if(Math.abs(ex)>rim){nx=w*.5+Math.sign(ex)*rim;ux*=-.24;}
      if(Math.abs(ey)>rim){ny=h*.5+Math.sign(ey)*rim;uy*=-.24;}
     }
    }
    grains[gi+2]=z;vertical[particle]=vz;
    pos[i]=nx;pos[i+1]=ny;pos[i+2]=ux;pos[i+3]=uy;
   }
   let best=0;
   for(let e=1;e<edges.length;e++)if(edges[e]>edges[best])best=e;
   const side=best>>3,boundary=side%2?.492:-.492;
   activity.edge=edges[best];activity.side=side;
   activity.x=side<2?boundary:along[best];activity.y=side<2?along[best]:boundary;
  }
  function advance(options,hz,level,attack,dt,speed,quiet){
   const {model,escala,tensao,harmonia}=options;
   if(hz&&level>.035){
    const pitch=12*Math.log2(hz/55);
    // Leave a dead band for vibrato. Adjacent notes within a resonance
    // change the interference term without swapping the whole plate.
    if(note===null||Math.abs(pitch-note)>.76)note=Math.round(pitch);
    index=resonance(55*2**(note/12),tensao);
   }
   // Liquid vessels need only the audio envelope and phase, never a grain bed.
   const liquid=y0!==0&&options.Palco===2;
   const signature=[index,note,model&3,escala,tensao,harmonia,liquid].join('/');
   const init=!key,change=key!==signature;
   key=signature;
   if(change&&!liquid){
    const detune=note===null?0:clamp(note/6-index,-.5,.5);
    build(model,escala,tensao,harmonia*(1+1.25*detune));
    // Start with a settled print, also when the player opens in silence.
    if(init){
     active.set(field);ax.set(fx);ay.set(fy);
     for(let i=0;i<16;i++)move(.035,1,0,0,true);
    }
    else modeAge=0;
   }
   energy+=(level-energy)*smooth(dt,level>energy?.025:.18);
   kick=Math.max(kick*Math.exp(-dt/.09),quiet?0:attack);
   if(change&&!init)energy=Math.max(energy,.58);
   if(!change&&!flying&&energy<.002&&kick<.002){flex=0;return false;}
   phase+=dt*speed*(energy+kick);
   if(liquid)return false;
   const steps=Math.max(1,Math.ceil(dt/.017));
   // Let the last airborne grains land without retriggering on the release tail.
   const drive=energy<.002?0:Math.min(1,Math.sqrt(energy*1.45));
   const omega=2*Math.PI*(hz||110),omega2=omega*omega;
   const response=5.3*6.4/(omega2+(2*Math.PI*32)**2);
   ring=response*omega2/6.4;
   flex=quiet?0:clamp(.46*drive+1.12*kick);
   elapsed=dt;
   for(let s=0;s<steps;s++){
    blend(dt/steps);
    move(dt/steps,Math.min(1.25,(drive+.42*kick)*speed),drive,kick,quiet||!drive);
   }
   return true;
  }
  function paint(pixels){
   // Both layers are deposited by the same moving grains. The nodal field
   // only applies force, so a new resonance cannot paint empty space.
   fine.fill(0);
   // Free upper-right portion of the R8 atlas. A separate deposition history
   // survives a cleared line, without changing the instantaneous relief.
   const shadowX=y0?768:512,shadowY=x0?160:0;
   const memoryX=y0?(x0?674:512):512,memoryY=y0?400:256;
   for(let y=shadowY;y<shadowY+h/2;y++)pixels.fill(0,y*width+shadowX,y*width+shadowX+w/2);
   const density=255*(stride-1)*(rows-1)/(count*6);
   for(let y=y0;y<y0+h;y++)pixels.fill(0,y*width+x0,y*width+x0+w);
   for(let i=0;i<pos.length;i+=5){
    const x=pos[i],y=pos[i+1],ix=x|0,iy=y|0,u=x-ix,t=y-iy;
    const gi=i/5*grainStride;
    grains[gi]=(x-w*.5)/h;grains[gi+1]=y/h-.5;
    grains[gi+4]=pos[i+2]/h;grains[gi+5]=pos[i+3]/h;
    if(falling[i/5])continue;
    const z=grains[gi+2];
    if(z>.0004){
     // Project the airborne grain away from the key light. Its penumbra
     // gets wider and dimmer with increasing separation from the surface.
     const sx=(x+z*h*1.35)*.5,sy=(y-z*h*1.5)*.5;
     if(sx>0&&sy>0&&sx<w/2-1&&sy<h/2-1){
      const a=sx|0,b=sy|0,u=sx-a,v=sy-b,k=(shadowY+b)*width+shadowX+a;
      const strength=118/(1+z*160);
      pixels[k]+=strength*(1-u)*(1-v);pixels[k+1]+=strength*u*(1-v);
      pixels[k+width]+=strength*(1-u)*v;pixels[k+width+1]+=strength*u*v;
     }
    }
    const contact=Math.max(0,1-z*320);
    if(!contact)continue;
    const cx=ix>>2,cy=iy>>2,a=cy*stride+cx,d=a+stride;
    const l=x*.25-cx,r=y*.25-cy,amount=density*contact;
    fine[a]+=amount*(1-l)*(1-r);fine[a+1]+=amount*l*(1-r);
    fine[d]+=amount*(1-l)*r;fine[d+1]+=amount*l*r;
    const k=(iy+y0)*width+ix+x0,b=k+width;
    const mass=(66+(i%7)*6)*contact;
    pixels[k]+=mass*(1-u)*(1-t);pixels[k+1]+=mass*u*(1-t);
    pixels[b]+=mass*(1-u)*t;pixels[b+1]+=mass*u*t;
   }
   // The lower-resolution height field lives beside the two side plates.
   const fineX=x0?721:640,fineY=y0?641:512;
   const pickup=smooth(elapsed,.18);
   for(let j=0,k=0;j<rows;j++){
    let at=(memoryY+j)*width+memoryX;
    for(let i=0;i<stride;i++,k++,at++){
     fine[k]=Math.min(255,fine[k]);
     const stick=adhesion[k],agitation=Math.min(1,Math.abs(active[k])*energy+kick);
     const loss=elapsed*agitation*(.32+2.6*(1-stick));
     residue[k]=clamp(residue[k]*(1-loss)+pickup*fine[k]*stick*.48,0,stick*155);
     pixels[at]=residue[k];
     pixels[at+stride]=128+active[k]*61;
    }
   }
   for(let y=0;y<rows;y++)pixels.set(fine.subarray(y*stride,(y+1)*stride),(fineY+y)*width+fineX);
  }
  return {advance,paint,grains,activity,get flex(){return flex;},ridge:(x,y)=>findRidge(fine,stride,rows,x,y),get phase(){return phase;},get energy(){return energy;},get kick(){return kick;}};
 }
 // Search the settled dust, not the ideal mode. A crossing or a well
 // populated ridge is a more interesting close-up than an empty cell.
 function findRidge(fine,stride,rows,x,y){
  const scale=rows-1,cx=(stride-1)*.5,cy=scale*.5;
  const u=cx+x*scale,v=cy+y*scale,r=Math.ceil(.16*scale);
  let best=-Infinity,point=[x,y];
  for(let j=Math.max(1,Math.floor(v-r));j<=Math.min(rows-2,v+r);j++){
   for(let i=Math.max(1,Math.floor(u-r));i<=Math.min(stride-2,u+r);i++){
    const k=j*stride+i;
    const radius2=(i-cx)**2+(j-cy)**2;
    if(radius2<(.102*scale)**2||radius2>(.378*scale)**2)continue;
    const weight=fine[k]+.26*(fine[k-1]+fine[k+1]+fine[k-stride]+fine[k+stride]);
    const score=weight-185*((i-u)**2+(j-v)**2)/(r*r);
    if(score>best){best=score;point=[(i-cx)/scale,(j-cy)/scale];}
   }
  }
  // Principal axis of the sand in a small window around the crossing.
  const px=Math.round(cx+point[0]*scale),py=Math.round(cy+point[1]*scale);
  const extent=Math.round(.064*scale);
  let xx=0,xy=0,yy=0;
  for(let j=-extent;j<=extent;j++)for(let i=-extent;i<=extent;i++){
   const weight=fine[(py+j)*stride+px+i]*Math.max(0,1-(i*i+j*j)/(extent*extent));
   xx+=weight*i*i;xy+=weight*i*j;yy+=weight*j*j;
  }
  point[2]=.5*Math.atan2(2*xy,xx-yy);
  return point;
 }

 // Smooth acceleration, constant travel, then the same braking profile.
 function carriage(t){
  const ramp=.3,u=Math.min(t,1-t);
  const v=u/ramp;
  const distance=u<ramp?ramp*v*v*v*(1-.5*v):u-.5*ramp;
  return t<.5?distance/(1-ramp):1-distance/(1-ramp);
 }

 // As on the VFD, meter activity over a phrase, avoid repeating a subject
 // and give the eye a full view between pairs of detail shots.
 function director(){
  const view=new Float32Array(4),lens=new Float32Array(4),drives=new Float32Array(3);
  let key,shot,age,duration,subject,previous,travel,anchor,from,focus,goal,scan;
  const seen=new Int32Array(3),optics=new Float32Array(4),aim=new Float32Array(2);
  let yawStart,wideYaw,rail,insert;
  function reset(id,macro){
   key=id;shot=macro?1:0;age=duration=travel=scan=0;previous=-1;
   subject=macro?0:-1;anchor=focus=null;from=null;
   yawStart=0;wideYaw=-.18;insert=null;
   optics.set([1.52,0,0,0]);
   view.set([0,0,1,0]);lens.set([0,0,1,0]);drives.fill(0);seen.fill(-10);
  }
  function choose(stage,macro){
   if(!macro&&shot%3===0)return -1;
   if(!stage||macro)return 0;
   let best=-Infinity,id=0;
   for(let i=0;i<3;i++){
    if(drives[i]<.022)continue;
    const score=drives[i]-(i===previous?1.4:0)-(shot-seen[i]<=3?.72:0)+.08*Math.cos(shot*2.37+i*4.);
    if(score>best){best=score;id=i;}
   }
   return id;
  }
  function update(a,options,dt,levels,beds,playing){
   const stage=options.Palco,mode=a.reducedMotion?0:options.Camera??1;
   const macro=mode===2,ratio=options.aspect||1,portrait=ratio<1;
   const id=[stage,mode,portrait,a.seed].join('/');
   const fresh=id!==key;
   if(fresh){reset(id,macro);if(stage)wideYaw=portrait?-.095:-.18;}
   if(!mode||(!playing&&!fresh&&!from&&!macro))return;
   if(!playing&&!from)dt=0;
   const r=a.rhythm||{};
   if(playing){
    for(let i=0;i<3;i++)drives[i]+=(levels[4*i]-drives[i])*smooth(dt,.68);
    age+=dt;
    if(!duration||age<.45){
     const bar=r.confidence>.4&&r.bpm>0?240/r.bpm:0;
     const length=(options.Duracao??11)*(1.17-.26*Math.min(1,Math.max(...drives)*1.45));
     duration=clamp(bar?Math.round(length/bar)*bar:length,4,26);
    }
    const lead=r.confidence>.4?r.nextBeatIn:null;
    const onBeat=lead!=null&&lead>.12&&lead<=.38;
    const accent=Math.max(r.onset||0,r.beatPulse||0)>.33||Math.abs(r.energyTrend||0)>.22;
    if(age>=4&&(age>=duration-.4&&onBeat||age>=duration*.93&&accent||age>=duration+.6)){
     from=[...view,...lens,...optics];
     yawStart=view[3];
     if(subject>=0)previous=subject;
     shot++;subject=choose(stage,macro);
     // Commit to a region for the whole shot. Follow where grains have
     // actually crossed, not a noisy single-grain position.
     insert=null;
     const event=beds[subject]?.activity;
     const slot=macro?shot%5:shot%9;
     // Descend outside the rim to show the driver. Keep Macro devoted
     // to the bed, and avoid crossing between adjacent instruments.
     if(!stage&&!macro&&slot===1)insert={speaker:true};
     if(event?.edge>.45&&slot===(macro?3:5)){
      const normal=[-Math.PI/2,Math.PI/2,0,Math.PI][event.side];
      const turn=normal-yawStart;
      insert={x:event.x,y:event.y,yaw:yawStart+Math.atan2(Math.sin(turn),Math.cos(turn))};
     }
     if(subject>=0)seen[subject]=shot;
     age=duration=scan=0;anchor=focus=null;
     const hand=Math.floor(shot/3)%2?-1:1;
     const step=stage?Math.PI:Math.PI/2;
     wideYaw=Math.round(yawStart/step)*step-hand*(stage?(portrait?.095:.18):.54);
     const pace=clamp((options.Duracao??11)/11,.55,1.25);
     travel=(onBeat?2.55+lead:2.85)*pace+(stage?.22:0);
     if(insert||from[11]<-.17)travel+=.88*pace;
     else if(subject<0)travel+=.64*pace;
     else if(from[2]>3.4)travel+=.45*pace;
    }
   }
   if(!playing&&from)age+=dt;
   // The first part of each shot travels to the next setup. Ease the
   // in-shot move separately, so a short shot still has time to settle.
   const setup=shot===0||macro&&shot===1?0:travel*.64;
   const t=clamp((age-setup)/Math.max(1,(duration||8)-setup));
   const path=t*t*(3-2*t),sweep=4*path*(1-path);
   const wide=subject<0,cycle=Math.floor(shot/3);
   const hand=macro?(Math.floor((shot-1)/2)%2?-1:1):cycle%2?-1:1;
   const span=Math.max(ratio,1/ratio),size=Math.min(.86,span*.433);
   const side=subject===1?-1:subject===2?1:0;
   const plate=stage?size*(side?.476:1):1;
   const dish=stage===2&&side;
   const magnify=options.Ampliacao??1;
   let x=0,y=0,z=1,yaw=0,tilt=0,focal=1.52,bank=0,rack=0,height=0;
   if(wide){
    // Crane up to show the whole nodal figure, then descend on the
    // opposite side. The ensemble stays aligned with the long screen axis.
    const overhead=cycle%3===1;
    const arc=stage?(portrait?.16:.3):.86;
    yaw=wideYaw+hand*arc*path;
    tilt=stage&&portrait?.44-.23*sweep:overhead?.24+.49*path:.97-.61*path;
    focal+=.38*path;
    if(stage)z=portrait?.88:.93;
    else{
     const landscape=clamp((ratio-1)/.55);
     const start=shot===0?.67+.23*landscape:.625+.12*landscape;
     z=overhead?.655+(.015+.084*landscape)*path:
       start+(.64+.02*landscape-start)*path-.025*sweep;
    }
    // Let the zoom control respond during the opening wide shot too.
    z*=1+.32*(magnify-1);
    bank=hand*.035*sweep;
    height=-.046*size/z;
    if(!stage&&shot===0){
     // Start low enough to see through the gap, then rise to the pattern.
     tilt=1.36-.98*path;
     height-=.15*(1-path);
    }
   }else if(insert&&!dish){
    const cx=portrait?0:side*.779*size,cy=portrait?side*.779*size:0;
    if(insert.speaker){
     yaw=yawStart+hand*(.16+.74*path);
     tilt=1.29+.145*path;
     z=clamp((1.38+.47*path)*magnify,1.17,portrait?1.38:2.03);
     focal=2.06+.26*path;
     height=-.259-.026*path;
     rack=-.06*sweep;
    }else{
     yaw=insert.yaw+hand*(path-.5)*.46;
     x=cx+insert.x*plate;
     y=cy+insert.y*plate;
     z=clamp((3.38-.43*path)*magnify,2.7,4.35)/plate;
     focal=1.97;tilt=1.13+.13*path;
     height=-plate*(.037+.038*path);
     rack=-.06*path;
    }
   }else{
    const detail=macro||shot%3===2;
    const take=macro?(shot-1)%4:(cycle*2+shot%3-1)%6;
    const circle=take===0||take===5||macro&&take===3;
    const track=take===1||take===4;
    const bearing=.001*((a.seed??1337)%1000)+cycle*2.4+(macro?shot*.86:detail?.74:0);
    if(!anchor){
     const radius=dish?.054:detail?.205:.24;
     anchor=[radius*Math.cos(bearing),radius*Math.sin(bearing)];
     focus=dish?anchor.slice():beds[subject].ridge(...anchor);
     // Measure the direction of this ridge once. Reorienting on every
     // FFT update would jerk the rail around as adjacent branches form.
     aim[0]=focus[0];aim[1]=focus[1];
     const angle=focus[2]??bearing+Math.PI/2;
     rail=[Math.cos(angle),Math.sin(angle)];
     if(rail[0]*Math.cos(yawStart)+rail[1]*Math.sin(yawStart)<0)rail=[-rail[0],-rail[1]];
    }
    const run=hand*(path-.5)*(dish?.10:track?.18:circle?.045:.095)/Math.max(1,magnify);
    const ax=anchor[0]+rail[0]*run,ay=anchor[1]+rail[1]*run;
    if(dish){
     focus[0]=ax;focus[1]=ay;
    }else{
     scan-=dt;
     if(scan<=0){
      goal=beds[subject].ridge(ax,ay);
      scan=.14;
     }
     // A damped head follows the deposit without tracking individual hops.
     const limit=(track?.048:.03)*dt/Math.max(1,magnify);
     for(let i=0;i<2;i++){
      aim[i]+=(goal[i]-aim[i])*smooth(dt,.23);
      focus[i]+=clamp((aim[i]-focus[i])*smooth(dt,.62),-limit,limit);
     }
    }
    x=plate*focus[0]+(portrait?0:side*.779*size);
    y=plate*focus[1]+(portrait?side*.779*size:0);
    let zoom;
    if(dish){
     // Stay above the lips of the vessels even during a low orbit.
     zoom=detail?1.3+.66*path:1.02+.43*path;
     tilt=(side>0?1.14:.84)-.37*path;
     yaw=yawStart+hand*(.18+1.17*path);
     focal=1.55+.49*path;
     height=side>0?.042*plate:0;
    }else if(circle){
     // Push in and orbit the same crossing, compressing the background.
     zoom=detail?4.35+2.15*path:1.58+1.32*path;
     yaw=yawStart+hand*(.26+1.28*path);
     tilt=.72+.42*path;
     focal=1.28+.7*path;
     height=.006*plate;
    }else if(track){
     // Low slider pass. Keep the surface in the middle of the frame and
     // shift focus through the grains as the carriage passes the ridge.
     zoom=detail?4.3+2.1*path:2.45-.7*path;
     yaw=yawStart+hand*(.14+.36*path);
     tilt=1.14+.15*sweep+.05*path;
     focal=1.88+.32*sweep;
     rack=.105*(1-2*path);
     height=.007*plate;
    }else{
     // Counter-zoom: change perspective at first, then reveal the pattern.
     zoom=detail?6.25-2.34*path:1.85+.58*sweep;
     yaw=yawStart+hand*(.16+1.02*path);
     tilt=detail?.94-.67*path:.37+.64*path;
     focal=2.12-.87*path;
     height=.006*plate;
    }
    z=Math.max(1.28,Math.min(dish?2.65:8.25,zoom*magnify)/plate);
    bank=hand*(circle?.053:.026)*sweep;
   }
   let blur=0;
   if(from){
    const u=clamp(age/travel),s=carriage(u),arc=4*s*(1-s);
    const dx=x-from[0],dy=y-from[1],distance=Math.hypot(dx,dy);
    // Interpolate position and field width along a hyperbolic arc. Crossing
    // from one macro to another automatically widens the field in transit,
    // keeping the lateral speed bounded in screen space.
    const w0=1/from[2],w1=1/z,reach=Math.min(1,distance*1.8);
    const length=Math.acosh(1+((w0-w1)**2+3.61*distance*distance)/(2*w0*w1));
    const a=length<.0001?1-s:Math.sinh((1-s)*length)/Math.sinh(length);
    const b=length<.0001?s:Math.sinh(s*length)/Math.sinh(length);
    z=a/w0+b/w1;
    const pan=b/(w1*z),bend=hand*.4*pan*(1-pan);
    x=from[0]+dx*pan-dy*bend;
    y=from[1]+dy*pan+dx*bend;
    yaw=from[3]+(yaw-from[3])*s;
    tilt=from[4]+(tilt-from[4])*s-arc*reach*.34;
    focal=from[8]+(focal-from[8])*s;
    bank=from[9]+(bank-from[9])*s+hand*arc*.07;
    rack=from[10]+(rack-from[10])*s;
    height=from[11]+(height-from[11])*s;
    // Pull clear of the rim before passing its height during a low shot.
    if(height<-.04&&tilt>1.12){
     const guard=clamp((-.04-height)/.09)*clamp((tilt-1.12)/.17);
     z-=Math.max(0,z-2.1)*guard;
    }
    blur=arc*.72;
    if(u>=1)from=null;
   }
   view.set([x,y,z,yaw]);
   lens.set([tilt,blur,Math.cos(yaw),Math.sin(yaw)]);
   optics.set([focal,bank,rack,height]);
  }
  return {view,lens,optics,update};
 }
 // Normalized cone stroke and velocity. Use the low band and the shared
 // onset envelope as force, with an underdamped return after each attack.
 // This resolves the visible envelope without aliasing audio cycles at 60 Hz.
 function driver(){
  let stroke=0,speed=0;
  return (a,dt,energy,kick,main)=>{
   if(a.reducedMotion){stroke=speed=0;return 0;}
   const bass=main?clamp(a.bass??0):0;
   const pulse=main?clamp(a.rhythm?.onset??0):0;
   const level=clamp(.77*bass+.42*energy);
   const force=level<.002&&kick<.002?0:level*(.32+.51*pulse)+.38*kick;
   const n=Math.ceil(dt*180);
   for(let step=0;step<n;step++){
    const h=dt/n;
    speed+=h*(1120*(force-stroke)-18*speed);
    stroke+=speed*h;
   }
   if(!force&&Math.abs(stroke)+Math.abs(speed)<.0001)stroke=speed=0;
   return .027*clamp(stroke,-.72,1.18);
  };
 }
 function create(){
  let ear=listener();
  const pixels=new Uint8ClampedArray(width*height),levels=new Float32Array(12);
  let main,left,right,seed,elapsed=0,settings,previous,highAttack=0,lowAttack=0;
  const camera=director(),vibration=new Float32Array(3),cone=new Float32Array(3);
  let drivers;
  function update(a,options,fresh){
   const dt=clamp(a.analysisDt??a.dt??1/60,0,.1);
   const speed=clamp(dt?(a.dt??dt)/dt:1,.2,3);
   const setup=options.Escuta+'/'+options.Sintonia+'/'+options.Palco;
   if(seed!==a.seed||!main){
    if(main){ear=listener();settings=null;}
    seed=a.seed;drivers=[driver(),driver(),driver()];
    main=bed(512,512,0,0,62000,seed??1337);left=right=null;
   }
   elapsed+=dt;
   const s=ear.state;
   if(fresh||setup!==settings){
    const low=s.low,high=s.high;
    ear.update(a,options.Escuta,options.Sintonia,elapsed,options.Palco===1);
    lowAttack=Math.max(0,s.low-low);highAttack=Math.max(0,s.high-high);
    settings=setup;elapsed=0;
   }else s.attack=lowAttack=highAttack=0;
   const ensemble=options.Palco>0;
   if(ensemble&&!left){
    left=bed(320,320,0,512,12600,seed^31);
    right=bed(320,320,320,512,12600,seed^73);
   }
   let dirty=false;
   function step(sheet,offset,hz,level,attack){
    if(sheet.advance(options,hz,level,attack,dt,speed,a.reducedMotion)){
     sheet.paint(pixels);dirty=true;
    }
    vibration[offset/4]=sheet.flex;
    cone[offset/4]=drivers[offset/4](a,dt,sheet.energy,sheet.kick,offset===0);
    levels[offset]=sheet.energy;levels[offset+1]=sheet.kick;levels[offset+2]=sheet.phase;
    levels[offset+3]=hz;
   }
   step(main,0,s.hz,s.level,s.attack);
   if(ensemble){
    step(left,4,s.lowHz,s.low,lowAttack);
    step(right,8,s.highHz,s.high,highAttack);
   }
   const playing=s.level>.012||ensemble&&(s.low>.012||s.high>.012);
   camera.update(a,options,dt,levels,[main,left,right],playing);
   if(previous!==options.Palco)dirty=true;
   previous=options.Palco;
   return dirty;
  }
  return {pixels:new Uint8Array(pixels.buffer),levels,camera,vibration,cone,update,
   get activity(){return main.activity;},
   grains(id){return (id===0?main:id===1?left:right).grains;}};
 }
 return {listener,resonance,create,director,width,height,grainStride};
})();
