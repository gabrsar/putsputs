#version 300 es
precision highp float;
uniform float lighthouseCoreEdge; // @slider 0.011001 0.229 0.001 0.033
uniform float lighthouseWhiteLevel; // @slider -1.95 2.019999 0.01 1.27
uniform float lighthouseLensSoft; // @slider 0.210001 2.625 0.01 0.52
uniform float lighthouseVioletR; // @slider -1.5 2.5 0.01 0.37
uniform float lighthouseVioletG; // @slider -1.5 2.5 0.01 0.036
uniform float lighthouseVioletB; // @slider -1.5 2.5 0.01 1
uniform float lighthouseBlueR; // @slider -1.5 2.5 0.01 0.014
uniform float lighthouseBlueG; // @slider -1.5 2.5 0.01 0.235
uniform float lighthouseBlueB; // @slider -1.5 2.5 0.01 1
// @element-color 226
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
// @choices Lente Ondulada | Concêntrica | Vertical
uniform float Lente; // @slider 0 2 1 0
// @choices Luzes Anéis | Discos | Tubos
uniform float Luzes; // @slider 0 2 1 0
uniform float difracao; // @slider 0 1 0.01 0.65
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
// Each cue drives the same twelve lamps. Coordinates and tube heights in
// hundredths of the frame. Negative drive selects a violet discharge.
vec3 scene16(vec2 p) {
    float tm=mod(t,9.478);
    vec4 a[12];
    float v=1.;
    if (tm<1.17) {
        v=1.-smoothstep(.42,.51,tm);
        a=vec4[12](vec4(49,6,14,1),vec4(52,-2,7,-1.48),vec4(23,20,10,-1.04),vec4(12,0,8,0),
                   vec4(0,44,10,.45),vec4(25,43,10,-.65),vec4(49,66,14,-1.05),vec4(85,66,14,.98),
                   vec4(47,94,15,.74),vec4(51,99,14,-1.18),vec4(65,80,5,.18),vec4(89,24,1,.18));
    } else if (tm<2.33) {
        float b=smoothstep(1.29,1.52,tm), f=smoothstep(1.58,1.76,tm);
        v=smoothstep(1.17,1.24,tm)*(1.-.63*smoothstep(2.,2.24,tm));
        a=vec4[12](vec4(18,21,11,1.+b),vec4(29,20,12,.97),vec4(33,34,8,1.),vec4(36,41,32,1.85*f),
                   vec4(55,19,12,1.36),vec4(45,0,9,.59),vec4(12,34,8,-b),vec4(12,92,13,.53),
                   vec4(43,78,11,.94),vec4(43,95,12,1.12),vec4(58,94,13,-1.-f),vec4(64,80,12,.97));
    } else if (tm<3.12) {
        float b=smoothstep(2.47,2.62,tm),f=smoothstep(2.69,2.83,tm);
        a=vec4[12](vec4(23,19,10,.88),vec4(29,27,14,1.18),vec4(31,32,6,-1.33),vec4(15,31,9,-.7),
                   vec4(55,23,13,.81),vec4(62,30,5,1.71*f),vec4(79,30,7,-.86*b),vec4(21,3,9,.49*f),
                   vec4(4,94,13,.64),vec4(41,83,14,-1.49),vec4(51,92,14,1.11),vec4(58,79,8,1.14));
    } else if (tm<3.84) {
        float b=smoothstep(3.2,3.37,tm), f=1.-smoothstep(3.48,3.72,tm);
        a=vec4[12](vec4(23,20,10,.98),vec4(30,21,10,1.04),vec4(17,34,8,1.88*f),vec4(30,34,7,-2.31*f),
                   vec4(44,-3,8,2.*b),vec4(58,20,10,-2.04*b),vec4(57,28,5,-1.22),vec4(53,30,1,.59),
                   vec4(2,92,14,-1.53*b),vec4(41,80,10,-2.38*f),vec4(45,93,14,1.2),vec4(59,80,10,2.15*f));
    } else if (tm<4.97) {
        float b=smoothstep(4.,4.19,tm)*(1.-smoothstep(4.33,4.42,tm));
        a=vec4[12](vec4(48,7,13,-1.83),vec4(54,7,14,1.27),vec4(34,27,5,-1.25*b),vec4(44,34,8,1.02),
                   vec4(23,38,2,-1.66),vec4(85,41,35,-1.08*b),vec4(0,61,23,.46*b),vec4(23,79,10,1.),
                   vec4(34,88,7,-1.33*b),vec4(51,89,13,.62),vec4(51,74,2,-1.91*b),vec4(37,74,2,1.69*b));
    } else if (tm<5.79) {
        float b=1.-smoothstep(5.13,5.36,tm);
        a=vec4[12](vec4(50,6,15,1.28),vec4(23,33,8,-1.62),vec4(18,44,10,-1.19*b),vec4(34,20,12,-1.89*b),
                   vec4(44,34,8,-1.39),vec4(51,34,8,1.11),vec4(85,41,35,2.16*b),vec4(0,61,23,1.45*b),
                   vec4(15,79,12,1.03),vec4(22,79,12,-1.23),vec4(58,66,14,-1.42),vec4(51,80,10,-1.99));
    } else if (tm<6.81) {
        float b=smoothstep(6.,6.22,tm),f=smoothstep(6.3,6.49,tm);
        v=1.-.76*smoothstep(6.03,6.24,tm)+.65*f;
        a=vec4[12](vec4(21,34,8,-1.32),vec4(44,34,8,1.-b),vec4(23,22,12,.98*b),vec4(53,6,14,.74),
                   vec4(23,45,12,-2.04*f),vec4(62,28,8,.91),vec4(89,16,6,.96),vec4(23,80,12,1.-b),
                   vec4(52,79,10,-1.52-b),vec4(43,97,10,.89),vec4(55,3,3,.98),vec4(92,75,15,.86));
    } else if (tm<7.52) {
        float b=smoothstep(7.18,7.47,tm);
        a=vec4[12](vec4(23,20,10,-1.12),vec4(23,43,10,1.-b),vec4(48,6,12,1.02),vec4(51,41,35,-1.36+b),
                   vec4(23,63,24,-1.16+b),vec4(42,80,11,1.02*b),vec4(56,90,10,-1.49*b),vec4(58,66,14,1.-b),
                   vec4(85,66,14,1.02*b),vec4(0,43,9,.64*b),vec4(96,19,7,.41),vec4(48,99,8,-1.26));
        v=1.-.72*smoothstep(6.84,6.99,tm)+.66*b;
    } else if (tm<8.27) {
        float b=smoothstep(7.74,7.98,tm);
        v=1.-smoothstep(8.04,8.26,tm);
        a=vec4[12](vec4(23,20,10,.88),vec4(23,61,25,.84),vec4(49,0,10,1.12),vec4(49,41,35,1.05),
                   vec4(85,66,14,-1.94+b),vec4(90,66,14,.96),vec4(48,74,2,1.16),vec4(23,38,1,.81),
                   vec4(0,44,11,-1.44),vec4(51,96,10,1.1),vec4(92,24,1,1.36),vec4(43,78,10,.91*b));
    } else {
        float b=smoothstep(8.79,8.88,tm)*(1.-smoothstep(8.96,9.13,tm));
        float f=smoothstep(8.99,9.21,tm);
        a=vec4[12](vec4(23,19,3,.22),vec4(23,34,8,.54*f),vec4(51,0,9,.24),vec4(51,41,35,2.02*b),
                   vec4(23,61,24,-1.97*b),vec4(41,102,7,.65),vec4(51,88,10,.78*f),vec4(42,79,10,b),
                   vec4(0,67,14,.63*b),vec4(85,23,9,-1.03*b),vec4(23,0,9,.82*b),vec4(10,0,9,.68*f));
    }
    if (v<.002) return vec3(0.);
    float aspect=iResolution.x/iResolution.y;
    vec2 uv=vec2(.5)+p*vec2(.5/clamp(aspect,1.,1.78),-.5);
    // Follow the local normal of each groove, in screen space.
    vec2 normal=vec2(1.,0.);
    float flute=p.x*12.8;
    if(Lente<.5){
        float phase=3.4*p.y+.38*t;
        flute=7.8*(p.x+.14*sin(phase)+.045*sin(2.*phase));
        normal=normalize(vec2(1.,.476*cos(phase)+.306*cos(2.*phase)));
    }else if(Lente<1.5){
        float r=length(p);
        flute=8.6*r;
        normal=r>0.?p/r:vec2(1.,0.);
    }
    vec2 axis=normal*vec2(1./clamp(aspect,1.,1.78),-1.);
    float diffraction=difracao*(.85+.35*high);

    float n=2.*(fract(flute+.5)-.5), n2=n*n;
    float aa=fwidth(flute);
    float lens=1.-smoothstep(.21,lighthouseLensSoft,aa);
    float seam=coverage(flute+.5,.063,aa);
    float jitter=hash(vec2(floor(flute+.5),16.));
    float rim= n2*n2*n;
    float rib=mix(.73,1.-.38*seam-.40*n2,lens)*(.91+.15*jitter);
    float bend=lens*(.009*n+.067*rim+.086*rim*n2*n2*n2);
    float gleam=lens*n2;
    float fft=band(.48),air=band(.86);
    vec3 light=vec3(0.);
    vec2 scale=vec2(clamp(aspect,1.,1.78),1.);
    for (int i=0;i<12;i++) {
        vec4 s=a[i];
        if(abs(s.w)<.01) continue;
        vec2 d=uv-s.xy*.01;
        if(abs(d.x)>.33 || abs(d.y)>.39) continue;
        float id=float(i);
        d.x+=.004*sin(tm*3.+id*2.2);
        float h=s.z*.005;
        float bar=1.-smoothstep(.011,lighthouseCoreEdge,h);
        vec2 q=d+axis*bend*(Luzes<1.5?.62:1.);
        float tube;
        float radius=.034+.82*h;
        if(Luzes<1.5){
            float r=length(q*scale);
            float edge=r-radius;
            float dist=Luzes<.5?abs(edge):max(edge,0.);
            float width=.004+.006*espessura+.002*low;
            tube=.94*exp2(-sq(dist/width))+.43*exp2(-sq(edge/.032))
                 +.15*exp2(-sq(r/(radius+.045)));
        }else{
            float dy=abs(q.y)-h;
            float u=q.x/mix(.040,.021,bar);
            float halo=exp2(-.62*u*u-1.85*sq(max(dy,0.)/.073));
            tube=.62*exp2(-1.18*u*u)*(1.-smoothstep(-.008,.012,dy))+halo*(.45-.23*bar);
            tube+=.32*gleam*exp2(-1.72*sq(q.x/.084)-2.4*sq(max(dy,0.)/.081));
            tube+=.098*exp2(-sq(d.x/.073)-sq(max(dy,0.)/.083));
        }
        float tick=fract(tm*5.8+id*.381);
        float power=abs(s.w)*v*(.90+.12*exp2(-4.*tick))*(1.+.12*low+.13*mid+.09*high+.13*mix(fft,air,fract(id*.38)));
        vec3 hue=s.w<0.?vec3(lighthouseVioletR,lighthouseVioletG,lighthouseVioletB):vec3(lighthouseBlueR,lighthouseBlueG,lighthouseBlueB);
        if (h>.09 && s.w<0.) hue=mix(vec3(.046,.13,1.),hue,smoothstep(-.65,1.,d.y/h));
        float white=smoothstep(lighthouseWhiteLevel,2.02,power);
        hue=mix(hue,s.w<0.?vec3(.76,.67,1.):vec3(.67,.79,1.),white);
        float lum=tube*power;
        vec3 tint=mix(vec3(.018,.026,1.),hue,smoothstep(.03,.93,lum));
        light+=elementColor(id,tint)*lum;
        // Symmetric first-order spectra along the groove normal.
        if(diffraction>0.){
            vec2 delta=d*scale;
            float along=abs(dot(delta,normal*vec2(1.,-1.)));
            float across=abs(dot(delta,normal.yx));
            float spread=.052+.108*diffraction;
            vec3 offset=(vec3(along)-spread*vec3(1.23,1.,.81))/.013;
            vec3 order=exp2(-offset*offset);
            float ray=bell(across/.003)*exp2(-sq(along/.145));
            light+=diffraction*power*(.54*order*bell(across/.009)+.64*ray*mix(hue,vec3(1.),.45));
        }
    }
    light=max(vec3(0.),light-.021);
    return (rib+.12*seam*smoothstep(.65,2.,light.b))*(1.-exp2(-2.24*light));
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
 color=vec4(clamp(scene16(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
