// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
// The leading lip is live. Behind it, a continuous surface carries the last
// 16 spectra away from the lip, in analysis seconds, independent of orbit.
const bins=768, rows=16, opts=a.presetParams??{};
const dt=Math.min(.1,Math.max(0,a.analysisDt??a.dt??1/60));
const calm=!!a.reducedMotion;
const step=calm?0:Math.min(.25,Math.max(0,a.dt??dt));
const follow=(x,y,t)=>x+(y-x)*-Math.expm1(-dt/t);
const interval=Math.max(.1,opts.cochleaHistory??.165);
if(!s.gl){
  const spokes=192, contours=156;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
  if(!gl)throw Error('Cóclea 3D requer WebGL 2');
  s.gl=gl;
  s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
  function program(vert,frag,names){
    const handle=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(handle,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(handle);
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle));
    const result={handle};
    for(const name of names.split(' '))result[name]=gl.getUniformLocation(handle,name);
    return result;
  }
  s.mesh=program(`
    layout(location=0) in float level;
    uniform int pass;
    uniform vec4 view, lens, waves[2];
    uniform float treble;
    uniform vec3 motion, lighting;
    out vec3 pos, dye;
    out vec2 grid;
    out vec4 signal;
    const float tau=6.2831853;
    float hash(float n){return fract(52.982*fract(.06711056*n+.00583715*floor(n*.138)));}
    float surge(float x,vec2 event){
      float d=x-event.x;
      return event.y*exp(-d*d*460.);
    }
    void project(float a,float r,float y){
      pos=vec3(cos(a)*r,y,sin(a)*r);
      float z=3.32+pos.z*view.z-y*view.w;
      vec2 xy=vec2(pos.x,pos.z*view.w+y*view.z);
      xy=mat2(lens.z,lens.w,-lens.w,lens.z)*xy;
      gl_Position=vec4((xy+vec2(lens.y,.073))*lens.x/vec2(view.y,1.),z-3.32,z);
    }
    // A continuous bed extends beneath all four turns, even with no input.
    // Spacing grows towards the horizon to keep the near field finely drawn.
    void ground(){
      int i=gl_VertexID%${spokes+1}, j=gl_VertexID/${spokes+1};
      float k=float(i%${spokes}),row=float(j);
      float r=row*(.007+.00018*row);
      float phi=tau*k/${spokes}., t=motion.x;
      float grain=hash(k+row*17.+motion.y);
      float a=phi+view.x+.013*sin(5.*phi+3.*r)+.012*(grain-.5);
      float ripple=r*25.8-phi+.78*sin(5.*phi+4.*r)+.4*sin(9.*phi-r*3.);
      float rise=smoothstep(.68,1.48,r);
      float ridge=sin(ripple)+.56*sin(2.*ripple+9.*phi)+.33*sin(17.*phi-4.*r);
      float y=-.326+.17*min(r,1.9)+rise*.098;
      y+=smoothstep(.02,.38,r)*(.03*ridge+.033*(grain-.5)+.046*sin(4.*phi+6.*r));
      float glimmer=.5+.5*cos(2.*phi+r*3.+.14*t);
      vec3 floorColor=mix(vec3(.22,.12,.74),vec3(.018,.72,.9),glimmer);
      float ember=smoothstep(.2,1.,cos(a+2.7+.095*t))*(1.-lighting.y);
      dye=mix(floorColor,vec3(.95,.24,.093),ember*.83);
      grid=vec2(float(i),row);
      float fade=(.32+.24*rise)*(.73+.23*ridge)*smoothstep(.015,.32,r);
      signal=vec4(.085,0.,fade,grain);
      project(a,r,y);
    }
    void main(){
      if(pass==2){ground();return;}
      int i=gl_VertexID%${bins},j=gl_VertexID/${bins};
      float x=float(i)/${bins}., age=max(0.,float(j-1))/${rows}.;
      float u=4.*x, phi=u*tau, t=motion.x;
      float grain=hash(float(i)*2.3+motion.y);
      // Only the luminous subset can contribute to the additive pass.
      if(pass==1&&grain<=.63){
        gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=1.;
        return;
      }
      float dust=hash(float(gl_VertexID)+motion.y);
      float lip=exp(-age*4.2);
      float taper=smoothstep(0.,.018,x)*(1.-smoothstep(.947,1.,x));
      float r=.068+.96*x+.212*age*mix(.13,1.,taper);
      float y=.22*r-.18-.084*exp(-r*6.);
      float a=phi+view.x+.029*sin(3.*phi+8.*x)+.015*age;
      float front=surge(x,waves[0].xy)+surge(x,waves[0].zw)
                 +surge(x,waves[1].xy)+surge(x,waves[1].zw);
      float amp=level*taper;
      // Fluted shell beneath the sampled ridges. The front face falls
      // into the throat, with a separate strand along its top.
      float bend=sin(3.*phi+.72*t+7.*x+age*2.3);
      float fold=sin(9.*phi-.57*t+age*3.6+19.*x);
      float cut=sin(19.*phi+age*5.+x*11.);
      float shell=.045*bend+.019*fold+.009*cut+.016*(grain-.5);
      float relief=(.143+.118*r)*amp*(.85+.22*grain+.145*fold+.11*cut);
      y+=taper*(shell*(.61+.6*lip)+.051*lip-.045*age*age)+relief;
      r+=taper*(.021*bend+.009*fold+.003*(dust-.5));
      if(j==0){y-=taper*(.135+.68*relief);r-=.028*taper;}
      vec3 base=mix(vec3(.34,.13,1.),vec3(.018,.75,1.),smoothstep(-.64,.45,sin(a+2.6*x+.21*t)));
      base=mix(base,vec3(.046,1.,.72),.83*smoothstep(.05,1.,sin(2.*a-3.*x+.35*t)));
      float fire=smoothstep(.18,.92,cos(a+.62+3.*x+.19*t));
      base=mix(base,mix(vec3(1.,.038,.17),vec3(1.,.44,.069),fire*fire),fire);
      // The descent warms the glass. From above the same ridges
      // refract a much cooler sky, with gold only in the moving wave.
      base=mix(base,mix(vec3(.88,.032,.19),vec3(1.,.48,.065),fire),lighting.x*(.18+.62*fire));
      vec3 ice=mix(vec3(.055,.14,.99),vec3(.015,1.,.79),.5+.5*sin(a+9.*x-.31*t));
      base=mix(base,ice,.91*lighting.y);
      base=mix(base,vec3(1.,.59,.17),lighting.y*front*.72);
      dye=mix(base,vec3(1.,.96,.92),.024+.135*amp+.19*front);
      float fade=smoothstep(.0,.91,taper)*(1.-.93*smoothstep(.55,1.,age));
      fade*=1.-lighting.z*.63*(1.-lip);
      signal=vec4(amp,front,fade,grain);
      grid=vec2(float(i),float(j-1));
      if(pass==1){
        // Spindrift leaves the crests on treble transients.
        float flight=fract(dust*31.+t*(.09+.115*grain));
        float alive=sin(flight*3.141593);
        y+=flight*(.027+.16*dust+.19*amp);
        r+=flight*(dust-.5)*.095;
        a+=flight*.084;
        signal.z*=alive*(.005+amp+.74*treble+front)*smoothstep(.63,.94,grain);
        float sparkle=smoothstep(.955,.996,dust)*smoothstep(.4,.84,treble+front)*alive;
        signal.w=sparkle;
        gl_PointSize=clamp((.73+3.15*dust*dust+amp*2.8+sparkle*12.)*motion.z,1.,52.);
      }
      project(a,r,y);
    }`,`
    uniform int pass;
    in vec3 pos,dye;
    in vec2 grid;
    in vec4 signal;
    out vec4 color;
    void main(){
      float amp=signal.x,front=signal.y,fade=signal.z;
      if(pass==1){
        vec2 q=gl_PointCoord-.5;
        float core=exp(-dot(q,q)*(15.+signal.w*116.));
        float star=signal.w>0.?exp(-51.*min(abs(q.x),abs(q.y))-6.5*length(q)):0.;
        color=vec4((dye+.35)*fade*(core+.8*star*signal.w),1.);
        return;
      }
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
      float glint=dot(n,normalize(vec3(.23,.84,-.49)));
      float g2=glint*glint, g4=g2*g2;
      glint=g4*g4*g4*g2;
      float facet=abs(dot(n,vec3(.45,.76,.46)));
      vec3 lattice=vec3(grid,grid.x+grid.y);
      vec3 d=abs(fract(lattice+.5)-.5), px=fwidth(lattice);
      vec3 dist=d/max(px,vec3(.0001));
      vec3 wire=(1.-smoothstep(0.,1.12,dist))*(1.-smoothstep(.45,1.3,px));
      float radial=wire.x,ring=wire.y,lace=wire.z;
      float edge=1.-smoothstep(.0,1.65,abs(grid.y)/max(.0001,px.y));
      float bead=(1.-smoothstep(.0,1.55,length(dist.xy)))*(1.-smoothstep(.24,.65,max(px.x,px.y)));
      float thread=.42*ring+.23*radial+.19*lace+.47*bead;
      float face=.028+.095*facet+.205*glint;
      if(pass==2)edge=0.;
      float wall=smoothstep(-1.,0.,grid.y);
      if(grid.y<0.){
        face=.018+.095*wall*wall;
        thread=radial*(.08+.42*signal.w);
      }
      // Reduce the contribution of unresolved wires near the throat.
      float density=smoothstep(.23,.86,max(px.x,px.y));
      float power=(.52+amp*1.35+front*1.28)*(1.-.33*density);
      vec3 c=dye*(face+thread)*power;
      c+=(dye+.26)*edge*(1.+amp+.82*front);
      c+=vec3(.79,.94,1.)*(glint*amp*.32+bead*(.07+.38*front));
      color=vec4(c*fade*wall,1.);
    }`,'view lens motion treble waves pass lighting');
  // One strip per row. All tiers reference the same FFT, history and
  // positions, so the quality controller never resets a wave or a sample.
  const indices=new Uint16Array(2*((2*bins+1)*(rows+1)+(2*(spokes+1)+1)*contours));
  let offset=0;
  function strips(width,height,stride,skirt){
    const start=offset;
    // Keep the lip and its vertical skirt even at the lightest setting.
    for(let j=0;j<height;){
      const next=skirt&&j===0?1:Math.min(height,j+stride);
      for(let x=0;x<width-1;x+=stride){
        indices[offset++]=j*width+x;
        indices[offset++]=next*width+x;
      }
      indices[offset++]=(j+1)*width-1;
      indices[offset++]=(next+1)*width-1;
      indices[offset++]=65535; // fixed primitive restart in WebGL 2
      j=next;
    }
    return {start:start*2,count:offset-start,stride};
  }
  s.shell=[1,2,4].map(stride=>strips(bins,rows+1,stride,true));
  s.ground=[1,2,4].map(stride=>strips(spokes+1,contours,stride,false));
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.subarray(0,offset),gl.STATIC_DRAW);
  s.data=new Float32Array((rows+2)*bins);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  // WebGL validates the level attribute for ground vertices as well.
  gl.bufferData(gl.ARRAY_BUFFER,Math.max(s.data.length,(spokes+1)*(contours+1))*4,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,1,gl.FLOAT,false,0,0);

  const screen=`
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  s.reduce=program(screen,`
    in vec2 uv;
    uniform sampler2D src;
    uniform vec2 delta;
    out vec4 color;
    void main(){
      vec2 d=delta;
      color=.25*(texture(src,uv+d)+texture(src,uv-d)+texture(src,uv+vec2(d.x,-d.y))+texture(src,uv-vec2(d.x,-d.y)));
    }`,'src delta');
  // Combine only the soft light at quarter size. Save the edge falloff
  // in alpha and leave all fine wires and sparkles at full resolution.
  s.light=program(screen,`
    in vec2 uv;
    uniform sampler2D closeLight, haze, aura;
    uniform vec2 sky;
    out vec4 color;
    void main(){
      vec2 q=uv-.5,p=q*vec2(sky.x,1.);
      float falloff=1.-.4*smoothstep(.12,.79,dot(q,q)*2.);
      vec3 halo=texelFetch(closeLight,ivec2(gl_FragCoord.xy),0).rgb*.52
               +texture(haze,uv).rgb*.68+texture(aura,uv).rgb*.91;
      vec3 c=vec3(.003,.006,.017)+vec3(.033,.051,.123)*exp(-4.*dot(p,p)-4.*abs(p.y));
      c+=halo*(.82+sky.y)*falloff/(1.+.45*max(halo.r,max(halo.g,halo.b)));
      color=vec4(sqrt(c*.75),falloff);
    }`,'closeLight haze aura sky');
  gl.useProgram(s.light.handle);
  gl.uniform1i(s.light.closeLight,1);
  gl.uniform1i(s.light.haze,2);
  gl.uniform1i(s.light.aura,3);
  s.finish=program(screen,`
    in vec2 uv;
    uniform sampler2D scene, light;
    out vec4 color;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec3 fine=texelFetch(scene,ivec2(gl_FragCoord.xy),0).rgb;
      vec4 glow=texture(light,uv);
      vec3 c=fine*(1.58*glow.a)+glow.rgb*glow.rgb*(1./.75);
      color=vec4(1.-exp(-c*vec3(1.06,1.,1.11))+(hash(gl_FragCoord.xy)-.5)/255.,1.);
    }`,'scene light');
  gl.useProgram(s.finish.handle);
  gl.uniform1i(s.finish.light,4);
  s.depth=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,s.depth);
  s.targets=[1,4,16,48,4].map((div,i)=>{
    const texture=gl.createTexture(),fb=gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(div===1)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,s.depth);
    return {div,texture,fb};
  });
  s.frequency=Float32Array.from({length:bins},(_,i)=>25*760**(i/(bins-1)));
  s.indices=new Uint32Array(bins);
  s.weights=new Float64Array(bins);
  s.history=new Float32Array((rows+1)*bins);
  s.peak=new Float32Array(bins);
  s.phase=s.spin=s.clock=s.pan=s.age=s.shot=s.dive=s.bank=s.ice=s.rest=0;
  s.span=8;
  s.waves=new Float32Array([2,0,2,0,2,0,2,0]);
  s.ready=s.fluxReady=true;
}
const gl=s.gl,canvas=gl.canvas,mesh=s.mesh;
const w=Math.max(1,Math.round(p.width*a.shaderScale)),h=Math.max(1,Math.round(p.height*a.shaderScale));
if(w!==s.w||h!==s.h){
  canvas.width=s.w=w;canvas.height=s.h=h;
  for(const [i,target] of s.targets.entries()){
    gl.activeTexture(gl.TEXTURE0+i);
    target.w=Math.max(1,Math.round(w/target.div));target.h=Math.max(1,Math.round(h/target.div));
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,target.w,target.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  }
  gl.bindRenderbuffer(gl.RENDERBUFFER,s.depth);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
}
const fft=a.spectrum,binHz=a.binHz||24000/fft.length,quiet=a.level<=.0001;
const gain=opts.cochleaGain??1,history=s.history,data=s.data;
const attack=-Math.expm1(-dt/.068),release=-Math.expm1(-dt/.31);
// Only a change of analyser resolution needs a new frequency mapping.
if(s.binHz!==binHz||s.fftLength!==fft.length){
  s.binHz=binHz;s.fftLength=fft.length;
  for(let i=0;i<bins;i++){
    const f=Math.min(fft.length-1,s.frequency[i]/binHz);
    s.indices[i]=Math.floor(f);
    s.weights[i]=f-s.indices[i];
  }
}
let last=0;
for(let i=0;i<bins;i++){
  // Spread the bass over the inner turn. Catch narrow peaks between
  // vertices at the wide end of the log scale.
  const k=s.indices[i],weight=s.weights[i];
  let v=(fft[k]||0)*(1-weight)+(fft[k+1]||0)*weight;
  for(let b=last+1;b<=k;b++)v=Math.max(v,fft[b]);
  last=k;
  // Live spectrum values are dB-scaled. Expand their upper range
  // without lifting the microphone floor into a permanent wall.
  const value=a.audioMode==='demo'?v*(3.6+5*(i/(bins-1))):v*(.42+1.48*v);
  const level=quiet?0:Math.tanh(value*gain);
  const now=data[bins+i];
  data[i]=data[bins+i]=now+(level-now)*(level>now?attack:release);
  s.peak[i]=Math.max(s.peak[i],data[i]);
}
s.phase+=dt/interval;
if(s.phase>=1){
  history.copyWithin(bins,0,rows*bins);
  history.set(s.peak);
  s.peak.fill(0);
  s.phase-=1;
}
const phase=s.phase;
for(let i=0;i<rows*bins;i++)data[i+bins*2]=history[i+bins]+phase*(history[i]-history[i+bins]);

const live=window.avsShaderAudio(a.dt===dt?a:{...a,dt},s),[low,mid,high]=live.body;
const waves=s.waves,flux=quiet?0:a.rhythm?.onset||0;
for(let i=0;i<waves.length;i+=2){
  waves[i]=Math.min(2,waves[i]+dt*.60);
  if(calm)waves[i+1]=0;
}
const hit=Math.max(live.attack[0],.72*live.attack[1]);
if(hit<.36)s.ready=true;
if(flux<.08)s.fluxReady=true;
const strike=(s.ready&&hit>.47||s.fluxReady&&flux>.26)&&!quiet&&dt>0;
if(hit>.47)s.ready=false;
if(flux>.26)s.fluxReady=false;
// Four slots cover the entire trip even at the shortest accepted spacing.
if(strike&&waves[0]>.46&&!calm){
  waves.copyWithin(2,0,6);
  waves[0]=0;waves[1]=Math.min(1,Math.max(hit,flux*2.2)*.72);
}
// Let the next real accent cue an approach, a high pass, then a release.
if(!calm&&!quiet&&step>0){
  s.age+=dt;
  if(s.age>=s.span&&strike){
    s.shot=(s.shot+1)%4;s.age=0;
    const rhythm=a.rhythm;
    const beat=rhythm?.confidence>.45&&rhythm.bpm>=60&&rhythm.bpm<=190?60/rhythm.bpm:.51;
    s.span=Math.max(6,beat*[20,16,20,16][s.shot]);
  }
}
const active=!calm&&!quiet;
s.dive=follow(s.dive,active?[0,1,.32,.03][s.shot]:0,2.2);
s.ice=follow(s.ice,active&&s.shot===2?1:0,1.95);
s.rest=follow(s.rest,active&&s.shot===3?1:0,1.9);
s.bank=follow(s.bank,active?[0,-.075,.098,.014][s.shot]:0,2.45);
s.pan=follow(s.pan,live.pan,.86);
s.clock+=step;
s.spin+=step*(opts.cochleaOrbit??.055)*(1+.4*low+.34*s.dive);
const aspect=w/h,portrait=Math.max(0,Math.min(1,(1.08-aspect)*1.65));
const sway=(opts.cochleaTiltDepth??.065)*Math.sin((opts.cochleaTiltPace??.105)*s.clock);
const tilt=.74+.18*portrait+(calm?0:sway+1.93*s.bank);
const stage=Math.min(5.14,(3.62+portrait*1.36)*aspect);
const scale=stage*(1+(calm?0:.195*s.dive+.035*live.phrase-.085*s.rest));
const bank=(calm?0:s.bank+.023*s.pan)+portrait*.41;
gl.bindFramebuffer(gl.FRAMEBUFFER,s.targets[0].fb);
gl.viewport(0,0,w,h);
gl.clearColor(0,0,0,1);
gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
gl.enable(gl.DEPTH_TEST);
gl.useProgram(mesh.handle);
gl.uniform4f(mesh.view,s.spin,aspect,Math.cos(tilt),Math.sin(tilt));
gl.uniform4f(mesh.lens,scale,calm?0:s.pan*.049,Math.cos(bank),Math.sin(bank));
gl.uniform3f(mesh.motion,s.clock,(a.seed??1337)%1024,Math.min(w,h)/820);
gl.uniform1f(mesh.treble,high);
gl.uniform3f(mesh.lighting,s.dive,s.ice,s.rest);
gl.uniform4fv(mesh.waves,waves);
const tier=a.shaderTier??3;
const shell=s.shell[tier>=2?0:tier===1?1:2];
const ground=s.ground[tier===3?0:tier===2?1:2];
// Decimate geometry only. A narrow peak between retained vertices
// must still reach the crest, without changing the stored spectrum.
let levels=data;
if(shell.stride>1){
  s.coarse??=new Float32Array(data.length);
  levels=s.coarse;
  // The intermediate tier still draws particles at the original indices.
  if(tier===1)levels.set(data);
  const stride=shell.stride;
  for(let row=0;row<data.length;row+=bins){
    for(let k=row;k<row+bins;k+=stride){
      let peak=data[k];
      for(let i=1;i<stride;i++)peak=Math.max(peak,data[k+i]);
      levels[k]=peak;
    }
    levels[row+bins-1]=data[row+bins-1];
  }
}
gl.bufferSubData(gl.ARRAY_BUFFER,0,levels);
gl.uniform1i(mesh.pass,0);
gl.drawElements(gl.TRIANGLE_STRIP,shell.count,gl.UNSIGNED_SHORT,shell.start);
gl.uniform1i(mesh.pass,2);
gl.drawElements(gl.TRIANGLE_STRIP,ground.count,gl.UNSIGNED_SHORT,ground.start);
if(tier>0){
  gl.uniform1i(mesh.pass,1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE);
  gl.depthMask(false);
  gl.drawArrays(gl.POINTS,bins,bins*(tier===1?5:rows+1));
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}
// No later pass reads depth. Tile-based GPUs can discard it on chip.
gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);
gl.disable(gl.DEPTH_TEST);
gl.useProgram(s.reduce.handle);
// The targets keep their own texture units across frames.
for(let i=1;i<=3;i++){
  const target=s.targets[i];
  gl.bindFramebuffer(gl.FRAMEBUFFER,target.fb);
  gl.viewport(0,0,target.w,target.h);
  gl.uniform1i(s.reduce.src,i-1);
  gl.uniform2f(s.reduce.delta,.25/target.w,.25/target.h);
  gl.drawArrays(gl.TRIANGLES,0,3);
}
gl.useProgram(s.light.handle);
gl.bindFramebuffer(gl.FRAMEBUFFER,s.targets[4].fb);
gl.viewport(0,0,s.targets[4].w,s.targets[4].h);
gl.uniform2f(s.light.sky,aspect,.19*mid);
gl.drawArrays(gl.TRIANGLES,0,3);
gl.useProgram(s.finish.handle);
gl.bindFramebuffer(gl.FRAMEBUFFER,null);
gl.viewport(0,0,w,h);
gl.drawArrays(gl.TRIANGLES,0,3);
// The entire image lives in WebGL. No transparent 2D overlay to clear or composite.
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
