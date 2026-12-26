#version 300 es
precision highp float;
uniform float fieldAxisRate; // @slider -6 6 0.01 0.46
uniform float fieldTwistRate; // @slider -6 6 0.01 0.32
uniform float fieldTwistMid; // @slider -2 2 0.01 0.17
uniform float fieldTwistAmp; // @slider -1.6 1.6 0.01 0.16
uniform float fieldBackdropR; // @slider -1.5 2.5 0.01 0.003
uniform float fieldBackdropG; // @slider -1.5 2.5 0.01 0.032
uniform float fieldBackdropB; // @slider -1.5 2.5 0.01 0.009
uniform float fieldGradientR; // @slider -1.5 2.5 0.01 0.006
uniform float fieldGradientG; // @slider -1.5 2.5 0.01 0.056
uniform float fieldGradientB; // @slider -1.5 2.5 0.01 0.014
precision highp int;
// @element-color 179
uniform vec3 iResolution;
uniform float iTime;
uniform vec3 iBands;
uniform float iBandAdvance[18];
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Vórtice | Rosácea
uniform float Arranjo; // @slider 0 2 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
out vec4 color;

const float TAU=6.2831853;
float t,px;
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}

// ── 23 · Orbital Braid ──
// Short, tapered flecks follow the same diagonal flow as the fibres.
vec3 s23Dust(float x,float y,float phase,float air,float pixel){
  float dust=0.;
  for(int j=0;j<3;j++){
    float layer=float(j);
    float scale=3.6+1.45*layer;
    float a=2.35*x+phase*(.51+.13*layer)+2.1*layer;
    vec2 uv=vec2(x+.064*phase*(1.+.34*layer),y-.13*sin(a))*scale;
    vec2 cell=floor(uv);
    float h=hash(cell+layer),v=hash(cell+36.);
    vec2 local=fract(uv)-.5;
    vec2 q=local+vec2(.53*(h-.5),.64*(v-.5));
    q.y+=q.x*(.42*h-.2);
    float size=.036+.135*v*v;
    float w=.007+.017*h;
    float blur=.5*pixel*scale+.005*layer;
    float width=sqrt(w*w+blur*blur);
    float fleck=exp2(-sq(q.x/size)-sq(q.y/width))*w/width;
    fleck*=1.-smoothstep(.42,.5,max(abs(local.x),abs(local.y)));
    dust+=fleck*(.14+1.35*sq(h*h))*(.8+.2*cos(a)+.55*air);
  }
  return vec3(.19,.39,.34)*dust;
}

// Orthographic projection of a flaring, pitched bundle. An eye ray cuts
// each fibre's cone twice. Test both branches, including the returning arc.
vec3 scene23(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  float scale=min(1.,aspect/1.6);
  float pixel=px*(.87+.13/scale)/sceneZoom;
  vec3 bands=iBands*audioAmount;
  // The host integrates the spectrum with audioAmount. A kick changes the
  // speed of rotation without resetting the phase or moving the camera.
  float bass=(iBandAdvance[0]+iBandAdvance[1]+iBandAdvance[2]+
              iBandAdvance[3]+iBandAdvance[4]+iBandAdvance[5])/6.;
  float body=(iBandAdvance[6]+iBandAdvance[7]+iBandAdvance[8]+iBandAdvance[9]+
              iBandAdvance[10]+iBandAdvance[11]+iBandAdvance[12]+iBandAdvance[13])/8.;
  float air=(iBandAdvance[14]+iBandAdvance[15]+iBandAdvance[16]+iBandAdvance[17])/4.;
  float phase=fieldAxisRate*t+.08*sin(.47*t)+.14*bass;
  float twist=fieldTwistRate*t+fieldTwistMid*body;
  bool vortex=Arranjo>.5 && Arranjo<1.5;
  if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+.12*t,TAU/6.)-TAU/12.);
    p=length(p)*rot(.6*sin(.34*t))*vec2(cos(sector),sin(sector));
  }
  vec2 uv=p/vec2(scale,.69+.31*scale);
  vec2 axis=normalize(vec2(1.,.37));
  vec2 q=uv+vec2(1.78,.817);
  float x=dot(q,axis);
  float w=2.29*x-1.88;
  float y=dot(q,vec2(-axis.y,axis.x))-.101*sin(w)-.051;
  x+=.32;
  vec3 bg=vec3(fieldBackdropR,fieldBackdropG,fieldBackdropB)+vec3(fieldGradientR,fieldGradientG,fieldGradientB)*smoothstep(-2.,1.,p.x);
  bg+=s23Dust(x,y,phase+.12*air,bands.z,pixel);
  if(x<.03 || abs(y)>.426*x+.057) return bg;
  float d=vortex?.49:.46;
  float braid=vortex?.82:.39;
  vec3 light=vec3(0.);
  float size=.00163*espessura;
  float width2=size*size+.28*pixel*pixel;
  float gain=size*inversesqrt(width2);
  float halo2=sq(.006+pixel);
  float radiusScale=1.+.04*bassScale*bands.x;
  float minRadius=max(0.,abs(y)-2.8*sqrt(width2));
  minRadius*=inversesqrt(x*x+sq(d*minRadius))/radiusScale;
  for(int j=0;j<73;j++){
    float i=float(j);
    float a=hash(vec2(i,3.2));
    float r=.021+.282*a*a;
    if(r<minRadius)continue;
    r*=radiusScale;
    float b=hash(vec2(9.7,i)),h=hash(vec2(i,8.1)),c=hash(vec2(i,.77));
    float k=mix(2.7,6.8,b)*(1.-.25*a*a);
    float dr=d*r;
    float g=1.-dr*dr;
    float delta=r*r*x*x-g*y*y;
    float root=sqrt(max(delta,0.));
    vec2 s=(x+d*vec2(root,-root))/g;
    vec2 radius=s*r;
    // The strands orbit the original diagonal spine. Group their phases
    // loosely into two intertwined strands, tighter in the vortex arrangement.
    k=mix(k,vortex?7.45:5.5,braid);
    float start=(h-.5)*(6.28-.40*a);
    start=mix(start,sign(start)*TAU*.25,braid);
    float sway=(fieldTwistAmp+.16*midSwing*bands.y)*sin(twist+TAU*c);
    vec2 phi=k*(.69*log(s/2.87)+.218*(s-2.87))+3.01+
       start+phase+sway;
    vec2 cs=cos(phi),sn=sin(phi);
    vec2 ex=x-s-d*radius*cs,ey=y-radius*sn;
    vec2 omegaR=k*r*(.69+.218*s);
    vec2 tx=1.+dr*cs-d*omegaR*sn;
    vec2 ty=r*sn+omegaR*cs;
    // Refine the nearest point on the helix itself at the two silhouettes.
    // Both roots can hit the same fold, so count that light only once.
    vec2 stepS=(ex*tx+ey*ty)/max(vec2(.03),tx*tx+ty*ty);
    vec2 angle=stepS*omegaR/radius;
    vec2 cx=cs-sn*angle-.5*cs*angle*angle;
    vec2 sy=sn+cs*angle-.5*sn*angle*angle;
    s+=stepS;
    vec2 dx=x-s-d*r*s*cx,dy=y-r*s*sy;
    vec2 err2=dx*dx+dy*dy;
    if(min(err2.x,err2.y)>8.*halo2)continue;
    vec2 strength=gain*exp2(-err2/width2)+.012*exp2(-err2/halo2);
    strength*=(.72+.34*cs)*(1.-smoothstep(.65,1.15,abs(angle)));
    float bright=max(strength.x,strength.y);
    vec3 dye=mix(vec3(.36,.57,.89),vec3(.68,.84,.94),smoothstep(.35,.61,c));
    dye=mix(dye,vec3(.89,.96,.84),smoothstep(.74,.9,c));
    dye=elementColor(i,dye);
    float glint=1.+.24*bands.y+.48*bands.z*(.5+.5*cos(3.6*x+TAU*h+air*.4+t));
    light+=dye*dye*bright*glint*(.57+.34*h);
  }
  float core=y/(.055*x);
  float bloom=.019*exp2(-core*core);
  light*=smoothstep(.12,1.51,x)*.48+.13;
  return bg+sqrt(1.-exp(-light-vec3(.11,.6,1.)*bloom));
}

void main(){
  px=2./iResolution.y;
  t=iTime;
  vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px/sceneZoom;
  color=vec4(scene23(p),1.);
}
