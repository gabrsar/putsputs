#version 300 es
precision highp float;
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
    vec3 light=vec3(.004,.007,.022);
    if(hasOption(4)||hasOption(5)){
        float r=max(.001,length(p));
        float angle=atan(p.y,p.x+1e-7);
        float lane=hasOption(5)?angle/6.2831853+1.35*log(1.+5.*r):p.x*.68+.5;
        float note=spectrum(.001*exp2(9.8*fract(lane)));
        float ripple=r*74.-iTime*1.6;
        if(hasOption(5))ripple+=5.*angle+6.*log(1.+r);
        light+=vec3(.16,.19,.49)*pow(.5+.5*sin(ripple),5.)
            *(.09+note*.49)*smoothstep(.01,.13,r)*exp(-r*2.);
    }
    float width=max(px,.0016);
    for(int i=11;i>=0;i--){
        float depth=float(i)/11.;
        float scale=1.-.56*depth;
        vec2 plane=p;
        if(hasOption(3)){
            float angle=.28*sin(iTime*.44+depth*4.1)+depth*.17;
            plane=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
        }
        float span=1.+.06*(1.-depth)*sin(iTime*.34+depth*3.);
        float x=(plane.x-layerShear*(depth-.5))/(scale*span);
        // The fill and glow both vanish past the edge of each plane.
        if(abs(x)>=.76)continue;
        float u=x*.66+.5;
        const float barCount=24.;
        float mask=1.-smoothstep(.735,.76,abs(x));
        if(hasOption(2)){
            mask*=1.-smoothstep(.33,.46,abs(fract(u*barCount)-.5));
            if(mask<=0.)continue;
        }
        float sampleU=hasOption(2)?(floor(clamp(u,0.,.9999)*barCount)+.5)/barCount:clamp(u,0.,1.);
        float bin=(float(i)+sampleU)/12.;
        float a=spectrum(.001*exp2(9.8*bin));
        float flex=sin(x*5.8+depth*6.2-iTime*.73);
        float floorY=-.39+layerSpread*depth+x*.085+.028*scale*flex;
        floorY+=.065*mix(iLook.y,iLook.w,depth);
        float lift=scale*(.03+.24*a*relevo+.012*flex);
        float d=plane.y-floorY-lift;
        vec3 tint=mix(vec3(.1,1.,.76),vec3(.66,.21,1.),depth);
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
