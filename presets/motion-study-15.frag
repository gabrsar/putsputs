#version 300 es
// @geometry bridges
precision highp float;
uniform float trackHeadOffset; // @slider -3.2 3.2 0.01 0.175
uniform float trackHeadWobble; // @slider -0.48 0.48 0.001 0
uniform float trackHeadRate; // @slider -20 20 0.1 2.51327
uniform float trackBackdropR; // @slider -1.5 2.5 0.01 0.053
uniform float trackBackdropG; // @slider -1.5 2.5 0.01 0.006
uniform float trackBackdropB; // @slider -1.5 2.5 0.01 0.019
uniform float trackFloorInkR; // @slider -1.5 2.5 0.01 0.089
uniform float trackFloorInkG; // @slider -1.5 2.5 0.01 0.015
uniform float trackFloorInkB; // @slider -1.5 2.5 0.01 0.026
precision highp int;
// @element-color 245
uniform vec3 iResolution;
uniform float iSteadyTime;
uniform int iBridgePass;
uniform vec2 iBridgePhase;
uniform vec4 iReleases[12],iReleaseMotion[12];
uniform float trackCoil; // @slider 0 1 1 0
uniform float trackWarm; // @slider 0 1 1 0
uniform float trackPeriod; // @slider 14 60 1 28
uniform float trackPeriod2; // @slider 14 60 1 28
uniform float trackRadius; // @slider 0.6 1.15 0.01 1
uniform float trackGap; // @slider 0 3 0.05 0
uniform float trackFloor; // @slider 0 1 0.01 1
uniform float trackCeiling; // @slider 0 1 0.01 0
uniform float trackShake; // @slider 0 1 0.01 0
uniform float trackParticles; // @slider 0 1 0.01 0.68
uniform float trackSparks; // @slider 0 1 0.01 0.32
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
uniform float sceneZoom; // @slider 0.65 1.8 0.01 0.88
uniform float bassScale; // @slider 0 3 0.05 0.35
uniform float midSwing; // @slider -3 3 0.05 0

const float TAU=6.2831853;
float scale(){return sceneZoom/max(1.,1.365*iResolution.y/iResolution.x);}
float sq(float x){return x*x;}
float bell(float d){return 1./(1.+d*d);}
#ifdef BRIDGE_VERTEX
// xy = recorded position, z = perspective, w = intensity at writing time.
uniform vec4 iBridge[194];
flat out vec4 ends;
flat out vec4 info;
flat out vec3 tint;
out vec2 local;
vec3 dye(float age){
  if(trackWarm>.5)return mix(vec3(1.,.55,.16),vec3(.88,.105,.012),smoothstep(.1,2.35,age));
  vec3 c=mix(vec3(.07,.79,1.),vec3(.12,.25,1.),smoothstep(.035,.215,age));
  c=mix(c,vec3(.72,.014,1.),smoothstep(.165,.46,age));
  c=mix(c,vec3(1.,.055,.28),smoothstep(.40,.79,age));
  c=mix(c,vec3(1.,.275,.015),smoothstep(.715,.96,age));
  c=mix(c,vec3(1.,.19,.15),smoothstep(1.235,1.55,age));
  return mix(c,vec3(1.,.055,.27),smoothstep(1.50,2.20,age));
}


vec4 curve(int base,int j,float u){
  vec4 a=iBridge[base+j],b=iBridge[base+j+1];
  vec4 prev=iBridge[base+max(0,j-1)],next=iBridge[base+min(96,j+2)];
  // The newest span grows between ticks. Match its tangent on both sides.
  float span=j==0?iBridgePhase.x:1.;
  vec4 m=j==0?b-a:(b-prev)/(j==1?1.+iBridgePhase.x:2.);
  vec4 n=j==0?(next-a)*span/(1.+span):.5*(next-a);
  return mix(a,b,u*u*(3.-2.*u))+u*(1.-u)*mix(m,-n,u);
}
float age(int j,float u){
  return (float(j)+u-1.+iBridgePhase.x+(j==0?(1.-u)*(1.-iBridgePhase.x):0.))/96.;
}
vec4 wire(int base,int j,float u){
  vec4 q=curve(base,j,u);
  if(iBridgePhase.y>.5){
    float phase=TAU*(age(j,u)*96.-iSteadyTime*10.)*.5;
    q.xy+=.011*q.z*vec2(.85*sin(phase),cos(phase));
  }
  return q;
}
void main(){
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
  int layer=iBridgePass,k=gl_InstanceID;
  tint=vec3(0.);ends=info=vec4(0.);
  if(layer==0){
    gl_Position=vec4(2.*corner-1.,0.,1.);
    local=gl_Position.xy*iResolution.xy/iResolution.y/scale();
    return;
  }
  int steps=iBridgePhase.y>.5?10:3;
  int per=layer<=2?48:layer==3?16:layer==4?96:layer==5?96*steps:1;
  int ch=k/per,part=k%per,base=ch*97;
  int j=layer<=2?part*2:layer==3?part*6+2:layer==5?part/steps:part;
  float u=layer==5?float(part%steps)/float(steps):0.;
  float v=layer==5?u+1./float(steps):1.;
  float lag=age(j,u);
  vec4 a,b;
  float pad;
  if(layer==7){
    vec4 e=iReleases[k],m=iReleaseMotion[k];
    float elapsed=iSteadyTime-e.z;
    if(elapsed<0.||elapsed>=m.z){gl_Position=vec4(2.,2.,0.,1.);local=vec2(0.);return;}
    float life=elapsed/m.z;
    ch=e.w<0.?1:0;lag=abs(e.w)/2.54;
    a=b=vec4(e.xy+m.xy*elapsed*(1.-.31*life),1.,0.);
    info=vec4(normalize(m.xy),life,m.w*(k%3==1?-1.:1.));
    pad=.085;
  }else{
    a=iBridge[base+j];b=iBridge[base+min(96,j+1)];
    if(layer<=2){
      b=iBridge[base+j+2];
      float side=layer==1?-1.:1.;
      vec2 plane=.15*(1.-vec2(a.z,b.z))+side*.273*vec2(a.z,b.z);
      vec2 gap=side*(plane-vec2(a.y,b.y));
      a.y=plane.x+side*gap.x;b.y=plane.y+side*gap.y;
      info=vec4(gap,a.z,b.z);pad=.55;
    }else if(layer==3){
      // Anchor the broad halo to a continuous age rather than jumping
      // to the next stored sample on every history tick.
      a=b=curve(base,j,1.-iBridgePhase.x);
      lag=float(j)/96.;
      pad=.80;info.x=a.z;
    }else if(layer==6){
      a=b=wire(base,0,0.);lag=0.;pad=.15;
    }else{
      if(layer==5){a=wire(base,j,u);b=wire(base,j,v);}
      pad=layer==4?.18:.045;
      info=vec4(a.z,b.z,a.w,b.w);
    }
  }
  tint=elementColor(float(ch),dye(2.54*lag),ch==1)*(1.-smoothstep(.45,1.,lag));
  if(trackPeriod2!=trackPeriod && ch==1 && !dynamicColors()){
    tint=mix(tint,trackWarm>.5?vec3(1.,.29,.05):vec3(.12,1.,.56),1.-smoothstep(0.,.21,lag));
  }
  // Apply framing to the recorded path, including reflections and sparks.
  float lane=iLook.x==1.?(ch==1?1.:-1.)*trackGap:0.;
  vec2 stretch=vec2(trackRadius-.032*lane,1.);
  a.xy=a.xy*stretch+vec2(0.,.034*lane*a.z*(layer<=2?-1.:1.));
  b.xy=b.xy*stretch+vec2(0.,.034*lane*b.z*(layer<=2?-1.:1.));
  ends=vec4(a.xy,b.xy);
  local=mix(min(a.xy,b.xy)-pad,max(a.xy,b.xy)+pad,corner);
  float turn=.055*midSwing*iLook.z*audioAmount;
  vec2 pos=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*local;
  pos*=scale()/(1.-.078*bassScale*iLook.y*audioAmount);
  float kick=trackShake*(.026*sq(iLook.y*audioAmount)+.035*audioAmount*iPulseTint.a);
  pos-=kick*vec2(sin(71.*iSteadyTime),cos(57.*iSteadyTime));
  gl_Position=vec4(pos*vec2(iResolution.y/iResolution.x,1.),0.,1.);
}
#else
flat in vec4 ends;
flat in vec4 info;
flat in vec3 tint;
in vec2 local;
out vec4 color;
void main(){
  int layer=iBridgePass;
  float aa=2./(iResolution.y*scale());
  vec2 axis=ends.zw-ends.xy;
  float f=clamp(dot(local-ends.xy,axis)/max(1e-10,dot(axis,axis)),0.,1.);
  vec2 d=local-mix(ends.xy,ends.zw,f);
  float r=length(d);
  vec3 light;
  if(layer==0){
    float mask=(local.y>0.?trackCeiling:trackFloor)*smoothstep(.035,.26,abs(local.y));
    light=vec3(trackBackdropR,trackBackdropG,trackBackdropB)+mask*vec3(trackFloorInkR,trackFloorInkG,trackFloorInkB);
  }else if(layer<=2){
    float h=mix(info.x,info.y,f),z=mix(info.z,info.w,f);
    float blur=.012+.42*h+.28*abs(d.y);
    float mask=layer==1?trackFloor*smoothstep(.035,.26,-local.y):trackCeiling*smoothstep(.035,.26,local.y);
    light=tint*mask*bell(length(d*vec2(1.13,.86))/blur)*(.09/(.065+blur))*(.30+.44*z)*(1.-smoothstep(.30,.54,r));
  }else if(layer==3){
    light=tint*.071*info.x*sq(bell(r/(.26+.08*info.x)))*(1.-smoothstep(.52,.8,r));
  }else if(layer==4||layer==5){
    float z=mix(info.x,info.y,f),heat=mix(info.z,info.w,f);
    float dist=r/(1.+.26*heat);
    if(layer==4){
      light=tint*(.62*bell(dist/(.008+.006*z))+.39*bell(dist/(.035+.013*z)))*(.32+.32*z)*(1.-smoothstep(.10,.17,r));
    }else{
      float radius=espessura*(iBridgePhase.y>.5?.68:1.)*(.0011+.00165*z);
      float core=clamp(.5+(radius-r)/aa,0.,1.)*min(1.,2.*radius/aa);
      float focus=bell(dist/(radius*1.78+.0009));
      vec3 white=trackWarm>.5?vec3(1.,.85,.46):vec3(.84,.91,.89);
      light=(tint*(.82*core+1.25*focus)+white*max(tint.r,max(tint.g,tint.b))*(.60*focus+.69*core))*(1.-smoothstep(.028,.045,r));
    }
  }else if(layer==6){
    light=(tint+.24)*(.8+.20*iLook.w)*(bell(r/.014)+.36*bell(r/.048))*(1.-smoothstep(.07,.15,r));
  }else{
    float life=info.z,u=dot(d,info.xy),v=dot(d,vec2(-info.y,info.x));
    float width=max(.68*aa,.0036*(1.-.6*life));
    float glow=bell(v/width)*bell(u/(u<0.?max(width,.032*(1.-life)):width));
    float flash=info.w<0.?sq(max(0.,1.-abs(life-.42)*8.)):0.;
    float envelope=smoothstep(0.,.08,life)*(1.-smoothstep(.08,.94,life))*abs(info.w)*(1.-smoothstep(.045,.083,r));
    light=(tint+.32)*envelope*(trackParticles*3.1*(glow+.13*bell(r/(.009+width)))+trackSparks*flash*7.*bell(r/(.003+width)));
  }
  color=vec4(1.-exp(-1.38*max(light,vec3(0.))),1.);
}
#endif
