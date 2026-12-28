// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'nadir',
  scale: a.shaderScale,
  count: 3,
  start: 3.1,
  update(v, m) {
    if (!m.planes) {
      m.planes = [];
      m.axis = .22;
      m.balance = .22;
      m.speed = .035;
      m.satellite = -.12;
      m.light = 0;
      m.sweep = .18;
    }
    if (v.dt > 0) {
      const travel = v.step;
      // A smaller body keeps its own angular momentum when the main mass settles.
      m.balance += (v.low - m.balance) * (1 - Math.exp(-travel * .63));
      m.speed += ((.032 + .145 * m.balance) * Math.cos(v.t * .19) - m.speed) *
        (1 - Math.exp(-travel * .7));
      m.axis += m.speed * travel;
      m.satellite += (m.axis - m.satellite) * (1 - Math.exp(-travel * .29));
      m.light *= Math.exp(-travel * 2.8);
      m.sweep += travel * (.12 + .07 * v.mid) * (1 - .9 * m.light);
      for (const plane of m.planes) plane.distance += travel * .31;
      if (!v.quiet && v.strikes[0]) {
        m.planes.unshift({ distance: 0, relief: .24 + .46 * v.low + .30 * v.center });
        m.planes.length = Math.min(6, m.planes.length);
        m.light = Math.max(m.light, .44 + .56 * v.low);
      }
    }
    v.u1.set([m.axis, m.satellite, m.light, m.sweep]);
    for (let i = 0; i < 6; i++) {
      const distance = m.planes[i]?.distance ?? 12;
      (i < 4 ? v.u2 : v.u3)[i % 4] = distance;
      if (i < 4) v.u4[i] = m.planes[i]?.relief ?? .40;
      else v.u3[i - 2] = m.planes[i]?.relief ?? .40;
    }
  },
  build: ({pts}) => [pts(`
    float u=x*TAU, v=pow(y,.72), leaf=floor(k*5.);
    float beacon=step(.9958,w);
    // Sediment collects at terrace lips instead of uniformly filling the cloud.
    float ridge=step(.63,w)*(1.-beacon);
    float spine=step(.81,w)*(1.-beacon);
    float survey=floor(v*12.)+.5;
    v=mix(v,(survey+.12*(z-.5))/12.,ridge*.95);
    if(spine>.5){
      // Three torn ridgelines run through the otherwise translucent mineral.
      float terrace=floor(y*3.);
      v=.23+.235*terrace+.047*sin(u*3.+terrace*1.71)+.017*(z-.5);
      leaf=1.+2.*step(.67,k);
    }
    if(beacon>.5){
      u=1.10+.026*(x-.5)+.019*step(.69,z);
      v=.20+.061*y+.082*step(.69,z);
      leaf=2.;
      z=.50+.09*z;
    }
    float angle=u+.1*sin(4.*u+.28*t)+.025*leaf;
    float time=t*.17;
    float g=fbm(4.*vec2(cos(u),sin(u))+vec2(v*2.+time,v*.4));
    float grit=fbm(vec2(12.*v-1.1*time,13.*sin(u*2.+.45*time))+.14*leaf);
    float cliff=smoothstep(.19,.76,g+.15*sin(u*4.+time));
    float d=.17+.22*g+.08*cos(u*5.-time)+v*(.35+cliff*.82)+.04*leaf;
    d+=(grit-.5)*(.13+.5*v)+.16*pow(z,12.)*w*(1.-spine);
    d+=.025*a.x*(1.-v)*sin(u*7.+1.1*t);
    angle+=v*.84+.36*grit+.23*sin(3.*angle+.5*time);
    float pleat=sin(u*3.+time+.64*sin(u*2.)+v*(1.5+.95*cliff));
    float fault=.065*sin(leaf*1.27+u*2.9+.58*time);
    vec3 mass=vec3(d*cos(angle),d*sin(angle),.215*leaf+pleat*.49+g*.39-.68+z*.034+fault);
    // The missing wedge and its tiny lit tip revolve with the same sheet.
    float wedge=abs(atan(sin(u-1.10),cos(u-1.10)));
    float broken=smoothstep(.049,.145,wedge+(.018+.053*a.z)*sin(v*31.+leaf));
    float needle=beacon*(.74+.26*y);
    float searchlight=G(7.*(v-fract(u1.w+leaf*.075)));
    float section=u1.z*G((v-.49)*23.);
    float caustic=pow(sat(.52+.58*sin(angle*3.+time*1.75+v*2.))*cliff,3.);
    float stair=.24+.76*pow(.5+.5*cos((grit+g)*54.),5.);
    vec3 stone=mix(vec3(.16,.36,.43),vec3(1.,.91,.72),g);
    float grain=(.2+.8*z)*(.68+.5*a.y);
    vec3 surface=stone*(.024+caustic*3.5+searchlight*.55+grit*.39)*stair*.49*grain;
    surface+=vec3(.05,.65,.55)*(.29+searchlight)*step(k,.036);
    surface+=vec3(.18,.68,.52)*section*(.24+.76*grit)*(.48+.52*cos(u));
    float lip=pow(.5+.5*cos(v*TAU*12.+.63*sin(u*4.+.31*leaf)),7.);
    float slope=sat(.49+.56*cos(angle-.94+fault)*cos(u*3.+time+v));
    float seam=G((v-.64-.13*sin(u*3.+time))*22.);
    vec3 quartz=mix(vec3(.02,.19,.24),vec3(.88,.94,.73),slope);
    surface=surface*(.28+.92*slope)+quartz*(.24*lip+.42*seam)*grain*(.22+.78*cliff);
    surface*=.57+.43*smoothstep(-.38,.60,mass.z);
    float outcrop=.12+.88*smoothstep(-.25,.85,cos(u*2.6+leaf*.52+.32*time)+.27*pleat);
    vec3 mica=mix(vec3(.075,.39,.43),vec3(.91,.90,.68),slope*slope);
    surface+=spine*mica*(.52+1.42*slope)*outcrop*(.34+.66*z);
    surface=surface*broken+vec3(2.7,1.22,.11)*needle;
    if (modes.x>.0001) {
      vec3 main=mass;
      main.yz=rot(.61+.23*sin(time)+u1.x*.39)*main.yz;
      main.xy=rot(-.12*t+.12*sin(t*.52)+u1.x)*main.xy;
      main.x*=1.32;
      p=main*modes.x;
      c=surface*modes.x;
    } else { p=vec3(0.); c=vec3(0.); }
    if (modes.y>.0001) {
      float small=step(.69,k)*(1.-beacon);
      float bank=mix(u1.x*1.9+.43*sin(.32*t),-u1.y*2.1-.6*sin(.27*t-.8),small);
      vec3 slab=vec3((u/TAU-.5)*3.5,(grit-.5)*.15+(v-.52)*.30+.15*sin(u*1.3+time),.38*leaf-.7+z*.065);
      slab.y+=.19*sin(2.3*slab.x+v*3.)*(.3+.7*v);
      slab.yz=rot(.41+small*.19)*slab.yz;
      slab.xy=rot(bank-.22)*slab.xy*mix(1.,.68,small);
      slab.xy+=mix(vec2(-.11,.22),vec2(.28,-.40),small);
      slab.x*=mix(.68,1.,smoothstep(.48,1.18,res.x/res.y));
      p+=modes.y*slab;
      vec3 mineral=mix(vec3(.16,.67,.69),vec3(1.,.36,.10),small);
      float blade=.14+.86*pow(abs(cos((v+grit*.06)*25.)),7.);
      float rim=G((v-.92)*13.)+.44*G((v-.1)*10.);
      vec3 lamina=mineral*(.08+rim*.9+blade*(.21+searchlight*.62)+section)*grain;
      lamina*=.45+.55*smoothstep(-.60,.74,slab.z);
      lamina+=mineral*(rim*.32*ridge+spine*(.20+.56*smoothstep(-.28,.59,slab.z))*outcrop);
      c+=modes.y*(lamina*broken+vec3(2.8,1.35,.15)*needle);
    }
    if (modes.z>.0001) {
      int band=int(min(5.,floor(k*6.))*(1.-beacon));
      float age=band<4 ? u2[band] : u3[band-4];
      float relief=band<4 ? u4[band] : u3[band-2];
      float survival=1.-smoothstep(1.55,2.7,age);
      float used=step(.18,w)*(1.-beacon)*step(age,11.5);
      float level=mix(-.39+.035*sin(3.*u+time),-.29+age*.97,used);
      float radius=.25+v*(.61+.12*relief+.16*cos(u*3.+.35*time)+.06*cos(u*5.+relief*2.))+.045*(grit-.5);
      vec3 strata=vec3(radius*cos(u)*1.45,level+(.047+.085*(1.-used))*sin(u*2.+v*2.+time)+.04*(z-.5),radius*sin(u));
      strata.y+=.095*used*relief*cos(u*2.+age*1.46);
      strata.yz=rot(.12+.34*sin(t*.22+u1.x))*strata.yz;
      strata.xy=rot(-.13+u1.y*.47)*strata.xy;
      // Turn the basin towards a portrait screen so its curved ends stay in frame.
      float portrait=1.-smoothstep(.58,1.18,res.x/res.y);
      strata.xy=rot(1.23*portrait)*strata.xy*(1.-.27*portrait);
      strata.x-=.017*portrait;
      p+=strata*modes.z;
      vec3 ink=mix(vec3(.08,.26,.43),mix(vec3(.08,.65,.76),vec3(1.,.59,.20),exp(-age*2.7)),used);
      float rings=.17+.83*pow(.5+.5*cos((v+.09*grit)*37.),6.);
      float terrace=.12+.88*smoothstep(.48,.73,v);
      float stratum=(.07+rings*.39+G((v-.93)*22.)*1.31)*(.22+.78*z)*terrace;
      float forward=.40+.60*smoothstep(-.83,.40,strata.z);
      stratum+=spine*.23*G((v-.72)*5.)*(.31+.69*forward);
      c+=modes.z*(ink*stratum*(.3+.7*used)*mix(1.,survival,used)*broken*forward*(1.-.34*portrait)+vec3(2.5,1.12,.13)*needle);
    }
    size=1.45+z;
    if(w>.996 && beacon<.5){size=3.2;c*=3.6;}
  `), 385000, .38]
});
