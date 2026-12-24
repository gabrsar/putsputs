#version 300 es
precision highp float;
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

// Small luminous trails advect along the funnel. Wrap the cell ID as well
// as its position so a particle crosses the angular seam without respawning.
float s23Trails(float theta,float depth,float clock,float pixel){
  float dust=0.;
  for(int j=0;j<3;j++){
    float layer=float(j),count=37.+37.*layer;
    float travel=clock*(.57+.22*layer);
    float across=depth+.24*travel;
    vec2 grid=vec2((theta-travel+.32*sin(3.4*across+layer))/TAU*count,across*(6.+5.*layer));
    vec2 cell=floor(grid);
    cell.x=mod(cell.x,count);
    float h=hash(cell+layer*17.),v=hash(cell+39.);
    vec2 local=fract(grid)-.5;
    vec2 d=local+vec2(.27*(h-.5),.62*(v-.5));
    d.y+=.22*d.x;
    float width=.006+.016*v,blur=pixel*(3.1+2.6*layer);
    float w=sqrt(width*width+blur*blur);
    float streak=exp2(-sq(d.x/(.036+.15*v*v))-sq(d.y/w));
    streak*=1.-smoothstep(.4,.5,max(abs(local.x),abs(local.y)));
    dust+=streak*width/w*(.016+1.95*sq(h*h*h));
  }
  return dust;
}

vec3 scene23(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  float fit=min(1.,aspect);
  vec2 q=rot(-.21)*p/fit;
  q*=mix(vec2(1.04,.81),vec2(.79,1.08),smoothstep(.73,1.37,aspect));
  float r=max(length(q),.001),depth=log(r),theta=atan(q.y,q.x+1e-7);
  float pixel=px/(fit*sceneZoom*r);

  // Band advance is integrated by the host, including audioAmount.
  // Sound changes angular velocity, never the origin or the camera scale.
  float bass=(iBandAdvance[0]+iBandAdvance[1]+iBandAdvance[2]+
              iBandAdvance[3]+iBandAdvance[4]+iBandAdvance[5])/6.;
  float body=(iBandAdvance[6]+iBandAdvance[7]+iBandAdvance[8]+iBandAdvance[9]+
              iBandAdvance[10]+iBandAdvance[11]+iBandAdvance[12]+iBandAdvance[13])/8.;
  float air=(iBandAdvance[14]+iBandAdvance[15]+iBandAdvance[16]+iBandAdvance[17])/4.;
  float spin=.22*t+.138*bass;
  float flow=.49*t+.18*body;
  vec3 bands=iBands*audioAmount;
  float swell=bassScale*bands.x;
  float swing=midSwing*bands.y;
  float arms=3.,pitch=3.8;
  if(Arranjo>.5 && Arranjo<1.5){arms=2.;pitch=5.4;}
  if(Arranjo>1.5){arms=6.;pitch=2.55;}

  float z=depth+.095*spin;
  float wave=sin(3.1*z+.53*flow+sin(theta-.19*t));
  float bend=.29*sin(theta+1.83*z-.26*t)+.13*sin(2.*theta-2.2*z+.31*flow);
  float offset=-pitch*depth+.85*r-spin+bend+(.15+.08*swing)*wave;
  if(Arranjo>1.5)offset+=.21*sin(6.*theta-1.2*spin);
  float unit=arms/TAU;
  float bundle=(theta+offset)*unit;
  // The direction vector has continuous derivatives across the atan seam.
  vec2 tangent=vec2(-q.y,q.x)/(r*r);
  vec2 gradient=vec2(dot(tangent,dFdx(q)),dot(tangent,dFdy(q)));
  float envelope=.5+.5*cos(TAU*bundle);
  float lightSide=.5+.5*cos(theta-1.45*depth-.74*spin);
  float openEye=smoothstep(.069,.205,r);
  float rim=exp2(-sq((depth+1.54)*1.87));
  vec3 light=vec3(0.);
  float braid=3.42*z+.71*flow+.49*wave;
  float pitchAtRadius=max(1.35,pitch-.85*r);
  float flare=.75+.25*cos(2.*theta-3.2*z+flow);
  for(int j=0;j<20;j++){
    float i=float(j),h=hash(vec2(i,8.1)),k=hash(vec2(5.8,i)),v=hash(vec2(i,.77));
    float phase=TAU*h;
    float spread=(.105+.67*k*k)*(1.+.34*swell)*flare;
    float drift=sin(braid*(.61+.63*v)+phase+.24*flow*k);
    float winding=spread*(drift+.27*sin(phase+5.7*z+.74*flow));
    float lane=bundle+(winding+.16*(h-.5))*unit;
    float distanceToFibre=abs(fract(lane+.5)-.5)/unit;
    float shift=offset+winding;
    float footprint=.57*length(gradient+vec2(dFdx(shift),dFdy(shift)));
    float width=(.0016+.0028*v*v)*espessura*pitchAtRadius*(.79+.27/r);
    float halo=width*5.+footprint;
    if(distanceToFibre>4.*halo)continue;
    float w=sqrt(width*width+footprint*footprint);
    float ray=exp2(-sq(distanceToFibre/w))*width/w;
    ray+=.058*exp2(-sq(distanceToFibre/halo));
    float sheen=.5+.5*cos(phase+3.2*z+flow+.63*drift+theta);
    float bright=(.19+2.04*sq(sheen))*(.23+.77*v)*(.43+.57*lightSide);
    vec3 dye=mix(vec3(.11,.48,.99),vec3(.17,.96,.78),h);
    dye=mix(dye,vec3(.89,.98,1.),smoothstep(.60,.97,v));
    dye=elementColor(i,dye);
    light+=dye*dye*ray*bright;
  }
  float veil=.5+.5*cos(2.*theta+5.8*z+.53*flow+2.*wave);
  float haze=.012+.45*sq(envelope)*(.27+.73*veil)+.48*rim;
  float trails=s23Trails(theta,depth,.35*t+.14*bass+.24*air,pixel);
  light+=vec3(.002,.097,.13)*haze*(.32+.68*lightSide);
  light+=vec3(.43,.88,.94)*trails*(.39+1.25*bands.z);
  light*=openEye*(.90+.65*rim);
  return vec3(.002,.009,.015)+sqrt(1.-exp(-light));
}

void main(){
  px=2./iResolution.y;
  t=iTime;
  vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px/sceneZoom;
  color=vec4(scene23(p),1.);
}
