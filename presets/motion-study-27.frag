#version 300 es
precision highp float;
// @choices tunnelBeat Desligada | Só arcos | Arcos e câmera
uniform float tunnelBeat; // @slider 0 2 1 1
uniform float flightDistance; // @slider 2.1 5 0.05 2.8
// @choices flightPalette Rosa e azul | Coral e âmbar | Menta e violeta | Gelo e turquesa | Ouro e rubi
uniform float flightPalette; // @slider 0 4 1 0
uniform float greenTubeTravel; // @slider -10 10 0.1 1.005
uniform float greenTubeOffset; // @slider -6.75 7.25 0.1 0.395
uniform float greenTubeMid; // @slider -1.2 2 0.01 0.22
uniform float greenTubeLocal; // @slider -1.5 2.5 0.01 0.27
uniform float greenTubeCoolR; // @slider -1.5 2.5 0.01 0.2
uniform float greenTubeCoolG; // @slider -1.5 2.5 0.01 0.47
uniform float greenTubeCoolB; // @slider -1.5 2.5 0.01 0.235
uniform float greenTubeWarmR; // @slider -1.5 2.5 0.01 0.26
uniform float greenTubeWarmG; // @slider -1.5 2.5 0.01 0.37
uniform float greenTubeWarmB; // @slider -1.5 2.5 0.01 0.16
precision highp int;
// @element-color 274
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iFlightHistory[33]; // filtered bass, mids, highs and visual age
uniform vec4 iFlightOrbit[33]; // sine, cosine, lift and bank at each recorded birth
uniform vec4 iTraceLR[33]; // zw = left/right peak history, newest first
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
uniform float floorSpill; // @slider 0 1.5 0.05 1
out vec4 color;

// Motion Studies. Each numbered section defines a complete scene. The host integrates tempo and smooths the three bands.
float bell(float d){return 1./(1.+d*d);}
float t,px,low,mid,high;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float band(float u){return audioAmount*texture(iAudio,vec2(.004+.54*sq(fract(u)),.5)).r;}

// Original level camera. The floor projects to -eyeHeight / z.
const float eyeHeight=.449;
const float orbitScale=2.2;


vec3 trailColor(float age){
  vec3 tip=vec3(1.,.035,.38),body=vec3(.66,.085,.87),tail=vec3(.155,.31,.87);
  if(flightPalette>3.5){
    tip=vec3(1.,.81,.16);body=vec3(1.,.28,.025);tail=vec3(.92,.015,.18);
  }else if(flightPalette>2.5){
    tip=vec3(.78,.96,1.);body=vec3(.1,.62,1.);tail=vec3(.025,1.,.7);
  }else if(flightPalette>1.5){
    tip=vec3(.04,1.,.55);body=vec3(.095,.57,1.);tail=vec3(.65,.07,1.);
  }else if(flightPalette>.5){
    tip=vec3(1.,.105,.18);body=vec3(1.,.29,.04);tail=vec3(1.,.73,.09);
  }
  return mix(mix(tip,body,smoothstep(.08,.45,age)),tail,smoothstep(.38,.72,age));
}

// Reconstruct each point at its birth time. Only the same camera
// translation as the arches changes its projected position afterwards.
vec3 flightPoint(int j){
  vec4 sampleData=iFlightHistory[j];
  vec3 bands=sampleData.xyz*audioAmount;
  vec4 orbit=iFlightOrbit[j];
  float lift=orbit.z,bank=orbit.w;
  float sway=(.17+.55*bands.y)*lift+.62*bands.x+(.025+.36*bands.z)*bank;
  float height=eyeHeight*mix(.2,2.08,smoothstep(-.56,.72,sway));
  // Inset the orbit from the inner edge of the same ellipse as the arches.
  float archY=(height+.046*2.05)/.978;
  float limit=sqrt(max(0.,sq(1.94)-sq(archY)));
  float x=(1.36+.32*bands.y)*orbit.x+.18*bands.z*bank;
  x*=min(1.,limit/max(.001,abs(x)));
  float z=flightDistance-(.45+.23*bands.x)*orbit.y-greenTubeTravel*sampleData.w;
  return vec3(x,height-eyeHeight,orbitScale)/max(.32,z);
}

vec3 flight(vec2 p,float aa){
  if(abs(p.y)>1.42)return vec3(0.);
  // Let the tail fade before the camera catches it at close range.
  float life=clamp((flightDistance-1.27)/max(.01,greenTubeTravel),.35,1.55);
  float ageStep=.05/life;
  vec3 q=flightPoint(0),a=q;
  float tip=length(p-q.xy);
  float accent=audioAmount*max(iLook.y,iLook.w);
  vec3 headGlow=vec3(0.);
  if(tip<.15){
    headGlow=trailColor(0.)*(.48+.74*accent)
             *(bell(tip/(.015+.009*accent))+.32*bell(tip/(.043+.038*accent)))*(1.-smoothstep(.1,.15,tip));
  }
  vec3 wire=vec3(0.),spill=vec3(0.);
  // Project the light onto the same ground plane as the arch feet.
  vec2 ground=vec2(p.x,1.)*eyeHeight/max(.001,-p.y);
  // Below the far edge of the spill, skip the floor shading.
  float floorWindow=p.y<0. && floorSpill>0. ? 1.-smoothstep(3.4,4.6,abs(ground.x)) : 0.;
  vec2 lastFloor=vec2(q.x,1.)*orbitScale/q.z;
  for(int j=0;j<=32;j++){
    float age=iFlightHistory[j].w/life;
    if(age>=1.+ageStep)break;
    vec3 next=j==32?q:flightPoint(j+1);
    float visible=smoothstep(.39,.83,orbitScale/q.z);
    vec3 b=.5*(q+next);
    if(floorWindow>0.){
      float range=orbitScale/q.z;
      vec2 foot=vec2(q.x,1.)*range;
      vec2 span=foot-lastFloor;
      float f=sat(dot(ground-lastFloor,span)/max(1e-8,dot(span,span)));
      vec2 offset=ground-mix(lastFloor,foot,f);
      float height=eyeHeight+q.y*range;
      float radius=.13+.66*height;
      float floorAge=max(0.,age+(f-1.)*ageStep);
      float pool=bell(height/.29)*sq(1./(1.+dot(offset,offset)/sq(radius)));
      spill=max(spill,trailColor(floorAge)*pool*visible*(1.-smoothstep(.64,1.,floorAge)));
      lastFloor=foot;
    }
    vec2 extent=max(abs(a.xy-q.xy),abs(b.xy-q.xy));
    if(visible>0. && all(lessThan(abs(p-q.xy),extent+.15))){
      // Round the corners without breaking the line at orbit reversals.
      vec2 start=a.xy;
      float best=1.,along=0.;
      for(int k=1;k<=3;k++){
        float f=float(k)/3.;
        vec2 end=mix(mix(a.xy,q.xy,f),mix(q.xy,b.xy,f),f);
        vec2 v=end-start;
        float h=sat(dot(p-start,v)/max(1e-9,dot(v,v)));
        vec2 delta=p-(start+h*v);
        if(dot(delta,delta)<best){
          best=dot(delta,delta);
          along=f+(h-1.)/3.;
        }
        start=end;
      }
      float lag=max(0.,age+(along-.5)*ageStep);
      float fade=visible*(1.-smoothstep(.64,1.,lag));
      vec3 hue=trailColor(lag);
      float d=sqrt(best),z=mix(a.z,b.z,along);
      float width=(.0013+.0023*z)*espessura;
      float core=sat(.5+(width-d)/aa)*min(1.,2.*width/aa);
      float halo=.86*bell(d/(.008+.007*z))+.31*bell(d/(.036+.016*z));
      vec3 light=hue*halo*(.52+.38*z)+vec3(.88,.94,1.)*(.76*core+.52*bell(d/(2.*width)));
      wire=max(wire,light*fade*(1.-smoothstep(.08,.15,d)));
    }
    a=b;
    q=next;
  }

  return (wire+headGlow+.33*floorSpill*floorWindow*spill)*.87;
}

// A procession of standing arcs. All radii and ground contacts are projected
// from one eye height. The clock travels one bay in just under a second.
vec3 scene27(vec2 p){
  float travel=t*greenTubeTravel-greenTubeOffset;
  float first=fract(-travel);
  float warm=smoothstep(.0,.35,low-.87*high);
  vec3 white=mix(vec3(.42,.14,.025),vec3(.04,.16,.44),warm);
  vec3 tube=mix(vec3(greenTubeCoolR,greenTubeCoolG,greenTubeCoolB),vec3(greenTubeWarmR,greenTubeWarmG,greenTubeWarmB),warm);
  // Only the tubes change temperature. Keep the atmosphere and floor cool.
  vec3 haze=vec3(.078,.28,.54);
  vec3 air=vec3(.017,.132,.268);
  float thickness=sqrt(espessura);
  float framing=min(1.,iResolution.x/(1.56*iResolution.y));
  p/=framing;
  float blur=.5*px/framing;
  float drive=sat(.55*low+.65*mid+.38*high);
  vec3 trail=flight(p,2.*blur/sceneZoom);
  // Hold the distant arches through brief gaps between attacks.
  vec2 recent=.25*(iTraceLR[1].zw+iTraceLR[3].zw+iTraceLR[5].zw+iTraceLR[7].zw);
  float reach=tunnelBeat<.5?5.:3.55+5.4*smoothstep(.015,.76,.48*drive+.84*audioAmount*max(recent.x,recent.y));
  p.x=abs(p.x);
  // Backproject the matte floor to measure distance to the two feet.
  float floorZ=eyeHeight/max(.0001,-p.y);
  float floorX=p.x*floorZ/2.05-1.;
  vec3 sum=vec3(0.);
  for(int i=0;i<9;i++){
    float z=first+float(i);
    if(z>=reach) break;
    if(z<.38) continue;
    float r=2.05/z;
    float foot=p.y+eyeHeight/z;
    vec2 q=vec2(p.x,(max(0.,foot)+.046*r)/.978);
    // End the luminous core at the mounting plane, retaining optical
    // scattering below the cap. No displaced duplicate of the arch.
    float d=length(vec2(length(q)-r,min(0.,foot)));
    float nearFade=smoothstep(.38,.78,z);
    float farFade=1.-smoothstep(reach-1.24,reach,z);
    float id=floor(-travel)-float(i);
    float local=tunnelBeat<.5?0.:band(.07+.86*fract(id*.618));
    float gain=nearFade*farFade*(1.+greenTubeMid*mid*smoothstep(1.,4.,z)+greenTubeLocal*local);
    float rad=.01*r*thickness+.00039;
    float u=d/rad;
    float w=.0035*r*espessura;
    float width=sqrt(w*w+blur*blur);
    float filament=w/width*bell(d/width);
    float narrow=bell(u/1.03);
    float glow=bell(u/3.85);
    float veil=.71*bell(u/9.9)*(1.-smoothstep(9.,30.,u));
    vec3 col=white*filament+tube*narrow+(haze*glow+air*veil)*(1.+.31*low);
    if(foot<0.) col*=.48+.52*bell(foot/(.06*r));
    // Broad grazing spill on dry ground, in world space.
    float dz=floorZ-z;
    float falloff=bell(5.5*floorX)*bell(4.1*dz);
    col+=air*(1.25+.5*low)*falloff*floorSpill;
    if(dynamicColors())col=elementColor(id)*max(col.r,max(col.g,col.b));
    sum+=col*col*gain*gain;
  }
  vec3 result=sqrt(sum);
  if(p.y<0.){
    float grain=hash(floor(gl_FragCoord.xy))-.5;
    float ground=smoothstep(0.,.23,-p.y);
    result+=vec3(.003,.007,.014)*ground;
    result*=1.+grain*.07*ground;
  }
  // Combine luminous contributions like the arch halos, without a dark outline.
  return sqrt(result*result+trail*trail+.38*result*trail);
}
void main(){
  px=2./iResolution.y;
  t=iTime;
  vec3 sceneBands=tunnelBeat<.5?vec3(0.):iLook.yzw*audioAmount;
  low=sceneBands.x;
  mid=sceneBands.y;
  high=sceneBands.z;
  vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px/sceneZoom;
  if(tunnelBeat>1.5){
    p*=1.-.078*bassScale*low;
    p.x-=.055*midSwing*mid;
  }
  color=vec4(clamp(scene27(p),0.,1.),1.);
}
