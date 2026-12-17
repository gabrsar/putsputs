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
    p.y+=.055;
    float angle=.18*sin(.4*iTime);
    p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
    p.y*=1.48;
    float r=length(p);
    if(iLook.x==1.) r=length(p*vec2(.72,1.14));
    if(iLook.x==2.) r*=1.+.18*cos(8.*atan(p.y,p.x+1e-7));
    if(iLook.x==3.) r=max(abs(p.x),abs(p.y));
    if(iLook.x==4.) r=abs(p.x)+abs(p.y);
    float u=atan(p.x,p.y+1e-7)*25.46479;
    float f=abs(floor(u)+.5)/80.;
    float a=spectrum(.001*exp2(9.8*f));
    float base=.22+.083*iLook.y*relevo;
    float tip=base+.018+.23*a*relevo;
    float bar=1.-smoothstep(.27,.47,abs(fract(u)-.5));
    float edge=abs(r-base);
    vec3 tint=mix(vec3(1.,.27,.045),vec3(.04,.95,.85),f);
    light+=tint*bar*smoothstep(base-px,base+px,r)*(1.-smoothstep(tip-px,tip+px,r))*(.32+a);
    light+=tint*(.22*exp(-36.*edge)+exp(-edge/max(px,.002)));
    light+=vec3(1.,.88,.6)*bar*exp(-abs(r-tip-.013)/max(px,.003))*(.5+iBands.z);
    color=vec4(1.-exp(-1.65*light),1.);
}
