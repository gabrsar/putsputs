// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @element-color 338
// A música pinta em seis camadas. S muda a simetria e C limpa a tinta.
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
uniform float axes, nextAxes, symmetryMix, rotation, model, refraction, pigmentRings;
vec3 mirror(vec2 p, float radius, float count) {
  float sector=6.2831853/count;
  float azimuth=atan(p.y,p.x+1e-7)-rotation;
  if (mod(floor(model/2.),2.)==1.) azimuth+=radius*radius*(2.2+.65*refraction);
  float angle=abs(mod(azimuth+sector*.5,sector)-sector*.5)*count*.25;
  vec2 axis=vec2(cos(angle),sin(angle));
  vec2 samplePoint=.5+radius*axis*.365;
  vec3 trace=texture2D(ink,samplePoint).rgb;
  if (mod(model,2.)==1.) {
    float reflectedRadius=.64-radius*.69;
    vec3 reflected=texture2D(ink,.5+reflectedRadius*vec2(axis.x,-axis.y)*.365).rgb;
    float wall=smoothstep(.23,.32,radius)*(1.-smoothstep(.65,.94,radius));
    trace+=reflected*vec3(.52,.72,.89)*wall*.67;
  }
  if (mod(floor(model/2.),2.)==1.) {
    float bevel=smoothstep(.15,.75,sin(angle*2.));
    vec2 split=axis*radius*(.012+.015*refraction)*bevel;
    trace.r=texture2D(ink,samplePoint+split).r;
    trace.b=texture2D(ink,samplePoint-split).b;
  }
  return trace;
}
void main() {
  vec2 p=(2.*gl_FragCoord.xy-resolution)/length(resolution);
  p.y=-p.y;
  float r=length(p);
  p*=1.+pigmentRings*sin(r*55.);
  r=length(p);
  vec3 trace=mirror(p,r,axes);
  if(symmetryMix>0.&&axes!=nextAxes)trace=mix(trace,mirror(p,r,nextAxes),symmetryMix);
  float peak=max(trace.r,max(trace.g,trace.b));
  float coverage=smoothstep(.040,.16,peak);
  vec3 pigment=trace/max(peak,.001);
  pigment=pow(pigment,vec3(1.26))*pow(peak,.74);
  vec3 paper=mix(vec3(.008,.004,.022),vec3(.024,.010,.045),exp(-r*r*3.));
  vec3 color=mix(paper,pigment,coverage);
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
  const uniforms = Object.fromEntries(['ink','resolution','axes','nextAxes','symmetryMix','rotation','model','refraction','pigmentRings'].map(name=>[name,gl.getUniformLocation(program,name)]));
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
const travel=Math.max(0,Math.min(.1,a.dt??dt));
const random=a.random||Math.random;
readBands(a,state.levels,dt);
const energy=Math.max(...state.levels);
const wetnessTarget=a.reducedMotion?0:energy;
state.wetness=(state.wetness??0)+(wetnessTarget-(state.wetness??0))*(1-Math.exp(-dt/.64));
state.time+=travel;
state.timbreClock=(state.timbreClock??0)+dt*(.074+energy*.33);
const low=state.levels[0]*.68+state.levels[1]*.32;
const upper=state.levels[4]*.45+state.levels[5]*.55;
const colorShift=perlin(state.timbreClock*.63,3.7+upper*.31)*(a.presetParams?.pigmentShift??185);
const fiber=perlin(state.timbreClock*.71,9.3+low*.47);
const dye=perlin(state.timbreClock*.44,20.1+energy*.50);
state.rotation=(state.rotation+travel*(a.presetParams?.rotationRate??1)*(.08+energy*.3))%(Math.PI*2);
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
    const hue=a.elementHue?.(index)??(360+18+index*58+colorShift+perlin(state.timbreClock*.71,index*.83+42)*68)%360;
    const color='hsl('+hue+','+(67+upper*22)+'%,'+(61+dye*15+level*13)+'%)';
    const shape=perlin(state.timbreClock+index*.36,12.7+upper*.43);
    const localCurl=perlin(state.timbreClock*.88,index*.61+31.4+low*.39);
    const curlTravel=Math.sin(state.timbreClock*(.91+index*.076)+index*1.43);
    const anchor=index*.19+state.timbreClock*.38;
    if(level<.022)continue;
    const angle=wedge*(.49+.27*Math.sin(state.time*(.83+index*.074)+index)+shape*.27);
    const radius=8+index*63+level*23+(10+index*9)*(curlTravel*.8+perlin(anchor,62.1)*.68);
    const r=Math.max(3,radius);
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    const load=level*(.78+.22*Math.sin(index*.81+state.timbreClock*4+fiber));
    pen.fillStyle=pen.strokeStyle=color;
    pen.globalAlpha=Math.min(.82,level*paintDt*48);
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

const w=Math.max(1,Math.round(p.width*(a.shaderScale??1))),h=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.width!==w)canvas.width=w;
if(canvas.height!==h)canvas.height=h;
if(state.dirty){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paper);
  state.dirty=false;
}
gl.viewport(0,0,w,h);
gl.uniform2f(uniforms.resolution,w,h);
const model=a.presetParams?.model??0;
const fixedAxes=model&4?6:model&8?12:model&16?5:0;
gl.uniform1f(uniforms.axes,fixedAxes||state.axes);
gl.uniform1f(uniforms.nextAxes,fixedAxes||state.nextAxes);
gl.uniform1f(uniforms.symmetryMix,state.mix*state.mix*(3-2*state.mix));
gl.uniform1f(uniforms.rotation,state.rotation);
gl.uniform1f(uniforms.model,model);
gl.uniform1f(uniforms.refraction,upper);
gl.uniform1f(uniforms.pigmentRings,model&32?.09:state.wetness*(a.presetParams?.paintWetRingDepth??.018));
gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
