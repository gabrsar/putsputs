#version 300 es
precision highp float;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform vec2 iTravel;
uniform vec3 iBands;
uniform sampler2D iAudio;
uniform float cintilancia; // @slider 0 1.5 0.05 1
uniform float dobra; // @slider 0.05 0.65 0.01 0.24
uniform float orbita; // @slider 0 1.5 0.05 1
out vec4 color;

mat2 turn(float a){
    return mat2(cos(a),sin(a),-sin(a),cos(a));
}

// Each reflection places six smaller octahedra around a central void.
vec2 crystal(vec3 p, mat2 twist){
    float trap = 2.;
    float scale = 1., radiusSquared = 0.;
    for(int k=0;k<7;++k){
        p = abs(p);
        // Reflect onto the dominant axis without diverging at facet boundaries.
        p.xy = vec2(max(p.x,p.y), min(p.x,p.y));
        p.xz = vec2(max(p.x,p.z), min(p.x,p.z));
        trap = min(trap,abs(p.z-.16));
        p = p*2.04 - vec3(1.03,0.,0.);
        p.xy = twist*p.xy;
        scale *= 2.04;
        radiusSquared=dot(p,p);
        if(radiusSquared>6.) break;
    }
    return vec2((sqrt(radiusSquared)-1.)/scale,trap);
}

void main(){
    vec2 uv = (gl_FragCoord.xy-.5*iResolution.xy)/iResolution.y;
    float t=iTravel.x;
    float orbit=.17*orbita*iTravel.y;
    // The integrated transport keeps the orbit continuous through changes in tempo.
    float bass=smoothstep(.08,.94,iBands.x);
    float mids=smoothstep(.05,.82,iBands.y);
    float treble=smoothstep(.02,.60,iBands.z);
    float range=1.76+.22*cos(.23*t)-.13*bass;
    uv=turn(.12*sin(.27*iTravel.y)+.045*(mids-bass))*uv;
    vec3 eye=range*normalize(vec3(cos(orbit),.38+.28*sin(t*.21),sin(orbit)));
    vec3 forward=normalize(-eye);
    vec3 side=normalize(cross(forward,vec3(0.,1.,0.)));
    vec3 up=cross(side,forward);

    // Give the orbit breathing room in both orientations. Keep the deliberate
    // close-up and the paired crystals on their own camera settings.
    if(!hasOption(1)&&!hasOption(4)){
        float framing=min(1.,iResolution.x/iResolution.y)*min(1.,range/1.92);
        uv/=(.88+.065*iLook.y)*framing;
    }else uv/=1.+.18*iLook.y;
    if(hasOption(1)) uv=uv*(.48+.09*sin(t*.20))+vec2(.09*sin(t*.24),.08*cos(t*.17));
    if(hasOption(4)) uv=vec2(abs(uv.x*1.55)-.39,uv.y*1.55);
    bool amber=hasOption(5);
    vec3 dir=normalize(.89*forward+uv.x*side+uv.y*up);
    float turnAmount=hasOption(3)?.52+.38*sin(t*.23)+.26*mids:(amber?.18*sin(t*.27)+.15*mids:0.);
    mat2 twist=turn(dobra+.095*iLook.z+turnAmount);
    float depth=max(.01,range-1.18);
    float haze=0.;
    float eps=.0004;
    vec2 field=vec2(0.);
    vec3 bg=vec3(.009,.005,.028)+vec3(.12,.025,.18)*exp(-4.*dot(uv,uv));
    vec2 haloCenter=vec2(.31*cos(orbit),.21*sin(orbit));
    bg+=vec3(.03,.12,.17)*bass*exp(-8.*dot(uv-haloCenter,uv-haloCenter));
    if(hasOption(2)){
        float angle=atan(uv.y,uv.x+1e-7);
        float radius=length(uv);
        float lane=abs(angle)/3.14159265;
        float amp=textureLod(iAudio,vec2(.0012*exp2(lane*9.),.5),0.).r;
        float bands=pow(.5+.5*cos(radius*40.-t*.7-lane*3.),6.);
        bg+=vec3(.22,.48,.77)*bands*(.035+.38*amp)*smoothstep(.10,.45,radius);
    }
    if(amber)bg=bg*vec3(1.35,.87,.52)+vec3(.017,.009,.002);
    vec3 rgb=bg;
    for(int i=0;i<84;++i){
        vec3 p=eye+depth*dir;
        eps=max(.00012,depth*.63/iResolution.y);
        field=crystal(p,twist);
        if(field.x<eps){
            vec2 h=vec2(1.,-1.)*eps;
            vec3 n=h.xyy*crystal(p+h.xyy,twist).x+h.yyx*crystal(p+h.yyx,twist).x
                  +h.yxy*crystal(p+h.yxy,twist).x+h.xxx*crystal(p+h.xxx,twist).x;
            n/=max(length(n),1e-10);
            float ao=clamp(crystal(p+.035*n,twist).x/.035,.07,1.);
            float azimuth=.39*iTravel.y+.95*mids;
            vec3 key=normalize(vec3(cos(azimuth),.76-.32*bass,sin(azimuth)));
            // Give each latitude a continuous logarithmic slice of the spectrum.
            float glint=0.;
            if(cintilancia>0.){
                float latitude=clamp(.5+.55*p.y,0.,1.);
                float bin=.003*exp2(latitude*7.);
                float localEnergy=textureLod(iAudio,vec2(bin,.5),0.).r*.5
                    +textureLod(iAudio,vec2(.95*bin,.5),0.).r*.25
                    +textureLod(iAudio,vec2(1.05*bin,.5),0.).r*.25;
                glint=cintilancia*smoothstep(.12,.95,localEnergy);
            }
            float caustic=1.-smoothstep(.0,.065,abs(field.y-.07*bass));
            float shine=pow(max(0.,dot(reflect(dir,n),key)),20.);
            vec3 pearl=.52+.45*cos(vec3(.3,2.1,4.5)+field.y*28.+p.y*3.+.1*t+.85*iBands.y-.48*iBands.x);
            float rim=pow(clamp(1.+dot(n,dir),0.,1.),2.);
            if(amber)pearl=mix(pearl,vec3(.96,.51,.18)*(.65+.35*caustic),.74);
            rgb=pearl*(.24+.76*max(0.,dot(n,key)))*ao;
            vec3 edgeLight=amber?vec3(1.,.55,.12):vec3(.24,.79,.99);
            vec3 sparkle=amber?vec3(1.,.86,.45):vec3(1.,.78,.51);
            vec3 causticLight=amber?mix(vec3(.95,.27,.055),vec3(1.,.64,.23),mids)
                :mix(vec3(.08,.64,.92),vec3(1.,.28,.44),mids);
            // A thin warm reflection at grazing angles separates overlapping facets.
            float film=4.*rim*(1.-rim);
            rgb+=mix(edgeLight,sparkle,.34*film*treble)*rim*ao*(.75+.6*glint);
            rgb+=sparkle*film*glint*caustic*.22*ao;
            rgb+=sparkle*shine*(.35+1.2*treble+.8*glint);
            rgb+=causticLight*glint*caustic*(.27+.55*ao);
            rgb+=vec3(.25,.07,.37)*bass*(1.-ao);
            rgb=mix(rgb,bg,1.-exp(-.009*float(i)));
            break;
        }
        haze+=exp(-90.*field.x);
        depth+=field.x*.88;
        if(depth>range+1.25)break;
    }
    rgb+=vec3(.016,.008,.036)*haze*(.32+iBands.z);
    float peak=max(rgb.r,max(rgb.g,rgb.b));
    if(peak>.70)rgb*=(.70+.30*(1.-exp(-3.3333*(peak-.70))))/peak;
    color=vec4(sqrt(max(rgb,vec3(0.))),1.);
}
