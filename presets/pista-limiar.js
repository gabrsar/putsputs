// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'limiar',
  scale: a.shaderScale,
  count: 3,
  start: 6.1,
  update(v, m) {
    if (m.mist === undefined) {
      m.mist = .28;
      m.focus = .45;
      m.sharp = 0;
      m.glint = 0;
      m.lock = 0;
      m.phase = v.t;
      m.edge = -5;
    }
    if (v.dt > 0) {
      m.mist += (v.low - m.mist) * -Math.expm1(-v.dt * (v.low > m.mist ? 2.5 : .65));
      m.focus += (v.center - m.focus) * -Math.expm1(-v.dt * 2.3);
      m.sharp *= Math.exp(-v.dt * 3.4);
      if (v.strikes[2] && !v.quiet) {
        m.sharp = Math.max(m.sharp, .38 + .62 * v.high);
        if (v.attack && v.time - m.edge > 2.9) m.edge = v.time;
      }
      m.glint += (m.sharp - m.glint) * -Math.expm1(-v.dt * (m.sharp > m.glint ? 15 : 6));
      const age = v.time - m.edge;
      m.lock += ((age < .42 ? 1 : 0) - m.lock) * -Math.expm1(-v.dt * (age < .42 ? 21 : 1.65));
      m.phase += v.step * (1 - m.lock);
      m.phase += (v.t - m.phase) * -Math.expm1(-v.dt * 2.4 * (1 - m.lock));
    }
    v.u1.set([m.mist, m.focus, m.glint, m.lock]);
    v.u2[0] = m.phase;
  },
  build: ({full}) => [full(`
    const vec3 cold=vec3(.018,.096,.77);
    const vec3 hot=vec3(.96,.100,.198);
    float fibers(float coordinate,float cycles) {
      float n=coordinate*cycles;
      float edge=abs(fract(n+.5)-.5);
      return (1.-smoothstep(.034,.078+fwidth(n)*.7,edge))*
             (1.-smoothstep(.20,.60,fwidth(n)));
    }
    vec3 thread(vec2 p) {
      vec3 c=vec3(0.);
      float u=t*.40, fixedTime=u2.x*.40;
      vec2 q=rot(.32*sin(u*.63))*p;
      float breath=.50+.50*cos(u*1.36);
      float opening=.17+.40*breath+.19*u1.x;
      float x=q.x, fade=1.-smoothstep(.78,1.78,abs(x));
      for(int j=0;j<4;j++){
        float s=float(j), side=mod(s,2.)*2.-1.;
        float mean=opening*(.58*sin(x*2.04+u*1.40+s*1.38)+.29*cos(x*3.12-s*1.13+u*1.96)+side*.20);
        float delta=q.y-mean;
        float width=.102+.19*opening+.040*cos(x*3.+s+u);
        float thick=delta/width;
        vec3 pigment=mix(cold,hot,.5+.5*sin(x*2.+u+s*1.24));
        float gate=pow(abs(sin(x*4.4+s*1.77-u*.78)),7.);
        float glow=.017*G(thick*.62)+.069*G(thick*1.14)+.050*G(thick*4.1);
        float lens=G((x-mix(-.92,.92,u1.y)-.23*sin(u*.66+s*.8))*3.1);
        float structure=mix(.12,.77,sat(.62*(1.-breath)+lens*(.36+u1.z)+u1.w*.65));
        float heldOpening=.17+.40*(.5+.5*cos(fixedTime*1.36))+.19*u1.x;
        float heldMean=heldOpening*(.58*sin(x*2.04+fixedTime*1.40+s*1.38)+.29*cos(x*3.12-s*1.13+fixedTime*1.96)+side*.20);
        float fiberDepth=mix(delta,q.y-heldMean,u1.w);
        float lines=fibers(fiberDepth+.007*sin(x*3.2+fixedTime+s),27.)*G(thick*1.29)*structure;
        float veil=.5+.5*sin(20.*x+6.*sin(x*2.+s+u*.54)+s);
        float fold=.46+.54*sq(.5+.5*sin(2.10*thick+1.45*x+u*.54+s));
        c*=1.-.135*G((thick-.70)*2.4);
        c+=pigment*(glow+lines)*(.37+gate*1.27+.23*veil)*fold;
        c+=mix(pigment,vec3(1.,.66,.62),.34)*lens*(.135*G(thick*3.5)+.025*G(thick*1.2));
      }
      float path=.15*sin(x*2.9+fixedTime*.91)-.074*cos(x*4.3-fixedTime*.77);
      float line=q.y-path;
      float filamentWidth=.0026+.0016*G((x+.24*sin(u))*2.9);
      float bead=G((x-mix(-1.,1.,u1.y))*3.7);
      c+=vec3(.04,.82,1.)*(ink(line,filamentWidth)*(.42+.68*bead)+.10*G(line*56.));
      return c*fade;
    }
    vec3 grazing(vec2 p){
      float clock=t*.38;
      vec2 q=rot(-.18+.09*sin(clock*.39))*p;
      vec3 c=vec3(0.);
      for(int j=0;j<2;j++){
        float s=float(j);
        float x=q.x+s*.12;
        float span=1.-smoothstep(.94,1.50,abs(x));
        float taper=sqrt(max(0.,1.-sq(x/1.55)));
        float angle=.81*clock+.43*x+.98*s;
        float facing=sin(angle);
        float extent=(.35+.17*u1.x)*taper*abs(facing);
        float spine=(.17+s*.084)*sin(2.15*x+clock*.75+s*2.1)-.09*cos(x*2.9-clock*.53)+s*.075;
        float delta=q.y-spine;
        float height=max(.008,extent);
        float y=delta/height;
        float mask=solid(abs(delta)-height)*span;
        float lip=G((abs(delta)-height)*97.);
        float caustic=G((y-.48*sin(x*2.44-clock*.94+s))*4.);
        float fresnel=pow(1.-abs(facing),2.);
        vec3 pigment=mix(cold,hot,.5+.5*sin(x*2.3+.74*clock+2.7*s+.86*y));
        float etch=fibers(y+.052*sin(5.4*x+u2.x*.17),14.);
        float focus=G((x-mix(-1.,1.,u1.y))*2.6);
        float grain=etch*(.095+.23*focus+.15*u1.z);
        float shade=.52+.48*sq(.5+.5*cos(y*4.1+x*2.8-clock*.66));
        float light=(.041+.26*caustic+.038*cos(y*3.1+x*3.)+grain)*(.53+.66*abs(facing))*shade;
        c=mix(c,c*.65+pigment*light,mask);
        c+=span*(pigment*(.33*lip+.038*G((abs(delta)-height)*17.))+
                  vec3(.14,.72,.99)*fresnel*G(delta*77.)*(.68+.33*cos(x*36.)));
      }
      return c;
    }
    vec3 overlap(vec2 p) {
      float clock=t*.30;
      vec2 q=rot(.21+.055*sin(clock*.5))*p;
      float x=q.x;
      float span=1.-smoothstep(.83,1.70,abs(x));
      float root=.16*sin(x*2.05-clock*.57);
      float curl=.21*sin(x*2.72+clock*.79);
      float d0=q.y-root-curl-.21*x;
      float d1=q.y-root+.17*cos(x*2.35-clock*.67)+.23*x;
      float w0=(.136+.048*u1.x+.033*cos(3.*x+clock))*(.58+.42*span);
      float w1=(.142+.04*u1.x+.029*sin(2.6*x-clock*.77))*(.58+.42*span);
      float h0=d0/w0, h1=d1/w1;
      float source0=1.-smoothstep(.65,1.36,abs(h0));
      float source1=1.-smoothstep(.65,1.36,abs(h1));
      float contact=source0*source1;
      float r0=fibers(h0+.11*sin(x*4.+clock),5.);
      float r1=fibers(h1+.11*cos(x*4.-clock),6.);
      float focus=G((x-mix(-.95,.95,u1.y))*3.4);
      float strength=.10+.13*focus+.10*u1.z;
      vec3 c=vec3(.006,.48,.95)*(source0*(.082+.104*G((h0-.38)*2.8)+r0*strength)+.23*G((abs(h0)-.89)*9.)+.018*G(.70*h0));
      c+=vec3(1.,.075,.27)*(source1*(.102+.097*G((h1+.36)*2.8)+r1*strength)+.25*G((abs(h1)-.89)*9.)+.017*G(.70*h1));
      float fringes=.5+.5*cos(11.*(h0-h1)+1.5*sin(3.*x+u2.x*.18));
      float caustic=G((h0+h1*.74)*4.2)*(.53+.47*focus);
      c=mix(c,vec3(.25,.79,.43)*(.14+.42*fringes)+vec3(.80,.86,.34)*caustic*.34+vec3(.20,.09,.009)*r1,contact*.92);
      return c*span;
    }
    vec3 scene(vec2 p){
      vec3 c=vec3(0.);
      float portrait=1.-smoothstep(.68,1.17,res.x/res.y);
      // Carry the ends of the beams all the way into the side panels.
      p.x/=clamp(res.x/(1.78*res.y),1.,2.65);
      p=rot(1.08*portrait)*p;
      if(modes.x>.001) c+=modes.x*thread(p);
      if(modes.y>.001) c+=modes.y*grazing(p);
      if(modes.z>.001) c+=modes.z*overlap(p);
      return c;
    }
  `), 0, .63]
});
