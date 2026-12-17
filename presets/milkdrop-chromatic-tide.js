// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// Maré cromática · PutsPuts
if(!s.milkdropPreset){
  const empty=()=>({baseVals:{enabled:0},init_eqs_str:'',frame_eqs_str:'',point_eqs_str:''});
  s.milkdropPreset={
    baseVals:{rating:5,gammaadj:1,decay:1,zoom:1,warp:0,wave_a:0,mv_a:0,ob_a:0,ib_a:0,wrap:0},
    waves:Array.from({length:4},empty),
    shapes:Array.from({length:4},empty),
    init_eqs_str:'a.phase=0;a.lowpass=0;a.hues=0;a.sheen=0;',
    frame_eqs_str:`
      var dt=1/Math.max(10,a.fps);
      a.lowpass+=(Math.min(1,a.bass_att*.58)-a.lowpass)*(1-Math.exp(-dt*3));
      a.hues+=(Math.min(1,a.mid_att*.55)-a.hues)*(1-Math.exp(-dt*2.4));
      a.sheen+=(Math.min(1,a.treb_att*.6)-a.sheen)*(1-Math.exp(-dt*5));
      a.phase+=dt*(.19+.19*a.lowpass);
      a.q1=a.phase;a.q2=a.hues;a.q3=a.sheen;a.q4=dt;
    `,
    pixel_eqs_str:'',
    warp:`shader_body {
      vec2 p=(uv-.5)*2.*aspect.xy;
      float river=p.y+.32*sin(2.2*p.x+q1)+.13*sin(3.15*p.x-p.y*2.4-q1*.83);
      river+=.08*sin(3.6*p.x+5.1*p.y+q1);
      float fold=river*5.2+.24*sin(p.x*6.-river*5.+q1);
      float edge=fract(fold+.5)-.5;
      float band=floor(fold+.5)+smoothstep(-.095,.095,edge)-1.;
      vec3 cold=mix(vec3(.05,.035,.27),vec3(.09,.64,.89),.5+.46*cos(band*1.06+q1));
      vec3 hot=mix(vec3(.45,.025,.16),vec3(1.,.53,.14),.5+.5*sin(band*.83+q1));
      vec3 paint=mix(cold,hot,smoothstep(-.53,.64,river+.15*(q2-.5)));
      float fiber=sin(river*134.+2.*sin(11.*p.x+q1));
      float rim=exp(-abs(edge)*23.)*(.1+.34*q3);
      vec3 ink=paint*(.85+.043*fiber)+rim*vec3(1.,.83,.69);
      vec2 flow=vec2(.033+.027*cos(5.*river+q1),.016*sin(3.*p.x-q1));
      vec3 trail=texture(sampler_main,clamp(uv-flow*q4,vec2(.001),vec2(.999))).rgb;
      ret=mix(ink,trail,exp(-q4*8.));
    }`,
    comp:`shader_body {
      vec3 pigment=texture(sampler_main,uv).rgb;
      ret=pigment*(1.15-.17* pigment);
    }`
  };
}
MilkDrop.draw(p,a,s,s.milkdropPreset);
