#version 300 es
precision highp float;
uniform float ringHeight; // @slider -1.2 1.2 0.01 0.055
uniform float ringSwingRate; // @slider -6 6 0.01 0.4
uniform float ringRadiusBase; // @slider -0.65 1.19 0.01 0.22
uniform float ringFlexFrequency; // @slider -18 30 0.1 3
uniform float ringFlexSpeed; // @slider -8 8 0.1 0.54
uniform float ringFlexAmp; // @slider -0.06 0.1 0.001 0.012
uniform float ringEchoFrequency; // @slider -110 210 0.1 41
uniform float ringEchoSpeed; // @slider -12 12 0.1 0.85
uniform float ringEchoAngle; // @slider -28 28 0.1 2.9
uniform float ringEchoProfile; // @slider 0.001 33.5 0.1 5
uniform float ringWarmR; // @slider -1.5 2.5 0.01 1
uniform float ringWarmG; // @slider -1.5 2.5 0.01 0.27
uniform float ringWarmB; // @slider -1.5 2.5 0.01 0.045
uniform float ringCoolR; // @slider -1.5 2.5 0.01 0.04
uniform float ringCoolG; // @slider -1.5 2.5 0.01 0.95
uniform float ringCoolB; // @slider -1.5 2.5 0.01 0.85
uniform float ringTraceWarmR; // @slider -1.5 2.5 0.01 0.91
uniform float ringTraceWarmG; // @slider -1.5 2.5 0.01 0.38
uniform float ringTraceWarmB; // @slider -1.5 2.5 0.01 0.12
uniform float ringTraceCoolR; // @slider -1.5 2.5 0.01 0.18
uniform float ringTraceCoolG; // @slider -1.5 2.5 0.01 0.74
uniform float ringTraceCoolB; // @slider -1.5 2.5 0.01 1
uniform float ringBarTipR; // @slider -1.5 2.5 0.01 1
uniform float ringBarTipG; // @slider -1.5 2.5 0.01 0.88
uniform float ringBarTipB; // @slider -1.5 2.5 0.01 0.6
uniform float ringBackgroundR; // @slider -1.5 2.5 0.01 0.004
uniform float ringBackgroundG; // @slider -1.5 2.5 0.01 0.007
uniform float ringBackgroundB; // @slider -1.5 2.5 0.01 0.022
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
    vec3 light=vec3(ringBackgroundR,ringBackgroundG,ringBackgroundB);
    p.y+=ringHeight;
    float angle=ringSwing*sin(ringSwingRate*iTime);
    p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
    p.y*=ringFlatten;
    float r=length(p);
    float azimuth=atan(p.x,p.y+1e-7);
    if(hasOption(2)) r*=1.+.18*cos(8.*azimuth);
    float u=azimuth*25.46479;
    bool trace=hasOption(1);
    float f=abs(trace?u:floor(u)+.5)/80.;
    float a=channel(.001*exp2(9.8*f),u);
    float flex=sin(ringFlexFrequency*azimuth-iTime*ringFlexSpeed);
    float base=ringRadiusBase+.083*iLook.y*relevo+ringFlexAmp*flex;
    bool inward=hasOption(3);
    vec3 tint=mix(vec3(ringWarmR,ringWarmG,ringWarmB),vec3(ringCoolR,ringCoolG,ringCoolB),f);
    if(trace){
        tint=elementColor(floor(u/8.),mix(vec3(ringTraceWarmR,ringTraceWarmG,ringTraceWarmB),vec3(ringTraceCoolR,ringTraceCoolG,ringTraceCoolB),f));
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
        light+=vec3(ringBarTipR,ringBarTipG,ringBarTipB)*bar*exp(-abs(r-tip-(inward?-.010:.013))/max(px,.003))*(.5+iBands.z);
    }
    float rim=abs(r-base);
    light+=mix(tint,vec3(1.),.35)*exp(-rim*180.)*(.095+.025*flex+.19*a);
    if(hasOption(5)){
        float wave=r*ringEchoFrequency-iTime*ringEchoSpeed-f*ringEchoAngle;
        float echo=pow(.5+.5*cos(wave),ringEchoProfile)*(1.-smoothstep(.12,.95,r));
        light+=tint*echo*(.04+.41*a)*smoothstep(.19,.32,r);
    }
    color=vec4(iLensHDR?max(1.65*light,vec3(0.)):1.-exp(-1.65*light),1.);
}
