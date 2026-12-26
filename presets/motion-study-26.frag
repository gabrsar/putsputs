#version 300 es
precision highp float;
uniform float filmGrainGain; // @slider -0.075 0.125 0.001 0.006
uniform float filmMistReach; // @slider -55 97 0.1 17
uniform float filmBackdropR; // @slider -1.5 2.5 0.01 0.027
uniform float filmBackdropG; // @slider -1.5 2.5 0.01 0.018
uniform float filmBackdropB; // @slider -1.5 2.5 0.01 0.028
precision highp int;
// @element-color 205
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform float iBandAdvance[18];
uniform vec4 iStrikes[2]; // age, strength, position, dominant band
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
// A moving highlight runs from the tail towards the tip on each attack.
float s26Glint(vec4 hit,float along){
  return hit.y*(1.-smoothstep(.18,.42,hit.x))*bell(6.*(along-.08-2.7*hit.x));
}

// Parallel pairs of polished and frosted wires, in a sheared coordinate system.
vec3 scene26(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  float h=651./max(.8,min(1.,aspect)), pixel=px*h/sceneZoom;
  float y=651.-p.y*h;
  float x=(p.x+.57025*p.y)*h;
  float grit=hash(floor(gl_FragCoord.xy));
  vec3 film=vec3(filmBackdropR,filmBackdropG,filmBackdropB)+filmGrainGain*(grit-.5);
  float intensity=0.;
  vec3 coloured=vec3(0.);

  // Only the nearest five pairs can reach this pixel, including their halos.
  const float spacing=68.;
  float nearest=floor(x/spacing+.5);
  for(int i=-2;i<=2;i++){
    float id=nearest+float(i);
    float depth=hash(vec2(id,7.3));
    float offset=hash(vec2(id,3.1))-.5;
    float centre=spacing*id+44.*offset+.016*(depth-.5)*(y-651.);
    float gap=19.+11.*depth+6.*midSwing*mid;
    if(abs(x-centre)>gap+64.)continue;

    // Interleave registers across the frame. The host integrates each band's
    // travel so that a changing note changes velocity without jumping a wire.
    float bin=mod(7.*id+3.,18.);
    float drive=bin<6.?low:bin<14.?mid:high;
    float pitch=2360.+260.*depth;
    float phase=hash(vec2(id,1.8))+.126*t+.037*iBandAdvance[int(bin)];
    // Grow mostly at the tail so the tip keeps moving forward on release.
    float extension=pitch*min(.18,.058*bassScale*low+.065*drive);
    float span=pitch*(.082+.034*depth)+extension;
    for(int j=0;j<2;j++){
      float side=float(j);
      float d=.868*(x-centre+(1.-2.*side)*gap);
      if(abs(d)>55.)continue;
      float s=(fract((y+.43*d+side*(78.+48.*offset))/pitch-phase+.5)-.5)*pitch;
      float rough=(1.-side)*(.89+.22*offset);
      float endBlur=.48*pixel+1.+8.*rough;
      float axial=s+.8*extension;
      if(abs(axial)>span+endBlur)continue;
      float head=1.-smoothstep(span-endBlur,span+endBlur,abs(axial));
      float cloud=0.;
      float frost=0.;
      if(j==0){
        vec2 uv=vec2(d,s);
        float fleck=hash(floor(uv*.38));
        float grain=hash(floor(uv*.16));
        float dust=hash(floor(uv*.064));
        frost=.58*rough*(.43*fleck+.34*grain+.23*dust-.5);
        cloud=rough*(.57+.43*pulse(.021*s+id)+.5*frost);
        d+=frost*1.9;
        head*=1.-.86*smoothstep(.963,1.,fleck)*smoothstep(.5,.86,grain);
      }
      float along=.5+.5*axial/span;
      float glint=audioAmount*(s26Glint(iStrikes[0],along)+s26Glint(iStrikes[1],along));
      float spectral=audioAmount*textureLod(iAudio,vec2(exp2(-8.8+.46*bin),.5),0.).r;
      float w=(1.31+1.17*cloud)*espessura*(1.+.26*drive+.48*glint);
      float sigma=sqrt(w*w+.105*pixel*pixel);
      float core=exp2(-.72*sq(d/sigma))*w/sigma;
      float halo=bell(d/(4.2+5.*cloud+3.*glint));
      float mist=bell(d/max(.001,abs(filmMistReach)))*(1.-smoothstep(26.,52.,abs(d)));
      float shine=(.766-.32*rough+.42*frost)*core+
        (.089+.19*cloud+.31*frost)*halo+(.023+.08*cloud+.105*frost)*mist;
      float lit=max(0.,shine)*head*(.50+.33*depth+.69*drive+.56*spectral+.48*high+1.15*glint);
      if(dynamicColors())coloured+=elementColor(2.*id+side)*lit;
      else intensity+=lit;
    }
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
