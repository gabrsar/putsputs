#version 300 es
// @optics shader-symbol-rain
uniform bool iLensHDR;
precision highp float;
uniform float glyphFocusCenter; // @slider -1.5 2.5 0.01 0.46
uniform float glyphFocusRate; // @slider -8 8 0.1 0.62831853
uniform float glyphEchoBase; // @slider -0.525 0.875 0.01 0.085
uniform float glyphEchoFade; // @slider -1.5 2.5 0.01 0.24
uniform float glyphColumnSplit; // @slider -3.2 3.2 0.01 0.43
uniform float glyphRoseR; // @slider -1.5 2.5 0.01 0.92
uniform float glyphRoseG; // @slider -1.5 2.5 0.01 0.075
uniform float glyphRoseB; // @slider -1.5 2.5 0.01 0.27
uniform float glyphIndigoR; // @slider -1.5 2.5 0.01 0.27
uniform float glyphIndigoG; // @slider -1.5 2.5 0.01 0.19
uniform float glyphIndigoB; // @slider -1.5 2.5 0.01 0.95
uniform float glyphBackdropR; // @slider -1.5 2.5 0.01 0.003
uniform float glyphBackdropG; // @slider -1.5 2.5 0.01 0.005
uniform float glyphBackdropB; // @slider -1.5 2.5 0.01 0.011
// @element-color 193
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform float Desfoque; // @slider 0 1 0.01 0.6
uniform sampler2D iSymbols;
uniform vec4 iRain[200]; // distance, intensity, depth, seed
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float Perspectiva; // @slider -0.22 0.22 0.01 0.08
uniform float Zoom; // @slider 1 1.3 0.01 1.08
uniform float Rastro; // @slider 0.2 1 0.01 0.92
uniform float Halo; // @slider 0 1.5 0.01 0.83
// @choices Glifos Emojis | Alfabeto | Hexadecimal | Binário
uniform float Glifos; // @slider 0 3 1 0
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float rainFocus; // @slider 0 0.45 0.01 0.36
out vec4 color;

vec3 seed(vec2 v){
    vec3 a=fract(v.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.xxy+a.yzz)*a.zyx);
}

// Atlas ranges are defined in createSymbolRain. Use the same set for
// the leading glyph and every echo, even when switching during a fall.
float pickGlyph(float group,float index){
    if(Glifos<.5)return 184.+floor(200.*index);
    if(Glifos>2.5)return 736.+floor(2.*index);
    if(Glifos>1.5){
        float digit=floor(16.*index);
        return digit<10.?736.+digit:384.+(digit-10.);
    }
    // Equal weight per writing system, regardless of alphabet size.
    if(group<.2){
        if(index<.75)return 384.+floor(52.*index/.75);
        return 436.+floor(44.*(index-.75)*4.);
    }
    if(group<.4)return 480.+floor(66.*index);
    if(group<.6)return 546.+floor(48.*index);
    if(group<.8)return 594.+floor(46.*index);
    return 640.+floor(96.*index);
}

vec3 rain(vec2 p,float id,float spacing,vec4 event,float focus){
    float back=p.y-1.+event.x;
    float depth=event.z;
    float trail=(1.48+1.15*event.y)*Rastro;
    if(back<0. || back>trail+1.1*spacing)return vec3(0.);
    // A fixed offset per hit, up to one lane in either direction.
    float offset=2.*fract(event.w)-1.;
    if(id==0.)offset=abs(offset);
    if(id==39.)offset=-abs(offset);
    float x=p.x-offset;
    // Reject neighbouring streaks before hashing or calculating the lens glow.
    if(abs(x)>.86)return vec3(0.);
    vec3 key=seed(vec2(id+13.7,event.w));
    float power=mix(.44,event.y,audioAmount);
    float size=mix(.98,.32,depth)*(.82+.18*key.x)*(.88+.12*power);
    float h=spacing*size;
    // p.y is 1 at the entry edge in every arrangement. Start the whole
    // head, including its glow, beyond that edge.
    back-=.56*h;
    if(back<-.5*h || back>trail+.5*h)return vec3(0.);
    // Keep a band of neighbouring depths sharp during the focus pull.
    float blur=Desfoque*smoothstep(.12,.72,abs(depth-focus));
    float gain=(.36+.94*power)*(1.-.46*depth)*(1.-.22*blur);
    float scatter=.20+.17*size;
    if(abs(x)>.49+scatter)return vec3(0.);
    vec3 opt=seed(vec2(id-8.5,event.w+4.17));
    vec3 tint=mix(vec3(glyphRoseR,glyphRoseG,glyphRoseB),vec3(glyphIndigoR,glyphIndigoG,glyphIndigoB),smoothstep(.19,.45,opt.z));
    tint=mix(tint,vec3(.05,.72,1.),smoothstep(.52,.8,opt.z));
    // event.w stays with the drop when older hits shift slots in the lane.
    tint=elementColor(id+40.*floor(4096.*fract(event.w)),tint);
    float z=back/h;
    float tail=max(back,0.)/trail;
    // Keep the luminous wake on the path already covered by the head.
    // Its narrow core, coloured fringes and soft edges decay at different rates.
    float wake=smoothstep(.06,.95,z)*(1.-smoothstep(.08,1.,tail));
    float width=(.09+.14*size)*sqrt(espessura)*(1.-.34*tail);
    // Spread the streak as the lens loses focus, conserving its brightness.
    float spread=1.+.82*blur;
    float u=x/(width*spread);
    float core=exp2(-2.7*u*u);
    float edge=abs(u)-1.03;
    float split=glyphColumnSplit*sin(8.*back+key.y*6.28);
    vec3 fringe=vec3(u+split,u-.27,u);
    vec3 halo=exp2(-1.18*fringe*fringe);
    vec3 light=tint*(.55*core+Halo*(.67*halo+.26*exp2(-16.*x*x)));
    light+=vec3(.14,.18,.23)*exp2(-28.*edge*edge)*(.45+.55*key.x)*(1.-blur);
    light*=wake*(.27+.25*power)/spread;
    // A soft lens glow and a short horizontal glint travel with the head.
    if(z<2.){
        float spot=exp2(-13.*x*x-2.8*z*z);
        float glint=exp2(-18.*x*x-190.*z*z);
        light+=Halo*tint*(.28*spot+.45*power*glint*(1.-blur));
    }
    // Slightly separate glyphs while keeping the wake continuous.
    float n=floor(z/1.2+.5);
    float row=n*1.2;
    if(abs(row-z)>.5 || row*h>trail || abs(x)>scatter+.5*size)
        return light*gain;
    // Each symbol keeps its own horizontal position as it falls. Reflect
    // at the one-lane limit instead of piling symbols up on the boundary.
    vec3 glyphSeed=seed(vec2(id+23.16,event.w+n*2.59));
    float center=offset+(n>0. ? (2.*glyphSeed.y-1.)*scatter : 0.);
    center=sign(center)*(1.-abs(1.-abs(center)));
    if(id==0.)center=abs(center);
    if(id==39.)center=-abs(center);
    vec2 q=vec2((p.x-center)/size,row-z);
    if(abs(q.x)<.5){
        float glyph=pickGlyph(glyphSeed.x,glyphSeed.z);
        // Use the atlas mip chain for a depth-dependent footprint. Keep
        // bilinear taps inside the glyph, including at the coarsest level.
        float pixel=128./(h*iResolution.y);
        float coc=(12.+6.*depth)*blur;
        float lod=clamp(.5*log2(pixel*pixel+coc*coc),0.,4.);
        float limit=.5-min(16.,2.*exp2(lod))/128.;
        vec2 uv=(vec2(mod(glyph,32.),floor(glyph/32.))+clamp(q,-limit,limit)+.5)/vec2(32.,24.);
        vec4 sampleInk=textureLod(iSymbols,uv,lod);
        float ink=sampleInk.a*(1.-smoothstep(.49-.12*blur,.5,max(abs(q.x),abs(q.y))));
        if(espessura!=1.)ink=pow(ink,1./espessura);
        vec3 wire=mix(tint,vec3(1.),n==0.?.84:.42);
        // Preserve facial detail while tinting the emoji to match its trail.
        if(glyph>=184. && glyph<384.){
            float luma=dot(sampleInk.rgb,vec3(.3,.59,.11));
            wire=mix(wire*luma,sampleInk.rgb,.58)*(.62+.22*min(n,1.));
            light*=1.-.94*ink*exp2(-n*.28);
        }
        float echo=n==0.?1.:(glyphEchoBase+.54*exp2(-n*glyphEchoFade))*(1.-smoothstep(.38,1.,row*h/trail));
        light+=wire*ink*echo*(1.15+power);
    }
    return light*gain;
}

void main(){
    // Perspective with a softer projection at the edges to retain the outer bands.
    vec2 screen=2.*gl_FragCoord.xy/iResolution.xy-1.;
    float lens=(1.+Perspectiva*screen.y)/Zoom;
    float x=screen.x*mix(lens,1.,abs(screen.x)*screen.x*screen.x);
    float col=20.*(1.+x);
    float spacing=min(.15,2.*iResolution.x/(40.*iResolution.y));
    vec2 p=vec2(fract(col)-.5,(screen.y-Perspectiva)/(1.-Perspectiva*screen.y));
    vec3 c=vec3(glyphBackdropR,glyphBackdropG,glyphBackdropB);
    // The shared visual clock already follows tempo and the speed control.
    float focus=glyphFocusCenter-rainFocus*cos(glyphFocusRate*iTime);
    int lane=int(col);
    spacing*=(1.+.04*audioAmount*iLook.y)*Zoom;
    // Draw across lane boundaries, keeping the direction of the source lane.
    for(int source=max(0,lane-1);source<=min(39,lane+1);source++){
        vec2 local=vec2(p.x+float(lane-source),p.y);
        for(int i=0;i<5;i++){
            vec4 event=iRain[source*5+i];
            if(event.y==0.)break;
            vec3 drop=rain(local,float(source),spacing,event,focus);
            c=max(c,drop)+.13*min(c,drop);
        }
    }
    c*=vec3(2.1,1.96,1.8)*(1.+audioAmount*(.09*iLook.z+.15*iLook.w));
    float peak=max(c.r,max(c.g,c.b));
    float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.04,.85,peak);
    if(!dynamicColors())c=mix(c,iPulseTint.rgb*peak,tintWeight);
    // Keep highlights in scene units until the HDR pass composites the glow.
    color=vec4(iLensHDR?c:1.-exp(-c),1.);
}
