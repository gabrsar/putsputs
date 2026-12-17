// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// Original PutsPuts preset. Music carries the eye through the Julia filaments.
if(!s.milkdropPreset){
 const disabled=()=>Array.from({length:4},()=>({baseVals:{enabled:0}}));
 s.milkdropPreset={
  shapes:disabled(),waves:disabled(),
  baseVals:{decay:.956,gammaadj:1.12,wave_a:0,mv_a:0,warp:0,zoom:1,rot:0},
  init_eqs_str:'a.journey=0;a.amber=0;a.cyan=0;',
  frame_eqs_str:`
    var dt=1/Math.max(12,a.fps);
    a.amber+=(Math.min(2,a.bass_att)-a.amber)*dt*4;
    a.cyan+=(Math.min(2,a.treb_att)-a.cyan)*dt*5;
    a.journey+=dt*(.16+.35*a.amber+.16*Math.min(2,a.mid_att));
    a.q1=a.journey;
    a.q2=a.amber;
    a.q3=a.cyan;
    a.q4=Math.min(1,Math.max(0,a.bass-a.bass_att));
  `,
  pixel_eqs_str:'',
  warp:`shader_body {
    vec2 p=(uv-.5)*aspect.xy;
    float turn=.16*q1;
    float ca=cos(turn),sa=sin(turn);
    float magnify=exp(2.8*(.5-.5*cos(q1*.32)));
    vec2 z=mat2(ca,sa,-sa,ca)*p*2.68/magnify;
    z+=vec2(.1,.5)*(1.-1./magnify);
    vec2 c=vec2(-.745,.113);
    float trap=10.;
    float filament=10.;
    float layers=0.;
    for(int i=0;i<36;i++){
      z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
      float radius2=dot(z,z);
      trap=min(trap,abs(radius2-.36));
      filament=min(filament,abs(z.x+.37*z.y));
      layers+=1.;
      if(radius2>28.)break;
    }
    float phase=.16*layers+.34*q1;
    vec3 tint=.54+.44*cos(vec3(.24,2.28,4.32)+phase);
    vec3 pigment=tint*(.13+.28*q2)*exp(-18.*trap);
    pigment+=vec3(.12,.7,1.)*(.2+.34*q3)*exp(-68.*filament);
    pigment+=vec3(1.,.52,.13)*(.39+.64*q4)*exp(-165.*trap);
    vec2 pos=.5+(uv-.5)*.994;
    vec3 memory=texture(sampler_main,pos).rgb;
    ret=mix(memory,pigment,.16+.14*q4);
  }`,
  comp:`shader_body {
    vec3 ink=texture(sampler_main,uv).rgb;
    vec3 haze=texture(sampler_blur1,uv).rgb*scale1+bias1;
    ret=1.-exp(-1.9*ink-.36*haze);
  }`
 };
}
MilkDrop.draw(p,a,s,s.milkdropPreset);
