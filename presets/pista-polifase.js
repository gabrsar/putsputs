// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'polifase',
  scale: a.shaderScale,
  count: 3,
  start: 3.1,
  update(v, m) {
    if (!m.range) {
      m.range = [0, 0, 0];
      m.edge = [-10, -10, -10];
      m.route = [0, 1, 2];
      m.launch = -10;
      m.lead = 0;
      m.hand = -1;
      m.align = 0;
    }
    if (v.dt > 0) {
      let first = -1;
      let strongest = -1;
      for (let i = 0; i < 3; i++) {
        const level = i === 0 ? v.low : i === 1 ? v.mid : v.high;
        const speed = level > m.range[i] ? 7 : 1.15 + i * 1.2;
        m.range[i] += (level - m.range[i]) * -Math.expm1(-v.dt * speed);
        if (v.strikes[i] && !v.quiet) {
          m.edge[i] = v.time;
          if (level > strongest) {
            first = i;
            strongest = level;
          }
          if (i > 0 && !v.strikes[0]) m.lead = i;
        }
      }
      if (first >= 0 && v.time - m.launch > 1.8) {
        const start = v.width > .18 && Math.abs(v.pan) > .24 ? (v.pan < 0 ? 0 : 2) : first;
        const direction = (m.route[2] === start || first === 1) ? 2 : 1;
        m.route = [start, (start + direction) % 3, (start + 2 * direction) % 3];
        m.launch = v.time;
        m.hand = v.width > .18 ? (v.pan < 0 ? -1 : 1) : -m.hand;
      }
      const together = v.time - Math.min(...m.edge) < .16;
      m.align += ((together ? 1 : 0) - m.align) * -Math.expm1(-v.dt * (together ? 23 : 1.7));
    }
    for (let i = 0; i < 3; i++) {
      v.u1[i] = m.range[i];
      v.u2[i] = Math.min(5, v.time - m.launch - m.route.indexOf(i) * .47);
      v.u3[i] = Math.exp(-Math.max(0, v.time - m.edge[i]) * (1.3 + i * .7));
    }
    v.u1[3] = m.align;
    v.u2[3] = m.hand;
    v.u3[3] = m.lead;
  },
  build: ({full}) => [full(`
    vec3 voice(int i) {
      if (i == 0) return vec3(.018,.29,.78);
      if (i == 1) return vec3(.95,.076,.022);
      return vec3(.99,.40,.056);
    }
    vec3 blades(vec2 p, bool syncopated) {
      float tau = t*.53;
      vec3 c = vec3(0.);
      p = rot(syncopated ? -.21+.045*sin(tau*.31) : .16+.12*sin(tau*.73))*p;
      for (int i=0; i<3; i++) {
        float j = float(i), amp = u1[i], age = u2[i];
        vec2 q = p;
        float size = 1., span = 1.28, pitch = 18.5;
        if (syncopated) {
          if (i==0) {
            q.y += .20+.19*cos(q.x*1.85+tau*.36);
            pitch = 13.;
            size = 1.35+.30*amp;
            span = 1.48;
          } else {
            q.x -= (i==1 ? -.46 : .52) + .14*sin(tau*.45+j);
            q.y -= .16;
            q = rot((i==1 ? -.85 : .98) + .13*sin(tau*.42+j))*q;
            q.y -= .10*sin(3.*q.x+tau*.6);
            pitch = 29.;
            size = .5+.48*u3[i];
            float leads=1.-step(.5,abs(j-u3.w));
            span = .39+.38*amp+.42*u3[i]*leads;
            q.x -= (i==1 ? -.14 : .14)*u3[i]*leads;
          }
        } else {
          q.y -= (j-1.)*.48;
          q.x += .32*q.y+.17*sin(tau*1.12+j*2.);
        }
        float k=q.x*pitch, cell=floor(k+.5), x=cell/pitch;
        float turn=.86*sin(3.28*x-1.42*tau+j*1.45+.42*u1[i]);
        float outer=1.-smoothstep(span*.71,span,abs(x));
        float body=.56+.39*sin(2.27*x-tau*1.38+j*1.93);
        float spine=.08*sin(x*3.8+tau*1.29+j*1.27);
        float py=q.y-spine;
        float height=(.067+.228*body+.085*amp)*size*outer;
        float side=abs(turn);
        float halfWidth=(.085+.31*side)/pitch;
        vec2 plate=vec2((k-cell+turn*py)/pitch,py);
        float blade=box(plate,vec2(max(.001,halfWidth-.003),max(.001,height-.003)))-.003;
        float back=box(plate-vec2(.0024+.0038*side,-.013),vec2(halfWidth,height));
        float gate=smoothstep(-.10,.14,age)*(1.-smoothstep(1.0,1.48,age));
        float dir=(i==1 ? -1. : 1.)*u2.w;
        float moving=dir*mix(-span,span,smoothstep(0.,1.22,age));
        float head=gate*G((x-moving)*3.8);
        float axis=plate.x/halfWidth;
        float y=py/max(.03,height);
        float crown=G((axis+.39+.16*turn)*5.1);
        float temper=.5+.5*cos(4.3*y-2.8*x+tau*.81+j*1.33);
        float bladeEnd=ink(abs(py)-height+.005,.0038);
        float illuminate=(.18+.79*body)*(.17+.70*side)*(.13+.43*abs(y));
        vec3 pigment=voice(i),adjacent=voice((i+1)%3);
        float reflection=G((y-.44*sin(x*3.1-tau*.8+j)-.30*turn)*5.4);
        float under=solid(back)*outer;
        c=mix(c,pigment*(.031+.12*temper)+adjacent*.024*u3[(i+1)%3],under);
        float metal=(.25+.61*temper)*(.29+.71*side);
        vec3 finish=pigment*(illuminate+.31*reflection+head*.49+.095*u3[i]);
        finish+=mix(pigment,vec3(.77,.83,.78),.51)*crown*metal*(.26+.45*head);
        finish+=mix(pigment,vec3(1.06,.85,.64),.55)*bladeEnd*(.27+.55*temper);
        finish+=adjacent*.10*reflection*u3[(i+1)%3];
        c=mix(c,finish,solid(blade)*outer);
        c+=pigment*.021*G(max(0.,blade)*38.)*outer*(.7+head+u3[(i+1)%3]);
        c+=mix(pigment,vec3(.72,.79,.78),.35)*ink(py,.0018)*outer*(.11+.48*head);
      }
      return c;
    }
    vec3 harmony(vec2 p) {
      // Each coordinate basis spans exactly one rhombus of the three-faced solid.
      vec3 c=vec3(0.);
      p=rot(.08*sin(.13*t))*p;
      float lock=smoothstep(.03,.88,u1.w);
      float scale=.64+.023*sin(t*.27);
      for(int i=0;i<3;i++){
        float j=float(i), angle=(j*TAU/3.);
        vec2 q=rot(-angle)*p;
        float gap=(1.-lock)*(.17+.105*sin(.28*t+j)+.11*(1.-u1[i]));
        q.y-=gap;
        // At a coincidence the three tilted leaves return to one shared vanishing point.
        q-=vec2((1.-lock)*.047*sin(t*.55+j*2.),.29);
        q=rot((1.-lock)*(.12+.09*sin(t*.36+j*2.)))*q;
        q.y/=.88+.12*lock+.06*(1.-lock)*sin(t*.48+j);
        q+=vec2(0.,.29);
        q/=scale;
        vec2 face=vec2(q.y+q.x*.57735,q.y-q.x*.57735);
        float sdf=max(abs(face.x-.5),abs(face.y-.5))-.5;
        float strip=fract(face.x*19.);
        float slat=solid(abs(strip-.5)-(.23+.18*lock));
        float wave=.5+.5*cos(4.6*face.x+2.4*face.y-t*.79+1.9*j);
        float reflection=G((face.x+.32*face.y-.76-.36*sin(t*.55+j))*6.);
        float rim=ink(sdf,.007);
        vec3 pigment=voice(i);
        vec2 underside=face-vec2(.032,-.033);
        float side=max(abs(underside.x-.5),abs(underside.y-.5))-.5;
        float recess=solid(max(abs(face.x-.50)-.423,abs(face.y-.5)-.421));
        vec3 alloy=mix(pigment,vec3(.82,.79,.64),.32);
        float contact=ink(sdf+.035,.005);
        float age=u2[i];
        float relay=smoothstep(-.08,.16,age)*(1.-smoothstep(.98,1.48,age));
        float crossing=G((face.y-.65+.27*sin(t*.4+j)-.32*face.x)*6.);
        crossing+=relay*G((face.x+.31*face.y-mix(-.24,1.4,smoothstep(0.,1.28,age)))*4.5);
        c=mix(c,pigment*(.065+.21*wave),solid(side));
        vec3 finish=pigment*(.08+.17*wave)+alloy*rim*(.38+.4*wave);
        float slatRound=G((strip-.39)*7.);
        finish=mix(finish,pigment*(.043+.13*wave+slat*(.18+.41*crossing+.30*u3[i]))+
                   alloy*slatRound*(.10+.37*reflection+.56*crossing),recess);
        finish+=alloy*(contact*(.22+.43*wave)+rim*(.18+.58*reflection));
        c=mix(c,finish,solid(sdf));
        c+=pigment*.021*G(max(sdf,0.)*24.);
      }
      return c*(1.-.25*lock);
    }
    vec3 scene(vec2 p) {
      vec3 c=vec3(0.);
      float portrait=1.-smoothstep(.66,1.18,res.x/res.y);
      vec2 stage=rot(1.36*portrait)*p*(1.+.10*portrait);
      if(modes.x>.001) c+=modes.x*blades(stage,false);
      if(modes.y>.001) c+=modes.y*blades(stage,true);
      if(modes.z>.001) c+=modes.z*harmony(p*(1.+.27*portrait));
      return c;
    }
  `), 0, .40]
});
