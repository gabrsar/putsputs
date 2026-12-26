// The pilot bends the flight path, never the clock. The two banks are
// evaluated in the moving carrier frame, before crossing the lip.
function guideBore(root,next,px,py,x,y,axial,lead,smooth){
 const len=Math.hypot(px,py);
 // A concentric crossing already lies inside the clear corridor.
 if(len<1e-8)return [x,y];
 const cx=px/len,cy=py/len;
 const section=next.z-lead*next.r;
 const t=Math.max(0,Math.min(1,(axial+lead)/(section+lead)));
 const arc=Math.sin(Math.PI*t)**2;
 const sign=root.id%2===0?1:-1;
 const strength=root.world===29?.077:.117;
 const offset=sign*strength*arc*Math.cos(3.14159*(t-.23));
 const retreat=(next.idler?.254:.205)*arc;
 // Keep the pilot inside the open core while passing the occupied rows.
 // Ease out into the clear approach, preserving both end tangents.
 const X=x-cx*retreat-cy*offset,Y=y-cy*retreat+cx*offset;
 const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
 const passage=ease((axial+lead)/lead)*ease((section-axial)/(next.idler?1.31:1.04));
 const radial=Math.hypot(X,Y);
 const factor=1-passage*(1-.264/Math.hypot(.264,radial));
 return [X*factor,Y*factor];
}

// Both menisci dissolve over the last .31 bore radii in front of the eye.
// The visible crossing is halfway through that fade, before the mesh is gone.
function seaSurfaces(q,eye,smooth){
 const entry=.44,exit=q.shaft-1.01,fade=.31;
 const front=smooth((eye+entry)/fade),back=smooth((eye+exit)/fade);
 return {entry,exit,front,back,fade};
}

function seaCrossing(s,z,m,reduced,smooth){
 const water=s.root.world===29?seaSurfaces(s.root,-z,smooth):null;
 const immersion=water?(1-water.front)*water.back:0;
 const side=immersion>=.5?1:0;
 if(side!==s.waterSide){
  // Preserve the fraction of this frame already spent beyond the surface.
  const contact=water?(side?water.entry:water.exit)-water.fade*.5:z;
  const elapsed=z>s.waterZ?Math.min(1,(z-contact)/(z-s.waterZ)):0;
  s.waterTime=m.now-m.dt*elapsed;s.waterSide=side;s.waterDirection=side?1:-1;
 }
 s.waterZ=z;
 const age=Math.max(0,m.now-s.waterTime);
 const strength=(1-smooth(age/.68))*(reduced?.18:1);
 return [immersion,strength,Math.min(1,age/.68),s.waterDirection||1];
}

function atlasVertex(){return `
uniform vec4 sea,look;
layout(location=4) in vec4 basis;
out vec3 atlasNormal;
// Same local frame for centres, vertices and shading normals.
vec3 alignProp(vec3 p){
 p.xy=turn(C.z-basis.x)*p.xy;
 p.xz=turn(basis.z)*p.xz;
 p.yz=turn(basis.y)*p.yz;
 p.xy=turn(basis.x)*p.xy;
 return p;
}
vec4 seaProject(vec3 d){
 // Yaw and pitch in camera space before the roll and perspective divide.
 d.xz=mat2(look.x,look.y,-look.y,look.x)*d.xz;
 d.yz=mat2(look.z,look.w,-look.w,look.z)*d.yz;
 // Shared lens displacement keeps adjacent triangles watertight.
 float swell=sea.w*sea.y*sin(sea.z*10.2);
 float lens=1.+.067*swell+.025*sea.x;
 return vec4(turn(pose.x)*d.xy*pose.w*lens/vec2(view.z,1.),d.z*1.000021-.04,d.z);
}
vec3 tinWall(float a,float v){
  vec3 p;vec2 dir=vec2(cos(a),sin(a));
  float fold=sin(v*3.141593);
  float radius=mix(.269,.246,v)+.113*sin(3.141593*min(1.,v*2.))+
    .066*fold*(.41+sin(3.*a+v*12.)+.6*sin(5.*a-15.*v));
  vec2 center=mix(vec2(-.118,-.038),vec2(.048,-.057),v)+
    fold*vec2(.132*sin(10.*v-1.3),.079*sin(7.*v));
  p.xz=center+dir*radius;
  p.y=mix(-.662,.496,v)+fold*.069*sin(a*2.+v*13.);
  return p;
}
void buildAtlas(){
 float u=uv.x,v=uv.y,a=tau*u;
 vec2 dir=vec2(cos(a),sin(a));
 mat2 rotate=turn(C.z);
 vec3 p=vec3(0.);
 st=vec4(uv,0.,0.);
 if(C.x==29.){
  world=vec3(0.);gl_Position=vec4(2.*uv-1.,-.99,1.);return;
 }
 if(C.x==33.){
  // A triangular sail held at the mast, foot and stay. Pressure bends the
  // centre of the cloth while all three edges remain on the rigging.
  float camber=B.z*16.*v*(1.-v)*u*(1.-u);
  p=alignProp(vec3(B.x*u*v,-B.y*v,-camber));
  vec3 du=vec3(B.x,0.,-16.*B.z*(1.-v)*(1.-2.*u));
  vec3 dv=vec3(B.x*u,-B.y,-16.*B.z*(1.-2.*v)*u*(1.-u));
  atlasNormal=alignProp(normalize(cross(du,dv)));
 }else if(C.x==34.){
  // One continuous wall joins the rolled rims of the dented can.
  p=alignProp(tinWall(a,v));
  vec3 du=tinWall(a+.018,v)-tinWall(a-.018,v);
  vec3 dv=tinWall(a,v+.008)-tinWall(a,v-.008);
  atlasNormal=alignProp(normalize(cross(dv,du)));
 }else if(C.x==35.){
  // Rounded rectangle (x^6 + y^6 = 1) with a gently crowned cotton top.
  vec2 edge=sign(dir)*pow(abs(dir),vec2(1./3.));
  float t=3.141593*v,z=cos(t),r=sin(t);
  float radius=r*(1.+.29*z*z);
  p=alignProp(vec3(radius*edge,z)*B.xyz);
  // Blend the side gradient into a smooth crown to avoid diagonal ridges.
  vec2 grad=edge*edge;
  grad=mix(edge,grad*grad*edge,r*r);
  atlasNormal=alignProp(vec3(r*grad,z*(.42+.87*z*z))/B.xyz);
  st.xyz=vec3(radius*edge,z);
 }else if(C.x==20.||C.x==28.){
  float t=3.141593*v;
  vec3 q=vec3(sin(t)*dir,cos(t));
  if(C.y==23.)q*=1.+.17*sin(dot(q,vec3(6.,3.,5.))+C.w)+.09*sin(q.x*8.-q.y*5.);
  if(C.y==26.||C.y==27.)q*=1.+.066*sin(dot(q,vec3(3.,6.,4.))+score.w*2.+C.w);
  p=q*B.xyz;
  if(C.x==28.){
   info.w=basis.w;
   p.y+=.052*sin(5.*q.x+score.w*5.+C.w)*sq(.5-.5*q.x);
  }
  vec3 n=q/max(abs(B.xyz),vec3(.00001));
  p.yz=turn(B.w)*p.yz;n.yz=turn(B.w)*n.yz;
  st.zw=q.xy;
  p=alignProp(p);atlasNormal=alignProp(n);
 }else if(C.x==21.||C.x==36.){
  // Six longitudinal intervals. A small radius rolls the highlight from
  // each hard face onto its neighbour without rounding off the whole case.
  float j=floor(u*12.+.5),stepV=floor(v*6.+.5);
  float corner=floor(j/3.)*tau*.25,phi=corner+mod(j,3.)*tau*.125;
  vec2 signYZ=sign(vec2(cos(corner+.7854),sin(corner+.7854)));
  vec2 rim=vec2(cos(phi),sin(phi));
  float bevel=C.x==36.?0.:min(.037,.38*min(B.x,min(B.y,B.z)));
  float side=sign(stepV-3.),cap=step(1.5,abs(stepV-3.));
  p.x=side*(B.x-bevel+cap*bevel);
  p.yz=signYZ*(B.yz-bevel)+(1.-cap)*rim*bevel;
  if(abs(stepV-3.)>2.5)p.yz=vec2(0.);
  vec3 n=vec3(side*cap,(1.-cap)*rim);
  st=vec4(u*4.,v,p.yz/max(B.yz,vec2(.00001)));
  if(C.x==36.)st.xyz=p/B.xyz;
  p.yz=turn(B.w)*p.yz;n.yz=turn(B.w)*n.yz;
  p=alignProp(p);atlasNormal=alignProp(n);
 }else if(C.x==22.){
  vec3 axis=normalize(B.xyz-A.xyz);
  vec3 tangent=normalize(cross(axis,abs(axis.z)<.96?vec3(0.,0.,1.):vec3(1.,0.,0.)));
  vec3 side=dir.x*tangent+dir.y*cross(axis,tangent);
  p=(B.xyz-A.xyz)*(v/A.w)+mix(1.,B.w,v)*side;
  atlasNormal=side+axis*(1.-B.w)*A.w/max(length(B.xyz-A.xyz),.00001);
 }else if(C.x==23.){
  float width=mix(1.,B.w,v);
  float length=v;
  if(C.y==14.){
   width*=1.+.15*sin(5.*a+C.w)+.088*cos(9.*a+v*4.);
   length+=.065*(1.-v)*sin(7.*a+v*6.);
  }
  if(C.y==18.)width*=1.+.067*sin(a*8.+score.w*1.3);
  p=vec3(B.x*length,dir*width*B.yz);
  p.xy=rotate*p.xy;
 }else if(C.x==24.||C.x==32.||C.x==31.){
  if(C.x==31.)p=vec3((2.*uv-1.)*B.xy,0.);
  else p=vec3(dir*mix(B.x,B.y,v),0.);
  st.zw=p.xy;
  if(C.x==32.){
   p.z=B.w==0.?.009*(v*2.-1.):B.w;
   vec3 radial=vec3(dir,0.);
   radial.yz=turn(B.z)*radial.yz;
   info.xyz=alignProp(radial);
  }
  vec3 n=vec3(0.,0.,-1.);
  n.yz=turn(B.z)*n.yz;p.yz=turn(B.z)*p.yz;
  p=alignProp(p);atlasNormal=alignProp(n);
 }else if(C.x==25.){
  vec2 q=dir*v;p=vec3(rotate*q,.07*smoothstep(.87,1.,v));
  st.zw=q;
 }else if(C.x==26.){
  if(C.y==21.||C.y==25.){
   vec3 lineDir=B.xyz-A.xyz;
   vec3 normal=normalize(cross(lineDir,vec3(0.,0.,1.)));
   p=lineDir*(u/A.w)+normal*(2.*v-1.);
  }else p=vec3(rotate*((uv*2.-1.)*B.xy),0.);
 }else if(C.x==27.){
  float bulge=(1.-v*v)*(.087+.013*sin(score.w*2.+a*3.)*v);
  p=vec3(dir*v*.824,bulge*B.x);
  st.zw=dir*v;
 }
 world=A.xyz+A.w*p;
 gl_Position=seaProject(world-vec3(0.,0.,-pose.z));
}
`}

function atlasFragment(){return `
uniform vec4 sea;
in vec3 atlasNormal;
uniform float stationBands[17];
float exposure();
vec3 pigment(float h){
 if(h<0.){
  if(h==-1.)return vec3(1.,.952,.738);
  if(h==-2.)return vec3(.79,.438,.13);
  if(h==-3.)return vec3(.047,.065,.104);
  if(h==-4.)return vec3(.29,.18,.1);
  if(h==-5.)return vec3(.094,.39,.176);
  if(h==-6.)return vec3(.63,.865,1.);
  if(h==-7.)return vec3(.587,.645,.683);
  return vec3(.837,.146,.059);
 }
 vec3 p=abs(fract(h+vec3(0.,.666667,.333333))*6.-3.);
 return .09+.91*clamp(p-1.,0.,1.);
}
${workshopSurface()}
vec3 atlasWall(float k,float u,float z,float spin,float seed,float heat){
 float a=u*tau+spin,t=score.w;
 vec2 unit=vec2(cos(a),sin(a));
 vec2 q=unit*4.9+vec2(z*2.2,-z*1.7)+seed;
 float n=rock(q),fine=rock(q*3.);
 float d=sin(a*5.+z*.6);
 vec3 c=vec3(.03,.049,.078);
 if(k>=30.)return workshopWall(k,a,z,seed,n,fine);
 if(k==12.||k==23.){
  float stars=pow(grain(q*48.),17.);
  float dust=pow(rock(.57*q+n),4.);
  c=vec3(.006,.011,.035)+dust*(k==12.?vec3(.49,.178,.84):vec3(.13,.29,.42));
  c+=vec3(.74,.88,1.)*stars;
 }else if(k==13.){
  c=vec3(.021,.057,.057)+vec3(.119,.322,.145)*n*n+.16*vec3(.83,.77,.27)*pow(fine,5.);
  c+=vec3(.326,.319,.144)*pow(.5+.5*cos(a*12.+n+z*.29),12.)*n;
 }else if(k==14.){
  float snow=smoothstep(.51,.81,n*.31+.34*fine+.19*d+.21);
  c=mix(vec3(.09,.164,.238),vec3(.71,.849,.941),snow)*(.57+.53*n);
 }else if(k==15.){
  // Overlapping ivory sketchbook pages. A moving pencil line draws a skyline.
  vec2 paper=vec2((u+spin/tau)*6.,z*1.12);
  vec2 w=fwidth(paper),v=fract(paper);
  float margin=line(v.x-.143,.0029,w.x);
  float rule=comb(paper.y*13.,.019,w.y*13.);
  float seam=comb(paper.x,.009,w.x)+comb(paper.y,.012,w.y);
  c=vec3(.838,.744,.562)*(.82+.14*n+.082*grain(q*45.));
  c-=vec3(.162,.081,.017)*rule+.33*seam+vec3(.017,.211,.201)*margin;
  float slide=fract(t*.103+grain(floor(paper)+.5));
  float ridge=.54+.12*sin(13.*v.x)+.079*sin(31.*v.x)+.016*(fine-.5);
  float drawn=smoothstep(.136,.17,v.x)*(1.-smoothstep(.87,.91,v.x))*smoothstep(v.x,v.x+.046,slide*1.42);
  float mark=line(v.y-ridge,.008,max(w.y,w.x*1.4))*drawn;
  float sun=line(length(v-vec2(.71,.233))-.077,.006,max(w.x,w.y))*smoothstep(.34,.55,slide);
  c=mix(c,vec3(.104,.26,.45),mark*.89);
  c=mix(c,vec3(.94,.26,.031),.84*sun);
  c=mix(c,vec3(.69,.647,.541),.36*smoothstep(.97,3.74,z));
 }else if(k<=20.){
  vec2 grid=vec2((u+spin/tau)*28.,z*5.);
  float seams=comb(grid.x,.012,fwidth(grid.x))+comb(grid.y,.014,fwidth(grid.y));
  vec3 wall=k==17.?vec3(.28,.155,.227):k==18.?vec3(.389,.219,.15):vec3(.083,.132,.168);
  c=wall*(.45+.39*n+.18*fine-.32*seams);
  if(k==20.)c+=vec3(.41,.218,.08)*comb(grid.x*.5,.047,fwidth(grid.x)*.5)*(.6+n)*comb(grid.y,.32,fwidth(grid.y));
  if(k==18.||k==16.)c+=vec3(.58,.31,.153)*comb(grid.y*.5,.043,.5*fwidth(grid.y))*.66;
 }else if(k<=25.){
  c=vec3(.007,.011,.036)+vec3(.078,.069,.16)*n*n;
  if(k==22.)c+=vec3(.24,.348,.391)*rock(q*.53+t*.085);
  if(k==24.)c+=vec3(.196,.076,.049)*pow(n,4.);
 }else if(k<29.){
  c=(k==26.?vec3(.04,.255,.242):k==27.?vec3(.26,.043,.115):vec3(.126,.118,.31))*(.19+n*n+.11*d);
  c+=vec3(.146,.265,.219)*pow(fine,5.);
 }else{
  vec2 f=q*1.44+vec2(t*.31,t*.12);
  float focus=abs(rock(f+.41*sin(f.yx+vec2(.6,t*.36)))-.51);
  float rays=pow(.5+.5*cos(a*24.+n*2.5+t*.4+.44*z),4.);
  c=vec3(.004,.071,.154)+vec3(.018,.271,.297)*(.42*n+.64*rays+.44*exp(-57.*focus));
  c+=vec3(.034,.149,.185)*exp(-.59*z);
 }
 return c*(.91+.16*heat-.22*smoothstep(2.,4.,z));
}
float hand(vec2 q,float a,float length,float w){
 vec2 p=turn(a)*q;
 return line(p.x,w,.009)*smoothstep(-.14,-.11,p.y)*(1.-smoothstep(length,length+.022,p.y));
}
// The normal and the radial grating direction live in the disc frame. The
// reflected spectrum slides across the tracks as either light or eye moves.
vec3 compactDisc(vec3 V,vec3 N,float facing){
 vec2 p=st.zw;
 float r=length(p),aa=max(.0002,fwidth(r));
 vec3 silver=vec3(.63,.701,.764);
 vec3 R=reflect(-V,N);
 float gloss=pow(sat(.56+.44*R.y),6.);
 float arc=pow(sat(1.-abs(R.x+.23*R.y-.18)),5.);
 vec3 c=silver*(.47+.52*gloss+.43*arc);
 if(info.w==0.)return silver*(.7+.3*gloss);
 if(facing<0.){
  vec3 radial=normalize(info.xyz);
  vec3 tangent=cross(N,radial);
  for(int j=0;j<2;j++){
   vec3 lamp=j==0?normalize(vec3(-.75,.51,-.87)):normalize(vec3(.59,-.44,-.61));
   vec3 H=V+lamp;
   float spread=dot(H,radial);
   float strength=exp(-12.*sq(dot(H,tangent)))*smoothstep(.04,.36,abs(spread));
   vec3 spectrum=.5+.5*cos(12.*abs(spread)+r*.86+vec3(0.,2.12,4.29));
   c+=strength*(spectrum*.86-.15);
  }
  c+=.054*cos(470.*r)*(1.-smoothstep(.002,.017,aa));
 }else{
  float art=tag.w;
  float a=atan(p.y,p.x);
  vec3 ink=pigment(fract(.153*art+.032));
  vec3 paper=vec3(.97,.91,.76);
  float f=sin(12.*r+3.*cos(3.*a));
  if(art<.5)c=mix(ink,vec3(.065,.098,.173),step(.07,sin(4.*a+10.*r)));
  else if(art<1.5)c=mix(paper,vec3(.064,.164,.196),smoothstep(.01,.08,f+.61*sin(9.*p.y)));
  else if(art<2.5)c=mix(c,ink,smoothstep(.51,.53,r)*smoothstep(.75,.77,1.5-r));
  else if(art<3.5){
   float label=smoothstep(.28,.3,p.y);
   c=mix(c,paper,label);
   c=mix(c,vec3(.06,.17,.36),label*line(fract(9.*p.y)-.5,.04,aa*9.));
  }else if(art<4.5)c=mix(vec3(.043,.027,.11),vec3(.95,.36,.22),smoothstep(.02,.065,cos(18.*a+13.*r)));
  else c=mix(paper,pigment(.77+.22*f),smoothstep(.52,.56,r));
  c=c*(.61+.31*abs(facing))+.15*arc;
 }
 c=mix(c,silver*.64,1.-smoothstep(.271,.283,r));
 c=mix(c,vec3(.09,.16,.23)+.24*gloss+.19*arc,1.-smoothstep(.212,.218,r));
 c+=.37*line(r-.128,.008,aa)+.3*line(r-.246,.006,aa)+.37*line(r-.984,.009,aa);
 return c;
}
vec3 displayPixel(vec2 uv,vec3 V,vec3 N){
 float seed=info.w,mode=tag.w;
 float t=score.w*(.72+.064*seed)+seed;
 vec2 p=2.*uv-1.;
 vec2 q=p*vec2(max(1.,info.x/info.y),max(1.,info.y/info.x));
 float aa=clamp(length(fwidth(q)),.007,.25);
 vec3 ink=pigment(fract(seed*.17+.061*mode));
 vec3 hot=pigment(fract(seed*.17+.061*mode+.36));
 vec3 c=vec3(.019,.035,.084)+.107*ink+.055*p.y;
 float scan=fract(.24*t);
 if(mode<.5){
  float band=uv.x*17.;
  float level=stationBands[clamp(int(floor(band)),0,16)];
  float y=.11+.096*sin(t*2.+floor(band))+.82*level;
  float bar=smoothstep(.04,.14,fract(band))*smoothstep(.04,.14,1.-fract(band));
  c+=mix(ink,hot,uv.y)*bar*(1.-smoothstep(y,y+aa,uv.y));
  c+=.58*line(uv.y-y-.055,.013,aa*.35);
 }else if(mode<1.5){
  float trace=.47*sin(q.x*4.+2.7*t)+.147*sin(13.*q.x-t*3.);
  c+=ink*(.071+.23*line(fract(q.y*3.)-.5,.037,aa));
  c+=(ink+.45)*(line(p.y-trace,.041,aa)+.37*exp(-7.*abs(p.y-trace)));
  c+=hot*.79*line(uv.x-scan,.016,aa);
 }else if(mode<2.5){
  float a=atan(q.y,q.x),r=length(q);
  c+=ink*.56*line(fract(r*2.9+t*.35)-.5,.048,aa*2.);
  vec2 marker=.6*vec2(cos(t),sin(t));
  c+=hot*line(r-.6,.026,aa)+vec3(1.,.93,.64)*(1.-smoothstep(.08,.12+aa,length(q-marker)));
  c+=ink*pow(.5+.5*cos(a-t),15.)*.52;
 }else if(mode<3.5){
  c=mix(ink*.31,hot,p.y*.5+.5);
  c+=vec3(1.,.88,.54)*(1.-smoothstep(.33,.33+aa,length(q-vec2(.29,.23))));
  for(int j=0;j<3;j++){
   float l=float(j);
   float y=.18*sin(q.x*(3.+l)+t*(.31+.4*l))+.21*cos(1.65*q.x+.38*t)-.27*l;
   c=mix(c,ink*(.59-.22*l),1.-smoothstep(y,y+aa,p.y));
  }
 }else if(mode<4.5){
  for(int j=0;j<4;j++){
   float l=float(j);
   vec2 u=turn(.37*t+l*.38)*q;
   float d=max(abs(u.x),abs(u.y))-fract(.27*t+l*.25)*1.44;
   c+=mix(ink,hot,.31*l)*line(d,.072,aa);
  }
 }else{
  vec2 tile=floor(q*3.);
  float d=length(fract(q*3.)-.5);
  float wave=.25+.171*sin(t*3.+tile.x*.72+tile.y*1.29);
  c+=mix(ink,hot,wave*2.)*(1.-smoothstep(wave,wave+aa,d));
 }
 c+=.22*pow(sat(dot(reflect(-V,N),normalize(vec3(.37,.59,-.91)))),8.);
 return c*(1.-.16*dot(p,p))+.027;
}
vec4 paintAtlas(){
 float k=tag.y,h=tag.w,t=score.w;
 vec3 tint=pigment(h);
 float depth=world.z+pose.z;
 if(tag.x==29.){
  vec2 p=(gl_FragCoord.xy-.5*view.xy)/view.y;
  float a=atan(p.y,p.x);
  float r=length(p);
  float front=mix(.018,1.22,sea.z);
  float w=r-front*(1.+.033*sin(a*7.+t*2.)+.027*cos(a*11.-t));
  float arc=exp(-sq(29.*w))+.58*exp(-sq(68.*(w+.071)));
  float sheen=pow(.5+.5*sin(a*3.+sea.w*2.),4.);
  float droplets=0.;
  for(int i=0;i<12;i++){
   float f=float(i);
   vec2 center=vec2(cos(f*2.4),sin(f*2.4))*(.22+.067*mod(f,4.)+.39*sea.z);
   float r=.012+.011*mod(f,3.);
   vec2 rel=(p-center)/r;
   droplets+=exp(-16.*abs(length(rel)-.79))*(.62+.28*clamp(rel.y,-1.,1.));
  }
  return vec4(vec3(.29,.91,1.)*(arc*(.34+.57*sheen)+.057+droplets*.94)*sea.y,1.);
 }
 if(tag.x==27.){
  vec2 p=st.zw;
  float d=length(p),time=score.w;
  float caustic=rock(p*5.+time*.17);
  float ripples=cos(56.*d+caustic*3.-time*3.);
  float charge=.22+.1*ripples+.36*caustic;
  float fringe=exp(-17.*(1.-min(1.,d)));
  float glint=pow(.5+.5*cos(7.*p.x-6.*p.y+caustic*2.+time*.81),10.);
  vec3 sheen=vec3(.032,.43,.6)*charge+vec3(.03,.76,1.)*fringe+vec3(.48,.95,1.)*glint*.32;
  return vec4(sheen*info.y,1.);
 }
 if(tag.x==26.){
  if(k==21.||k==25.){
   float y=abs(2.*st.y-1.),v=st.x;
   float lobe=k==21.?1.13*exp(-5.6*y*y):2.17*exp(-36.*y)+.46*exp(-5.*y);
   return vec4(tint*lobe*info.w*(.44+.56*sin(v*3.14159)),1.);
  }
  vec2 p=st.xy*2.-1.;
  float d=dot(p,p);
  float glow=.48*exp(-5.*d)+.73*exp(-47.*d);
  if(k==22.)glow=(1.-smoothstep(.16,1.,d))*(.18+rock(p*2.75+h+t*.14));
  if(k==29.){
   float edge=abs(sqrt(d)-.79);
   glow=exp(-23.*edge)*(.54+.45*p.y)+.78*exp(-57.*dot(p-vec2(-.35,.5),p-vec2(-.35,.5)));
  }
  return vec4(tint*glow*info.z*smoothstep(.15,2.5,depth),1.);
 }
 vec3 v=normalize(vec3(0.,0.,-pose.z)-world);
 vec3 N=dot(atlasNormal,atlasNormal)>.000001?normalize(atlasNormal):normalize(cross(dFdx(world),dFdy(world)));
 float facing=dot(v,N);
 if(facing<0.)N=-N;
 if(tag.x==32.)return printFilm(compactDisc(v,N,facing));
 if(tag.x==31.)return printFilm(displayPixel(st.xy,v,N));
 vec3 L=normalize(vec3(-.61,.74,-.45));
 float light=sat(dot(N,L)),rim=sq(1.-sat(dot(v,N)));
 float sheen=pow(sat(dot(normalize(v+L),N)),19.);
 float grainy=grain(st.xy*35.+h);
 vec3 c=tint*(.29+.73*light+.09*grainy)+.21*sheen;
 if(k>=30.){
  c=tint*(.42+.59*light+.12*grainy+.21*score.z)+(.1+.27*rim)*sheen;
  if(tag.x==24.)c+=.14*tint;
  if(tag.x==33.){
   float seam=line(st.y-.78,.025,fwidth(st.y));
   float hem=1.-smoothstep(.0,.035,min(min(st.x,1.-st.x),1.-st.y));
   c=mix(tint*(.63+.37*abs(dot(N,L))),vec3(.926,.216,.065),seam);
   c+=hem*.17+.035*cos(94.*st.y);
  }
  if(tag.x==34.)c=mix(c,vec3(.58,.64,.7)*(.37+light),smoothstep(.39,.48,abs(st.y-.5)));
  vec3 reflection=reflect(-v,N);
  float strip=pow(sat(1.-abs(reflection.y+.27*reflection.x-.18)),12.);
  float copper=pow(sat(1.-abs(reflection.x-.24*reflection.z-.41)),7.);
  float metal=(h==-7.||h==-2.||k==52.)?1.:.21;
  c+=metal*(vec3(.74,.87,1.)*(.34*strip+.24*rim+.33*sheen)+vec3(.57,.24,.07)*copper);
  if(k==54.&&h==-3.)c+=vec3(.11,.38,.56)*strip;
  if((k==76.||k==66.)&&h==-6.)c+=vec3(.33,.23,.11)*rim;
 }else if(tag.x==25.){
  vec2 q=st.zw;
  float d=length(q),w=fwidth(d);
  float dial=atan(q.y,q.x)/tau;
  float marks=comb(dial*12.,.049,12.*fwidth(dial))*smoothstep(.66,.72,d);
  float small=comb(dial*60.,.074,60.*fwidth(dial))*smoothstep(.79,.81,d);
  c=mix(vec3(.967,.855,.59),vec3(.027,.067,.105),step(.51,h));
  vec3 ink=h>.51?vec3(1.,.859,.55):vec3(.042,.043,.063);
  c=mix(c,ink,sat(marks+small+.38*line(d-.62,.006,w)));
  c=mix(c,ink,max(hand(q,info.x,.48,.052),hand(q,info.y,.724,.026)));
  c=mix(c,vec3(.99,.147,.04),max(hand(q,info.z,.82,.011),1.-smoothstep(.064,.077,d)));
  c=mix(c,vec3(.61,.308,.077)+vec3(.35,.27,.16)*sin(d*112.)+.22*light,smoothstep(.864,.88,d));
 }else if(tag.x==28.){
  float stripes=smoothstep(.74,.86,sin(15.*st.z+.47*st.w));
  if(info.w==1.)stripes=1.-smoothstep(.12,.19,length(fract(3.4*st.zw)-.5));
  if(info.w==2.)stripes=1.-smoothstep(.11,.18,abs(st.w+.09*cos(6.*st.z)));
  c=mix(tint,vec3(.974,.935,.73),stripes*.82)*(.76+.58*light)+rim*.14+.23*sheen;
  vec2 eye=st.zw-vec2(.61,.13);
  c=mix(c,vec3(.95),1.-smoothstep(.147,.171,length(eye*vec2(1.9,1.))));
  c=mix(c,vec3(.017,.039,.05),1.-smoothstep(.093,.116,length(eye*vec2(1.9,1.))));
 }else if(k==12.){
  if(tag.x==24.)c=tint*(.32+.31*sin(st.y*39.)+.45*st.y);
  else{
   float belt=sin(27.*st.w+3.*rock(st.zw*4.+h*17.));
   c=tint*(.69+.19*belt+.18*grainy)*(.25+.81*light)+vec3(.134,.469,.732)*rim;
  }
 }else if(k==14.){
  c=mix(vec3(.13,.206,.287)*(.63+.5*grainy),vec3(.89,.948,1.),smoothstep(.54,.72,st.y+.125*sin(st.x*37.)+.12*grainy))*(.36+.68*light);
 }else if(k==13.){
  if(h>=0.)c=mix(vec3(.024,.153,.126),vec3(.51,.74,.19),sat(1.-(h-.21)*5.+.22*st.y))*(.43+.73*light+.23*grainy);
 }else if(tag.x==35.){
  if(h==-6.)tint=mix(tint,vec3(1.),.82);
  float w=max(.002,fwidth(st.z));
  float seam=line(abs(st.z)-.46,.021,w)*(1.-smoothstep(.06,.23,w));
  c=tint*(.44+.61*light+.04*grainy-.13*seam-.16*smoothstep(-.2,.68,st.z));
 }else if(tag.x==36.){
  // Block bed: oak, white linen and a pixel star woven into the quilt.
  if(h==-4.){
   float plank=grain(floor(st.xy*vec2(4.,9.))+floor(st.z*3.));
   c=mix(vec3(.39,.175,.068),vec3(.83,.51,.22),plank);
  }else if(h==-1.)c=vec3(1.,.985,.945);
  else{
   vec2 grid=st.yx*vec2(7.5,-9.5);
   vec2 p=clamp(floor(grid+.5),vec2(-7.,-9.),vec2(7.,9.)),d=abs(p);
   float detail=1.-smoothstep(.65,1.6,max(fwidth(grid.x),fwidth(grid.y)));
   c=vec3(.93,.064,.088);
   vec3 yarn=c+vec3(.26,.09,.06)*(grain(p)-.5);
   if(d.x>=7.||p.y<=-8.)yarn=vec3(.65,.035,.088);
   if(p.y==-7.&&mod(p.x,2.)==0.)yarn=vec3(1.,.58,.19);
   if(d.x+d.y<=2.||min(d.x,d.y)==0.&&max(d.x,d.y)<=4.)
    yarn=d.x+d.y<=1.?vec3(1.,1.,.83):vec3(1.,.76,.22);
   if(d.x==3.&&d.y==3.)yarn=vec3(1.,.91,.61);
   c=mix(c,yarn,detail)*(.72+.28*abs(st.z));
  }
  c*=.64+.58*light;
 }else if(k==17.&&h>=0.){
  vec2 p=st.zw*vec2(7.,5.);
  c=mix(c,vec3(.98,.849,.617),.21*(comb(p.x,.08,fwidth(p.x))+comb(p.y,.08,fwidth(p.y))));
 }else if(k==18.&&h>=0.){
  c+=vec3(.48,.425,.328)*comb(st.y*8.,.091,fwidth(st.y)*8.)*.37;
  c+=vec3(.066,.056,.036);
 }
 else if(k==23.)c*=.51+.67*grainy;
 else if(k==19.)c+=tint*(.63*line(st.y-.94,.034,fwidth(st.y))+.14*rim);
 else if(k==26.||k==27.||k==28.){
  c=tint*(.23+.5*light+.51*rim+.17*grainy)+.56*sheen;
  if(k==26.)c+=vec3(.14,.54,.38)*rim;
 }
 return printFilm(mix(c*exposure(),vec3(.006,.025,.047),1.-exp(-.004*max(0.,depth))));
}
`}

// Instance colours use a hue, or a negative palette index for materials.
// All dimensions are expressed in local bore radii.
function fillAtlas(s,m,q,x,y,z,r,eye,px,unit,smooth,reduced){
 const b=s.mesh.batches;
 const box=b[11],surface=b[12],wire=b[13],ring=b[14],shape=b[15],mist=b[19],lens=b[20];
 const k=q.world,t=s.embers,tau=2*Math.PI,cos=Math.cos,sin=Math.sin;
 const random=i=>unit(q.id+Math.imul(i,8539));
 const quality=smooth((px-32)/346);
 const level=.055+.945*quality;
 const quiet=reduced?.33:1;
 if(k>=30){
  stageFigures(s,q,x,y,z,r,eye,px,unit,smooth,reduced);
  return;
 }
 const amount=[19,87,92,36,28,21,22,72,27,17,55,155,380,32,52,19,37,32][k-12];
 const count=amount*level;
 // Solid bodies have stable slots. Effects alone can fill the exit cone.
 const slots=[5,13,12,9,7,7,7,6,7,12,0,16,0,13,9,7,8,8][k-12];
 const layers=Math.ceil(amount/(slots||1));
 const start=k===29?.585:.38,pitch=(q.shaft-start-1.18)/layers;
 const school=s.transit*.38+t*.47;
 const hue=i=>(i*.618034+.34*random(i+52))%1;
 const spark=(o,w,h,lum,col,angle=0,type=24)=>mist.add(...o,r,w,h,lum,0,26,type,angle,col);
 function rod(o,p,w,col,end=1){
  wire.add(...o,r*w,...p,end,22,k,0,col);
 }
 if(k===29&&px>57){
  // Concave exit, convex entrance. The edge stays attached to the ceramic lip.
  const {entry,exit,front,back}=seaSurfaces(q,eye,smooth);
  const visible=smooth((px-57)/55);
  if(front>0){
   lens.add(x,y,z+entry*r,r,1,front*visible*.61,0,0,27,k);
   // Only the front surface filters the view into this bore. Its depth test
   // protects opaque rims and gates. Immersion takes over as the lens fades.
   b[22].add(x,y,z+entry*r,r,1,0,front*visible,exit-entry,27,k);
  }
  if(back>0)lens.add(x,y,z+exit*r,r,-1,back*visible*.61,0,0,27,k);
 }
 for(let i=0;i<count;i++){
  const variant=propModel(q,i,unit,k===17?4:3);
  const id=i*61,u=random(id+1),v=random(id+2),h=hue(i),phase=random(id+3)*tau;
  const life=phase+t*(.36+.46*v);
  const fade=smooth((count-i)/Math.max(.89,count*.19))*smooth((px-32)/50);
  if(fade<.015)continue;
  const row=Math.floor(i/(slots||1)),schoolRow=k===29?Math.floor(row/2):row;
  const side=schoolRow%2?-1:1;
  const slot=i%(slots||1);
  const flow=k===23||k===24;
  const drift=k===23?((row+.5)/layers+t*(.061+.036*random(slot+802))+random(slot+97))%1:
   k===24?(random(id+9)+t*(.042+.074*v))%1:0;
  const orbit=k===29?side*school*(.84+.043*schoolRow):
   k===12||k>=26?side*t*(.148+.027*row):k===23?.113*t:0;
  const rooted=k>=13&&k<=18;
  const stagger=slots?tau/slots*(random(id+29)-.5)*(k===29?.48:.32):0;
  const a=slots?q.angle+tau*slot/slots+orbit+stagger+
   (k===23?0:(k===29?.393:.59)*row+(rooted?0:k===29?.092:.054)*sin(life)):
   phase+t*.072;
  const depth=slots?start+pitch*(flow?(1-drift)*layers:row+.5+.32*(v-.5)+(k===29?.098*sin(1.33*t+phase):0)):
   .27+(q.shaft-.46)*(flow?1-drift:random(id+9));
  const d=eye+depth;
  if(d<-.3)continue;
  const scale=fade*(flow?smooth(drift*14)*smooth(14*(1-drift)):1);
  if(scale<.003)continue;
  const wave=smooth((s.t-s.last-depth*.29)*7)*smooth((.95-s.t+s.last+depth*.29)*2.4);
  const pulse=m.fire*.38+wave*.62;
  const arm=cos(a),up=sin(a);
  let rho=.59+(rooted?0:.032*sin(life));
  const point=(X=0,Y=0,Z=0)=>[x+r*((rho-X)*arm-up*Y),y+r*((rho-X)*up+arm*Y),z+r*(depth+Z)];
  const cube=(o,l,w,breadth,col,angle=a,twist=0)=>box.add(...o,r,l,w,breadth,twist,21,k,angle,col);
  const ball=(o,size,col,angle=a,yy=1,zz=1,tilt=0,type=20)=>surface.add(...o,r*size,1,yy,zz,tilt,type,k,angle,col);
  const cone=(o,len,w,col,tip=0,angle=a+Math.PI,width=w)=>shape.add(...o,r,len,w,width,tip,23,k,angle,col);
  const circle=(o,R,width,tilt,col,angle=a)=>ring.add(...o,r*R,1-width,1,tilt,0,24,k,angle,col);
  if(k===12){
   const R=Math.min(.056+.066*u,pitch*.213)*scale;
   rho=.804-2.02*R;
   const o=point();
   ball(o,R,h,a+.57*t,1,.98,.26);
   if(variant===0)circle(o,R*1.97,.28,1.23,i%2?-2:-6,a+t*.079);
   if(variant===1)for(let j=0;j<3;j++)circle(o,R*(1.24+.27*j),.083,.73+.24*j,-2,a+.42*j+t*.082);
   if(variant===2){
    const az=life*1.6;
    const moon=point(R*1.64*cos(az),R*1.64*sin(az),R*.81*sin(az+.41));
    ball(moon,R*.205,-6);
    spark(moon,R*.51,R*.51,.49,-6);
   }
   spark(o,R*1.94,R*1.94,.38,h);
  }else if(k===13){
   rho=.815;
   const H=(.116+.277*u)*scale,W=.089*scale;
   const lean=.026*sin(life)*scale;
   rod(point(),point(H,lean),.012*scale,-4,.54);
   if(variant===0){
    for(let j=0;j<4;j++){
     const tip=H*(.31+j*.155);
     cone(point(tip,lean*tip/H),H*.42,W*(1.18-j*.157),.232+.144*v+.017*j,.024,a+Math.PI-lean);
    }
   }else if(variant===1){
    for(const side of [-1,1]){
     const end=point(H*.81,lean+side*W*.76);
     rod(point(H*.42,lean*.42),end,.009*scale,-4,.49);
     ball(end,W*.72,.252+.057*v,a,.9,1.01);
    }
    ball(point(H,lean),W*.88,.21+.078*v,a,1.12,.86);
   }else{
    for(let n=0;n<7;n++){
     const az=tau*n/7,spread=W*1.27;
     const cy=cos(az)*spread,cz=sin(az)*spread;
     const mid=point(H+.029*scale,lean+cy*.51,cz*.51);
     rod(point(H,lean),mid,.007*scale,-5,1.63);
     rod(mid,point(H-.062*scale,lean+cy,cz),.015*scale,.24+n*.008,.03);
    }
   }
   if(i%3===1)spark(point(H+.025,lean),.041,.041,.73+.51*pulse,.146);
  }else if(k===14){
   rho=.838;
   const H=(.136+.29*u)*scale;
   cone(point(),H,.146*scale,h,variant===2?.45:0,a+Math.PI+(v-.5)*.29,.17*scale);
   if(variant===1)cone(point(0,.091*scale),H*.8,.108*scale,h,0,a+Math.PI-.17);
   if(variant===2)cone(point(H*.97),.053*scale,.074*scale,h,.1);
   if(i%3===0)spark(point(H),.106,.09,.36+pulse*.21,-6);
  }else if(k===15){
   rho=.811;
   const H=(.195+.169*u+.032*wave)*scale;
   const R=(variant===1?.052:.036)*scale;
   cone(point(),H,R,h,1);
   if(variant===1){
    cone(point(H*.84),H*.17,R*1.24,-7,1);
    rod(point(.031*scale,R),point(.138*scale,R*1.25),.009*scale,-7);
   }else if(variant===2){
    cone(point(-.008*scale),H*.29,R*1.22,-7,1);
    cone(point(.002*scale),.028*scale,R*1.17,.96,1);
   }
   cone(point(H),R*2.8,R,-1,.26);
   cone(point(H+R*2.8),R*.92,.26*R,h,0);
   cone(point(.029*scale),.013*scale,R*1.05,-2,1);
  }else if(k===16||k===18){
   // A shoulder bar, a bent wire hook and the rail behind it.
   const W=(k===16?.121:.109)*scale;
   rho=.817-1.32*W;
   rod(point(-1.32*W,0,.49*W),point(.95*W,0,.49*W),.009*scale,-7);
   rod(point(.95*W,0,.49*W),point(.95*W,0),.009*scale,-7);
   if(variant===1)for(const side of [-1,1])
    cube(point(.16*W,side*.74*W),.18*W,.091*W,.093*W,-2);
   if(variant===2)rod(point(.74*W),point(.14*W),.079*W,-4);
   const bob=.011*sin(life*2.);
   const at=(X,Y,Z=0)=>point(X*W,Y*W+bob,Z*W);
   const col=k===18?-2:(i%2?-1:-2);
   if(k===18){
    rod(at(1.33,-1.39,.47),at(1.33,1.39,.47),W*.043,-7);
    cube(at(-1.25,0,.26),.069*W,1.316*W,.58*W,-4);
    cube(at(-1.19,0,-.31),.033*W,1.299*W,.047*W,-1);
    spark(at(1.32,.12),W*.99,W*.51,.33+.25*pulse,-1);
   }
   const thickness=(variant===2?.103:k===16?.052:.038)*W;
   rod(at(.22,-1.),at(.22,1.),thickness,col);
   for(const side of [-1,1])rod(at(.22,side),at(.72,0),thickness,col);
   rod(at(.71,0),at(.95,0),thickness,col);
   for(let j=0;j<10;j++){
    const hook=t=>at(.95+.224*sin(t),.212-.212*cos(t));
    rod(hook(j*.49),hook((j+1)*.49),thickness*.71,col);
   }
   if(k===18){
    const cloth=(i%5)*.18+.012;
    cone(at(.59,0),-[1.63,1.13,1.82][variant]*W,W*.56,cloth,[1.31,.96,1.65][variant],a+Math.PI,.32*W);
    for(const sign of [-1,1]){
     const tip=at(-.01,sign*.91);
     rod(at(.41,.39*sign),tip,.239*W,cloth,.9);
     rod(at(.76,sign*.19),at(.59,sign*.34),.042*W,-1);
    }
    cube(at(-.86,0),.036*W,.591*W,.337*W,-1);
    if(i%3===1)cube(at(-.37,.318,-.31),.147*W,.117*W,.034*W,-1,a+.22);
   }
  }else if(k===17){
   const w=.141*scale,L=w*.97;
   rho=.819-L;
   const at=(X,Y,Z=0)=>point(X*w,Y*w,Z*w);
   if(variant===3){
    // A narrow single bed with square posts and one wide, padded pillow.
    const block=(X,Y,Z,l,b,d,col)=>box.add(...at(X,Y,Z),r*w,l,b,d,0,36,k,a,col);
    block(0,0,.143,.97,.553,.109,-4);
    block(0,0,-.064,.954,.54,.109,-1);
    block(-.272,0,-.142,.697,.56,.152,0);
    block(.398,0,-.252,.053,.565,.055,-1);
    surface.add(...at(.697,0,-.244),r*w,.196,.459,.089,0,35,k,a,-6);
    for(const end of [-1,1])for(const side of [-1,1])
     block(.844*end,.436*side,.37,.115,.109,.146,-4);
    continue;
   }
   if(variant===1){
    for(const side of [-1,1])for(const end of [-1,1])
     rod(point(.83*end*w,.53*side*w,.31*w),point(.83*end*w,.53*side*w,-.87*w),.046*w,-4);
    for(const sign of [-1,1])cube(point(0,sign*.587*w,-.91*w),L,.119*w,.05*w,h);
    cube(point(.84*w,0,-.91*w),.147*w,.69*w,.054*w,h);
   }else if(variant===2){
    cube(point(-.905*w,0,-.26*w),.081*w,.704*w,.38*w,-4);
    cube(point(0,0,.52*w),L,.65*w,.18*w,-2);
   }
   cube(at(0,0,.14),L,.64*w,.154*w,-4);
   cube(at(0,0,-.04),L,.619*w,.136*w,-1);
   cube(at(-.235,0,-.193),.726*w,.645*w,.081*w,h);
   cube(at(.429,0,-.267),.092*w,.65*w,.026*w,-1);
   cube(at(.949,0,-.13),.057*w,.713*w,.428*w,-4);
   for(const side of [-1,1]){
    surface.add(...at(.706,.289*side,-.249),r*w,.17,.264,.089,0,35,k,a,-1);
    for(const end of [-1,1])cube(at(.829*end,.521*side,.38),.082*w,.074*w,.156*w,-4);
   }
  }else if(k===19){
   const w=Math.min(.045+.058*u,pitch*.283)*scale;
   const angle=life*(i%2?.6:-.48);
   cube(point(),w,w*.84,w*.87,h,angle,.58+t*.3);
   if(variant===0)cube(point(.047,.096,.026),w*.46,w*.46,w*.46,h+.45,-angle,t*.42);
   if(variant===1)for(const sign of [-1,1])ball(point(sign*w,0),.48*w,-2);
  }else if(k===20){
   const w=(.062+.1*u)*scale;
   const spin=phase+(.106+.19*v)*t*(i%2?-1:1);
   const time=t+phase;
   if(variant===1)cube(point(0,0,.37*w),w*1.13,w*1.13,w*.24,-4,spin);
   if(variant===2){
    for(const side of [-1,1])ball(point(w*.91,w*.78*side),w*.38,-2,spin,1,.58);
    rod(point(-w),point(-1.83*w),.043*w,-2);
    ball(point(-1.87*w),.241*w,-2);
   }
   ring.add(...point(),r*w,time*.184,time*.826,time*3.8,0,25,k,spin,h);
   circle(point(0,0,.007),w*1.09,.16,0,-2,spin);
   ball(point(0,0,.276*w),w*1.025,-4,spin,1,.188);
  }else if(k===21||k===25){
   const az=a+(k===25?1.06:.09)*t;
   const X=cos(az),Y=sin(az);
   const from=[x+r*.811*X,y+r*.811*Y,z+r*depth];
   const skew=k===25?1.61+sin(life*2.):.28;
   const end=[x+r*.794*cos(az+skew),y+r*.794*sin(az+skew),z+r*(k===25?depth+.171:Math.min(q.shaft,depth+1.67))];
   const col=k===25?h:(i%3===0?-1:-6);
   const intensity=fade*smooth((d-.23)/.53)*(.86+1.09*pulse+.54*s.air);
   mist.add(...from,r*(k===21?.127:.043),...end,intensity,26,k,0,col);
   spark(from,.122,.122,intensity*1.8,col);
   ball(from,.031*scale,-7);
   if(variant===1)cube(from,.034*scale,.047*scale,.028*scale,-3,az);
   if(variant===2)circle(from,.059*scale,.29,.48,-2,az);
  }else if(k===22){
   rho=.33+.38*v;
   spark(point(.129*sin(life)),.57,.386,.053*fade*(1+.4*wave),i%2?-6:.447,a,22);
  }else if(k===23){
   const w=(.013+.037*u*u)*scale;
   const angle=phase+t*(.46+v);
   rho=.491+.204*v;
   if(variant===0)cube(point(),w,.32*w,.37*w,i%2?-7:-2,angle,life);
   else if(variant===1)circle(point(),w,.34,life,-7,angle);
   else ball(point(),w,i%4?-7:-4,angle,.62+u,.86);
   if(i%11===0)rod(point(),point(.019*scale,.048*scale,.052*scale),.0045*scale,-2);
  }else if(k===24){
   rho=.131+.66*v;
   const size=(.008+.051*u**3)*fade;
   spark(point(.106*sin(life)),size,size*(1+.86*wave),scale*(.64+pulse),i%4?.1:.492,a);
  }else if(k===26){
   const R=(.043+.069*u)*scale*(1.+.09*wave);
   const o=point();
   ball(o,R,.416+.096*u,a,.754+.22*v,.68);
   ball(point(.14*R,-.16*R,-.61*R),R*.389,.844);
   circle(o,R*1.02,.028,0,-6);
   if(variant===1)ball(point(.79*R,.21*R),R*.66,.49,a,.81,.71);
   if(variant===2)for(let j=0;j<7;j++)ball(point(R*cos(j*tau/7),R*sin(j*tau/7)),R*.31,.43);
   spark(o,R*2.14,R*2.14,.41,.424);
  }else if(k===27){
   const R=(.047+.054*u)*scale;
   ball(point(),R,.903+.067*v,life);
   const spikes=[13,7,21][variant];
   for(let j=0;j<spikes;j++){
    const alpha=j*2.4+life,zz=(2*j+1)/spikes-1;
    const rad=Math.sqrt(1-zz*zz);
    const spike=g=>point(g*R*rad*cos(alpha),g*R*rad*sin(alpha),g*R*zz);
    rod(spike(.79),spike(variant===1?1.87:1.49),.074*R,-1,variant===2?.12:1.3);
    if(variant!==2)ball(spike(variant===1?1.89:1.55),R*(variant===1?.23:.177),.09);
   }
  }else if(k===28){
   const R=(.048+.035*u)*scale;
   const yaw=a+sin(life)*.67+1.1;
   ball(point(),R,.139+.21*u,yaw,[.395,.72,.31][variant],.396);
   if(variant===2)ball(point(.16*R,.5*R),R*.73,.29,yaw+.38,.45,.45);
   const flag=(pos,branch)=>{
    const angle=yaw+.34*sin(life*3.+pos*4.+branch)+branch*.24;
    const len=R*(.86+pos*.25);
    const o=point();
    return [o[0]-r*len*cos(angle),o[1]-r*len*sin(angle),o[2]+.22*r*R*sin(pos)];
   };
   for(const branch of (variant===1?[0]:variant===2?[-1,0,1]:[-1,1]))for(let j=0;j<6;j++)
    rod(flag(j,branch),flag(j+1,branch),.022*R,.35);
  }else if(k===29){
   // A brief contraction travels through the shoal. The long body, both
   // fins and tail use one heading, with a small independent body roll.
   rho=.62-.039*row+.046*sin(life)+.054*(u-.5)-.029*wave;
   const w=(.056+.043*v)*scale;
   const yaw=a+side*1.571+.13*sin(life*2.7);
   const o=point();
   const col=[.047,.105,.017,.48,.137,.57,.95,.062][i%8];
   const roll=.37*sin(1.6*life),dive=.19*cos(1.33*t+phase);
   const fish=figureFrame(b,...o,w*r,yaw,roll,dive,k,i,variant,col,t,phase,pulse,s.bass,true);
   const len=[.87,.76,1.15][variant],height=[.67,.71,.244][variant];
   surface.add(...o,r*w,len,height,[.26,.59,.23][variant],0,28,k,yaw,col,yaw,roll,dive,variant);
   const wag=.19*sin(t*(5.2+2*u)+phase);
   const hinge=-len*.78;
   for(const sign of [-1,1]){
    const Y=sign*(variant===0?.24:.14);
    fish.orb(hinge-.24,Y,wag,.356,.123,.056,col,-sign*.59,sign*wag);
    if(variant===0){
     fish.rod(-.13,.44*sign,0,-.55,1.11*sign,.02,.161,col,.006);
     fish.rod(-.55,1.11*sign,.02,-.91,1.21*sign,wag,.022,-1,.001);
    }else if(variant===1){
     for(let n=0;n<5;n++){
      const x=(n-2)*.26,y=sign*.61*Math.sqrt(1-x*x);
      fish.rod(x,y,0,x*1.22,y*1.36,0,.061,-1,.003);
     }
    }else fish.rod(.86,.046*sign,0,1.62,.015*sign,.012,.058,col,.012);
   }
   fish.orb(-.18,-.088,.23,-hinge*.39,.118,.049,col,.36+.31*wag,.38);
   if(i%4===0)spark(point(0,side*w*1.49),.013,.013,.76,-6,0,29);
  }
 }
 if(k===29){
  const n=quality*quiet*149;
  for(let i=0;i<n;i++){
   const a=random(830+i)*tau+.13*sin(t+i);
   const rad=.22+.54*random(141+i);
   const life=(random(111+i)+t*(.13+.16*random(i)))%1;
   const depth=.47+(1-life)*(q.shaft-1.53);
   if(eye+depth<.01)continue;
   const size=.004+.024*random(i+891)**3;
   spark([x+rad*r*cos(a),y+rad*r*sin(a),z+depth*r],size,size,smooth(life*6)*smooth(6*(1-life))*.85,-6,0,29);
  }
 }
}
