// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'pressagio',
  scale: a.shaderScale,
  count: 3,
  start: 2.4,

  update(v, m) {
    if (m.approach === undefined) {
      Object.assign(m, {
        approach: .45, charge: .22, due: null, span: 2, contact: 0,
        recoil: 0, miss: 0, bend: 0, direction: 1, side: 1, phrase: 0,
        restUntil: -.1, bendGoal: 0, retreat: 0, waveAge: 8, waveForce: 0
      });
    }
    if (v.dt > 0) {
      const dt = v.dt, time = v.time, r = v.rhythm;
      const phaseKnown = r.phaseConfidence > .4 && r.confidence > .46 &&
                         Number.isFinite(r.nextBeatIn) && r.bpm > 0;
      const attack = v.attack && !v.quiet;
      const strength = v.beats[0]?.strength ?? v.hit;
      const level = Math.min(1, .86 * v.energy + .32 * v.low);
      const approach = (a, b, speed) => a + (b - a) * (1 - Math.exp(-speed * dt));
      m.charge = approach(m.charge, level, level > m.charge ? 1.8 : .8);
      m.waveAge = Math.min(8, m.waveAge + dt);
      m.recoil *= Math.exp(-2.2 * dt);
      m.contact *= Math.exp(-4.6 * dt);
      m.miss *= Math.exp(-1.45 * dt);
      m.bendGoal *= Math.exp(-1.15 * dt);

      // A predicted instant can initiate preparation or a missed encounter.
      // Only an observed attack can produce light, recoil or change the route.
      const left = m.due === null ? Infinity : m.due - time;
      const period = phaseKnown ? 60 / r.bpm : .5;
      const expected = left < .22 * period && left > -.38 * period;
      const early = left > .22 * period && left < .97 * period && strength > .72;
      const free = m.due === null && m.charge > .25 && (strength > .42 || v.low > .48);
      if (attack && time >= m.restUntil && (expected || early || free)) {
        m.contact = Math.min(1, .42 + .67 * strength);
        m.waveAge = 0;
        m.waveForce = m.contact;
        m.recoil = early ? .62 : .9;
        m.direction = Math.abs(v.pan) > .16 ? Math.sign(v.pan) : (v.random() > .5 ? 1 : -1);
        m.bendGoal = m.direction * (early ? 1.34 : .45 + .45 * strength);
        m.side = m.direction;
        m.due = null;
        m.restUntil = time + Math.max(.42, period * .82);
        m.phrase++;
      } else if (m.due !== null && (left < -.38 * period || v.quiet)) {
        m.due = null;
        m.miss = 1;
        m.bendGoal = m.side * .20;
        m.restUntil = time + .55;
      }
      const lastBeat = v.beats[0];
      const recent = lastBeat && time - lastBeat.time < 2.1 * period;
      if (phaseKnown && recent && !v.quiet && time >= m.restUntil && m.due === null) {
        const untilBeat = r.nextBeatIn < .20 * period ? r.nextBeatIn + period : r.nextBeatIn;
        m.span = untilBeat + (m.phrase % 3 === 2 ? 3 : 2) * period;
        m.due = time + m.span;
      }
      let target = .28 + .60 * m.charge;
      if (m.due !== null) {
        const fraction = Math.max(0, Math.min(1, 1 - (m.due - time) / m.span));
        target = .18 + .82 * fraction * fraction * (3 - 2 * fraction);
      }
      if (v.quiet) target = .24;
      target *= (1 - .83 * m.recoil) * (1 - .65 * m.miss);
      m.approach = approach(m.approach, target, target < m.approach ? 4.0 : 5.7);
      m.bend = approach(m.bend, m.bendGoal, 6.2);
      m.retreat = approach(m.retreat, m.recoil - .48 * m.miss, 7);
    }
    v.u1.set([m.approach, m.contact, m.retreat, m.bend]);
    v.u2.set([m.side, m.miss, m.charge, m.phrase % 3]);
    v.u3.set([m.waveAge, m.waveForce, 0, 0]);
  },

  build: ({ full }) => [full(`
    vec3 scene(vec2 p) {
      float close = u1.x, contact = u1.y, give = u1.z*mix(1.,.52,sound.w), bend = u1.w*mix(1.,.38,sound.w);
      float motion = mix(1., .54, sound.w);
      float bearing = -.35 * modes.x + .08 * modes.y - .55 * modes.z +
                      .09*sin(t*.31) * motion;
      p = rot(bearing) * p * max(1., screenScale().x * 1.06);
      float relief = (1. - close) * motion;
      float open = .009 + .92 * pow(relief, 1.72);
      vec3 c = vec3(0.);
      for (int j = 0; j < 4; j++) {
        float id = float(j);
        vec2 q = rot(id * PI * .5) * p;
        bool side = j == 0 || j == 2;
        float sig = j < 2 ? 1. : -1.;
        float arrival = sin(.62*t + id*1.57);
        float lag = (.050 + .042*arrival) * relief + .083*max(0., give*sig*u2.x);
        vec2 d = q;
        d.y -= (.056 + .063*arrival)*q.x;
        float across = abs(d.y);
        float crown = 1. - smoothstep(.43, .97, across);

        // Quase. Curved cutting faces arrive at different distances from a shared void.
        float faceA = q.x - pow(across, .68)*1.10 - open - lag;
        faceA -= (side ? .025 : .077) + .09*G(d.y*4.8)*give*sig*u2.x;
        float widthA = crown * (side ? .51 : .38);

        // Vão livre. The two long shoulders and the two shorter banks carve a ray
        // in the black field. The wing tips and tapered tail are entirely unlit.
        float wing = abs(q.y);
        float shoulder = .027 + .34 * pow(min(abs(wing - .59) * 1.71, 1.4), 1.35)
                         + .13 * G(wing * 7.);
        float tail = .038 + .16 * G((wing-.36) * 4.4) + .43 * G(wing*10.);
        float slope = side ? (.55 + .37 * abs(q.y+.045)) : (j == 1 ? shoulder : tail);
        float faceB = q.x - slope - .32 * relief - lag*.7;
        float widthB = side ? .36*(1.-smoothstep(.28,.84,wing)) :
                              .42*(1.-smoothstep(.78,1.27,wing));
        // Desvio. A single elbow travels away from the old meeting point.
        float lane = p.y - .30*bend - .24 * abs(p.x + .24*bend) * bend;
        float angled = sig*lane;
        float longitudinal = side ? q.y : q.x;
        float fold = abs(longitudinal - sig*.24) - .24;
        float faceC = side ? q.x - .33 - .26*relief - .95*abs(q.y - sig*bend*.24)
                           : -angled - .073 - .29*relief - .065*fold - lag;
        float widthC = side ? .26*(1.-smoothstep(.25, .91, abs(q.y - sig*.25*bend))) :
                              .36*(1.-smoothstep(.76, 1.48, abs(q.y)));
        float x = faceA*modes.x + faceB*modes.y + faceC*modes.z;
        float width = widthA*modes.x + widthB*modes.y + widthC*modes.z;
        // The field pulls the inner lip ahead of its supporting wall. The curvature
        // and the energy both concentrate at the facing tips before a hit exists.
        float tension = smoothstep(.30,.96,close) * (1.-.70*u2.y);
        float locus = d.y*modes.x+(q.y-sig*.53)*modes.y+(q.y-sig*.24*bend)*modes.z;
        float focal = exp(-abs(locus)*(3.3+2.7*tension));
        float reach = min(.045*tension, mix(.38*open,.045,modes.y+modes.z))*focal*motion;
        x += reach;
        float avail = smoothstep(.0,.055,width);
        float face = solid(-x)*solid(x-width)*avail;
        float layer = clamp(x/max(.025,width),0.,1.);
        float arc = sin(PI*layer);
        float muscle = .5+.5*cos(16.*locus-2.8*layer+id*1.7+.44*sin(8.*locus));
        float distance = abs(locus)+.26*layer;
        float wave = exp(-1.55*u3.x)*u3.y*G((distance-1.58*u3.x)*9.);
        float compression = tension*focal;
        // Height varies continuously through the rolled cutting edge, the broad
        // enamelled shoulder and the recessed back. Both slopes catch the same light.
        float shoulderHeight = pow(max(0.,arc),.72)*(.25+.57*G((layer-.28)*2.2));
        float stress = sin(9.*locus+1.4*layer+id+.5*arrival);
        float muscleHeight = (.026+.073*compression)*muscle*arc + .026*stress*sin(PI*2.*layer)*tension;
        float reliefHeight = width*(shoulderHeight+muscleHeight+.065*wave*arc);
        float pixel = 2./(res.y*screenScale().y);
        vec3 n=normalize(vec3(-dFdx(reliefHeight)/pixel,-dFdy(reliefHeight)/pixel,.85));
        vec3 view=normalize(vec3(-.13*p.x,-.13*p.y,1.));
        vec3 r=reflect(-view,n);
        float key=sat(dot(n,normalize(vec3(-.41,.62,.72))));
        float skylight=G((r.y-.48-.20*r.x+.09*p.x)*3.9);
        float razor=G((r.x+.32*r.y+.41-.11*p.y)*12.);
        float line=G((r.y+.49-.31*r.x)*17.);
        vec3 oxide=mix(vec3(.47,.009,.009),vec3(.86,.052,.009),side?.74:.22);
        vec3 jade=mix(vec3(.003,.24,.16),vec3(.18,.39,.015),.5+.5*sig);
        vec3 lacquer=mix(vec3(.36,.015,.25),vec3(.80,.085,.026),.5+.5*sig);
        vec3 metal=oxide*modes.x+jade*modes.y+lacquer*modes.z;
        vec3 ivory=vec3(.94,.55,.29)*modes.x+vec3(.56,.88,.47)*modes.y+vec3(.85,.62,.84)*modes.z;
        float striation=.92+.08*cos(87.*locus-4.*layer+1.9*muscle);
        // Light splits inside the pressed lip into two returning paths. Their
        // separation contracts with pressure, then the real impulse runs along them.
        float lamina=.29+.20*sin(5.3*locus+id*.76)+.052*sin(16.*locus-1.3*id);
        float polish=G((layer-lamina)*31.)+.45*G((layer-lamina-.044+.034*compression)*56.);
        float eye=smoothstep(-.4,.8,cos(4.3*locus+id+.36*t));
        float deepCut=G((layer-lamina-.023)*48.);
        striation*=1.-.22*deepCut*eye;
        vec3 skin=metal*striation*(.08+.42*key+.46*skylight+.30*compression);
        skin+=mix(metal,ivory,.33)*(.45*skylight+.79*razor+.26*line);
        // At high pressure the light travels down the lip rather than filling the gap.
        float edgeDist=abs(x-.008)/max(1.,length(vec2(dFdx(x),dFdy(x)))/pixel);
        // Near a cusp the tangent becomes nearly vertical. Bound the glow by the
        // true tip of the jaw so its tangent cannot light the air across the gap.
        float leading= open + lag + (side ? .025 : .077) - reach;
        float clearanceToTip=q.x-leading;
        edgeDist=max(edgeDist, modes.x*max(0.,-clearanceToTip));
        float spill=exp(-modes.x*max(0.,-clearanceToTip)*47.);
        float edgeWidth=.009+.008*compression+.006*wave;
        float filament=exp(-edgeDist/max(.003,edgeWidth));
        float crest=G((layer-.25)*8.)*(.13+.26*muscle);
        skin+=ivory*(crest*compression+.49*wave*(.23+arc));
        skin+=mix(metal,ivory,.41)*polish*eye*(.10+.35*compression+.63*wave);
        float gleam=(.19+.63*compression+1.36*compression*compression+.83*wave);
        float underside=G((layer-.85)*5.5);
        skin*=1.-.59*underside;
        float shadow=solid(-x-.042)*solid(x-width-.035)*avail;
        c*=1.-.31*shadow;
        c=mix(c,skin,face);
        c+=avail*ivory*filament*gleam*spill;
        // A filament bowed inwards shares both anchors with the metal. Its
        // displacement is always smaller than the open distance between tips.
        float bow=sin(PI*clamp((locus+.29)/.58,0.,1.));
        float clearance=mix(min(.018,.21*open),.029,modes.y+modes.z);
        float distanceToLip=x+(.002+clearance*tension)*bow*bow;
        c+=ivory*.57*compression*avail*ink(distanceToLip,.0025)*bow;
        c+=metal*.32*avail*(.29+compression+wave)*exp(-edgeDist*30.)*spill;
      }
      // The previous axis remains as a short crease after an actual diversion.
      c += modes.z*vec3(.72,.13,.09)*abs(bend)*ink(p.y+.07,.004)*G((p.x+.08)*10.);
      return c;
    }`), 0, .33]
});
