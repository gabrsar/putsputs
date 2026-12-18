// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// FRACTAL / Julia, variação do parâmetro complexo com o som.
/* global p, a, s */
const visualDt=Math.max(0,Math.min(a.dt??1/60,.06));
const dt=Math.max(0,Math.min(a.analysisDt??visualDt,.06)),w=p.width,h=p.height;
const audio=window.avsShaderAudio(a,s);
// Slow per-frequency tissue envelopes: motion belongs to the fractal,
// never to a beat-driven camera or full-frame transform.
if(!s.fractalLife)s.fractalLife=new Float32Array(12);
for(let i=0;i<12;i++){
 const target=Math.max(0,Math.min(1,audio.spectrum[i]||0));
 s.fractalLife[i]+=(target-s.fractalLife[i])*(1-Math.exp(-dt/(target>s.fractalLife[i]?.62:1.35)));
}
const low=audio.body[0];
const high=audio.body[2];


const JULIA=true;
if(!s.shader){
  s.shader=ShaderStudio.compile(`#version 300 es
    precision highp float;
    out vec4 fragColor;
    uniform float quality, pigment, model;
    uniform vec2 accents,orbitPalette;
    uniform float spectralAccent;
    uniform vec4 lifeDetail[3],orbitPhases;
    uniform vec2 resolution,cameraCenter,juliaParameter;
    uniform float cameraZoom,time,isJulia;
    // Constant uniform-array indices keep this branch map portable to WebGL 1.
    // Adjacent frequency regions blend across the angular seam in world space.
    float tissueBand(float angle){
      float x=mod((angle+3.14159265)*1.90985932,12.);
      vec4 a=max(vec4(0.),1.-abs(vec4(0.,1.,2.,3.)-x));
      vec4 b=max(vec4(0.),1.-abs(vec4(4.,5.,6.,7.)-x));
      vec4 c=max(vec4(0.),1.-abs(vec4(8.,9.,10.,11.)-x));
      return dot(lifeDetail[0],a)+dot(lifeDetail[1],b)+dot(lifeDetail[2],c)
           +lifeDetail[0].x*max(0.,1.-abs(x-12.));
    }
    vec3 sampleFractal(vec2 tex){
      vec2 q=(tex-.5)*vec2(resolution.x/resolution.y,1.)*2.7/cameraZoom+cameraCenter;
      float rootAngle=atan(q.y,q.x),rootRadius=length(q);
      float branch=tissueBand(rootAngle),neighbor=tissueBand(rootAngle+.52);
      float mantle=smoothstep(.10,.55,rootRadius)*exp(-rootRadius*.38);
      vec2 tangent=vec2(-q.y,q.x)/max(rootRadius,1e-6);
      // Julia arms have more elastic lateral motion; Mandelbrot receives a
      // sub-percent domain perturbation, retaining its cardioid and satellites.
      float amplitude=isJulia>.5?.016:.0045;
      q+=tangent*(branch-neighbor)*mantle*amplitude;
      q+=q*branch*mantle*(isJulia>.5?.006:.0018);
      vec2 z=isJulia>.5?q:vec2(0.);
      vec2 c=isJulia>.5?juliaParameter:q;
      // Each arm gets a bounded complex-parameter offset, filtered over seconds.
      if(isJulia>.5)c+=vec2(branch-neighbor,branch*.6-neighbor*.35)*.0019*mantle;
      float n=0.;float trap=10.,crossTrap=10.,petalTrap=10.,stripes=0.,branchGlow=0.,radius=0.;
      vec2 orbitWeight=vec2(1.);
      int iterationLimit=int(ceil(64.+12.*quality));
      for(int i=0;i<100;i++){
        if(i>=iterationLimit)break;
        z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
        float orbitSquare=dot(z,z);
        vec2 unit=orbitSquare>1e-30?z*inversesqrt(orbitSquare):vec2(1.,0.);
        // Only the early Julia generations deform: tiny local curls propagate
        // into the existing self-similar structure without noisy late iterations.
        if(isJulia>.5&&i<5){
          float localNote=tissueBand(atan(z.y,z.x));
          z+=vec2(-z.y,z.x)*localNote*.00075/(1.+dot(z,z));
        }
        float radiusSquared=i<5?dot(z,z):orbitSquare;
        radius=sqrt(radiusSquared);
        float orbitTrap=abs(radius-.6);
        branchGlow+=exp(-orbitTrap*24.)*orbitWeight.x;
        trap=min(trap,orbitTrap);
        crossTrap=min(crossTrap,min(abs(z.x-.12),abs(z.y+.08)));
        // Complex powers give the same angular harmonics without atan/sin/cos in the orbit loop.
        vec2 second=vec2(unit.x*unit.x-unit.y*unit.y,2.*unit.x*unit.y);
        vec2 third=vec2(second.x*unit.x-second.y*unit.y,second.x*unit.y+second.y*unit.x);
        vec2 fifth=vec2(third.x*second.x-third.y*second.y,third.x*second.y+third.y*second.x);
        float petals=.44+.10*dot(fifth,orbitPhases.xy);
        petalTrap=min(petalTrap,abs(radius-petals));
        stripes+=dot(third,orbitPhases.zw)*orbitWeight.y;
        // Advance the same exponential weights with one multiply per component.
        orbitWeight*=vec2(.91393119,.90483742);
        if(radiusSquared>128.){n=float(i);break;}
      }
      float smoothN=n>0.?n+1.-log2(max(.01,log2(max(1.01,radius)))):0.;
      float tone=clamp(smoothN/55.,0.,1.);
      vec3 pal=mix(vec3(.025,.055,.11),vec3(.12,.54,.58),pow(tone,.65));
      pal=mix(pal,vec3(.94,.84,.64),smoothstep(.40,.95,tone));
      pal=n>0.?pal:vec3(.008,.015,.035);
      pal=mix(pal,pal.bgr,orbitPalette.x);
      vec3 ink=.5+.5*cos(vec3(.3,2.4,4.4)+stripes*.25+orbitPalette.y);
      float veins=exp(-crossTrap*65.),petals=exp(-petalTrap*46.);
      float ornament=isJulia>.5?petals:veins;
      float fine=isJulia>.5?veins:petals;
      pal+=ink*ornament*(.025+branch*.12);
      pal+=ink.bgr*branchGlow*branch*.012*(.4+neighbor);
      pal+=ink.bgr*fine*(.012+neighbor*.075);
      pal+=vec3(.035,.065,.075)*exp(-trap*18.)*(1.+dot(accents,vec2(1.8,.65)));
      // Color flows along the Julia petal traps, revealing branch topology.
      float sap=pow(.5+.5*sin(stripes*.7-time*.24),10.);
      pal+=ink*petals*sap*(.025+accents.x*.10+spectralAccent*.09);
      if(model>.5){
        float strand=exp(-petalTrap*115.)*(.40+.60*smoothstep(.03,.65,tone))+.42*exp(-crossTrap*107.);
        float stipple=pow(.5+.5*cos(stripes*.39),8.)*exp(-trap*42.);
        vec3 paper=mix(vec3(.010,.020,.034),vec3(.045,.115,.145),tone);
        pal=paper+vec3(.72,.82,.89)*strand*(.24+.36*branch+.13*spectralAccent)
          +vec3(.47,.27,.14)*stipple*(.12+.27*neighbor);
      }
      return pal;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/resolution;
      vec2 d=.30/resolution;
      vec3 color;
      if(quality>=3.)color=.25*(sampleFractal(uv)+sampleFractal(uv+vec2(-d.x,-d.y))+sampleFractal(uv+vec2(d.x,-d.y))+sampleFractal(uv+vec2(0.,d.y)));
      else if(quality>=2.)color=.5*(sampleFractal(uv-d)+sampleFractal(uv+d));
      else color=sampleFractal(uv);
      color*=vec3(1.+pigment,1.,1.-pigment);
      // All accents belong to the orbit geometry, not a screen-space overlay.
      fragColor=vec4(1.-exp(-color*1.12),1.);
    }
  `);
  s.dispose=s.shader.dispose;
}
// Passeio em coordenadas complexas: deslocamento e zoom têm limites de velocidade.
if(!s.travel)s.travel={x:JULIA?0:-.55,y:.02,logZoom:Math.log(1.05),low:0,high:0,clock:0,waypoint:0,next:18};
const cam=s.travel;
cam.clock+=visualDt*(.35+audio.phrase*.65);
if(!s.fractalAccents)s.fractalAccents=new Float32Array(2);
for(let i=0;i<2;i++){
  const target=audio.attack[i+1];
  const current=s.fractalAccents[i];
  s.fractalAccents[i]+=(target-current)*(1-Math.exp(-dt/(target>current?.16:.55)));
}
for(const [key,value]of [['low',low],['high',high]])cam[key]+=(value-cam[key])*(1-Math.exp(-dt/2.8));
const route=JULIA?[[0,.02],[-.50,.13],[.42,-.13],[-.25,-.30],[.18,.32],[-.61,-.06],[.32,.24],[.06,-.42]]:
  [[-.55,.02],[-.74,.15],[-.32,.52],[.18,.36],[-1.05,.04],[-.70,-.32],[-.16,.71],[-1.23,.08]];
if(cam.clock>cam.next){cam.waypoint=(cam.waypoint+1)%route.length;cam.next=cam.clock+24+audio.center*18;}
const target=route[cam.waypoint],zoom=Math.exp(cam.logZoom);
const desiredZoom=1.2+audio.phrase*.65+(.5+.5*Math.sin(cam.clock*.09))*.5;
const desiredLog=Math.log(Math.min(4.2,desiredZoom));
// No máximo ~4,5% de zoom por segundo; sem rotação ou pulsação por batida.
cam.logZoom+=Math.max(-dt*.045,Math.min(dt*.045,(desiredLog-cam.logZoom)*(1-Math.exp(-dt/4))));
const dx=target[0]-cam.x,dy=target[1]-cam.y,length=Math.hypot(dx,dy);
const limit=dt*.035/zoom;
if(length>1e-7){const move=Math.min(limit,length*(1-Math.exp(-dt/5)));cam.x+=dx/length*move;cam.y+=dy/length*move;}
const model=a.presetParams?.model??0;
const view=window.avsFractalBungee(s,dt,[cam.x,cam.y,cam.logZoom],
 [[-.34,.50,4.3],[.485,-.19,4.8],[-.64,-.31,4.4],[.105,.54,4.6]],audio.phrase,Boolean(model&2));
const rw=Math.max(1,Math.round(w*a.shaderScale)),rh=Math.max(1,Math.round(h*a.shaderScale));
const petalPhase=audio.journey*.16,stripePhase=audio.journey*.12;
for(const [name,value]of Object.entries({
  lifeDetail:s.fractalLife,accents:s.fractalAccents,spectralAccent:s.fractalLife[6],
  orbitPhases:[Math.cos(petalPhase),-Math.sin(petalPhase),Math.sin(stripePhase),Math.cos(stripePhase)],
  orbitPalette:[audio.center*.32,audio.journey*.23],
  resolution:[rw,rh],time:cam.clock,juliaParameter:[-.73+Math.sin(cam.clock*.025)*.012+cam.low*.009,.245+cam.high*.016],
  isJulia:JULIA?1:0,cameraCenter:view.slice(0,2),cameraZoom:Math.exp(view[2])
}))s.shader.setUniform(name,value);
s.shader.setUniform('quality',a.shaderTier??3);
s.shader.setUniform('model',model&1);
s.shader.setUniform('pigment',.055*Math.sin(cam.clock*.19)+.035*(audio.center-.5));
s.shader.draw(p,a);
