#version 300 es
precision highp float;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
// @optics shader-opal
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform vec2 iTravel;
uniform vec3 iBands;
uniform sampler2D iAudio;
uniform float cintilancia; // @slider 0 1.5 0.05 1
uniform float dobra; // @slider 0.05 0.65 0.01 0.24
uniform float orbita; // @slider 0 1.5 0.05 1
uniform float iridescencia; // @slider 0 1.5 0.05 0.85
uniform float foco; // @slider -0.6 0.6 0.02 0
uniform float desfoque; // @slider 0 1.5 0.05 0.75
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float opalSpectralGain; // @slider 0 2.5 0.05 1
uniform float opalRise; // @slider -0.5 1 0.01 0.38
out vec4 color;

mat2 turn(float a){
    return mat2(cos(a),sin(a),-sin(a),cos(a));
}

// Each reflection places six smaller octahedra around a central void.
vec2 crystal(vec3 p, mat2 twist, bool material){
    float trap = 2.;
    float scale = 1., radiusSquared = 0.;
    for(int k=0;k<7;++k){
        p = abs(p);
        // Reflect onto the dominant axis without diverging at facet boundaries.
        p.xy = vec2(max(p.x,p.y), min(p.x,p.y));
        p.xz = vec2(max(p.x,p.z), min(p.x,p.z));
        if(material)trap = min(trap,abs(p.z-.16));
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
  uv /= sceneZoom;
    float t=iTravel.x;
    float orbit=.17*orbita*iTravel.y;
    // The integrated transport keeps the orbit continuous through changes in tempo.
    float bass=smoothstep(.08,.94,iBands.x);
    float mids=smoothstep(.05,.82,iBands.y);
    float treble=smoothstep(.02,.60,iBands.z);
    float range=1.76+.22*cos(.23*t)-.13*bass;
    uv=turn(.12*sin(.27*iTravel.y)+.045*(mids-bass))*uv;
    vec3 eye=range*normalize(vec3(cos(orbit),opalRise+.28*sin(t*.21),sin(orbit)));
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
    // A small torsion crosses the folded facets over the course of the orbit.
    float turnAmount=(.07+.04*mids)*sin(t*.23)+.025*sin(t*.39);
    if(amber)turnAmount+=.10*sin(t*.27)+.12*mids;
    mat2 twist=turn(dobra+.095*iLook.z+turnAmount);
    float depth=max(.01,range-1.18);
    float haze=0.;
    float eps=.0004;
    vec3 bg=vec3(.009,.005,.028)+vec3(.12,.025,.18)*exp(-4.*dot(uv,uv));
    vec2 haloCenter=vec2(.31*cos(orbit),.21*sin(orbit));
    bg+=vec3(.03,.12,.17)*bass*exp(-8.*dot(uv-haloCenter,uv-haloCenter));
    if(hasOption(2)){
        float angle=atan(uv.y,uv.x+1e-7);
        float radius=length(uv);
        float lane=abs(angle)/3.14159265;
        float amp=textureLod(iAudio,vec2(.0012*exp2(lane*9.),.5),0.).r;
        float bands=pow(.5+.5*cos(radius*40.-t*.7-lane*3.),6.);
        bg+=opalSpectralGain*vec3(.22,.48,.77)*bands*(.035+.38*amp)*smoothstep(.10,.45,radius);
    }
    if(amber)bg=bg*vec3(1.35,.87,.52)+vec3(.017,.009,.002);
    vec3 rgb=bg;
    float coc=0.;
    // The fold preserves length before scaling by 2.04 and translating by 1.03.
    // Hence distance >= length(p)-1. Outside 1.20 even 84 haze terms sum to < 1.3e-6.
    vec3 closest=cross(eye,dir);
    int steps=dot(closest,closest)>1.20*1.20?0:84;
    for(int i=0;i<steps;++i){
        vec3 p=eye+depth*dir;
        eps=max(.00012,depth*.63/iResolution.y);
        float distanceToSurface=crystal(p,twist,false).x;
        if(distanceToSurface<eps){
            // Only the visible material needs the orbit trap.
            float trap=crystal(p,twist,true).y;
            vec2 h=vec2(1.,-1.)*eps;
            vec3 n=h.xyy*crystal(p+h.xyy,twist,false).x+h.yyx*crystal(p+h.yyx,twist,false).x
                  +h.yxy*crystal(p+h.yxy,twist,false).x+h.xxx*crystal(p+h.xxx,twist,false).x;
            n/=max(length(n),1e-10);
            float ao=clamp(crystal(p+.035*n,twist,false).x/.035,.07,1.);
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
            float caustic=1.-smoothstep(.0,.065,abs(trap-.07*bass));
            float shine=pow(max(0.,dot(reflect(dir,n),key)),20.);
            vec3 pearl=.52+.45*cos(vec3(.3,2.1,4.5)+trap*28.+p.y*3.+.1*t+.85*iBands.y-.48*iBands.x);
            float rim=clamp(1.+dot(n,dir),0.,1.);
            rim*=rim;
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
            // Thin film over glass. Sample a procedural strip light through
            // three indices of refraction without tracing the fractal again.
            vec3 normal=faceforward(n,dir,n);
            float incidence=clamp(-dot(normal,dir),0.,1.);
            float grazing=1.-incidence,g2=grazing*grazing;
            float fresnel=.044+.956*g2*g2*grazing;
            vec3 rayR=refract(dir,normal,1./1.49);
            vec3 rayG=refract(dir,normal,1./1.52);
            vec3 rayB=refract(dir,normal,1./1.56);
            float thickness=355.+85.*sin(6.*p.y+4.*p.x+trap*7.);
            vec3 interference=.5+.5*cos(12.56637*1.52*thickness*(-dot(normal,rayG))/vec3(650.,535.,460.));
            vec3 strip=vec3(dot(rayR,key),dot(rayG,key),dot(rayB,key))+.23;
            vec3 prism=exp(-strip*strip*310.);
            vec3 coat=amber?mix(sparkle,interference,.18):interference;
            float strength=iridescencia*ao;
            // Absorb more of the short path reflection in deep cavities.
            rgb*=mix(vec3(.60,.54,.76),vec3(1.),smoothstep(.06,.82,ao));
            rgb*=1.+strength*(coat-.5)*.74;
            rgb+=strength*(coat*(.055+.42*fresnel)+prism*(amber?sparkle:vec3(1.))*.38);
            float axial=max(.01,depth*dot(dir,forward));
            coc=desfoque*clamp(2.8*(1.-(range-.38+foco)/axial),-1.,1.);
            rgb=mix(rgb,bg,1.-exp(-.009*float(i)));
            break;
        }
        haze+=exp(-90.*distanceToSurface);
        depth+=distanceToSurface*.88;
        if(depth>range+1.25)break;
    }
    rgb+=vec3(.016,.008,.036)*haze*(.32+iBands.z);
    if(iLensHDR){color=vec4(max(rgb,vec3(0.)),coc);return;}
    float peak=max(rgb.r,max(rgb.g,rgb.b));
    if(peak>.70)rgb*=(.70+.30*(1.-exp(-3.3333*(peak-.70))))/peak;
    color=vec4(sqrt(max(rgb,vec3(0.))),1.);
}
