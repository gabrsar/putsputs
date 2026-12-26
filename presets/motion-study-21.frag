#version 300 es
precision highp float;
uniform float prismSceneRate; // @slider -6 6 0.01 0.51
uniform float prismTwistRate; // @slider -12 12 0.1 1.17
uniform float prismTwistDepth; // @slider -8 8 0.1 0.84
uniform float prismGateFreq; // @slider -30 50 0.1 8.7
uniform float prismGateRate; // @slider -16 16 0.1 1.52
uniform float prismBackdropR; // @slider -1.5 2.5 0.01 0.002
uniform float prismBackdropG; // @slider -1.5 2.5 0.01 0.008
uniform float prismBackdropB; // @slider -1.5 2.5 0.01 0.042
uniform float prismGlowBlueR; // @slider -1.5 2.5 0.01 0.004
uniform float prismGlowBlueG; // @slider -1.5 2.5 0.01 0.068
uniform float prismGlowBlueB; // @slider -1.5 2.5 0.01 0.14
uniform float prismGlowVioletR; // @slider -1.5 2.5 0.01 0.062
uniform float prismGlowVioletG; // @slider -1.5 2.5 0.01 0.019
uniform float prismGlowVioletB; // @slider -1.5 2.5 0.01 0.15
precision highp int;
// @element-color 218
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Contracorrente | Tear de luz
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
// The two openings share a ruled surface. As each successive wire changes
// slope, its tangent slips a little farther down the foreground fold.
vec3 scene21(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  // Rotate in equal units on both axes so the fans can cross every edge.
  float scale=378./min(1.,aspect);
  float pixel=2.*scale/iResolution.y;
  vec2 pivot=vec2(.24*sin(.52*t-.57)+.08*sin(1.24*t),
                  .21*sin(.79*t)+.09*sin(1.57*t+.8));
  float angle=prismSceneRate*t+.68*sin(.78*t)+.29*sin(1.49*t+.5)
             +.14*low*sin(1.85*t);
  vec2 q=rot(-angle)*(p*vec2(1.,-1.)-pivot*vec2(aspect,1.))*scale;
  float swell=pulse(.63*t+.68*sin(.29*t));
  float twist=sin(prismTwistRate*t+prismTwistDepth*sin(.48*t));
  float x=q.x;
  float r=x/760.;
  // The two arms lead and trail independently, blending across the hinge.
  float arm=tanh(3.8*r);
  float bend=sin(4.7*r-1.63*t)+.43*sin(7.9*r+1.07*t);
  float swing=arm*(126.+62.*mid)*sin(1.32*t+.8*twist);
  float y=q.y-r*(105.*twist+swing+(52.+88.*mid)*bend);
  float lobe=exp2(-sq(y/260.));
  float violet=pulse(.47*t+2.6*r+1.);
  vec3 bg=vec3(prismBackdropR,prismBackdropG,prismBackdropB)+mix(vec3(prismGlowBlueR,prismGlowBlueG,prismGlowBlueB),vec3(prismGlowVioletR,prismGlowVioletG,prismGlowVioletB),violet)
          *lobe*(.22+abs(r)*(.64+.49*low));
  float phase=.274*t+.115*sin(1.57*t)+.082;
  float gate=sin(prismGateFreq*r+prismGateRate*t);
  float spread=.67+.49*swell+.14*sin(1.91*t+.4)+.36*low;
  spread+=.32*sq(sin(angle))+.16*arm*sin(1.67*t);
  float curl=.34+1.08*pulse(.81*t+1.9)+.35*low;
  float sweep=sin(2.21*t+.72*sin(.73*t));
  float focus=exp2(-sq(x/109.));
  vec3 energy=vec3(0.);
  float opacity=0.;
  for(int i=0;i<36;i++){
    float u=float(i)/35., v=u*u, w=v*v;
    float slope=(-.7184+u*(1.4106+.0496*u))*spread;
    slope+=(.037+.055*mid)*sin(5.6*u+1.32*t);
    float fold=-75.19*u+50.81*v+66.85*w+66.34*w*w+14.75*w*w*w*v;
    fold=fold*curl+(19.+21.*mid)*sin(6.28*u-1.64*t+2.6*r)
         +41.*twist*(2.*u-1.);
    float d=abs(y-fold-slope*x);
    if(d>70.) continue;

    // Travelling troughs open gaps along the wires as well as across them.
    float wave=u-phase+.138*r+.041*gate+.035*sin(5.*u-3.6*r+1.2*t);
    float glint=.56+.41*cos(10.8*wave-2.05)+.23*cos(17.3*wave+4.2*r+1.1*t)
                 +.12*sin(28.*wave-5.*r-.62*t);
    float nearEdge=smoothstep(.65,1.,u);
    float strength=smoothstep(.03,.87,glint+.09*nearEdge);
    float rim=pulse(3.3*t+2.8*r-12.*(1.-u));
    strength=max(strength,nearEdge*(.68+.32*rim));
    strength*=1.-.68*smoothstep(.36,.92,r)*smoothstep(.2,.93,cos(20.*u-2.6*r-1.5*t));
    // A narrow crest moves along the fan, lighting adjacent strands in sequence.
    float crest=bell((r-1.1*sweep+.46*(u-.5))/(.077+.075*high));
    strength=mix(strength,1.,crest*(.54+.44*high));
    float depth=.19+.81*strength;
    float width=(1.32+1.36*v+4.2*w*w+.60*w)*espessura;
    width*=mix(.18,1.,strength)*(.94+.26*low+.37*crest);
    float blur=.96+1.47*w+.31*focus;
    float sigma=sqrt(sq(blur)+sq(pixel)*.08333*(1.+sq(slope)));
    float aa=sigma*1.88;
    float core=smoothstep(-aa,aa,width-d)-smoothstep(-aa,aa,-width-d);
    float halo=bell(d/(2.1+width*1.38))*.073+bell(d/(11.+width))*.013;
    float lum=(core+halo*(1.-smoothstep(49.,70.,d)))*depth*(.95+.08*focus+.11*mid);
    vec3 hue=mix(vec3(.37,.79,1.),vec3(.57,.695,1.),smoothstep(-.34,.3,r));
    hue+=vec3(.072,.089,0.)*v+vec3(.096,.085,0.)*focus;
    hue-=vec3(.21,.10,0.)*smoothstep(.58,1.05,r)*(1.-v);
    float tint=pulse(4.1*u+2.4*r-.87*t);
    hue=mix(hue,vec3(.12,.96,1.),.74*tint*(1.-violet));
    hue=mix(hue,vec3(.76,.36,1.),violet*(.23+.54*tint));
    hue=mix(hue,vec3(.89,1.,1.),crest*(.45+.46*high));
    hue=elementColor(float(i),hue);
    energy+=lum*hue*(1.+crest*(.28+.61*high));
    opacity+=lum;
  }
  float transmittance=1./sqrt(1.+.82*opacity*opacity);
  return bg+energy*transmittance*(1.19+.27*smoothstep(1.,6.,opacity));
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  p.x*=1.-.065*bassScale*sound.x;
  p.x+=.044*midSwing*sound.y*sin(3.*p.y+iTime);
  if(Arranjo>.5 && Arranjo<1.5){
    p.y*=sign(p.x);
    p.x+=.115*sin(3.2*p.y-.85*iTime);
  }else if(Arranjo>1.5){
    p.x=abs(p.x)*1.24-.74;
    p.y+=.21*sin(4.*p.x+iTime);
  }
 color=vec4(clamp(scene21(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
