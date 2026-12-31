#version 300 es
precision highp float;
uniform float mengerTravelRate; // @slider -2.4 2.4 0.01 0.23
uniform float mengerFreefallSpeed; // @slider -12 12 0.1 1.55
uniform float mengerFreefallRate; // @slider -12 12 0.1 1.35
uniform float mengerPulseDistance; // @slider -30 50 0.1 8
uniform float mengerPulseSpeed; // @slider -40 40 0.1 5
uniform float mengerFogDepth; // @slider -3 5 0.01 0.6
uniform float mengerRayDistance; // @slider -16 32 0.1 6
uniform float mengerMistR; // @slider -1.5 2.5 0.01 0.02
uniform float mengerMistG; // @slider -1.5 2.5 0.01 0.105
uniform float mengerMistB; // @slider -1.5 2.5 0.01 0.18
uniform float mengerTidalMistR; // @slider -1.5 2.5 0.01 0.008
uniform float mengerTidalMistG; // @slider -1.5 2.5 0.01 0.051
uniform float mengerTidalMistB; // @slider -1.5 2.5 0.01 0.067
uniform float mengerDiagramMistR; // @slider -1.5 2.5 0.01 0.005
uniform float mengerDiagramMistG; // @slider -1.5 2.5 0.01 0.016
uniform float mengerDiagramMistB; // @slider -1.5 2.5 0.01 0.041
uniform float mengerColdMetalR; // @slider -1.5 2.5 0.01 0.12
uniform float mengerColdMetalG; // @slider -1.5 2.5 0.01 0.42
uniform float mengerColdMetalB; // @slider -1.5 2.5 0.01 0.52
uniform float mengerWarmMetalR; // @slider -1.5 2.5 0.01 0.82
uniform float mengerWarmMetalG; // @slider -1.5 2.5 0.01 0.46
uniform float mengerWarmMetalB; // @slider -1.5 2.5 0.01 0.19
// @optics shader-menger
uniform bool iLensHDR;
uniform int iDetailReduction; // 0 keeps full detail in standalone GLSL hosts.
uniform float foco; // @slider 0.2 2 0.02 0.82
uniform float desfoque; // @slider 0 1.5 0.05 0.65
uniform float polimento; // @slider 0 1.5 0.05 0.8
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform vec2 iTravel;
uniform vec3 iBands;
uniform float abertura; // @slider 0.22 0.44 0.01 0.32
uniform float giro; // @slider 0 1.5 0.05 1
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float lookAhead; // @slider 0.09 0.32 0.01 0.18
out vec4 color;

// A continuous central shaft runs through repeated Menger cells.
float stone(vec3 p, float footprint) {
    float distanceToWall = -1.;
    float cell = 1.;
    float opening=abertura+.044*iLook.y+.022*iLook.z;
    for (int level=0; level<5; ++level) {
        vec3 v = abs(mod(p + cell, 2.*cell) - cell);
        float middle = max(min(v.x,v.y),min(max(v.x,v.y),v.z));
        float cut = cell*opening - middle;
        distanceToWall = max(distanceToWall,cut);
        cell /= 3.;
        // Smaller cuts can only reach cell*opening, even on their centerline.
        if (cell < footprint*(1.5+float(iDetailReduction)) || distanceToWall >= cell*opening) break;
    }
    return distanceToWall;
}

// Intersections of the largest galleries are two units apart.
// Round each turn inside the common open volume of the two shafts.
const vec3 route[6] = vec3[6](
    vec3(0.,0.,0.), vec3(0.,0.,2.), vec3(2.,0.,2.),
    vec3(2.,-2.,2.), vec3(2.,-2.,0.), vec3(0.,-2.,0.)
);
vec3 flight(float distanceAlong){
    float segment = floor(distanceAlong + .5);
    int i = int(mod(segment,6.));
    vec3 corner = route[i];
    vec3 incoming = corner - route[(i+5)%6];
    vec3 outgoing = route[(i+1)%6] - corner;
    float x = distanceAlong - segment;
    float bend = .18;
    float blend = clamp(.5+.5*x/bend,0.,1.);
    float after = max(0.,x-bend) + bend*blend*blend;
    return corner + incoming*(x-after) + outgoing*after;
}

// Secondary shafts run through one-third cells. Move onto their intersection
// with the main shaft first, then glide across the smaller opening.
vec3 openingNode(float index){
    const float pitch=2./3.;
    float block=floor(index/7.),stepIndex=mod(index,7.);
    float side=mod(block,2.)==0.?1.:-1.;
    vec2 lateral=vec2(0.);
    if(stepIndex==1.||stepIndex==2.)lateral.x=pitch*side;
    if(stepIndex==2.||stepIndex==3.)lateral.y=pitch;
    return vec3(lateral,2.*block+max(0.,stepIndex-4.)*pitch);
}
vec3 followOpening(float travel){
    float segment=floor(travel+.5);
    float offset=travel-segment;
    vec3 corner=openingNode(segment);
    vec3 previous=openingNode(segment-1.);
    vec3 next=openingNode(segment+1.);
    const float bend=.19;
    float blend=clamp(.5+.5*offset/bend,0.,1.);
    float after=max(0.,offset-bend)+bend*blend*blend;
    return corner+(corner-previous)*(offset-after)+(next-corner)*after;
}

void main(){
    vec2 uv = (gl_FragCoord.xy-.5*iResolution.xy)/iResolution.y;
  uv /= sceneZoom;
    float travel = mengerTravelRate*iTravel.x;
    float turn = fract(travel);
    // Accelerate down the straight, bank and look into the next opening.
    float phase = travel - .044*sin(6.2831853*turn);
    vec3 eye = flight(phase);

    vec3 target = flight(phase + lookAhead + .05*iBands.y);
    if(hasOption(1)){
        float fall=mod(iTravel.x*mengerFreefallRate,6.2831853);
        eye=vec3(.085*cos(fall),-mengerFreefallSpeed*iTravel.x,.085*sin(fall));
        target=eye+vec3(-.21*sin(fall),-1.,.21*cos(fall));
    }
    if(hasOption(2)){
        eye=followOpening(travel*2.2);
        target=followOpening(travel*2.2+.28+(lookAhead-.18));
    }
    if(hasOption(5)){
        float cycle=iTravel.y*.23,phase=fract(cycle);
        float depth=smoothstep(.10,.53,phase)*(1.-smoothstep(.59,.83,phase));
        float branch=floor(cycle)+smoothstep(.83,1.,phase);
        vec3 direction=normalize(target-eye);
        vec3 turn=vec3(cos(branch*2.13),0.,sin(branch*2.13));
        eye+=direction*depth*1.12+turn*depth*.36;
        target=eye+normalize(direction+turn*depth*.42);
        uv*=exp(-1.26*depth);
    }
    vec3 forward = normalize(target-eye+vec3(0.,0.,.0001));
    vec3 right = normalize(cross(vec3(.48,1.,-.68),forward));
    vec3 up = cross(forward,right);
    float roll = giro*(.22*sin(.55*iTravel.y)+.29*sin(6.2831853*phase));
    uv = mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*uv;
    bool tidal=hasOption(3), diagram=hasOption(4);
    // Keep the opening framed through a bass accent. The material reacts below.
    float lens = diagram?.66:.75;
    vec3 dir = normalize(right*uv.x+up*uv.y+forward*lens);
    float z = .04;
    float epsilon = .0002;
    float shadow = 0.;
    bool hit = false;
    float surfaceDistance = 0.;
    for(int i=0;i<76;++i){
        epsilon = max(.00012, .72*z/iResolution.y);
        float stepSize = stone(eye+dir*z,epsilon);
        if(stepSize<epsilon){hit=true;surfaceDistance=stepSize;break;}
        z += stepSize;
        shadow += 1.;
        if(z>mengerRayDistance) break;
    }
    vec3 mist = vec3(mengerMistR,mengerMistG,mengerMistB);
    if(tidal)mist=vec3(mengerTidalMistR,mengerTidalMistG,mengerTidalMistB);
    if(diagram)mist=vec3(mengerDiagramMistR,mengerDiagramMistG,mengerDiagramMistB);
    vec3 rgb = mist;
    if(hit){
        vec3 p = eye + dir*z;
        vec2 e = vec2(epsilon*1.4,0.);
        vec3 n = vec3(stone(p+e.xyy,epsilon),stone(p+e.yxy,epsilon),stone(p+e.yyx,epsilon))-surfaceDistance;
        n /= max(.000001,length(n));
        float occlusion = clamp(stone(p+.042*n,epsilon)/.042,.09,1.);
        float facing = max(0.,-dot(n,dir));
        // Reflected light travels between adjacent passages in world coordinates.
        float galleryLight = sin(dot(p,vec3(.75,1.15,.65))-.42*iTravel.x);
        vec3 light = normalize(vec3(.6+.22*galleryLight,.85,-.48-.16*galleryLight));
        float diffuse = .2+.8*max(0.,dot(n,light));
        float grazing = 1.-clamp(facing,0.,1.);
        float rim = grazing*grazing*grazing;
        vec3 seams = abs(fract(4.5*p)-.5)/4.5;
        // Cross-sections light in sequence toward the next portal.
        float seam = 1.-smoothstep(.001,.004+epsilon,min(seams.x,min(seams.y,seams.z)));
        float wave = .5+.5*cos(mengerPulseDistance*z-mengerPulseSpeed*iTravel.x),wave2=wave*wave;
        float pulse = wave2*wave2*wave;
        if(diagram){
            vec3 ink=mix(vec3(.04,.31,.70),vec3(.38,.84,1.),smoothstep(-.6,.6,n.y));
            rgb=mist+ink*(.058*diffuse+.25*rim+seam*(.28+.46*iBands.z)*(.52+pulse))*occlusion;
        }else{
            vec3 metal = mix(vec3(mengerColdMetalR,mengerColdMetalG,mengerColdMetalB),vec3(mengerWarmMetalR,mengerWarmMetalG,mengerWarmMetalB),smoothstep(-.55,.55,n.z+n.x*.62));
            if(tidal)metal=mix(vec3(.021,.16,.26),vec3(.16,.49,.31),smoothstep(-.55,.55,n.y+n.z*.62));
            metal *= vec3(1.+.42*iBands.x,1.+.22*iBands.y,1.+.45*iBands.z);
            rgb = metal*(diffuse+.32*facing)*occlusion*exp(-.022*shadow);
            rgb += vec3(.13,.65,.94)*rim*.35*occlusion;
            // Grazing reflections reveal the recessed side of each gallery.
            float bounce=(1.-occlusion)*(.35+.65*facing);
            rgb+=mix(mist,metal,.35)*bounce*(.09+.24*iBands.y)*(.38+.62*pulse);
            rgb += (tidal?vec3(.29,1.,.62):vec3(1.,.42,.11))*seam*(.09+.64*iBands.z)*(.45+pulse);
            // Elongated reflection of the gallery lights in brushed metal.
            vec3 reflected=reflect(dir,n);
            float offset=reflected.y-.38;
            float strip=exp(-65.*offset*offset);
            float sheen=strip*(.15+.85*rim)*occlusion;
            float edgeTint=seam*rim*occlusion;
            rgb+=mix(metal,vec3(.88,.95,1.),.38)*edgeTint*polimento*.32;
            rgb+=mix(metal,vec3(.78,.94,1.),.55)*sheen*polimento*(.52+.28*iBands.y);
        }
        rgb = mix(rgb,mist,1.-exp(-mengerFogDepth*z*z));
    }
    if(iLensHDR){
        float coc=hit&&!diagram?desfoque*clamp(1.6*(1.-foco/max(.01,z*dot(dir,forward))),-1.,1.):0.;
        color=vec4(max(rgb,vec3(0.)),coc);
        return;
    }
    color=vec4(sqrt(max(rgb,vec3(0.))),1.);
}
