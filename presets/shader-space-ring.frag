#version 300 es
precision highp float;
// @element-color 18
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
// @optics shader-space-ring
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform sampler2D iAudio,iStereoAudio;
uniform float iStereoAvailable;
uniform float iTime;
uniform float relevo; // @slider 0 2 0.05 1
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float ringFlatten; // @slider 0.6 2.5 0.01 1.48
uniform float ringSwing; // @slider 0 1.5 0.01 0.18
out vec4 color;

float spectrum(float x){
    return textureLod(iAudio,vec2(clamp(x,0.,1.),.5),0.).r;
}
float channel(float frequency,float side){
    if(iStereoAvailable<.5)return spectrum(frequency);
    float left=texture(iStereoAudio,vec2(frequency,.25)).r;
    float right=texture(iStereoAudio,vec2(frequency,.75)).r;
    return mix(left,right,smoothstep(-.015,.015,sin(side/25.46479)));
}
void main(){
    float px=1./iResolution.y;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
    vec3 light=vec3(.004,.007,.022);
    p.y+=.055;
    float angle=ringSwing*sin(.4*iTime);
    p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
    p.y*=ringFlatten;
    float r=length(p);
    float azimuth=atan(p.x,p.y+1e-7);
    if(hasOption(2)) r*=1.+.18*cos(8.*azimuth);
    float u=azimuth*25.46479;
    bool trace=hasOption(1);
    float f=abs(trace?u:floor(u)+.5)/80.;
    float a=channel(.001*exp2(9.8*f),u);
    float flex=sin(3.*azimuth-iTime*.54);
    float base=.22+.083*iLook.y*relevo+.012*flex;
    bool inward=hasOption(3);
    vec3 tint=mix(vec3(1.,.27,.045),vec3(.04,.95,.85),f);
    if(trace){
        tint=elementColor(floor(u/8.),mix(vec3(.91,.38,.12),vec3(.18,.74,1.),f));
        float contour=abs(r-base-(inward?-.2:.2)*a*relevo);
        float echo=abs(r-base+(inward?-.12:.12)*a*relevo);
        light+=tint*(.8*exp(-contour/max(px,.0015))+.32*exp(-echo/max(px,.0015))
            +.24*exp(-50.*contour)+.11*exp(-54.*abs(r-base)));
    }else{
        tint=elementColor(floor(u),tint);
        float tip=inward?max(.038,base-.025-.17*a*relevo):base+.018+.23*a*relevo;
        float inner=min(base,tip),outer=max(base,tip);
        // Widen the antialiasing transition for thin inward bars. Using
        // radius avoids the derivative spike at the angular seam.
        float aa=clamp(12.73*px/max(r,.038),.10,.32);
        float bar=1.-smoothstep(.37-aa,.37+aa,abs(fract(u)-.5));
        float edge=abs(r-base);
        light+=tint*bar*smoothstep(inner-px,inner+px,r)*(1.-smoothstep(outer-px,outer+px,r))*(.32+a);
        light+=tint*(.22*exp(-36.*edge)+exp(-edge/max(px,.002)));
        light+=vec3(1.,.88,.6)*bar*exp(-abs(r-tip-(inward?-.010:.013))/max(px,.003))*(.5+iBands.z);
    }
    float rim=abs(r-base);
    light+=mix(tint,vec3(1.),.35)*exp(-rim*180.)*(.095+.025*flex+.19*a);
    if(hasOption(5)){
        float wave=r*41.-iTime*.85-f*2.9;
        float echo=pow(.5+.5*cos(wave),5.)*(1.-smoothstep(.12,.95,r));
        light+=tint*echo*(.04+.41*a)*smoothstep(.19,.32,r);
    }
    color=vec4(iLensHDR?max(1.65*light,vec3(0.)):1.-exp(-1.65*light),1.);
}
