#version 300 es
precision highp float;
uniform float planesRippleFreq; // @slider -160 320 0.1 74
uniform float planesRippleSpeed; // @slider -20 20 0.1 1.6
uniform float planesRippleTwist; // @slider -48 48 0.1 5
uniform float planesAngleAmp; // @slider -1.2 2 0.01 0.28
uniform float planesAngleSpeed; // @slider -6 6 0.01 0.44
uniform float planesFloorBase; // @slider -2.3 1.7 0.01 -0.39
uniform float planesFloorSlope; // @slider -1.2 1.2 0.01 0.085
uniform float planesFlexSpeed; // @slider -12 12 0.1 0.73
uniform float planesRippleProfile; // @slider 0.001 33.5 0.1 5
uniform float planesBars; // @slider 1 116 1 24
uniform float planesNearInkR; // @slider -1.5 2.5 0.01 0.1
uniform float planesNearInkG; // @slider -1.5 2.5 0.01 1
uniform float planesNearInkB; // @slider -1.5 2.5 0.01 0.76
uniform float planesFarInkR; // @slider -1.5 2.5 0.01 0.66
uniform float planesFarInkG; // @slider -1.5 2.5 0.01 0.21
uniform float planesFarInkB; // @slider -1.5 2.5 0.01 1
uniform float planesRippleInkR; // @slider -1.5 2.5 0.01 0.16
uniform float planesRippleInkG; // @slider -1.5 2.5 0.01 0.19
uniform float planesRippleInkB; // @slider -1.5 2.5 0.01 0.49
uniform float planesBackdropR; // @slider -1.5 2.5 0.01 0.004
uniform float planesBackdropG; // @slider -1.5 2.5 0.01 0.007
uniform float planesBackdropB; // @slider -1.5 2.5 0.01 0.022
// @element-color 226
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
// @optics shader-space-planes
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform sampler2D iAudio;
uniform float iTime;
uniform float relevo; // @slider 0 2 0.05 1
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float layerSpread; // @slider 0.2 1 0.01 0.62
uniform float layerShear; // @slider -1 1 0.01 0.24
out vec4 color;

float spectrum(float x){
    return textureLod(iAudio,vec2(clamp(x,0.,1.),.5),0.).r;
}
void main(){
    float px=1./iResolution.y;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
    vec3 light=vec3(planesBackdropR,planesBackdropG,planesBackdropB);
    if(hasOption(4)||hasOption(5)){
        float r=max(.001,length(p));
        float angle=atan(p.y,p.x+1e-7);
        float lane=hasOption(5)?angle/6.2831853+1.35*log(1.+5.*r):p.x*.68+.5;
        float note=spectrum(.001*exp2(9.8*fract(lane)));
        float ripple=r*planesRippleFreq-iTime*planesRippleSpeed;
        if(hasOption(5))ripple+=planesRippleTwist*angle+6.*log(1.+r);
        light+=vec3(planesRippleInkR,planesRippleInkG,planesRippleInkB)*pow(.5+.5*sin(ripple),planesRippleProfile)
            *(.09+note*.49)*smoothstep(.01,.13,r)*exp(-r*2.);
    }
    float width=max(px,.0016);
    for(int i=11;i>=0;i--){
        float depth=float(i)/11.;
        float scale=1.-.56*depth;
        vec2 plane=p;
        if(hasOption(3)){
            float angle=planesAngleAmp*sin(iTime*planesAngleSpeed+depth*4.1)+depth*.17;
            plane=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
        }
        float span=1.+.06*(1.-depth)*sin(iTime*.34+depth*3.);
        float x=(plane.x-layerShear*(depth-.5))/(scale*span);
        // The fill and glow both vanish past the edge of each plane.
        if(abs(x)>=.76)continue;
        float u=x*.66+.5;
        float barCount=floor(planesBars+.5);
        float mask=1.-smoothstep(.735,.76,abs(x));
        if(hasOption(2)){
            mask*=1.-smoothstep(.33,.46,abs(fract(u*barCount)-.5));
            if(mask<=0.)continue;
        }
        float sampleU=hasOption(2)?(floor(clamp(u,0.,.9999)*barCount)+.5)/barCount:clamp(u,0.,1.);
        float bin=(float(i)+sampleU)/12.;
        float a=spectrum(.001*exp2(9.8*bin));
        float flex=sin(x*5.8+depth*6.2-iTime*planesFlexSpeed);
        float floorY=planesFloorBase+layerSpread*depth+x*planesFloorSlope+.028*scale*flex;
        floorY+=.065*mix(iLook.y,iLook.w,depth);
        float lift=scale*(.03+.24*a*relevo+.012*flex);
        float d=plane.y-floorY-lift;
        vec3 tint=mix(vec3(planesNearInkR,planesNearInkG,planesNearInkB),vec3(planesFarInkR,planesFarInkG,planesFarInkB),depth);
        tint=elementColor(float(i),tint);
        // Shade from the moving crest towards the base in either direction.
        float inside=min(plane.y-floorY-min(lift,0.),max(lift,0.)-(plane.y-floorY));
        float fill=mask*smoothstep(-px,px,inside)*smoothstep(0.,px,abs(lift));
        float relief=exp(-12.*abs(d));
        light=mix(light,tint*(.05+.32*a)*relief,.78*fill);
        light+=tint.bgr*mask*relief*fill*(.042+.06*a)*(1.-depth);
        float lip=exp(-abs(d+sign(lift)*.006*scale)/width);
        light+=mask*tint.bgr*lip*fill*(.055+.17*iBands.z)*(1.-.65*depth);
        light+=mask*tint*(.44+a)*(exp(-abs(d)/width)+.22*exp(-65.*abs(d)));
    }
    color=vec4(iLensHDR?max(1.65*light,vec3(0.)):1.-exp(-1.65*light),1.);
}
