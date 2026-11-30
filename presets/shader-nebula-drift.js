// @putsputs-direct-webgl
// @putsputs-blendable
// Original cosmic landscape: emission gas, occulting dust, layered stars and spectral ionization.
function nebulaPath(z) {
  return [
    .56 * Math.sin(z * .63) + .19 * Math.sin(z * 1.29),
    .36 * Math.sin(z * .85 + .4) + .12 * Math.sin(z * 1.38)
  ];
}

function makeStar(region, birth, flight, aspect, far, id, seed) {
  // Fresh world positions are deterministic for a preset seed.
  let state = ((Number(seed) || 0) + Math.imul(id + 1, 0x9e3779b9)) >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const desiredDepth = far ? 2.76 + random() * .57 : 1.35 + random() * .94;
  const sheet = Math.round((flight + desiredDepth - .72) / .27);
  const z = .72 + sheet * .27;
  const depth = z - flight;
  const here = nebulaPath(flight);
  const ahead = nebulaPath(flight + 1.15);
  const x = (random() - .5) * 1.46 * aspect;
  const y = x * .29 + (random() - .5) * .69;
  const position = [
    here[0] + (x + (ahead[0] - here[0]) * .38) * depth,
    here[1] + (y + (ahead[1] - here[1]) * .38) * depth,
    z
  ];
  return {region, id, position, birth, respawn: Infinity};
}

const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution,iBands,iAttack;
uniform float iTime,iMotion;
uniform vec4 iPhrase,iJourney,iEvents[8],iSpectrum[3];
uniform vec4 iPulseOrigins[8],iLocalStars[24];
uniform vec4 iNovaOrigin,iNovaEvent;
out vec4 outputColor;
const float flightSpeed=.145;
const float sheetSpacing=.27;
const float firstSheet=.72;
const float firstStar=.76;
const float starSpacing=3.12;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 id=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(id),hash(id+vec2(1.,0.)),f.x),mix(hash(id+vec2(0.,1.)),hash(id+1.),f.x),f.y);}
float gas(vec2 p){return noise(p)*.58+noise(p*2.13+7.7)*.29+noise(p*4.67+19.3)*.13;}
float band(int n){return iSpectrum[n/4][n%4];}
vec3 stellarTint(float h){return mix(mix(vec3(.40,.62,1.),vec3(.91,.94,1.),smoothstep(.0,.75,h)),vec3(1.,.64,.31),smoothstep(.88,1.,h));}
vec3 stars(vec2 p,float scale,float threshold,float seed,float pixelWidth){
 vec2 grid=p*scale,id=floor(grid),cell=fract(grid);
 float h=hash(id+seed),h2=hash(id+seed+49.);
 vec2 center=vec2(hash(id+seed+11.),hash(id+seed+21.))*.64+.18;
 float d=length(cell-center)/scale;
 float size=mix(.00048,.0016,pow(h2,8.));
 float aa=.8*pixelWidth;
 float core=exp(-pow(d/(size+aa),2.));
 float halo=exp(-d/(size*3.7+aa))*.075;
 int region=int(floor(h2*11.999));
 float music=.70+band(region)*.35;
 float shimmer=.9+.10*sin(iTime*(.19+h*.11)+h2*21.);
 return stellarTint(h2)*(core+halo)*step(threshold,h)*shimmer*music;
}
vec2 skyRotate(vec2 p,float angle){
 float c=cos(angle),s=sin(angle);
 return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
vec2 orbitField(vec2 sky,vec2 center,float elapsed,float rate){
 vec2 offset=sky-center;
 return center+skyRotate(offset,-elapsed*rate/(1.+.52*dot(offset,offset)));
}
vec3 galacticDisk(vec2 p,float size,float inclination,float tilt,float epoch,float signature){
 vec2 disk=skyRotate(p,-tilt)/vec2(size,size*inclination);
 float radius=length(disk);
 if(radius>=1.84)return vec3(0.);
 float envelope=1.-smoothstep(.89,1.84,radius);
 float speed=mix(.87,.38,smoothstep(.09,1.35,radius));
 float angle=atan(disk.y,disk.x+.000001)-epoch*speed+signature;
 vec2 material=vec2(cos(angle),sin(angle))*radius;
 float mottling=noise(material*7.8+vec2(signature,9.3));
 float knots=noise(material*19.3+vec2(13.0,signature));
 float phase=2.*angle+2.53*log(radius+.08)+(mottling-.5)*.90;
 float arms=smoothstep(.21,.96,.5+.5*cos(phase));
 float winding=smoothstep(.09,.36,radius)*exp(-radius*1.14);
 float uneven=.50+.5*smoothstep(-.63,.77,sin(angle-.32)+mottling*.32);
 float lanes=smoothstep(.58,.94,.5+.5*cos(phase-.83))*smoothstep(.19,.81,mottling);
 float wisps=arms*winding*uneven*(.56+knots*.44)*(1.-lanes*.48);
 float haze=.016*exp(-radius*2.6);
 float bulge=.192*exp(-radius*7.3)+.056*exp(-radius*3.4);
 vec3 young=vec3(.49,.64,.88)*(.249*wisps+haze);
 vec3 old=vec3(1.,.78,.58)*bulge;
 vec3 clusters=vec3(.68,.79,1.)*pow(knots,8.)*arms*winding*.19;
 return envelope*(young+old+clusters);
}
vec3 distantSky(vec2 sky,float pixelWidth){
 // The large structures use a quiet clock independent of musical shocks.
 float epoch=iTime*.078;
 float halfWidth=clamp(iResolution.x/iResolution.y,.55,1.90);
 vec2 primary=vec2(-halfWidth*.59,.48)+vec2(.09*sin(epoch*.22),.032*sin(epoch*.31));
 vec2 companionGroup=vec2(halfWidth*.67,-.66)+vec2(.041*sin(epoch*.24),.056*sin(epoch*.20));
 float bearing=3.17+epoch*.15;
 vec2 direction=vec2(cos(bearing),sin(bearing));
 float distanceToCompanion=.22+.63*(1.-exp(-(epoch+.42)*.47));
 vec2 satellite=companionGroup+direction*distanceToCompanion;
 vec3 light=galacticDisk(sky-primary,.60,.65,-.32,epoch,.35);
 light+=galacticDisk(sky-companionGroup,.43,.47,.38,-epoch*.83,2.9)*.93;
 light+=galacticDisk(sky-satellite,.18,.54,.15,epoch*1.22,5.3)*.63;

 // A diffuse tidal tail shears between the two smaller galaxies.
 vec2 p=sky-companionGroup;
 float along=dot(p,direction)/distanceToCompanion;
 vec2 tangent=vec2(-direction.y,direction.x);
 float across=dot(p,tangent)-.14*sin(along*3.14159);
 if(along>0.&&along<1.&&abs(across)<.21){
  float falloff=across/(.037+sin(along*3.14159)*.047);
  float taper=smoothstep(.02,.29,along)*(1.-smoothstep(.69,1.,along));
  float texture=noise(vec2(along*7.-epoch*.18,across*19.+2.4));
  light+=vec3(.18,.29,.56)*exp(-falloff*falloff)*taper*(.025+texture*.064);
 }

 // Stars in the two distant fields drift with different orbital shear.
 vec2 far=orbitField(sky,primary,iTime,.009);
 vec2 nearer=orbitField(sky+vec2(.031,-.013),companionGroup,iTime,-.0055);
 light+=stars(far,119.,.992,27.,pixelWidth)*.62;
 light+=stars(nearer,73.,.985,83.,pixelWidth)*.85;
 return light;
}
vec2 flightPath(float z){
 return vec2(.56*sin(z*.63)+.19*sin(z*1.29),
             .36*sin(z*.85+.4)+.12*sin(z*1.38));
}
float starVisibility(float depth){
 return smoothstep(firstStar,firstStar+.28,depth)*
        (1.-smoothstep(firstStar+starSpacing-.48,firstStar+starSpacing,depth));
}
vec3 pulseStar(vec2 delta,float depth,float age,float strength,float frequency){
 float pulse=sqrt(strength)*(1.-exp(-age/.032))*exp(-age/.34);
 float radius=mix(.0045,.015,pulse);
 vec2 p=abs(delta)/depth;
 float d=length(p);
 float core=1.-smoothstep(radius*.42,radius+1./iResolution.y,d);
 float halo=exp(-d/(radius*2.4));
 float spikes=exp(-p.x/(radius*.24)-p.y/(radius*3.0))+
              exp(-p.y/(radius*.24)-p.x/(radius*3.0));
 vec3 tint=mix(vec3(1.,.79,.55),vec3(.58,.80,1.),frequency);
 return tint*pulse*(core*3.9+halo*.32+spikes*.26);
}
struct SliceImpact {
 vec2 push;
 vec3 wind;
 vec2 ion;
 vec3 stars;
};
void accumulateWind(inout SliceImpact slice,vec2 push,vec3 wind){
 slice.push+=push;
 slice.wind+=(1.-slice.wind)*wind;
}
void sceneImpacts(vec2 ray,vec3 camera,float nextSheet,out SliceImpact slices[12]){
 for(int j=0;j<12;j++)slices[j]=SliceImpact(vec2(0.),vec3(0.),vec2(0.),vec3(0.));
 vec2 axis=vec2(.8,.6),side=vec2(-.6,.8);

 // Sustained bass pushes a shallower bank independently of the stellar outflows.
 float bass=smoothstep(.08,.65,iBands.x);
 float bassIndex=(camera.z+1.35-firstSheet)/sheetSpacing-nextSheet;
 int lower=int(floor(bassIndex));
 for(int j=0;j<2;j++){
  int layer=lower+j;
  if(layer<0||layer>=12||bass<=0.)continue;
  float depth=firstSheet+(nextSheet+float(layer))*sheetSpacing-camera.z;
  float weight=1.-smoothstep(0.,1.,abs(bassIndex-float(layer)));
  vec2 base=camera.xy+ray*depth-flightPath(camera.z+depth);
  base-=vec2(.38*sin(iMotion*.40),-.24);
  vec2 bend=vec2(noise(base*2.8+vec2(8.2,19.4)),noise(base*3.7+vec2(16.4,3.2)))-.5;
  vec2 bentBase=base+bend*vec2(.31,.48);
  vec2 shape=vec2(dot(bentBase,axis)/1.10,dot(bentBase,side)/mix(.24,.66,bass));
  float section=dot(shape,shape);
  float cut=bass*weight*(1.-smoothstep(.15,1.,section));
  float rim=bass*weight*.36*smoothstep(.27,.83,section)*(1.-smoothstep(.91,1.73,section));
  rim*=mix(.28,1.,smoothstep(-.34,.29,bend.y+shape.x*.28));
  accumulateWind(slices[layer],axis*cut*.37,vec3(cut,rim,0.));
 }

 for(int j=0;j<24;j++){
  vec4 star=iLocalStars[j];
  if(star.w<0.)continue;
  vec2 delta=ray-star.xy;
  float d2=dot(delta,delta);
  if(d2>.0025)continue;
  int layer=int(star.z-nextSheet);
  if(layer<0||layer>=12)continue;
  float region=floor(star.w);
  float alpha=fract(star.w)*2.;
  float core=.005+.0015*fract(region*.618);
  float light=(1.-smoothstep(core*.28,core+1./iResolution.y,sqrt(d2)));
  light+=.16*exp(-sqrt(d2)/(core*2.0));
  vec3 tint=mix(vec3(1.,.76,.53),vec3(.56,.78,1.),region/11.);
  slices[layer].stars+=tint*light*alpha*(.34+.27*band(int(region)));
 }

 for(int j=0;j<9;j++){
  int slot=min(j,7);
  bool nova=j==8;
  vec4 event=nova?iNovaEvent:iEvents[slot];
  vec4 anchor=nova?iNovaOrigin:iPulseOrigins[slot];
  float frequency=event.z*.5,age=event.x;
  float lifetime=nova?3.4:mix(2.55,1.55,frequency);
  float afterglow=nova?5.3:mix(3.35,2.72,frequency);
  if(anchor.w==0.||event.y<=0.||age>=afterglow)continue;
  vec3 origin=anchor.xyz;
  float depth=origin.z-camera.z;
  int layer=int(round((origin.z-firstSheet)/sheetSpacing-nextSheet));
  if(layer<0||layer>=12||depth<=firstStar)continue;
  float visibility=starVisibility(depth);
  vec2 delta=camera.xy+ray*depth-origin.xy;
  float d2=dot(delta,delta);
  if(!nova&&d2<depth*depth*.013){
   slices[layer].stars+=pulseStar(delta,depth,age,event.y,frequency)*visibility;
  }

  // The red outer gas responds more broadly than the hotter blue-green core.
  float extent=nova?1.6:1.;
  float energized=sqrt(event.y)*visibility*smoothstep(.035,.27,age)*
                  (1.-smoothstep(.71,afterglow,age));
  float hydrogen=energized*(1.-smoothstep(.09,.59,d2/extent));
  float oxygen=energized*(.54+.46*frequency)*(1.-smoothstep(.008,.18,d2/extent));
  slices[layer].ion+=vec2(hydrogen,oxygen);

  float force=sqrt(event.y)*smoothstep(0.,.14,age)*(1.-smoothstep(.45,lifetime,age))*visibility;
  float distanceToStar=sqrt(d2);
  float eddy=noise(delta*2.9+origin.xy*4.1);
  float radius=age*(nova?.88:mix(.55,.87,frequency));
  float softness=mix(.20,.10,frequency)+age*.075;
  float edge=abs(distanceToStar-radius+(eddy-.5)*.13)/softness;
  float front=1.-smoothstep(.10,1.,edge);
  if(nova){
   float flash=(1.-exp(-age/.030))*exp(-age/.22);
   float hotSpot=exp(-d2/max(.00004,depth*depth*.00052));
   float ejecta=front*force*smoothstep(.31,.72,eddy)*smoothstep(.11,.38,age);
   vec3 edgeTint=mix(vec3(.57,.105,.032),vec3(.19,.48,.69),eddy);
   slices[layer].stars+=(vec3(1.,.82,.61)*hotSpot*flash*9.+edgeTint*ejecta*.46)*visibility;
  }
  if(force<=0.)continue;
  vec2 plume=delta-axis*(.16+age*mix(.50,.72,frequency));
  float width=(mix(.64,.27,frequency)+age*.11)*extent;
  float rawAcross=dot(plume,side)/width;
  float along=dot(plume,axis)/((mix(.81,.44,frequency)+age*.16)*extent);
  float rough=smoothstep(.16,.95,along*along+rawAcross*rawAcross);
  float across=rawAcross+(eddy-.5)*rough*.44/width;
  float section=along*along+across*across;
  float gust=min(1.,force*1.67)*(1.-smoothstep(.17,1.12,section));
  float rim=force*smoothstep(.28,.82,section)*(1.-smoothstep(.88,1.83,section));
  rim*=mix(.22,1.,smoothstep(.27,.71,eddy+along*.12));
  float shock=force*front*(.28+.72*smoothstep(-.38,.52,dot(delta,axis)));
  vec2 push=axis*gust*.43+side*clamp(across,-1.,1.)*rim*.31;
  push+=delta*(shock*.11/max(.06,distanceToStar));
  accumulateWind(slices[layer],push,vec3(gust,rim,shock));
 }
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 // Look ahead along the curved route and project each depth along the same ray.
 float flight=max(0.,iTime)*flightSpeed;
 vec3 camera=vec3(flightPath(flight),flight);
 float bank=.045*sin(flight*.83);
 mat2 roll=mat2(cos(bank),sin(bank),-sin(bank),cos(bank));
 vec2 look=(flightPath(flight+1.15)-camera.xy)*.38;
 vec2 ray=roll*uv+look;
 vec2 sky=ray;
 vec3 background=vec3(.0017,.0026,.008);
 float arm=sky.y-sky.x*.27-.16*sin(sky.x*.72+iJourney.x*.035);
 float skyHeight=arm/.55;
 float galactic=exp(-skyHeight*skyHeight);
 background+=vec3(.012,.017,.033)*galactic*(.35+gas(sky*2.2));
 float pixelWidth=1./iResolution.y;
 background+=distantSky(sky,pixelWidth);

 // Gather projected impulses in their world sheets before compositing depth.
 float nextSheet=floor(flight/sheetSpacing)+1.;
 SliceImpact impacts[12];
 sceneImpacts(ray,camera,nextSheet,impacts);
 vec3 nebula=vec3(0.),embeddedStars=vec3(0.);
 float transmission=1.;
 float lastSheet=firstSheet+12.*sheetSpacing;
 for(int layer=0;layer<12;layer++){
  float sheet=nextSheet+float(layer);
  float depth=firstSheet+sheet*sheetSpacing-flight;
  // Ease both ends of the volume so replenishing its slices stays continuous.
  float visibility=smoothstep(firstSheet,firstSheet+.28,depth)*
                   (1.-smoothstep(lastSheet-.48,lastSheet,depth));
  float nearLayer=1.-clamp((depth-firstSheet)/(lastSheet-firstSheet),0.,1.);
  float k=mod(sheet-1.,512.);
  vec2 point=camera.xy+ray*depth;
  vec2 q=point+vec2(k*11.71,k*7.39);
  vec2 flowSpace=vec2(q.x*.91,q.y*1.42-q.x*.38);
  float flow=noise(flowSpace*.84+vec2(13.7,-9.2));
  SliceImpact impact=impacts[layer];
  vec2 warped=flowSpace+vec2(.55,-.77)*(flow-.5)-impact.push*mix(.7,1.18,nearLayer);
  float billow=noise(warped*1.3);
  vec2 rotated=vec2(.80*warped.x-.60*warped.y,.60*warped.x+.80*warped.y);
  float middle=noise(rotated*2.74+vec2(8.1,13.6));
  float grain=noise(rotated*6.37+vec2(19.3,7.1));
  float body=.58*billow+.29*middle+.13*grain;
  float center=.34*sin(point.x*.78+k*.47+iJourney.x*.035)+(flow-.5)*.86;
  float height=(point.y-point.x*.27-center)/(mix(.97,.76,nearLayer)*sqrt(depth));
  float envelope=exp(-height*height)*visibility;
  // The gust removes both emissive gas and opaque dust along its path.
  float wisps=smoothstep(.49,.72,middle)*smoothstep(.46,.68,grain);
  float opening=clamp(impact.wind.x*mix(.98,1.17,flow),0.,1.);
  opening*=1.-wisps*.46*4.*opening*(1.-opening);
  float uncutDensity=smoothstep(.30,.73,body)*envelope;
  float density=uncutDensity*(1.-opening*.985);
  float core=density*smoothstep(.47,.78,body);

  // Compression and the traveling front light existing gas across each sheet.
  int region=int(mod(k*1.73+floor(q.x*.4+12.),12.));
  float note=band(region);
  float rimTexture=.31*flow+.46*middle+.23*grain;
  float compression=impact.wind.y*smoothstep(.29,.65,rimTexture);
  float shock=impact.wind.z;
  vec3 hydrogen=vec3(.67,.054,.19),oxygen=vec3(.022,.42,.32);
  vec3 reflection=vec3(.095,.20,.69),warmCore=vec3(.76,.29,.12);
  float chemistry=flow*.67+middle*.33;
  vec3 tint=mix(reflection,hydrogen,smoothstep(.32,.66,chemistry));
  tint=mix(tint,oxygen,(1.-smoothstep(.29,.48,flow))*smoothstep(.35,.69,middle)*.82);
  tint=mix(tint,warmCore,smoothstep(.56,.79,body)*smoothstep(.44,.69,chemistry)*.52);
  float rim=uncutDensity*(.27+.47*smoothstep(.42,.73,body))*compression*(1.-opening);
  float emission=density*(.031+note*.054)+core*(.16+shock*.50)+rim;
  // Excitation follows the gas that remains in this sheet.
  float ionAmount=density*(.50+.65*middle);
  vec2 ionization=min(impact.ion,vec2(1.));
  vec3 ionLight=ionization.x*vec3(.64,.075,.041);
  ionLight+=ionization.y*vec3(.057,.70,.59);
  nebula+=transmission*(tint*emission+ionLight*ionAmount);

  // Separate patchy dust from the luminous cloud so it can hide farther layers.
  float dustTexture=noise(warped*1.7+vec2(42.1,26.3));
  float dust=smoothstep(.35,.75,dustTexture*.78+middle*.22)*envelope;
  float opticalDepth=density*.075+dust*(1.-opening*.99)*mix(.13,.32,nearLayer);
  embeddedStars+=impact.stars*transmission*sqrt(visibility)*exp(-opticalDepth*.5);
  transmission*=exp(-opticalDepth);
  if(mod(sheet,4.)==2.){
   vec3 cluster=stars(point,26.,.988,61.+mod(sheet,128.)*17.,pixelWidth*depth);
   embeddedStars+=cluster*transmission*visibility*.37;
  }
 }
 vec3 light=nebula*2.13+embeddedStars+background*transmission;
 light*=1.-.16*smoothstep(.85,2.4,length(uv));
 // Roll off by peak channel to keep bright gas from bleaching. Let only
 // the hottest star cores move toward white.
 float peak=max(light.r,max(light.g,light.b));
 float mapped=1.-exp(-peak*1.85);
 vec3 graded=light*(mapped/max(peak,.0001));
 graded=mix(graded,vec3(mapped),.36*smoothstep(.45,1.1,peak));
 color=vec4(pow(graded,vec3(.94)),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const time = gl.getUniformLocation(program, 'iTime');
  const bands = gl.getUniformLocation(program, 'iBands');
  const localStars = gl.getUniformLocation(program, 'iLocalStars[0]');
  const pulseOrigins = gl.getUniformLocation(program, 'iPulseOrigins[0]');
  const novaOrigin = gl.getUniformLocation(program, 'iNovaOrigin');
  const novaEvent = gl.getUniformLocation(program, 'iNovaEvent');
  s.surface = {canvas, gl, program, resolution, time, bands, localStars, pulseOrigins, novaOrigin, novaEvent};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, bands} = s.surface;
const finishedScale = Math.min(.8, Math.sqrt(4500000 / Math.max(1, p.width * p.height)));
const scale = Math.min(a.drawFinishedShader ? finishedScale : .55, a.renderScale ?? .65);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const audio = window.avsShaderUniforms(a, s, s.surface);
const timeNow = Math.max(0, a.time || 0);
const flight = timeNow * .145;
const aspect = Math.min(1.45, p.width / Math.max(1, p.height));
const frequencyEdges = [0, 4, 9, 12];
if (s.starAudio !== audio) {
  s.starAudio = audio;
  s.nextStarId = 0;
  s.localStars = [];
  s.pulseOrigins = new Float32Array(32);
  s.starUniforms = new Float32Array(96);
  s.novaOrigin = new Float32Array(4);
  s.novaEvent = new Float32Array(4);
  s.nova = null;
  s.nextNova = 0;
  s.processedPulses = 0;
}
if (!s.localStars.length) {
  for (let region = 0; region < 12; region++) {
    s.localStars.push(makeStar(region, timeNow - 1, flight, aspect, false, s.nextStarId++, a.seed));
    s.localStars.push(makeStar(region, timeNow - 1, flight, aspect, true, s.nextStarId++, a.seed));
  }
}
for (let i = 0; i < s.localStars.length; i++) {
  const star = s.localStars[i];
  if (timeNow >= star.respawn || star.position[2] - flight <= .76) {
    s.localStars[i] = makeStar(star.region, timeNow, flight, aspect, true, s.nextStarId++, a.seed);
  }
}

const here = nebulaPath(flight);
const ahead = nebulaPath(flight + 1.15);
for (let count = Math.max(s.processedPulses, audio.eventCount - 8);
     count < audio.eventCount; count++) {
  const slot = count % 8;
  const event = slot * 4;
  const group = audio.events[event + 2];
  const strength = audio.events[event + 1];
  const end = frequencyEdges[group + 1];
  let region = frequencyEdges[group];
  for (let i = region + 1; i < end; i++) {
    if (audio.spectrum[i] > audio.spectrum[region]) region = i;
  }
  const aim = audio.events[event + 3] * aspect;
  let selected = -1;
  let best = Infinity;
  for (let i = region * 2; i < region * 2 + 2; i++) {
    const star = s.localStars[i];
    if (star.respawn !== Infinity) continue;
    const depth = star.position[2] - flight;
    const x = (star.position[0] - here[0]) / depth - (ahead[0] - here[0]) * .38;
    const y = (star.position[1] - here[1]) / depth - (ahead[1] - here[1]) * .38;
    if (depth < 1 || depth > 3.65 || Math.abs(x) > aspect * .92 || Math.abs(y) > .75) continue;
    const score = Math.abs(x - aim) + Math.abs(y) * .3;
    if (score < best) {
      selected = i;
      best = score;
    }
  }
  if (selected < 0) {
    // Regenerate an offscreen slot when both stars in this band are outside the view.
    const pair = region * 2;
    selected = s.localStars[pair].respawn === Infinity ? pair : pair + 1;
    if (s.localStars[selected].respawn !== Infinity) {
      s.pulseOrigins[slot * 4 + 3] = 0;
      continue;
    }
    s.localStars[selected] = makeStar(region, timeNow, flight, aspect, false, s.nextStarId++, a.seed);
  }
  const star = s.localStars[selected];
  const canExplode = strength >= .975 || (strength >= .93 && strength - audio.body[group] >= .18);
  if (canExplode && timeNow >= s.nextNova) {
    star.respawn = timeNow + 1.5;
    s.nova = {position: star.position, strength, group, time: timeNow};
    s.nextNova = timeNow + 8.5;
    s.pulseOrigins[slot * 4 + 3] = 0;
  } else {
    s.pulseOrigins.set(star.position, slot * 4);
    s.pulseOrigins[slot * 4 + 3] = 1;
  }
}
s.processedPulses = audio.eventCount;

const nextSheet = Math.floor(flight / .27) + 1;
for (let i = 0; i < s.localStars.length; i++) {
  const star = s.localStars[i];
  const depth = star.position[2] - flight;
  const sheet = Math.round((star.position[2] - .72) / .27);
  const layer = sheet - nextSheet;
  const visible = star.respawn === Infinity && layer >= 0 && layer < 12 && depth > .76;
  if (!visible) {
    s.starUniforms[i * 4 + 3] = -1;
    continue;
  }
  const appear = Math.min(1, Math.max(0, (timeNow - star.birth) / .95));
  const nearFade = Math.min(1, (depth - .76) / .28);
  s.starUniforms[i * 4] = (star.position[0] - here[0]) / depth;
  s.starUniforms[i * 4 + 1] = (star.position[1] - here[1]) / depth;
  s.starUniforms[i * 4 + 2] = sheet;
  s.starUniforms[i * 4 + 3] = star.region + appear * nearFade * .5;
}
if (s.nova && timeNow - s.nova.time < 5.3) {
  s.novaOrigin.set(s.nova.position);
  s.novaOrigin[3] = 1;
  s.novaEvent.set([timeNow - s.nova.time, s.nova.strength, s.nova.group, 0]);
} else {
  s.novaOrigin[3] = 0;
  s.nova = null;
}
gl.uniform4fv(s.surface.localStars, s.starUniforms);
gl.uniform4fv(s.surface.pulseOrigins, s.pulseOrigins);
gl.uniform4fv(s.surface.novaOrigin, s.novaOrigin);
gl.uniform4fv(s.surface.novaEvent, s.novaEvent);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface, width, height);
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
