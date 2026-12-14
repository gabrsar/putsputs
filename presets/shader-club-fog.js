// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Three independent galvanometer projectors: aperture, scan, shutters and cone shadows.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec3 iResolution,iBands,iAttack;
uniform vec4 iPhrase,iJourney,iEvents[8],iSpectrum[3];
uniform float iTime,iMotion,iShow;
out vec4 outputColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);}
float haze(vec2 p,float depth){
 vec2 q=p*vec2(2.1,3.4)+vec2(iShow*.035*(1.+depth),depth*7.);
 float n=noise(q)*.62+noise(q*2.13+vec2(0.,iShow*.026))*.27+noise(q*4.7)*.11;
 return .12+smoothstep(.23,.78,n)*.88;
}
float spectral(int n){return iSpectrum[n/4][n%4];}
float softPulse(float phase){float p=fract(phase);return smoothstep(.035,.19,p)*(1.-smoothstep(.64,.93,p));}
float fogMedium(vec2 p){
 float medium=0.,transmission=1.;
 for(int plane=0;plane<4;plane++){
  if(plane>=1+iQuality)break;
  float layer=float(plane);
  vec2 drifting=p*(.75+layer*.24)+vec2(layer*.21,layer*.079);
  float density=haze(drifting,layer);
  density*=.4+.6*smoothstep(.05,.75,.5+.5*sin(drifting.y*5.+drifting.x*1.8-iShow*.43+layer));
  medium+=transmission*density*(.47-layer*.065);
  transmission*=1.-density*.15;
 }
 return medium;
}
vec3 projector(vec2 p,vec2 source,float id,float medium){
 float clock=iShow,chapter=.5+.5*sin(clock*.34+id*1.71);
 float note=id<.5?iBands.x:id<1.5?iBands.y:iBands.z;
 float attack=id<.5?iAttack.x:id<1.5?iAttack.y:iAttack.z;
 float breath=.5+.5*sin(clock*(.53+id*.09)+id*1.8);
 // Aperture and pointing are separate motors. The fan can stop aiming while
 // opening into a sheet, close to a pencil, or scan only one active tooth.
 float aperture=mix(.034,.50,smoothstep(.12,.88,breath*.65+note*.35));
 aperture*=.64+chapter*.45;
 float base=id<.5?.60:id<1.5?2.54:id<2.5?-1.22:-1.98;
 float aim=base+sin(clock*(.48+id*.11)+id)*(.18+chapter*.30)+.12*sin(clock*1.7+id)*attack;
 float event=mod(clock+13.+id*13.,53.+id*4.);
 float glance=smoothstep(0.,.38,event)*(1.-smoothstep(.52,1.15,event));
 aim=mix(aim,atan(-source.y,-source.x),glance*.94);
 vec2 axis=vec2(cos(aim),sin(aim)),perp=vec2(-axis.y,axis.x),q=p-source;
 float along=dot(q,axis),side=dot(q,perp),depth=max(.025,along);
 float teeth=2.+floor(5.*smoothstep(.10,.85,breath*.56+note*.44));
 float fanCoordinate=side/depth/max(.018,aperture)*teeth;
 float tooth=round(fanCoordinate);
 float distance=abs(side-tooth*aperture*depth/teeth);
 float pixel=1.35/iResolution.y,width=.0013+depth*.0011;
 float core=1.-smoothstep(width,width+pixel,distance);
 float bloom=exp(-distance/(.008+depth*.007));
 float apertureMask=1.-smoothstep(teeth-.08,teeth+.36,abs(fanCoordinate));
 float scanMode=smoothstep(.20,.82,.5+.5*sin(clock*.31+id*2.3));
 float scanner=teeth*sin(clock*(1.65+id*.29)+sin(clock*.13+id)*1.1);
 float scanTooth=exp(-pow((tooth-scanner)/(.65+note*.45),2.));
 float chase=smoothstep(.28,.76,.5+.5*sin(tooth*2.19-clock*(3.1+id*.55)));
 float activeTeeth=mix(.28+.72*chase,scanTooth,scanMode*.96);
 // Soft projector shutters are asynchronous and never blank the whole image.
 float pulseMode=smoothstep(.55,.91,.5+.5*cos(clock*.23+id*2.1));
 float pulse=softPulse(clock*(1.12+id*.21)+id*.37);
 float shutter=mix(.65+.34*attack,.035+.965*pulse,pulseMode*.91);
 float rest=.5+.5*sin(clock*.151+id*2.7);
 shutter*=1.-smoothstep(.972,.998,rest)*.65;
 // A solid object crosses the cone beyond the near source. Its angular shadow
 // hides only a few rays; the lit near section and other projectors survive.
 float blocker=.25*sin(clock*.22+id*2.2),blockWidth=.028+.015*sin(clock*.11+id);
 float angular=side/depth;
 float shadow=(1.-smoothstep(blockWidth,blockWidth+.016,abs(angular-blocker)))*smoothstep(.58,.80,along);
 float obstruction=1.-shadow*(.88+.09*sin(clock*.17+id));
 float nearMask=smoothstep(0.,.075,along),range=exp(-max(0.,along)*.20);
 float noteLane=spectral(int(mod(tooth+4.+id*3.,12.)));
 float power=(.48+note*.40+noteLane*.20)*shutter;
 vec3 tint=id<.5?vec3(.025,.92,.43):id<1.5?vec3(.30,.24,.96):vec3(.95,.055,.15);
 vec3 beam=tint*(core*.96+bloom*.48+exp(-distance/(.037+depth*.031))*.22)*apertureMask*activeTeeth*nearMask*range*medium*obstruction*power;
 // Tiny source optics have a limited halo, never a floating impact shape.
 beam+=tint*exp(-length(q)*92.)*.28*power;
 vec2 lensPivot=source*.19;
 beam+=mix(tint,vec3(.67,.75,.86),.65)*exp(-dot(p-lensPivot,p-lensPivot)*2.1)*glance*(.24+attack*.12);
 return beam;
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 float aspect=iResolution.x/iResolution.y,horizon=-.46;
 vec3 light=vec3(.003,.004,.010);
 float fogBody=exp(-pow((p.y-.01)/.72,2.))*haze(p,0.);
 light+=vec3(.032,.043,.074)*fogBody;
 vec2 left=vec2(-aspect*.84,horizon),right=vec2(aspect*.84,horizon);
 vec2 upperLeft=vec2(-aspect*.52,.84),upperRight=vec2(aspect*.48,.91);
 float medium=fogMedium(p);
 vec3 live=projector(p,left,0.,medium)+projector(p,right,1.,medium)
          +projector(p,upperLeft,2.,medium)*.72+projector(p,upperRight,3.,medium)*.58;
 light+=live;
 // Haze catches subpixel dust only where the real beams are present.
 vec2 grid=p*vec2(59.,43.)+vec2(iShow*.06,iShow*.10),cell=floor(grid),local=fract(grid)-.5;
 float dust=exp(-dot(local,local)*230.)*step(.994,hash(cell));
 light+=vec3(.17,.22,.29)*dust*min(1.,length(live))*(.15+iBands.z*.26);
 light*=1.-.21*smoothstep(.80,2.3,length(p));
 color=vec4(1.-exp(-light*1.6),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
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
  const show=gl.getUniformLocation(program,'iShow');
  s.surface = {canvas, gl, program, resolution, time, bands, show};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, bands} = s.surface;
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
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
window.avsShaderUniforms(a,s,s.surface);
s.showClock=(s.showClock||0)+Math.max(.001,Math.min(.1,a.dt||1/60))*(.95+.65*(a.music?.energy||0)+.10*Math.sin((a.time??0)*.21));
gl.uniform1f(s.surface.show,s.showClock);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-club-fog');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
