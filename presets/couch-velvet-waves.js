// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Sofá: original seventies weave, shaded as matte directional velvet. Click / C: palette.
const fragment=`#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform vec2 iBands,iKey;
uniform float iTime;
uniform int iQuality,iModel;
uniform vec3 iPalette[5];
out vec4 outputColor;
const float PI=3.14159265359;
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 pigment(float n){return iPalette[int(mod(n,5.))];}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=vec2(pixel.x,iResolution.y-pixel.y)/iResolution.xy;
 vec2 q=(uv-.5)*iResolution.xy/min(iResolution.x,iResolution.y);
 float t=iTime*.11;
 // Broad folds and analytic derivatives: no SDF march or normal-map sampling.
 float drift=q.y*1.45+t*.18;
 float a=q.x*2.7+.7*sin(drift)+.35,b=q.x*5.3-q.y*2.1-t*.24,c=q.x*4.2+q.y*3.-t*.12;
 float low=iBands.x;
 float drape=1.+.16*sin(t*.87)+iBands.y*.54;
 float bassPhase=dot(q,vec2(1.4,5.7))+t*.3;
 float localLow=low*(.55+.45*sin(bassPhase));
 float bassHeight=low*cos(bassPhase)*sin(c);
 float height=.16*sin(a)+.055*drape*sin(b)+.045*localLow*sin(c);
 vec2 slope=vec2(.432,.1624*cos(drift))*cos(a)
           +vec2(.2915,-.1155)*(drape*cos(b))
           +vec2(.189,.135)*(localLow*cos(c))
           +vec2(.02835,.115425)*bassHeight;
 // Displace the cloth and its normal together so the ridges stay in the weave.
 float relief=0.;
 if(iModel==1){
  float phase=(q.x+.20*q.y)*96.;
  float resolved=1.-smoothstep(.7,2.6,fwidth(phase));
  float ridge=.5+.5*cos(phase),heightGain=.0045*resolved;
  relief=pow(ridge,3.)*heightGain;
  slope+=vec2(1.,.20)*(-144.*heightGain*ridge*ridge*sin(phase));
 }else if(iModel==2){
  vec2 thread=q*35.;
  vec2 cell=floor(thread/PI);
  bool warpOver=mod(cell.x+cell.y,2.)<1.;
  vec2 grain=sin(thread);
  float resolved=1.-smoothstep(.7,2.6,max(fwidth(thread.x),fwidth(thread.y)));
  float selected=warpOver?grain.x:grain.y;
  relief=selected*selected*.008*resolved;
  float derivative=selected*(warpOver?cos(thread.x):cos(thread.y))*.56*resolved;
  slope+=(warpOver?vec2(derivative,0.):vec2(0.,derivative));
 }
 vec3 normal=normalize(vec3(-slope,1.));
 // Color and yarn use the same cloth coordinates, so nothing slides over it.
 vec2 cloth=q+vec2((height+relief)*.10,(height+relief)*.46);
 float unit=.34,wave=sin(cloth.x/unit*PI+t*.04+cloth.y*1.8);
 float fold=sin(cloth.x/unit*.8+cloth.y*6.+t*.11)*low*.14
           +cos(cloth.x*4.-cloth.y*3.5+t*.51)*iBands.y*.10;
 float ribbon=(cloth.y/unit-wave*.26-fold)*4.;
 float row=floor(ribbon),across=fract(ribbon),aa=clamp(fwidth(ribbon)*1.20,.0001,.4);
 float edge=min(across,1.-across);
 vec3 neighbor=pigment(row+2.*step(.5,across)-1.);
 vec3 base=mix(neighbor,pigment(row),smoothstep(-aa,aa,edge));
 float seam=exp(-edge*48.);base*=1.-seam*.055;
 // Derivative-filtered twill and grain contribute only while the yarn is resolved.
 float nap=0.,grain=.03;
 if(iQuality>0){
  vec2 phase=cloth*vec2(470.,565.);
  vec2 resolved=1.-smoothstep(vec2(1.3),vec2(3.2),fwidth(phase));
  vec2 yarn=floor(phase/6.2831853);
  float over=mod(yarn.x+yarn.y*2.,3.);
  float warp=(.5+.5*cos(phase.x))*resolved.x;
  float weft=(.5+.5*cos(phase.y+sin(phase.x*.04)*.18))*resolved.y;
  nap=mix(warp,weft,step(1.,over));
  grain=mix(grain,hash(yarn)*.06,resolved.x*resolved.y);
 }
 vec3 key=normalize(vec3(iKey,.65));
 float diffuse=max(0.,dot(normal,key)),occlusion=.78+.22*smoothstep(-.18,.18,height);
 vec3 light=base*(.40+diffuse*.72)*occlusion*(.95+nap*.065+grain);
 if(iModel!=0)light*=.82+min(.29,relief*55.);
 // Wide, colored velvet sheen instead of metallic white reflections.
 vec3 halfVector=normalize(key+vec3(0.,0.,1.));
 float spec=max(0.,dot(normal,halfVector)),s2=spec*spec,s4=s2*s2;
 float soft=s4*s4*s4*s2;
 float brush=max(0.,1.-abs(normal.y-.12)),b2=brush*brush,b4=b2*b2;
 float brushing=.45+.55*b4*b2*brush;
 float sheen=soft*brushing*(.035+iBands.y*.018)*(.7+nap*.3);
 light+=mix(base,vec3(.65,.47,.31),.22)*sheen;
 light*=.96+.04*exp(-dot(q,q)*.45);
 color=vec4(clamp(sqrt(max(light,vec3(0.))),0.,1.),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}`;
const mouse=a.mouse||{},keys=a.keyboard||{pressed:()=>false};
s.palette??=0;
if(mouse.clicked||keys.pressed('KeyC'))s.palette=(s.palette+1)%3;
const palettes=[['#472923','#6d3e2c','#995a3b','#bd8356','#79503a'],['#38241f','#56342a','#73463b','#a16953','#875344'],['#453122','#705033','#9e6f3c','#b98b52','#846141']];
if(!s.surface){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 indisponível.');
 const program=gl.createProgram();
 const compile=(type,source)=>{
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(error);}
  gl.attachShader(program,shader);gl.deleteShader(shader);
 };
 try{
  compile(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`);
  compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }catch(error){gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;}
 const uniform=name=>gl.getUniformLocation(program,name);
 s.surface={canvas,gl,program,resolution:uniform('iResolution'),quality:uniform('iQuality'),model:uniform('iModel'),time:uniform('iTime'),bands:uniform('iBands'),key:uniform('iKey'),palette:uniform('iPalette[0]')};
 s.dispose=()=>{canvas.remove();gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
const surface=s.surface,{canvas,gl,program}=surface;
const scale=a.shaderScale??1;
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.viewport(0,0,width,height);gl.useProgram(program);gl.uniform3f(surface.resolution,width,height,1);
gl.uniform1i(surface.quality,a.shaderTier??3);
gl.uniform1i(surface.model,a.presetParams?.model??0);
gl.uniform1f(surface.time,a.time||0);
// Grazing incidence slowly changes which direction of the nap catches light.
const keyTime=(a.time||0)*.16,keyTravel=a.reducedMotion?.20:1;
gl.uniform2f(surface.key,-.90+keyTravel*.13*Math.sin(keyTime),-.25+keyTravel*.20*Math.sin(keyTime*.67+.4));
const audio=window.avsShaderAudio(a,s);
const clothBands=s.clothBands??=[0,0];
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
// Rounded attacks and longer releases keep the folds moving between beats.
for(let i=0;i<clothBands.length;i++){
 const target=audio.body[i];
 const response=target>clothBands[i]?.14:.48;
 clothBands[i]+=(target-clothBands[i])*-Math.expm1(-dt/response);
}
gl.uniform2fv(surface.bands,clothBands);
if(s.uploadedPalette!==s.palette){
 const color=palettes[s.palette].flatMap(hex=>[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2));
 gl.uniform3fv(surface.palette,color);s.uploadedPalette=s.palette;
}
if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'couch-velvet-waves');else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
