#version 300 es
precision highp float;
uniform float printStationSway; // @slider -2.4 2.4 0.01 0.26
uniform float printPoreStart; // @slider -0.55 1.85 0.01 0.807
uniform float printPoreContrast; // @slider 0.3 1.9 0.01 0.988
uniform float printPaperR; // @slider -1.5 2.5 0.01 0.996
uniform float printPaperG; // @slider -1.5 2.5 0.01 0.996
uniform float printPaperB; // @slider -1.5 2.5 0.01 0.996
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
// @element-color 353
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Vórtice | Rosácea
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
// A five-colour relief print. Each pull of the ink travels from the
// rounded nose to the broad heel. Distances use a 448 x 252 paper grid.
float s17Noise(vec2 p){
    vec2 a=floor(p), b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
               mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
vec3 scene17(vec2 p){
    float aspect=iResolution.x/iResolution.y;
    vec2 q=aspect>=1.?p*vec2(224./aspect,126.):vec2(-p.y,p.x)*vec2(224.,126./aspect);
    q-=vec2(1.45,-.45);
    float r=length(q), aa=px*(aspect>=1.?max(126.,224./aspect):max(224.,126./aspect));
    vec3 paper=vec3(printPaperR,printPaperG,printPaperB);
    if(r<55.) return paper;

    float theta=atan(q.y,q.x)*16./TAU;
    float sector=floor(theta*2.+.5);
    float k=mod(sector,16.);
    float family=mod(k,4.);
    float cycle=fract(max(0.,t-1.568)*1.875);
    // Mint marks are a separate pass between the colour separations.
    bool top=q.y>0.;
    bool right=q.x>0.;
    float deg=atan(abs(q.y),abs(q.x))*360./TAU;
    float dotAngle=top?(right?27.2:(deg>38.?53.75:24.8)):(right?29.75:19.65);
    float dotStart=top?(right?159.:(deg>38.?123.:173.)):(right?139.:161.);
    float dotEnd=top?(right?190.:(deg>38.?154.:246.)):(right?162.:184.);
    float dTheta=(deg-dotAngle)*TAU/360.;
    float across=r*sin(dTheta);
    if(abs(across)<3.8){
        float slide=fract(cycle+.34);
        float travel=100.*(slide-.34)+3.*high;
        float stepSize=9.25;
        float index=floor((r-dotStart-travel)/stepSize+.5);
        float station=dotStart+travel+index*stepSize;
        float size=(2.25+.42*(hash(vec2(index,dotAngle))-.5))*sqrt(espessura);
        size*=smoothstep(dotStart-35.,dotStart-14.,station);
        size*=1.-smoothstep(dotEnd-1.,dotEnd+10.,station);
        if(size>.03 && index>=0. && abs(across)<size+aa*.6){
            float dist=length(vec2(r-station,across+printStationSway*sin(station)))-size;
            dist+=.58*(s17Noise(q*1.3)-.5);
            return mix(paper,vec3(.68,.862,.824),sat(.5-dist/aa));
        }
    }

    float a=sector*TAU/32.;
    float onset=0., extent=0., radius=0., accent=0.;
    vec3 ink;
    // Stagger the new impressions so each earlier colour exits over
    // the edge of the paper before the next one reaches full width.
    if(family==0.){
        float phase=fract(cycle+.802);
        float base=k==0.?112.:(k==8.?87.:101.);
        onset=base+13.*smoothstep(.0,.53,phase)+25.*smoothstep(.46,.74,phase)
                  +89.*smoothstep(.78,1.,phase);
        extent=3.+85.*smoothstep(0.,.62,phase)+50.*smoothstep(.62,1.,phase);
        radius=1.25+7.65*smoothstep(.0,.64,phase);
        accent=low;
        ink=vec3(.701,.016,.141);
    }else if(family==1.){
        float phase=fract(cycle+.438);
        float base=k==1.?(right?166.:121.):(k==5.?111.:(k==9.?79.:124.));
        onset=base+30.*smoothstep(.0,.48,phase)+90.*smoothstep(.49,1.,phase);
        extent=2.+84.*smoothstep(0.,.49,phase)+28.*smoothstep(.5,1.,phase);
        radius=1.1+7.6*smoothstep(.0,.46,phase);
        accent=mid;
        ink=vec3(.033,.166,.228);
    }else if(family==2.){
        float phase=fract(cycle+.137);
        bool vertical=k==6.||k==10.;
        float base=vertical?(k==6.?76.:80.):130.;
        float offset=top?(k==2.?-2.:(k==6.?-2.:(k==10.?.25:1.55))):
                         (k==2.?.74:(k==6.?-3.8:(k==10.?3.7:-.7)));
        a+=offset*TAU/360.;
        onset=base+(vertical?36.:47.)*smoothstep(.0,.74,phase)
                  +75.*smoothstep(.67,1.,phase);
        extent=(vertical?2.:8.)+(vertical?84.:92.)*smoothstep(.0,.595,phase);
        radius=1.+7.89*smoothstep(.0,.52,phase);
        accent=high;
        ink=vec3(.972,.744,.282);
    }else{
        float phase=fract(cycle+.305);
        float base=k==3.?122.:(k==7.?60.:(k==11.?103.:118.));
        if(!top) base+=k==7.?18.:k==3.?10.:4.;
        if(top && k==11.) return paper;
        a+=(top?(k==3.?.45:k==7.?1.26:1.89):(k==3.?1.84:-.58))*TAU/360.;
        onset=base+47.*smoothstep(.0,.75,phase)+82.*smoothstep(.62,1.,phase);
        extent=1.+103.*smoothstep(.0,.648,phase);
        radius=.85+7.85*smoothstep(.0,.642,phase);
        accent=mid;
        ink=vec3(.928,.477,.032);
    }
    float seed=hash(vec2(sector,7.81));
    onset+=3.*(seed-.5);
    float reach=min(9.*accent+3.*band(seed),onset*.085);
    onset-=reach;
    extent+=reach;
    radius*=sqrt(espessura)*(1.+.12*accent);
    if(r<onset-3.||r>onset+extent+4.)return paper;
    vec2 uv=rot(-a)*q;
    float nose=min(.22*extent,max(.64,.157*radius));
    float heel=min(.42*extent,radius);
    float span=max(.01,extent-nose-heel);
    float u=sat((uv.x-onset-nose)/span);
    float w=mix(nose,heel,u);
    uv.y+=w*(.095*sin(5.*u+19.*seed)+.046*sin(13.*u+8.*seed));
    float d=length(vec2(uv.x-onset-nose-span*u,uv.y))-w;
    if(d>aa+1.1)return paper;
    // Fibres deform the ink edge. Tiny missing flecks run with the
    // direction of printing and stay attached to the impression.
    vec2 fibre=vec2(uv.x-onset,uv.y)+seed*100.;
    d+=.83*(s17Noise(fibre*.38)-.5)+.47*(s17Noise(fibre*1.43)-.5);
    float coat=sat(.5-d/aa);
    vec2 tooth=rot(.52)*fibre*vec2(.81,1.56);
    float pores=s17Noise(tooth);
    float falloff=sat(1.6-aa);
    float poresMask=printPoreStart<printPoreContrast
      ? smoothstep(printPoreStart,printPoreContrast,pores)
      : printPoreStart>printPoreContrast ? 1.-smoothstep(printPoreContrast,printPoreStart,pores) : step(printPoreStart,pores);
    float holes=poresMask*falloff;
    ink=elementColor(mod(sector,32.),ink,mod(sector,8.)==0.);
    ink+=.049*(s17Noise(fibre*.57)-.5)+.042*(pores-.5);
    return mix(paper,ink,coat*(1.-holes));
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  float radius=length(p);
  p*=1.-.078*bassScale*sound.x;
  float turn=.055*midSwing*sound.y;
  if(Arranjo>.5 && Arranjo<1.5)turn+=motionVortexAmp*sin(motionVortexFreq*radius-motionVortexRate*iTime);
  else if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+motionRosetteRate*iTime,1.047198)-.523599);
    p=radius*(1.-.078*bassScale*sound.x)*vec2(cos(sector),sin(sector));
    turn+=motionRosetteSway*sin(motionRosetteSwayRate*iTime);
  }
  p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
 color=vec4(clamp(scene17(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
