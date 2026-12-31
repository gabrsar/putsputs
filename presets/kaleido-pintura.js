// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @element-color 338
// A música conduz os traços da mandala. S muda a simetria e C limpa a tinta.
/* global p, a, s */
if (!s.paint) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false});
  const paper = document.createElement('canvas');
  paper.width = paper.height = 768;
  const pen = paper.getContext('2d');
  pen.scale(.75,.75);
  pen.fillStyle='#000'; pen.fillRect(0,0,1024,1024);
  const vertex = `
attribute vec2 point;
void main() { gl_Position=vec4(point,0.,1.); }
`;
  const fragment = `
precision highp float;
uniform sampler2D ink;
uniform vec2 resolution;
uniform vec2 surge;
uniform vec4 ground;
vec3 pigmentOnPaper(vec3 mark){
  vec3 paper=ground.rgb;
  if(ground.a>.5){
    float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
    paper-=vec3(.045*grain);
  }
  float peak=max(mark.r,max(mark.g,mark.b));
  float luminance=dot(paper,vec3(.2126,.7152,.0722));
  vec3 subtractive=paper*(1.-clamp(peak*1.34,0.,1.))+max(vec3(0.),mark-min(mark.r,min(mark.g,mark.b)))*.56;
  return mix(paper+mark*(1.-paper),subtractive,smoothstep(.24,.68,luminance));
}
uniform float axes, nextAxes, symmetryMix, rotation, model, pigmentRings;
vec3 mirror(float azimuth, float radius, float count) {
  float sector=6.2831853/count;

  float angle=abs(mod(azimuth+sector*.5,sector)-sector*.5)*count*.25;
  vec2 axis=vec2(cos(angle),sin(angle));
  vec2 samplePoint=.5+radius*axis*.365;
  vec3 trace=texture2D(ink,samplePoint).rgb;
  return trace;
}
void main() {
  if(model>=64.){
    vec2 uv=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
    uv.y=-uv.y;
    float r=length(uv);
    if(r>.5){gl_FragColor=vec4(pigmentOnPaper(vec3(0.)),1.);return;}
    if(surge.x>0.){
      float wave=sin(32.*r-surge.y);
      float spin=surge.x*.14*wave;
      uv=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*uv;
      uv*=1.+surge.x*.022*sin(44.*r-surge.y)*(1.-smoothstep(.38,.49,r));
    }
    vec3 inkColor;
    float side=min(resolution.x,resolution.y);
    if(side<1152.){
      // Filter fine lace and stippling on small stages and gallery cards.
      vec2 d=vec2(.25,-.25)/side;
      vec2 c=.5+uv;
      inkColor=.25*(texture2D(ink,c+d.xx).rgb+texture2D(ink,c+d.xy).rgb+
                    texture2D(ink,c+d.yx).rgb+texture2D(ink,c+d.yy).rgb);
      inkColor=mix(inkColor,sqrt(inkColor),.68*(1.-smoothstep(220.,1152.,side)));
    }else inkColor=texture2D(ink,.5+uv).rgb;

    gl_FragColor=vec4(pigmentOnPaper(inkColor),1.);
    return;
  }
  vec2 p=(2.*gl_FragCoord.xy-resolution)/length(resolution);
  p.y=-p.y;
  float r=length(p);
  if(surge.x>0.)p*=1.+surge.x*.055*sin(24.*r-surge.y);
  p*=1.+pigmentRings*sin(r*55.);
  r=length(p);
  float azimuth=atan(p.y,p.x+1e-7)-rotation;
  vec3 trace=mirror(azimuth,r,axes);
  if(symmetryMix>0.&&axes!=nextAxes)trace=mix(trace,mirror(azimuth,r,nextAxes),symmetryMix);
  float peak=max(trace.r,max(trace.g,trace.b));
  float coverage=smoothstep(.040,.16,peak);
  vec3 pigment=trace/max(peak,.001);
  pigment=pow(pigment,vec3(1.26))*pow(peak,.74);
  vec3 color=pigmentOnPaper(pigment*coverage);
  gl_FragColor=vec4(color,1.);
}`;
  if (!gl) throw Error("O caleidoscópio requer WebGL.");
  const program = gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const uniforms = Object.fromEntries(['ink','resolution','surge','axes','nextAxes','symmetryMix','rotation','model','ground','pigmentRings'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.uniform1i(uniforms.ink,0);

  s.paint = {canvas, gl, pen, paper, program, buffer, uniforms,
    levels:window.avsSpectralDraw.bands.map(()=>0),
    axes:8, nextAxes:8, mix:1, time:0, rotation:0, dwell:0, ink:0, dirty:true};
  s.dispose = () => {
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer); gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const state=s.paint, {canvas,gl,pen,paper,uniforms}=state;
const fade=x=>x*x*x*(x*(x*6-15)+10);
const gradient=(ix,iy,x,y)=>{
 let seed=Math.imul(ix+67,374761393)^Math.imul(iy+19,668265263);
 seed=Math.imul(seed^(seed>>>13),1274126177);
 const angle=(seed>>>0)/4294967296*Math.PI*2;
 return Math.cos(angle)*x+Math.sin(angle)*y;
};
const perlin=(x,y)=>{
 const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,f=fade(u),g=fade(v);
 const n0=gradient(ix,iy,u,v)*(1-f)+gradient(ix+1,iy,u-1,v)*f;
 const n1=gradient(ix,iy+1,u,v-1)*(1-f)+gradient(ix+1,iy+1,u-1,v-1)*f;
 return n0*(1-g)+n1*g;
};
const {bands,readBands}=window.avsSpectralDraw;
const dt=Math.max(0,Math.min(.05,a.analysisDt??a.dt??0));
const params=a.presetParams??{},model=params.model??0;
const zen=params.paintMood===1,fry=params.paintMood===2,solid=params.paintFinish===1;
const travel=Math.max(0,Math.min(.1,a.dt??dt))*(zen?.29:fry&&!a.reducedMotion?1.7:1);
const random=a.random||Math.random;
readBands(a,state.levels,dt);
const energy=Math.max(...state.levels);
state.surge=(state.surge??0)+((fry&&!a.reducedMotion&&(!model||model<64||model===32768)&&params.mandalaMemory!==6&&!params.mandalaArchive&&params.mandalaSymmetry!==1?.44+.56*energy:0)-(state.surge??0))*(1-Math.exp(-dt*5));
const wetnessTarget=a.reducedMotion?0:energy;
state.wetness=(state.wetness??0)+(wetnessTarget-(state.wetness??0))*(1-Math.exp(-dt/.64));
state.time+=travel;
state.timbreClock=(state.timbreClock??0)+dt*(zen?.24:fry?2:1)*(.074+energy*.33);
const low=state.levels[0]*.68+state.levels[1]*.32;
const upper=state.levels[4]*.45+state.levels[5]*.55;
const colorShift=perlin(state.timbreClock*.63,3.7+upper*.31)*(a.presetParams?.pigmentShift??185);
const fiber=perlin(state.timbreClock*.71,9.3+low*.47);
const dye=perlin(state.timbreClock*.44,20.1+energy*.50);
state.rotation=(state.rotation+travel*(a.presetParams?.rotationRate??1)*(.08+energy*.3))%(Math.PI*2);
// Flatten the old sheet before changing the working grid in permanent mode.
const permanent=params.mandalaArchive||params.mandalaMemory===6;
const saveSheet=()=>{
  const plate=state.plate??=document.createElement('canvas');
  plate.width=paper.width;plate.height=paper.height;
  plate.getContext('2d').drawImage(paper,0,0);
};
const style=model>=64?Math.floor(Math.log2(model))-5:0;
// Follow the renderer's live budget, including changes after startup.
// The motifs retain their own coordinates, so resizing paper never restarts a pen.
const tier=a.shaderTier??3;
const sheetSize=style?(tier<2?1024:tier===2?1280:1536):768;
if(paper.width!==sheetSize){
  paper.width=paper.height=sheetSize;
  pen.scale(sheetSize/1024,sheetSize/1024);
  state.dirty=true;
}
if(!permanent||!style)state.plate=null;
if(state.style!==style){
  state.plate=null;
  if(state.style||style){
    state.score=null;
    pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
    state.ink=0;state.tips=[];state.dirty=true;state.dwell=0;
  }
  if(!style){state.score=null;s.clearDrawing=null;}
  state.style=style;
}
if(style){
  // A score is a bounded set of gestures. Each pen records its own contours
  // at pen-down so later FFT frames cannot move the ink already on the page.
  const {sin,cos,PI,min,max,abs,floor,round,sqrt,hypot}=Math,tau=2*PI;
  const seed=a.seed??1337, layers=round(params.mandalaLayers??6);
  const order=params.mandalaOrder??0,sym=params.mandalaSymmetry??0;
  const memory=permanent?6:params.mandalaMemory??0;
  const accumulating=memory===9||memory===10;
  const fixed=memory===6||sym===1||a.reducedMotion;
  const baseTool=params.mandalaTool||[0,4,6,1,1,2,1,1,10,8,10,3,3,1,7,9,1,1,1,5][style];
  const axes=params.mandalaAxes||[0,7,8,12,9,12,10,6,9,12,8,12,8,4,8,8,10,4,6,5][style];
  const count=[axes,axes,axes,2,4,6,8,axes,axes,1][sym]||axes;
  const detail=params.mandalaDetail??3,rate=params.mandalaMorph??1;
  const response=(params.mandalaResponse??1)*(zen?.65:fry?1.33:1);
  const signal=params.mandalaSignal||[0,4,1,5,2,3,1,4,3,2,5,1,3,4,2,5,2,3,4,5][style];
  const palette=params.mandalaPalette||[0,1,4,2,3,8,5,1,9,6,8,7,1,5,3,8,7,9,3,4][style];
  const history=params.mandalaHistory??6,step=416/layers;
  const clamp=x=>max(0,min(1,x));
  const identity=[seed,style,layers,order,sym,params.mandalaSegments,params.mandalaDepth,params.mandalaSpace].join('/');
  if(state.score?.identity!==identity){
    if(permanent&&state.score)saveSheet();
    state.score={identity,seed,records:[],cursor:0,count:0,clock:0,last:0,attack:0,
      axes:count,target:count,manual:count,blend:1,turn:0,cycle:0,serial:0,
      history:new Float32Array(602*6),head:0,elapsed:0,phase:0,
      colors:[[39,22,49,34],[213,193,227,200],[162,189,247,271],[333,12,157,282],
        [350,16,34,50],[190,160,222,181],[214,214,214,214],[358,47,167,277],[170,291,42,215]]};
    s.clearDrawing=()=>{
      state.score=null;state.plate=null;state.dirty=true;
      pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
    };
  }
  const m=state.score;
  if(!accumulating){m.trail=null;m.trailAge=0;}
  const rand=i=>{const v=sin(seed*1.37+i*78.233)*43758.5453;return v-floor(v);};
  const attack=max(0,energy-m.last);
  m.attack=max(m.attack*Math.exp(-dt*6),min(1,attack*6));m.last=energy;
  m.elapsed+=dt;
  while(m.elapsed>=1/30){
    m.elapsed-=1/30;m.head=(m.head+1)%602;m.count=min(602,m.count+1);
    m.history.set(state.levels,m.head*6);
  }
  const old=(age,band)=>m.history[((m.head+602-min(max(0,m.count-1),round(age*30)))%602)*6+band]||0;
  const playing=energy>.014, tick=playing?travel*rate:0;
  m.clock+=tick;
  m.dry=(m.dry??0)+dt;
  if(!fixed)m.turn+=tick*(params.rotationRate??1)*(zen?.018:fry?.19:.045);
  if(a.keyboard?.pressed('KeyS'))m.change=true;
  if(m.blend===1&&(m.change||m.manual!==count||(!fixed&&!params.mandalaAxes&&fry&&m.clock-m.phase>11))){
    m.axes=m.target;m.manual=count;
    const choices=[4,5,6,7,8,10,12,16].filter(n=>n!==m.axes);
    m.target=m.change||!params.mandalaAxes&&fry&&m.clock-m.phase>11?choices[floor(rand(++m.cycle+20)*choices.length)]:count;
    m.change=false;m.blend=0;m.phase=m.clock;
  }
  m.blend=min(1,m.blend+(a.reducedMotion?1:travel*rate/(zen?1.2:2.8)));
  const blend=fade(m.blend);
  const spectrum=j=>a.spectrum[min(a.spectrum.length-1,max(1,floor(Math.pow(a.spectrum.length*.8,clamp(j)))))]||0;
  // Coordinates along the local tangent and outward normal. A motif can double
  // back, enclose a hole or intersect itself without becoming a radial waveform.
  function compose(layer,serial){
    const tool=order===3&&!params.mandalaTool?[baseTool,1,8,3][layer%4]:baseTool;
    const u=(layer+.5)/layers,band=floor(6*u),b=state.levels[band];
    const sample=signal===2?spectrum(u):signal===3?old(u*history,band):signal===4?m.attack:
      signal===5?abs(spectrum(u)-spectrum(u+.08)):b;
    const gain=clamp((.3*energy+.7*sample)*response);
    const roll=j=>rand(101*serial+j+13*layer);
    const n=params.mandalaSegments||m.target, radius=26+step*layer;
    const square=style===13||style===17,scale=square?.69:1;
    let base=radius*scale;
    let w=(square?(radius+step*.47):min(200,(radius+step*.55)*PI/max(2,n)))*(1-(params.mandalaSpace??.08))*scale;
    let h=step*(.76+gain*.34)*(params.mandalaLength??1)*scale;
    if(style===8||style===19){
      base=style===8?18:40+roll(12)*95;
      h=(style===8?365:315)*(.6+.44*u)*(params.mandalaLength??1);
      w=100+u*45;
    }
    if(style===2||style===11){
      base=18+step*layer*.91;
      h*=1.32;
    }
    const bend=(params.mandalaWarp??1)*(.36+.45*gain+.13*roll(8));
    const lean=(roll(2)-.5)*.24+(upper-low)*.28;
    const ink=m.colors[palette-1][(layer+floor(gain*3))%4];
    const hue=palette===7?ink:zen&&!params.mandalaPalette?[167,195,39,154][layer%4]:
      ink+(params.pigmentShift??185)*(.13*(sample-.4)+.11*(roll(6)-.5))+(fry?serial*32:0);
    const paths=[],hand=(params.mandalaHand??.25)*(tool===2||tool===5?2:.45);
    const width=(params.mandalaWidth??1)*(params.mandalaPressure??1)*(.9+gain*.8);
    const corner=params.mandalaCorner??0;
    const make=(points,closed=false,size=1,tint=0,dots=false)=>{
      const p=new Path2D(),xy=[],dist=[];
      let length=0;
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i],off=roll(50+paths.length*79+i)-.5;
        let X=x*w+off*hand,Y=y*h+off*hand;
        const reach=hypot(X,Y+base);
        if(reach>433){
          const fit=(433+49*Math.tanh((reach-433)/49))/reach;
          X*=fit;Y=(Y+base)*fit-base;
        }
        if(i){p.lineTo(X,Y);length+=hypot(X-xy[i-1][0],Y-xy[i-1][1]);}else p.moveTo(X,Y);
        xy.push([X,Y]);dist.push(length);
      }
      if(closed)p.closePath();
      paths.push({p,xy,dist,length,closed,size,tint,dots});
    };
    const curve=(fn,steps=28,closed=false,size=1,tint=0,dots=false)=>{
      const samples=[];
      for(let j=0;j<=steps;j++)samples.push(fn(j/steps));
      make(samples,closed,size,tint,dots);
    };
    const oval=(x,y,rx,ry,size=1,tint=0)=>curve(t=>[x+rx*cos(t*tau),y+ry*sin(t*tau)],32,true,size,tint);
    const leaf=(x,y,dx,dy,r,amount=0,size=1,tint=0)=>{
      const l=hypot(dx,dy)||1;
      curve(t=>{
        const f=t<.5?2*t:2-2*t,edge=(t<.5?1:-1);
        const shape=(1-corner)*sin(PI*f)+corner*(1-abs(2*f-1));
        const offset=shape*(amount+edge*r*(1.25-.5*f));
        return [x+dx*f+dy/l*offset,y+dy*f-dx/l*offset];
      },40,true,size,tint);
    };
    const spiral=(x,y,r,turns,sign=1)=>curve(t=>[x+r*(1-t)*cos(t*tau*turns),y+sign*r*(1-t)*sin(t*tau*turns)],60,false,1.6,12);
    const diamond=(x,y,dx,dy,tint=0)=>make([[x-dx,y],[x,y+dy],[x+dx,y],[x,y-dy],[x-dx,y]],true,1.5,tint);
    const veins=detail+2;
    switch(style){
      case 1: // A loaded brush changes pressure through a turning stroke.
        curve(t=>[-.85+1.65*t+.36*sin(t*tau+lean),.08+.84*t+.22*sin(PI*t)],38,false,4);
        leaf(-.66,.16,.94,.76,.14,-bend*.38,1.4,18);
        curve(t=>[.6-.92*t,.17+.3*t*t],18,false,2.3,32);
        break;
      case 2:
        if(layer%3===1){
          for(const sign of [-1,1]){
            leaf(0,-.12,sign*.88,.94,.30,sign*bend*.28,1.15,sign*40);
            make([[0,-.12],[sign*.56,.52],[sign*.88,.82]],false,.69,25);
          }
          oval(0,.66,.13,.18,1.4,36);
          break;
        }
        leaf(0,0,lean,1.17,.74,bend*.21,1.4);
        make([[0,0],[.14+lean*.45,.53],[lean,1.17]],false,1.1,32);
        for(let j=1;j<=veins;j++){
          const f=j/(veins+2);
          for(const side of [-1,1])curve(t=>[lean*f+.1+side*.58*t*sin(f*PI),f+.22*t*t],10,false,.76,side*22);
        }
        leaf(.04,.05,.77,.4,.105,-.1,1,48);
        break;
      case 3:
        for(let j=0;j<veins*2;j++)curve(t=>[.96*sin(t*tau+j*.12),.5+.55*cos(2*t*tau-j*.095)],72,true,.65,3*j);
        break;
      case 4:{
        const teeth=3+floor(gain*5);
        for(let j=0;j<detail;j++)curve(t=>[.69*cos(t*tau)+.32*cos(teeth*t*tau+j*.32),.48+.36*sin(t*tau)-.24*sin(teeth*t*tau+j*.32)],110,true,.94,16*j);
        break;
      }
      case 5:
        for(let j=0;j<veins*2;j++){
          const x=(j+.5)/veins-1,y=old(history*(1+x)/2,band);
          const reach=.16+.94*y;
          make([[x-.38/veins,.04],[x-.38/veins,reach*.72],[x,reach],[x+.38/veins,reach*.72],[x+.38/veins,.04],[x-.38/veins,.04]],true,1.2,68*y);
          oval(x,reach+.08,1.8/w,1.8/h,1.5,68*y);
        }
        break;
      case 6:
        leaf(0,-.13,0,1.27,.94,0,3);
        for(const side of [-1,1])leaf(0,.05,side*.83,.7,.22,-side*.13,2,side*48);
        oval(0,.69,.18,.18,2.5,75);
        break;
      case 7:{
        const r=min(w*.64,h*.57);
        for(const side of [-1,0,1])oval(side*r*.62/w,.5,r/w,r/h,1.45,side*18);
        make([[-.92,.16],[.92,.16],[0,1],[-.92,.16]],true,1,30);
        break;
      }
      case 8:
        for(let j=0;j<veins;j++)curve(t=>{
          const fan=sin(t*PI),angle=t*PI*(1.3+u)+lean+j*.105;
          return [fan*cos(angle)*1.38,t+.085*fan*sin(angle)];
        },65,false,.76,j*6);
        break;
      case 9:
        for(let j=0;j<detail+1;j++)curve(t=>[(.89-j*.12)*sin(t*tau),.49+(.5-j*.065)*cos(t*tau)],22,true,2.8-j*.18,18*j,true);
        break;
      case 10:
        for(let j=0;j<detail+1;j++)curve(t=>{
          const r=(1-j*.14)*(.84+.15*cos(5*t*tau));
          return [r*sin(t*tau+2*bend*t)+.22*sin(3*t*tau),.5+.54*r*cos(t*tau)];
        },75,true,1.6,27*j);
        break;
      case 11:
        if(layer%2){
          for(let j=0;j<3;j++)curve(t=>[2*t-1,.34+.27*cos(PI*(2*t-1))+j*.1],32,false,1.3);
          for(let j=-2;j<=2;j++)oval(j*.36,.35+.23*cos(PI*j*.36),3/w,3/h,1.8);
          break;
        }
        leaf(0,-.05,0,1.09,.9,0,2.2);
        leaf(0,.08,0,.78,.59,0,1.25);
        for(let j=1;j<=veins*2;j++){
          const y=j/(veins*2+2);
          make([[-.74*sin(PI*y),y],[0,y+.1],[.74*sin(PI*y),y]],false,.8);
        }
        oval(0,.29,.15,.15,1.5);
        break;
      case 12:
        leaf(-.37,0,.5,1,.58,bend*.41,2.7);
        spiral(.24,.55,.34,1.8+gain);
        curve(t=>[-.77+.48*t,.1+t*.73],13,false,2.1,25,true);
        leaf(.25,.04,.62,.34,.12,-.12,1.7,16);
        break;
      case 13:{ // Four walls with a stepped gateway and corner towers.
        const b=.17+.15*gain;
        make([[-1,0],[-1,.56],[-b,.56],[-b,.94],[b,.94],[b,.56],[1,.56],[1,0],[-1,0]],true,2.4);
        make([[-1,.14],[-b*.6,.14],[-b*.6,.69],[b*.6,.69],[b*.6,.14],[1,.14]],false,1.6,38);
        for(let j=0;j<veins;j++){
          const x=b+(1-b)*(j+.5)/veins;
          for(const sign of [-1,1])diamond(sign*x,.34,.28*(1-b)/veins,.12,53);
        }
        break;
      }
      case 14:
        diamond(0,.53,.97,.59);
        for(const sign of [-1,1]){
          make([[0,.51],[sign*.92,.49],[sign*.42,.79],[0,.51]],true,1,sign*54);
          make([[0,.51],[sign*.92,.49],[sign*.4,.23],[0,.51]],true,1,sign*95);
        }
        diamond(0,.53,.22,.16,166);
        break;
      case 15:
        for(let j=0;j<veins;j++){
          const y=j/veins;
          curve(t=>[.91*(2*t-1),y+.19*abs(2*t-1)],42,false,2.6,j*32,true);
        }
        break;
      case 16:
        make([[-.84,0],[-1,1],[1,1],[.84,0],[-.84,0]],true,2.1);
        if(layer%3===0)for(let j=0;j<veins;j++)curve(t=>[-.82+1.64*t,(j+.5+.38*sin(t*tau*3))/veins],36,false,1.3);
        if(layer%3===1)for(let j=0;j<veins;j++)make([[-.86,j/veins],[.87,(j+1)/veins],[-.86,(j+1)/veins]],true,1);
        if(layer%3===2)for(let j=0;j<3;j++)spiral((j-1)*.59,.5,.27,2.3);
        break;
      case 17:
        curve(t=>[.96*sin(t*tau),.5+.46*sin(2*t*tau)],96,true,2.6);
        for(const sign of [-1,1])oval(sign*.61,.5,3/w,3/h,2);
        break;
      case 18:{
        const branch=(x,y,len,angle,depth)=>{
          const dx=len*sin(angle),dy=len*cos(angle);
          make([[x,y],[x+dx,y+dy]],false,depth*.64+1,10*depth);
          if(depth>0)for(const sign of [-1,1])branch(x+dx,y+dy,len*.66,angle+sign*(.65+gain*.42),depth-1);
          else diamond(x+dx,y+dy,.038,.044,65);
        };
        branch(0,0,.44,lean,params.mandalaDepth??3);
        break;
      }
      case 19:{
        let x=0,y=0,angle=lean+1.4*(roll(13)-.5);
        const pts=[[0,0]];
        for(let j=0;j<36;j++){
          angle=.84*angle+(roll(j+17)-.5)*1.85+(state.levels[j%6]-.4)*.53;
          x+=.12*sin(angle);y+=.038*cos(angle);
          if(abs(x)>.83)angle=-angle;
          pts.push([x,y]);
        }
        make(pts,false,2.6);
        for(let j=4;j<32;j+=6){
          const [px,py]=pts[j],side=roll(80+j)<.5?-1:1;
          curve(t=>[px+side*.42*t,py+.12*sin(t*PI)],16,false,1.2,35);
        }
        break;
      }
    }
    // Interleave successive passes even with steady input or fixed symmetry.
    const pass=accumulating?floor(serial/layers):0;
    const shift=pass&&!a.reducedMotion?(pass*.381966%1-.5)*tau/n:0;
    return {paths,layer,serial,base,w,h,n,gain,hue,width,tool,progress:0,born:m.dry,
      offset:shift+(style===8||style===19?u*1.65:0)+(order===6?layer*.46:0),
      tilt:(layer%2)*PI/n+lean*(params.mandalaDrift??.65),turn:m.turn};
  }
  // Render each local stamp once per change, then repeat it around the page.
  function stamp(rec,progress){
    const {paths,hue,width,tool,w,h,layer,gain}=rec;
    const finish=params.paintFinish??0;
    const look=finish+10*(params.paintMood??0)+30*palette;
    if(rec.look===look&&rec.drawn===progress)return;
    if(rec.look!==look||progress<rec.drawn){
      rec.sealed=0;rec.prefix=null;rec.look=look;
    }
    rec.drawn=progress;
    if(!rec.tile){
      rec.tile=document.createElement('canvas');
      let left=0,right=0,top=0,bottom=0;
      for(const path of paths)for(const [x,y] of path.xy){
        left=min(x,left);right=max(x,right);top=min(y,top);bottom=max(y,bottom);
      }
      const margin=12+min(34,width*4);
      rec.x=left-margin;rec.y=top-margin;
      rec.scale=min(2,1280/(right-left+2*margin));
      rec.tile.width=Math.ceil((right+margin-rec.x)*rec.scale);
      rec.tile.height=Math.ceil((bottom+margin-rec.y)*rec.scale);
    }
    const c=rec.tile.getContext('2d');
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,rec.tile.width,rec.tile.height);
    // Only the last, unfinished line needs its brush, dashes and fill replayed.
    // Keep a local copy of the completed lines while this pen is still moving.
    if(rec.prefix)c.drawImage(rec.prefix,0,0);
    c.scale(rec.scale,rec.scale);c.translate(-rec.x,-rec.y);
    c.lineCap=tool===7?'square':'round';c.lineJoin=params.mandalaCorner>.6?'miter':'round';
    const mono=style===11||style===16;
    const color=(tint,light)=>mono&&!params.mandalaPalette?'hsl(0,0%,'+light+'%)':
      'hsl('+(hue+tint)+','+(zen?54:fry?96:80)+'%,'+light+'%)';
    for(let j=rec.sealed;j<paths.length;j++){
      const path=paths[j],{xy,p,size,dist,length,tint,closed}=path;
      const f=order===4&&paths.length>1?
        (j===0?clamp(progress*2.5):clamp((progress-.4)/.6*(paths.length-1)-j+1)):
        clamp(progress*paths.length-j);
      if(f<1&&j>rec.sealed&&progress<1){
        if(!rec.prefix){
          rec.prefix=document.createElement('canvas');
          rec.prefix.width=rec.tile.width;rec.prefix.height=rec.tile.height;
        }
        const saved=rec.prefix.getContext('2d');
        saved.globalCompositeOperation='copy';
        saved.drawImage(rec.tile,0,0);
        rec.sealed=j;
      }
      if(!f)break;
      const amount=f*length,weight=width*size,shade=color(tint,zen?76:65+gain*12);
      c.save();
      c.translate(path.dx??0,path.dy??0);
      c.lineWidth=weight;c.strokeStyle=c.fillStyle=shade;
      const mode=finish===9?(gain>.52?1:gain>.22?5:2):finish===0?
        ([6,13,14].includes(style)?1:style===2?7:2):finish;
      if(!closed&&mode===1){
        c.save();
        if(f<1)c.setLineDash([amount,3*length+10]);
        c.strokeStyle=color(tint,32);c.lineWidth=weight*3.8+4;c.stroke(p);c.restore();
      }
      if(closed&&f>.78&&mode!==2&&(mode!==3||(j+layer)%2===0)){
        c.save();c.clip(p);c.globalAlpha=clamp((f-.78)/.22);
        c.fillStyle=color(tint,zen?28:39);
        if(mode===5||mode===6){
          c.strokeStyle=color(tint,48);c.lineWidth=1.15;
          c.beginPath();
          for(let y=rec.y;y<h*1.7;y+=7){
            if(mode===5){c.moveTo(-w*1.5,y-w);c.lineTo(w*1.5,y+w);}
            else for(let x=rec.x;x<w*1.6;x+=7){c.moveTo(x+1.35,y);c.arc(x,y,1.35,0,tau);}
          }
          mode===5?c.stroke():c.fill();
        }else{
          if(mode===7||mode===8){
            const wash=c.createLinearGradient(-w*.5,0,w*.55,h);
            wash.addColorStop(0,color(tint,53));wash.addColorStop(1,color(tint+55,21));
            c.fillStyle=wash;if(mode===7)c.globalAlpha*=.38;
          }
          if(mode===4)c.fillRect(-w*1.5,-h,w*3,1.52*h);
          else c.fill(p);
        }
        c.restore();
      }

      if(tool===8||tool===9||path.dots){
        const grit=tool===9;
        const interval=grit?1.3:max(4,weight*2.6);
        c.beginPath();
        for(let d=0,i=1;d<amount&&i<xy.length;d+=interval){
          while(i<xy.length-1&&dist[i]<d)i++;
          const k=(d-dist[i-1])/max(.001,dist[i]-dist[i-1]);
          const [x,y]=xy[i-1];
          const r=grit?.5+rand(d+j)*1.45:min(6,weight)*(.32+.65*sin(PI*d/length));
          const X=x+(xy[i][0]-x)*k+(grit?(rand(d+7)-.5)*12:0);
          const Y=y+(xy[i][1]-y)*k+(grit?(rand(d+17)-.5)*12:0);
          c.moveTo(X+r,Y);c.arc(X,Y,r,0,tau);
        }
        c.fill();
      }else if(tool===4||tool===3){
        for(let i=1;i<xy.length&&dist[i-1]<amount;i++){
          const [x,y]=xy[i-1],k=clamp((amount-dist[i-1])/max(.001,dist[i]-dist[i-1]));
          c.beginPath();c.moveTo(x,y);c.lineTo(x+(xy[i][0]-x)*k,y+(xy[i][1]-y)*k);
          c.lineWidth=weight*(.26+(tool===4?2.6:1.15)*sin(PI*(i-.5)/xy.length));
          c.stroke();
        }
      }else{
        if(f<1)c.setLineDash([amount,length*3+10]);
        if(tool===10){c.shadowBlur=8;c.shadowColor=shade;}
        if(tool===7)c.lineWidth*=3.5;
        if(tool===5||tool===2||tool===6){
          const passes=tool===2?3:tool===6?5:8;
          for(let i=0;i<passes;i++){
            c.save();c.globalAlpha=tool===6?.23:.58;
            c.lineWidth=tool===6?weight*(1+i*1.35):max(.48,weight*.45);
            const spread=tool===5?weight*3:1.7;
            c.translate((rand(i+j)-.5)*spread,(rand(3*i+4)-.5)*spread);
            c.stroke(p);c.restore();
          }
        }else c.stroke(p);
      }
      c.restore();
      if(f<1)break; // Never bake a partially drawn stroke into the next prefix.
    }
    if(progress===1){rec.prefix=null;rec.sealed=0;}
  }
  const pens=min(layers,round(params.mandalaPens??3));
  const channels=order===4||order===2?layers:pens;
  const speed=tick*(.92+energy*1.65+m.attack*1.8)*(style===5?.56:1);
  // Optional long-form score measured in sounding seconds, independent of BPM.
  const duration=memory===6?params.mandalaDuration??0:0;
  // Explicit simultaneous/sector builds and timed compositions retain their
  // shared start. Other builds stagger entry to spread work across frames.
  const stagger=channels>1&&!duration&&order!==2&&order!==4&&order!==5;
  const increment=duration>0?dt*Math.ceil(layers/channels)/duration:
    speed*(memory===6?.24:1)*(order===4?.32:order===2?.26:stagger?1/Math.sqrt(channels):1);
  const advance=rec=>{
    const next=min(1,rec.progress+increment);
    // Take a fresh pressure and colour sample as the next stroke begins.
    const paths=rec.paths;
    // Sample the tip at pen-down, before copying the gesture to each sector.
    // Keep joins on architectural and tessellated motifs especially tight.
    const rigid=[7,13,14,16,17,18].includes(style);
    const radius=min(rigid?.85:3.6,rec.w*.065,rec.h*.062)*(params.mandalaTipDrift??1)*
      (a.reducedMotion?0:zen?.55:fry?1.25:1);
    const phase=tau*rand(372+rec.layer);
    const cursor=f=>order===4&&paths.length>1?(f<.4?f*2.5:1+(f-.4)/.6*(paths.length-1)):f*paths.length;
    const start=cursor(rec.progress),end=min(paths.length,cursor(next));
    const sectors=order===2||memory===7;
    for(let i=Math.ceil(start);i<end;i++){
      const band=(rec.layer+i)%6;
      paths[i].size*=.78+.5*clamp(state.levels[band]*response)+m.attack*.25;
      paths[i].tint+=palette===7?0:(state.levels[band]-energy*.5)*32;
    }
    // Sector reveals use a complete stamp from the first frame.
    const first=sectors?0:Math.ceil(start),last=sectors?paths.length:end;
    for(let i=first;i<last;i++){
      const path=paths[i];
      if(path.dx!==undefined)continue;
      const t=m.clock-tick*(sectors?1:1-(i-start)/(end-start));
      path.dx=radius*(.68*sin(t*1.13+phase)+.32*sin(t*2.47-phase));
      path.dy=radius*(.72*cos(t*.91-phase)+.28*sin(t*2.09+phase));
    }
    rec.progress=next;
  };
  const chooseLayer=i=>{
    if(order===1)return layers-1-i;
    if(order===6)return i%2?layers-1-floor(i/2):floor(i/2);
    if(order===7)return (floor(layers/2)+(i%2?1:-1)*Math.ceil(i/2)+layers)%layers;
    return i;
  };
  if(!m.queue||(!m.queue.length&&!m.records.some(r=>r?.progress<1))){
    if(!m.queue||memory!==6){
      m.queue=Array.from({length:layers},(_,i)=>chooseLayer(i));
      if(order===3)m.queue.sort((x,y)=>x%4-y%4);
      if(order===9)m.queue.sort((x,y)=>rand(x+31*m.serial)-rand(y+31*m.serial));
      if(memory===8&&m.serial){
        m.queue.reverse();
        m.erasing=!m.erasing;
      }
    }
  }
  const retired=[];
  if(playing){
    let active=0,youngest=1;
    for(const rec of m.records)if(rec&&rec.progress<1){
      advance(rec);
      if(rec.progress<1){active++;youngest=min(youngest,rec.progress);}
    }
    // Finish in-flight gestures even when the automatic quality tier falls.
    const limit=stagger&&tier<2?min(channels,2):channels;
    while(active<limit&&m.queue.length){
      if(stagger&&active&&youngest<1/channels)break;
      if(order===8)m.queue.sort((x,y)=>state.levels[floor(6*y/layers)]-state.levels[floor(6*x/layers)]);
      const layer=m.queue.shift(),prev=m.records[layer];
      const rec=compose(layer,m.serial++);
      advance(rec);
      rec.erase=memory===8&&m.erasing;
      if(prev&&!prev.erase&&memory!==1){
        prev.previous=null;
        if(accumulating)retired.push(prev);
        else rec.previous=prev;
      }
      m.records[layer]=rec;active++;
      if(stagger)break;
    }
  }
  pen.save();pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
  if(state.plate)pen.drawImage(state.plate,0,0,1024,1024);
  const zoom=params.mandalaScale??1;
  const center=paper.width/2,unit=paper.width/1024*zoom;
  const render=(rec,opacity,ctx=pen,origin=center,scale=unit)=>{
    const {layer,progress,base,n}=rec;
    const sectors=order===2||memory===7;
    const part=sectors?progress*n:progress;
    const life=m.dry-rec.born,decay=params.dryingRate??1;
    if(memory>=1&&memory<=4){
      const duration=[0,.29,.85,history*2,history][memory];
      opacity*=Math.exp(-max(0,life-.16)*decay/duration);
    }
    if((!sectors||rec.erase)&&rec.previous){
      render(rec.previous,opacity*(memory===5?.5:1-fade(progress)));
      if(progress===1&&memory!==5)rec.previous=null;
    }
    if(opacity<.004)return;
    if(rec.erase)return;
    stamp(rec,sectors?1:progress);
    const locked=params.mandalaSegments||memory===6;
    const from=locked?n:m.axes,to=locked?n:m.target;
    const total=max(from,to),delta=(layer%2?1:-1);
    const drift=params.mandalaDrift??.65;
    const grid=style===13||style===17||style===14;
    const rot=rec.offset+(grid?0:rec.tilt)+(sym===7?layer*.32:0)+(fixed||grid?0:delta*m.turn*drift*(fry?1.6:.32));
    const shrink=grid?1:min(1.4,n*((1-blend)/from+blend/to));
    const paintTile=(record,alpha)=>{
      ctx.globalAlpha=clamp(alpha);
      ctx.drawImage(record.tile,record.x,record.y,record.tile.width/record.scale,record.tile.height/record.scale);
    };
    for(let i=0;i<total;i++){

      // New copies bud from their nearest surviving neighbour, never winding
      // around the entire drawing when changing between distant axis counts.
      const anchor=round(i*min(from,to)/total);
      const keep=round(anchor*total/min(from,to))===i;
      const grow=keep?1:from>to?1-blend:blend;
      if(!grow)continue;
      const oldSlot=from===total?i:anchor;
      const newSlot=to===total?i:anchor;
      const start=oldSlot/from,end=newSlot/to;
      const theta=tau*(start+blend*(end-start-round(end-start)))+rot+(sym===8?.14*(rand(i+layer)-.5):0);
      const angle=theta-PI+(fixed||ctx!==pen?0:m.turn),x=cos(angle),y=sin(angle);
      const sx=(sym===2&&i%2?-1:1)*grow*shrink;
      ctx.setTransform(scale*x*sx,scale*y*sx,-scale*y*grow,scale*x*grow,
        origin-scale*y*base,origin+scale*x*base);
      if(sectors&&rec.previous&&part<i+1)paintTile(rec.previous,opacity*(1-clamp(part-i)));
      if(!sectors||part>i)paintTile(rec,opacity*(sectors?clamp(part-i):1));
    }
    if(sectors&&progress===1)rec.previous=null;
  };
  // Flatten retiring rings once in page coordinates. The archive rotates and
  // scales with the page, without resampling its pixels back into itself.
  if(retired.length){
    if(!m.trail){
      m.trail=document.createElement('canvas');
      m.trail.width=m.trail.height=paper.width;
    }
    const ctx=m.trail.getContext('2d'),size=m.trail.width;
    ctx.save();
    // Half-life in complete passes, independent of FPS, pen count and pauses.
    const halfLife=memory===9?3:12;
    // Batch tiny fades so 8-bit alpha rounding cannot leave a permanent haze.
    m.trailAge=(m.trailAge??0)+retired.length*(params.dryingRate??1)/(layers*halfLife);
    if(m.trailAge>=.06){
      ctx.globalCompositeOperation='destination-out';
      ctx.globalAlpha=1-Math.pow(.5,m.trailAge);
      ctx.fillRect(0,0,size,size);
      ctx.globalCompositeOperation='source-over';
      m.trailAge=0;
    }
    for(const rec of retired)render(rec,1,ctx,size/2,size/1024);
    ctx.restore();
  }
  if(m.trail){
    pen.save();
    pen.setTransform(unit,0,0,unit,center,center);
    if(!fixed)pen.rotate(m.turn);
    // Leave paper visible between fresh opaque shapes, even after many passes.
    const finish=params.paintFinish??0;
    if(solid||(!finish&&[6,13,14].includes(style)))pen.globalAlpha=.64;
    pen.drawImage(m.trail,-512,-512,1024,1024);
    pen.restore();
  }
  for(let j=layers-1;j>=0;j--)if(m.records[j])render(m.records[j],1);
  if(m.records.some(r=>r&&!r.erase)&&style!==19&&style!==14&&style!==7){
    pen.save();pen.setTransform(unit,0,0,unit,center,center);pen.rotate(-PI+(fixed?0:m.turn));
    pen.fillStyle=style===11||style===16?'#fff':zen?'#ffe8aa':'#ffdc88';
    pen.globalAlpha=clamp(m.clock*5);
    for(let j=0;j<12;j++){
      pen.beginPath();pen.arc(0,18,style===9?3.4:2,0,tau);pen.fill();pen.rotate(tau/12);
    }
    pen.beginPath();pen.arc(0,0,6,0,tau);pen.fill();pen.restore();
  }
  pen.restore();state.dirty=true;

}else{
state.dwell+=travel;
if(state.mix===1&&(a.keyboard?.pressed('KeyS')||(state.dwell>10&&energy>.13))){
  state.axes=state.nextAxes;
  const choices=[5,6,8,10,12,16].filter(n=>n!==state.axes);
  state.nextAxes=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
  state.mix=0;state.dwell=0;
}
state.mix=Math.min(1,state.mix+travel*.65);
s.clearDrawing??=()=>{
  pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
  state.ink=0;state.tips=[];state.dirty=true;
};
if(state.ink>0&&state.ink<=.002&&energy<=.01){
  pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
  state.ink=0;state.dirty=true;
}
state.paintDt=Math.min(.05,(state.paintDt??0)+dt);
if(state.paintDt>=1/60&&(state.ink>.002||energy>.01)){
  const paintDt=state.paintDt;
  state.paintDt=0;
  const dryingRate=a.presetParams?.dryingRate??1;
  state.ink=Math.max(energy,state.ink*Math.exp(-paintDt*1.5*dryingRate));
  // A tinta saturada demora mais para secar.
  pen.fillStyle='rgba(0,0,0,'+(1-Math.exp(-paintDt*(1.83-state.wetness*.47)*dryingRate))+')';
  pen.fillRect(0,0,1024,1024);
  state.dirty=true;
  const wedge=Math.PI/4;
  pen.save();pen.translate(512,512);
  pen.globalCompositeOperation='source-over';
  for(let index=0;index<bands.length;index++){
    const level=state.levels[index];
    if(level<.022)continue;
    const hue=zen?[169,185,38,155,194,42][index]:fry?index*64+state.time*21:a.elementHue?.(index)??(360+18+index*58+colorShift+perlin(state.timbreClock*.71,index*.83+42)*68)%360;
    const color='hsl('+hue+','+(67+upper*22)+'%,'+(61+dye*15+level*13)+'%)';
    const shape=perlin(state.timbreClock+index*.36,12.7+upper*.43);
    const localCurl=perlin(state.timbreClock*.88,index*.61+31.4+low*.39);
    const curlTravel=Math.sin(state.timbreClock*(.91+index*.076)+index*1.43);
    const anchor=index*.19+state.timbreClock*.38;
    const angle=wedge*(.49+.27*Math.sin(state.time*(.83+index*.074)+index)+shape*.27);
    const radius=8+index*63+level*23+(10+index*9)*(curlTravel*.8+perlin(anchor,62.1)*.68);
    const r=Math.max(3,radius);
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    const load=level*(.78+.22*Math.sin(index*.81+state.timbreClock*4+fiber));
    pen.fillStyle=pen.strokeStyle=color;
    pen.globalAlpha=Math.min(.82,level*paintDt*48);
    if(solid){
      // Close a curved leaf around each brush, including the original mirrors.
      pen.save();pen.translate(x,y);pen.rotate(angle+localCurl);
      const span=15+level*36,bulge=8+level*18;
      pen.beginPath();pen.moveTo(-span,0);
      pen.bezierCurveTo(-span*.3,-bulge,span*.54,-bulge,span,0);
      pen.bezierCurveTo(span*.4,bulge,-span*.52,bulge,-span,0);
      pen.globalAlpha=1;pen.fillStyle='hsl('+hue+',76%,36%)';pen.fill();
      pen.lineWidth=1.6;pen.stroke();pen.restore();
    }
    // Pull a fine thread of wet colour from the previous brush tip.
    const tips=state.tips??=[];
    const previous=tips[index];
    if(previous&&state.time-previous.time<.12){
      pen.strokeStyle=previous.color;
      pen.lineWidth=.8+level*2.8;
      pen.beginPath();pen.moveTo(previous.x,previous.y);
      pen.quadraticCurveTo(previous.x-(y-previous.y)*.36,previous.y+(x-previous.x)*.36,x,y);
      pen.stroke();pen.strokeStyle=color;
    }
    tips[index]={x,y,color,time:state.time};
    // Fine veins follow the earlier brushwork with an independent phase.
    for(let strand=0;strand<3;strand++){
      const phase=state.time*(.71+index*.19)+strand*.88+index;
      const offset=(strand-1)*wedge*(.115+fiber*.11);
      const from=angle+offset+.075*Math.sin(phase);
      const to=angle-offset*.42+.13*Math.sin(phase+.84);
      const start=Math.max(2,r-11-strand*7),end=r+31+strand*14;
      pen.lineWidth=.51+level*(strand===1?3.2:1.3)+Math.max(0,shape)*(2.3+low*8);
      pen.globalAlpha=Math.min(.72,load*paintDt*(strand===1?44:23));
      pen.beginPath();pen.moveTo(Math.cos(from)*start,Math.sin(from)*start);
      const curl=angle+localCurl*(.24+level*.16);
      const bendR=start+(end-start)*(.46+curlTravel*.28);
      const returnR=start+(end-start)*(.78+curlTravel*.13);
      pen.bezierCurveTo(Math.cos(curl)*bendR,Math.sin(curl)*bendR,Math.cos(angle-shape*.28)*returnR,Math.sin(angle-shape*.28)*returnR,Math.cos(to)*end,Math.sin(to)*end);
      pen.stroke();
    }
    pen.globalAlpha=Math.min(.82,level*paintDt*48);
    if(index<2||shape>.27){
      const halo=pen.createRadialGradient(x,y,0,x,y,8+level*29+Math.max(0,shape)*30);
      halo.addColorStop(0,'hsla('+hue+',82%,67%,.66)');halo.addColorStop(1,'hsla('+hue+',82%,67%,0)');
      pen.fillStyle=halo;pen.fillRect(x-38,y-38,76,76);
    }else if(index<4||fiber<-.21){
      pen.lineWidth=1+level*4;pen.lineCap='round';
      pen.beginPath();pen.moveTo(x,y);
      const bend=angle+wedge*(.15+shape*.42+localCurl*.41);
      pen.quadraticCurveTo(Math.cos(bend)*(r+24),Math.sin(bend)*(r+24),Math.cos(angle)*(r+52),Math.sin(angle)*(r+52));pen.stroke();
    }else{
      for(let i=0;i<((a.shaderTier??3)<2?1:3);i++){
        const theta=angle+(random()-.5)*wedge*.65,d=r+(random()-.5)*54;
        pen.beginPath();pen.arc(Math.cos(theta)*d,Math.sin(theta)*d,.5+random()*level*(a.presetParams?.paintSplatterSize??3.5),0,Math.PI*2);pen.fill();
      }
    }
  }
  pen.restore();
}

}
const w=Math.max(1,Math.round(p.width*(a.shaderScale??1))),h=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.width!==w)canvas.width=w;
if(canvas.height!==h)canvas.height=h;
if(state.dirty){
  if(state.uploadSize!==paper.width){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paper);
    state.uploadSize=paper.width;
  }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,paper);
  state.dirty=false;
}
gl.viewport(0,0,w,h);
gl.uniform2f(uniforms.resolution,w,h);

const fixedAxes=model&4?6:model&8?12:model&16?5:0;
gl.uniform1f(uniforms.axes,fixedAxes||state.axes);
gl.uniform1f(uniforms.nextAxes,fixedAxes||state.nextAxes);
gl.uniform1f(uniforms.symmetryMix,state.mix*state.mix*(3-2*state.mix));
gl.uniform1f(uniforms.rotation,state.rotation);
gl.uniform1f(uniforms.model,model);
gl.uniform2f(uniforms.surge,state.surge,state.time*1.65);
const ground=params.paintGround??0;
const rgb=ground===4?[params.paintRed??30,params.paintGreen??38,params.paintBlue??55]:
  [[0,0,0],[255,255,255],[255,248,225],[249,241,220]][ground];
gl.uniform4f(uniforms.ground,rgb[0]/255,rgb[1]/255,rgb[2]/255,ground===3?1:0);
gl.uniform1f(uniforms.pigmentRings,model&32?.09:state.wetness*(a.presetParams?.paintWetRingDepth??.018));
gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
