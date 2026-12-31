// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global Wireframe, p, a, s */
const ctx = p.drawingContext, w = p.width, h = p.height;
const model = a.presetParams?.model ?? 0;
const tau = Math.PI * 2, t = a.time ?? 0;
const levels = Wireframe.readLevels(a, s);

const fixed = Boolean(model & 16), wire = Boolean(model & 32);
const synth = Boolean(model & 64), glow = !(model & 8);
const energy = Math.max(...levels);
const dt = Math.min(.1, Math.max(0, a.analysisDt ?? 1/60));
const rotation = Math.min(.1, Math.max(0, t - (s.lastTime ?? t)));
s.lastTime = t;
s.yaw ??= .13;
if (!(model & 4) && !a.reducedMotion) s.yaw += rotation * (a.presetParams?.terrainOrbit??0.09);

const bass = Math.max(levels[0],levels[1]*.78);
const attack = Math.max(a.rhythm?.onset ?? 0, (bass-(s.lastBass ?? 0))*3);
s.lastBass = bass;
s.kick = Math.min(1,Math.max(attack,(s.kick ?? 0)*Math.exp(-dt/.14)));
const pressure = Math.min(1,.52*bass+.8*s.kick);
const pointerHeight = a.mouse?.inside ? 1-2*Math.min(1,Math.max(0,a.mouse.ny)) : 0;
s.delayedHeight = (s.delayedHeight ?? 0)+(pointerHeight-(s.delayedHeight ?? 0))*-Math.expm1(-dt/.16);
s.mouseHeight = (s.mouseHeight ?? 0)+(s.delayedHeight-(s.mouseHeight ?? 0))*-Math.expm1(-dt/.34);
const targetEye = model&1024 ? 2.9 : model&512 ? 4.6 : 7;
s.eye ??= targetEye;
s.eye += (targetEye+s.mouseHeight*1.5-s.eye)*-Math.expm1(-dt/.32);
s.swing = (s.swing ?? 0) + rotation*(1.2+energy);
const pitch = !a.reducedMotion && (model&256) ? (.026+.052*bass)*Math.sin(s.swing)+.03*s.kick : 0;
s.pitch = (s.pitch ?? 0)+(pitch-(s.pitch ?? 0))*-Math.expm1(-dt/.18);
const focal = Math.min(h*1.1,w*.88)*(a.presetParams?.terrainFieldOfView??1), center = w/2;
const horizon = h*(.49+s.pitch)-focal*s.eye/27;
const sinYaw=Math.sin(s.yaw), cosYaw=Math.cos(s.yaw);
const seed = a.seed ?? 1337;
function noise(n) {
  const value = Math.sin(n * 127.1 + seed * .37) * 43758.5453;
  return value - Math.floor(value);
}
const ink = (hue, light, alpha = 1) => `hsla(${hue},90%,${light}%,${alpha})`;
function halo(x, y, radius, hue, opacity) {
  const gradient = ctx.createRadialGradient(x,y,0,x,y,radius);
  gradient.addColorStop(0, ink(hue,65,opacity));
  gradient.addColorStop(1, ink(hue,45,0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

ctx.save();
const backdrop = ctx.createLinearGradient(0,0,0,h);
backdrop.addColorStop(0, '#040617');
backdrop.addColorStop(.22, synth ? '#45185e' : '#000107');
backdrop.addColorStop(.37, synth ? '#ff668b' : '#020817');
backdrop.addColorStop(.55, synth ? '#210e37' : '#000207');
backdrop.addColorStop(1, '#000104');
ctx.fillStyle = backdrop;
ctx.fillRect(0,0,w,h);
for (let i=0; i<230; i++) {
  const longitude=noise(i), intensity=noise(i+501);
  const phase=longitude-s.yaw/tau;
  // Twinkle at a fixed sky position so the frozen terrain stays completely still.
  const twinkle=a.reducedMotion?0:.09*Math.sin(t*(.75+.85*intensity)+tau*longitude);
  ctx.fillStyle = ink(206,90,.25+.6*intensity+twinkle);
  ctx.fillRect((phase-Math.floor(phase))*w, noise(i+321)*horizon, 1.3, 1.3);
}
if (synth) s.sunYaw ??= s.yaw-.18;
const sunAngle=s.yaw-(s.sunYaw ?? s.yaw), sunDepth=Math.cos(sunAngle);
if (synth && sunDepth>.3) {
  // Project a fixed direction in world space through the orbiting camera.
  const x = center-focal*Math.sin(sunAngle)/sunDepth;
  const radius = (a.presetParams?.peaksSunSize??.135)*h, y = horizon-focal*(.025+.09*s.mouseHeight)/sunDepth;
  if (glow) halo(x,y,radius*2.4,323,.56);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x,y,radius,0,tau);
  ctx.clip();
  const sun = ctx.createLinearGradient(0,y-radius,0,y+radius);
  sun.addColorStop(0,'#ffef97');
  sun.addColorStop(1,'#ff2187');
  ctx.fillStyle = sun;
  for (let i=0;i<24;i++) ctx.fillRect(x-radius,y-radius+i*radius/12,2*radius,radius/12*Math.min(1,1.45-i*.045));
  ctx.restore();
}


// A radial delay line carries each spectrum from the stage to the outer ridges.
const bands = 96, rings = 72, sectors = 160;
const samplesPerRing = 2, historyLength = rings * samplesPerRing + 1;
const innerRadius = 4.5, historyStep = .4, ringStep = historyStep * samplesPerRing;
let spectrum=a.peakBands;
s.history ??= Array.from({length:historyLength},()=>new Float32Array(bands+1));
s.cursor ??= 0;
s.phase ??= 0;
s.phase += dt*45;
while (s.phase>=1 || !s.started) {
  s.started = true;
  s.phase = Math.max(0,s.phase-1);
  s.cursor = (s.cursor+1)%s.history.length;
  const sample = s.history[s.cursor];
  sample[bands]=pressure;
  if(spectrum===undefined)spectrum=Wireframe.peakBands(a,s.peakBands??=new Float64Array(bands));
  for (let i=0;i<bands;i++) {
    let value=levels[Math.round(i*5/(bands-1))];
    if(spectrum)value=.22*value+.78*spectrum[i];
    sample[i]=.66*value+.34*energy;
  }
}
function project(x,y,z) {
  const depth=27+x*sinYaw+z*cosYaw;
  if (depth<2) return null;
  return [center+focal*(x*cosYaw-z*sinYaw)/depth,horizon+focal*(s.eye-y)/depth];
}
s.vertices ??= Array.from({length:rings*sectors},(_,id)=>{
  const j=Math.floor(id/sectors), i=id%sectors;
  const angle=tau*(i+.65*noise(id))/sectors;
  const radius=innerRadius+(j+.45*noise(id+345))*ringStep;
  const rough=.55+.25*Math.sin(angle*13+j*.42)+.16*Math.sin(angle*31-j*.86)+.48*noise(id+950);
  return {x:radius*Math.sin(angle),z:radius*Math.cos(angle),rough,
    band:Math.round((bands-1)*Math.max(0,Math.min(1,1-j/rings+.13*Math.sin(angle*4+j*.14)+.06*Math.cos(angle*11)))),
    shade:Math.floor(noise(id)*10),screen:[0,0]};
});
// Batch additive edges and lights in one reusable pixel layer. Sampling along
// the major axis keeps thin lines antialiased without stroking thousands of paths.
const density=a.pixelDensity || 1;
// Keep a little extra resolution for thin edges when auto quality drops.
const layerPixels=a.shaderTier===0?800000:a.shaderTier===1?1350000:2000000;
const scale=Math.min(Math.max(.5,density),1.25,Math.sqrt(layerPixels/(w*h)));
const width=Math.max(1,Math.round(w*scale)), height=Math.max(1,Math.round(h*scale));
if (!s.meshLayer || s.meshLayer.width!==width || s.meshLayer.height!==height) {
  const canvas=typeof document==='undefined'?new OffscreenCanvas(width,height):document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const layer=canvas.getContext('2d',{alpha:false});
  s.meshLayer={canvas,layer,width,height,image:layer.createImageData(width,height)};
}
const pixels=s.meshLayer.image.data;
if (!wire) {
  if (!s.meshLayer.ground) {
    const canvas=typeof document==='undefined'?new OffscreenCanvas(width,height):document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    s.meshLayer.base=canvas.getContext('2d');
    s.meshLayer.ground=s.meshLayer.base.createImageData(width,height);
  }
  s.meshLayer.ground.data.fill(0);
}
pixels.fill(0);
const lineWidth=Math.max(.58,h/1350)*Math.max(.8,scale);
function rgb(hue,light,amount) {
  const chroma=.9*Math.min(light,100-light);
  return [0,8,4].map(offset=>{
    const k=(offset+hue/30)%12;
    return 2.55*amount*(light-chroma*Math.max(-1,Math.min(k-3,9-k,1)));
  });
}
const paletteKey=(wire?1:0)+(glow?2:0)+(synth?4:0);
if(s.paletteKey!==paletteKey||s.paletteWidth!==lineWidth||s.paletteScale!==scale){
 s.paletteKey=paletteKey;s.paletteWidth=lineWidth;s.paletteScale=scale;
 s.palette=Array.from({length:24},(_,i)=>{
   const power=i%4, hue=(synth?276:178)+Math.floor(i/4)*11-power*12;
   const bloom=glow && power>1 ? .032*power*scale : 0;
   return {
     edge:rgb(hue,50+power*6,lineWidth*((wire?.29:.13)+power*.063)*.87+bloom),
     dot:rgb(hue,68+power*7,.76),
     faces:wire ? null : Array.from({length:10},(_,shade)=>rgb((synth?278:171)+i*3,8+power*6+shade,1))
   };
 });
}
const palette=s.palette;
function addPixel(index,color,weight) {
  pixels[index]+=color[0]*weight;
  pixels[index+1]+=color[1]*weight;
  pixels[index+2]+=color[2]*weight;
  pixels[index+3]=255;
}
function edge(from,to,color,fromOpacity,toOpacity) {
  let x=from[0]*scale,y=from[1]*scale;
  const dx=to[0]*scale-x,dy=to[1]*scale-y;
  const horizontal=Math.abs(dx)>Math.abs(dy);
  const length=Math.max(Math.abs(dx),Math.abs(dy));
  if (length===0) return;
  const stepX=dx/length,stepY=dy/length;
  const stride=horizontal ? width*4 : 4;
  const major=horizontal ? x : y;
  const step=horizontal ? stepX : stepY;
  const limit=(horizontal ? width : height)-1;
  const start=Math.max(0,Math.ceil(step>0 ? -major : major-limit));
  const stop=Math.min(length,step>0 ? limit-major : major+1);
  x+=start*stepX;
  y+=start*stepY;
  for (let i=start;i<stop;i++,x+=stepX,y+=stepY) {
    if (x<0 || y<0 || x>=width-1 || y>=height-1) continue;
    const index=((y|0)*width+(x|0))*4;
    const fraction=horizontal ? y-(y|0) : x-(x|0);
    const coverage=Math.min(1,length-i)*(fromOpacity+(toOpacity-fromOpacity)*i/length);
    addPixel(index,color,(1-fraction)*coverage);
    addPixel(index+stride,color,fraction*coverage);
  }
}
function dot(point,size,color,opacity) {
  const x=point[0]*scale,y=point[1]*scale;
  const radius=.5*size*scale;
  const left=Math.max(0,Math.floor(x-radius)),right=Math.min(width,x+radius);
  for(let row=Math.max(0,Math.floor(y-radius));row<Math.min(height,y+radius);row++) {
    const coverage=Math.min(row+1,y+radius)-Math.max(row,y-radius);
    for(let col=left;col<right;col++) {
      const overlap=Math.min(col+1,x+radius)-Math.max(col,x-radius);
      addPixel((row*width+col)*4,color,overlap*coverage*opacity);
    }
  }
}
function terrainOpacity(ring) {
  const fade=Math.max(0,(ring/(rings-1)-.52)/.48);
  return (1-fade)*(1-fade)*(1+2*fade);
}

const surfaces=s.surfaces??=[];
surfaces.length=0;
const updateHeights=!fixed || !s.fixed;
const peakElevation=a.presetParams?.peakElevation??1;
const rescaleHeights=peakElevation!==s.peakElevation;
s.peakElevation=peakElevation;
s.fixed=fixed;
for (let j=0;j<rings;j++) {
  const index=(s.cursor-j*samplesPerRing+historyLength)%historyLength;
  const now=s.history[index], prior=s.history[(index+historyLength-1)%historyLength];
  const distance=j/rings;
  const opacity=terrainOpacity(j), innerOpacity=terrainOpacity(Math.max(0,j-1));
  const wave=prior[bands]+(now[bands]-prior[bands])*s.phase;
  const ramp=Math.min(1,j/5);
  const rise=ramp*(.33+distance*2.55);
  for (let i=0;i<sectors;i++) {
    const id=j*sectors+i, vertex=s.vertices[id];
    const {x,z,band,rough}=vertex;
    const level=prior[band]+(now[band]-prior[band])*s.phase;
    const depth=27+x*sinYaw+z*cosYaw;
    const lateral=x*cosYaw-z*sinYaw;
    // Keep a full row of neighbours until the ground projects below the viewport.
    const visible=depth>(wire ? 3 : .65) && Math.abs(lateral)<depth*w/(2*focal)+2;
    if (updateHeights) {
      vertex.wave=wave;
      vertex.power=level;
    }
    if(updateHeights || rescaleHeights) {
      vertex.height=rise*(.45+vertex.power*2.15)*rough*peakElevation
        + ramp*vertex.wave*vertex.wave*(.36+.68*distance);
    }
    // Ease the closest crests below the lens on low passes.
    const clearance=Math.max(0,1-depth/16)*Math.max(0,1-s.eye/7);
    vertex.point=visible ? vertex.screen : null;
    if (visible) {
      vertex.screen[0]=center+focal*lateral/depth;
      const elevation=vertex.height*(1-clearance);
      const nearFade=wire ? 1 : Math.min(1,Math.max(0,(depth-1.5)/2));
      vertex.screen[1]=horizon+focal*(s.eye-elevation*nearFade)/depth;
    }
    if (!visible || !j) continue;
    const next=j*sectors+(i+1)%sectors;
    const left=s.vertices[id-sectors], right=s.vertices[next-sectors];
    const group=Math.min(5,Math.floor(distance*6))*4+Math.min(3,Math.floor((vertex.power+.4*vertex.wave)*4));
    const color=palette[group];
    if (!left.point || !right.point) continue;
    const point=vertex.point;
    if(!wire){
      // Retain the record on its vertex. Sorting only rearranges references.
      const face=vertex.face??={id,next};
      face.depth=depth;face.point=point;face.left=left.point;face.right=right.point;
      face.group=group;face.opacity=opacity;face.innerOpacity=innerOpacity;
      surfaces.push(face);
    }
    if (point[1]>h+4 && left.point[1]>h+4 && right.point[1]>h+4) {
      continue;
    }
    const size=Math.max(.88,h/790)*(.84+.66*vertex.power+vertex.wave);
    dot(point,size,color.dot,opacity);
    edge(left.point,point,color.edge,innerOpacity,opacity);
    edge(point,right.point,color.edge,opacity,innerOpacity);
    edge(right.point,left.point,color.edge,innerOpacity,innerOpacity);
  }
}
// Fill the projected quads in depth order. Scan each triangle in horizontal
// spans so the solid preset also needs a single upload for all its faces.
function triangle(top,middle,bottom,color,opacity) {
  if (top[1]>middle[1]) [top,middle]=[middle,top];
  if (middle[1]>bottom[1]) [middle,bottom]=[bottom,middle];
  if (top[1]>middle[1]) [top,middle]=[middle,top];
  const ground=s.meshLayer.ground.data;
  const first=Math.max(0,Math.ceil(top[1]*scale-.5));
  const end=Math.min(height,Math.ceil(bottom[1]*scale-.5));
  for(let row=first;row<end;row++) {
    const y=(row+.5)/scale;
    const a=y<middle[1] ? top : middle;
    const b=y<middle[1] ? middle : bottom;
    const left=top[0]+(bottom[0]-top[0])*(y-top[1])/(bottom[1]-top[1]);
    const right=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
    const start=Math.max(0,Math.ceil(Math.min(left,right)*scale-.5));
    const stop=Math.min(width,Math.ceil(Math.max(left,right)*scale-.5));
    for(let i=(row*width+start)*4;i<(row*width+stop)*4;i+=4) {
      ground[i]=color[0];
      ground[i+1]=color[1];
      ground[i+2]=color[2];
      ground[i+3]=opacity;
    }
  }
}
ctx.save();
if (scale>density) {
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='medium';
}
if (!wire) {
  surfaces.sort((a,b)=>b.depth-a.depth);
  for (const face of surfaces) {
    const next=s.vertices[face.next].point;
    if (!next) continue;
    const color=palette[face.group].faces[s.vertices[face.id].shade];
    triangle(face.left,face.point,face.right,color,255*(face.opacity+2*face.innerOpacity)/3);
    triangle(face.point,next,face.right,color,255*(2*face.opacity+face.innerOpacity)/3);
  }
  s.meshLayer.base.putImageData(s.meshLayer.ground,0,0);
  ctx.drawImage(s.meshLayer.base.canvas,0,0,w,h);
}
ctx.globalCompositeOperation='lighter';
s.meshLayer.layer.putImageData(s.meshLayer.image,0,0);
ctx.drawImage(s.meshLayer.canvas,0,0,w,h);
ctx.restore();

// Stationary outward-facing cabinets, sorted from the back of the stage.
function polygon(points,fill,stroke) {
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle=stroke;
  ctx.lineWidth=.85;
  ctx.stroke();
}
function circle(point,radius,hue,drive) {
  ctx.beginPath();
  for (let i=0;i<32;i++) ctx.lineTo(...point(radius*Math.sin(i*tau/32),radius*Math.cos(i*tau/32)));
  ctx.closePath();
  ctx.fillStyle='#050817';
  ctx.fill();
  ctx.strokeStyle=ink(hue,58+drive*27);
  ctx.lineWidth=1+drive;
  ctx.stroke();
}
s.stageLights ??= Array.from({length:68},(_,i)=>{
  const angle=tau*noise(i+12000);
  const radius=4.55*Math.sqrt(noise(i+13000));
  return {x:radius*Math.sin(angle),z:radius*Math.cos(angle),y:.015+.19*noise(i+14000),
    intensity:.3+.55*noise(i+15000)};
});
const lightHue=synth ? 305 : 179;
for (const light of s.stageLights) {
  const [x,y]=project(light.x,light.y,light.z);
  const depth=27+light.x*sinYaw+light.z*cosYaw;
  const size=Math.max(1.45,h/580)*27/depth;
  ctx.fillStyle=ink(lightHue,80,light.intensity*(.85+.15*pressure));
  ctx.fillRect(x-size/2,y-size/2,size,size);
}
if (!(model&128)) {
  const boxes=Array.from({length:14},(_,i)=>{
    const angle=tau*i/14;
    return {angle,depth:Math.cos(angle-s.yaw),drive:Math.min(1,levels[i%6]*.78+pressure*.86)};
  }).sort((a,b)=>b.depth-a.depth);
  const floor=project(0,0,0);
  if (glow) halo(...floor,focal*(.10+.039*pressure),synth?309:173,.32+.6*pressure);
  // Follow the same delayed impulse as the displaced vertices beneath the ring.
  for (let j=1;j<42;j++) {
    const index=(s.cursor-j+s.history.length)%s.history.length;
    const strength=s.history[index][bands];
    const previous=s.history[(index+s.history.length-1)%s.history.length][bands];
    const newer=s.history[(index+1)%s.history.length][bands];
    if (strength<.18 || strength<=previous || strength<newer) continue;
    const age=j+s.phase;
    const radius=innerRadius+historyStep*age;
    const ringPosition=age/samplesPerRing;
    const ring=Math.floor(ringPosition), blend=ringPosition-ring;
    ctx.beginPath();
    for (let i=0;i<=sectors;i++) {
      const angle=tau*i/sectors;
      const id=ring*sectors+i%sectors;
      const lower=s.vertices[id].height, upper=s.vertices[id+sectors].height;
      const elevation=lower+(upper-lower)*blend;
      const depth=27+radius*Math.cos(angle-s.yaw);
      const clearance=Math.max(0,1-depth/16)*Math.max(0,1-s.eye/7);
      ctx.lineTo(...project(radius*Math.sin(angle),elevation*(1-clearance),radius*Math.cos(angle)));
    }
    ctx.strokeStyle=ink(synth?322:169,78,strength*(1-j/42));
    ctx.lineWidth=1+strength;
    ctx.stroke();
  }
  for (const {angle,depth,drive} of boxes) {
    const sin=Math.sin(angle), cos=Math.cos(angle);
    const local=(x,y,z)=>project(.64*((3+z)*sin+x*cos),.64*y,.64*((3+z)*cos-x*sin));
    const hue=synth?310:174+28*cos;
    const rim=ink(hue,44+drive*27);
    const height=1.98;
    function panel(side) {
      return [local(-.56,0,side),local(.56,0,side),local(.56,height,side),local(-.56,height,side)];
    }
    const side=Math.sin(s.yaw-angle)>0?-.56:.56;
    polygon([local(side,0,-.4),local(side,0,.4),local(side,height,.4),local(side,height,-.4)],'#102539',rim);
    polygon([local(-.56,height,-.4),local(.56,height,-.4),local(.56,height,.4),local(-.56,height,.4)],'#162941',rim);
    polygon(panel(depth<0?.4:-.4),'#050919',rim);
    if (depth<-.14) {
      for (const y of [.65,1.58]) {
        const cone=(x,v)=>local(x,y+v,.41+.19*drive);
        if (glow) halo(...cone(0,0),focal*.023,hue,.95*drive);
        circle(cone,y<1?.43:.28,hue,drive);
        circle(cone,.09+.15*drive,hue,drive);
      }
    }
  }
}
ctx.restore();
