#version 300 es
precision highp float;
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
    vec3 c=vec3(.012,.005,.027);
    // A coordenada de frequência é contínua na emenda angular.
    for(int i=-1;i<=1;i++){
        float u=floor(level-turn+.5)+turn+float(i);
        float x=clamp(u/voltas,0.,1.);
        float energy=textureLod(iAudio,vec2(.006+.96*x*x,.5),0.).r;
        float past=textureLod(iSpectrumHistory,vec2(x,iHistoryHead-.94*x),0.).r;
        if((m&16)!=0)past=textureLod(iSpectrumHistory,vec2(x,iHistoryHead-.94*(1.-x)),0.).r;
        if(Memoria>1.5)energy=past;
        // A shear passes along the same ribbon as the spectral history.
        float shear=sin(9.*u-.83*iTime);
        float y=level-u-.033*shear;
        float width=.045+.29*energy+.065*iBands.x+.012*shear;
        float rib=abs(fract(u*76.)-.5);
        float mask=smoothstep(-.8,.1,u)*(1.-smoothstep(voltas-.25,voltas+.65,u));
        float aa=clamp(12./(r*shortSide),.02,.45);
        float tooth=mix(1.-smoothstep(.17-aa,.17+aa,rib),.34,smoothstep(.16,.4,aa));
        vec3 hue=.52+.48*cos(vec3(.1,2.,3.8)+4.9*x+prisma*(2.5+sin(.23*iTime)));
        if(Memoria>.5){
            float trail=abs(y+.28+.14*past);
            c+=mask*hue.zxy*past*(.17*exp(-8.*trail)+.65*exp(-74.*trail));
        }
        float edge=abs(abs(y)-width);
        float bar=tooth*(1.-smoothstep(width,width+.025,abs(y)));
        if((m&8)!=0){
            float bead=length(vec2(abs(fract(u*38.)-.5),edge*3.));
            c+=mask*(hue+.35)*exp(-29.*bead*bead)*(.62+energy);
        }
        // Pearly glint on the exposed side of each rib.
        float facet=clamp(y/width+.22*shear,-1.,1.);
        c+=mask*bar*(.5+.5*facet)*mix(hue,vec3(1.),.35)*(.13+.19*energy);
        c+=mask*(hue*(bar*(.62+energy)+.32*exp(-5.*edge)+.73*exp(-36.*abs(y)))
            +vec3(.72,.9,1.)*exp(-65.*edge)*(.35+energy+iBands.z)*tooth);
    }
    c+=vec3(1.,.2,.055)*exp(-28.*r)*(.55+1.6*iBands.x);
    color=vec4(c,1.);
}
