// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Volumetric combustion: broad coal bed, ten advected depth slices, smoke absorption.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec2 iFireTuning;
uniform vec2 iBrazier; // retained heat, ember rate
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform sampler2D iHeatField;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform vec3 iAttack;
uniform vec2 iCombustion; // current fuel and delayed heat
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iEvents[8]; // age, strength, region, spatial seed
uniform vec4 iSpectrum[3];
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
float life(vec4 e){return e.y*smoothstep(0.,.16,e.x)*exp(-e.x*.75);}

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float sum=0.,weight=.54;
 for(int i=0;i<4;i++){sum+=noise(p)*weight;p=mat2(1.67,1.24,-1.24,1.67)*p;weight*=.49;}
 return sum;
}


// A broad combustion bed is viewed through ten independently advected slices.
// Music changes fuel distribution and buoyant releases, never the camera.
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=pixel/iResolution.xy;
 float aspect=iResolution.x/iResolution.y;
 vec2 p=vec2((uv.x-.5)*aspect,uv.y);
 float time=iMotion*.26,era=iJourney.x;
 float slot=uv.x*11.;
 float note=mix(spectral(floor(slot)),spectral(ceil(slot)),smoothstep(0.,1.,fract(slot)));
 if(hasOption(1)||hasOption(2)||hasOption(7)){
  bool pixels=hasOption(1),brazier=hasOption(7);
  vec2 field=brazier?uv:vec2(uv.x,clamp((uv.y-.012)/(pixels?.69:.94),0.,1.));
  float gust=(.030+.041*iCombustion.y)*sin(time*.71+field.y*2.1);
  if(!brazier)field.x=clamp(field.x-field.y*field.y*gust,0.,1.);
  float heat=pixels?texelFetch(iHeatField,ivec2(clamp(field*vec2(textureSize(iHeatField,0)),vec2(0.),vec2(textureSize(iHeatField,0)-1))),0).r
                   :texture(iHeatField,field).r;
  if(pixels)heat=floor(heat*18.)/18.;
  vec3 flame=vec3(smoothstep(.025,.39,heat),smoothstep(.17,.74,heat),smoothstep(.53,1.,heat));
  if(brazier){
   heat=pow(heat,1.-.30*min(1.,.20+.53*iBrazier.x));
   flame=vec3(min(1.,2.9*heat),.92*pow(clamp((heat-.17)*1.45,0.,1.),1.2),.61*pow(clamp((heat-.70)*3.3,0.,1.),1.4));
  }else if(!pixels){
   vec2 edge=vec2(1.5,1.)/vec2(textureSize(iHeatField,0));
   float adjacent=texture(iHeatField,field+edge).r;
   flame=vec3(.96,.17,.035)*heat+vec3(1.,.71,.24)*pow(heat,2.1);
   flame+=vec3(.33,.09,.055)*max(0.,adjacent-heat)*2.8;
  }
  if(hasOption(3))flame=flame.bgr*vec3(.55,.94,1.25);
  if(hasOption(4))flame*=vec3(1.5,1.12,.65);
  if(brazier||iCombustion.y>.01){
   vec2 cell=brazier?field*vec2(80.,42.)-vec2(.45*sin(iMotion*1.7+field.y*6.),iMotion*5.):field*vec2(126.,70.)-vec2(0.,time*21.);
   float seed=hash(floor(cell));
   float rate=brazier?iBrazier.y*(.008+.027*iBrazier.x):.025+.012*iAttack.z;
   float spark=step(1.-rate,seed)*(1.-smoothstep(.04,brazier?.16:.27,length(fract(cell)-.5)));
   float power=brazier?.78*(1.-field.y):iCombustion.y;
   flame+=iFireTuning.y*spark*power*(hasOption(3)?vec3(.23,.72,1.):vec3(1.,.52,.12));
  }
  color=vec4((vec3(.009,.006,.014)+flame*iFireTuning.x)*(1.-smoothstep(.85,1.,field.y)),1.);
  return;
 }
 float bed=hasOption(4)?1.18:1.;
 p.y/=max(.35,bed*(.78+.47*iLook.y+.66*note));
 p.x+=.055*iLook.z*sin(p.y*9.);
 float draft=(.092+.094*iCombustion.y)*sin(time*.67+p.y*2.8)+.063*iPhrase.z;
 p.x-=p.y*p.y*draft;
 // Index-of-refraction shimmer concentrated above the combustion bed.
 float hotAir=smoothstep(.10,.43,p.y)*(1.-smoothstep(.57,1.04,p.y));
 p.x+=hotAir*(.003+.005*note)*sin(32.*p.y-6.*time+2.6*sin(p.x*19.+time*2.));
 float sway=.052+.019*sin(era*.26);
 float bedWidth=max(.65,aspect*.67);
 // Individual onsets ease into rising thermal currents among the tongues.
 float release=0.;
 for(int j=0;j<8;j++){
  vec4 e=iEvents[j];
  if(e.y<=0.||e.x<=0.)continue;
  float x=e.w*.68+sway*sin(p.y*6.-e.x*1.7+e.w*4.);
  float y=.08+e.x*.115;
  vec2 offset=(p-vec2(x,y))/vec2(.075,.19);
  release+=exp(-dot(offset,offset))*life(e)*.10;
 }
 float loft=smoothstep(.045,.49,p.y);
 float fuel=mix(iCombustion.x,iCombustion.y,loft);
 float audioFuel=.029*iBands.x+.055*iPhrase.x+.035*note+release+fuel*.028;
 float cooling=1.30-.07*iBands.y;
 vec3 light=vec3(.006,.005,.009),transmission=vec3(1.);
 float totalFlame=0.;
 for(int layer=0;layer<10;layer++){
  if(layer>=4+2*iQuality)break;
  float z=-.78+float(layer)*.1733;
  vec2 q=vec2(p.x*(.91+z*.12)+z*.09,p.y+z*.024);
  float up=time*(.77+z*.065);
  float large=fbm(vec2(q.x*3.7+z*.8,q.y*3.1-up));
  // A wide coal bed feeds many unequal tongues.
  float bed=.70+.075*sin(q.x*8.+z*4.2+era*.17)+.06*sin(q.x*19.-z*6.);
  float side=q.x/bedWidth;
  float side2=side*side;
  float sides=exp(-side2*side2*side2);
  float structure=bed*sides+audioFuel-q.y*cooling+(large-.50)*.83;
  float flame=0.;
  vec3 material=vec3(.030,.024,.030);
  // Curl can add at most .20 to structure. Above the flame, only smoke contributes.
  if(structure+.20>.035){
   float curl=noise(vec2(q.x*12.+large*2.2+z*.7,q.y*9.2-up*1.38));
   structure+=(curl-.5)*.40;
   if(structure>.035){
    float filament=noise(vec2(q.x*22.+curl*1.5,q.y*15.-up*1.8+z*4.));
    flame=smoothstep(.035,.34,structure)*smoothstep(-.025,.035,q.y);
    flame*=.32+.68*smoothstep(.23,.78,curl*.68+filament*.32);
    float heat=clamp(structure*.92+.08*filament,0.,1.);
    heat*=.55+.60*smoothstep(.28,.8,curl);
    float rim=max(0.,1.-abs(structure-.11)*5.);
    vec3 fireColor=vec3(1.55,.10+.96*pow(heat,1.55),.012+.33*pow(heat,3.8));
    if(hasOption(3))fireColor=vec3(.025+.45*pow(heat,3.),.20+.85*heat,.62+.85*heat);
    if(hasOption(4))fireColor=vec3(1.8,.18+1.12*heat,.045+.57*pow(heat,2.6));
    fireColor*=.27+heat*.9;
    fireColor+=vec3(.31,.055,.007)*rim*rim*rim*filament;
    material=mix(material,fireColor,flame);
   }
  }
  // Cool translucent folds absorb light from deeper layers.
  float smoke=smoothstep(.45,.73,large)*smoothstep(.24,.68,q.y)*(1.-flame*.82);
  float opacity=1.-exp(-(flame*.20+smoke*.067));
  light+=transmission*material*opacity;
  transmission*=exp(-vec3(.21,.27,.31)*(flame*.54+smoke*.75));
  totalFlame+=flame*.1;
 }
 // Discontinuous glowing coals spread along the base instead of a white central blob.
 float coal=noise(vec2(p.x*37.,1.3+sin(era*.3)*.1));
 float coalBed=exp(-p.y*47.)*smoothstep(.40,.78,coal);
 light+=(hasOption(3)?vec3(.025,.16,.46):vec3(.47,.075,.011))*coalBed*(.45+iBands.x*.16+iPhrase.x*.19);
 // Back ash and foreground sparks follow different velocities and focus planes.
 if(hasOption(3))light=mix(light,light.bgr*vec3(.61,.94,1.35),.43);
 float sparkFade=exp(-p.y*1.7)*(1.-totalFlame*.65);
 for(int layer=0;layer<3;layer++){
  if(layer>=1+iQuality)break;
  float k=float(layer),scale=31.+k*15.;
  vec2 grid=vec2((p.x+sin(p.y*5.+era*.4+k)*.032)*scale,(p.y-time*(.13+k*.065))*scale*.66);
  vec2 id=floor(grid);
  float threshold=.989-spectral(7.+k*2.)*.012-iAttack.z*.003
                  -.015*iCombustion.y;
  float seed=hash(id+7.);
  if(seed<=threshold)continue;
  float presence=smoothstep(threshold,threshold+.004,seed);
  // Keep the hot head and trailing ash inside their cell as they rise.
  vec2 offset=fract(grid)-(.23+.54*vec2(hash(id+k),hash(id+2.+k)));
  float tail=max(0.,-offset.y);
  offset.y*=.64;
  float spark=exp(-dot(offset,offset)*(200.-k*34.));
  spark*=1.-smoothstep(.15,.225,tail);
  spark+=.34*exp(-offset.x*offset.x*550.-tail*12.)*smoothstep(.0,.05,tail)*(1.-smoothstep(.13,.22,tail));
  if(layer==2){
   float disk=length(offset);
   float bokeh=(1.-smoothstep(.092,.132,disk))*(.35+.65*smoothstep(.052,.11,disk));
   spark=mix(spark,bokeh,.56);
  }
  vec3 ember=hasOption(3)?vec3(.12,.64,1.):vec3(.82,.28+k*.035,.045);
  light+=iFireTuning.y*ember*spark*presence*sparkFade*(.17+k*.15+.23*iAttack.z);
 }
 float veil=1.-.17*smoothstep(.65,1.15,length(vec2((uv.x-.5)*1.2,uv.y-.45)));
 color=vec4(1.-exp(-light*veil*1.35*iFireTuning.x),1.);
}

out vec4 outputColor;
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = s.linked?.canvas ?? document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = s.linked?.program ?? gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!s.preparing && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    if (!s.linked) {
      const parallel=s.preparing && gl.getExtension('KHR_parallel_shader_compile');
      compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
      compile(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (s.preparing) {
        s.linked={canvas,program,gl,parallel};
        s.dispose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
        return;
      }
    }
    delete s.linked;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const bands = gl.getUniformLocation(program, 'iBands');
  const heatTexture=gl.createTexture(),heatUniform=gl.getUniformLocation(program,'iHeatField');
  s.surface = {canvas, gl, program, resolution, bands, heatTexture, heatUniform};
  s.dispose = () => {
    s.pilot?.dispose();
    canvas.remove();
    gl.deleteTexture(heatTexture);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, bands} = s.surface;
const mode=(a.presetParams?.model??0)&(1|2|64|128);
if(mode===128){
 if(!s.pilot){
  canvas.remove();
  s.pilot=window.createFirePilot(new URLSearchParams(location.search).get('fire')==='gpu');
 }
 s.pilot.draw(p,a);
 return;
}
if(s.pilot){s.pilot.dispose();s.pilot=null;}
const scale=a.shaderScale??1;
const effectProgram=s.surface.program;
gl.useProgram(effectProgram);
s.effectQuality??=gl.getUniformLocation(effectProgram,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
s.fireTuningUniform??=gl.getUniformLocation(program,'iFireTuning');
gl.uniform2f(s.fireTuningUniform,(a.presetParams?.flameLight??1),(a.presetParams?.emberLight??1));
gl.uniform3f(resolution, width, height, 1);
const audio=window.avsShaderUniforms(a,s,s.surface);
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const target=a.reducedMotion?0:Math.min(1,audio.attack[0]*.64+audio.body[0]*.56);
s.fuel??=0;
s.loft??=0;
s.fuel+=(target-s.fuel)*(1-Math.exp(-dt/(target>s.fuel?(a.presetParams?.fireFuelAttack??.052):(a.presetParams?.fireFuelRelease??.29))));
s.loft+=(s.fuel-s.loft)*(1-Math.exp(-dt/(s.fuel>s.loft?.24:.54)));
s.combustion??=gl.getUniformLocation(program,'iCombustion');
gl.uniform2f(s.combustion,s.fuel,s.loft);
const {heatTexture,heatUniform}=s.surface;
const pixelFire=mode===1,fluidFire=mode===2,brazier=mode===64;
const columns=brazier?240:112,rows=brazier?144:72,area=columns*rows;
gl.uniform1i(heatUniform,2);
gl.activeTexture(gl.TEXTURE2);
gl.bindTexture(gl.TEXTURE_2D,heatTexture);
if(s.heatWidth!==columns){
 for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
 for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,columns,rows,0,gl.RED,gl.UNSIGNED_BYTE,null);
 s.heatWidth=columns;
}
if(pixelFire||fluidFire||brazier){
 const rand=a.rand??a.random??Math.random;
 if(s.fireGrid?.mode!==mode){
  s.fireGrid={mode,heat:new Float32Array(area),next:new Float32Array(area),bytes:new Uint8Array(area),step:1.8/30};
  if(!pixelFire)s.fireGrid.phase=new Float64Array(columns*2);
  if(brazier)Object.assign(s.fireGrid,{fuel:new Float32Array(columns),lift:new Float32Array(columns),coals:0,cooling:1});
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
   const lane=audio.spectrum[Math.floor(x*12/columns)]??0;
   const tongue=.19+.41*Math.sin(x*.17+Math.sin(x*.041)*2)**2;
   s.fireGrid.heat[y*columns+x]=Math.max(0,tongue+lane*.26-y*(pixelFire?.015:brazier?.005:.010));
  }
 }
 const field=s.fireGrid;
 const turbulence=a.presetParams?.flameTurbulence??1,loss=a.presetParams?.heatLoss??1;
 field.step+=Math.min(.065,a.dt??1/60);
 const changed=field.step>=1/30;
 for(let steps=0;field.step>=1/30&&steps<3;steps++){
  field.step-=1/30;
  const t=(a.time??0)-field.step;
  const {heat,next}=field;
  const fuel=audio.body[0],mid=audio.body[1];
  // Long-lived coals and column-wise lift from the original brazier. The
  // three heat simulations now use the same grid, upload and colour controls.
  let wind=0;
  if(brazier){
   field.coals+=(fuel-field.coals)*-Math.expm1(-1/72);
   const draft=(a.reducedMotion?.12:.5)*Math.sin(t*.67+(a.seed??1337));
   field.cooling+=(1.16-field.coals*.33+draft*.23-field.cooling)*-Math.expm1(-1/12.6);
   wind=.46*Math.sin(t*.82)*(1+audio.body[2]*3)+(a.music?.trend??0)+draft*.65;
  }
  for(let x=0;x<columns;x++){
   if(brazier){
    const bin=x*11/(columns-1),lo=Math.floor(bin),f=bin-lo;
    const band=audio.spectrum[lo]*(1-f)+audio.spectrum[Math.min(11,lo+1)]*f;
    field.fuel[x]+=(band-field.fuel[x])*-Math.expm1(-1/(band>field.fuel[x]?6.6:37.5));
    field.lift[x]=2.45+.72*Math.sin(x*.14+t*1.13)+.32*Math.sin(x*.32-t*.89);
    const tongue=.67+.21*Math.sin(x*.16+t*2.1)+.12*Math.sin(x*.47-t*3.4);
    next[x]=Math.min(1,(.12+band*.73+field.fuel[x]*.15+fuel*.08)*tongue+(rand()<.018?.12+rand()*.16:0));
   }else{
    const band=audio.spectrum[Math.floor(x*12/columns)]??0;
    next[x]=Math.min(1,(.39+.52*band+.19*fuel)*(.69+.31*Math.sin(x*.38+t*2)**2)+rand()*.10);
   }
  }
  // Evaluate each axis once. In the brazier sin(u+v) combines the two phases.
  const phase=field.phase;
  if(phase)for(let x=0;x<columns;x++){
   const u=brazier?x*.086-t*1.2:x*.105+t*.47;
   phase[x*2]=Math.sin(u);phase[x*2+1]=Math.cos(u);
  }
  for(let y=1;y<rows;y++){
   const v=brazier?y*.097:y*.098-t*.64;
   const rowSin=phase?Math.sin(v):0,rowCos=phase?Math.cos(v):0;
   const rowWave=brazier?Math.cos(y*.17-t*.71):0;
   const curl=brazier?wind+Math.sin(y*.061+t*(a.presetParams?.fireBrazierCurlPace??1.3))*(1.2+fuel*1.1):0;
   for(let x=0;x<columns;x++){
    const at=y*columns+x;
    if(pixelFire){
     const from=Math.max(0,Math.min(columns-1,x+Math.floor(rand()*3)-1));
     next[at]=Math.max(0,heat[(y-1)*columns+from]-.007-rand()*.017);
    }else{
     let dx,dy,cooling;
     if(brazier){
      dx=turbulence*(curl+1.45*(phase[x*2+1]*rowSin+phase[x*2]*rowCos)*rowWave);
      dy=field.lift[x];
      cooling=(.0026+rand()*.0038+y/rows*.001)*field.cooling*loss;
     }else{
      // Backtrace heat through a divergence-free analytic vortex field.
      dx=-(.92+mid)*phase[x*2]*rowCos;
      dy=1.20-(.64+fuel*.27)*phase[x*2+1]*rowSin;
      cooling=.007+y*.00007;
     }
     const fromX=Math.max(0,Math.min(columns-1.001,x+dx)),fromY=Math.max(0,y-dy);
     const ix=Math.floor(fromX),iy=Math.floor(fromY),fx=fromX-ix,fy=fromY-iy;
     const low=heat[iy*columns+ix]*(1-fx)+heat[iy*columns+ix+1]*fx;
     const high=heat[(iy+1)*columns+ix]*(1-fx)+heat[(iy+1)*columns+ix+1]*fx;
     next[at]=Math.max(0,low*(1-fy)+high*fy-cooling);
    }
   }
  }
  field.heat=next;field.next=heat;
 }
 if(brazier){
  s.brazierUniform??=gl.getUniformLocation(program,'iBrazier');
  gl.uniform2f(s.brazierUniform,field.coals,(a.presetParams?.emberRate??1)*(a.reducedMotion?.25:1));
 }
 // The field runs at 30 Hz. Reuse the previous texture between simulation steps.
 if(changed||field.uploadedTo!==heatTexture){
  for(let i=0;i<area;i++)field.bytes[i]=Math.round(field.heat[i]*255);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,columns,rows,gl.RED,gl.UNSIGNED_BYTE,field.bytes);
  field.uploadedTo=heatTexture;
 }
}else s.fireGrid=null;
gl.activeTexture(gl.TEXTURE0);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-fire');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
