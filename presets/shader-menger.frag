#version 300 es
precision highp float;
uniform vec4 iLook;
uniform vec3 iResolution;
uniform vec2 iTravel;
uniform vec3 iBands;
uniform float abertura; // @slider 0.22 0.44 0.01 0.32
uniform float giro; // @slider 0 1.5 0.05 1
out vec4 color;

// A continuous central shaft runs through repeated Menger cells.
float stone(vec3 p, float footprint) {
    float distanceToWall = -1.;
    float cell = 1.;
    for (int level=0; level<5; ++level) {
        vec3 v = abs(mod(p + cell, 2.*cell) - cell);
        float middle = max(min(v.x,v.y),min(max(v.x,v.y),v.z));
        float opening=abertura+.044*iLook.y+.022*iLook.z;
        float cut = cell*opening - middle;
        distanceToWall = max(distanceToWall,cut);
        cell /= 3.;
        if (cell < footprint*1.5) break;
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

void main(){
    vec2 uv = (gl_FragCoord.xy-.5*iResolution.xy)/iResolution.y;
    float travel = .23*iTravel.x;
    float turn = fract(travel);
    // Accelerate down the straight, bank and look into the next opening.
    float phase = travel - .044*sin(6.2831853*turn);
    vec3 eye = flight(phase);
    if(iLook.x==1.) uv.y*=.68;
    if(iLook.x==2.) uv*=1.+.85*dot(uv,uv);
    if(iLook.x==3.) uv.x*=.56;
    if(iLook.x==4.) uv=vec2(uv.x-uv.y,uv.x+uv.y)*.7071;
    vec3 target = flight(phase + .18 + .05*iBands.y);
    vec3 forward = normalize(target-eye);
    vec3 right = normalize(cross(vec3(.48,1.,-.68),forward));
    vec3 up = cross(forward,right);
    float roll = giro*(.22*sin(.55*iTravel.y)+.29*sin(6.2831853*phase));
    uv = mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*uv;
    float lens = .78-.105*iBands.x-.06*iLook.y;
    vec3 dir = normalize(right*uv.x+up*uv.y+forward*lens);
    float z = .04;
    float epsilon = .0002;
    float shadow = 0.;
    bool hit = false;
    for(int i=0;i<76;++i){
        epsilon = max(.00012, .72*z/iResolution.y);
        float stepSize = stone(eye+dir*z,epsilon);
        if(stepSize<epsilon){hit=true;break;}
        z += stepSize;
        shadow += 1.;
        if(z>6.) break;
    }
    vec3 mist = vec3(.02,.105,.18);
    vec3 rgb = mist;
    if(hit){
        vec3 p = eye + dir*z;
        vec2 e = vec2(epsilon*1.4,0.);
        float d = stone(p,epsilon);
        vec3 n = vec3(stone(p+e.xyy,epsilon),stone(p+e.yxy,epsilon),stone(p+e.yyx,epsilon))-d;
        n /= max(.000001,length(n));
        float occlusion = clamp(stone(p+.042*n,epsilon)/.042,.09,1.);
        float facing = max(0.,-dot(n,dir));
        vec3 light = normalize(vec3(.6,.85,-.48));
        float diffuse = .2+.8*max(0.,dot(n,light));
        vec3 metal = mix(vec3(.12,.42,.52),vec3(.82,.46,.19),smoothstep(-.55,.55,n.z+n.x*.62));
        float rim = pow(1.-clamp(facing,0.,1.),3.);
        vec3 seams = abs(fract(4.5*p)-.5)/4.5;
        // Cross-sections light in sequence toward the next portal.
        float seam = 1.-smoothstep(.001,.004+epsilon,min(seams.x,min(seams.y,seams.z)));
        float pulse = pow(.5+.5*cos(8.*z-5.*iTravel.x),5.);
        metal *= vec3(1.+.42*iBands.x,1.+.22*iBands.y,1.+.45*iBands.z);
        rgb = metal*(diffuse+.32*facing)*occlusion*exp(-.022*shadow);
        rgb += vec3(.13,.65,.94)*rim*.35*occlusion;
        rgb += vec3(1.,.42,.11)*seam*(.09+.64*iBands.z)*(.45+pulse);
        rgb = mix(rgb,mist,1.-exp(-.6*z*z));
    }
    color=vec4(sqrt(max(rgb,vec3(0.))),1.);
}
