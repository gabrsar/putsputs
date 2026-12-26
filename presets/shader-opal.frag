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
uniform float ringDensity; // @slider 0 220 0.5 40
uniform float ringSpeed; // @slider -8 8 0.01 0.7
uniform float ringTwist; // @slider -32 32 0.05 3
uniform float ringProfile; // @slider 0.02 64 0.1 6
uniform float ringFloor; // @slider 0 0.5 0.001 0.035
uniform float ringResponse; // @slider 0 4 0.01 0.38
uniform float orbitBob; // @slider -1.5 1.5 0.01 0.28
uniform float bobSpeed; // @slider -3 3 0.01 0.21
uniform float orbitTilt; // @slider -0.8 0.8 0.01 0.12
uniform float orbitPulse; // @slider -0.8 0.8 0.01 0.13
uniform float filmDepth; // @slider 1 1800 0.5 355
uniform float filmWave; // @slider -500 500 0.5 85
uniform float shinePower; // @slider 0.1 200 0.5 20
uniform float lightSpin; // @slider -3 3 0.01 0.39
uniform float lightPitch; // @slider -3 3 0.01 0.76
uniform float mistDecay; // @slider 1 320 0.5 90
uniform float twistMovement; // @slider -0.8 0.8 0.001 0.07
uniform float twistMids; // @slider -0.8 0.8 0.001 0.04
uniform float ringTintR; // @slider 0 4 0.001 .22
uniform float ringTintG; // @slider 0 4 0.001 .48
uniform float ringTintB; // @slider 0 4 0.001 .77
uniform float opalSkyR; // @slider 0 4 0.001 .009
uniform float opalSkyG; // @slider 0 4 0.001 .005
uniform float opalSkyB; // @slider 0 4 0.001 .028
uniform float opalEdgeR; // @slider 0 4 0.001 .24
uniform float opalEdgeG; // @slider 0 4 0.001 .79
uniform float opalEdgeB; // @slider 0 4 0.001 .99
uniform float ringFadeStart; // @slider 0 2 0.005 .10
uniform float ringFadeSpan; // @slider 0.001 3 0.005 .35
uniform float ringBin; // @slider 0 0.2 0.0001 .0012
uniform float ringOctaves; // @slider -15 18 0.1 9
uniform float twistSpeed; // @slider -5 5 0.01 .23
uniform float twistAccent; // @slider -1 1 0.001 .025
uniform float twistAccentRate; // @slider -5 5 0.01 .39
uniform float twistBass; // @slider -2 2 0.005 .095
uniform float orbitTiltRate; // @slider -6 6 0.01 .27
uniform float orbitBalance; // @slider -2 2 0.005 .045
uniform float orbitRange; // @slider 0.01 10 0.01 1.76
uniform float orbitRangeSwing; // @slider -3 3 0.01 .22
uniform float orbitRangeRate; // @slider -5 5 0.01 .23
uniform float lightMids; // @slider -5 5 0.01 .95
uniform float lightBass; // @slider -4 4 0.01 .32
uniform float filmPitch; // @slider -36 36 0.05 6
uniform float filmYaw; // @slider -36 36 0.05 4
uniform float filmFold; // @slider -80 80 0.1 7
uniform float filmSharpness; // @slider 0 2400 0.5 310
uniform float haloX; // @slider -3 3 0.01 .31
uniform float haloY; // @slider -3 3 0.01 .21
uniform float haloFalloff; // @slider 0 150 0.1 8
uniform float haloRed; // @slider 0 4 0.001 .03
uniform float haloGreen; // @slider 0 4 0.001 .12
uniform float haloBlue; // @slider 0 4 0.001 .17
uniform float opalMistR; // @slider 0 2 0.001 .016
uniform float opalMistG; // @slider 0 2 0.001 .008
uniform float opalMistB; // @slider 0 2 0.001 .036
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
    float range=max(.001,orbitRange+orbitRangeSwing*cos(orbitRangeRate*t)-orbitPulse*bass);
    uv=turn(orbitTilt*sin(orbitTiltRate*iTravel.y)+orbitBalance*(mids-bass))*uv;
    vec3 eye=range*normalize(vec3(cos(orbit),opalRise+orbitBob*sin(t*bobSpeed),sin(orbit)));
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
    float turnAmount=(twistMovement+twistMids*mids)*sin(t*twistSpeed)+twistAccent*sin(t*twistAccentRate);
    if(amber)turnAmount+=.10*sin(t*.27)+.12*mids;
    mat2 twist=turn(dobra+twistBass*iLook.z+turnAmount);
    float depth=max(.01,range-1.18);
    float haze=0.;
    float eps=.0004;
    vec3 bg=vec3(opalSkyR,opalSkyG,opalSkyB)+vec3(.12,.025,.18)*exp(-4.*dot(uv,uv));
    vec2 haloCenter=vec2(haloX*cos(orbit),haloY*sin(orbit));
    bg+=vec3(haloRed,haloGreen,haloBlue)*bass*exp(-haloFalloff*dot(uv-haloCenter,uv-haloCenter));
    if(hasOption(2)){
        float angle=atan(uv.y,uv.x+1e-7);
        float radius=length(uv);
        float lane=abs(angle)/3.14159265;
        float amp=textureLod(iAudio,vec2(ringBin*exp2(lane*ringOctaves),.5),0.).r;
        float bands=pow(.5+.5*cos(radius*ringDensity-t*ringSpeed-lane*ringTwist),ringProfile);
        bg+=opalSpectralGain*vec3(ringTintR,ringTintG,ringTintB)*bands*(ringFloor+ringResponse*amp)*smoothstep(ringFadeStart,ringFadeStart+ringFadeSpan,radius);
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
            float azimuth=lightSpin*iTravel.y+lightMids*mids;
            vec3 key=normalize(vec3(cos(azimuth),lightPitch-lightBass*bass,sin(azimuth)));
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
            float shine=pow(max(0.,dot(reflect(dir,n),key)),shinePower);
            vec3 pearl=.52+.45*cos(vec3(.3,2.1,4.5)+trap*28.+p.y*3.+.1*t+.85*iBands.y-.48*iBands.x);
            float rim=clamp(1.+dot(n,dir),0.,1.);
            rim*=rim;
            if(amber)pearl=mix(pearl,vec3(.96,.51,.18)*(.65+.35*caustic),.74);
            rgb=pearl*(.24+.76*max(0.,dot(n,key)))*ao;
            vec3 edgeLight=amber?vec3(1.,.55,.12):vec3(opalEdgeR,opalEdgeG,opalEdgeB);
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
            float thickness=filmDepth+filmWave*sin(filmPitch*p.y+filmYaw*p.x+trap*filmFold);
            vec3 interference=.5+.5*cos(12.56637*1.52*thickness*(-dot(normal,rayG))/vec3(650.,535.,460.));
            vec3 strip=vec3(dot(rayR,key),dot(rayG,key),dot(rayB,key))+.23;
            vec3 prism=exp(-strip*strip*filmSharpness);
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
        haze+=exp(-mistDecay*distanceToSurface);
        depth+=distanceToSurface*.88;
        if(depth>range+1.25)break;
    }
    rgb+=vec3(opalMistR,opalMistG,opalMistB)*haze*(.32+iBands.z);
    if(iLensHDR){color=vec4(max(rgb,vec3(0.)),coc);return;}
    float peak=max(rgb.r,max(rgb.g,rgb.b));
    if(peak>.70)rgb*=(.70+.30*(1.-exp(-3.3333*(peak-.70))))/peak;
    color=vec4(sqrt(max(rgb,vec3(0.))),1.);
}
