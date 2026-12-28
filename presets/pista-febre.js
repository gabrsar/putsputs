// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
// 05h47. One cold particle keeps travelling when the whole current collapses.
window.PutsPista.draw(p,a,s,{
 id:'febre',scale:a.shaderScale,count:4,start:5.3,
 update(v,m){
  const dt=v.dt,quiet=v.quiet;
  const follow=(x,y,speed)=>x+(y-x)*-Math.expm1(-speed*dt);
  if(m.pressure===undefined)Object.assign(m,{
   pressure:0,missing:0,lock:0,armed:false,release:10,impact:0,heat:1,
   wave:[-8,0,0],echo:[-8,0,0],trail:[],leader:1.6,spin:1,sense:1,
   twist:0,climb:0,flight:0,
   drift:0,coast:1,orbit:v.t,memory:v.t,lastKick:-5,held:0
  });
  const [,wire,sun,after]=v.weights;
  const manual=a.keyboard?.down?.('d')||(a.mouse?.inside&&a.mouse.pressed);
  if(dt>0){
   // Integrate work. A low level between kicks is too short to suspend the current.
   m.held=manual?m.held+dt:0;
   m.pressure=follow(m.pressure,v.low,v.low>m.pressure?1.85:.34);
   m.missing=v.raw[0]<.16?m.missing+dt:0;
   if(m.held>.14||(m.missing>.64&&m.pressure>.21))m.armed=true;
   const bass=v.strikes[0]&&v.raw[0]>.47&&!quiet;
   if(bass&&!manual&&(m.armed||(sun>.38&&v.time-m.lastKick>2.1))){
    m.impact=(m.armed?Math.max(.78,m.pressure):.4+.36*v.raw[0])*(v.calm ? .24 : 1);
    if(m.armed)m.sense*=-1;
    m.armed=false;m.release=0;m.lastKick=v.time;
   }
   m.release+=dt;
   // Fast transient, slower push of the current. Smooth both to let the layers shear.
   m.climb=follow(m.climb,v.low,v.low>m.climb?11:4);
   m.twist=follow(m.twist,v.high,v.high>m.twist?13:5);
   m.flight=follow(m.flight,v.width*.7+v.mid*.3,2.1);
   m.lock=follow(m.lock,+m.armed,m.armed?(v.calm?1.1:2.9):(v.calm?2.2:8.6));
   m.heat=follow(m.heat,m.armed?0:1,m.armed ? .31 : 2.6);
   m.spin=follow(m.spin,m.sense,2.4);
   m.orbit+=v.step*(1-.69*after);
   m.drift+=v.step*m.spin*(.24+.19*m.pressure);
   m.coast=follow(m.coast,+!quiet,quiet ? .6 : 3);
   m.leader+=(v.step+dt*(1-v.presence)*.34*m.coast)*(.81+.68*v.mid+.34*wire)*m.spin;
   if(v.strikes[1]&&!quiet){
    m.echo=m.wave;
    m.wave=[v.time,m.leader+v.pan*1.8,.38+.62*v.raw[1]];
    // A delayed trace of the actual geometry at an earlier accent, independent of BPM.
    if(!m.trail.length||v.time-m.trail.at(-1).time>.65){
     m.trail.push({time:v.time,orbit:m.orbit});
     if(m.trail.length>40)m.trail.shift();
    }
   }
   const recall=m.trail.findLast(e=>e.time<=v.time-16)??m.trail[0];
   m.memory=follow(m.memory,recall?.orbit??m.orbit,.56);
  }
  v.u1.set([m.lock,Math.min(10,m.release),m.impact,m.heat]);
  v.u2.set([v.time-m.wave[0],m.wave[1],m.wave[2],m.pressure]);
  v.u3.set([v.time-m.echo[0],m.echo[1],m.echo[2],m.leader]);
  v.u4.set([m.orbit,m.memory,m.drift,m.spin]);
  v.u5.set([m.climb,m.twist,m.flight,0]);
 },
 build:({pts})=>[pts(`
 float line=modes.y,sun=modes.z,ghost=modes.w;
 float tall=1.-smoothstep(.63,1.13,res.x/res.y);
 float wings=clamp(res.x/(res.y*1.78),1.,2.35);
 float lock=u1.x,heat=u1.w,leader=u3.w,pressure=u2.w;
 float age=u1.y-.105*z;
 float shock=smoothstep(0.,.22,age)*exp(-1.24*max(0.,age-.26))*u1.z;
 // In every movement the new bass briefly brings back the hot current.
 float wake=smoothstep(.0,.26,age)*exp(-.80*max(0.,age-.42))*u1.z;
 ghost*=1.-smoothstep(.08,.70,wake);
 line*=1.-smoothstep(.0,.65,wake);
 // Low-discrepancy samples along 24 continuous strands. Neighbours share
 // a centreline. A second population makes a translucent sheath around it.
 float slot=mod(i,112.);
 bool silk=slot<24.;
 float braid=floor(slot/3.);
 float filament=mod(slot,3.);
 float slip=0.;
 if(silk){
  float lane=h1(109.+braid);
  x=fract(floor(i/112.)*.61803398875+lane);
  z=.035+.955*fract(.381966*braid+.07);
  slip=filament*.023;
  w=.022+.11*h1(33.+braid)+.055*filament;
  k=.15+.26*k;
 }
 // A separate, dimmer sleeve recalls real geometry. Never interpolate two
 // distant timestamps through all the revolutions between them.
 float memory=step(.765,z);
 float phase=mix(u4.x,u4.y,memory);
 float u=x*TAU;
 float travel=u-u4.z+.29*sin(u*3.+phase*.61);
 float thread=.5+.5*sin(y*TAU+.43*phase);
 float layer=floor(z*10.);
 float V=TAU*(layer+w*w*.96)/10.+travel*2.+.39*sin(5.*travel+.71*phase)+slip;
 float rotor=V+.72*sin(V*2.-u*3.+.4*phase)+.14*sin(9.*V+travel*6.);
 // Wave fronts travel on opposite sides of the fold. The previous one survives.
 float wave=0.;
 for(int j=0;j<2;j++){
  vec3 impulse=j==0?u2.xyz:u3.xyz;
  float q=u-impulse.y;
  float d=impulse.x*2.94;
  float front=G(7.*sin(.5*(q-d)));
  float back=G(7.*sin(.5*(q+d*.87)));
  wave+=mix(front,back,smoothstep(.38,.58,z))*impulse.z*smoothstep(0.,.12,impulse.x)*exp(-1.53*impulse.x);
 }
 wave*=1.-.72*sound.w;
 float fold=.5+.5*sin(3.*u+.59*phase+sin(V*3.+phase*.56));
 float gust=.5+.5*sin(u*5.-u4.z*3.+.7*sin(V+phase*.45));
 float rr=(.105+.19*fold+.043*a.y+.09*wave)*(.62+.38*sin(3.*V+u*2.+phase*.8))
          +.039*sin(12.*travel-4.*V+phase*1.8)*(.2+a.z);
 float r=.754+.135*sin(3.*u+.5*phase)+rr*cos(rotor)+.044*cos(7.*u-1.16*phase)+.081*u5.x;
 float plasma=silk?.002:.011+.24*pow(k,9.)+(.05+.26*fold)*u5.y*pow(k,4.);
 float spark=smoothstep(.952,.998,k)*pow(gust,2.8);
 float loft=spark*(.065+.32*u5.y+.19*wave)*(1.-.7*sound.w);
 r+=(thread-.5)*plasma+.14*wave+loft;
 r=mix(r,1.04+.125*sin(5.*u-phase)+.71*(r-.8),sun);
 // The eclipse has its own shape. Heat is captured by two thin,
 // counter-rotating lips on the rim instead of filling the entire disc.
 float iris=.76+.049*sin(4.*u+phase*.4)+.038*cos(u*7.-.21*phase);
 float lip=.024*sin(8.*u+2.*V)+.27*pow(w,.67)+.065*thread;
 r=mix(r,iris+lip+.33*(r-1.)+.21*loft,sun*.86);
 r+=shock*(.58+.48*k);
 u+=loft*.38;
 p=vec3(cos(u)*r*1.25,sin(u)*r,.22*sin(u*3.+.61*phase+.4)+rr*1.8*sin(rotor)+plasma*(thread-.5));
 p.z+=.21*(2.*z-1.)*u5.z+.08*sin(u*5.+phase)*pressure;
 p.yz=rot((.67*sin(.47*phase)+.33)*(1.-sun*.82))*p.yz;
 p.xz=rot(.36*sin(.242*phase)+.18*sound.y)*p.xz;
 p.xy=rot(.17*phase-.72+shock*.22)*p.xy;
 p*=.94;
 p.y+=.082*sin(2.*p.x+.75*phase);
 p.xy*=1.+.09*ghost*memory;
 p.z+=loft*1.35;
 // A sheet of copper curls around the inner rim, briefly falling into shadow.
 float under=smoothstep(-.44,.54,p.z);
 float crest=G(2.9*cos(V+.38*sin(u*3.+phase*.24)));
 float front=1.-smoothstep(.012,.25,w);
 p.xy*=1.+.023*front*wave;
 float fire=pow(.5+.5*sin(u*7.+.82*phase+sin(3.*V)),5.);
 float glint=pow(.5+.5*cos(3.*u+phase-.14*V),9.);
 vec3 hot=mix(vec3(.96,.021,.002),vec3(1.,.36,.019),.14+fire*.82);
 hot=mix(hot,vec3(1.,.75,.37),pow(1.-w,13.));
 float cool=smoothstep(.51,.89,cos(u*2.-.61*phase-.85+.38*sin(3.*V)));
 vec3 deep=mix(vec3(.021,.065,.62),vec3(.006,.66,1.06),.47+.33*cos(V*3.+phase)+.20*fire);
 c=mix(hot,deep,cool);
 // Light turns from tungsten through violet into pale ice on the delayed shell.
 vec3 late=mix(vec3(.069,.15,.65),vec3(.18,.82,.91),.5+.5*cos(u*3.+V));
 late=mix(late,vec3(.97,.22,.034),.76*pow(gust,2.));
 c=mix(c,mix(late,vec3(.31,.093,.67)+late*.25,memory),ghost*.93);
 c*=.034*(.22+pow(1.-w,3.)*4.6+fire*1.9)*(.46+1.19*fold)*(.89+.35*u5.x+.78*wave);
 c*=mix(1.,.34+.91*ghost,memory);
 c*=mix(1.,.22+1.34*pow(1.-w,5.),ghost);
 c*=mix(.64,1.28,under);
 c*=.82+.44*crest+.52*front;
 c*=1.14-.14*ghost;
 if(silk){
  float filamentLight=.45+.72*glint+.55*pow(gust,3.);
  size=1.39+.55*filament;
  c*=.48*filamentLight*(1.32-.4*filament)*(.75+.65*ghost);
  c+=vec3(.85,.45,.21)*.083*glint*(1.-cool)*(1.-ghost);
 }else{
  size=1.64+.84*thread+2.7*smoothstep(.62,1.65,p.z)*k;
  c*=1.31+spark*(4.+13.*u5.y);
  c+=vec3(.73,.24,.06)*crest*G(15.*w)*.22*(1.-cool)*(1.-ghost);
  if(k>.993){c*=2.18;size+=.56;}
 }
 // The whole surface thins, depth remains. A high transient can only shake the wire.
 vec3 edge=vec3(cos(u)*(.72+.55*w),.004*sin(12.*u+phase*4.)+.024*(w-.5)*sin(u*11.+phase)+.018*(thread-.5),.3*sin(u));
 edge.y+=.05*sin(edge.x*3.2+.49*phase)+a.z*.017*sin(u*17.+V);
 edge.xy=rot(.095*sin(.53*phase))*edge.xy;
 // During the fixed wire movement, turn the plasma edge-on and
 // let the different layers bend independently in the stereo image.
 float pinch=mix(.72*line*(1.-shock),1.,lock);
 edge.y+=(1.-lock)*line*.068*sin(edge.x*4.+phase*.61+.61*layer)*(.63+.49*pressure);
 edge.y+=.046*line*(1.-lock)*cos(3.9*edge.x-1.35*phase+u4.z);
 edge.x*=(1.+.17*line*(1.-lock))*wings;
 edge.z*=1.+line*1.62;
 // Roll onto the long axis of a vertical LED strip as the ring closes.
 float angle=-1.36*tall*sqrt(pinch);
 p=mix(p,edge,pinch);
 p.xy=rot(angle)*p.xy;
 c*=mix(1.,.015+.035*G(edge.x*4.),pow(pinch,1.56));
 float rim=G((r-1.13-shock*.77)*7.);
 c*=1.+shock*(.38+1.4*k+2.7*rim);
 c*=mix(.022,1.,heat);
 if(silk)c*=1.+.66*sun+.52*line;
 c*=1.-.25*smoothstep(.48,.82,lock);
 // Clear a narrow corridor when the cold head crosses a hot fold.
 // Compute its projected location in the same space as the other particles.
 vec2 orbit=vec2(.61*cos(leader),.47*sin(leader));
 orbit*=1.-.16*sun+.11*sin(2.*leader+.3*u4.x);
 orbit=rot(.17*u4.x-.72)*orbit;
 float crossX=sin(leader)*1.17*wings;
 vec2 crossHead=vec2(crossX,.05*sin(crossX*3.2+.49*u4.x)+(.13+.044*line)*cos(leader));
 vec2 head=rot(angle)*mix(orbit,crossHead,pinch);
 float margin=mix(min(1.,.60/screenScale().x+.05),.95,tall*pinch);
 head.x*=margin;
 float separation=length(p.xy*4./max(.5,4.-p.z)-head*(4./3.9));
 c*=.18+.82*smoothstep(.015,.145,separation);
 c*=1.-.31*tall;
 if(z<.012){
  // Individual blue head and a tail lagging in its own direction. It never pinches.
  // On release a handful of neighbours break rank, one after another.
  float rank=floor(max(0.,z-.008)*1750.)+step(.008,z);
  float since=age-.19-.119*rank;
  float caught=smoothstep(0.,.52,since);
  float joinWeight=rank==0.?1.:caught*(1.-smoothstep(1.18,2.26,since))*smoothstep(.18,.65,u1.z);
  float lag=rank==0.?pow(k,.56)*.46:.18+rank*.143+k*.078;
  float path=leader-lag*u4.w;
  vec2 track=vec2(.61*cos(path),.47*sin(path));
  track*=1.-.16*sun+.11*sin(2.*path+.3*phase);
  track=rot(.17*phase-.72)*track;
  float along=sin(path)*1.17*wings;
  vec2 flight=vec2(along,.05*sin(along*3.2+.49*phase)+(.13+.044*line)*cos(path));
  // Leave room for perspective and Rhythm's closest lens even on portrait screens.
  vec2 pathXY=mix(track,flight,pinch);
  pathXY=rot(angle)*pathXY;
  pathXY.x*=margin;
  pathXY+=vec2(w-.5,y-.5)*(.004+.032*lag);
  p=mix(p,vec3(pathXY,.1),joinWeight);
  if(rank==0.){
   size=2.2+7.3*pow(1.-k,14.);
   c=vec3(.001,.69,1.)*2.18*exp(-lag*15.5)*(1.+1.7*ghost);
   if(k<.012){c+=vec3(.24,.98,1.)*2.2;size+=2.8;}
   if(k>.7){c*=.32;size*=1.48;}
  }else{
   vec3 ember=mix(vec3(1.,.28,.036),vec3(.015,.48,.94),smoothstep(.32,1.36,since));
   c=mix(c,ember*exp(-.22*rank)*(.18+.9*pow(1.-k,3.)),joinWeight);
   size=mix(size,2.1+1.3*w,joinWeight);
  }
 }
 `),451000,.82]
});
