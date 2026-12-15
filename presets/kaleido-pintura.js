// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Seis faixas do espectro desenham os traços. S muda a simetria; N limpa a tinta.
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
uniform float pixelScale, inkVisible;
uniform float axes, nextAxes, symmetryMix, rotation;
uniform float opticsTime, bass, treble;
uniform vec3 opticalEffects;
const float TAU = 6.2831853;
vec3 paintAt(vec2 uv) {
  return texture2D(ink,uv).rgb;
}
vec3 mirror(float phase, float radius, float count) {
  float cell = phase*count/TAU+.5;
  float fold = abs(fract(cell)*2.-1.);
  float reflectedAngle = fold*TAU/8.;
  vec2 ray = vec2(cos(reflectedAngle),sin(reflectedAngle));
  float distance = radius*.365;
  vec2 uv = .5+distance*ray;
  if (max(opticalEffects.x,max(opticalEffects.y,opticalEffects.z))<=0.) {
    return paintAt(uv);
  }

  float facet = floor(cell)*TAU/count;
  float interior = smoothstep(0.,.2,min(fold,1.-fold));
  float pulse = sin(facet*3.+opticsTime*.73);
  float stretch = 1.+opticalEffects.x*interior*(.10+.15*bass)*pulse;
  uv = .5+distance*stretch*ray;
  vec3 direct = paintAt(uv);

  // The elongated lobe and the softer transverse lobe mimic astigmatic glare.
  if(opticalEffects.y>0.) {
    float tilt = .44*sin(opticsTime*.49)+interior*.55*pulse;
    vec2 across = vec2(-ray.y,ray.x);
    vec2 axis = ray*cos(tilt)+across*sin(tilt);
    vec2 crossAxis = vec2(-axis.y,axis.x);
    float spread = .004+radius*.006+treble*.012;
    vec3 nearGlow = paintAt(uv+axis*spread)+paintAt(uv-axis*spread);
    vec3 farGlow = paintAt(uv+axis*spread*2.35)+paintAt(uv-axis*spread*2.35);
    vec3 crossGlow = paintAt(uv+crossAxis*spread*.63)+paintAt(uv-crossAxis*spread*.63);
    vec3 halo = .31*nearGlow+.18*farGlow+.13*crossGlow;
    direct += halo*opticalEffects.y*.58;
  }

  // A dim return image reflects across the facet and lands farther out.
  if(opticalEffects.z>0.) {
    vec2 returnRay = vec2(ray.x+ray.y,ray.x-ray.y)*.70710678;
    float returnScale = .79+.09*sin(facet*2.-opticsTime*.94);
    vec3 reflected = paintAt(.5+returnRay*distance*returnScale);
    float reflectance = interior*smoothstep(.10,.30,radius)
      *(1.-smoothstep(.84,1.05,radius))*(.10+.15*treble+.055*pulse);
    direct += opticalEffects.z*reflectance*reflected*vec3(.75,.91,1.);
  }
  return direct;
}
void main() {
  vec2 p=(2.*gl_FragCoord.xy-resolution)*pixelScale;
  p.y=-p.y;
  float radiusSquared=dot(p,p);
  vec3 paper=mix(vec3(.008,.004,.022),vec3(.024,.010,.045),exp(-radiusSquared*3.));
  if(inkVisible<=0.) {
    gl_FragColor=vec4(paper,1.);
    return;
  }

  float r=sqrt(radiusSquared);
  float phase=atan(p.y,p.x+1e-7)-rotation;
  if(opticalEffects.x>0.) {
    float bend=(.13+.16*bass)*sin(2.*phase-opticsTime*.63);
    bend+=.085*sin(3.*phase+opticsTime*.36);
    phase+=bend*opticalEffects.x;
  }
  vec3 trace=mirror(phase,r,axes);
  if(axes!=nextAxes&&symmetryMix>0.) {
    trace=mix(trace,mirror(phase,r,nextAxes),symmetryMix);
  }
  vec3 light=pow(max(trace-.006,0.),vec3(.86));
  vec3 color=paper+(1.-paper)*(1.-exp(-light*(1.48+.38*treble)));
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
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,paper.width,paper.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  const uniforms = Object.fromEntries(['ink','resolution','pixelScale','inkVisible','axes','nextAxes','symmetryMix','rotation','opticsTime','bass','treble','opticalEffects'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.uniform1i(uniforms.ink,0);

  s.paint = {canvas, gl, pen, paper, program, buffer, uniforms,
    levels:window.avsSpectralDraw.bands.map(()=>0),
    pigment:window.avsSpectralDraw.bands.map(()=>0),
    axes:8, nextAxes:8, mix:1, time:0, rotation:0,
    effectClock:0, phrase:-1, effect:-1, hasPaint:false};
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
const random=a.random||Math.random;
readBands(a,state.levels,dt);
const visualDt=Math.max(0,Math.min(.075,a.dt??dt));
const attack=1-Math.exp(-dt*15);
const release=1-Math.exp(-dt*5);
for(let index=0;index<bands.length;index++){
  const level=state.levels[index];
  const pigment=state.pigment[index];
  state.pigment[index]+=(level-pigment)*(level>pigment?attack:release);
}
const energy=Math.max(...state.pigment);
state.time+=visualDt;
state.timbreClock=(state.timbreClock??0)+visualDt*(.074+energy*.28);
const low=state.pigment[0]*.68+state.pigment[1]*.32;
const upper=state.pigment[4]*.45+state.pigment[5]*.55;
state.optics ??= {time:0,bass:0,treble:0};
const optics=state.optics;
const opticalResponse=1-Math.exp(-dt*5);
optics.bass+=(low-optics.bass)*opticalResponse;
optics.treble+=(upper-optics.treble)*opticalResponse;
optics.time+=visualDt*(.48+optics.bass*.58);
const colorShift=perlin(state.timbreClock*.63,3.7+upper*.31)*185;
const fiber=perlin(state.timbreClock*.71,9.3+low*.47);
const dye=perlin(state.timbreClock*.44,20.1+energy*.50);
state.rotation=(state.rotation+visualDt*(.08+energy*.23))%(Math.PI*2);
// The rounded envelope leaves a clean passage between effects. Music sets
// the pace through the noise field and how strongly the accent comes through.
state.effectClock+=visualDt*Math.max(0,energy-.04)*.42;
const phrase=Math.floor(state.effectClock);
const position=state.effectClock-phrase;
const turnSymmetry=()=>{
  state.axes=state.nextAxes;
  const choices=[5,6,8,10,12,16].filter(n=>n!==state.axes);
  state.nextAxes=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
  state.mix=0;
};
if(phrase!==state.phrase){
  const selector=perlin(phrase*.79+.43,7.31+low*.6+upper*.8);
  // Step by at least one so adjacent passages always have distinct accents.
  state.effect=(state.effect+1+Math.min(6,Math.max(0,Math.floor(3.5+selector*10))))%8;
  state.phrase=phrase;
  state.shifted=false;
}
const strengthNoise=perlin(state.effectClock*1.7,15.2+low*.75+upper);
const envelope=fade(Math.min(1,position/.24))*fade(Math.min(1,(1-position)/.30));
const strength=envelope*Math.min(1,energy*2)*Math.max(0,Math.min(1,.72+strengthNoise*.85));
if(state.mix===1){
  if(a.keyboard?.pressed('KeyS')){
    turnSymmetry();
  }else if(state.effect===7&&!state.shifted&&strength>.16){
    turnSymmetry();
    state.shifted=true;
  }
}
state.mix=Math.min(1,state.mix+dt*.56);
if(state.mix===1)state.axes=state.nextAxes;

const clear=a.keyboard?.pressed('KeyN');
if(clear){
  state.levels.fill(0);
  state.pigment.fill(0);
}
state.hasPaint=!clear&&energy>=.022;
if(state.hasPaint){
  // The pigment envelopes soften each stroke independently.
  pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
  const wedge=Math.PI/4;
  pen.save();pen.translate(512,512);
  for(let index=0;index<bands.length;index++){
    const level=state.pigment[index];
    if(level<.022)continue;
    const hue=(360+18+index*58+colorShift+perlin(state.timbreClock*.71,index*.83+42)*68)%360;
    const color='hsl('+hue+','+(67+upper*22)+'%,'+(61+dye*15+level*13)+'%)';
    const shape=perlin(state.timbreClock+index*.36,12.7+upper*.43);
    const localCurl=perlin(state.timbreClock*.88,index*.61+31.4+low*.39);
    const curlTravel=Math.sin(state.timbreClock*(.91+index*.076)+index*1.43);
    const anchor=index*.19+state.timbreClock*.38;
    const angle=wedge*(.49+.21*Math.sin(state.time*(.83+index*.074)+index)+shape*.27);
    const r=Math.max(3,8+index*63+level*36+(10+index*9)*(curlTravel*.8+perlin(anchor,62.1)*.68));
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    const opacity=Math.min(.91,(level-.022)*2.4);
    pen.fillStyle=pen.strokeStyle=color;
    pen.lineCap='round';
    const vein=(offset,reach,width)=>{
      const from=angle+offset;
      const to=angle-offset*.42+shape*.18;
      const start=Math.max(2,r-11),end=r+reach;
      const curl=angle+localCurl*(.24+level*.16)+offset;
      const bendR=start+(end-start)*(.46+curlTravel*.28);
      const returnR=start+(end-start)*(.78+curlTravel*.13);
      pen.lineWidth=width;
      pen.beginPath();pen.moveTo(Math.cos(from)*start,Math.sin(from)*start);
      pen.bezierCurveTo(Math.cos(curl)*bendR,Math.sin(curl)*bendR,Math.cos(angle-shape*.28)*returnR,Math.sin(angle-shape*.28)*returnR,Math.cos(to)*end,Math.sin(to)*end);
      pen.stroke();
    };
    pen.globalAlpha=opacity;
    vein(0,14+level*56,.9+level*4);

    pen.globalAlpha=opacity*strength*.72;
    if(strength<=.01||state.mix<1)continue;
    if(state.effect===0){
      const offset=wedge*(.1+fiber*.08);
      vein(-offset,34+level*32,.7+level*2);
      vein(offset,48+level*28,.7+level*2);
    }else if(state.effect===1){
      const size=5+level*20;
      const halo=pen.createRadialGradient(x,y,0,x,y,size);
      halo.addColorStop(0,color);
      halo.addColorStop(1,'hsla('+hue+',82%,67%,0)');
      pen.fillStyle=halo;
      pen.fillRect(x-size,y-size,size*2,size*2);
    }else if(state.effect===2){
      pen.lineWidth=1+level*4;
      pen.beginPath();pen.moveTo(x,y);
      const bend=angle+wedge*(.15+shape*.42+localCurl*.41);
      pen.quadraticCurveTo(Math.cos(bend)*(r+24),Math.sin(bend)*(r+24),Math.cos(angle)*(r+22+level*52),Math.sin(angle)*(r+22+level*52));
      pen.stroke();
    }else if(state.effect===3){
      const count=(a.shaderTier??3)<2?1:3;
      for(let i=0;i<count;i++){
        const dotAngle=angle+(i-1)*.11+perlin(anchor,53.7+i)*.16;
        const distance=r+12+i*10+perlin(anchor,58.1+i)*18;
        pen.beginPath();
        pen.arc(Math.cos(dotAngle)*distance,Math.sin(dotAngle)*distance,.8+level*(2+i),0,Math.PI*2);
        pen.fill();
      }
    }
  }
  pen.restore();
}

const w=Math.max(1,Math.round(p.width*(a.shaderScale??1))),h=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.width!==w)canvas.width=w;
if(canvas.height!==h)canvas.height=h;
if(state.hasPaint){
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,paper);
}
gl.viewport(0,0,w,h);
gl.uniform2f(uniforms.resolution,w,h);
gl.uniform1f(uniforms.pixelScale,1/Math.hypot(w,h));
gl.uniform1f(uniforms.inkVisible,state.hasPaint?1:0);
gl.uniform1f(uniforms.axes,state.axes);
gl.uniform1f(uniforms.nextAxes,state.nextAxes);
gl.uniform1f(uniforms.symmetryMix,state.mix*state.mix*(3-2*state.mix));
gl.uniform1f(uniforms.rotation,state.rotation);
gl.uniform1f(uniforms.opticsTime,optics.time);
gl.uniform1f(uniforms.bass,optics.bass);
gl.uniform1f(uniforms.treble,optics.treble);
const opticalStrength=state.hasPaint&&state.mix===1?strength:0;
gl.uniform3f(uniforms.opticalEffects,
  state.effect===4?opticalStrength:0,
  state.effect===5?opticalStrength:0,
  state.effect===6?opticalStrength:0);
gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
