// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
// One instanced draw for the entire spiral. Each row stores a frozen spectrum.
const bins=384, rows=12, interval=(a.presetParams?.cochleaHistory??0.125);
if(!s.gl){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true});
  if(!gl)throw Error('Cóclea 3D requer WebGL 2');
  s.gl=gl;
  s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
    precision highp float;
    layout(location=0) in float energy;
    layout(location=1) in float vertex;
    uniform int model;
    uniform vec4 view;
    out vec2 uv;
    out vec3 pigment;
    out float top, light, age, depth;
    const int corners[6]=int[6](0,1,2,2,1,3);
    void main(){
      // Last instance fills only the pixels left uncovered by the terrain.
      if(gl_InstanceID==${rows*bins}){
        uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        gl_Position=gl_VertexID<3?vec4(uv*2.-1.,.99,1.):vec4(2.,2.,2.,1.);
        age=-1.;
        return;
      }
      int face=int(vertex)/6;
      int id=corners[int(vertex)%6];
      uv=vec2(id%2,id/2);
      float x=float(gl_InstanceID%${bins})/${bins}.;
      age=float(gl_InstanceID/${bins});
      float r=.075+.91*x+.013*age;
      float angle=25.132741*x+view.x;
      float lift=0.;
      if((model&1)!=0){
        r=.20+.205*floor(4.*x)+.013*age;
        lift=.063*floor(4.*x)-.09;
      }
      if((model&2)!=0)r*=.86+.14*cos(7.*(angle-view.x)+3.*x);
      if((model&4)!=0){
        r=.69+.018*age+.16*x;
        lift=.86*(x-.5);
      }
      vec2 axis=vec2(cos(angle),sin(angle));
      vec2 tangent=vec2(-axis.y,axis.x);
      vec2 local=uv-.5;
      top=face==4?1.:0.;
      // Four walls and a lid, with a narrow gap between adjacent keys.
      vec2 plane=face==4?local:face<2?vec2(local.x,float(face)-.5):vec2(float(face-2)-.5,local.x);
      vec2 pos=axis*(r+plane.y*.012)+tangent*(plane.x*r*.061);
      float height=.012+.32*energy*energy+.032*energy;
      float y=height*(face==4?1.:uv.y)-.105+lift;
      float z=3.25+pos.y*view.z-y*view.w;
      float vertical=pos.y*view.w+y*view.z;
      float scale=min(2.31/view.w,2.52*view.y);
      if((model&4)!=0)scale*=.85;
      if((model&32)!=0)scale=min(2.55,2.55*view.y);
      gl_Position=vec4(scale*pos.x/view.y,scale*(vertical+.15),z-3.25,z);
      depth=z;
      light=face==4?1.:face<2?.32+.17*axis.x:.15+.09*axis.y;
      pigment=.53+.47*cos(vec3(.2,2.05,4.1)+x*5.25+energy*.6);
      if((model&16)!=0) pigment=mix(vec3(.03,.65,1.),vec3(1.,.19,.025),smoothstep(.2,.84,energy));
      pigment*=.32+energy*.85;
    }`);
  attach(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    precision highp int;
    in vec2 uv;
    in vec3 pigment;
    in float top,light,age,depth;
    uniform int model;
    uniform vec2 skyMotion;
    uniform vec4 view;
    out vec4 color;
    void main(){
      if(age<0.){
        vec2 p=(uv-.5)*vec2(view.y,1.);
        vec2 cell=p*92.;
        float seed=fract(sin(dot(floor(cell),vec2(61.37,137.51)))*1478.);
        float star=smoothstep(.965,1.,seed)*(1.-smoothstep(.01,.15,length(fract(cell)-.5)));
        float mist=exp(-3.*dot(p,p)-6.*abs(p.y));
        vec3 sky=vec3(.004,.006,.024)+vec3(.075,.11,.23)*mist;
        if((model&128)!=0){
          float arc=p.y-.24+.08*sin(5.*p.x+skyMotion.x)+.04*cos(13.*p.x-skyMotion.x);
          float veil=exp(-9.*abs(arc))*(.58+.22*sin(91.*p.x+6.*arc)+.2*sin(147.*p.x-3.*arc));
          sky+=mix(vec3(.03,.68,.49),vec3(.42,.08,.85),smoothstep(-.08,.14,arc))*veil*(.55+skyMotion.y);
        }
        sky+=vec3(.56,.76,1.)*star*(.6+.38*sin(view.x*4.+seed*178.));
        color=vec4(sky,1.);
        return;
      }
      vec2 d=min(uv,1.-uv)/max(fwidth(uv),vec2(.0001));
      float edge=1.-smoothstep(.05,.85,min(d.x,d.y));
      float scan=1.-step(.5,age);
      float cap=top+(1.-top)*pow(uv.y,8.);
      vec3 c=pigment*(light*(.33+.67*cap)+edge*.38);
      c+=vec3(.42,.87,1.)*cap*(.08*edge+scan*.83);
      c+=pigment*.38*scan*(.3+.7*edge);
      // Ambient occlusion at the feet and a brushed highlight on the lids.
      float baseShade=mix(.56,1.,smoothstep(.0,.38,uv.y));
      // A travelling reflection sweeps the lids without moving a recorded key.
      float tilt=sin(skyMotion.x+age*.21);
      float foil=exp(-abs(uv.x+(.37+.11*tilt)*uv.y-.64+.14*tilt)*9.);
      c*=mix(baseShade,1.,top);
      c+=mix(pigment,vec3(.78,.93,1.),.32)*foil*top*.28;
      if((model&8)!=0)c=.15*c+edge*(pigment*1.65+vec3(.06,.16,.24))+cap*scan*.55;
      c*=1.-.05*age;
      c=mix(c,vec3(.021,.026,.075),smoothstep(2.7,4.6,depth)*.56);
      color=vec4(c,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  s.view=gl.getUniformLocation(program,'view');
  s.model=gl.getUniformLocation(program,'model');
  s.sky=gl.getUniformLocation(program,'skyMotion');
  // The final instance draws the sky. WebGL validates its attribute too,
  // even though that branch never reads the energy value.
  s.data=new Float32Array(rows*bins+1);
  // Keep an active per-vertex attribute alongside the instanced spectrum.
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,Uint8Array.from({length:30},(_,i)=>i),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1,1,gl.UNSIGNED_BYTE,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,s.data.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,1,gl.FLOAT,false,0,0);
  gl.vertexAttribDivisor(0,1);
  s.elapsed=0;
  s.spin=0;
}
const gl=s.gl,canvas=gl.canvas;
const w=Math.max(1,Math.round(p.width*a.shaderScale)),h=Math.max(1,Math.round(p.height*a.shaderScale));
if(canvas.width!==w)canvas.width=w;
if(canvas.height!==h)canvas.height=h;
gl.viewport(0,0,w,h);
gl.clearColor(.006,.009,.028,1);
gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const dt=Math.min(.1,Math.max(0,a.analysisDt??a.dt??1/60));
if(s.historyInterval!==undefined && s.historyInterval!==interval){
  s.elapsed*=interval/s.historyInterval;
}
s.historyInterval=interval;
s.elapsed+=dt;
if(s.elapsed>=interval){
  s.data.copyWithin(bins,0,(rows-1)*bins);
  s.elapsed-=interval;
}
const fft=a.spectrum;
for(let i=0;i<bins;i++){
  const x=i/bins;
  const f=(.002+.96*x*x)*Math.max(0,fft.length-1);
  const k=Math.floor(f);
  const target=Math.min(1,(a.presetParams?.cochleaGain??1)*((fft[k]||0)*(1-f+k)+(fft[k+1]||0)*(f-k)));
  s.data[i]+=(target-s.data[i])*(-Math.expm1(-dt/(target>s.data[i]?.038:.23)));
}
const model=a.presetParams?.model??0;
if(!(model&64))s.spin+=(a.dt??1/60)*((a.presetParams?.cochleaOrbit??0.085)+.13*(a.bass||0));
const tilt=model&32?1.46:model&64?.62:.62+(a.presetParams?.cochleaTiltDepth??.09)*Math.sin((a.presetParams?.cochleaTiltPace??.16)*a.time);
gl.uniform1i(s.model,model);
gl.uniform2f(s.sky,a.time*.19,a.mid||0);
gl.uniform4f(s.view,s.spin,w/h,Math.cos(tilt),Math.sin(tilt));
gl.bufferSubData(gl.ARRAY_BUFFER,0,s.data);
gl.drawArraysInstanced(gl.TRIANGLES,0,30,rows*bins+1);
p.drawingContext.clearRect(0,0,p.width,p.height);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas,true);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
