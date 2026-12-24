// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// FRACTAL / escape-time sets and instanced recursive curves.
/* global p, a, s */
const framing=(a.presetParams?.fractalScale??1);
const model=a.presetParams?.model??0,shape=model&1020,response=model&523264;
const channels=response||(1024|2048|4096|16384|32768|65536|131072|262144);
const formula=channels&1024,paint=channels&2048,depth=channels&4096;
const spin=channels&16384,impact=channels&32768;
const visualDt=Math.max(0,Math.min((response?a.analysisDt:a.dt)??1/60,.06));
const dt=Math.max(0,Math.min(a.analysisDt??visualDt,.06)),w=p.width,h=p.height;
const live=window.avsShaderAudio(a,s);
const audio=response?{phrase:0,center:.5,attack:[0,0,0],journey:0}:live;
if(s.shape!==shape){
 s.shape=shape;s.travel=null;s.fractalBungee=null;
 s.fractalLife=null;s.fractalAccents=null;s.drive=0;s.curveTime=0;
}
const energy=Math.min(1,.48*live.body[0]+.32*live.body[1]+.20*live.body[2]);
s.drive+=(energy-s.drive)*-Math.expm1(-dt/(energy>s.drive?.24:.68));
// Bass opens the stack, mids bend its axis, highs tilt the plane.
const motion=s.motion??=new Float32Array(4);
for(let i=0;i<3;i++){
 const enabled=channels&(65536<<i);
 const target=enabled&&!a.reducedMotion?Math.min(1,live.body[i]):0;
 motion[i]=enabled&&!a.reducedMotion?motion[i]+(target-motion[i])*-Math.expm1(-dt/(target>motion[i]?.15:.52)):0;
}
motion[3]=model&524288?1:0;
const trail=spin&&window.avsSpinTrail?.(s,a,energy,live.attack?.[2],dt);
const turn=trail?trail(0)*.58:0;
s.hit=impact&&!a.reducedMotion?Math.max((s.hit||0)*Math.exp(-dt/.24),a.rhythm?.beatPulse||0,live.attack?.[2]||0):0;
if(shape>4){
 const offsets=s.offsets??=new Float32Array(4);
 for(let i=0;i<4;i++)offsets[i]=trail?turn-.58*trail((a.presetParams.delay??.8)*(i+1)/4):0;
 if(s.shader){s.shader.dispose();s.shader=null;}
 if(!s.curves){s.curves=curveRenderer();s.dispose=s.curves.dispose;}
 if(!a.reducedMotion)s.curveTime+=visualDt;
 const [start,span,hue]={
  8:[2,2,4.7],16:[2,3,1.45],32:[7,5,2.7],64:[3,3,4.1],
  128:[8,5,.12],256:[7,5,2.1],512:[2,3,5.2]
 }[shape];
 const amount=Math.min(1,s.drive*1.65);
 const level=start+(depth?amount*span:Math.round(span*.5));
 const order=Math.max(start,Math.min(start+span,level));
 const blend=order%1;
 const smoothOrder=Math.floor(order)+blend*blend*(3-2*blend);
 const zoom=model&2?1+.85*Math.pow(.5-.5*Math.cos(s.curveTime*.42),3):1;
 s.curves.draw(p,a,model,shape,smoothOrder,formula?s.drive:0,hue+(paint?s.drive*3.6:0),s.curveTime,zoom*framing,turn);
 return;
}
if(s.curves){s.curves.dispose();s.curves=null;}
// Slow per-frequency tissue envelopes: motion belongs to the fractal,
// never to a beat-driven camera or full-frame transform.
if(!s.fractalLife)s.fractalLife=new Float32Array(12);
for(let i=0;i<12;i++){
 const target=formula?Math.max(0,Math.min(1,live.spectrum[i]||0)):0;
 s.fractalLife[i]+=(target-s.fractalLife[i])*(1-Math.exp(-dt/(target>s.fractalLife[i]?.62:1.35)));
}
const low=formula?live.body[0]:0;
const high=formula?live.body[2]:0;


const JULIA=!(model&4);
if(s.isJulia!==JULIA){
  s.isJulia=JULIA;
  s.travel=null;
  s.fractalBungee=null;
}
if(!s.shader){
  s.shader=ShaderStudio.compile(`#version 300 es
    precision highp float;
    out vec4 fragColor;
    uniform float quality, pigment, model;
    uniform vec2 spinImpact;
    uniform vec4 arrayMotion;
    uniform vec3 reaction;
    uniform vec2 accents,orbitPalette;
    uniform float spectralAccent;
    uniform vec4 lifeDetail[3],orbitPhases;
    uniform vec2 resolution,cameraCenter,juliaParameter;
    uniform float cameraZoom,time,isJulia;
    // Keep the spectrum lookup independent of the current iteration count.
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
      return mix(night,vec3(.025,.16,.19),exp(-trap*7.)*(.4+.38*reaction.z*tissueBand(angle)));
    }
    vec3 sampleMandelbrot(vec2 tex){
      vec2 c=(tex-.5)*vec2(resolution.x/resolution.y,1.)*2.7/cameraZoom+cameraCenter;
      c+=reaction.x*vec2(.045*sin(4.*c.y),.034*sin(5.*c.x));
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
      color*=.79+contour*(.18+reaction.z*tissueBand(angle+.52)*.17);
      if(model>.5){
        float altitude=log2(2.+max(smoothN,0.));
        float minor=pow(.5+.5*cos(altitude*18.),9.);
        float major=pow(.5+.5*cos(altitude*6.),16.);
        float voice=reaction.z*tissueBand(angle+.52);
        color=mix(vec3(.017,.036,.067),vec3(.045,.135,.15),tone)
          +vec3(.15,.52,.55)*minor*(.31+.39*voice)+vec3(.60,.39,.15)*major*.55;
      }
      if(smoothN<=49.)return color;
      return mix(color,inkColor(c,angle),smoothstep(49.,87.,smoothN));
    }
    vec3 sampleFractal(vec2 tex){
      if(isJulia<.5)return sampleMandelbrot(tex);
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
      branch*=reaction.z;neighbor*=reaction.z;
      pal+=ink*ornament*(.025+branch*.12);
      pal+=ink.bgr*branchGlow*branch*.012*(.4+neighbor);
      pal+=ink.bgr*fine*(.012+neighbor*.075);
      pal+=vec3(.035,.065,.075)*exp(-trap*18.)*(1.+dot(accents,vec2(1.8,.65)));
      // The petal traps carry light outward while the orbit stripes pick out each branch.
      float sap=pow(.5+.5*sin(stripes*.7+2.2*rootRadius-time*.44),10.);
      pal+=ink*petals*sap*(.025+accents.x*.10+spectralAccent*.09);
      // Trace the crossings of the two orbit traps with fine gold leaf.
      float junction=sqrt(max(0.,ornament*fine));
      pal+=mix(vec3(.36,.73,.92),vec3(1.,.63,.24),sap)*junction*(.10+.22*branch);
      if(model>.5){
        float strand=exp(-petalTrap*115.)*(.40+.60*smoothstep(.03,.65,tone))+.42*exp(-crossTrap*107.);
        float stipple=pow(.5+.5*cos(stripes*.39),8.)*exp(-trap*42.);
        vec3 paper=mix(vec3(.010,.020,.034),vec3(.045,.115,.145),tone);
        pal=paper+vec3(.72,.82,.89)*strand*(.24+.36*branch+.13*spectralAccent+.062*sap)
          +vec3(.47,.27,.14)*stipple*(.12+.27*neighbor);
      }
      return pal;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/resolution;
      vec2 screen=uv,p=(uv-.5)*resolution/resolution.y;
      float rad=length(p);
      float angle=spinImpact.x+arrayMotion.y*rad*.94;
      float ca=cos(angle),sa=sin(angle);
      p=mat2(ca,-sa,sa,ca)*p;
      p.y*=1.+.32*arrayMotion.z;
      p.x+=.19*p.y*arrayMotion.z;
      p*=1.+arrayMotion.x*.16;
      if(arrayMotion.w>.5){
       if(isJulia>.5){
        // Fold the two Julia lobes into a six-petal rosette.
        float sector=abs(mod(atan(p.y,p.x)+.523599,1.047198)-.523599);
        p=length(p)*vec2(cos(sector),sin(sector));
       }else{
        // Magnify the cardioid boundary in a rippling circular lens.
        p*=.78+.26*smoothstep(.1,.55,rad)+.065*sin(rad*22.-time*.48);
       }
      }
      uv=.5+p*resolution.y/resolution;
      vec2 d=(isJulia>.5?.30:.44)/resolution;
      vec3 color;
      if(quality>=3.)color=.25*(sampleFractal(uv)+sampleFractal(uv+vec2(-d.x,-d.y))+sampleFractal(uv+vec2(d.x,-d.y))+sampleFractal(uv+vec2(0.,d.y)));
      else if(quality>=2.)color=.5*(sampleFractal(uv-d)+sampleFractal(uv+d));
      else color=sampleFractal(uv);
      color*=vec3(1.+pigment,1.,1.-pigment);
      // Traveling light follows escape contours, including the Mandelbrot interior.
      float level=dot(color,vec3(.24,.63,.13));
      float wave=.5+.5*cos(23.*level-time*.58);
      vec3 glass=mix(vec3(.025,.36,1.),vec3(1.,.29,.055),smoothstep(.19,.63,level));
      float ridge=smoothstep(.045,.29,level);
      color=color*vec3(.89,1.,1.08)+glass*ridge*(.32+.65*wave*wave+.28*spectralAccent);
      color+=vec3(.035,.09,.17)*wave*smoothstep(.02,.18,level);
      color*=1.-.42*smoothstep(.26,.70,length(screen-.5));
      color*=1.+.27*spinImpact.y;
      color=mix(color,color.gbr,reaction.y);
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
const desiredZoom=1.2+audio.phrase*(a.presetParams?.audioZoom??0.65)+(.5+.5*Math.sin(cam.clock*.09))*.5;
const desiredLog=Math.log(Math.min(4.2,desiredZoom));
// No máximo ~4,5% de zoom por segundo; sem rotação ou pulsação por batida.
cam.logZoom+=Math.max(-dt*.045,Math.min(dt*.045,(desiredLog-cam.logZoom)*(1-Math.exp(-dt/4))));
const dx=target[0]-cam.x,dy=target[1]-cam.y,length=Math.hypot(dx,dy);
const limit=dt*.035/zoom;
if(length>1e-7){const move=Math.min(limit,length*(1-Math.exp(-dt/5)));cam.x+=dx/length*move;cam.y+=dy/length*move;}
const view=window.avsFractalBungee(s,dt,[cam.x,cam.y,cam.logZoom],
 JULIA?[[-.34,.50,4.3],[.485,-.19,4.8],[-.64,-.31,4.4],[.105,.54,4.6]]:
 [[-.743643887,.131825904,5.6],[-.10109636,.95628651,5.2],[-1.25066,.02012,5.2],[-.77568377,.13646737,5.1]],audio.phrase,Boolean(model&2));
const rw=Math.max(1,Math.round(w*a.shaderScale)),rh=Math.max(1,Math.round(h*a.shaderScale));
const petalPhase=audio.journey*.16,stripePhase=audio.journey*.12;
for(const [name,value]of Object.entries({
  arrayMotion:motion,spinImpact:[turn,s.hit],lifeDetail:s.fractalLife,accents:s.fractalAccents,spectralAccent:paint?s.fractalLife[6]:0,
  orbitPhases:[Math.cos(petalPhase),-Math.sin(petalPhase),Math.sin(stripePhase),Math.cos(stripePhase)],
  orbitPalette:[audio.center*.32,audio.journey*.23],
  resolution:[rw,rh],time:cam.clock,juliaParameter:[-.73+Math.sin(cam.clock*.025)*.012+cam.low*.009,.245+cam.high*.016],
  reaction:[formula?s.drive:0,paint?s.drive*(response?1:.28):0,paint?1:0],
  isJulia:JULIA?1:0,cameraCenter:view.slice(0,2),cameraZoom:Math.exp(view[2])*framing*(depth?1+(response?1.35:.48)*s.drive:1)
}))s.shader.setUniform(name,value);
s.shader.setUniform('quality',a.shaderTier??3);
s.shader.setUniform('model',model&1);
s.shader.setUniform('pigment',.055*Math.sin(cam.clock*.19)+.035*(audio.center-.5));
s.shader.draw(p,a);
// Build each order once. Coordinates are shared by adjoining segments.
// The fourth and fifth shape bits select the pentaflake and Koch snowflake.
function constructCurve(shape,order,bend=0){
 const points=[],pi=Math.PI;
 let x=0,y=0,angle=0;
 function segment(u,v,weight=1){
  points.push(x,y,u,v,weight);x=u;y=v;
 }
 if(shape===8){
  function flake(cx,cy,r,a,n){
   if(n){
    const child=r*(.38196601125-.036*bend);
    flake(cx,cy,child,a+pi,n-1);
    for(let i=0;i<5;i++){
     const t=a+i*2*pi/5;
     flake(cx+(r-child)*Math.cos(t),cy+(r-child)*Math.sin(t),child,a,n-1);
    }
   }else{
    x=cx+r*Math.cos(a);y=cy+r*Math.sin(a);
    for(let i=1;i<=5;i++)segment(cx+r*Math.cos(a+i*2*pi/5),cy+r*Math.sin(a+i*2*pi/5));
   }
  }
  flake(0,0,1,pi/2,order);
 }else if(shape===32){
  function branch(a,length,n){
   segment(x+length*Math.cos(a),y+length*Math.sin(a),.48+1.8*n/order);
   if(n>1){
    const u=x,v=y;
    branch(a+.52+.115*bend,length*(.728+.028*bend),n-1);
    x=u;y=v;
    branch(a-.52+.085*bend,length*(.728-.03*bend),n-1);
   }
  }
  branch(pi/2,1,order);
 }else{
  // Turtle grammars. Hilbert uses non-drawing L/R symbols.
  const [seed,turn,rules]={
   16:['F--F--F',pi/3,{F:'F+F--F+F'}],
   64:['L',pi/2,{L:'+RF-LFL-FR+',R:'-LF+RFR+FL-'}],
   128:['FX',pi/2,{X:'X+YF+',Y:'-FX-Y'}],
   256:['F',pi/4,{F:'+F--F+'}],
   512:['A',pi/3,{A:'A-B--B+A++AA+B-',B:'+A-BB--B-A++A+B'}]
  }[shape];
  // Keep the three sides of Koch closed. Only the inner motif changes angle.
  const twist=shape===64?.009:shape===128?.012:shape===256?.037:.018;
  if(shape===128)angle=-order*pi/4;
  if(shape===512)angle=order*Math.atan(Math.sqrt(3)/5);
  function walk(word,n){
   for(const ch of word){
    if(n&&rules[ch])walk(rules[ch],n-1);
    else if(ch==='+'||ch==='-'){
     const offset=shape===16?(word===seed?0:.15):twist;
     angle+=(ch==='+'?1:-1)*(turn+bend*offset);
    }
    else if(ch==='F'||ch==='A'||ch==='B')segment(x+Math.cos(angle),y+Math.sin(angle));
   }
  }
  walk(seed,order);
 }
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(let i=0;i<points.length;i+=5){
  left=Math.min(left,points[i],points[i+2]);right=Math.max(right,points[i],points[i+2]);
  bottom=Math.min(bottom,points[i+1],points[i+3]);top=Math.max(top,points[i+1],points[i+3]);
 }
 const scale=1.68/Math.max(top-bottom,right-left);
 for(let i=0;i<points.length;i+=5)for(const j of [i,i+2]){
  points[j]=(points[j]-(left+right)/2)*scale;
  points[j+1]=(points[j+1]-(top+bottom)/2)*scale;
 }
 return new Float32Array(points);
}
function curveRenderer(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false});
 if(!gl)throw Error('WebGL 2 indisponível');
 const program=gl.createProgram();
 function attach(type,code){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec4 line;
 layout(location=1) in float weight;
 layout(location=2) in vec4 variation;
 uniform vec4 lens,signal;
 uniform vec2 size;
 uniform vec4 motion;
 uniform float shape;
 uniform float count;
 out vec2 local;
 flat out vec3 data;
 vec2 mapPoint(vec2 p){
  float r=dot(p,p);
  float theta=signal.x*(.12*r+.075*sin(5.*p.y))+lens.x;
  float bend=motion.y,alt=motion.w,t=signal.z;
  float yaw=motion.z*.53;
  // A shared endpoint always maps to the same position, even at branch forks.
  if(shape==32.){
   float h=clamp((p.y+.84)/1.68,0.,1.);
   p.x+=h*h*(.36*bend+.19*alt*sin(t*2.+p.y*3.));
   p.x*=1.+.21*alt*h;
   p.y+=.12*motion.x*h;
   p*=1.-.12*alt-.085*motion.x;
  }else if(shape==64.){
   vec2 grid=p;
   p.x+=.095*bend*sin(7.48*grid.y+t);
   p.y+=.067*alt*sin(7.48*grid.x-t);
   p*=.94+.06*motion.x;
  }else if(shape==8.||shape==16.){
   float countArms=shape==8.?5.:6.;
   float lobe=cos(countArms*atan(p.y,p.x));
   theta+=bend*(.55*r+.12*lobe);
   p*=1.+.12*motion.x*lobe;
   if(shape==8.)theta+=alt*.32*sin(5.*atan(p.y,p.x)+t)*r;
   else p*=1.+alt*.14*cos(12.*r-t*2.);
  }else if(shape==128.){
   theta+=.49*bend*sin(4.*p.x);
   p.y+=.16*alt*sin(5.*p.x-t*2.)+.1*motion.x*p.x;
  }else if(shape==256.){
   theta+=bend*p.x*.7;
   p.y+=.26*alt*(.45-p.x*p.x)+.16*motion.x*abs(p.x);
  }else{
   theta+=bend*r*.6+alt*.27*sin(8.*r-t*2.);
   p*=1.+.13*motion.x*cos(6.*atan(p.y,p.x));
  }
  p=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p;
  p=vec2(p.x+.24*yaw*p.y,p.y*cos(yaw))/(1.+.33*yaw*p.x);
  return p*(1.+signal.x*.05*cos(7.*r))*lens.y*min(size.x,size.y)*.5;
 }
 void main(){
  vec4 path=mix(line,variation,signal.x);
  vec2 a=mapPoint(path.xy),b=mapPoint(path.zw),delta=b-a;
  // Retract segment ends without moving the centre of each stroke.
  vec2 inset=delta*(.18*motion.x)*(shape==32.?1.-smoothstep(.6,1.25,weight):1.);
  a+=inset;delta-=2.*inset;
  float len=max(.0001,length(delta));
  vec2 axis=delta/len;
  float width=max(.63,min(size.x,size.y)*.00155*weight*lens.z);
  float pad=width*4.+1.;
  local=vec2(mix(-pad,len+pad,float(gl_VertexID/2)),pad*(2.*float(gl_VertexID%2)-1.));
  data=vec3(len,width,float(gl_InstanceID)/count);
  gl_Position=vec4(2.*(a+axis*local.x+vec2(-axis.y,axis.x)*local.y)/size,0.,1.);
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec4 lens,signal;
 uniform float opacity;
 in vec2 local;
 flat in vec3 data;
 out vec4 color;
 void main(){
  float d=length(vec2(local.x-clamp(local.x,0.,data.x),local.y));
  float q=d/data.y;
  float phase=signal.y+1.18*sin(data.z*6.283+signal.z)+.36*sin(signal.z*.83);
  vec3 dye=.49+.47*cos(vec3(.0,2.1,4.2)+phase);
  float sweep=pow(.5+.5*cos(data.z*18.85-signal.z*8.),12.);
  float filament=1.-smoothstep(data.y-.58,data.y+.58,d);
  if(lens.w>.5)filament*=smoothstep(.0,.72,q);
  vec3 ink=dye*(filament*.66+.27*exp(-q*.86));
  ink+=mix(dye,vec3(1.),.78)*filament*(.23+.66*sweep);
  color=vec4(ink*opacity,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const u=Object.fromEntries(['lens','size','signal','opacity','count','motion','shape'].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.enableVertexAttribArray(2);
 gl.vertexAttribDivisor(0,1);gl.vertexAttribDivisor(1,1);gl.vertexAttribDivisor(2,1);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 const cache=new Map();
 let previous;
 return {dispose(){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();},
 draw(p,a,model,shape,level,warp,palette,clock,zoom,turn){
  if(previous!==shape){
   for(const obj of cache.values())gl.deleteBuffer(obj.buffer);
   cache.clear();previous=shape;
  }
  const width=Math.max(1,Math.round(p.width*a.shaderScale)),height=Math.max(1,Math.round(p.height*a.shaderScale));
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  gl.viewport(0,0,width,height);gl.clearColor(.011,.018,.047,1);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(u.size,width,height);
  gl.uniform4fv(u.motion,s.motion);gl.uniform1f(u.shape,shape);
  gl.uniform4f(u.signal,warp,palette,clock*.18,0);
  function render(order,opacity){
   if(opacity<.001)return;
   let obj=cache.get(order);
   if(!obj){
    const lines=constructCurve(shape,order),alternate=constructCurve(shape,order,1);
    obj={buffer:gl.createBuffer(),count:lines.length/5};cache.set(order,obj);
    gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,lines.byteLength*2,gl.STATIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,lines);
    gl.bufferSubData(gl.ARRAY_BUFFER,lines.byteLength,alternate);
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
   gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);
   gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);
   gl.vertexAttribPointer(2,4,gl.FLOAT,false,20,obj.count*20);
   gl.uniform1f(u.count,obj.count);gl.uniform1f(u.opacity,opacity);
   gl.uniform4f(u.lens,turn+(shape===32?0:.045*Math.sin(clock*.22)),zoom*(1+.048*s.hit),Math.max(.8,Math.min(1.8,45/Math.sqrt(obj.count))),model&1);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,obj.count);
  }
  const order=Math.floor(level),mix=level-order;
  render(order,1-mix);render(order+1,mix);
  window.finishGeometry(gl,program,clock,s.hit,0,a.shaderTier,s.offsets,s.motion);
  if(a.directWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 }};
}
