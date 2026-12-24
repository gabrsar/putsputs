#version 300 es
precision highp float;
precision highp int;
// @element-color 205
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
// Paired polished wires and frosted tracks. Each pair crosses the frame
// together once every five source seconds, with a slight depth parallax.
// Top intercept, packet midpoint, axial pitch, diffusion of the emulsion.
const vec4 s26Tracks[24] = vec4[24](
  vec4(102, 626,2470,1.), vec4(152, 557,2580,0.),
  vec4(126,-140,2470,.91),vec4(175,-242,2580,0.),
  vec4(212,-453,2460,.78),vec4(257,-547,2560,0.),
  vec4(228, 643,2470,.88),vec4(290, 563,2570,0.),
  vec4(323, 844,2470,.94),vec4(373, 795,2560,0.),
  vec4(339, 167,2460,.85),vec4(396,  75,2580,0.),
  vec4(384,-1018,2460,1.),vec4(431,-1075,2570,0.),
  vec4(410, 870,2480,.87),vec4(449, 848,2580,0.),
  vec4(418, 189,2460,1.), vec4(459, 128,2570,0.),
  vec4(431,-526,2460,.84),vec4(481,-611,2580,0.),
  vec4(472, 470,2460,.95),vec4(518, 379,2580,0.),
  vec4(504,-596,2470,.93),vec4(552,-691,2580,0.)
);
vec3 scene26(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  float h=651./max(.8,min(1.,aspect)), pixel=px*h;
  float y=651.-p.y*h;
  float x=(p.x-min(.79,aspect*.44*smoothstep(.47,1.2,aspect)))*h+628.-.57025*y;
  float clock26=(t*.82-.05)/5.;
  float grit=hash(floor(gl_FragCoord.xy));
  vec3 film=vec3(.027,.018,.028)+.006*(grit-.5);
  if(x<33.||x>650.)return film;
  float intensity=0.;
  vec3 coloured=vec3(0.);
  for(int j=0;j<24;j++){
    vec4 track=s26Tracks[j];
    float d=.868*(x-track.x-(track.x-257.)*.000057*y);
    if(abs(d)>55.)continue;
    float phase=track.y+track.z*(clock26+0.0016*sin(3.2*clock26+float(j)));
    float s=(fract((y+.43*d-phase)/track.z+.5)-.5)*track.z;
    float rough=track.w;
    float span=track.z*(.131+.012*low);
    float endBlur=.48*pixel+1.+8.*rough;
    if(abs(s)>span+2.*endBlur)continue;
    float head=1.-smoothstep(span-endBlur,span+endBlur,abs(s));
    float cloud=0.;
    float frost=0.;
    if(rough>.1){
      vec2 uv=vec2(d,s);
      float fleck=hash(floor(uv*.38));
      float grain=hash(floor(uv*.16));
      float dust=hash(floor(uv*.064));
      frost=.58*rough*(.43*fleck+.34*grain+.23*dust-.5);
      cloud=rough*(.57+.43*pulse(.021*s+float(j))+.5*frost);
      d+=frost*1.9;
      head*=1.-.86*smoothstep(.963,1.,fleck)*smoothstep(.5,.86,grain);
    }
    float w=(1.31+1.17*cloud)*espessura;
    float sigma=sqrt(w*w+.105*pixel*pixel);
    float core=exp2(-.72*sq(d/sigma))*w/sigma;
    float halo=bell(d/(4.2+5.*cloud));
    float mist=bell(d/17.)*(1.-smoothstep(26.,52.,abs(d)));
    float shine=(.766-.32*rough+.42*frost)*core+
      (.089+.19*cloud+.31*frost)*halo+(.023+.08*cloud+.105*frost)*mist;
    float spectral=audioAmount*textureLod(iAudio,vec2(.01+.03*float(j),.5),0.).r;
    float lit=max(0.,shine)*head*(1.+.29*high+.46*spectral+.1*mid);
    if(dynamicColors())coloured+=elementColor(float(j))*lit;
    else intensity+=lit;
  }
  return film+(dynamicColors()?coloured:vec3(.998,.99,1.)*intensity);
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
 color=vec4(clamp(scene26(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
