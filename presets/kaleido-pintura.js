// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// A música pinta em seis camadas. S muda a simetria; N limpa a tinta.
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
uniform float axes, nextAxes, symmetryMix, rotation;
vec3 mirror(vec2 p, float radius, float count) {
  float sector=6.2831853/count;
  float angle=abs(mod(atan(p.y,p.x+1e-7)-rotation+sector*.5,sector)-sector*.5);
  angle *= count / 4.;
  return texture2D(ink,.5+radius*vec2(cos(angle),sin(angle))*.365).rgb;
}
void main() {
  vec2 p=(2.*gl_FragCoord.xy-resolution)/length(resolution);
  p.y=-p.y;
  float r=length(p);
  vec3 trace=mirror(p,r,axes);
  if(symmetryMix>0.&&axes!=nextAxes)trace=mix(trace,mirror(p,r,nextAxes),symmetryMix);
  float peak=max(trace.r,max(trace.g,trace.b));
  float coverage=smoothstep(.075,.19,peak);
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
  const uniforms = Object.fromEntries(['ink','resolution','axes','nextAxes','symmetryMix','rotation'].map(name=>[name,gl.getUniformLocation(program,name)]));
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
const {bands,readBands}=window.avsSpectralDraw;
const dt=Math.max(0,Math.min(.05,a.analysisDt??a.dt??0));
const random=a.random||Math.random;
readBands(a,state.levels,dt);
const energy=Math.max(...state.levels);
state.time+=dt;
state.rotation=(state.rotation+dt*(.08+energy*.3))%(Math.PI*2);
state.dwell+=dt;
if(state.mix===1&&(a.keyboard?.pressed('KeyS')||(state.dwell>10&&energy>.13))){
  state.axes=state.nextAxes;
  const choices=[5,6,8,10,12,16].filter(n=>n!==state.axes);
  state.nextAxes=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
  state.mix=0;state.dwell=0;
}
state.mix=Math.min(1,state.mix+dt*.65);
if(a.keyboard?.pressed('KeyN')){
  pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
  state.ink=0;state.dirty=true;
}
if(state.ink>0&&state.ink<=.002&&energy<=.01){
  pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);
  state.ink=0;state.dirty=true;
}
state.paintDt=Math.min(.05,(state.paintDt??0)+dt);
if(state.paintDt>=1/60&&(state.ink>.002||energy>.01)){
  const paintDt=state.paintDt;
  state.paintDt=0;
  state.ink=Math.max(energy,state.ink*Math.exp(-paintDt*1.5));
  pen.fillStyle='rgba(0,0,0,'+(1-Math.exp(-paintDt*1.68))+')';
  pen.fillRect(0,0,1024,1024);
  state.dirty=true;
  const wedge=Math.PI/4;
  pen.save();pen.translate(512,512);
  pen.globalCompositeOperation='source-over';
  for(let index=0;index<bands.length;index++){
    const level=state.levels[index],color=bands[index][2];
    if(level<.022)continue;
    const angle=wedge*(.50+.35*Math.sin(state.time*(1.15+index*.12)+index));
    const radius=11+index*66+level*21+(9+index*5)*Math.sin(state.time*(1.3+index*.12)+index);
    const r=Math.max(3,radius);
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    pen.fillStyle=pen.strokeStyle=color;
    pen.globalAlpha=Math.min(.82,level*paintDt*48);
    // Fine veins follow the earlier brushwork with an independent phase.
    for(let strand=0;strand<3;strand++){
      const phase=state.time*(.71+index*.19)+strand*.88+index;
      const offset=(strand-1)*wedge*.14;
      const from=angle+offset+.075*Math.sin(phase);
      const to=angle-offset*.42+.13*Math.sin(phase+.84);
      const start=Math.max(2,r-11-strand*7),end=r+31+strand*14;
      pen.lineWidth=.65+level*(strand===1?2.1:.85);
      pen.globalAlpha=Math.min(.72,level*paintDt*(strand===1?39:21));
      pen.beginPath();pen.moveTo(Math.cos(from)*start,Math.sin(from)*start);
      pen.quadraticCurveTo(Math.cos(angle)*r,Math.sin(angle)*r,Math.cos(to)*end,Math.sin(to)*end);
      pen.stroke();
    }
    pen.globalAlpha=Math.min(.82,level*paintDt*48);
    if(index<2){
      const halo=pen.createRadialGradient(x,y,0,x,y,8+level*29);
      halo.addColorStop(0,color+'ae');halo.addColorStop(1,color+'00');
      pen.fillStyle=halo;pen.fillRect(x-38,y-38,76,76);
    }else if(index<4){
      pen.lineWidth=1+level*4;pen.lineCap='round';
      pen.beginPath();pen.moveTo(x,y);
      const bend=angle+wedge*(.16+.14*Math.sin(state.time*3));
      pen.quadraticCurveTo(Math.cos(bend)*(r+24),Math.sin(bend)*(r+24),Math.cos(angle)*(r+52),Math.sin(angle)*(r+52));pen.stroke();
    }else{
      for(let i=0;i<((a.shaderTier??3)<2?1:3);i++){
        const a=angle+(random()-.5)*wedge*.65,d=r+(random()-.5)*54;
        pen.beginPath();pen.arc(Math.cos(a)*d,Math.sin(a)*d,.5+random()*level*3.5,0,Math.PI*2);pen.fill();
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
gl.uniform1f(uniforms.axes,state.axes);
gl.uniform1f(uniforms.nextAxes,state.nextAxes);
gl.uniform1f(uniforms.symmetryMix,state.mix*state.mix*(3-2*state.mix));
gl.uniform1f(uniforms.rotation,state.rotation);
gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
