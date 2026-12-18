// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// FRACTAL / Mandelbrot, deriva suave e paleta espectral.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),w=p.width,h=p.height;
const analysisDt=Math.max(0,Math.min(a.analysisDt??dt,.06));
const audio=window.avsShaderAudio(a,s);
// Slow per-frequency tissue envelopes: motion belongs to the fractal,
// never to a beat-driven camera or full-frame transform.
if(!s.fractalLife)s.fractalLife=new Float32Array(12);
const attack=1-Math.exp(-analysisDt/.85),release=1-Math.exp(-analysisDt/1.65);
for(let i=0;i<12;i++){
 const target=Math.max(0,Math.min(1,audio.spectrum[i]||0));
 s.fractalLife[i]+=(target-s.fractalLife[i])*(target>s.fractalLife[i]?attack:release);
}


if(!s.shader){
  s.shader=ShaderStudio.compile(`#version 300 es
    precision highp float;
    out vec4 fragColor;
    uniform float quality, pigment, model;
    uniform vec4 lifeDetail[3];
    uniform vec2 resolution,cameraCenter;
    uniform float cameraZoom;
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
    vec2 orbit(vec2 z,vec2 c){
      return vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
    }
    vec3 inkColor(vec2 c,float angle){
      // Only ink uses the first eight orbit samples. Escaping contour pixels
      // can skip the trap entirely, and proven interior pixels only run this loop.
      vec2 z=vec2(0.);
      float trap=10.;
      for(int i=0;i<8;i++){
        z=orbit(z,c);
        trap=min(trap,abs(length(z)-.54)+float(i)*.013);
      }
      vec3 night=mix(vec3(.012,.022,.066),vec3(.038,.11,.15),exp(-length(c)*1.7));
      if(model>.5)return vec3(.008,.019,.031)+vec3(.015,.045,.061)*exp(-trap*7.);
      return mix(night,vec3(.025,.16,.19),exp(-trap*7.)*(.4+.38*tissueBand(angle)));
    }
    vec3 sampleFractal(vec2 tex){
      vec2 c=(tex-.5)*vec2(resolution.x/resolution.y,1.)*2.7/cameraZoom+cameraCenter;
      float angle=atan(c.y,c.x);
      // The main cardioid and period-two bulb cannot escape.
      vec2 shifted=c-vec2(.25,0.);
      float q2=dot(shifted,shifted);
      vec2 bulb=c+vec2(1.,0.);
      if(q2*(q2+shifted.x)<.25*c.y*c.y-.000002 || dot(bulb,bulb)<.0625-.000002){
        return inkColor(c,angle);
      }
      vec2 z=vec2(0.);
      float smoothN=100.;
      int steps=int(ceil(64.+12.*quality));
      for(int i=0;i<100;i++){
        if(i>=steps)break;
        z=orbit(z,c);
        float radius2=dot(z,z);
        if(radius2>128.){
          smoothN=float(i)+1.-log2(.5*log2(radius2));
          break;
        }
      }
      if(smoothN>=87.)return inkColor(c,angle);
      float tone=clamp(smoothN/42.,0.,1.);
      vec3 color=mix(vec3(.019,.027,.077),vec3(.12,.57,.64),pow(tone,.72));
      color=mix(color,vec3(.95,.53,.27),smoothstep(.30,.75,tone));
      float contour=.5+.5*cos(log2(2.+max(smoothN,0.))*12.);
      color*=.79+contour*(.18+tissueBand(angle+.52)*.17);
      if(model>.5){
        float altitude=log2(2.+max(smoothN,0.));
        float minor=pow(.5+.5*cos(altitude*18.),9.);
        float major=pow(.5+.5*cos(altitude*6.),16.);
        float voice=tissueBand(angle+.52);
        color=mix(vec3(.017,.036,.067),vec3(.045,.135,.15),tone)
          +vec3(.15,.52,.55)*minor*(.31+.39*voice)+vec3(.60,.39,.15)*major*.55;
      }
      if(smoothN<=49.)return color;
      return mix(color,inkColor(c,angle),smoothstep(49.,87.,smoothN));
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/resolution;
      vec2 d=.44/resolution;
      vec3 color;
      if(quality>=3.){
        color=.25*(sampleFractal(uv)+sampleFractal(uv+vec2(-d.x,-d.y))
          +sampleFractal(uv+vec2(d.x,-d.y))+sampleFractal(uv+vec2(0.,d.y)));
      }else if(quality>=2.){
        color=.5*(sampleFractal(uv-d)+sampleFractal(uv+d));
      }else{
        color=sampleFractal(uv);
      }
      color*=vec3(1.+pigment,1.,1.-pigment);
      fragColor=vec4(1.-exp(-color*1.12),1.);
    }
  `);
  s.dispose=s.shader.dispose;
}
// Passeio em coordenadas complexas: deslocamento e zoom têm limites de velocidade.
if(!s.travel)s.travel={x:-.55,y:.02,logZoom:Math.log(1.05),clock:0,waypoint:0,next:18};
const cam=s.travel;
cam.clock+=dt*(.5+audio.phrase*.35);
const route=[[-.55,.02],[-.74,.15],[-.32,.52],[.18,.36],[-1.05,.04],[-.70,-.32],[-.16,.71],[-1.23,.08]];
if(cam.clock>cam.next){cam.waypoint=(cam.waypoint+1)%route.length;cam.next=cam.clock+24+audio.center*18;}
const target=route[cam.waypoint],zoom=Math.exp(cam.logZoom);
const desiredZoom=1.28+audio.phrase*.4+(.5+.5*Math.sin(cam.clock*.09))*.5;
const desiredLog=Math.log(Math.min(4.2,desiredZoom));
// No máximo ~3,5% de zoom por segundo; sem rotação ou pulsação por batida.
cam.logZoom+=Math.max(-dt*.035,Math.min(dt*.035,(desiredLog-cam.logZoom)*(1-Math.exp(-dt/4))));
const dx=target[0]-cam.x,dy=target[1]-cam.y,length=Math.hypot(dx,dy);
const limit=dt*.035/zoom;
if(length>1e-7){const move=Math.min(limit,length*(1-Math.exp(-dt/5)));cam.x+=dx/length*move;cam.y+=dy/length*move;}
const model=a.presetParams?.model??0;
const view=window.avsFractalBungee(s,dt,[cam.x,cam.y,cam.logZoom],
 [[-.743643887,.131825904,5.6],[-.10109636,.95628651,5.2],[-1.25066,.02012,5.2],[-.77568377,.13646737,5.1]],audio.phrase,Boolean(model&2));
const rw=Math.max(1,Math.round(w*a.shaderScale)),rh=Math.max(1,Math.round(h*a.shaderScale));
s.shader.setUniform('lifeDetail',s.fractalLife);
s.shader.setUniform('resolution',[rw,rh]);
s.shader.setUniform('cameraCenter',view.slice(0,2));
s.shader.setUniform('cameraZoom',Math.exp(view[2]));
s.shader.setUniform('quality',a.shaderTier??3);
s.shader.setUniform('model',model&1);
s.shader.setUniform('pigment',.045*Math.sin(cam.clock*.19)+.024*(audio.center-.5));
s.shader.draw(p,a);
