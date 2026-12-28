// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'dizima',
  scale: a.shaderScale,
  count: 3,
  start: 4.2,
  update(v, m) {
    if (m.generation === undefined) {
      m.generation = m.shown = 3;
      m.residue = .23;
      m.mark = .26;
      m.print = .26;
      m.spacing = .25;
      m.cut = 0;
      m.split = 0;
      m.hold = v.t;
      m.advance = -2;
      m.orbit = 0;
    }
    if (v.dt > 0) {
      const beat = v.rhythm.confidence > .45 && v.rhythm.bpm > 0 ? 60 / v.rhythm.bpm : .53;
      const spacing = Math.max(.33, Math.min(.70, beat * .87));
      if (v.attack && !v.quiet && v.time - m.advance >= spacing) {
        m.advance = v.time;
        if (m.generation >= 8) {
          m.generation = 1;
          m.residue = (m.residue * .63 + m.print * .37 + .19) % 1;
          m.mark = .15 + .70 * (.52 * v.center + .48 * m.residue);
          m.cut = 1;
          m.orbit += .35 + .58 * m.residue;
        } else {
          m.generation++;
          if (m.generation === 2) m.mark = .15 + .70 * (.5 * v.center + .5 * m.residue);
          if (m.generation === 7) m.hold = v.t;
        }
      }
      m.cut *= Math.exp(-v.dt * 1.08);
      const relax = -Math.expm1(-v.dt * (v.calm ? 2.2 : 5.5));
      m.shown += (m.generation - m.shown) * relax;
      m.print += (m.mark - m.print) * -Math.expm1(-v.dt * 2);
      m.spacing += (v.mid - m.spacing) * -Math.expm1(-v.dt * 1.75);
      m.split += ((m.generation >= 7 ? 1 : 0) - m.split) * -Math.expm1(-v.dt * 2.6);
    }
    v.u1.set([m.shown, m.print, m.residue, m.spacing]);
    v.u2.set([m.cut, m.split, m.hold, v.high]);
    v.u3[0] = m.orbit;
  },
  build: ({full}) => [full(`
    // Repeating facets share a single notch. The cut has a crown, a girdle
    // and a lower pavilion, so the relief holds together as the copies overlap.
    const vec3 jade=vec3(.009,.46,.29);
    const vec3 amethyst=vec3(.26,.033,.51);
    const vec3 gold=vec3(1.06,.53,.15);
    const vec3 ice=vec3(.58,1.20,.99);
    vec3 heritage(vec2 p) {
      vec2 screen=p;
      float clock=mix(t,u2.z,u2.y*(1.-smoothstep(-.17,.17,p.x)));
      float u=clock*.24;
      p*=.90+.16*cos(u*.58+u1.z);
      p+=vec2(.074*sin(u*.86),.086*cos(u*.72));
      float turn=.30+.70*cos(u*.55), phase=.51+.41*sin(u*.68);
      vec3 c=vec3(0.);
      p=rot(-.26+.13*sin(u))*p;
      float generations=clamp(2.7+u1.x*.66,3.0,8.);
      float fold=1.24+.12*sin(u);
      for(int i=0;i<8;i++){
        float j=float(i), gain=sat(generations-j);
        if(gain<=0.) break;
        p=abs(p)-vec2(.435+.18*phase,.16+.077*cos(2.2*u));
        float diverge=u2.y*smoothstep(-.09,.1,screen.x);
        p=rot(turn+.079*j+.019*u1.w-.26*diverge)*p;
        vec2 q=p-vec2(.025,.052);
        float d=max(box(q,vec2(.063,.374)),(abs(q.x)+.55*abs(q.y)-.245)*.875);
        float notch=length((p-vec2(.093,-.21+.36*u1.y))*vec2(.88,1.))-.055;
        d=max(d,-notch);
        float crown=clamp(-d/.017,0.,1.);
        float rib=.5+.5*cos(q.y*14.+j*.65+.63*sin(u));
        float rake=.5+.5*cos(q.y*7.-j*.61-u*2.);
        float gleam=G((q.y-.20*sin(2.1*u+j)-2.5*q.x)*15.);
        vec3 stone=mix(amethyst,jade,smoothstep(-.17,.23,sin(1.40*j+u*.84)));
        stone=mix(stone,vec3(.79,.31,.043),G((j-2.1-u1.z)*3.5)*.75);
        vec3 surface=stone*(.16+.30*sq(rib)+.65*gleam);
        surface+=mix(stone,ice,.52)*(.06+.77*sq(rake))*(1.-crown)*(.82+.63*sign(q.x));
        surface+=gold*ink(notch,.004)*(.40+.6*rake);
        float jeweler=ink(q.x+.028,.0022)*(.24+.31*gleam);
        surface+=ice*jeweler;
        c=mix(c,surface,gain*solid(d));
        float setting=ink(abs(q.x+.003)-.080,.0033)*solid(abs(q.y)-.346);
        c+=gold*setting*(.12+.49*rake)*gain;
        c+=stone*.019*G(max(d,0.)*33.)*gain;
        p=p.yx*fold;
      }
      return c*(1.-.49*smoothstep(.71,1.98,length(screen*vec2(.83,1.))));
    }
    float octagon(vec2 q){
      vec2 axis=abs(q);
      return max(max(axis.x,axis.y),.707107*(axis.x+axis.y));
    }
    vec3 gem(vec3 behind,vec2 q,float size,float mark,float phase,float violet,float gain){
      // The two translated contours expose the depth of the cut and the dark metal under it.
      q/=size;
      vec2 axis=q*vec2(.88,1.07);
      float outside=octagon(axis);
      float radius=outside-.69;
      float inner=.378-octagon(axis+vec2(.058,-.016));
      float notch=box(axis-vec2(.57,mark),vec2(.16,.050));
      float d=max(max(radius,inner),-notch);
      vec2 base=axis-vec2(.027,-.062);
      float underside=max(max(octagon(base)-.69,.378-octagon(base+vec2(.058,-.016))),
                          -box(base-vec2(.57,mark),vec2(.16,.050)));
      float under=solid(underside);
      behind=mix(behind,vec3(.043,.044,.028)*(.35+.66*abs(axis.y)),under*gain);
      float theta=atan(axis.y,axis.x+.00001);
      float sector=floor((theta+PI/8.)/(PI/4.));
      float angle=sector*PI/4.;
      vec2 normal=vec2(cos(angle),sin(angle));
      float local=dot(axis,vec2(-normal.y,normal.x));
      float band=clamp(-d/.055,0.,1.);
      float facet=smoothstep(-.014,.014,local-.36*(outside-.52));
      float slope=mix(-.32,.37,facet);
      float lantern=dot(normal,vec2(cos(phase+.56*slope),sin(phase+.56*slope)));
      float reflection=.20+.80*sq(.5+.5*lantern);
      float beam=G((local-.13*sin(phase+angle)-(.45+slope)*radius)*18.);
      float table=G((outside-.55)*15.);
      vec3 tint=mix(jade,amethyst,violet);
      vec3 transmitted=mix(tint,tint.bgr,.27+.18*facet);
      float valley=G((outside-.532-.028*facet)*26.);
      vec3 surface=transmitted*(.105+.57*reflection+.60*beam)*(.47+.68*table);
      surface*=1.-.48*valley*(1.-facet);
      surface+=tint*G((outside-.579-local*.22)*37.)*(.13+.62*reflection);
      surface=mix(mix(gold*.37,tint,.58)*(.095+.96*reflection),surface,band);
      surface+=mix(tint,ice,.40)*beam*(.20+.35*reflection)*table;
      float inlay=ink(outside-.647,.0045)*(.32+.48*reflection)+ink(inner+.018,.005)*.39;
      surface+=gold*inlay;
      surface+=gold*ink(notch,.008)*smoothstep(.38,.54,axis.x)*(.56+.42*reflection);
      float rim=ink(d+.004,.0045);
      surface+=mix(gold,ice,.53)*rim*(.10+.53*reflection*reflection);
      behind=mix(behind,surface,solid(d)*gain);
      return behind+tint*.010*G(max(0.,d)*22.)*gain;
    }
    float sweep(){return clamp(res.x/(res.y*1.78),1.,2.28);}
    vec3 escapePrint(vec2 p){
      float clock=t*.185, phase=.62*sin(.47*clock);
      float dolly=.5+.5*sin(.48*clock+.8);
      p=p/(.94+.22*dolly)+vec2(.09*dolly,.035*dolly);
      p=rot(-.12+.11*sin(clock*.48))*p;
      float amount=4.7+.68*u1.x;
      vec3 c=vec3(0.);
      for(int i=0;i<10;i++){
        float j=float(i),k=j/9.,gain=sat(amount-j);
        if(gain<=0.) break;
        float curve=smoothstep(.17,.94,k);
        vec2 center=vec2(-1.14+1.95*k,-.30-.17*sin(k*3.6)+.56*curve);
        center.x*=sweep();
        vec2 q=rot(-.20-.93*curve-phase*.32)*(p-center);
        float size=(.17+.76*k*k+.19*k)*(1.+.14*cos(clock*.59));
        float violet=1.-smoothstep(.19,.72,k);
        c=gem(c,q,size,mix(-.19,.14,u1.y),clock*.93-1.17*k,violet,gain);
      }
      return c;
    }
    vec3 periodic(vec2 p){
      float clock=t*.175, spread=smoothstep(1.,6.3,u1.x);
      p=rot(.18+.19*sin(clock*.57))*p;
      vec3 c=vec3(0.);
      for(int i=0;i<9;i++){
        float j=float(8-i), row=ceil(j*.5), dir=mod(j,2.)*2.-1.;
        float gain=sat(u1.x+.25-j);
        if(gain<=0.) continue;
        float phase=row*(.62+.23*u1.z)+.55*sin(clock*.8+.20*u3.x);
        vec2 lane=vec2(row*.333*sweep(),(.18+.24*spread)*sin(phase+.24*clock)*sqrt(row));
        vec2 center=dir*lane*spread;
        float size=(.83+.16*(1.-spread))*pow(.77,row)*(1.+.12*cos(clock*.64));
        vec2 q=rot(.25*sin(clock*.58)+dir*.17*row*spread)*(p-center);
        q.y/=.42+.16*(.5+.5*cos(clock*.80+row*.77));
        q=rot(dir*phase*.86*spread+.23*sin(clock*.61))*q;
        float violet=j==0.?1.:.14+.20*u1.z;
        c=gem(c,q,size,mix(-.19,.14,u1.y),clock+dir*phase,violet,gain);
      }
      return c;
    }
    vec3 scene(vec2 p) {
      vec3 c=vec3(0.);
      float portrait=1.-smoothstep(.67,1.16,res.x/res.y);
      if(modes.x>.001){
        vec2 field=rot(-1.21*portrait)*p*(1.+.13*portrait);
        field.x+=.15*portrait;
        c+=modes.x*heritage(field);
      }
      p=rot(-1.05*portrait)*p*(1.+.18*portrait);
      if(modes.y>.001) c+=modes.y*escapePrint(p);
      if(modes.z>.001) c+=modes.z*periodic(p);
      return c;
    }
  `), 0, .32]
});
