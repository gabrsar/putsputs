#version 300 es
precision highp float;
uniform vec4 iLook;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform sampler2D iAudio;
uniform float iTime;
uniform float relevo; // @slider 0 2 0.05 1
out vec4 color;

float spectrum(float x){
    return textureLod(iAudio,vec2(clamp(x,0.,1.),.5),0.).r;
}
void main(){
    float px=1./iResolution.y;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
    vec3 light=vec3(.004,.007,.022);
    if(iLook.x==1.) p.y+=.38*p.x*p.x;
    if(iLook.x==2.) p.y+=.095*sin(12.*p.x);
    if(iLook.x==3.) p=p.yx;
    if(iLook.x==4.) p.y+=.42*abs(p.x);
    p.y/=1.+.25*iLook.y;
    p.y+=.03*sin(3.*p.x+iTime*.32);
    float y=max(abs(p.y),.012);
    float z=.68/y;
    float x=p.x*z;
    float a=spectrum(.001*exp2(min(9.8,abs(x)*1.7)));
    vec2 uv=vec2(x,z-iTime*1.4+relevo*(.65*iBands.x*sin(z*1.7-3.*iTime)+.28*a));
    vec2 w=max(fwidth(uv),vec2(.001));
    vec2 d=abs(fract(uv+.5)-.5)/w;
    vec2 lines=(1.-smoothstep(vec2(.32),vec2(1.45),d))*(1.-smoothstep(vec2(.18),vec2(.85),w));
    vec3 tint=mix(vec3(.06,.68,1.),vec3(1.,.12,.38),smoothstep(-.2,.2,p.y));
    light+=tint*(.15+1.65*a+.38*iLook.z+.21*iLook.w)*exp(-.085*z)
        *(.12+max(lines.x,lines.y)+.6*lines.x*lines.y);
    light+=vec3(.36,.16,.64)*exp(-32.*y)*(.45+iBands.y);
    color=vec4(1.-exp(-1.65*light),1.);
}
