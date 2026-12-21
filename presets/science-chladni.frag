#version 300 es
precision highp float;
uniform vec3 iResolution, iBands;
uniform float iTime;
uniform vec4 iLook;
uniform sampler2D iAudio;
out vec4 color;
uniform float escala; // @slider 0.6 1.6 0.01 1
// @choices Placa Ouro | Porcelana | Obsidiana
uniform float Placa; // @slider 0 2 1 0
uniform float tensao; // @slider 0 1 0.01 0.24
uniform float harmonia; // @slider 0 1 0.01 0.32

// Dois modos estacionários. A areia se concentra nos nós da soma.
float mode(vec2 p,float m,float n){
    vec2 a=cos(m*p), b=cos(n*p);
    return a.x*b.y-a.y*b.x;
}
float dust(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
void main(){
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)/iResolution.y;
    float t=iTime*.16;
    float angle=.18*sin(.47*t);
    vec2 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p*4.1/escala;
    int m=int(iLook.x);
    if((m&1)!=0){
        float a=abs(mod(atan(q.y,q.x+1e-7)+.392699, .785398)-.392699);
        q=length(q)*vec2(cos(a),sin(a))+vec2(.24,.56);
    }
    if((m&2)!=0)q*=1.62/(1.+.21*dot(q,q));
    q+=tensao*.13*sin(q.yx*3.+t)*(.6+iBands.x);
    float f=mode(q,5.,2.)+(.68*sin(t)+.85*iBands.y)*mode(q,3.,8.);
    f+=harmonia*(.36+iBands.z)*mode(q,9.,4.)*cos(.74*t);
    float d=abs(f)/max(.16,length(vec2(dFdx(f),dFdy(f)))*iResolution.y*.018);
    float grain=dust(floor(p*850.));
    float halo=exp(-2.8*d);
    float sand=smoothstep(.55,1.,grain+.38*halo-.58*d);
    vec3 c=vec3(.008,.024,.035)+vec3(.02,.21,.22)*exp(-1.6*abs(f));
    c+=vec3(1.,.38,.075)*halo*(.35+iBands.x);
    c+=vec3(1.,.77,.37)*(sand*(.9+1.5*iBands.z)+.75*exp(-16.*d));
    c+=vec3(.09,.34,.35)*pow(grain,8.)*exp(-abs(f));
    float glint=pow(grain,18.)*halo*(.5+.5*sin(37.*length(q)-21.*t));
    c+=vec3(1.,.94,.73)*glint*(1.+3.*iBands.z);
    // Raking light across the sand, without moving any nodal lines.
    vec2 slope=vec2(dFdx(f),dFdy(f))*iResolution.y;
    float facing=dot(slope,vec2(.8,-.6))*inversesqrt(1.+dot(slope,slope));
    c*=1.+.29*facing*sign(f)*halo;
    c+=vec3(.12,.32,.39)*halo*(1.-halo)*max(0.,facing*sign(f));
    float rim=exp(-34.*abs(d-.55));
    c+=vec3(.04,.27,.31)*rim*(.38+iBands.y);
    if(Placa>.5&&Placa<1.5)c=mix(vec3(.89,.86,.77),vec3(.015,.06,.23),clamp(c.r+halo*.52,0.,1.))
        +vec3(.13,.055,.01)*grain+vec3(.48,.22,.04)*glint;
    if(Placa>1.5)c=c.bgr*vec3(.48,.91,1.24)+vec3(.48,.09,.85)*rim;
    if((m&4)!=0){
        float level=abs(fract(abs(f)*2.4+.5)-.5);
        c+=vec3(.09,.45,.58)*exp(-24.*level)*(.32+iBands.y);
    }
    if((m&8)!=0){
        float spin=.33*t+.27*length(p);
        vec2 orbit=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p;
        float speck=dust(floor(orbit*380.));
        c+=vec3(1.,.82,.46)*smoothstep(.977,1.,speck)*(.27+halo+iBands.z);
    }
    if((m&16)!=0)c=mix(c,c.gbr,.5+.5*sin(8.*length(q)-3.*t+f));
    color=vec4(c*exp(-(Placa==1.? .45:1.85)*dot(p,p)),1.);
}
