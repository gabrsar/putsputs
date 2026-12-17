#version 300 es
precision highp float;
uniform vec4 iLook;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform sampler2D iAudio;
uniform float iTime;
uniform float relevo; // @slider 0 2 0.05 1
out vec4 color;

float spectrum(float x){
    return textureLod(iAudio,vec2(clamp(x,0.,1.),.5),0.).r;
}
void main(){
    float px=1./iResolution.y;
    vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
    vec3 light=vec3(.004,.007,.022);
    for(int i=11;i>=0;i--){
        float depth=float(i)/11.;
        float scale=1.-.56*depth;
        float x=(p.x-.24*(depth-.5))/scale;
        float u=x*.66+.5;
        float bin=(float(i)+clamp(u,0.,1.))/12.;
        float a=spectrum(.001*exp2(9.8*bin));
        float floorY=-.39+.62*depth+x*.085;
        if(iLook.x==1.) floorY+=.28*x*x;
        if(iLook.x==2.) floorY+=.08*sin(x*10.+depth*5.);
        if(iLook.x==3.) floorY-=.31*abs(x)-.1;
        if(iLook.x==4.) floorY+=.18*abs(sin(6.*x))-.07;
        floorY+=.065*mix(iLook.y,iLook.w,depth);
        float d=p.y-floorY-scale*(.03+.24*a*relevo);
        float mask=1.-smoothstep(.735,.76,abs(x));
        vec3 tint=mix(vec3(.1,1.,.76),vec3(.66,.21,1.),depth);
        float width=max(px,.0016);
        float fill=mask*step(0.,p.y-floorY)*step(d,0.);
        light=mix(light,tint*(.05+.32*a)*exp(12.*min(d,0.)),.78*fill);
        light+=mask*tint*(.44+a)*(exp(-abs(d)/width)+.22*exp(-65.*abs(d)));
    }
    color=vec4(1.-exp(-1.65*light),1.);
}
