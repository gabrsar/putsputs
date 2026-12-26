// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution,iBands;
uniform vec4 iLook,storm; // center, age, strength, sky illumination
uniform float iTime,travel;
uniform vec3 rain; // density, rain level, cymbal wash
uniform vec4 companions[2]; // depth slot, drift, center, local illumination
uniform vec2 plane; // depth slot, displacement since the strike
uniform vec4 flicker[4]; // position, radius, brightness
uniform vec3 flight; // integrated wind, flock distance, wing phase
uniform vec4 leader; // moving tip, time to contact, peak accent
uniform sampler2D bolt;
uniform int iQuality;
out vec4 color;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 k=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(k),hash(k+vec2(1,0)),u.x),
            mix(hash(k+vec2(0,1)),hash(k+1.),u.x),u.y);
}
float clouds(vec2 p){
 float v=0.,amp=.51;
 for(int j=0;j<7;j++){
  if(j>=5+iQuality)break;
  v+=amp*noise(p);
  p=mat2(1.72,1.09,-1.09,1.72)*p+17.2;
  amp*=.5;
 }
 return v;
}
float streaks(vec2 p,vec2 grid,float speed,float lean,float fill,float seed){
 p.x-=p.y*lean;
 p*=grid;
 // Keep velocity stable along each trajectory.
 float lane=hash(vec2(floor(p.x),seed));
 p.y+=iTime*speed*mix(.74,1.26,lane)+lane*41.;
 vec2 cell=floor(p);
 float h=hash(cell+seed);
 vec2 d=fract(p)-vec2(.5+.34*(hash(cell+seed+13.)-.5),.5);
 float halfWidth=.061;
 float aa=.7*grid.x/iResolution.y;
 float span=max(halfWidth,aa);
 float core=(1.-smoothstep(max(0.,span-aa),span+aa,abs(d.x)))*halfWidth/span;
 float detail=hash(cell+seed+31.);
 float tail=1.-smoothstep(.02,.14+.19*detail,abs(d.y));
 return step(1.-fill,h)*core*tail*mix(.52,1.,detail);
}
float rainRings(vec2 p,float depth,float fill){
 float z=1./(.065+.8*depth);
 vec2 surface=vec2((p.x*z+travel)*7.,z*1.6);
 vec2 cell=floor(surface);
 float h=hash(cell);
 float age=fract(iTime*(1.1+.45*h)+h*19.);
 vec2 center=vec2(.31+.38*hash(cell+8.),.31+.38*hash(cell+19.));
 float radius=length(fract(surface)-center);
 float aa=max(.022,fwidth(radius));
 float ring=1.-smoothstep(0.,aa+.023,abs(radius-(.04+.23*age)));
 return step(1.-fill,h)*ring*(1.-age)*smoothstep(.013,.075,depth);
}
// Advect each range in world space. The rock detail stays attached to the slopes.
float ridge(float u,float seed){
 float n=0.,amp=.5;
 for(int i=0;i<6;i++){
  n+=amp*(1.-abs(2.*noise(vec2(u,seed))-1.));
  amp*=.5;u=u*2.14+11.13;
 }
 return n;
}
// Two tapered wings and a foreshortened body. Phase offsets propagate
// through the flock, so the birds never flap in lockstep.
float flock(vec2 q,float aspect){
 float pass=floor(flight.y);
 float dir=mod(pass,2.)<1.?1.:-1.;
 vec2 head=vec2(dir*(fract(flight.y)-.5)*(aspect+.92),
   .43+.14*sin(flight.y*5.3)+.043*sin(flight.y*11.));
 vec2 d=q-head;
 d.x*=dir;
 if(d.x<-.42 || d.x>.05 || abs(d.y)>.22)return 0.;
 float ink=0.;
 for(int j=0;j<9;j++){
  float n=float(j),rank=floor((n+1.)*.5);
  float side=mod(n,2.)*2.-1.;
  float seed=hash(vec2(n,pass));
  vec2 pos=vec2(-rank*.078+.023*seed,side*rank*.029+.019*sin(flight.y*13.+n));
  float size=.016+.012*seed;
  vec2 b=(d-pos)/size;
  if(abs(b.x)>1.15 || abs(b.y)>1.2)continue;
  float phase=flight.z*(.91+.16*seed)-rank*.73+n*1.7;
  float wing=abs(b.x);
  float lift=.31+.5*sin(phase);
  float curve=lift*wing+.12*sin(wing*3.14)+.12*b.x;
  float dist=abs(b.y-curve)-.076*(1.-wing);
  float body=length(b*vec2(.55,1.))-.107;
  float aa=.85/(size*iResolution.y);
  ink=max(ink,1.-smoothstep(-aa,aa,min(body,max(dist,wing-1.))));
 }
 return ink;
}
void main(){
 vec2 uv=gl_FragCoord.xy/iResolution.xy;
 // Low four bits select the sky. Weather and birds are independent layers.
 int options=int(iLook.x);
 bool dynamicSky=(options&128)!=0;
 bool themed=(options&15)!=0;
 float bank=dynamicSky?.084:.18;
 vec2 p=vec2((uv.x-.5)*iResolution.x/iResolution.y,uv.y-bank);
 float depth=max(-p.y,0.);
 // Project ripples onto the river before translating them. The bank shares
 // the nearest ridge's speed, while close ripples cross the frame faster.
 float wave=0.;
 if(depth>0.){
  float waterX=p.x/(1.26+depth*4.8)+travel;
  float swell=noise(vec2(waterX*19.,depth*115.-iTime*.64));
  float ripple=noise(vec2(waterX*61.,depth*410.-iTime*1.85+swell));
  wave=.68*ripple+.46*swell-.57;
 }
 vec2 q=vec2(p.x+wave*depth*.54,abs(p.y)+depth*(1.2+wave*.75));
 float x=q.x-storm.x-plane.y,age=storm.y;
 bool sunset=(options&1)!=0, synth=(options&2)!=0, aurora=(options&4)!=0, eclipse=(options&8)!=0;
 bool lightning=(options&32)!=0;
 float contact=age-leader.z;
 float accent=leader.w;
 float advance=smoothstep(0.,leader.z,age)*(1.-smoothstep(.2,.37,leader.y));
 float pulse=storm.z*(.28*exp(-age*6.)+.46*exp(-age*3.)
    +(.6+accent*1.45)*exp(-abs(contact)*16.));
 float flash=pulse*storm.w;
 vec3 ice=mix(vec3(.41,.64,1.),vec3(.76,.78,1.),accent*.7);
 if(sunset)ice=vec3(1.,.58,.22);
 if(synth)ice=vec3(.24,.84,1.);
 if(aurora)ice=vec3(.24,1.,.76);
 if(eclipse)ice=vec3(1.,.28,.085);
 if(themed)flash*=synth?.51:.32;
 float pool=exp(-x*x*5.);
 vec2 delta=q-leader.xy-vec2(plane.y,0.);
 float halo=exp(-dot(delta,delta)*21.);
 float glow=pool*exp(-pow(abs(q.y-.45)*2.5,2.))*.62+halo*.74;
 // Wind continues even when camera travel is paused. Sample each plane
 // independently so the low cloud banks can overtake the high canopy.
 float windTime=iTime+flight.x;
 vec2 st=q*vec2(2.7,5.6);
 float far=clouds(st*.68+vec2(travel*.18*2.7*.68+windTime*.016,0.));
 float middle=clouds(st+vec2(7.+travel*.58*2.7+windTime*.036,iTime*.012)+far*.42);
 vec2 lowUV=q*vec2(4.2,9.)+vec2(travel*1.08*4.2+windTime*.085,13.-iTime*.022);
 float low=.67*noise(lowUV)+.33*noise(lowUV*2.17+middle*.35);
 float near=mix(middle,low,.34*smoothstep(.12,.54,q.y));
 float vapor=near*.72+far*.28;
 float cover=smoothstep(.29,.68,vapor+.48*(q.y-.33));
 // The sky is also evaluated at the mirrored river coordinates.
 vec3 sky;
 if(!themed){
  vec3 dusk=mix(vec3(.94,.44,.37),vec3(.29,.35,.65),smoothstep(0.,.16,q.y));
  sky=mix(dusk,vec3(.022,.048,.14),smoothstep(.04,.57,q.y));
  sky*=.62+.72*far+.19*iBands.y;
  sky+=ice*flash*(.075+glow*1.3);
  vec3 cloud=vec3(.027,.038,.09)+vec3(.19,.24,.42)*pow(1.-near,2.)*(1.+iBands.x*.42);
  cloud+=vec3(.39,.48,.92)*flash*glow*(1.3-vapor);
  sky=mix(sky,cloud,cover);
  sky+=vec3(.48,.42,.72)*cover*(1.-cover)*(.55+flash*glow);
  sky+=ice*flash*accent*.21;
 }else{
  float y=q.y;
  vec2 solar=q-(sunset?vec2(-.145,.224):synth?vec2(0.,.313):vec2(.085,.432));
  float r=length(solar);
  float px=1.15/iResolution.y;
  float energy=.8+.24*iBands.x;
  float mist=smoothstep(.36,.67,vapor);
  if(sunset){
   sky=mix(vec3(1.22,.52,.11),vec3(.91,.26,.31),smoothstep(.12,.39,y));
   sky=mix(sky,vec3(.125,.094,.32),smoothstep(.3,.8,y));
   sky+=vec3(1.,.57,.15)*exp(-r*6.)*energy;
   vec3 bank=mix(vec3(.98,.39,.17),vec3(.18,.065,.22),smoothstep(.18,.77,y+near*.19));
   sky=mix(sky,bank,mist*.86);
   sky+=vec3(1.,.54,.17)*mist*(1.-mist)*1.6;
   sky+=vec3(2.5,1.95,.85)*(1.-smoothstep(.079-px,.079+px,r))*(1.-.85*mist);
  }else{
   sky=mix(synth?vec3(.96,.05,.48):aurora?vec3(.085,.32,.43):vec3(.65,.094,.046),
           vec3(.013,.012,.073),smoothstep(.08,.68,y));
   vec2 star=(q+vec2(travel*.053,0.))*113.;
   float id=hash(floor(star));
   float light=1.-smoothstep(.012,.157,length(fract(star)-.5));
   sky+=step(.961,id)*light*(.47+.28*sin(iTime*2.+id*582.)+.33*iBands.z)*smoothstep(.27,.62,y);
   if(synth){
    sky+=vec3(.86,.014,.42)*exp(-abs(r-.211)*12.)*energy;
    float stripes=solar.y*31.;
    float gap=1.-smoothstep(-.21,.044,solar.y);
    float slice=abs(fract(stripes)-.5);
    float band=gap<.001?1.:1.-smoothstep(.5-gap*.43-px*31.,.5-gap*.43+px*31.,slice);
    vec3 disc=mix(vec3(1.65,.025,.52),vec3(1.7,1.38,.13),smoothstep(-.17,.178,solar.y));
    sky=mix(sky,disc,band*(1.-smoothstep(.211-px,.211+px,r)));
    sky+=vec3(.21,.018,.29)*mist;
   }else if(aurora){
    // Folded curtains with fine vertical rays, driven by mids and treble.
    for(int i=0;i<2;i++){
     float n=float(i),u=q.x*(3.3+n)+travel*.77+iTime*.072+n*14.;
     float bend=noise(vec2(u,iTime*.062))-.5;
     float base=.36+n*.13+.32*bend+.05*sin(u*3.5+bend*6.);
     float h=y-base;
     float rays=.39+.43*noise(vec2(u*34.,iTime*.49))+.18*noise(vec2(u*89.,5.));
     float curtain=smoothstep(-.042,.016,h)*exp(-max(h,0.)*(8.-3.*iBands.y));
     sky+=mix(vec3(.02,1.35,.76),vec3(.57,.14,1.),smoothstep(.01,.22,h)+n*.18)
          *curtain*rays*(.74+.38*iBands.z);
    }
    sky=mix(sky,vec3(.075,.123,.23),mist*.34);
   }else{
    float angle=atan(solar.y,solar.x);
    vec2 ray=vec2(cos(angle),sin(angle));
    float corona=noise(ray*6.+iTime*.12)+.42*noise(ray*24.-iTime*.16);
    float d=max(0.,r-.124);
    sky+=vec3(1.,.23,.05)*exp(-d*(24.-corona*11.))*energy;
    sky+=vec3(1.9,1.18,.55)*exp(-d*182.);
    sky=mix(vec3(.016,.009,.025),sky,smoothstep(.122-px,.122+px,r));
    sky=mix(sky,vec3(.12,.038,.09),mist*.48);
   }
  }
  sky+=ice*flash*(.12+glow*1.23);
 }
 if(dynamicSky && storm.w>0.){
  for(int j=0;j<4;j++){
   vec4 f=flicker[j];
   if(f.w<=.001)continue;
   vec2 d=(q-f.xy)/f.z;
   d.y*=1.55;
   float spread=dot(d,d);
   float shimmer=exp(-spread*1.6)*(.24+1.8*(1.-vapor)*cover);
   sky+=mix(vec3(.53,.4,1.),ice,float(j)/3.)*shimmer*f.w*storm.w;
  }
 }
 // Keep cloud structure around the white-hot channel at peak exposure.
 vec3 excess=max(sky-.57,vec3(0.));
 sky=min(sky,vec3(.57))+.43*excess/(excess+.43);
 // Composite the channel after the ranges, masking it only by nearer slopes.
 vec3 discharge=vec3(0.);
 vec2 extra=vec2(0.);
 if(lightning && storm.z>0. && age<.92){
  vec2 coord=vec2((q.x-plane.y)*iResolution.y/iResolution.x+.5,q.y/.82);
  vec2 arc=texture(bolt,clamp(coord,0.,1.)).rg;
  float veil=cover*smoothstep(.28,.62,q.y)*smoothstep(.38,.67,vapor);
  float line=arc.r*(1.-.95*veil);
  vec3 core=themed?1.1+ice*1.9:vec3(2.4,2.7,3.3);
  discharge=storm.z*(line*core+arc.g*ice*(.68+.3*veil))*(.67+.15*plane.x);
  discharge*=1.-smoothstep(.795,.82,q.y);
  // The two spare channels carry independent strokes. Keep their light
  // local to each cloud instead of adding more full-sky flashes.
  for(int j=0;j<2;j++){
   vec4 c=companions[j];
   if(c.x<0.)continue;
   vec2 uv2=vec2((q.x-c.y)*iResolution.y/iResolution.x+.5,coord.y);
   float strand=texture(bolt,clamp(uv2,0.,1.))[j+2];
   extra[j]=strand*(1.-.82*veil)*(.68+.16*c.x)*(1.-smoothstep(.795,.82,q.y));
   vec2 d=q-vec2(c.z+c.y,.38);
   sky+=ice*c.w*storm.w*exp(-dot(d,d)*24.)*(1.-.56*vapor);
  }
  discharge+=ice*flash*advance*exp(-length(vec2(x,q.y))*12.);
 }
 // Distant alpine peaks, mist in the saddles, then a dark near shore.
 if(q.y<.34){
  for(int j=0;j<3;j++){
   float layer=float(j);
   float world=q.x+travel*(.38+layer*.44);
   float u=world*(2.6+layer*.66)+layer*17.3;
   float seed=4.5+layer*13.;
   float valley=.36+.64*smoothstep(.0,.68,abs(sin(world*2.24+layer*.38)));
   float h=(.028+.289*ridge(u,seed)*valley)*(1.-layer*.29);
   float edge=h-q.y;
   if(edge<-.004)continue;
   float fold=ridge(u+edge*(1.4+sin(u*7.)),seed);
   float facet=smoothstep(-.06,.07,fold-ridge(u+.065+edge*2.,seed));
   float mist=exp(-q.y*13.);
   float light=(.07+.26*flash*pool)*(.35+.65*facet);
   vec3 rock=mix(vec3(.117,.126,.22),vec3(.012,.021,.057),layer*.5);
   rock+=ice*(light*(1.-layer*.44)+mist*.12*(2.-layer));
   rock+=vec3(.21,.16,.19)*mist*(1.-layer*.49);
   rock+=ice*exp(-max(edge,0.)*137.)*(.06+flash*pool*.25)*(1.-layer*.38);
   if(themed){
    vec3 tone=sunset?vec3(.46,.17,.21):synth?vec3(.32,.035,.5):aurora?vec3(.055,.19,.27):vec3(.29,.044,.062);
    rock=vec3(.019,.01,.052)+tone*(1.-.45*layer)*(.64+facet*.36+mist*.56);
    rock+=ice*light*(.97-.4*layer);
    rock+=ice*exp(-max(0.,edge)*(synth?310.:125.))*(synth?1.3:.22)*(1.-layer*.24);
   }
   float mask=smoothstep(-.001,.001,edge);
   if(layer>=plane.x)discharge*=1.-mask;
   if(layer>=companions[0].x)extra.x*=1.-mask;
   if(layer>=companions[1].x)extra.y*=1.-mask;
   sky=mix(sky,rock,mask);
  }
 }
 sky+=discharge+(extra.x+extra.y)*(ice*1.42+.72);
 if((options&256)!=0)sky=mix(sky,vec3(.009,.014,.034),flock(q,iResolution.x/iResolution.y));
 if(depth>0.)sky=sky*(.55+wave*.44)+ice*.07*(1.-depth*5.);
 if(synth && depth>0.){
  // Perspective grid on the water. Fade subpixel lines at the opposite bank.
  float z=1./(.047+depth);
  vec2 grid=vec2(p.x*z*1.48+travel*5.,z*.55+iTime*.57);
  vec2 dist=abs(fract(grid+.5)-.5);
  vec2 aa=vec2(z*1.48*(1.+abs(p.x)*z),z*z*.55)/iResolution.y;
  vec2 lines=(1.-smoothstep(vec2(.0),aa*1.6+.009,dist))*(1.-smoothstep(.14,.48,aa));
  sky+=vec3(.98,.032,.69)*max(lines.x,lines.y)*smoothstep(0.,.052,depth)*(.65+.3*iBands.x);
 }
 if((options&16)!=0 && rain.x>0.){
  float level=rain.y;
  float fill=rain.x*(.13+.12*level);
  float gust=clamp(level-2.,0.,1.);
  float lean=.025+.041*level+gust*.23*(.65+.35*sin(iTime*1.4+p.y*3.));
  float fall=.65+.28*level;
  float density=fill*(.48+.055*level);
  float drops=.36*streaks(p,vec2(300.,89.),36.*fall,lean*.8,density,17.)
    +.78*streaks(p,vec2(210.,62.),53.*fall,lean,density*.74,53.)
    +1.12*streaks(p,vec2(144.,47.),69.*fall,lean*1.1,density*(.21+.11*level),79.);
  if(level>=2.){
   float mist=(.35+.65*noise(vec2(p.x*5.+iTime*.3,p.y*12.)))*exp(-abs(p.y)*4.);
   sky=mix(sky,vec3(.16,.2,.27),mist*min(1.,rain.x)*(.09+.16*gust));
  }
  if(depth>0.)sky+=ice*rainRings(p,depth,fill)*(.034+.019*level+.13*flash);
  // The close rain glints between thunder strokes. The water holds the light longer.
  sky+=mix(vec3(.61,.71,.82),ice,.38)*drops*(.32+.20*iBands.z+.39*rain.z+.46*flash*pool);
  if(depth>0.)sky+=ice*pool*rain.z*.018*max(0.,wave+.45);
 }
 // The reflected light reaches farther across the river as the sky clears.
 float afterlight=storm.z*storm.w*smoothstep(0.,.13,contact)*exp(-max(0.,contact)*2.45);
 sky+=ice*pool*(flash*.065+(depth>0.?.14*afterlight:0.))*exp(-abs(p.y)*6.);
 float peakSky=max(sky.r,max(sky.g,sky.b));
 if(peakSky>.78)sky*=(.78+.22*(1.-exp(-4.55*(peakSky-.78))))/peakSky;
 sky*=1.-.45*dot(uv-.5,uv-.5);
 color=vec4(sky+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  function link(vertex,pixel){
    const prog=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,pixel]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    return prog;
  }
  const program=link(`#version 300 es
void main(){
 vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
 gl_Position=vec4(corner*2.-1.,0.,1.);
}`,fragment);
  // Each segment has its own birth time. Grow from its parent, then
  // conduct a return stroke from the tip back through the main trunk.
  const arcs=link(`#version 300 es
precision highp float;
layout(location=0) in vec4 ends;
layout(location=1) in vec4 timing;
layout(location=2) in vec3 stroke; // channel, start delay, duration
flat out int channel;
uniform vec4 clock; // age, contact, aspect, accent
out vec2 local;
flat out vec3 shape;
void main(){
 channel=int(stroke.x);
 float age=clock.x-stroke.y;
 float live=smoothstep(timing.x,timing.y,age);
 vec2 ab=ends.zw-ends.xy;
 vec2 dir=normalize(ab+vec2(.0000001));
 float len=length(ab)*live;
 float width=timing.z;
 float lag=max(0.,age-timing.x);
 float ret=age-stroke.z-.037*(1.-timing.x/stroke.z);
 float returnWave=exp(-abs(ret)*42.);
 float energy=.76*exp(-lag*timing.w)+.52*exp(-abs(lag)*70.);
 energy+=returnWave*(.75+clock.w)*min(1.,width*860.);
 energy*=1.-smoothstep(.38,.82,age);
 shape=vec3(len,width,energy);
 float pad=width*9.+.001;
 local=vec2((gl_VertexID&1)==0?-pad:len+pad,gl_VertexID<2?-pad:pad);
 vec2 pos=ends.xy+mat2(dir,vec2(-dir.y,dir.x))*local;
 gl_Position=live>0.?vec4(pos.x*2./clock.z,pos.y/.41-1.,0.,1.):vec4(2.,2.,0.,1.);
}`,`#version 300 es
precision highp float;
in vec2 local;
flat in vec3 shape;
flat in int channel;
out vec4 light;
void main(){
 float d=length(local-vec2(clamp(local.x,0.,shape.x),0.));
 float pixel=fwidth(local.y)+.00001;
 float r=max(shape.y,pixel*.46);
 float core=(1.-smoothstep(.32*r,r+.54*pixel,d))*min(1.,shape.y/r);
 float bloom=exp(-d/(shape.y*3.));
 light=vec4(0.);
 if(channel==0)light.rg=vec2(core,bloom)*shape.z;
 else if(channel==1)light.b=(core+.29*bloom)*shape.z;
 else light.a=(core+.29*bloom)*shape.z;
}`);
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const bands = gl.getUniformLocation(program, 'iBands');
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let k=0;k<3;k++){
    gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k,k===2?3:4,gl.FLOAT,false,44,k*16);
    gl.vertexAttribDivisor(k,1);
  }
  gl.bindVertexArray(null);
  const target=gl.createFramebuffer();
  const clock=gl.getUniformLocation(arcs,'clock');
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const uniforms=Object.fromEntries(['storm','iTime','rain','travel','leader','plane','flight','flicker[0]','companions[0]'].map(k=>[k,gl.getUniformLocation(program,k)]));
  s.surface={canvas,gl,program,resolution,bands,arcs,clock,buffer,vao,target,texture,uniforms};
  s.dispose=()=>{
    gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);
    gl.deleteFramebuffer(target);gl.deleteProgram(arcs);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas,gl,program,resolution,arcs,clock,buffer,vao,target,texture,uniforms}=s.surface;
const scale=a.shaderScale??1;
gl.useProgram(program);
s.effectQuality??=gl.getUniformLocation(program,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.uniform3f(resolution, width, height, 1);
const audio=window.avsShaderUniforms(a,s,s.surface);
const now=a.analysisTime??a.time??0;
const params=a.presetParams??{};
const bass=audio.previous[0],rise=bass-(s.lastBass??0);
const onset=a.rhythm?.onset??0;
const hit=audio.attack[0]>(s.lastAttack??0)+.035;
s.lastBass=bass;s.lastAttack=audio.attack[0];
const model=params.model??112;
const bolts=Boolean(model&32),flashes=Boolean(model&64);
const dynamicSky=Boolean(model&128),birds=Boolean(model&256);
// Preserve the current bolt and musical envelopes when changing the sky or rain.
if(now<s.lastTime || !s.levels){
  s.lastMain=undefined;s.lastStrike=undefined;s.power=0;s.extras=[];s.companions=new Float32Array(8);s.lastFlicker=-1;s.lastPeak=-5;
  s.lights=new Float32Array(16);s.slot=0;s.levels=[...audio.previous];s.baseline=[...audio.previous];s.recentPeak=.49;
  s.floor=undefined;s.rainAccent=0;
}
s.lastTime=now;
if(!bolts&&!flashes){s.power=0;s.extras=[];}
const sensitivity=params.sensitivity??1;
const impact=Math.max(hit?audio.attack[0]:0,rise*3.8,rise>.01?onset*.85:0);
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const shower=a.reducedMotion?0:audio.attack[2];
s.rainAccent+=(shower-s.rainAccent)*(1-Math.exp(-dt/(shower>s.rainAccent?.036:.23)));
s.travel=(s.travel??0)+(a.dt??dt)*(.021+.027*audio.phrase)*(params.drift??1);
const weight=.52*bass+.24*onset+.14*audio.previous[1]+.1*audio.previous[2];
s.floor=(s.floor??weight)+(weight-(s.floor??weight))*(1-Math.exp(-dt/2.1));
const rand=a.rand??Math.random;
const [low,mid,high]=audio.body;
const musicDt=Math.max(0,a.dt??dt);
if(dynamicSky){
  s.wind=(s.wind??0)+musicDt*(1.65*low+2.1*mid+1.35*audio.attack[2]);
}
if(birds){
  s.fly=(s.fly??.24)+musicDt*(.041+.028*mid+.013*high)*(a.presetParams?.flockTravel??1);
  s.wings=(s.wings??0)+musicDt*(8.+7.*mid+10.*audio.attack[2])*(a.presetParams?.wingRate??1);
}
// Measure attacks against the recent level in each band. A sustained note
// should not re-trigger when the cooldown expires.
let strongest=0,detail=0,activeBands=0;
for(let i=0;i<3;i++){
  const level=audio.previous[i],delta=level-s.levels[i];
  const excess=level-s.baseline[i];
  const edge=delta>.006?Math.min(1,delta*3.7+onset*.55):0;
  const score=edge*.37+Math.max(0,excess)*.41+level*.22;
  if(edge>.11)strongest=Math.max(strongest,score);
  if(edge>.11 && score>.26)activeBands++;
  detail=Math.max(detail,edge);
  s.baseline[i]+=excess*(1-Math.exp(-dt/1.45));
  s.levels[i]=level;
}
let flicker=-1;
if(dynamicSky && flashes){
  for(let j=3;j<16;j+=4)s.lights[j]*=Math.exp(-dt*10.);
  if(detail>.105 && now-s.lastFlicker>.115){
    s.lastFlicker=now;
    const k=4*(s.slot++%4);
    flicker=k;
    s.lights.set([(rand()-.5)*.93*width/height,.32+rand()*.48,
      .105+rand()*.21,.24+.47*detail],k);
  }
}else s.lights.fill(0);
const elapsed=now-(s.lastStrike??-5);
const sinceMain=now-(s.lastMain??-5);
// Track the upper envelope of attacks, with a lower bound for quiet passages.
s.recentPeak=Math.max(strongest,s.recentPeak*Math.exp(-dt/(a.presetParams?.stormPeakMemory??5.5)));
const threshold=Math.max(.32,.89*s.recentPeak)/Math.sqrt(sensitivity);
// Thunder onsets (seconds) and relative low-band strength in storm.mp3 v2.
// Follow this layer even when another sound leads the mix or playback seeks.
const stormTime=window.avsPlayer?.stormTime;
const synced=Number.isFinite(stormTime);
if(synced && !s.thunder){
  s.thunder=[
    [1.6,.55],[7.3,.6],[15.9,.88],[22.4,.83],[31,.61],[39.6,.8],[46,1],
    [54.4,.44],[62.8,.55],[72.6,.6],[79.7,.69],[88.7,.51],[98,.78],[105.5,1],
    [116,.75],[122.5,.68],[130.2,.51],[139.5,.43],[146.3,.84],[154.4,.52],
    [163.7,.73],[169.4,.72],[180.2,.43],[186,.74],[192.9,.39],[202.3,.28],
    [208.5,.4],[216.9,.22],[225.3,.49]
  ];
}
const cue=synced?s.thunder.find(([time])=>stormTime>=time-.32 && stormTime<time+.15):null;
// Space out main discharges on steady kicks. A growing phrase can break
// the longer hold, while recorded thunder keeps its exact cues.
const lift=Math.max(0,Math.min(1,a.rhythm?.energyTrend??0));
const exceptional=impact>.72 && weight>s.floor+.09;
const musicTrigger=dynamicSky
  ? sinceMain>2.4-.94*lift && elapsed>.55 && strongest>threshold
  : elapsed>(exceptional?.72:1.65-.55*lift) && bass>.105/sensitivity && impact>.22/sensitivity;
const mainHit=synced ? cue && cue!==s.previousCue : musicTrigger;
// Let some cloud flashes draw a channel between major thunder hits.
const cloudHit=bolts && !mainHit && !cue && elapsed>2.1 &&
  (((flicker>=0 || (!dynamicSky && detail>.25)) && rand()<.29) || (synced && elapsed>3.2 && !s.cloud));
const trigger=(bolts||flashes) && (mainHit || cloudHit);
s.previousCue=cue;
if(trigger){
  s.lastStrike=cue ? now-(stormTime-cue[0]+.32) : now;
  if(!cloudHit)s.lastMain=s.lastStrike;
  // Four depth slots from beyond the skyline to the near river bank.
  if(!s.planes?.length){
    s.planes=[0,1,2,3];
    for(let i=3;i>0;i--){
      const j=Math.floor(rand()*(i+1));
      [s.planes[i],s.planes[j]]=[s.planes[j],s.planes[i]];
    }
    if(s.planes[3]===s.plane)s.planes.reverse();
  }
  s.plane=s.planes.pop();
  s.origin=s.travel;
  const peak=Math.min(1,Math.max(0,(weight-s.floor-.07)*3.4));
  s.accent=now-(s.lastPeak??-5)>1.65?peak:Math.min(peak,.16);
  if(dynamicSky)s.accent=Math.max(s.accent,Math.min(1,strongest*1.46));
  if(cue)s.accent=cue[1];
  s.cloud=cloudHit || (bolts && rand()<(s.accent>.8 ? .16 : .38));
  if(cloudHit)s.accent=.18;
  if(s.accent>.48)s.lastPeak=now;
  s.power=cue ? .54+.72*s.accent : .46+.42*weight+.22*Math.min(1,impact)+.28*s.accent;
  s.center=(rand()-.5)*.72*width/height;
  s.duration=cue ? .14 : (.126+.102*rand()-.044*s.accent)/(params.growth??1);
  const aspect=width/height,segments=[];
  if(s.cloud){
    s.side=s.side ? -s.side : (rand()<.5?-1:1);
    s.center=s.side*aspect*(.32+.12*rand());
    if(cloudHit){
      s.power=.62+.18*rand();
      if(flicker>=0)s.lights.set([s.center,.54],flicker);
    }
  }
  s.path=makeStrike(rand,aspect,segments,s,0,0);
  s.extras=[];
  // A strong isolated hit can split in two. Reserve triples for coincident
  // attacks or exceptional peaks, without changing the main cooldown.
  const total=s.cloud || !dynamicSky?1:strongest>.57 || (activeBands>=2 && strongest>.44)?3:
    activeBands>=2 || strongest>.425?2:1;
  for(let i=1;i<total;i++){
    const free=[0,1,2,3].filter(n=>n!==s.plane && !s.extras.some(e=>e.plane===n));
    const centers=[s.center,...s.extras.map(e=>e.center)];
    let center=0,best=-1;
    for(let j=0;j<12;j++){
      const x=(rand()-.5)*.84*aspect;
      const distance=Math.min(...centers.map(c=>Math.abs(c-x)));
      if(distance>best){best=distance;center=x;}
    }
    const e={center,cloud:rand()<.65,plane:free[Math.floor(rand()*free.length)],accent:s.accent*.54,
      duration:s.duration*(.7+.48*rand()),delay:i*(.017+.043*rand())};
    makeStrike(rand,aspect,segments,e,i,e.delay);
    s.extras.push(e);
  }
  s.count=segments.length/11;
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(segments),gl.DYNAMIC_DRAW);
}
function makeStrike(rand,aspect,segments,strike,channel,delay){
  const sign=rand()<.5?-1:1;
  const crawl=strike.cloud;
  const end=[strike.center,crawl ? .45+rand()*.16:(strike.plane===3?.002:.02)];
  const limit=aspect*.46;
  const clip=x=>Math.min(limit,Math.max(-limit,x));
  const start=crawl
    ? [end[0]-Math.sign(end[0]||sign)*Math.min(.68,aspect*(.22+.14*rand())),.52+.18*rand()]
    : [clip(end[0]+sign*aspect*rand()*.29),.64+rand()*.17];
  // Bound both the forks and their recursive midpoint displacement.
  const altitude=y=>crawl ? Math.max(.34,Math.min(.77,y)) : y;
  const rough=.34+rand()*.43;
  function grow(from,to,birth,span,radius,levels,order){
    let points=[from,to];
    for(let i=0;i<levels;i++){
      const next=[from];
      for(let k=1;k<points.length;k++){
        const [x,y]=points[k-1],[u,v]=points[k];
        const jitter=(rand()-.5)*rough*(i===0?.78:1.);
        next.push([(x+u)*.5+(v-y)*jitter,altitude((y+v)*.5-(u-x)*jitter)],points[k]);
      }
      points=next;
    }
    const n=points.length-1;
    for(let k=0;k<n;k++){
      const emerge=order?1:Math.min(1,(k+1)/19);
      const r=radius*emerge*(1.-(order ? .78 : .28)*k/n)*(.84+.32*rand());
      segments.push(...points[k],...points[k+1],birth+span*k/n,birth+span*(k+1)/n,r,order?10+order*2:4.5,channel,delay,strike.duration);
    }
    const count=order===0?5+Math.floor(rand()*12+strike.accent*5):order===1?Math.floor(rand()*5):0;
    for(let j=0;j<count;j++){
      const k=Math.floor(n*(.1+.75*rand()));
      const [x,y]=points[k],dir=rand()<.5?-1:1;
      const long=order===0 && j===0 && !crawl && rand()<.58;
      const length=(order ? .035:.09)*(1.+rand()*2.3);
      const dest=[x+dir*length*(.35+rand()),long ? .018:y-length*(crawl?rand()-.38:rand()*1.34-.16)];
      dest[1]=altitude(dest[1]);
      grow(points[k],dest,birth+span*k/n,span*(long ? .86:.17+rand()*.46),
        radius*(long ? .82:.31+.31*rand()),long?7:order?4:6,order+1);
    }
    return points;
  }
  return grow(start,end,0,strike.duration,(.0011+rand()*.00078)*(.76+strike.plane*.16)*(channel?.81:1),8,0);
}
const age=now-(s.lastStrike??now);
const tip=s.path?.[Math.min(256,Math.floor(256*age/(s.duration||1)))]??[0,.5];
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
const h=Math.min(height,1440),w=Math.round(width*h/height);
if(s.w!==w || s.h!==h){
  s.w=w;s.h=h;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
if(s.power && age<.92 && bolts){
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(arcs);gl.bindVertexArray(vao);
  gl.uniform4f(clock,age,s.duration,width/height,s.accent);
  gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,s.count);
  gl.disable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);
  gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,width,height);gl.useProgram(program);
}
gl.uniform1f(uniforms.travel,s.travel);
const plane=s.plane??0;
gl.uniform2f(uniforms.plane,plane,((s.origin??s.travel)-s.travel)*(.17+.44*plane));
for(let i=0;i<2;i++){
  const e=s.extras[i],k=i*4;
  s.companions[k]=e?.plane??-1;
  if(!e)continue;
  const elapsed=age-e.delay;
  s.companions[k+1]=(s.origin-s.travel)*(.17+.44*e.plane);
  s.companions[k+2]=e.center;
  s.companions[k+3]=elapsed<0?0:.52*Math.exp(-Math.abs(elapsed-e.duration)*(a.presetParams?.stormCompanionFade??12));
}
gl.uniform4fv(uniforms['companions[0]'],s.companions);
gl.uniform3f(uniforms.flight,s.wind??0,s.fly??0,s.wings??0);
gl.uniform4fv(uniforms['flicker[0]'],s.lights);
gl.uniform4f(uniforms.leader,tip[0],tip[1],s.duration??.16,s.accent??0);
gl.uniform4f(uniforms.storm,s.center??0,now-(s.lastStrike??now),s.power??0,flashes&&!a.reducedMotion?(params.flash??.85):0);
gl.uniform1f(uniforms.iTime,a.time??0);
gl.uniform3f(uniforms.rain,params.rain??1,params.rainLevel??1,s.rainAccent);
if(a.drawFinishedShader)a.drawFinishedShader(s.surface,width,height,a,'shader-storm');
else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL && a.presentWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
