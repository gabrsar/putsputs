// @putsputs-canvas-webgl
// @putsputs-blendable
// FRACTAL / Mandelbrot, deriva suave e paleta espectral.
/* global p, a, s */
const dt=Math.min(a.dt||1/60,.06),w=p.width,h=p.height;
const audio=window.avsShaderAudio(a,s);
// Slow per-frequency tissue envelopes: motion belongs to the fractal,
// never to a beat-driven camera or full-frame transform.
if(!s.fractalLife)s.fractalLife=new Float32Array(12);
for(let i=0;i<12;i++){
 const target=Math.max(0,Math.min(1,audio.spectrum[i]||0));
 s.fractalLife[i]+=(target-s.fractalLife[i])*(1-Math.exp(-dt/(target>s.fractalLife[i]?.62:1.35)));
}
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

if(!s.g){
  s.g=p.createGraphics(64,64,p.WEBGL);s.g.pixelDensity(1);s.g.setAttributes('antialias',true);s.dispose=()=>{s.g.canvas.remove();s.g.remove();};
  s.shader=s.g.createShader(`
    precision highp float;
    attribute vec3 aPosition;attribute vec2 aTexCoord;varying vec2 uv;
    void main(){uv=aTexCoord;gl_Position=vec4(aPosition.xy*2.0-1.0,0.,1.);}
  `,`
    precision highp float;varying vec2 uv;
    uniform float quality, pigment;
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
    vec3 sampleFractal(vec2 tex){
      vec2 q=(tex-.5)*vec2(resolution.x/resolution.y,1.)*2.7/cameraZoom+cameraCenter;
      float rootAngle=atan(q.y,q.x),rootRadius=length(q);
      float branch=tissueBand(rootAngle),neighbor=tissueBand(rootAngle+.52);
      vec2 z=vec2(0.);
      vec2 c=q;
      float n=100.;float trap=10.;
      for(int i=0;i<100;i++){
        if(float(i)>=64.+12.*quality)break;
        z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
        // Only the first few orbits color the ink. Late chaotic orbits can flicker.
        if(i<8)trap=min(trap,abs(length(z)-.54)+float(i)*.013);
        if(dot(z,z)>128.){n=float(i);break;}
      }
      float smoothN=n<100.?n+1.-log2(max(.01,log2(max(1.01,length(z))))):100.;
      vec3 night=mix(vec3(.012,.022,.066),vec3(.038,.11,.15),exp(-rootRadius*1.7));
      vec3 ink=mix(night,vec3(.025,.16,.19),exp(-trap*7.)*(.4+.38*branch));
      float tone=clamp(smoothN/42.,0.,1.);
      vec3 color=mix(vec3(.019,.027,.077),vec3(.12,.57,.64),pow(tone,.72));
      color=mix(color,vec3(.95,.53,.27),smoothstep(.30,.75,tone));
      float contour=.5+.5*cos(log2(2.+max(smoothN,0.))*12.);
      color*=.79+contour*(.18+neighbor*.21);
      return mix(color,ink,smoothstep(49.,87.,smoothN));
    }
    void main(){
      vec2 d=.44/resolution;
      vec3 color=sampleFractal(uv);
      if(quality>=3.)color=.25*(color+sampleFractal(uv+vec2(-d.x,-d.y))+sampleFractal(uv+vec2(d.x,-d.y))+sampleFractal(uv+vec2(0.,d.y)));
      else if(quality>=2.)color=.5*(sampleFractal(uv-d)+sampleFractal(uv+d));
      color*=vec3(1.+pigment,1.,1.-pigment);
      gl_FragColor=vec4(1.-exp(-color*1.12),1.);
    }
  `);
}
// Passeio em coordenadas complexas: deslocamento e zoom têm limites de velocidade.
if(!s.travel)s.travel={x:-.55,y:.02,logZoom:Math.log(1.05),clock:0,waypoint:0,next:18};
const cam=s.travel;cam.clock+=dt*(.35+audio.phrase*.65);
const route=[[-.55,.02],[-.74,.15],[-.32,.52],[.18,.36],[-1.05,.04],[-.70,-.32],[-.16,.71],[-1.23,.08]];
if(cam.clock>cam.next){cam.waypoint=(cam.waypoint+1)%route.length;cam.next=cam.clock+24+audio.center*18;}
const target=route[cam.waypoint],zoom=Math.exp(cam.logZoom);
const desiredZoom=1.2+audio.phrase*.65+(.5+.5*Math.sin(cam.clock*.09))*.5;
const desiredLog=Math.log(Math.min(4.2,desiredZoom));
// No máximo ~4,5% de zoom por segundo; sem rotação ou pulsação por batida.
cam.logZoom+=Math.max(-dt*.045,Math.min(dt*.045,(desiredLog-cam.logZoom)*(1-Math.exp(-dt/4))));
const dx=target[0]-cam.x,dy=target[1]-cam.y,length=Math.hypot(dx,dy);
const limit=dt*.035/zoom;
if(length>1e-7){const move=Math.min(limit,length*(1-Math.exp(-dt/5)));cam.x+=dx/length*move;cam.y+=dy/length*move;}
const g=s.g,rw=Math.max(1,Math.round(w*(a.shaderScale??1))),rh=Math.max(1,Math.round(h*(a.shaderScale??1)));
if(g.width!==rw||g.height!==rh)g.resizeCanvas(rw,rh);
g.clear();g.resetMatrix();g.shader(s.shader);g.noStroke();
s.shader.setUniform('lifeDetail',Array.from(s.fractalLife));
s.shader.setUniform('resolution',[g.width,g.height]);
s.shader.setUniform('cameraCenter',[cam.x,cam.y]);
s.shader.setUniform('cameraZoom',Math.exp(cam.logZoom));
s.shader.setUniform('quality',a.shaderTier??3);
s.shader.setUniform('pigment',.055*Math.sin(cam.clock*.19)+.035*(audio.center-.5));
g.rect(0,0,1,1);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(g.canvas);
else{p.background(2,3,10);p.imageMode(p.CORNER);p.image(g,0,0,w,h);}
