// One message per encounter. Keep telemetry fixed while the pilot reads it.
function scheduleSign(s,a,m,unit){
 if(m.dt>0)s.fps=s.fps==null?1/m.dt:s.fps+(1/m.dt-s.fps)*-Math.expm1(-m.dt/.8);
 if(s.sign&&s.sign.depth!==s.depth){s.previousDepthSign=s.sign.isDepth;s.sign=null;}
 if(!s.sign&&s.depth>=s.nextSign){
  const index=s.signCount++,layout=(index+(s.signOffset??0))%5;
  s.sign={depth:s.depth,index,layout,arrival:s.embers,label:''};
  s.nextSign=s.depth+17+Math.floor(7*unit(s.root.id+832));
 }
 const board=s.sign;
 if(!board)return;
 const player=globalThis.avsPlayer;
 const station=player?.currentStation?.name;
 const source=station||((player?.sequenceTrack||player?.currentTrack)&&a.sourceName)||'';
 const lang=globalThis.PutsI18n?.language;
 if(board.label&&board.source===source&&board.language===lang)return;
 board.language=lang;
 const textFor=(key,english)=>globalThis.PutsI18n?.t(key)??english;
 board.source=source;
 const title=source&&source!=='UNKNOWN'?String(source).replace(/\.(mp3|wav|m4a|ogg|flac|opus|aiff?|aac|webm)$/i,'').trim().toUpperCase():'';
 const credits=title?(station?textFor('RÁDIO','RADIO')+'  ':'')+title:'';
 // The first sign can already be in view when playback starts.
 const bpm=a.rhythm?.confidence>.4&&a.rhythm.bpm>0?Math.round(a.rhythm.bpm)+' BPM':'';
 const level=String(s.depth+1).padStart(3,'0');
 const depth=globalThis.PutsI18n?.t('NÍVEL FRACTAL {level}',{level})??'FRACTAL LEVEL '+level;
 const first=({1:depth,5:textFor('USE OS ATALHOS!','USE HOTKEYS!'),18:textFor('AUMENTE ATÉ 11!','TURN IT TO 11!'),19:textFor('CUIDADO COM O VÃO','MIND THE GAP'),25:textFor('VEJA SUA MÚSICA','WATCH YOUR MUSIC')})[s.root.world];
 const labels=[credits||first||textFor('VEJA SUA MÚSICA','WATCH YOUR MUSIC'),s.previousDepthSign?textFor('VEJA SUA MÚSICA','WATCH YOUR MUSIC'):depth,
  bpm||textFor('USE OS ATALHOS!','USE HOTKEYS!'),textFor('AUMENTE ATÉ 11!','TURN IT TO 11!'),credits||textFor('CUIDADO COM O VÃO','MIND THE GAP'),
  s.fps?Math.round(s.fps)+' FPS':textFor('OLHE PARA BAIXO','LOOK DOWN'),bpm?textFor('USE OS ATALHOS!','USE HOTKEYS!'):textFor('VEJA SUA MÚSICA','WATCH YOUR MUSIC'),
  textFor('VEJA SUA MÚSICA','WATCH YOUR MUSIC'),textFor('MAIS UM TÚNEL','ONE MORE TUNNEL'),textFor('SEM FREIOS NO ESPAÇO','NO BRAKES IN SPACE'),
  textFor('JÁ CHEGAMOS?','ARE WE THERE YET?'),depth,textFor('TENTE O MENOR','TRY THE SMALL ONE'),credits||textFor('ESCUTE BEM','LISTEN CLOSER'),
  textFor('PISO NÃO ENCONTRADO','FLOOR NOT FOUND'),textFor('OU ENCOLHE OU VOLTA','GO SMALL OR GO HOME'),bpm||textFor('SIGA A BATIDA','KEEP THE BEAT'),
  textFor('INFINITO À FRENTE','INFINITY AHEAD'),textFor('OS GRAVES POUSARAM','THE BASS HAS LANDED'),textFor('CUIDADO COM A TURBINA','MIND THE TURBINE')];
 const value=labels[board.index%labels.length];
 board.isDepth=value===depth;
 board.label=value;
 // Only shorten long track names. Never cut a diacritic or a conjunct in half.
 if(credits&&value===credits&&value.length>23){
  const glyphs=typeof Intl.Segmenter==='function'
   ?Array.from(new Intl.Segmenter(lang).segment(value),item=>item.segment):Array.from(value);
  if(glyphs.length>23)board.label=glyphs.slice(0,22).join('')+'…';
 }
}
function foundryVertex(){return `
void buildRealm(){
 if(C.x==30.){
  // Flex the lip in 3D, then let the camera pass through its LED lattice.
  float x=uv.x-.5;
  float range=C.z,layoutId=abs(C.y)-1.;
  float side=sign(C.y);
  float bow=smoothstep(.33,1.42,range);
  float width=layoutId==0.?1.09:layoutId==1.?.71:layoutId==2.?.865:layoutId==3.?.63:.79;
  float height=layoutId==3.?.203:layoutId==2.?.108:.147;
  float curl=layoutId==1.?.57:layoutId==4.?.015:.26;
  vec2 offset=vec2(width*x,height*(uv.y-.5)-side*curl*x*x*bow);
  float turnBy=layoutId==3.?.69:layoutId==4.?-.42:.113;
  offset=turn(turnBy*side*bow)*offset;
  vec3 eye=vec3(0.,0.,-pose.z);
  float dEye=range>.165?range:.165*exp((range-.165)*3.2);
  vec3 d=vec3(A.xy+offset*A.w,A.w*(max(.047,dEye)+.22*x*x*bow));
  world=eye+d;
  st=vec4(uv,B.z,0.);
  gl_Position=seaProject(d);
  return;
 }
 if(C.x>=20.){buildAtlas();return;}
 float u=uv.x,v=uv.y;
 vec3 pos=vec3(0.);
 float a=u*tau;
 vec2 circle=vec2(cos(a),sin(a));
 st=vec4(uv,0.,0.);
 if(C.x==19.){
  // A turned jamb. Recesses at .25 and .36 receive the two moving planes.
  const vec2 section[7]=vec2[7](vec2(.841,.153),vec2(.747,.17),
   vec2(.717,.211),vec2(.744,.289),vec2(.741,.337),vec2(.77,.416),vec2(.832,.47));
  vec2 rz=section[int(v*6.+.5)];
  float lane=(u+B.y)/B.z;
  float angle=tau*lane+C.z;
  pos=vec3(rz.x*vec2(cos(angle),sin(angle)),rz.y);
  st=vec4(lane,v,rz);
 }else if(C.x==10.){
  float t=B.x,i=B.y,n=B.z,k=C.y;
  float h=clamp(v*1.5-.25,0.,1.),phi=i*tau/n;
  float seat=.019*abs(2.*v-1.);
  float arc=(u-.5)*tau/n;
  vec2 local;
  if(k==2.||k==3.||k==9.){
   float y=sin(3.141593*(u-.5));
   float tooth=k==9.?.115*sin(y*12.56637)*(1.-y*y):0.;
   local=vec2(mix(tooth,sqrt(max(0.,1.-y*y)),h),y);
   if(k==3.){
    float tilt=t*1.570796;
    pos=vec3(1.+.09*t-(1.-local.x)*cos(tilt),y,seat+.096*(1.-local.x)*sin(tilt));
   }else pos=vec3(local.x+t*(k==9.?1.18:1.04),y,seat);
   pos.xy=turn(phi)*pos.xy;
  }else if(k==6.||k==7.||k==12.){
   float shift=2.*(i+.5)/n-1.;
   float tilt=k==6.?t*1.47:0.;
   float y=(2.*h-1.)/n*(k==7.?.2:1.);
   local=vec2(u*2.-1.,shift+y);
   if(k==12.){
    // Alternating telescoping tongues slide into opposing pockets.
    float side=mod(i,2.)*2.-1.;
    pos=vec3(local.x+side*t*2.065,local.y,seat);
   }else pos=vec3(local.x,shift+y*cos(tilt)+sign(shift)*1.03*t,seat+.47*y*sin(tilt));
  }else if(k==1.||k==10.){
   float twist=(k==1.?.58:-.93)*(1.-h);
   local=vec2(cos(arc+twist),sin(arc+twist))*h;
   float radius=mix(h,1.045,t);
   float az=phi+arc+twist*(1.-t)+(k==1.?.97:-1.42)*t;
   pos=vec3(vec2(cos(az),sin(az))*radius,seat+.024*h);
  }else if(k==11.){
   // Three concentric courses, each receding into the next.
   float course=floor(i/6.);
   float radius=(course+h)/3.;
   float angle=(u+mod(i,6.))*tau/6.+course*.34;
   local=radius*vec2(cos(angle),sin(angle));
   angle+=(1.-course)*t*1.2;
   pos=vec3(vec2(cos(angle),sin(angle))*mix(radius,1.05,t),seat+.034*(2.-course));
  }else{
   local=vec2(cos(arc),sin(arc))*h;
   if(k==8.){
    float tilt=t*1.57;
    pos=vec3(1.+.12*t+(local.x-1.)*cos(tilt),local.y,seat+.104*(1.-local.x)*sin(tilt));
   }else if(k==14.){
    // Outward lift and fold of a ribbed fan about its outer edge.
    pos=vec3(mix(local.x,1.06,t),local.y*(1.-.7*t),seat+.075*t*(1.-h));
    phi-=t*.81;
   }else{
    pos=vec3(local+vec2(t*1.04,0.),seat+.026*h);
    if(k==5.)phi+=.785398+.37*t;
    if(k==13.)phi+=.785398-.63*t;
   }
   pos.xy=turn(phi)*pos.xy;
  }
  info.z=length(local);
  st=vec4(u,h,pos.xy);
  pos.xy=turn(C.z)*pos.xy;
  pos*=.809;
 }else if(C.x==11.){
  vec2 q=sign(vec2(cos(a+.785398),sin(a+.785398)));
  float base=clamp(3.*v-1.,0.,1.);
  float sides=clamp(3.*min(v,1.-v),0.,1.);
  pos=vec3(B.x*base,B.y*q.x*sides,B.z*q.y*sides);
  pos.xy=turn(C.z)*pos.xy;
  st=vec4(4.*u,base,sides,B.x);
  if(C.y>=11.)st.zw=q*sides;
 }else if(C.x==12.){
  float t=3.141593*v;
  pos=vec3(circle*sin(t),cos(t));
  if(C.y==4.||C.y==3.){
   pos*=.86+.15*sin(dot(pos,vec3(5.,4.,7.))+C.w)+.07*sin(dot(pos,vec3(-7.,3.,8.)));
   pos.yz=turn(C.z*.73)*pos.yz;
  }
  atlasNormal=pos/max(abs(B.xyz),vec3(.00001));
  atlasNormal.xy=turn(C.z)*atlasNormal.xy;
  pos*=B.xyz;pos.xy=turn(C.z)*pos.xy;
 }else if(C.x==13.){
  vec3 dir=normalize(B.xyz-A.xyz);
  vec3 t=normalize(cross(dir,abs(dir.z)<.96?vec3(0.,0.,1.):vec3(1.,0.,0.)));
  pos=(B.xyz-A.xyz)*(v/A.w)+(t*circle.x+cross(t,dir)*circle.y)*mix(1.,B.w,v);
 }else if(C.x==14.){
  pos=vec3(circle*(1.+(v-.5)*B.z),0.);
  pos.yz=turn(B.y)*pos.yz;pos.xy=turn(B.x)*pos.xy;
 }else if(C.x==18.){
  vec2 across=vec2(-sin(C.z),cos(C.z));
  world=mix(A.xyz,B.xyz,u)+vec3(across,0.)*(2.*v-1.)*mix(A.w,C.w,u);
  gl_Position=seaProject(world+vec3(0.,0.,pose.z));return;
 }else if(C.x==15.){
  // Faceted tapered ice, quartz, bell and mushroom canopies.
  float h=v,r=1.-v;
  if(C.y==8.){
   r=v<=.75?.9+.1*v:4.*(1.-v);
   h+=.11*v*cos(a);
  }else if(C.y==9.||C.y==10.){
   h=sqrt(max(0.,1.-sq(v)));r=v*(1.+.067*sin(8.*a+C.w));
   h+=.07*sin(6.*a+score.w*2.)*v*v;
  }
  pos=vec3(h*B.x,r*B.y*circle.x,r*B.z*circle.y);
  pos.xy=turn(C.z)*pos.xy;
 }else{
  pos=vec3(turn(C.z)*((2.*uv-1.)*B.xy),0.);
 }
 world=A.xyz+A.w*pos;
 vec3 d=world-vec3(0.,0.,-pose.z);
 gl_Position=seaProject(d);
}
`}

function foundryFragment(){return `

uniform vec4 reactor;
// Fixed banks of light project into the shaft. Bass opens a wide pool,
// treble cuts thin blades, attacks briefly expose the grain of the wall.
vec3 projectMusic(float angle,float z,float seed){
 float bank=fract(angle*2./tau+.043*seed)*17.;
 int column=clamp(int(bank),0,16);
 float energy=stationBands[column];
 float phase=seed+floor(bank)*2.39996;
 float mount=.76+1.94*fract(phase*.183);
 float y=z-mount;
 float x=fract(bank)-.5;
 float aim=x-.21*sin(phase+tau*reactor.z)*y;
 float flare=exp(-22.*abs(y)-26.*abs(x));
 float cone=exp(-abs(aim)*mix(15.,4.,sat(y)))*smoothstep(-.09,.16,y)*exp(-1.57*abs(y));
 float lamp=.14+.86*sq(energy);
 vec3 amber=vec3(1.,.349,.045),ice=vec3(.047,.61,1.);
 vec3 color=mix(amber,ice,smoothstep(3.,14.,bank));
 float blade=exp(-42.*abs(aim))*reactor.y*smoothstep(0.,.11,y)*exp(-1.21*abs(y));
 float level=(.67*energy+.56*reactor.w)*(.27+.73*smoothstep(.04,.59,fract(phase*.37)));
 return color*((1.62*cone+flare*4.6)*lamp+1.2*blade)*level
  +amber*.14*reactor.x*pow(.5+.5*cos(3.*angle+seed+z),3.)
  +ice*.237*reactor.y*pow(.5+.5*cos(5.*angle-seed-1.24*z),6.);
}
uniform sampler2D lettering;
vec4 billboard(){
 vec2 p=st.xy,w=max(fwidth(p),vec2(.0001));
 float x=p.x,y=p.y;
 float cut=abs(y-.5);
 float kind=abs(tag.y)-1.;
 float side=min(x,1.-x);
 float edge=min(.405-cut,4.*side-.18-.31*cut);
 if(kind==1.)edge=.403-length(vec2(max(abs(x-.5)-.37,0.)*3.8,cut));
 if(kind==2.)edge=min(.41-cut,5.*side-.08);
 if(kind==3.)edge=min(.435-cut,3.*side-.038-.56*cut);
 if(kind==4.)edge=min(.399-cut,4.*side-.11-.37*y);
 float aa=min(.19,max(w.y,3.*w.x));
 float body=smoothstep(-aa,aa,edge);
 float bevel=line(edge-.022,.012,aa);
 float fine=1.-smoothstep(.009,.029,w.x);
 vec3 ink=tag.y>0.?vec3(.015,.92,1.):vec3(1.,.24,.045);
 if(kind==1.)ink=vec3(.18,1.,.54);
 if(kind==2.)ink=vec3(.94,.54,.04);
 if(kind==3.)ink=vec3(.73,.27,1.);
 float wave=exp(-sq(9.*(x-tag.w)))*info.w;
 float chase=exp(-sq(3.9*(x-tag.w)))*info.w;
 float scan=comb(y*31.,.11,w.y*31.);
 float header=comb(48.*x,.28,48.*w.x)*line(cut-.358,.014,w.y);
 float u=(x-.765)/.134;
 float drive=stationBands[clamp(int(floor(u*17.)),0,16)];
 float height=.024+.248*sat(drive+.41*wave);
 float bars=comb(17.*u-.5,.338,17.*fwidth(u)*.65)*line(cut,height,w.y);
 bars*=smoothstep(0.,.02,u)*(1.-smoothstep(.98,1.,u));
 vec2 grid=p*vec2(171.,27.);
 float resolve=1.-smoothstep(.14,.48,w.y*27.);
 vec2 glyph=mix(p,(floor(grid)+.5)/vec2(171.,27.),resolve);
 vec2 letter=vec2((glyph.x-.105)/.626,(.786-glyph.y)/.572);
 float type=texture(lettering,letter).a;
 float dotMask=1.-smoothstep(.31,.47,length(fract(grid)-.5));
 float dots=mix(1.,dotMask,resolve*.86);
 float mark=type*dots+bars;
 float graphic=(1.+info.y)*bevel+fine*(.54+info.y)*header+mark;
 float beam=exp(-abs(edge)*22.)+.27*exp(-abs(edge)*9.);
 vec3 emission=ink*(.048*body+.21*beam+.61*graphic+.51*chase*body+.15*info.y*body);
 emission+=vec3(.89,.98,1.)*(.58*mark+.22*bevel+wave*(.38*body+.57*graphic));
 emission*=1.-.21*scan;
 // Resolve the film into individual floating emitters before the near plane.
 float dissolve=kind==0.?1.-smoothstep(.22,.91,tag.z):0.;
 vec2 sub=fract(grid)-.5;
 float seed=grain(floor(grid)+.5);
 // A domed emitter has a hot core, an annular bezel and a soft phosphor halo.
 // A radial trail extends from the previous projected centre, with per-LED decay.
 float spread=max(0.,.41-tag.z);
 float r=length(sub);
 float core=exp(-55.*r*r);
 float lens=exp(-13.*r*r);
 float rim=exp(-89.*sq(r-.285));
 vec2 radial=normalize(grid-vec2(85.5,13.5)+vec2(.0001));
 float back=clamp(-dot(sub,radial),0.,.47);
 float tail=exp(-67.*dot(sub+back*radial,sub+back*radial)-back*4.);
 float afterglow=exp(-max(0.,-tag.z)*(3.1+5.*seed));
 vec3 phosphor=ink*(.61*lens+.16*rim+.16*exp(-3.8*r*r)+tail*spread*.64);
 phosphor+=vec3(1.,.89,.73)*core+.22*ink*exp(-94.*dot(sub+.096,sub+.096));
 float outputLight=(.14+.71*seed*seed+.68*type)*afterglow;
 vec3 light=mix(emission,phosphor*outputLight,dissolve);
 return vec4(light,mix(.79*body+.16*mark,.16*lens*afterglow,dissolve))*st.z;
}
float exposure(){
 vec2 p=gl_FragCoord.xy/view.xy-.5;
 return 1.-.44*pose.y*smoothstep(.025,.47,dot(p,p));
}
// Six approach lanes around the drum. The ships lift from these same pads.
vec3 hangar(float u,float z,float spin,float signal){
 vec2 cell=vec2((u+spin/tau)*6.,z);
 vec2 panel=cell*vec2(4.,5.);
 vec2 aa=fwidth(panel);
 vec2 w=fwidth(cell);
 float seam=comb(panel.x,.018,aa.x)+comb(panel.y,.017,aa.y);
 float edge=comb(panel.y+.033,.014,aa.y);
 vec3 steel=mix(vec3(.067,.104,.136),vec3(.246,.273,.29),grain(floor(panel)+.5));
 steel*=1.-.34*seam+.16*edge;
 vec2 p=fract(cell)-.5;
 float rail=line(abs(p.x)-.413,.012,w.x);
 float lights=comb(panel.y*1.6,.16,aa.y*1.6)*rail;
 steel+=vec3(.56,.86,1.)*(.19*rail+lights*(.46+.37*signal));
 float lane=line(p.x,.014,w.x)*comb(z*8.,.21,w.y*8.);
 vec2 deck=vec2(p.x*.86,p.y-.092);
 float R=length(deck),fw=max(w.x,w.y);
 float bay=1.-smoothstep(.237-fw,.24+fw,R);
 float rim=line(R-.231,.007,fw)+line(R-.195,.004,fw);
 float guide=line(abs(deck.x)-.06,.013,fw)*line(deck.y,.089,fw)
  +line(deck.x,.058,fw)*line(deck.y,.011,fw);
 float flash=comb(cell.y*.5-score.w*.29,.12,w.y*.5);
 vec3 amber=vec3(.99,.436,.064);
 vec3 paint=mix(vec3(.52,.82,1.),amber,step(.5,fract((floor(cell.x)+floor(cell.y))*.5)));
 // Alternate round pads with recessed cargo hatches.
 float cargo=step(.5,fract((floor(cell.x)+floor(cell.y))*.5));
 float hatch=max(abs(deck.x)*.82,abs(deck.y)*1.26);
 float recessed=1.-smoothstep(.153-fw,.156+fw,hatch);
 float grille=comb(deck.x*24.,.29,24.*w.x)*recessed;
 float trim=line(hatch-.173,.008,fw);
 steel=mix(steel,vec3(.039,.058,.078)+.065*steel,bay*(1.-cargo));
 steel=mix(steel,vec3(.043,.064,.077)+grille*vec3(.047,.045,.035),recessed*cargo);
 steel+=amber*cargo*(.51*trim+.24*grille*flash);
 rim*=1.-cargo;guide*=1.-cargo;
 steel+=paint*(.45*lane*(1.-bay)+.73*guide+rim*(.62+.34*flash));
 steel+=paint*exp(-58.*abs(R-.226))*.19*(1.-cargo);
 return steel;
}
vec3 dye(float k){
 if(k==11.)return vec3(.16,.72,1.);
 if(k==1.)return vec3(1.,.49,.066);
 if(k==2.)return vec3(.58,.88,1.);
 if(k==3.)return vec3(1.,.15,.015);
 if(k==4.)return vec3(.68,.59,1.);
 if(k==5.)return vec3(.97,.73,.42);
 if(k==6.)return vec3(1.,.8,.67);
 if(k==7.)return vec3(.16,.98,1.);
 if(k==8.)return vec3(.88,.26,1.);
 if(k==9.)return vec3(.086,.93,.79);
 return vec3(.8,1.,.157);
}
vec3 realmWall(float k,float u,float z,float spin,float seed,float heat){
 if(k>=12.)return atlasWall(k,u,z,spin,seed,heat);
 if(k==11.)return hangar(u,z,spin,heat);
 float t=score.w;
 float angle=u*tau+spin;
 vec2 side=vec2(cos(angle),sin(angle));
 vec2 p=vec2(angle*.15915494,z);
 vec2 q=side*4.7+vec2(z*3.,.82*z)+seed;
 float f=rock(q),b=rock(q*3.7);
 vec3 c=vec3(.035,.059,.092);
 if(k==1.){
  // Cast slabs with formwork joints, tie holes and worn safety stripes.
  vec2 tile=vec2(p.x*7.,z*1.36);
  vec2 w=fwidth(tile),slab=abs(fract(tile)-.5);
  float joint=comb(tile.x,.007,w.x)+comb(tile.y,.008,w.y);
  float hole=1.-smoothstep(.009,.017+max(w.x,w.y),length(slab-vec2(.395,.354)));
  float grit=grain(q*27.);
  c=vec3(.55,.498,.414)*(.28+.36*f+.21*b+.19*grit+.12*grain(floor(tile)+.5));
  c*=1.-.41*joint-.64*hole;
  float tape=line(slab.x-.441,.035,w.x);
  float angle=tile.y*8.+tile.x*6.;
  float stripe=comb(angle,.23,fwidth(angle));
  c=mix(c,mix(vec3(.046,.041,.029),vec3(.91,.51,.061),stripe),tape*(.38+.54*b));
 }else if(k==2.){
  float frost=rock(q*.71+f*.63);
  float ridge=pow(1.-abs(2.*frost-1.),8.);
  c=mix(vec3(.029,.106,.248),vec3(.67,.87,.99),smoothstep(.33,.87,frost));
  c+=vec3(.16,.32,.43)*ridge*b;
 }else if(k==3.){
  float magma=rock(q*1.4+vec2(t*.16,-t*.46)+f);
  float hot=abs(magma-.48);
  c=vec3(.115,.026,.021)*(f+.31)+vec3(1.,.09,.006)*exp(-14.*hot);
  c+=vec3(1.,.54,.023)*exp(-49.*hot)*(.59+heat+b);
 }else if(k==4.||k==7.){
  float stars=pow(grain(q*32.),19.);
  c=vec3(.009,.012,.042)+pow(f,4.)*(k==4.?vec3(.38,.124,.57):vec3(.013,.28,.49));
  c+=vec3(.77,.86,1.)*stars;
 }else if(k==5.){
  // Asphalt, a raised sidewalk, dashed lanes and zebra crossings.
  vec2 city=vec2(p.x*5.,z*.94);
  vec2 uv=abs(fract(city)-.5),w=fwidth(city);
  float crossRoad=1.-smoothstep(.069,.087+w.y,uv.y);
  float street=1.-smoothstep(.15,.164+w.x,uv.x);
  float curb=line(uv.x-.163,.009,w.x)*(1.-crossRoad)+line(uv.y-.084,.009,w.y)*(1.-street);
  float stripes=comb(city.x*29.,.29,w.x*29.)*line(uv.y-.122,.026,w.y)*street;
  float dash=comb(z*9.,.23,fwidth(z)*9.)*line(uv.x,.005,w.x)*(1.-crossRoad);
  float yellow=line(uv.x-.136,.004,w.x)*(1.-crossRoad);
  vec3 road=vec3(.047,.052,.063)*(.53+.67*grain(q*31.)+.41*b);
  vec3 walk=vec3(.179,.203,.221)*(.63+.47*f);
  c=mix(walk,road,max(street,crossRoad))+.084*curb;
  c+=vec3(.84,.82,.69)*(.72*stripes+dash)+vec3(.86,.44,.08)*yellow;
  float traffic=comb(z*1.85-sign(fract(city.x)-.5)*t*.37,.036,fwidth(z)*1.85);
  c+=vec3(.96,.235,.044)*line(uv.x-.065,.013,w.x)*traffic;
 }else if(k==6.){
  vec2 wind=q*.53+vec2(f,t*.097);
  float billow=rock(wind),sun=.5+.5*dot(side,vec2(-.64,.768));
  float bank=smoothstep(.29,.76,billow+.086*b);
  vec3 sky=mix(vec3(.091,.19,.357),vec3(.75,.38,.24),sun*sun);
  float shade=rock(wind+vec2(.31,-.24));
  vec3 cloud=mix(vec3(.12,.152,.286),vec3(1.,.857,.767),sat(.52+1.7*(billow-shade)+.26*sun));
  c=.84*mix(sky,cloud,bank)+vec3(.25,.35,.65)*pow(b,3.)*(.8+score.z);
 }else if(k==8.){
  c=vec3(.119,.04,.23)*(.45+f)+vec3(.09,.37,.51)*pow(b,3.);
 }else if(k==9.){
  float ray=pow(.5+.5*sin(32.*angle+2.*f+z*.85+t*.29),6.);
  c=vec3(.006,.043,.111)+vec3(.013,.199,.26)*(f*f+ray*.53);
 }else{
  c=vec3(.009,.056,.051)+vec3(.047,.32,.141)*pow(f,2.)+vec3(.5,.64,.064)*pow(b,6.);
 }
 return c*(.96-.32*smoothstep(2.,4.,z))+.073*dye(k)*(1.+heat)*exp(-z*1.6);
}
vec4 paintRealm(){
 if(tag.x==30.)return billboard();
 if(tag.x>=20.)return paintAtlas();
 float k=tag.y,t=score.w,seed=tag.w;
 vec3 rgb=dye(k);
 float depth=world.z+pose.z;
 if(tag.x==18.){
  float axial=st.x,beam=abs(st.y*2.-1.);
  float fan=exp(-5.6*beam*beam)*sq(1.-axial);
  float filament=exp(-31.*abs(beam-.31))+.8*exp(-42.*beam);
  float lamp=exp(-38.*axial-2.*beam);
  vec3 tint=mix(vec3(1.,.295,.041),vec3(.072,.651,1.),tag.y);
  return vec4(info.w*(tint*(fan+.24*filament*(1.-axial)+lamp)+vec3(.65,.769,.95)*lamp),1.);
 }
 if(tag.x==16.){
  vec2 q=st.xy*2.-1.;
  float d=dot(q,q),intensity=info.z*smoothstep(.25,2.4,depth);
  float glow=.36*exp(-4.*d)+.7*exp(-26.*d);
  if(k==35.)return vec4(intensity*(vec3(1.74,.215,.032)*glow+vec3(.67,.88,1.)*exp(-17.*d)),1.);
  if(k==6.){
   float puff=rock(q*2.3+vec2(seed,t*.11));
   glow=.56*(1.-smoothstep(.04,.93,d+.69*(.55-puff)))*(.34+puff);
   rgb=mix(vec3(.147,.279,.65),rgb,smoothstep(.43,.76,puff));
  }else if(k==2.)glow+=.64*(1.-smoothstep(.015,.24,d));
  return vec4(rgb*glow*intensity,1.);
 }
 vec3 N=tag.x==12.?normalize(atlasNormal):normalize(cross(dFdx(world),dFdy(world)));
 vec3 V=normalize(vec3(0.,0.,-pose.z)-world);
 if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(-.47,.76,-.66));
 float light=sat(dot(N,L)),rim=pow(1.-sat(dot(N,V)),2.);
 float glint=pow(sat(dot(normalize(V+L),N)),13.);
 vec2 uv=st.xy;
 float grainy=grain(uv*27.+seed);
 vec3 c=rgb*(.26+.7*light)+.2*glint;
 if(k>=31.&&k<=34.){
  vec3 hull=k==31.?vec3(.81,.843,.82):k==32.?vec3(.048,.237,.32):k==33.?vec3(.97,.31,.048):vec3(.08,.74,1.);
  c=hull*(.38+.73*light)+glint*.49;
  if(k==32.)c+=vec3(.19,.68,1.)*(.19+.75*rim);
  if(k==34.)c+=vec3(.44,.85,1.)*(.68+score.z*.31);
 }else if(tag.x==19.){
  float phase=info.x,alarm=info.w;
  float lane=uv.x*(mod(k,3.)==0.?12.:16.);
  float w=fwidth(lane),z=uv.y,dz=fwidth(z);
  float sector=abs(fract(lane)-.5);
  float outer=1.-smoothstep(.16,.19,z);
  float cut=comb(lane,.034,w);
  float rail=line(z-.34,.029,dz)+line(z-.68,.027,dz);
  float brass=line(z-.12,.035,dz)+line(z-.815,.032,dz);
  float vents=comb(lane*5.,.243,w*5.)*line(z-.532,.085,dz);
  float pin=length(vec2(sector,(z-.077)*2.4));
  float nut=line(pin-.072,.039,fwidth(pin));
  float lamp=line(z-.249,.045,dz)*(1.-smoothstep(.21,.26+w,sector));
  float check=smoothstep(.0,.15,phase-fract(floor(lane)*.25));
  vec3 beacon=mix(vec3(1.,.41,.055),vec3(.078,1.,.85),check);
  beacon=mix(beacon,vec3(1.55,.041,.009),alarm);
  vec3 casing=mix(vec3(.049,.083,.114),vec3(.285,.372,.39),.3+.6*outer+.15*grainy);
  casing=mix(casing,vec3(.8,.47,.158),sat(brass+.51*nut+.16*rail));
  c=casing*(.37+light*.73+rim*.36)*(1.-.76*cut-.21*vents)*(1.-.62*rail);
  c+=glint*vec3(.53,.63,.76)+beacon*(lamp*1.6+vents*.42+.19*rail+.38*exp(-17.*abs(z-.25)));
  // Moving shoes withdraw from the sill. A burnished piston and
  // a dark pocket stay in the tunnel after the leaves are gone.
  float guide=line(sector,.114,w)*line(z-.56,.19,dz);
  float piston=line(sector,.057,w)*line(z-.615,.129,dz);
  float shoe=line(z-.43-.245*phase,.046,dz)*line(sector,.135,w);
  c=mix(c,vec3(.016,.034,.037),guide*.89);
  c+=piston*(.24+.67*exp(-55.*sector))*vec3(.77,.82,.87)+shoe*vec3(.62,.36,.134);
  c+=vec3(.47,.77,.96)*line(z-.972,.015,dz);
 }else if(tag.x==10.){
  float rad=length(st.zw);
  if(rad>1.001)discard;
  float metal=info.z,u=uv.x,v=uv.y;
  // Reconstruct local distance across long straight sliders. Interpolated
  // radius would kink the inlay at each diagonal of the coarse mesh.
  if(k==2.||k==3.||k==9.){
   float y=sin(3.141593*(u-.5));
   float tooth=k==9.?.115*sin(y*12.56637)*(1.-y*y):0.;
   metal=length(vec2(mix(tooth,sqrt(max(0.,1.-y*y)),v),y));
  }
  float dm=fwidth(metal);
  float edgeDist=min(min(u,1.-u),min(v,1.-v));
  float bevel=line(edgeDist-.024,.018,fwidth(edgeDist));
  float seam=line(edgeDist,.014,fwidth(edgeDist));
  float rimBand=line(metal-.78,.049,dm);
  float trim=line(metal-.73,.011,dm)+line(metal-.832,.012,dm);
  float inner=line(metal-.288,.017,dm)+line(metal-.242,.009,dm);
  float slot=abs(u-.5);
  float stud=length(vec2(slot-.296,(v-.69)*1.4));
  float rivet=line(stud-.039,.018,fwidth(stud));
  float key=comb(u*8.,.229,8.*fwidth(u))*rimBand;
  float strip=line(slot-.396,.012,fwidth(u))*(1.-smoothstep(.22,.32,abs(v-.46)));
  float wear=grain(vec2(u*3.,v*97.));
  float family=mod(k+tag.w,4.);
  vec3 enamel=family<1.?vec3(.082,.29,.33):family<2.?vec3(.125,.20,.31):
   family<3.?vec3(.44,.166,.066):vec3(.255,.277,.282);
  vec3 metalColor=mix(enamel,vec3(.043,.062,.077),.39+.19*cos(13.*metal+.9*info.y));
  vec3 accent=mix(vec3(1.,.36,.054),vec3(.045,.99,.883),smoothstep(.18,.78,info.x));
  if(k==10.||k==14.)accent=mix(vec3(.26,.59,1.),vec3(.81,.98,1.),info.x);
  float fault=info.w;
  accent=mix(accent,vec3(1.65,.036,.003),fault);
  vec3 brass=vec3(.87,.527,.214);
  metalColor=mix(metalColor,brass,sat(.78*rimBand+.63*bevel+.39*inner));
  float ribs=comb((v+.11*u)*12.,.065,fwidth(v+.11*u)*12.);
  c=metalColor*(.4+.8*light+.18*grainy+.14*wear-.21*ribs)*(1.-.86*seam);
  c+=vec3(.33,.4,.45)*(rivet+.6*glint+.22*bevel);
  c+=accent*(.39*trim+.26*inner+.73*strip+.46*key);
  if(k==2.||k==3.){
   float guide=line(abs(u-.5)-.149,.034,fwidth(u));
   float axle=line(abs(u-.5)-.149,.011,fwidth(u));
   float rail=smoothstep(.063,.102,v)*(1.-smoothstep(.74,.78,v));
   float bolt=line(v-.179,.048,fwidth(v))*guide;
   c*=1.-.91*guide*rail;
   c+=vec3(.41,.49,.54)*axle*rail+brass*bolt;
   c+=accent*line(v-.036,.011,fwidth(v))*(1.-smoothstep(.25,.29,abs(u-.5)));
  }
  if(k==7.)c=accent*(.58+1.08*line(v-.5,.18,fwidth(v)));
  if(k==3.||k==9.||k==12.){
   float diag=8.*u+v*2.;
   float stripe=comb(diag,.24,fwidth(diag));
   float rail=k==12.?line(v-.5,.18,fwidth(v)):line(v-.112,.058,fwidth(v));
   c=mix(c,mix(vec3(.031,.038,.044),vec3(.95,.54,.12),stripe),rail*.96);
  }
  if(k==5.)c+=brass*comb(u*11.,.149,11.*fwidth(u))*.37;
  if(k==14.)c+=brass*comb(u*3.,.115,3.*fwidth(u))*.34;
  if(k==11.)c+=accent*line(v-.5,.039,fwidth(v))*.91;
  if(fault>.001){
   float split=abs(st.z+.052*sin(24.*st.w)+.026*sin(57.*st.w));
   float fork=abs(st.w-.54*st.z+.031*sin(38.*st.z)+.015*sin(69.*st.z));
   split=min(split,fork+.38*max(0.,abs(st.z)-.61));
   c*=1.-.63*fault;
   c+=vec3(1.56,.19,.018)*fault*(exp(-12.*split)+line(split,.011,fwidth(split)));
  }
  c*=1.-.81*smoothstep(.79,1.,rad);
 }else if(tag.x==13.||tag.x==14.){
  c=rgb*(.47+.56*light+tag.z);
  if(k==7.||k==9.)c*=.64+.36*cos(uv.y*5.+t*2.+seed);
 }else if(tag.x==11.){
  if(k>=11.){
   vec2 grid=st.zw;
   vec2 uv=abs(grid),w=fwidth(grid);
   float face=smoothstep(.96,1.,st.y);
   float lip=line(uv.x-.87,.022,w.x)+line(uv.y-.85,.023,w.y);
   float panes=comb(st.x*7.,.29,fwidth(st.x)*7.)*comb(st.y*4.,.22,fwidth(st.y)*4.);
   float stripes=comb(grid.x*7.+grid.y*1.52,.24,w.x*7.+w.y*1.52);
   vec3 amber=vec3(1.,.46,.078),cold=vec3(.24,.83,1.);
   vec3 station=mix(vec3(.093,.152,.191),vec3(.49,.49,.449),fract(seed));
   vec3 running=mix(cold,amber,step(.63,fract(seed*3.16)));
   float row=comb(grid.x*5.,.14,w.x*5.)*line(uv.y-.71,.066,w.y);
   c=station*(.31+.57*light+.24*grainy)+glint*.47;
   c+=running*(.2+info.w)*(lip*.66+row*1.44)*face;
   if(k==11.){
    float path=comb(grid.y*7.,.164,w.y*7.)*line(uv.x-.57,.043,w.x);
    c+=cold*path*face*(.51+info.w)+amber*stripes*line(uv.y-.82,.07,w.y)*face;
    c+=running*line(uv.y-.96,.012,w.y)*face*info.w;
   }else if(k==12.)c+=running*panes*(1.-face)*(.34+info.w);
   else if(k==13.)c+=cold*(.27+.98*info.w);
   else{
    float radius=length(grid);
    float halo=line(radius-.69,.034,fwidth(radius));
    float crosshair=line(uv.y,.023,w.y)+line(uv.x,.023,w.x);
    c=c*.46+amber*face*(halo+crosshair*.56+.23*lip)*(1.+info.w);
   }
  }else if(k==5.){
   vec2 cells=vec2(uv.x*6.,uv.y*st.w*108.);
   vec2 edge=fwidth(cells);
   float window=comb(cells.x,.28,edge.x)*comb(cells.y,.24,edge.y)*step(.99,st.z);
   float room=grain(floor(cells)+seed);
   vec3 lamp=mix(vec3(.3,.82,1.),vec3(1.,.61,.18),step(.48,fract(seed)));
   c=vec3(.055,.105,.17)*(.43+light+.26*grainy)+.224*glint;
   c+=lamp*window*smoothstep(.44,.68,room);
   c+=lamp*.48*line(uv.y-.96,.012,fwidth(uv.y));
  }else{
   c=rgb*(.22+.62*light)*(.71+.35*grainy);
   if(k==4.)c=vec3(.08,.25,.56)*(.67+comb(uv.y*10.,.073,fwidth(uv.y)*10.)+.6*light);
   if(k==1.)c*=.54+.46*step(.43,fract(uv.x*4.+uv.y*3.));
  }
 }else if(tag.x==12.){
  if(k==3.||k==4.){
   vec3 base=k==3.?vec3(.246,.072,.046):vec3(.463,.445,.544);
   c=base*(.16+light+.37*grainy)+rgb*(.09+rim*.58+glint*.23);
  }else c=rgb*(.57+.43*light+.26*rim)+vec3(.79)*glint;
 }else if(k==2.||k==8.){
  vec3 tint=k==8.?mix(vec3(.03,.68,.79),rgb,.5+.5*sin(6.*seed)):rgb;
  float facet=step(.49,fract(8.*uv.x));
  c=tint*(.21+.51*light+.39*rim+.16*facet+.19*uv.y)+glint*.86;
  c+=vec3(.46,.79,.98)*line(uv.y-.75,.01,fwidth(uv.y))*.36;
 }else{
  float ribs=.5+.5*cos(12.*uv.x*tau+2.*uv.y);
  if(k==10.)rgb=mix(vec3(1.,.305,.069),rgb,step(.42,fract(seed)));
  c=rgb*(.36+.43*light+.29*ribs*uv.y+rim*.45)+vec3(.29)*glint;
  c+=vec3(.55,.82,.59)*line(uv.y-.97,.022,fwidth(uv.y));
 }
 return printFilm(mix(c*exposure(),vec3(.009,.019,.046),1.-exp(-.004*depth)));
}
`}

function populateRealm(s,m,q,x,y,z,r,eye,px,unit,smooth,reduced){
 const batches=s.mesh.batches;
 const gate=batches[10],block=batches[11],ball=batches[12],beam=batches[13];
 const hoop=batches[14],cap=batches[15],glow=batches[19];
 const tau=Math.PI*2,k=q.world,t=s.embers;
 const rnd=j=>unit(q.id+9817*j);
 const selected=q.onPath||s.root===q;
 // Safety clearance is geometric. Even in silence the passage is open
 // well before the near plane. Neighbouring chambers run on their own cycle.
 if(q.door&&eye>-.49&&px>23){
  const d=q.door;
  const layers=d===9?7:d===10?1:d===12?6:d===13?9:d===14?5:0;
  const fault=s.reject===q?s.fault:0;
  const cycle=Math.max(0,(Math.sin(t*.69+q.id%29)-.53)/.47);
  const raised=selected?Math.min(1,Math.max(0,(4.65+.44*rnd(9)-eye)/3.79)):
   s.reject===q?s.jam:q.sealed?0:cycle;
  const rotate=q.angle;
  const arcs=px>280?4:px>106?2:1;
  for(let j=0;j<arcs;j++)
   gate.add(x,y,z,r,raised,j,arcs,fault,19,d,rotate);
  // The outer lock releases first. The rear seal starts while the lock
  // is still in motion. Both slide into the opaque seats before culling.
  function leaves(kind,plane,phase,angle,back){
   const n=[0,9,2,2,6,4,8,12,5,2,7,18,8,4,12][kind];
   for(let j=0;j<n;j++){
    const delay=kind===8?.12*(j%2):kind===6?.14*(1-Math.abs(2*j+1-n)/n):
     kind===11?.17*Math.floor(j/6):kind===12?.116*(j%2):0;
    const open=smooth((phase-delay)/(1-delay));
    if(open<1)gate.add(x,y,z+plane*r,r,open,j,n,fault,10,kind,angle,back);
   }
  }
  leaves(d,.248,layers?raised/.76:raised,rotate,0);
  if(layers)leaves(layers,.365,(raised-.27)/.73,rotate+Math.PI*(d===10?.12:.5),1);
  if(raised===0&&d!==7)return true;
 }
 if(px<32)return;
 const quality=smooth((px-28)/320);
 const population=[0,21,84,84,84,165,62,10,84,16,33,0][k];
 const budget=population*(.065+.935*quality);
 const columns=[0,7,14,14,14,15,1,5,14,8,11,1][k];
 const pitch=(q.shaft-1.56)/Math.max(1,Math.ceil(population/columns));
 const bass=m.weight,flash=m.fire,air=m.balance;
 const cs=Math.cos,sn=Math.sin;
 function line(a,b,width,type,bright=0,end=1){
  beam.add(...a,width*r,...b,end,13,type,bright,0);
 }
 function mist(pt,width,height,power,angle,seed,type=k){
  glow.add(...pt,r,width,height,power,0,16,type,angle,seed);
 }
 // Inset service decks. The cold strip is answered by a moving amber
 // approach light. Project these in the chamber's own coordinates.
 const service=k===11;
 if(s.sign&&q===s.root){
  const side=q.id%2?-1:1;
  const phase=rnd(801)*tau+.78*t;
  const range=eye+1.82+.076*sn(phase);
  const age=s.broadcast?m.now-s.broadcast.time:Infinity;
  const pulse=age>=0&&age<.32?s.broadcast.power*(reduced?.24:1):0;
  const kick=pulse*smooth(age/.083)*smooth((.32-age)/.226);
  const sweep=pulse?age/.32*1.6-.3:-1;
  const layout=s.sign.layout;
  const cross=layout===0&&!reduced;
  const free=cross?smooth((range-.48)/1.82):1;
  const fade=s.parked?1-smooth((t-s.sign.arrival-(reduced?1.35:4.2))/(reduced?.45:1.4)):1;
  const visible=(cross?smooth((range+.45)/.39):smooth((range-.52)/.76))*(s.parked?1:smooth((3.9-range)/.51))*fade;
  const X=free*(.49*x+r*(layout>=3?-.395*side:.137*sn(phase)));
  const Y=free*(.28*y+side*r*((layout>=3?.196:cross?.32:.467)+.034*cs(phase)+.019*kick));
  if(visible>.001)batches[21].add(X,Y,z,r,kick,s.beacon*(reduced?.22:1),visible,pulse,
   30,side*(1+layout),range,s.broadcast?.reverse?1-sweep:sweep);
 }
 // Fixed wall lamps. The fan fades along its length, never crosses the axis.
 if(q===s.root&&px>95){
  for(let j=0;j<3;j++){
   const a=q.angle+j*tau/3+.37;
   const D=.89+.83*j;
   const pool=j===0?s.bass:j===1?s.air:s.stationBands[7];
   const power=(.76*pool+.39*m.fire)*smooth((eye+D-.35)/.72)*(reduced?.19:1);
   if(power<.014)continue;
   const az=a+.14*sn(.61*t+j);
   const X=x+.787*r*cs(a),Y=y+.787*r*sn(a),Z=z+r*D;
   const end=.435-.057*pool;
   glow.add(X,Y,Z,.017*r,x+end*r*cs(az),y+end*r*sn(az),Z+.41*r,power,
    18,j===0?0:j===1?1:.68,a,r*(.094+.041*pool));
   mist([X,Y,Z],.136,.136,power*1.4,a,j,j===0?1:2);
  }
 }
 if(service&&px>83){
  // Twin-engine couriers launch, bank over a hatch and settle on the next pad.
  // Two opposite pads in each band share a clock and cannot overtake.
  if(px>152)for(let j=0;j<6;j++){
   const variant=propModel(q,j,unit);
   const row=Math.floor(j/2),D=.52+row*(q.shaft-1.94)*.5;
   if(eye+D<-.27)continue;
   const trip=t*(.14+.056*rnd(139+row))+rnd(271+row);
   const direction=row%2===0?1:-1;
   const phase=smooth(((trip%1)-.13)/.74);
   const lift=sn(Math.PI*phase);
   const pad=j%2*3+row+direction*2*(Math.floor(trip)+phase);
   const theta=tau*(pad+.5)/6;
   const size=smooth((px-152)/147);
   if(size<.015)continue;
   const axis=theta+direction*Math.PI*.5,c=cs(theta),v=sn(theta);
   const rho=.713-.175*lift;
   const at=(fore,up,h)=>[
    x+r*((rho-up*size)*c-size*fore*direction*v),
    y+r*((rho-up*size)*v+size*fore*direction*c),
    z+r*(D+.048*lift+h*size)];
   const skin=size*r;
   const box=(o,L,W,H,kind,yaw=0)=>block.add(...o,skin,L,W,H,0,11,kind,axis+yaw);
   ball.add(...at(0,0,0),skin,variant===2?.069:.101,variant===1?.059:.037,.034,0,12,31,axis);
   if(variant===2)hoop.add(...at(0,0,.01),skin*.092,axis,.51,.15,0,14,7,0,j);
   if(variant===1)box(at(-.075,0,.002),.087,.039,.052,33);
   ball.add(...at(.029,.021,-.012),skin,.055,.024,.023,0,12,32,axis);
   for(const wing of [-1,1]){
    box(at(-.015,0,.015),variant===2?.053:.097,.019,.011,31,wing*[1.97,2.47,1.29][variant]);
    box(at(-.073,wing*.064,.011),.068,.013,.019,33);
    box(at(-.083,wing*.064,.011),.014,.011,.014,34);
    mist(at(-.093,wing*.064,.011),.053*size,.022*size,(.38+lift)*size,axis,j,2);
   }
  }
  const bays=3,columns=10;
  const visibility=smooth((px-83)/191);
  for(let row=0;row<bays;row++){
   const D=.813+row*(q.shaft-1.94)*.5;
   if(eye+D<-.25)continue;
   const rim=z+D*r;
   const sector=tau/columns;
   const angle=q.angle+row*.197;
   if(visibility<.07)continue;
   for(let col=0;col<columns;col++){
    const a=angle+col*sector,c=cs(a),v=sn(a);
    const key=col+32*row,seed=83*rnd(key+121);
    const H=(.038+.038*rnd(key+91))*visibility;
    const berth=(rho,yaw,dz,height,width,length,type,lit=0)=>
     block.add(x+r*(rho*c-yaw*v),y+r*(rho*v+yaw*c),rim+dz*r,r,
      height,width,length,lit,11,type,a+Math.PI,seed);
    const wave=.5+.5*cs(3*a+row*.83-t*2.39);
    const live=.13+.31*wave+s.air*.45+s.bass*.18;
    berth(.829,0,0,H,.135,.068,11,live);
    if(px<140)continue;
    if((col+row)%3!==0){
     const h=H*(.3+1.21*rnd(key+7));
     berth(.829-H,.073,0,h,.031,.076,12,live);
     berth(.829-H-h,.073,.014,.009*visibility,.035,.046,13,live);
    }else{
     berth(.83-H,0,0,.016*visibility,.067,.081,14,live);
     if(rnd(key+9)>.67){
      const lift=.075+.061*sn(.84*t+seed);
      berth(.81-H-lift,0,0,.018,.035,.064,12,live);
      berth(.807-H-lift,0,.048,.009,.066,.019,13,live);
     }
    }
    if(wave>.58)mist([x+r*.728*c,y+r*.728*v,rim],.066,.066,(wave-.58)*live*visibility,a,seed,2);
   }
  }
 }
 if(k>=12){
  fillAtlas(s,m,q,x,y,z,r,eye,px,unit,smooth,reduced);
  return;
 }
 for(let i=0;i<budget;i++){
  let fade=smooth((budget-i)/Math.max(1,budget*.27))*smooth((px-32)/40);
  if(fade<.012)continue;
  const variant=propModel(q,i,unit);
  const j=52*i,h=rnd(j+19),u=rnd(j+11),seed=rnd(j+26)*157;
  const row=Math.floor(i/columns),slot=i%columns;
  const theta=k===6?tau*rnd(j+55):q.angle+row*.47+tau*(slot+.47*(rnd(j+55)-.5))/columns;
  const age=s.t-s.last;
  const sweep=age-1.1*rnd(j+31);
  const wave=smooth(sweep*9)*smooth((.84-sweep)*1.94);
  const phase=t*(.41+.4*h)+seed;
  const orbit=k===4?t*(.11+.024*row):k===9?.066*sn(phase):k===6?.08*t:0;
  const a=theta+orbit,c=cs(a),v=sn(a);
  const length=q.shaft-1.56;
  const depth=.38+(k===6?length*rnd(j+31):pitch*(row+.5+.35*(u-.5)));
  if(eye+depth<-.35)continue;
  const space=(k===5?.25:.344)*fade;
  const pt=(rho,side=0,dz=0)=>[x+r*(rho*c-side*v),y+r*(rho*v+side*c),z+r*(depth+dz)];
  const sphere=(point,size,type=k,sx=1,sy=1,sz=1,angle=a)=>ball.add(...point,r*size,sx,sy,sz,0,12,type,angle,seed);
  const prism=(point,height,width,breadth,type=k,angle=a+Math.PI)=>block.add(...point,r,height,width,breadth,0,11,type,angle,seed);
  function canopy(point,height,width,type=k){
   cap.add(...point,r,height,width,width*(.65+.55*u),0,15,type,a+Math.PI,seed);
  }
  if(k===1){
   const H=.12*fade+space*.55*h,top=.818-H;
   const offset=(.093+.09*u)*fade;
   if(variant===1){
    line(pt(.82,.082),pt(top,.082),.013,1);
    prism(pt(top+.036,.053),.049,.045,.03);
   }
   if(variant===2){
    line(pt(top,.03),pt(top-.097,0),.013,1);
    for(const sign of [-1,1])line(pt(top-.097),pt(top,sign*.077),.004,2);
   }
   for(let sign of [-1,1]){
    line(pt(.82,sign*.025),pt(top,sign*.025),.006,1);
    for(let step=0;step<4;step++){
     const level=.818-step*H/4;
     line(pt(level,sign*.025),pt(level-H/4,-sign*.025),.003,1,.2);
    }
   }
   line(pt(top,.084),pt(top,-offset),.009,1,.22);
   line(pt(top,.05),pt(top-.052*fade),.004,2);
   line(pt(top-.052*fade),pt(top,-offset),.003,2);
   const lift=(.18+.52*(1.+sn(phase*1.25))*.5+.08*wave)*Math.max(0,H-.061);
   line(pt(top,-offset),pt(top+lift,-offset),.0025,2);
   prism(pt(top+lift+.014,-offset),.038,.039,.024);
   if(i%3===1){
    mist(pt(top),.086,.088,.75+flash,a,seed);
    if(wave>.01)for(let j=1;j<=5;j++){
     const b=j*2.4+seed;
     const v=pt(top+.17*sweep,sn(b)*sweep*.136,cs(b)*sweep*.115);
     mist(v,.003,.032,wave*1.4,a+1.57+sn(b)*.67,seed);
    }
   }
  }else if(k===2||k===8){
   const H=(.05*fade+space*h)*(1+.14*wave),W=fade*(.022+u*.072)*(k===2?.63:1);
   canopy(pt(.82),H,W);
   if(variant!==0)canopy(pt(.812,.067),H*.68,W*.6);
   if(variant===2)for(const side of [-1,1])canopy(pt(.816,-.053,.047*side),H*.52,W*.59);
   if(i%5===0)mist(pt(.82-H),.137,.087,.29+wave*.91,a,seed);
  }else if(k===3||k===4){
   const size=fade*(.018+.042*h*h);
   const rho=k===3?.671-.038*sn(phase):.51+.154*u;
   if(k===3||i%23!==0)sphere(pt(rho),size,k,1,.65+u,1.18,phase);
   if(k===3||i%23!==0){
    if(variant===1)sphere(pt(rho,.82*size),size*.61,k,1,.74,1.23,phase);
    if(variant===2)for(let j=0;j<3;j++)sphere(pt(rho+.74*size*cs(j*2.094),.74*size*sn(j*2.094)),size*.55,k);
   }
   if(k===3&&i%3===0){
    const H=space*(.26+.17*sn(phase)+.27*bass+.16*wave);
    const tip=pt(.744-H,0,.042*sn(phase));
    line(pt(.813),tip,.014,3,.72,.12);
    mist(tip,.131,.1,.7+flash,a,seed);
   }
   if(k===4&&i%23===0){
    const o=pt(.654);
    sphere(o,.037,2);
    if(variant===1)hoop.add(...o,r*.058,a,.74,.16,0,14,7,0,seed);
    if(variant===2)for(const sign of [-1,1]){
     prism(pt(.654+sign*.038,0),.078,.016,.007,4,sign>0?a:a+Math.PI);
    }
    for(let sign of [-1,1])prism(pt(.654,sign*.034),.082,.025,.008,4,a+sign*Math.PI*.5);
    mist(o,.072+.087*wave,.077,.64+wave,a,seed);
   }
  }else if(k===5){
   const H=.042*fade+space*h*h,W=(.023+.032*u)*fade;
   prism(pt(.825),H,W,W*.81);
   if(variant===1)prism(pt(.825,W*1.28),H*.62,W*.48,W*.7);
   if(variant===2)prism(pt(.825-.76*H),H*.37,W*1.27,W*1.13);
   if(h>.76&&fade>.4){
    const roof=.827-H;
    prism(pt(roof),.036,W*.56,W*.48);
    line(pt(roof),pt(roof-.078),.002,2);
    mist(pt(roof-.078),.022,.022,.49+.33*sn(phase)+wave*.81,a,seed,3);
   }
   if(i<2){
    const track=.696,level=z+r*(.38+(i?6:3)*pitch);
    const angle=a+t*(i%2?-.69:.48)+s.transit*(i%2?-1:1);
    for(let j=0;j<5;j++){
     const dir=angle-.072*j;
     const loc=[x+track*r*cs(dir),y+track*r*sn(dir),level];
     const shape=(q.id+i)%3;
     prism(loc,[.04,.053,.027][shape],.012,.008,2,dir+Math.PI/2);
     if(shape===1||shape===2&&j===0)prism([loc[0],loc[1],loc[2]-.012*r],.029,.009,.007,2,dir+Math.PI/2);
     if(j===0)mist(loc,.075,.035,1.2,dir,seed,2);
    }
   }
  }else if(k===6){
   const o=pt(.72-.093*u,0,.075*sn(phase));
   const size=(.126+.19*h)*fade;
   mist(o,size*1.14,size*(variant===1?.39:.95),.17+.09*u+wave*.12,a,seed);
   if(variant===2)mist(pt(.67,-.13),size*.85,size*.91,.187,a,seed+18);
   if(i%3===0)mist(pt(.584,.052),size*.85,size*.79,.19+wave*.17,a+.82,seed+19);
   if(i%6===0&&flash>.012){
    let last=o;
    for(let bolt=1;bolt<=7;bolt++){
     const b=pt(.65-.21*u+.062*sn(55*bolt+i),.054*bolt,.03*bolt);
     line(last,b,.0036*flash,2,flash);last=b;
    }
   }
  }else if(k===7){
   const R=(.07+.086*h)*fade,base=pt(.80-space*.65),rot=phase*.46+wave*.29;
   sphere(base,R*.28,5);mist(base,R*1.8,R*1.8,.94,a,seed,5);
   const rings=2+variant;
   if(variant>0)sphere(pt(.80-space*.65,.21*R),R*.21,7);
   for(let e=0;e<rings;e++){
    const tilt=1.15+.23*sn(rot),orient=rot+e*Math.PI/rings;
    hoop.add(...base,R*r,orient,tilt,.033,0,14,7,0,seed);
    const f=t*(2.44+u)+e*2.51+seed,X=R*r*cs(f),Y=R*r*sn(f);
    const o=[base[0]+X*cs(orient)-Y*cs(tilt)*sn(orient),base[1]+X*sn(orient)+Y*cs(tilt)*cs(orient),base[2]+Y*sn(tilt)];
    sphere(o,.011,7);mist(o,.056,.056,.97+.79*flash,a,seed);
   }
  }else if(k===9){
   const R=(.045+.074*h)*fade,base=.583;
   canopy(pt(base),R*(.64+.26*sn(3*phase)+.34*wave),R);
   mist(pt(base),R*1.59,R*1.59,.61+.49*bass,a,seed);
   if(variant===2)canopy(pt(base-.041),R*.84,R*.68);
   for(let n=-1-variant;n<=1+variant;n++){
    let last=pt(base,R*.33*n);
    for(let g=1;g<8;g++){
     const o=pt(base+g*(.019+.003*variant),R*.27*n+.028*sn(phase*2+g*.66+n),g*.019);
     line(last,o,.003,9,.22,.74);last=o;
    }
   }
  }else{
   const H=.055*fade+space*.68*h,R=(.044+.089*u)*fade*(1+.16*wave);
   const top=.815-H;
   line(pt(.836),pt(top),.019,5,0,.58);
   if(variant===0)canopy(pt(top),R*.88,R);
   else if(variant===1)for(let j=0;j<3;j++)canopy(pt(top+.033*j),R*.86,R*(.57+.23*j));
   else for(const side of [-1,1])sphere(pt(top,side*R*.39),R*.77,10,1.13,.91,.85,a);
   for(let sign of [-1,1]){
    const end=pt(top+.046,R*.78*sign);
    line(pt(.818-H*.39),end,.009,10,0,.41);
    canopy(end,.031,.049);
   }
   mist(pt(top),R*1.4,R*1.4,.34+.32*bass,a,seed);
  }
 }
 // Fine spray follows the local flow. Snow falls across the eye, ash rises.
 const amount=Math.ceil((k===2?360:k===4?155:92)*quality*(reduced?.21:1));
 for(let i=0;i<amount;i++){
  const j=307*i+181;
  const w=rnd(j+1),angle=rnd(j+2)*tau+.14*sn(t+rnd(j+3)*31.);
  const radius=.227+.577*rnd(j+4);
  const f=(rnd(j+5)+t*(.055+w*.22))%1;
  const axial=.22+(k===3||k===1?1-f:f)*(q.shaft-.29);
  if(eye+axial<.02)continue;
  const size=(k===2?.009:.005)*(.31+w)*(k===2?1.89:1);
  const gain=smooth((amount-i)/12)*smooth(f*9)*smooth((1-f)*8)*(.73+m.fire*(.26+air));
  glow.add(x+r*radius*cs(angle),y+r*radius*sn(angle),z+r*axial,r,
   size,size*(k===1||k===3?6:1.14),gain,0,16,k,angle,j);
 }
}
