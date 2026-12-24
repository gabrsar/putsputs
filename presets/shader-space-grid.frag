#version 300 es
precision highp float;
// @element-color 181
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
// @optics shader-space-grid
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform sampler2D iAudio,iStereoAudio;
uniform float iStereoAvailable;
uniform float iTime;
uniform float relevo; // @slider 0 2 0.05 1
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float gridFade; // @slider 0 1 0.01 0.72
uniform float gridFlow; // @slider -3 3 0.05 1.4
out vec4 color;

float spectrum(float x){
    return textureLod(iAudio,vec2(clamp(x,0.,1.),.5),0.).r;
}
void main(){
    float px=1./iResolution.y;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
    vec3 light=vec3(.004,.007,.022);
    vec2 screen=2.*gl_FragCoord.xy/iResolution.xy-1.;
    bool dome=hasOption(3), tunnel=hasOption(4);
    if(dome){
        p.y+=.11-(.30+.11*iBands.x)*p.x*p.x;
        p.x*=1.+.24*abs(p.y);
    }
    if(tunnel){
        vec2 radial=p-vec2(.045*sin(.57*iTime),.018*cos(.34*iTime));
        float angle=abs(atan(radial.y,radial.x+1e-7));
        p=vec2((angle-1.5707963)*.44,length(radial)-.09);
    }
    p.y/=1.+.25*iLook.y;
    p.y+=.03*sin(3.*p.x+iTime*.32);
    float y=max(abs(p.y),.012);
    float z=.68/y;
    float x=p.x*z;
    float frequency=.001*exp2(min(9.8,abs(x)*1.7));
    float a;
    if(hasOption(1)&&iStereoAvailable>.5){
        float left=texture(iStereoAudio,vec2(frequency,.25)).r;
        float right=texture(iStereoAudio,vec2(frequency,.75)).r;
        a=mix(right,left,smoothstep(-.012,.012,p.y));
    }else a=spectrum(frequency);
    float ripple=sin(z*1.7-3.*iTime);
    float bend=sin(.72*z+iTime*.48);
    float nearField=exp(-.17*z);
    vec2 uv=vec2(x+.16*nearField*bend,
        z-iTime*gridFlow+relevo*((.65*iBands.x+.15*nearField)*ripple+.28*a));
    vec2 w=max(fwidth(uv),vec2(.001));
    vec2 d=abs(fract(uv+.5)-.5)/w;
    vec2 lines=(1.-smoothstep(vec2(.32),vec2(1.45),d))*(1.-smoothstep(vec2(.18),vec2(.85),w));
    vec3 tint=mix(vec3(.06,.68,1.),vec3(1.,.12,.38),smoothstep(-.2,.2,p.y));
    if(dome)tint=mix(vec3(.05,.78,.42),vec3(1.,.57,.16),smoothstep(-.2,.2,p.y));
    if(tunnel)tint=mix(vec3(.36,.22,1.),vec3(.10,.86,1.),smoothstep(-.25,.32,p.x));
    float falloff=exp(-(tunnel?.048:.085)*z);
    float focus=1.-smoothstep(.16,.72,max(w.x,w.y));
    float joint=lines.x*lines.y;
    // Follow the grid in world space, including rows travelling past the camera.
    vec3 wire=tint;
    if(dynamicColors()){
        vec2 id=floor(uv+.5);
        wire=mix(elementColor(id.x),elementColor(id.y,true),lines.y/max(.0001,lines.x+lines.y));
    }
    light+=(.12*tint+wire*(max(lines.x,lines.y)*(.68+.32*focus)+.6*joint))
        *(.15+1.65*a+.38*iLook.z+.21*iLook.w)*falloff;
    light+=mix(tint,vec3(1.),.64)*joint*focus*falloff*(.12+.65*iBands.z);
    light+=vec3(.36,.16,.64)*exp(-32.*y)*(.45+iBands.y);
    // Cooler reflected light fades out well before the vanishing point.
    light+=tint.bgr*lines.y*focus*falloff*(.13+.04*nearField*bend);
    float vignette=1.-gridFade*smoothstep(.22,1.42,length(screen));
    color=vec4(iLensHDR?max(1.65*light*vignette,vec3(0.)):1.-exp(-1.65*light*vignette),1.);
}
