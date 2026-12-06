// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Sofá: original seventies weave, shaded as matte directional velvet. Click / C: palette.
const fragment=`#version 300 es
precision highp float;
uniform vec3 iResolution,iBands;
uniform float iTime;
uniform int iQuality;
uniform vec4 iPhrase;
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
 float a=q.x*2.7+.7*sin(drift)+.35,b=q.x*5.3-q.y*1.3-t*.24,c=q.x*4.2+q.y*2.-t*.12;
 float low=iBands.x;
 float drape=1.+.16*sin(t*.87);
 float height=.16*sin(a)+.055*drape*sin(b)+.025*low*sin(c);
 float dx=.432*cos(a)+.2915*drape*cos(b)+.105*low*cos(c);
 float dy=.1624*cos(a)*cos(drift)-.0715*drape*cos(b)+.05*low*cos(c);
 vec3 normal=normalize(vec3(-dx,-dy,1.));
 // Color and yarn use the same cloth coordinates, so nothing slides over it.
 vec2 cloth=q+vec2(height*.10,height*.46);
 float unit=.23,wave=sin(cloth.x/unit*PI+t*.04);
 float fold=sin(cloth.x/unit*.8+cloth.y*2.+t*.11)*low*.065;
 float ribbon=(cloth.y/unit-wave*.33-fold)*7.;
 float row=floor(ribbon),across=fract(ribbon),aa=max(.0001,fwidth(ribbon));
 vec3 base=pigment(row);
 base=mix(pigment(row-1.),base,smoothstep(0.,aa,across));
 base=mix(base,pigment(row+1.),smoothstep(1.-aa,1.,across));
 float seam=exp(-min(across,1.-across)*48.);base*=1.-seam*.055;
 // Twill relief alternates warp/weft light; derivative filtering avoids moiré.
 vec2 phase=cloth*vec2(470.,565.);
 vec2 resolved=1.-smoothstep(vec2(1.3),vec2(3.2),fwidth(phase));
 float warp=iQuality>0?(.5+.5*cos(phase.x))*resolved.x:0.;
 float weft=iQuality>0?(.5+.5*cos(phase.y+sin(phase.x*.04)*.18))*resolved.y:0.;
 vec2 yarn=floor(phase/6.2831853);
 float over=mod(yarn.x+yarn.y*2.,3.),nap=mix(warp,weft,step(1.,over));
 float grain=hash(yarn)*.06;
 vec3 key=normalize(vec3(-.90,-.25,.65));
 float diffuse=max(0.,dot(normal,key)),occlusion=.78+.22*smoothstep(-.18,.18,height);
 vec3 light=base*(.40+diffuse*.72)*occlusion*(.95+nap*.065+grain);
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
const palettes=[['#332538','#8c526b','#bd8b93','#d9bda5','#6c6f82'],['#302e3b','#82627d','#bc8d83','#dfc5a0','#687b85'],['#382d28','#9b4b32','#c17c3a','#d4b66c','#64725c']];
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
 s.surface={canvas,gl,program,resolution:uniform('iResolution'),quality:uniform('iQuality'),time:uniform('iTime'),bands:uniform('iBands'),palette:uniform('iPalette[0]')};
 s.dispose=()=>{canvas.remove();gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
const surface=s.surface,{canvas,gl,program}=surface;
const scale=Math.max(a.shaderScale??1,Math.min(1.5,Math.sqrt(3200000/(p.width*p.height))));
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.viewport(0,0,width,height);gl.useProgram(program);gl.uniform3f(surface.resolution,width,height,1);
gl.uniform1i(surface.quality,a.shaderTier??3);
gl.uniform1f(surface.time,a.time||0);window.avsShaderUniforms(a,s,surface);
if(s.uploadedPalette!==s.palette){
 const color=palettes[s.palette].flatMap(hex=>[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2));
 gl.uniform3fv(surface.palette,color);s.uploadedPalette=s.palette;
}
if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'couch-velvet-waves');else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
