#version 300 es
precision highp float;
uniform float duetSideAmp; // @slider -1.6 1.6 0.01 0.085
uniform float duetSideSpeed; // @slider -4 4 0.01 0.19
uniform float duetVerticalSpeed; // @slider -6 6 0.01 0.31
uniform float duetTimeSpeed; // @slider -40 40 0.1 4.4
uniform float duetPulseGain; // @slider -16 16 0.1 1.9
uniform float duetLagDepth; // @slider -3 5 0.01 0.65
uniform float duetLagSpeed; // @slider -8 8 0.1 0.4
uniform float duetPrimaryEnergy; // @slider -1.675 2.925 0.01 0.39
uniform float duetSecondaryEnergy; // @slider -1.9 3.38 0.01 0.52
uniform float duetSourceRing; // @slider -0.15 0.25 0.001 0.025
uniform float duetRingNarrow; // @slider -1225 2175 0.1 480
uniform float duetVignette; // @slider -6 10 0.1 1.84
uniform float duetGlassLeftR; // @slider -1.5 2.5 0.01 0.016
uniform float duetGlassLeftG; // @slider -1.5 2.5 0.01 0.69
uniform float duetGlassLeftB; // @slider -1.5 2.5 0.01 1
uniform float duetGlassRightR; // @slider -1.5 2.5 0.01 1
uniform float duetGlassRightG; // @slider -1.5 2.5 0.01 0.16
uniform float duetGlassRightB; // @slider -1.5 2.5 0.01 0.075
uniform float duetAuroraLeftR; // @slider -1.5 2.5 0.01 0.05
uniform float duetAuroraLeftG; // @slider -1.5 2.5 0.01 1
uniform float duetAuroraLeftB; // @slider -1.5 2.5 0.01 0.63
uniform float duetAuroraRightR; // @slider -1.5 2.5 0.01 0.65
uniform float duetAuroraRightG; // @slider -1.5 2.5 0.01 0.16
uniform float duetAuroraRightB; // @slider -1.5 2.5 0.01 1
uniform float duetCopperLeftR; // @slider -1.5 2.5 0.01 0.31
uniform float duetCopperLeftG; // @slider -1.5 2.5 0.01 0.27
uniform float duetCopperLeftB; // @slider -1.5 2.5 0.01 1
uniform float duetCopperRightR; // @slider -1.5 2.5 0.01 1
uniform float duetCopperRightG; // @slider -1.5 2.5 0.01 0.54
uniform float duetCopperRightB; // @slider -1.5 2.5 0.01 0.12
uniform float duetBackdropR; // @slider -1.5 2.5 0.01 0.003
uniform float duetBackdropG; // @slider -1.5 2.5 0.01 0.006
uniform float duetBackdropB; // @slider -1.5 2.5 0.01 0.019
uniform vec3 iResolution, iBands;
uniform float iTime, iPulseFraction;
uniform vec4 iLook;
uniform sampler2D iWaveLR, iPulseLR;
// @choices Fontes Interferência | Ondas L/R | L/R puro
uniform float Fontes; // @slider 0 2 1 0
// @choices Luz Maré de vidro | Aurora | Cobre e índigo
uniform float Luz; // @slider 0 2 1 0
uniform float distancia; // @slider 0.12 0.8 0.01 0.56
uniform float refracao; // @slider 0 1 0.01 0.36
uniform float ganho; // @slider 0.2 5 0.1 1.6
uniform float frequencia; // @slider 3 19 0.5 8
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float duetHeight; // @slider 0 1 0.01 0.27
out vec4 color;

vec2 channels(sampler2D tex,vec2 u){
    return vec2(textureLod(tex,vec2(u.x,.25),0.).r,
                textureLod(tex,vec2(u.y,.75),0.).r);
}

// Fine caustic with a wider halo, antialiased in screen space.
float filament(float h){
    float d=abs(h)/max(.024,fwidth(h));
    return .68*exp(-1.75*d*d)+.32*exp(-.31*d);
}
void main(){
    float t=iTime;
    float aspect=iResolution.x/iResolution.y;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)/iResolution.y;
  p /= sceneZoom;
    int m=int(iLook.x);
    vec2 screen=p;
    if((m&1)!=0)p.y=abs(p.y)-.235;
    if((m&2)!=0){
        float a=2.8*exp(-4.*dot(p,p))+.27*sin(.65*t);
        p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
    }
    vec2 source=.5*distancia*vec2(min(1.,aspect)*(1.+duetSideAmp*sin(duetSideSpeed*t)),duetHeight*sin(duetVerticalSpeed*t));
    vec2 r=vec2(length(p+source),length(p-source));
    vec2 age=(.5+142.*r-iPulseFraction)/192.;
    vec2 pulse=channels(iPulseLR,age);
    vec2 attack=max(vec2(0.),pulse-channels(iPulseLR,age+.026));
    vec2 lens=r+refracao*(.019*sin(13.*r.yx-1.25*t)+.009*sin(22.*r+9.*p.y-.81*t))
        *smoothstep(vec2(.02),vec2(.22),r);
    float lag=duetLagDepth*sin(duetLagSpeed*t);
    vec2 phase=6.2831853*frequencia*lens-duetTimeSpeed*t+duetPulseGain*pulse+vec2(0.,lag);
    vec2 waves=cos(phase);
    if(Fontes>.5){
        vec2 signal=(channels(iWaveLR,1.-lens*.94)*255.-128.)/127.;
        signal=tanh(ganho*signal);
        waves=Fontes>1.5?signal:mix(cos(phase+1.1*signal),signal,.26);
    }
    vec2 amplitude=(.52+.87*pulse+.57*attack)/(1.+2.1*r);
    vec2 w=waves*amplitude;
    float field=w.x+w.y;
    float energy=abs(field);
    float weight=smoothstep(-.38,.38,r.x-r.y+.32*(abs(w.y)-abs(w.x)));
    vec3 left=vec3(duetGlassLeftR,duetGlassLeftG,duetGlassLeftB),right=vec3(duetGlassRightR,duetGlassRightG,duetGlassRightB);
    if(Luz==1.){left=vec3(duetAuroraLeftR,duetAuroraLeftG,duetAuroraLeftB);right=vec3(duetAuroraRightR,duetAuroraRightG,duetAuroraRightB);}
    if(Luz==2.){left=vec3(duetCopperLeftR,duetCopperLeftG,duetCopperLeftB);right=vec3(duetCopperRightR,duetCopperRightG,duetCopperRightB);}
    vec3 hue=mix(left,right,weight);
    vec3 shine=mix(hue,vec3(.81,.96,1.),.58);
    vec3 c=vec3(duetBackdropR,duetBackdropG,duetBackdropB)+.055*hue*exp(-3.*dot(p,p));
    // Two families of isobars. Keep destructive interference dark.
    float primary=filament(energy-duetPrimaryEnergy);
    float secondary=filament(energy-duetSecondaryEnergy-.075*lag);
    float crest=smoothstep(.48,1.35,energy);
    c+=hue*(.26*energy+.37*energy*energy);
    c+=mix(hue,hue.bgr,.22+.15*lag)*secondary*.17;
    c+=shine*(primary*(.34+.45*energy)+.64*crest*crest);
    // A fine reflected arc follows each positive wavefront. Fade it at nodes.
    vec2 spread=max(vec2(.043),fwidth(waves));
    vec2 ridge=exp(-abs(.84-waves)/spread)*(.043/spread);
    vec2 glints=ridge*amplitude*smoothstep(.02,.35,energy);
    c+=(left*glints.x+right*glints.y)*(.83+.53*iBands.z);
    c+=vec3(.6,.92,1.)*glints.x*glints.y*2.;
    c+=.84*(left*attack.x+right*attack.y)*energy;
    // Rings around each source and narrow glints on the leading edges.
    vec2 radius=duetSourceRing+.014*pulse;
    vec2 halo=exp(-14.*r);
    vec2 ring=exp(-duetRingNarrow*abs(r-radius));
    vec2 core=exp(-115.*r);
    vec2 light=halo*(.32+.58*pulse)+ring*(.73+.52*iBands.z)+1.8*core;
    c+=left*light.x+right*light.y+vec3(1.,.93,.81)*dot(core+ring*.18,vec2(1.));
    if((m&4)!=0){
        vec2 front=exp(-92.*abs(fract(3.8*r-.37*t)-.5));
        c+=left*front.x*(.24+pulse.x)+right*front.y*(.24+pulse.y);
    }
    // Grazing highlight follows the energy gradient and vanishes at nulls.
    vec2 slope=vec2(dFdx(energy),dFdy(energy))*iResolution.y;
    float relief=dot(slope,vec2(-.6,.8))*inversesqrt(144.+dot(slope,slope));
    c+=shine*max(0.,relief)*crest*.24;
    c*=1.+.16*relief*smoothstep(.09,.42,energy);
    c*=exp(-duetVignette*dot(screen,screen));
    color=vec4(1.-exp(-1.42*c),1.);
}
