// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'avesso',
  scale: a.shaderScale,
  count: 3,
  start: 3.7,
  update(v, m) {
    if (!m.scars) {
      m.scars = [];
      m.body = .72;
      m.imprint = .44;
      m.sustain = .22;
      m.displacement = 0;
      m.velocity = 0;
    }
    if (v.dt > 0) {
      m.sustain += (v.mid - m.sustain) * (1 - Math.exp(-v.dt * 1.23));
      const dt = v.step;
      m.body += dt * (v.quiet ? 0 : .57 + .18 * v.low);
      m.imprint += (m.body - m.imprint) * (1 - Math.exp(-dt * 1.35));
      m.velocity = (m.velocity - dt * 2.45 * m.displacement) * Math.exp(-dt * 1.9);
      m.displacement += dt * m.velocity;
      for (const scar of m.scars) scar.age += dt;
      if (!v.quiet && (v.strikes[1] || v.attack)) {
        const tension = Math.min(1, Math.max(0, v.mid - m.sustain) * 2.65 + .46 * v.hit);
        if (tension > .21) {
          const direction = v.pan < -.14 ? -1 : v.pan > .14 ? 1 : (v.random() < .5 ? -1 : 1);
          m.velocity = Math.max(-.48, Math.min(.48, m.velocity + direction * tension * .45));
          m.scars.unshift({
            origin: (v.random() - .5) * .81,
            pull: tension * direction * (v.calm ? .48 : 1),
            age: 0,
            fibre: .18 + .82 * v.center
          });
          m.scars.length = Math.min(m.scars.length, 3);
        }
      }
    }
    v.u1.set([m.body, m.imprint, m.displacement, v.low]);
    for (let i = 0; i < 3; i++) {
      const scar = m.scars[i];
      const u = i === 0 ? v.u2 : i === 1 ? v.u3 : v.u4;
      if (scar) u.set([scar.origin, scar.pull, scar.age, scar.fibre]);
      else u.set([0, 0, 12, .5]);
    }
  },
  build: ({full}) => [full(`
    float body(vec2 q, float phase){
      float ang=atan(q.y,q.x);
      float turn=phase+.36*sin(phase*1.24);
      return length(q*vec2(.81,1.))-.51-.16*sin(3.*ang-turn)
             -.044*cos(7.*ang-1.57*phase)-.022*u1.w;
    }
    vec2 mark(vec2 q,vec4 scar){
      float diagonal=q.y+.34*q.x;
      float life=exp(-scar.z*1.43)*(1.-exp(-scar.z*19.));
      float ridge=G((diagonal-scar.x-.10*min(scar.z,2.)*sign(scar.y))*11.);
      return vec2(scar.y,abs(scar.y)*(.42+.58*scar.w))*life*ridge;
    }
    // Each impression is tied to its own origin, including during the next attack.
    float reveal(vec2 p,vec4 scar){
      float dt=scar.z;
      float along=sign(scar.y)*p.x;
      float pass=smoothstep(-.34,.16,dt*4.8-.85-along);
      float d=p.y+.34*p.x-scar.x-.029*sin(7.*p.x+9.*scar.x);
      float exposure=smoothstep(0.,.11,dt)*exp(-.96*dt);
      return pass*G(d*(10.8-3.6*min(dt,1.)))*exposure*min(1.,abs(scar.y)*1.62);
    }
    vec3 scene(vec2 p) {
      p=rot(-.25)*p*.91*mix(1.27,1.,smoothstep(.55,1.12,res.x/res.y));
      float paper=fbm(p*7.7+.42);
      vec2 q=p+vec2(0.,.042*(paper-.5));
      float diagonal=q.y+.34*q.x;
      float fibres=noise(vec2(2.6*q.x-.30*t,diagonal*183.));
      float row=noise(vec2(.74*q.x,diagonal*285.+4.));
      vec2 tear=mark(q,u2)+mark(q,u3)+mark(q,u4);
      float gesture=.28*sin(.73*u1.x)+.10*sin(1.83*u1.x);
      float earlier=.28*sin(.73*u1.y)+.10*sin(1.83*u1.y);
      float slice=.34*sin(u1.x*.98);
      float baseline=G((diagonal-slice)*6.);
      vec2 axis=normalize(vec2(1.,-.34));
      vec2 source=q-axis*(gesture*.47+u1.z*.45);
      float slip=(fibres-.42)*(.035*baseline+tear.y*.41);
      float live=body(source-axis*slip,u1.x);
      vec2 past=q-axis*(earlier*.44+.043);
      float lag=body(past+vec2(.07,-.052),u1.y);
      float skin=solid(live);
      float eclipse=solid(lag);
      float crust=.5+.5*cos(lag*187.+paper*10.);
      crust*=crust*crust;
      // Directional relief: one lip catches the light while the opposite wall keeps a contact shadow.
      vec2 gradient=normalize(vec2(dFdx(lag),dFdy(lag))+vec2(.000001));
      vec2 liveNormal=normalize(vec2(dFdx(live),dFdy(live))+vec2(.000001));
      float exposure=dot(gradient,vec2(-.64,.77));
      float glint=sat(.42+.62*exposure);
      float edgeLight=sat(.40+.68*dot(liveNormal,vec2(-.64,.77)));
      float wall=G((lag+.025)*26.);
      float lip=G((live+.017)*52.);
      float closeShadow=G((lag-.047)*18.)*(.30+.65*(1.-glint));
      float satinWave=.5+.5*sin(12.*lag+6.*q.y+3.9*paper+.22*sin(u1.x*.67));
      float pleat=pow(satinWave,3.);
      float weft=.49+.39*row+.12*noise(q*139.);
      vec3 chalk=mix(vec3(.54,.30,.095),vec3(.97,.94,.72),.24+.66*edgeLight)*weft;
      vec3 cobalt=vec3(.135,.24,.94);
      vec3 slate=vec3(.014,.020,.024)*(.50+paper);
      vec3 c=vec3(0.);
      if(modes.x>.0001){
        vec3 pigment=(slate+vec3(.018,.026,.029)*G((lag-.01)*3.))*(1.-closeShadow);
        pigment+=vec3(.09,.145,.21)*G((lag-.019)*30.)*glint;
        pigment=mix(pigment,vec3(.0015,.002,.006),eclipse);
        pigment+=chalk*skin*(1.-eclipse)*(.50+.53*paper+.31*pleat);
        float carved=(.28+.72*crust)*G((lag+.11)*10.);
        pigment+=eclipse*carved*mix(vec3(.004,.013,.034),vec3(.022,.031,.090),glint);
        pigment+=eclipse*wall*(vec3(.019,.026,.082)+vec3(.13,.17,.36)*glint)*(.40+.60*crust);
        pigment+=vec3(.13,.19,.21)*lip*skin*edgeLight;
        pigment+=(1.-skin)*eclipse*cobalt*(.034+.19*crust);
        pigment+=cobalt*crust*eclipse*.056+vec3(.47,.50,.40)*G(live*150.)*(.35+fibres);
        pigment+=vec3(.44,.50,1.)*G(lag*108.)*(.14+.64*glint);
        pigment+=vec3(.63,.67,.52)*smoothstep(.44,.87,fibres)*G(live*8.)*(baseline*.5+tear.y);
        c+=modes.x*pigment;
      }
      if(modes.y>.0001){
        // Trace each thread backwards to its own attachment on the old skin.
        float pull=.38*sin(u1.x*1.43)+u2.y*exp(-u2.z*.96)+.37*u3.y*exp(-u3.z);
        float side=tanh(4.*pull);
        float loose=smoothstep(-.19,.90,q.x*side);
        float sag=loose*loose*(.105+.074*sin(4.8*q.x-u1.x*1.7))*(.56+.44*abs(side));
        vec2 cloth=q-vec2(0.,sag);
        float yarn=cloth.y+.34*cloth.x;
        float warpRow=noise(vec2(.77*cloth.x,249.*yarn+4.));
        float warpFibre=noise(vec2(2.*cloth.x-.19*t,177.*yarn));
        vec2 load=mark(cloth,u2)+mark(cloth,u3)+mark(cloth,u4);
        float hinge=G((yarn-slice)*6.);
        float tension=clamp(load.x*1.91+.66*sin(u1.x*1.43)*hinge,-1.,1.);
        float extension=tension*(.15+1.13*warpRow)*(.54+.46*warpFibre);
        float root=body(source-vec2(0.,sag)-axis*extension+vec2(0.,.12*extension*extension),u1.x-.10);
        float filament=solid(root)*smoothstep(.26,.83,warpRow)*(.23+.77*warpFibre);
        float opened=min(.98,abs(tension)*1.86+hinge*.30);
        float connected=skin*(1.-opened)+filament*opened*.76;
        float grainline=live*51.+3.7*paper+1.8*sin(3.*diagonal);
        float relief=pow(.5+.5*cos(grainline),6.);
        float rolled=smoothstep(-.1,.86,sin(grainline))*G((live+.047)*10.);
        float faceLight=.27+.57*edgeLight+.47*pleat;
        float weavePhase=(diagonal+.045*sin(5.*q.x))*128.;
        float warp=.49+.51*cos(weavePhase)*cos(q.x*86.+10.*diagonal);
        vec3 patina=mix(vec3(.20,.036,.016),vec3(.72,.22,.045),warp*(.47+.53*edgeLight));
        vec3 satin=mix(patina,vec3(.98,.48,.15),.13+.55*weft*faceLight);
        vec3 textile=slate*.41+vec3(.036,.015,.015)*G(lag*5.);
        textile*=1.-closeShadow;
        textile+=connected*satin*(.14+.33*relief+.37*faceLight+.22*rolled);
        textile+=connected*vec3(.68,.45,.19)*(.24*pleat+.57*lip)*edgeLight*(.64+.36*weft);
        textile+=vec3(.99,.69,.35)*filament*opened*(.40+.69*G(root*8.));
        textile+=vec3(.99,.81,.51)*G(live*139.)*(1.-.74*opened)*(.13+.87*edgeLight);
        textile+=cobalt*(.22*G(lag*89.)+.15*(1.-skin)*eclipse*crust);
        c+=modes.y*textile;
      }
      if(modes.z>.0001){
        // A slowly engraved relief lives inside the shadow. Each tear opens it locally.
        float bend=.31*sin(q.x*4.8+.32*u1.y)+.14*sin(q.y*3.5-.20*u1.y);
        float island=.34*sin(3.5*q.y-2.5*q.x+.46*u1.y)+.19*cos(3.2*q.x+3.6*q.y);
        float contour=diagonal+.75*bend+.24*island+.10*sin(bend*7.+q.y*8.)+.027*(paper-.5);
        float lines=pow(.5+.5*cos(contour*94.),10.);
        float rib=pow(.5+.5*cos(contour*19.+2.*island),7.);
        float hollow=pow(.5+.5*sin(contour*48.+3.*island),3.);
        float imprint=sat(reveal(q,u2)+reveal(q,u3)+reveal(q,u4));
        float breach=sat(.84*tear.y+.96*imprint+baseline*.085);
        float chisel=lag+(.18*imprint+.09*tear.y)*(.55+.45*cos(q.x*5.+u2.x*6.));
        float etched=solid(chisel);
        float relief=etched*(.042+.45*(1.-skin)+1.32*breach);
        vec3 surround=vec3(.018,.045,.062)*G((lag-.09)*3.7)*(.67+.33*paper);
        vec3 negative=mix(slate*.30+surround,vec3(.001,.004,.008),eclipse);
        vec3 ore=mix(vec3(.034,.13,.40),vec3(.045,.55,.43),sat(.36+island+.31*glint));
        negative+=ore*relief*(.093+1.08*lines+.27*rib+.19*hollow);
        negative+=etched*vec3(.28,.78,.63)*imprint*imprint*(.08+.90*lines);
        float veinCut=breach*G((chisel+.10)*13.)*pow(.5+.5*cos(52.*contour+5.*island),4.);
        negative=mix(negative,vec3(.002,.007,.015),sat(.71*veinCut));
        negative+=vec3(.09,.32,.30)*wall*etched*(.12+.61*glint)*(.36+.64*crust);
        negative+=vec3(.55,.96,.86)*G(chisel*117.)*(.12+.52*glint+.64*imprint);
        negative+=vec3(.054,.29,.31)*G(live*14.)*(1.-eclipse)*(.21+.65*lines);
        negative+=vec3(.99,.67,.25)*skin*(1.-eclipse)*(.15+.65*breach)*weft;
        c+=modes.z*negative;
      }
      return c;
    }
  `), 0, .22]
});
