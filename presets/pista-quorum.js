// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'quorum',
  scale: a.shaderScale,
  count: 3,
  start: 5.2,
  update(v, m) {
    if (!m.families) {
      m.families = [];
      m.population = .42;
      m.family = .22;
      m.amplitude = .29;
      m.hold = 0;
      m.turn = 5;
      m.originX = -.51;
      m.originY = .17;
      m.followX = m.originX;
      m.followY = m.originY;
      m.direction = 1;
      m.pressure = 0;
    }
    if (v.dt > 0) {
      const dt = v.step;
      m.turn += dt;
      m.hold = Math.max(0, m.hold - dt);
      m.pressure *= Math.exp(-dt * .21);
      m.amplitude *= Math.exp(-dt * .55);
      if (!v.quiet && v.attack) {
        // Unit-normalized spectral fingerprints keep identity when gain changes.
        const profile = Array.from(v.tone);
        const norm = Math.hypot(...profile) || 1;
        for (let i = 0; i < profile.length; i++) profile[i] /= norm;
        let nearestIndex = -1, difference = Infinity;
        for (const [index, family] of m.families.entries()) {
          let distance = 0;
          for (let i = 0; i < profile.length; i++) distance += (family.profile[i] - profile[i]) ** 2;
          if (distance < difference) {
            nearestIndex = index;
            difference = distance;
          }
        }
        const known = difference <= .12;
        // Keep the identity of families that reappear between new timbres.
        const nearest = known ? m.families.splice(nearestIndex, 1)[0] :
          { profile, shape: Math.min(1, Math.max(0, v.center * .75 + .25 * v.random())) };
        if (m.families.length === 6) m.families.shift();
        m.families.push(nearest);
        m.target = nearest.shape;
        m.amplitude = Math.max(m.amplitude, v.hit, v.energy * .8);
        const rare = !known && m.families.length > 1;
        m.pressure += .19 + .15 * v.energy;
        if (m.hold === 0 && (m.pressure > 1.91 || (rare && m.pressure > 1.36))) {
          m.hold = 2.5;
          m.pressure = .15;
        }
        if ((rare || m.turn > 4.8) && m.turn > 1.7) {
          m.turn = 0;
          m.direction *= -1;
          m.originX = Math.max(-.92, Math.min(.92, v.pan * .64 + (v.random() - .5) * 1.13));
          m.originY = (nearest.shape - .5) * .82;
        }
      }
      const glide = 1 - Math.exp(-dt * 1.40);
      m.followX += (m.originX - m.followX) * glide;
      m.followY += (m.originY - m.followY) * glide;
      const target = Math.min(1, .19 + .3 * v.energy + .42 * m.pressure);
      m.population += (target - m.population) * (1 - Math.exp(-dt * 1.4));
      m.family += ((m.target ?? .22) - m.family) * (1 - Math.exp(-dt * 3.2));
    }
    v.u1.set([m.population, m.hold, m.family, m.amplitude]);
    v.u2.set([m.originX, m.originY, m.turn, m.direction]);
    v.u3.set([m.followX, m.followY, 0, 0]);
  },
  build: ({pts}) => [pts(`
    // Larger specimens own more samples, so their membranes stay legible from the back of the room.
    float hero=1.-step(.042,x);
    float id=floor(8.*sat((x-.042)/.105));
    if(x>=.147) id=8.+floor(48.*sat((x-.147)/.31));
    if(x>=.457) id=56.+floor(180.*sat((x-.457)/.543));
    float u=h1(id*3.+1.), v=h1(id*3.+2.), r=h1(id*3.+3.), order=h1(id*7.+19.);
    float veteran=1.-step(8.,id), adult=1.-step(56.,id);
    float phase=v*TAU+t*(.21+.08*r);
    float breath=sin(t*.41+u*TAU);
    float gather=.5+.5*sin(t*.37-.39);
    float arc=phase+.31*breath;
    float torus=.96+.18*sin(3.*arc+.22*t);
    vec3 axis=vec3(cos(arc)*torus, .68*sin(2.*arc+.19), .91*sin(arc));
    vec3 outward=normalize(vec3(cos(arc),.31*sin(arc),sin(arc)));
    vec3 up=normalize(cross(vec3(-sin(arc),.9*cos(2.*arc),cos(arc)),outward));
    float filament=u*TAU+.57*arc+.24*sin(.31*t+v*8.);
    float tube=(.09+.32*(1.-gather)+.13*r);
    vec3 kin=axis+tube*(cos(filament)*outward+sin(filament)*up)+.035*vec3(breath,sin(t*.62+u*7.),0.);
    kin.xz=rot(.33*sin(t*.24))*kin.xz;
    float release=2.5-u1.y;
    float escape=smoothstep(order*.30,.51+order*.30,release)*step(.001,u1.y)*smoothstep(0.,.53,u1.y);
    float tower=arc+u*1.37;
    vec3 crowd=vec3(.42+(.31+.50*u)*cos(tower),-.07+.55*sin(1.6*tower+u*2.)+.14*cos(3.*tower),
                    .82*sin(tower)+.37*breath+.31*v);
    crowd.xy+=vec2(cos(arc),sin(arc))*escape*escape*(1.64+r);
    crowd.z+=escape*(r-.4);
    vec2 grid=vec2((u-.5)*3.28,(v-.5)*1.64);
    float localDistance=length((grid-u2.xy)*vec2(.82,1.08));
    float front=u2.z*.84;
    float reached=smoothstep(localDistance-.23,localDistance+.23,front);
    float side=mix(-u2.w,u2.w,reached), border=G((localDistance-front)*5.5);
    float crease=cos(2.1*grid.x+.62*grid.y+.25*t);
    vec3 field=vec3(grid.x+.09*side*sin(grid.y*4.+.45*t),
                    grid.y+.20*sin(grid.x*2.+.32*t)+.10*side*crease,
                    .62*crease+.28*sin(grid.y*3.1-.26*t)+.17*(r-.5));
    // Widen the formation, not the bodies. Preserve the leader at the centre.
    float stageWidth=clamp(res.x/(res.y*1.78),1.,2.65);
    kin.x*=stageWidth;
    crowd.x*=stageWidth;
    field.x*=stageWidth;
    p=modes.x*kin+modes.y*crowd+modes.z*field;
    vec3 leader=vec3(-.18+.28*sin(t*.38),.15*cos(t*.64),.47+.15*sin(t*.26));
    leader.xy+=modes.z*u3.xy*.45;
    float clearance=smoothstep(.12,.46,length(p.xy-leader.xy));
    float activation=1.-smoothstep(u1.x,u1.x+.14,order);
    activation=max(activation,.48*step(.95,r));
    float radius=(.024+.044*adult+.079*veteran)*(.75+.48*r)*(1.+.17*u1.w);
    float gene=hero>.5?u1.z:u;
    float kind=hero>.5?0.:floor(gene*3.);
    float wing=z*2.-1.;
    // Sample the rolled leading edge more often than the wing centre.
    if(k>.82) wing=sign(wing)*(.965+.032*abs(wing));
    float sleeve=abs(wing), blade=sin(PI*y);
    float arch=pow(max(.0001,blade),.73);
    float flight=t*(.98+.38*r)+v*8.;
    float flap=sin(flight);
    vec3 tissue;
    if(kind<.5){
      float lobe=1.+.36*G((y-.37)*6.)-.33*G((y-.70)*9.);
      tissue=vec3(wing*arch*lobe*(wing<0.?1.57:.99), (y-.5)*1.54, 0.);
      tissue.y+=arch*(.26*wing-.70*sleeve*sleeve)+.18*sin(TAU*y);
      tissue.y+=.15*wing*flap*arch;
      tissue.z=arch*(.88*sleeve*sleeve*flap+.31*cos(wing*PI+flight*.33));
      if(k<.14){
        float tailSide=z<.70?-1.:1.;
        float strand=fract(z*17.)-.5;
        tissue=vec3(.08*tailSide+y*(.40*tailSide+.42*sin(3.1*y-flight)),.68+y*(1.22-.31*(tailSide+1.)),.10+y*.36*cos(flight-3.4*y));
        tissue.xy+=.037*(1.-y)*strand;
      }
    }else if(kind<1.5){
      float curl=3.95*y-.77+.17*flap;
      tissue=vec3(.88*cos(curl)*(1.+.34*wing*arch), .78*sin(curl)*(1.+.48*wing*arch),
                  .88*(y-.5)+wing*arch*.42*sin(curl));
      tissue.x+=.33*(y-.5);
    }else{
      tissue=vec3((y-.5)*2.56, .52*sin(y*TAU+.45)+.45*wing*arch, .55*cos(y*TAU)+.41*wing*arch*flap);
      tissue.y+=.18*sleeve*sleeve*sin(2.*TAU*y);
    }
    float spin=.55*sin(arc)+u*2.7+.35*flap+modes.z*side*.89;
    if(hero>.5){
      p=leader;
      radius=(.185+.035*u1.w+.085*modes.y*escape)*(1.+.16*(stageWidth-1.));
      spin=.27+.32*sin(.49*t)-.19*cos(.21*t);
    }
    tissue.yz=rot(.58*sin(.53*t+u*4.)-.16)*tissue.yz;
    tissue.xy=rot(spin)*tissue.xy;
    p+=tissue*radius;
    float depth=smoothstep(-.82,1.1,p.z);
    vec3 ember=mix(vec3(.23,.008,.055),vec3(1.,.27,.055),.19+.73*r);
    vec3 copper=mix(ember,vec3(.96,.53,.21),pow(v,4.)*.78);
    vec3 family=(modes.x*ember+modes.y*copper*(1.-escape))*activation;
    vec3 vote=mix(vec3(.036,.48,.48),vec3(.90,.13,.051),.5+.5*side);
    family+=modes.z*(vote+vec3(.83,.57,.28)*border*.85)*(.48+.52*activation);
    float vein=pow(.5+.5*cos((y+.16*sleeve*sleeve)*49.+gene*4.),9.);
    float rim=smoothstep(.77,.99,sleeve)+.79*G(wing*15.);
    float facet=.25+.75*sat(.44+.50*cos(spin+wing*1.7)+.19*flap);
    float matter=(.13+.58*rim+.32*vein)*(.15+.85*facet);
    c=family*matter*(.32+1.16*depth)*(.21+.79*clearance);
    if(hero>.5){
      vec3 pearl=mix(vec3(.12,.67,.68),vec3(1.,.60,.31),smoothstep(-.44,.38,wing));
      float enamel=sin(PI*y)*(.38+.62*pow(.5+.5*cos(wing*6.6+y*5.+.19*flight),4.));
      float keel=G((wing+.15)*8.)+smoothstep(.87,.997,sleeve);
      c=pearl*(.10+.47*vein+.53*keel+.31*enamel)*(.46+.60*facet);
      c+=vec3(1.,.82,.51)*G((wing+.11)*21.)*arch*.57;
      if(k<.14)c=pearl*(.34+.54*(1.-y));
    }
    size=mix(1.35+.78*depth,1.58,hero)+.23*rim;
  `), 212000, .48]
});
