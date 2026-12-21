#version 300 es
precision highp float;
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
    int m=int(iLook.x);
    vec2 screen=p;
    if((m&1)!=0)p.y=abs(p.y)-.235;
    if((m&2)!=0){
        float a=2.8*exp(-4.*dot(p,p))+.27*sin(.65*t);
        p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
    }
    vec2 source=.5*distancia*vec2(min(1.,aspect),.27*sin(.31*t));
    vec2 r=vec2(length(p+source),length(p-source));
    vec2 age=(.5+142.*r-iPulseFraction)/192.;
    vec2 pulse=channels(iPulseLR,age);
    vec2 attack=max(vec2(0.),pulse-channels(iPulseLR,age+.026));
    vec2 lens=r+refracao*(.019*sin(13.*r.yx-1.25*t)+.009*sin(22.*r+9.*p.y-.81*t))
        *smoothstep(vec2(.02),vec2(.22),r);
    vec2 phase=6.2831853*frequencia*lens-4.4*t+1.9*pulse+vec2(0.,.65*sin(.4*t));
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
    vec3 left=vec3(.016,.69,1.),right=vec3(1.,.16,.075);
    if(Luz==1.){left=vec3(.05,1.,.63);right=vec3(.65,.16,1.);}
    if(Luz==2.){left=vec3(.31,.27,1.);right=vec3(1.,.54,.12);}
    vec3 hue=mix(left,right,weight);
    vec3 shine=mix(hue,vec3(.81,.96,1.),.58);
    vec3 c=vec3(.003,.006,.019)+.055*hue*exp(-3.*dot(p,p));
    // Two families of isobars. Keep destructive interference dark.
    float primary=filament(energy-.39);
    float secondary=filament(energy-.52);
    float crest=smoothstep(.48,1.35,energy);
    c+=hue*(.26*energy+.37*energy*energy+.17*secondary);
    c+=shine*(primary*(.34+.45*energy)+.64*crest*crest);
    // A fine reflected arc follows each positive wavefront. Fade it at nodes.
    vec2 spread=max(vec2(.043),fwidth(waves));
    vec2 ridge=exp(-abs(.84-waves)/spread)*(.043/spread);
    vec2 glints=ridge*amplitude*smoothstep(.02,.35,energy);
    c+=(left*glints.x+right*glints.y)*(.83+.53*iBands.z);
    c+=vec3(.6,.92,1.)*glints.x*glints.y*2.;
    c+=.84*(left*attack.x+right*attack.y)*energy;
    // Rings around each source and narrow glints on the leading edges.
    vec2 radius=.025+.014*pulse;
    vec2 halo=exp(-14.*r);
    vec2 ring=exp(-480.*abs(r-radius));
    vec2 core=exp(-115.*r);
    vec2 light=halo*(.32+.58*pulse)+ring*(.73+.52*iBands.z)+1.8*core;
    c+=left*light.x+right*light.y+vec3(1.,.93,.81)*dot(core+ring*.18,vec2(1.));
    if((m&4)!=0){
        vec2 front=exp(-92.*abs(fract(3.8*r-.37*t)-.5));
        c+=left*front.x*(.24+pulse.x)+right*front.y*(.24+pulse.y);
    }
    if((m&8)!=0)c+=vec3(filament(energy-.27),filament(energy-.32),filament(energy-.44))*.38;
    if((m&16)!=0){
        vec2 orbit=vec2(cos(1.8*t),sin(1.8*t))*(.078+.019*iBands.x);
        vec2 dots=vec2(length(p+source-orbit),length(p-source+orbit));
        c+=(left*exp(-110.*dots.x)+right*exp(-110.*dots.y))*3.;
    }
    // Grazing highlight follows the energy gradient and vanishes at nulls.
    vec2 slope=vec2(dFdx(energy),dFdy(energy))*iResolution.y;
    float relief=dot(slope,vec2(-.6,.8))*inversesqrt(144.+dot(slope,slope));
    c+=shine*max(0.,relief)*crest*.24;
    c*=1.+.16*relief*smoothstep(.09,.42,energy);
    c*=exp(-1.84*dot(screen,screen));
    color=vec4(1.-exp(-1.42*c),1.);
}
