#version 300 es
precision highp float;
uniform float copperWidth; // @slider -0.135 0.625 0.001 0.244
uniform float copperLightFreq; // @slider -13.5 22.5 0.1 3.97
uniform float copperLightSwell; // @slider -9.5 10.5 0.1 1.18
uniform float copperBackFreq; // @slider -27 45 0.1 9
uniform float copperBackR; // @slider -1.5 2.5 0.01 0.005
uniform float copperBackG; // @slider -1.5 2.5 0.01 0.037
uniform float copperBackB; // @slider -1.5 2.5 0.01 0.044
uniform float copperBackdropGlowR; // @slider -1.5 2.5 0.01 0.095
uniform float copperBackdropGlowG; // @slider -1.5 2.5 0.01 0.175
uniform float copperBackdropGlowB; // @slider -1.5 2.5 0.01 0.04
// @element-color 33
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
// Rolled brass. The front fold turns over a second, more oblique fluted sheet.
vec3 scene06(vec2 p) {
  float x=p.x*.535, y=.5-.5*p.y;
  float a=TAU*(t-.96)/5.19;
  float k=.5-.5*cos(a);
  float swell=smoothstep(.02,.94,k);
  float sweep=.5-.5*cos(a+.076*mid);
  float b=sin(a);
  // Project the top and lower edge of a moving sheet. The logarithmic
  // spacing packs grooves into the foreshortened radius along the top.
  float xr=1.53*tanh(x*.78);
  float roll=mix(.294+.108*sq(xr+.35),.566-.10*xr-.135*xr*xr,swell)
            -.038*b+.025*b*xr-.067*low*(1.-.55*xr*xr);
  float bottom=mix(.87+.168*sq(min(0.,xr))+.028*sq(max(0.,xr)),
                   .887+.012*cos(5.*xr+2.9)+.099*sq(max(0.,xr)),swell)
               -.051*b;
  float z=.57*(y-roll)/max(.26,bottom-roll);
  float u=mix(6.*log(1.+6.5*max(-.09,z)),10.1*z+2.45*z*z,swell)+.64*b;
  float blur=clamp(fwidth(u)*.52,.008,.22);
  float v=fract(u+.50)-.5;
  // Rounded metal flutes, with a narrow white strip reflected in the
  // curved face and a dimmer secondary reflection on the return bevel.
  float focus=exp(-sq((xr-.15*b+.055-.22*mid)/.244));
  float thick=clamp(copperWidth*sqrt(espessura),.15,.34);
  float face=1.-smoothstep(thick-blur-.025,thick+blur+.025,abs(v));
  float lip=exp(-sq((v-thick)/(.048+.018*high+blur)));
  float crest=exp(-sq((v+.08)/(.07+blur)));
  float hair=exp(-sq((v+.36)/(.03+blur)));
  vec2 normal=normalize(vec2(v/thick,1.));
  float lobe=1.-smoothstep(max(0.,.164-3.2*blur),.24+3.2*blur,abs(normal.x+.245));
  float light=.5+.5*cos(copperLightFreq*xr+copperLightSwell*swell+.6*b+z*1.2);
  float cold=smoothstep(.03,.345,z);
  vec3 shade=vec3(.006,.024,.029)+vec3(.012,.052,.065)*(1.-cold);
  vec3 green=mix(vec3(.045,.16,.178),vec3(.365,.428,.212),light);
  green+=vec3(.03,.151,.026)*exp(-sq((xr+.38-.18*b)/.11));
  green=mix(green,vec3(.13,.39,.52),smoothstep(.63,.83,z));
  vec3 front=shade*(1.-.80*cold)+green*(.48*face+.47*crest+.10*lip)*(.39+.66*cold);
  front+=vec3(.15,.29,.35)*lip*sat(2.*z-.77);
  float d=z-.123-1.81*sweep-.043*xr*xr-.036*b*xr;
  float lightBox=smoothstep(-.09,.15,d);
  float spec=smoothstep(.003,.095,d+.023*focus);
  float glow=exp(-sq((d-.25)/.295));
  vec3 copper=vec3(.215,.048,.015)+vec3(.37,.114,.052)*glow+
              vec3(.311,.352,.031)*focus*(.79+.21*glow);
  copper+=vec3(.103,.052,.017)*cos(6.283*v)+vec3(.185,.131,.064)*hair;
  vec3 brass=mix(vec3(.81,.413,.105),vec3(1.,.801,.366),smoothstep(-.255,.134,v));
  brass+=vec3(.118,.114,.04)*focus;
  vec3 warm=mix(copper,brass,face)+lip*vec3(.17,.245,.364);
  warm+=vec3(.151,.088,.042)*exp(-sq((v+.18)/.142));
  front=mix(front,warm,lightBox);
  if(dynamicColors())front=elementColor(floor(u+.5))*max(front.r,max(front.g,front.b));
  front+=vec3(.61,.691,.76)*lobe*spec*(1.+.27*high);
  front+=vec3(.095,.038,.012)*exp(-sq((d-.014)/.20));
  front*=1.+low*.25*lightBox;
  front+=vec3(.18,.234,.296)*exp(-sq((z-.014)/.024))*(.8+.33*xr-.45*swell);
  // Flutes on the trailing wave carry a much broader reflection. Each
  // facet tilts the light box slightly, breaking its edge into segments.
  float rise=mix(.154-.145*sin(xr*2.19+.03)-.054*xr,
                 .272+.091*cos((xr-.1)*2.7),swell)+.054*b;
  float h=(y-rise)/(.059-.012*swell)+.50*b;
  float row=floor(h+.5);
  float hv=h-row;
  float center=.54-1.22*smoothstep(.42,.77,sweep)+.048*b;
  float offset=xr-center+.045*row-.009*hv;
  float dist=abs(offset);
  float facing=.5+.5*cos(TAU*hv);
  float envelope=exp(-sq((h-.8)/4.));
  vec3 back=vec3(copperBackR,copperBackG,copperBackB)+vec3(copperBackdropGlowR,copperBackdropGlowG,copperBackdropGlowB)*envelope*(.15+.66*facing)*(.78+.22*sin(x*copperBackFreq));
  back+=vec3(.014,.043,.08)*exp(-sq((h+3.)/1.35));
  float panel=(1.-smoothstep(.462,.553,dist))*(1.-smoothstep(2.07,2.16,abs(h-.37)));
  float spark=exp(-sq((offset+.04)/.104));
  float cut=.52-.098*smoothstep(-.06,.40,offset);
  float facet=1.-smoothstep(cut-.033,cut+.055,abs(hv));
  vec3 amber=vec3(.756,.311,.077)+vec3(.159,.224,.134)*(.58+hv*.45+.45*swell);
  amber+=vec3(.113,.282,.062)*spark+vec3(.146,.119,.043)*exp(-sq((hv-.406)/.085));
  amber*=.93+.058*envelope+.055*low;
  back=mix(back,amber,panel*facet);
  float echo=xr-.066+.17*(row+4.)+.084*b;
  float reflected=(1.-smoothstep(.44,.523,abs(echo)))*(1.-smoothstep(.38,.61,abs(h+3.)));
  back+=(vec3(.745,.332,.124)+vec3(.17,.34,.061)*exp(-sq(echo/.12)))*reflected*(.26+.65*swell);
  float topBeam=(1.-smoothstep(.395,.48,abs(xr-.22+.05*row+.3)))*smoothstep(4.8,5.08,-h);
  back+=vec3(.656,.31,.083)*topBeam*(.61+.38*facing);
  float rim=.90*smoothstep(.802,.95,xr)*(1.-smoothstep(.34,.50,abs(h-3.)));
  back+=vec3(1.,.66,.26)*rim;
  vec3 col=mix(back,front,smoothstep(-.009,.005,z));
  return col*(1.-.10*sq(xr))+.009*(hash(gl_FragCoord.xy)-.5);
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
 color=vec4(clamp(scene06(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
