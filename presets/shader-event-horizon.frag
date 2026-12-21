#version 300 es
precision highp float;
// @optics shader-event-horizon
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform vec2 iTravel;
uniform vec3 iBands;
uniform float inclinacao; // @slider 0.04 0.42 0.01 0.14
uniform float radiancia; // @slider 0.4 2 0.05 1
out vec4 color;

float hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
    vec2 f=fract(p), i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 sky(vec3 v){
    vec2 p=v.xy/(.12+abs(v.z));
    vec2 st=370.*p;
    float k=hash(floor(st));
    vec2 offset=fract(st)-.5;
    float stars=smoothstep(.982,1.,k)*exp(-32.*dot(offset,offset));
    float cloud=noise(p*3.)*.55+noise(p*8.)*.3+noise(p*27.)*.15;
    float dust=exp(-3.*abs(p.y-.45*p.x+.8*cloud-.35));
    return vec3(.001,.002,.006)+vec3(.09,.065,.14)*cloud*cloud*dust
        +vec3(.6,.76,1.)*stars*(.42+.48*iBands.z);
}

vec4 plasma(vec2 dir,float r,float t){
    float edge=smoothstep(2.92,3.43,r)*(1.-smoothstep(8.,15.,r));
    if(edge<.001)return vec4(0.);
    // Differential rotation and distinct, winding strands in each radial band.
    float spin=mod(t,4096.)*1.9/(r*sqrt(r));
    vec2 q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*dir;
    float swirl=noise(q*4.+r*1.3);
    float band=r+.18*swirl+.035*noise(q*18.);
    float grain=.54*noise(q*5.+band*9.)+.3*noise(q*11.+band*26.)+.16*noise(q*28.+band*60.);
    // Radial strands are foreshortened along the viewing axis.
    float resolved=smoothstep(.10,.65,length(vec2(dir.x,dir.y*inclinacao))*min(iResolution.x,iResolution.y)/1080.);
    float filaments=.5+(.21+.29*resolved)*cos(50.*band+8.*grain);
    float hot=pow(3./r,1.55);
    float shift=sqrt(1.-1.5/r)/(1.-.77*dir.x/sqrt(2.*(r-1.)));
    vec3 tint=mix(vec3(1.,.18,.025),vec3(1.,.86,.57),
                  clamp(hot*shift+.26*grain+.15*iBands.y,0.,1.));
    float light=hot*shift*shift*(.28+5.*grain*grain+1.1*filaments);
    float alpha=edge*(.65+.34*grain);
    return vec4(tint*light*alpha*radiancia*(1.3+1.4*iBands.x),alpha);
}

void main(){
    float t=iTravel.x;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)/min(iResolution.x,iResolution.y);
    float roll=.12*sin(.11*iTravel.y)-.08;
    p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p;
    float b=max(.001,length(p)*(13.+1.25*sin(.095*t)));
    vec2 axis=normalize(p+vec2(1e-8,0.));
    float tilt=inclinacao+.032*sin(.16*iTravel.y);
    vec3 eye=vec3(0.,sin(tilt),cos(tilt));
    vec3 tangent=vec3(axis.x,axis.y*cos(tilt),-axis.y*sin(tilt));
    float crossing=atan(eye.y,-tangent.y);
    vec3 node=eye*cos(crossing)+tangent*sin(crossing);
    vec3 light=vec3(0.);
    float transmission=1.;
    // Schwarzschild null orbit: u = Schwarzschild radius / radius.
    // Integrate in the ray's own plane. Successive nodes see opposite disk faces.
    const float stepAngle=.072;
    float u=0.,slope=1./b,phi=0.;
    for(int i=0;i<100;i++){
        float prev=u;
        slope+=stepAngle*u*(1.5*u-1.);
        u+=stepAngle*slope;
        phi+=stepAngle;
        if(phi>=crossing){
            float inverseRadius=mix(u,prev,(phi-crossing)/stepAngle);
            if(inverseRadius>0.){
                vec4 disk=plasma(node.xz,1./inverseRadius,t);
                light+=transmission*disk.rgb;
                transmission*=1.-disk.a;
            }
            node=-node;
            crossing+=3.14159265;
        }
        if(u>=1.)break;
        if(u<=0.){
            float exitAngle=phi-stepAngle*u/(u-prev);
            light+=transmission*sky(eye*cos(exitAngle)+tangent*sin(exitAngle));
            break;
        }
    }
    float ring=abs(b-2.59808);
    float width=max(.013,11./min(iResolution.x,iResolution.y));
    float arc=.5+.5*axis.x;
    vec3 rim=mix(vec3(1.,.49,.19),vec3(1.,.84,.61),arc);
    // The narrow photon rim and its cooler outer shoulder share the same axis.
    float shoulder=abs(b-2.59808-2.6*width);
    light+=transmission*vec3(.55,.68,1.)*.095*exp(-shoulder/(1.45*width))*arc;
    light+=transmission*rim*(.7*exp(-ring/width)*(1.+iBands.z*(.46+arc))+.13*exp(-ring*6.));
    light+=vec3(.13,.047,.012)*exp(-abs(p.y)*15.)*smoothstep(2.5,4.,b);
    if(iLensHDR){color=vec4(max(light,vec3(0.)),1.);return;}
    color=vec4(pow(light/(1.+light),vec3(.47)),1.);
}
