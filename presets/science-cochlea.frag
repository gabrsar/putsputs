#version 300 es
precision highp float;
uniform float cochleaShearFreq; // @slider -36 60 0.1 9
uniform float cochleaShearSpeed; // @slider -12 12 0.1 0.83
uniform float cochleaShearAmp; // @slider -0.4 0.4 0.001 0.033
uniform float cochleaRibbonWidth; // @slider -0.185 0.383 0.001 0.045
uniform float cochleaEnergyWidth; // @slider -1.2 2 0.01 0.29
uniform float cochleaBassWidth; // @slider -0.3 0.5 0.001 0.065
uniform float cochleaRibFreq; // @slider -240 432 0.1 76
uniform float cochleaTrailOffset; // @slider -2.4 2.4 0.01 0.28
uniform float cochleaTrailSpread; // @slider -42.5 73.5 0.1 8
uniform float cochleaBackdropR; // @slider -1.5 2.5 0.01 0.012
uniform float cochleaBackdropG; // @slider -1.5 2.5 0.01 0.005
uniform float cochleaBackdropB; // @slider -1.5 2.5 0.01 0.027
uniform float cochleaCenterR; // @slider -1.5 2.5 0.01 1
uniform float cochleaCenterG; // @slider -1.5 2.5 0.01 0.2
uniform float cochleaCenterB; // @slider -1.5 2.5 0.01 0.055
uniform float cochleaRibLightR; // @slider -1.5 2.5 0.01 0.72
uniform float cochleaRibLightG; // @slider -1.5 2.5 0.01 0.9
uniform float cochleaRibLightB; // @slider -1.5 2.5 0.01 1
uniform vec3 iResolution, iBands;
uniform float iTime;
uniform vec4 iLook;
uniform sampler2D iAudio;
uniform sampler2D iSpectrumHistory;
uniform float iHistoryHead;
// @choices Memoria Ao vivo | Ecos | Cinco segundos
uniform float Memoria; // @slider 0 2 1 1
uniform float torcao; // @slider 0 1 0.01 0.32
uniform float prisma; // @slider 0 1 0.01 0.18
out vec4 color;
uniform float voltas; // @slider 2 7 0.1 4
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float coilSpin; // @slider -0.1 0.1 0.001 0.027

void main(){
    float shortSide=min(iResolution.x,iResolution.y);
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)/shortSide;
  p /= sceneZoom;
    float r=max(.003,length(p));
    float theta=atan(p.y,p.x+1e-7)/6.2831853;
    int m=int(iLook.x);
    if((m&1)!=0)r*=1.+.26*cos(6.2831853*theta+.19*iTime);
    if((m&2)!=0)r*=1.12+.16*cos(50.26548*theta+.32*iTime+2.*r);
    float turn=theta+coilSpin*iTime+torcao*.19*sin(11.*r-.55*iTime+1.4*iBands.y);
    float pitch=voltas/2.7;
    float level=log(r/.036)*pitch;
    vec3 c=vec3(cochleaBackdropR,cochleaBackdropG,cochleaBackdropB);
    // A coordenada de frequência é contínua na emenda angular.
    for(int i=-1;i<=1;i++){
        float u=floor(level-turn+.5)+turn+float(i);
        float x=clamp(u/voltas,0.,1.);
        bool echo=Memoria>.5;
        float past=0.;
        if(echo){
            float age=(m&16)!=0?1.-x:x;
            past=textureLod(iSpectrumHistory,vec2(x,iHistoryHead-.94*age),0.).r;
        }
        float energy=Memoria>1.5?past:textureLod(iAudio,vec2(.006+.96*x*x,.5),0.).r;
        // A shear passes along the same ribbon as the spectral history.
        float shear=sin(cochleaShearFreq*u-cochleaShearSpeed*iTime);
        float y=level-u-cochleaShearAmp*shear;
        float width=cochleaRibbonWidth+cochleaEnergyWidth*energy+cochleaBassWidth*iBands.x+.012*shear;
        float rib=abs(fract(u*cochleaRibFreq)-.5);
        float mask=smoothstep(-.8,.1,u)*(1.-smoothstep(voltas-.25,voltas+.65,u));
        float aa=clamp(12./(r*shortSide),.02,.45);
        float tooth=mix(1.-smoothstep(.17-aa,.17+aa,rib),.34,smoothstep(.16,.4,aa));
        vec3 hue=.52+.48*cos(vec3(.1,2.,3.8)+4.9*x+prisma*(2.5+sin(.23*iTime)));
        if(echo){
            float trail=abs(y+cochleaTrailOffset+.14*past);
            c+=mask*hue.zxy*past*(.17*exp(-cochleaTrailSpread*trail)+.65*exp(-74.*trail));
        }
        float edge=abs(abs(y)-width);
        float bar=tooth*(1.-smoothstep(width,width+.025,abs(y)));
        if((m&8)!=0){
            float bead=length(vec2(abs(fract(u*38.)-.5),edge*3.));
            c+=mask*(hue+.35)*exp(-29.*bead*bead)*(.62+energy);
        }
        // Pearly glint on the exposed side of each rib.
        float facet=clamp(y/max(.000001,width)+.22*shear,-1.,1.);
        c+=mask*bar*(.5+.5*facet)*mix(hue,vec3(1.),.35)*(.13+.19*energy);
        c+=mask*(hue*(bar*(.62+energy)+.32*exp(-5.*edge)+.73*exp(-36.*abs(y)))
            +vec3(cochleaRibLightR,cochleaRibLightG,cochleaRibLightB)*exp(-65.*edge)*(.35+energy+iBands.z)*tooth);
    }
    c+=vec3(cochleaCenterR,cochleaCenterG,cochleaCenterB)*exp(-28.*r)*(.55+1.6*iBands.x);
    color=vec4(c,1.);
}
