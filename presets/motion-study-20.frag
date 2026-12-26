#version 300 es
precision highp float;
uniform float tapeHeadAmp; // @slider -0.1 0.1 0.001 0.006
uniform float tapeHeadFreq; // @slider -48 80 0.1 12
uniform float tapeChromaRipple; // @slider -0.8 0.8 0.01 0.061
uniform float tapeChromaRippleFreq; // @slider -48 80 0.1 13
uniform float tapeChromaRippleSpeed; // @slider -32 32 0.1 3
uniform float tapeCarrierGain; // @slider -0.3 0.5 0.001 0.05
// @element-color 29
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Mercúrio | Dobra de coral
uniform float Arranjo; // @slider 0 2 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
out vec4 color;

// Motion Studies. Each numbered section defines a complete scene. The host integrates tempo and smooths the three bands.
const float TAU=6.2831853;
float t,px,low,mid,high;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float band(float u){return audioAmount*texture(iAudio,vec2(.004+.54*sq(fract(u)),.5)).r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float pulse(float a){return .5+.5*cos(a);}
float bell(float d){return 1./(1.+d*d);}
float repeatDist(float x){return abs(fract(x+.5)-.5);}
// Integrate a narrow periodic stroke over the pixel, including partial periods.
float coverage(float x,float width,float footprint){
  float w=min(.48,width*espessura);
  float dx=max(.0001,footprint);
  vec2 q=x+w+vec2(-.5,.5)*dx;
  vec2 area=floor(q)*2.*w+min(fract(q),vec2(2.*w));
  return sat((area.y-area.x)/dx);
}
// Screen-space stroke for disconnected paths where adjacent fragments may
// belong to different primitives. Do not take derivatives across those seams.
float stroke(float d,float halfWidth){
  float w=halfWidth*espessura;
  return sat((w-abs(d))/px+.5)*min(1.,2.*w/px);
}
// Tape tracking. Interpolate head position, white level, dropout and colour
// independently from the stepped clock driving the short RF streaks.
float s20noise(vec2 q){
  vec2 i=floor(q), f=fract(q);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)-.5;
}
float s20zone(float y,float a,float b,float edge){
  return smoothstep(a-edge,a+edge,y)*(1.-smoothstep(b-edge,b+edge,y));
}
vec3 scene20(vec2 p){
  float halfWidth=min(.583,.89*iResolution.x/iResolution.y);
  if(abs(p.x)>halfWidth)return vec3(0.);
  float y=.5-.5*p.y;
  float u=mod(t,2.08);
  // Envelope knots: leading edge, signal, central dropout, warm/cool bias.
  vec4 k=vec4(.46,.65,.33,0.);
  k=mix(k,vec4(.405,.67,.6,0.),smoothstep(.0,.08,u));
  k=mix(k,vec4(.276,.8,.12,-.42),smoothstep(.08,.24,u));
  k=mix(k,vec4(.34,.64,.39,.39),smoothstep(.24,.32,u));
  k=mix(k,vec4(.24,.78,.05,-.58),smoothstep(.32,.47,u));
  k=mix(k,vec4(.372,.48,.66,.98),smoothstep(.47,.62,u));
  k=mix(k,vec4(.245,.79,.12,-.68),smoothstep(.62,.78,u));
  k=mix(k,vec4(.25,.72,.32,.04),smoothstep(.78,.95,u));
  k=mix(k,vec4(.365,.53,.53,-.15),smoothstep(.95,1.07,u));
  k=mix(k,vec4(.294,.79,.04,.09),smoothstep(1.07,1.25,u));
  k=mix(k,vec4(.382,.59,.44,.53),smoothstep(1.25,1.46,u));
  k=mix(k,vec4(.271,.77,.06,-.89),smoothstep(1.46,1.71,u));
  k=mix(k,vec4(.336,.73,.14,.08),smoothstep(1.71,1.83,u));
  k=mix(k,vec4(.46,.65,.33,0.),smoothstep(1.83,2.08,u));

  float field=floor(t*20.)+floor(fract(t*20.)*2.)*step(.21,high)*.5;
  float frame=mod(field,179.)*13.;
  float scan=min(1302.,iResolution.y)/sqrt(espessura);
  float row=floor(y*scan);
  float x=p.x*379.55/halfWidth;
  float col=hash(vec2(floor(x*.21),frame+floor(y*5.)))-.5;
  float grain=hash(gl_FragCoord.xy+frame)-.5;
  float jitter=s20noise(vec2(x*.011+frame,y*38.));
  float v=y+.008*jitter+.002*col;
  float head=k.x+tapeHeadAmp*sin(tapeHeadFreq*t)+.004*mid;
  float filled=smoothstep(head-.006,head+.004,v);
  float wrap=max(1.-smoothstep(.08,.18,u),smoothstep(1.96,2.08,u));
  float remnant=wrap*(1.-smoothstep(.036,.081,v));
  float lock=max(filled,remnant);
  float gap=mix(.76,.586,smoothstep(.08,.44,u))-.043*bell((u-.95)*11.);
  float dropout=s20zone(v,gap-.056,gap+.05,.022+.033*(1.-k.z));
  float end=bell((u-1.25)*13.)*smoothstep(.82,1.03,v);
  float gain=k.y+.064*bell((u-1.25)*12.)+.047*bell((u-1.83)*14.)*smoothstep(.5,.72,y)-tapeChromaRipple*cos((v-head)*tapeChromaRippleFreq+t*tapeChromaRippleSpeed)-.37*k.z*dropout-.42*end;
  gain-=.055+.095*bell((u-.62)*11.)*smoothstep(.65,.99,y);
  gain+=.055*low+.05*band(y)+.05*s20noise(vec2(y*17.,t*4.));
  gain=mix(gain,.31,remnant);
  float rust=k.w*s20zone(v,head-.009,head+.204,.054)*exp(-5.*max(0.,y-head));
  float darkRed=smoothstep(1.60,1.8,u)*(1.-smoothstep(1.85,2.08,u));
  float haze=smoothstep(.0,.33,y)*(1.-filled);
  float fringe=s20zone(u,1.73,1.97,.105)*bell((v-head+.013)*52.);
  float blank=.018*haze+.042*darkRed*haze+.245*fringe;
  float tint=rust+.55*end+.38*darkRed*haze;
  // Broken pulses have long solid cores, smaller fragments and a fine
  // vertical carrier that survives even when a head loses tracking.
  float r=y*151./sqrt(espessura)+.16*jitter;
  float strip=floor(r);
  float seed=hash(vec2(strip,frame));
  float rf=s20noise(vec2(x/(23.+85.*seed)+frame,r+frame));
  float bits=s20noise(vec2(x*.084+31.,r*1.51+frame));
  float dust=s20noise(vec2(x*.35+frame,r*3.17));
  float lineGain=hash(vec2(row,frame))-.5;
  float pulseShape=rf*1.04+bits*.63+dust*.44+.33*(seed-.5)+.119*lineGain;
  float snow=smoothstep(-.44,.44,pulseShape+(gain-.50)*.94);
  float leading=smoothstep(head-.19,head,v);
  float fleck=smoothstep(.615,.76,pulseShape+.16*leading);
  float base=mix(blank+(1.-blank)*fleck*.93,.078+.815*snow,lock);
  float cut=smoothstep(.32,.65,k.z)*dropout;
  base=mix(base,.241+.23*dust+.09*lineGain,cut*.91);
  float carrier=tapeCarrierGain*cos(1.03*x)*smoothstep(350.,1120.,iResolution.y)+.06*col;
  base+=(carrier+.135*grain+.074*lineGain+.078*dust)*(lock+fringe*.5);
  vec3 rgb=vec3(base)+vec3(.13,-.034,-.06)*tint+vec3(.002,.002,.014)*lock;
  if(dynamicColors())rgb=mix(rgb,base*elementColor(floor(strip/14.)),.64);
  rgb+=vec3(grain,col,dust)*(.068*lock+.032*haze);
  return clamp(rgb,0.,1.);
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  p.y*=1.-.054*bassScale*sound.x;
  p.y+=.039*midSwing*sound.y*sin(3.2*p.x-.8*iTime);
  if(Arranjo>.5 && Arranjo<1.5){
    p.y+=.16*sin(3.7*p.x-iTime+.65*sin(p.y*3.+iTime));
    p.x+=.11*cos(4.*p.y+.7*iTime);
  }else if(Arranjo>1.5){
    p.y=1.48*abs(p.y)-.62;
    p.y+=.18*cos(3.*p.x+.85*iTime);
  }
 color=vec4(clamp(scene20(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
