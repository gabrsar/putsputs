// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p, a, s */
window.PutsPista.draw(p, a, s, {
  id: 'paralaxe',
  scale: a.shaderScale,
  count: 3,
  start: 3.1,

  update(v, m) {
    if (m.phase === undefined) {
      m.phase = 1.03;
      m.velocity = .53;
      m.hold = 0;
      m.accent = 0;
      m.band = 3;
      m.sector = 0;
      m.sectorTarget = 0;
    }
    if (v.dt > 0) {
      const trend = v.rhythm.energyTrend || 0;
      const phase = m.phase % (3 * Math.PI);
      const pass = phase < 2 * Math.PI;
      const nearAxis = pass && Math.abs(Math.cos(phase)) < .21;
      if (v.attack) {
        m.accent = .55 + .45 * v.hit;
        m.band = (m.band + 1 + Math.floor(v.random() * 8)) % 9;
        // Rotate to a different blade without skipping across the sculpture.
        const direction = Math.abs(v.pan) > .16 ? Math.sign(v.pan) : (v.random() < .5 ? -1 : 1);
        m.sectorTarget = m.sector + direction * (1.05 + 1.65 * v.random());
        if (nearAxis && (v.rhythm.phaseConfidence || 0) > .38) m.hold = .45;
      }
      m.sector += (m.sectorTarget - m.sector) * -Math.expm1(-12 * v.dt);
      m.hold = Math.max(0, m.hold - v.dt);
      m.accent *= Math.exp(-3.7 * v.dt);
      const rate = (.43 + .25 * v.energy + .15 * trend) * (m.hold > 0 ? .2 : 1);
      m.velocity += (rate - m.velocity) * (1 - Math.exp(-2.8 * v.dt));
      m.phase = (m.phase + v.step * m.velocity) % (3 * Math.PI);
    }
    const miss = m.phase >= Math.PI * 2;
    const c = miss ? .25 + .75 * Math.cos(m.phase) ** 2 : Math.cos(m.phase);
    const angle = c * (.22 + .78 * Math.abs(c));
    v.u1.set([angle, Math.cos(m.phase * 2 / 3), m.accent, m.band]);
    v.u2.set([m.sector, 0, 0, 0]);
  },

  build: ({ program }) => [program(`
    out vec3 surfaceNormal, viewRay, stagePoint;
    out vec2 brushing;
    out float shelter;
    flat out vec3 alloy;
    flat out vec3 finish;

    const float camera = 3.7;
    const vec2 section[8] = vec2[8](
      vec2(-.78,1.), vec2(.73,1.), vec2(1.,.48), vec2(1.,-.48),
      vec2(.66,-1.), vec2(-.72,-1.), vec2(-1.,-.43), vec2(-1.,.46)
    );

    vec3 blindArc(float j, float row, float depth) {
      float angle = j * TAU/48.;
      vec2 wheel = vec2(cos(angle), sin(angle));
      float radius = .345 + row * .052;
      float spur = smoothstep(.40, .97, wheel.x) * smoothstep(3., 8., row);
      vec2 hook = wheel * vec2(radius * 1.13, radius * .95);
      hook += vec2(spur*.30, -spur*.24) + vec2(.055*wheel.y, .048*wheel.x*wheel.x);
      // The centre of every blade lies on the reference-camera ray to its drawing.
      return vec3(hook*(1.-depth/camera),depth);
    }
    vec3 doubleArc(float j,float rib) {
      float angle = j*TAU/48.;
      vec2 wheel = vec2(cos(angle),sin(angle));
      float x = (.52+.51*rib)*wheel.x+.105;
      float y = (.082+.238*rib)*wheel.y+.105*(1.-wheel.x*wheel.x)-.060*wheel.x;
      float z = (.47+.54*rib)*sin(angle+.68)+.14*cos(2.*angle);
      return vec3(x*(1.-z/camera),y,z);
    }
    vec3 screenComb(float x, float y, float layer) {
      float z = mix(-.48,.47,layer) + .24*(1.-.57*x*x-y*y)
                + .063*sin(3.3*x+1.6*y+layer*.70);
      float lean = mix(-.057,.049,layer) + (.12+.070*layer)*x + (.11-.09*layer)*y;
      return vec3((x-lean*y)*(1.-z/camera),y*(1.-z/camera),z);
    }

    float bladeDepth(float row,float group,float along){
      return .94*sin(.93*row+group*1.66)+.27*cos(row*1.2-group*1.12)+
             .42*step(6.,row)*step(4.,group)*step(group,5.)+.135*sin(PI*along)*sin(group+row);
    }
    void main() {
      int id = gl_InstanceID/3, face = 6*(gl_InstanceID%3)+gl_VertexID/6;
      int tri = gl_VertexID%6;
      if (face>=16) { gl_Position=vec4(2.,2.,2.,1.);return; }
      float row = float(id/48), j = float(id%48);
      float run = mod(j+2.*row,6.);
      float group = floor((j+2.*row)/6.);
      float seed = h1(row*37.+group+11.);
      float twist = TAU*(j+.5)/48.;
      float cut = mod(j + 48. - floor(row/3.)*2.,48.);
      float tip = smoothstep(4.1,8.2,cut) + 1.-smoothstep(.4,3.7,cut);
      float end = float(tri==1||tri==2||tri==4);
      bool cap=face>=8;
      if(cap) end=float(face>=12);
      float trimStart=run==0.?.105:0.,trimEnd=run==5.?.095:0.;
      float J=j+mix(trimStart,1.-trimEnd,end);
      float along=(run+J-j)/6.;
      float depth=bladeDepth(row,group,along);
      float rib=(row+.5)/9.;
      vec3 eye=blindArc(J,row,depth);
      vec3 blade=doubleArc(J,rib);
      vec3 eyeT=blindArc(J+.05,row,depth)-blindArc(J-.05,row,depth);
      vec3 bladeT=doubleArc(J+.05,rib)-doubleArc(J-.05,rib);

      float layer=float(id/216), k=float((id%216)/3), part=float(id%3);
      float across=(k-35.5)/35.5;
      float h=.67*sqrt(max(.01,1.-pow(abs(across),3.)))*(.91+.09*across);
      float Y=((part+end)/3.*2.-1.)*h+.082*sin(across*3.7);
      float X=(k-35.5)*mix(.0325,.0308,layer);
      // Interior cap fans lie completely inside their continuous blade.
      bool ribbonEnd = end<.5 ? run==0. : run==5.;
      bool combEnd = end<.5 ? part==0. : part==2.;
      if(cap && ((!ribbonEnd && modes.z<.001)||(!combEnd && modes.z>.999))){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      vec3 comb=screenComb(X,Y,layer);
      vec3 combT=screenComb(X,Y+.003,layer)-screenComb(X,Y-.003,layer);
      vec3 T=normalize(normalize(eyeT)*modes.x + normalize(bladeT)*modes.y + normalize(combT)*modes.z + vec3(0.,.00001,0.));
      vec3 B=normalize(vec3(-T.y,T.x,.0001)), N=normalize(cross(T,B));
      float cant=(.17*sin(twist*2.+row*.45)+.11*(seed-.5))*modes.x
                 + (.30*sin(twist+.36*row)+.16)*modes.y
                 + (.48*across+.18*sin(Y*2.-X))*modes.z;
      vec3 crossB=cos(cant)*B+sin(cant)*N,crossN=-sin(cant)*B+cos(cant)*N;
      float shoulder=smoothstep(.005,.26,along)*(1.-.69*smoothstep(.73,1.,along));
      float edgeMass=.54+.65*shoulder+.16*seed;
      vec2 size = modes.x*vec2((.019+.004*mod(row,3.))*max(.004,tip)*edgeMass,
                                (.023+.036*seed)*max(.004,tip)*(.69+.39*shoulder))*(1.-depth/camera) +
                  modes.y*vec2(.009+.0032*rib,.015+.005*rib) +
                  modes.z*vec2(mix(.0102,.0087,layer),.016)*(1.-comb.z/camera);

      int segment=face%8, vertex;
      vec2 profile;
      vec3 normal;
      if (!cap) {
        vertex = (segment + (tri==2||tri==4||tri==5 ? 1:0))%8;
        profile=section[vertex];
        vec2 dv=(section[(segment+1)%8]-section[segment])*size;
        vec2 flank=normalize(vec2(-dv.y,dv.x));
        // Polish rounds the chamfer into the two adjoining faces.
        vec2 bevel=normalize(mix(flank,normalize(profile),.37));
        normal=normalize(crossB*bevel.x+crossN*bevel.y);
      } else {
        int slot=(face%4)*2;
        vertex=(slot+(tri==2||tri==4?1:tri==5?2:0))%8;
        profile=tri==0||tri==3 ? vec2(0.):section[vertex];
        normal=(2.*end-1.)*T;
      }
      vec3 pos=modes.x*eye+modes.y*blade+modes.z*comb+
               crossB*(profile.x*size.x)+crossN*(profile.y*size.y);
      float turn=.5-.5*u1.y,orbit=u1.x*mix(1.,.51,sound.w);
      float yaw=.91*orbit*modes.x+.5*PI*turn*modes.y+.042*orbit*modes.z;
      float roll=(.115*sin(.29*t)-.14)*modes.x+(.5*PI*turn-.08)*modes.y+.13*modes.z;
      float portrait=1.-smoothstep(.63,1.14,res.x/res.y);
      roll+=1.12*(1.-turn)*portrait*modes.y;
      // A neighbouring blade masks the key softbox. Project its short segment
      // onto the plane of the emitter and measure the penumbra in world units.
      vec3 toKey=normalize(vec3(-.39,.64,.73));
      toKey.xy=rot(-roll)*toKey.xy;toKey.xz=rot(-yaw)*toKey.xz;
      float shade=0.;
      if(modes.z<.998){
        for(int neighbour=0;neighbour<4;neighbour++){
          float otherRow=row+(neighbour<2?-1.:1.);
          float otherJ=J+(neighbour%2==0?-.34:.63);
          float otherRun=mod(otherJ+2.*otherRow,6.);
          float otherGroup=floor((otherJ+2.*otherRow)/6.);
          float otherZ=bladeDepth(otherRow,otherGroup,otherRun/6.);
          vec3 caster=modes.x*blindArc(otherJ,otherRow,otherZ)+modes.y*doubleArc(otherJ,(otherRow+.5)/9.);
          vec3 delta=caster-pos;
          float above=dot(delta,toKey);
          float d=length(delta-toKey*max(above,0.));
          float valid=step(0.,otherRow)*step(otherRow,8.)*smoothstep(.006,.036,above);
          shade=max(shade,valid*(1.-smoothstep(.013,.085+.040*max(0.,above),d)));
        }
      }
      shelter=1.-.69*shade*(1.-modes.z);
      pos.xz=rot(yaw)*pos.xz;normal.xz=rot(yaw)*normal.xz;
      pos.x+=.45*orbit*modes.z*pos.z;
      pos.xy=rot(roll)*pos.xy*(1.-.21*turn*modes.y);
      normal.xy=rot(roll)*normal.xy;
      surfaceNormal=normal;viewRay=vec3(0.,0.,camera)-pos;stagePoint=pos;
      brushing=vec2(J+row*.32,profile.x+profile.y*.41);

      vec3 copper=mix(vec3(.65,.036,.010),vec3(.91,.125,.024),seed*.72);
      if(mod(row,4.)<.5)copper=vec3(.65,.61,.51);
      vec3 enamel=mod(row,4.)<1.?vec3(.77,.32,.047):
                  mix(vec3(.020,.22,.37),vec3(.035,.54,.46),.5+.5*cos(twist));
      vec3 foil=mix(mix(vec3(.89,.21,.033),vec3(.59,.045,.14),.5+.5*across),
                    vec3(.007,.049,.103),layer);
      alloy=copper*modes.x+enamel*modes.y+foil*modes.z;
      float impulse=u1.z*G((row-u1.w)*.60)*(.12+.88*pow(.5+.5*cos(twist-u2.x),6.));
      finish=vec3((.82+.18*seed),impulse,(cap?.63:1.)*mix(1.,.46,modes.z*layer));
      // Keep the second sculpture large enough to read during the end-on pass.
      float wide=smoothstep(1.68,2.7,res.x/res.y);
      pos.xy*=1.+modes.y*(.11+.19*wide+.30*portrait)+.055*wide*modes.z;
      vec2 frame=screenScale();
      gl_Position=vec4(frame*pos.xy*min(1.,.79/frame.x)*camera,-.6*pos.z,camera-pos.z);
    }`, `
    in vec3 surfaceNormal, viewRay, stagePoint;
    in vec2 brushing;
    in float shelter;
    flat in vec3 alloy, finish;
    out vec4 col;
    void main(){
      vec3 n=normalize(surfaceNormal),v=normalize(viewRay),r=reflect(-v,n);
      float facing=sat(dot(n,v));
      float key=sat(dot(n,normalize(vec3(-.39,.64,.73))));
      float brushed=.93+.07*cos(brushing.y*48.+2.6*sin(brushing.x*1.7));
      vec3 pigment=alloy*brushed*finish.x;
      float upper=G((r.y-.48+.21*r.x+.14*stagePoint.y)*3.35);
      float strip=G((r.x+.38+.39*r.y-.16*stagePoint.x)*9.);
      float skim=G((r.y+.43-.23*r.x)*19.);
      float cavity=.80+.20*smoothstep(-.82,.71,stagePoint.z);
      vec3 radiance=pigment*(.036+.34*key+.34*upper)*cavity*shelter;
      vec3 reflected=mix(pigment,vec3(.86,.89,.85),.10+.27*pow(1.-facing,3.));
      radiance+=reflected*(.54*upper+.94*strip+.87*skim)*finish.z*mix(.55,1.,shelter);
      radiance+=pigment*finish.y*(.30+.71*key)+vec3(.16,.28,.35)*.27*pow(1.-facing,3.);
      col=vec4(radiance,1.);
    }`), 1296, .42, true]
});
