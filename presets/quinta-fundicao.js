// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// A quinta fundição · cadinhos de faiança em torno de um poço.
// Recursive ceramic kilns. Pick a child, descend, then measure the
// remaining world in units of that child without changing its projection.
if(!s.mesh){
 const vertex=`
 ${atlasVertex()}
 ${foundryVertex()}
 void main(){
  tag=C;info=B;atlasNormal=vec3(0.);
  if(C.x>=10.){buildRealm();return;}
  if(C.x<0.){world=vec3(uv,0.);st=vec4(0.);gl_Position=vec4(2.*uv-1.,.99997,1.);return;}
  float u=uv.x,v=uv.y;
  float a=u*tau+C.z,r=A.w;
  vec2 radial=vec2(cos(a),sin(a));
  vec3 p;float elev=0.;
  if(C.x==9.){
   p=vec3(.843*radial*v,0.)*r;
  }else if(C.x<.5){
   // Outer skirt, turned foot, lip, brass seat, inner wall and throat.
   const vec2 profile[17]=vec2[17](
    vec2(.896,28.6),vec2(.918,.43),vec2(.97,.39),vec2(.978,.18),
    vec2(1.,.157),vec2(1.,.026),vec2(.99,.007),vec2(.968,0.),
    vec2(.93,.002),vec2(.915,.027),vec2(.89,.033),vec2(.878,.061),
    vec2(.867,.139),vec2(.843,.155),vec2(.827,.186),vec2(.828,.57),vec2(.825,28.6));
   vec2 q=profile[int(16.*v+.5)];
   q.y=min(q.y,B.w<0.?3.8:B.w+12.);
   float teeth=1.-smoothstep(.17,.42,abs(fract(u*24.)-.5));
   if(mod(floor(C.y/256.),8.)==1.&&q.x>.96)q.x+=.036*teeth;
   p=vec3(radial*q.x,q.y)*r;
   elev=q.y;
  }else if(C.x>7.5){
   float radius=.66+.58*v;
   p=vec3(radial*radius,-.046)*r;elev=radius;
  }else if(C.x>6.5){
   // A cutting head and its opposing catcher share the same axial plane.
   vec2 axis=vec2(cos(C.z),sin(C.z));
   vec2 normal=vec2(-axis.y,axis.x);
   p=vec3(axis*(u*2.-1.)*.832+normal*(v-.5)*B.x,0.)*r;
  }else if(C.x>5.5){
   // Twelve copper winding packs. A recessed ceramic separator between turns.
   float arc=fract(12.*u);
   float arch=sin(v*3.14159);
   float pad=smoothstep(.0,.15,min(arc,1.-arc));
   float radius=.712+.182*v+.039*pad*arch;
   p=vec3(radial*radius,.05-.105*arch*pad)*r;
   elev=pad;
  }else if(C.x>4.5){
   // Stepped annular gear with flat lands, a bevel and a tooth flank.
   float tooth=1.-smoothstep(.19,.36,abs(fract(u*24.)-.5));
   float radius=mix(.792,1.+.053*tooth,min(1.,v*1.5));
   float height=.034-.081*smoothstep(0.,.26,v)+.022*smoothstep(.5,.67,v)+.123*smoothstep(.68,1.,v);
   p=vec3(radial*radius,height)*r;elev=tooth;
  }else if(C.x>3.5){
   // A curved pouring spout. Liquid and the moulds share world coordinates.
   vec2 axis=normalize(B.xy-A.xy);
   vec2 across=vec2(-axis.y,axis.x);
   float bend=sin(u*3.14159);
   vec3 base=mix(A.xyz,B.xyz,u)+vec3(across*r*.58,-r*.68)*bend;
   p=base-A.xyz+vec3(across*(v-.5)*r,r*.17*sq(2.*v-1.));
   elev=bend;
  }else if(C.x<1.5){
   // Swept compressor blades, crowned along the chord and twisted at the tip.
   float radius=.185+.624*u;
   float bladeWidth=5.36/C.w;
   float phi=C.z+B.x+.68*u-.29*u*u+bladeWidth*(v-.5);
   float crown=.077*sin(v*3.14159);
   float depth=.187-.072*u+.109*(v-.5)*(1.35-u)-crown;
   p=vec3(vec2(cos(phi),sin(phi))*radius,depth)*r;elev=radius;
  }else if(C.x<2.5){
   // A tapered strip follows each ember along a short, rising arc.
   float life=B.x;
   float t=max(0.,life-(1.-u)*B.y);
   float az=C.z+B.z*t*(1.-.27*t);
   vec2 dir=vec2(cos(az),sin(az));
   vec2 tangent=vec2(-dir.y,dir.x);
   float reach=C.w+B.z*.17*t+.16*t*t;
   float rise=.019+t*(B.w-.19*t);
   vec3 center=vec3(dir*reach,-rise);
   vec3 velocity=vec3(dir*(.17*B.z+.32*t)+tangent*reach*B.z*(1.-.54*t),.38*t-B.w);
   vec3 eye=vec3(0.,0.,-pose.z)-A.xyz-center*r;
   vec3 side=normalize(cross(eye,velocity));
   float width=clamp(length(eye)*3.1*view.w/pose.w,.0029*r,.096*r)*sqrt(C.y);
   p=center*r+side*width*(v-.5)*(.14+.86*u)*(1.-smoothstep(.58,1.,life));
   elev=life;
  }else{
   float radius=.803*v;
   p=vec3(radial*radius,B.x<0.?.38:.034+.321*v)*r;elev=radius;
  }
  world=A.xyz+p;
  st=vec4(uv,elev,r);
  if(C.x==3.||C.x==9.)st.xy=p.xy/r;
  vec3 d=world-vec3(0.,0.,-pose.z);
  gl_Position=seaProject(d);
 }`;
 const fragment=`
 float comb(float p,float r,float w){return line(fract(p+.5)-.5,r,w)*(1.-smoothstep(.23,.65,w));}
 ${atlasFragment()}
 ${foundryFragment()}
 void shadeFoundry(){
  if(tag.x>=10.){color=paintRealm();return;}
  if(tag.x<0.){color=printFilm(vec3(.009,.018,.04)+.015*world.y);return;}
  if(tag.x==9.){
   // A recessed casting seals the interstices. Apertures are in the same
   // rotating reference frame as both sizes of satellite and the main bores.
   float R=length(st.xy),sector=tau/tag.w;
   float theta=(fract((atan(st.y,st.x)-tag.z)/sector+.5)-.5)*sector;
   vec2 p=R*vec2(cos(theta),sin(theta));
   float mainOrbit=.804/(1.+sin(sector*.5));
   vec2 gap=R*vec2(cos(abs(theta)-.5*sector),sin(abs(theta)-.5*sector));
   float cut=min(R-info.w,length(p-vec2(mainOrbit,0.))-tag.y);
   cut=min(cut,min(length(gap-vec2(.704,0.))-info.x,length(gap-vec2(info.z,0.))-info.y));
   if(cut<-.026*tag.y)discard;
   float seam=smoothstep(.002,.055,cut);
   float tarnish=rock(st.xy*14.);
   vec3 metal=mix(vec3(.025,.036,.059),vec3(.149,.207,.221),seam*(.41+tarnish));
   metal+=vec3(.57,.28,.064)*line(cut-.013,.002,fwidth(cut))*(.43+score.z);
   color=printFilm(metal*(.57+.38*R));
   return;
  }
  if(tag.x>7.5){
   float d=abs(st.z-.948);
   float g=exp(-14.*d)*.32+exp(-6.8*d)*.163;
   color=vec4(mix(vec3(1.,.243,.028),vec3(.05,.82,1.),info.y)*g*info.x*smoothstep(0.,.15,st.y)*(1.-smoothstep(.79,1.,st.y)),1.);
   return;
  }
  if(tag.x>6.5){
   float d=abs(st.y-.5);
   float edge=exp(-65.*min(st.x,1.-st.x));
   vec3 beam=mix(vec3(1.,.083,.014),vec3(.042,.66,1.),tag.y);
   float hot=exp(-13.*d)+.25*exp(-5.*d);
   color=vec4((beam*(hot+edge*.8)+vec3(.79,.74,.59)*exp(-23.*d))*info.y,1.);
   return;
  }
  if(tag.x==2.){
   float brightness=(.82+1.18*st.x)*(1.-.36*smoothstep(.45,1.,st.z))*(.8+.2*tag.y);
   color=printFilm((vec3(1.,.36,.049)+vec3(.62,.59,.31)*pow(st.x,4.))*brightness);
   return;
  }
  vec3 eye=vec3(0.,0.,-pose.z);
  vec3 V=normalize(eye-world);
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  if(tag.x==1.){
   // Differentiate the blade surface for a continuous moving highlight.
   float bladeWidth=5.36/tag.w;
   float phi=tag.z+info.x+.68*st.x-.29*st.x*st.x+bladeWidth*(st.y-.5);
   vec2 axis=vec2(cos(phi),sin(phi)),tangent=vec2(-axis.y,axis.x)*st.z;
   vec3 du=vec3(.624*axis+(.68-.58*st.x)*tangent,-.072-.109*(st.y-.5));
   vec3 dv=vec3(bladeWidth*tangent,.109*(1.35-st.x)-.077*3.14159*cos(3.14159*st.y));
   n=normalize(cross(du,dv));
  }
  if(dot(n,V)<0.)n=-n;
  vec3 L=normalize(vec3(-.7,.56,-.74));
  vec3 H=normalize(L+V);
  float u=st.x,v=st.y,z=st.z,r=st.w;
  if(tag.x==3.){
   u=(atan(st.y,st.x)-tag.z)/tau;
   z=length(st.xy);
  }
  float face=sat(-n.z),w=fwidth(v),wu=fwidth(u);
  float lit=sat(dot(n,L));
  vec2 local=vec2(u*60.,v*12.);
  float patina=rock(local*1.81+tag.y);
  float grit=grain(local*17.);
  float gloss=pow(sat(dot(H,n)),32.);
  float shadow=world.x*.071+world.y*.042-world.z*.013-score.x;
  float penumbra=1.-score.y*(1.-smoothstep(.22,.39,abs(shadow)));
  float firing=info.y;
  float shine=info.z;
  vec3 glaze=vec3(.064,.35,.362)*(.51+.85*patina);
  vec3 alloy=vec3(.74,.48,.229);
  vec3 flame=vec3(1.,.373,.055);
  vec3 c=vec3(0.);
  if(tag.x>5.5){
   float wire=comb(v*9.,.12,9.*w);
   float band=comb(u*12.,.07,12.*wu);
   float flux=pow(.5+.5*cos(18.84956*u-4.*score.w),4.);
   c=mix(vec3(.048,.081,.088),vec3(.72,.287,.094),z*(1.-band));
   c*=.44+.76*lit+.37*wire;
   c+=vec3(.89,.54,.29)*gloss+flame*wire*(.24+.75*flux+shine)*z;
   c+=vec3(.071,.8,.86)*band*line(v-.5,.19,w)*(.34+.65*flux);
   if(tag.w==4.)c=mix(c.bgr*vec3(.54,1.37,.96),vec3(.13,.37,.42),.21);
  }else if(tag.x>4.5){
   float bolt=comb(u*12.,.071,12.*wu)*line(v-.315,.072,w);
   float lip=line(v-.51,.022,w)+line(v-.14,.023,w);
   float vent=comb(u*24.,.193,24.*wu)*line(v-.36,.088,w);
   vec3 steel=mix(vec3(.086,.149,.173),vec3(.61,.435,.26),z*.51+.25*patina);
   c=steel*(.35+lit*.86+.11*grit)+vec3(.52,.69,.72)*gloss+.44*alloy*lip;
   c+=vec3(.4,.76,.79)*bolt+flame*vent*(.37+.67*firing);
   c+=flame*(.21+shine)*line(v-.632,.023,w);
  }else if(tag.x>3.5){
   float stream=exp(-41.*sq(u-tag.y));
   float rim=line(abs(v-.5)-.41,.058,w);
   c=vec3(.027,.043,.061)+alloy*(rim*.82+.14*patina)*penumbra;
   c+=flame*stream*(1.21-.95*abs(2.*v-1.));
  }else if(tag.x<.5){
   float num=75.;
   float stepId=u*num;
   float seams=comb(stepId,.036,wu*num*.63);
   float brass=line(v-.443,.009,w)+line(v-.596,.008,w)+line(v-.797,.009,w)+.54*line(v-.266,.007,w);
   float fluted=comb(stepId*2.,.16,wu*num);
   float pier=comb(stepId/5.,.063,wu*num*.17);
   float wall=smoothstep(.84,.89,v)+1.-smoothstep(.08,.18,v);
   float a=fract(stepId)-.5;
   float realm=floor(tag.y/2048.);
   float row=z*.83+tag.y*.015;
   float courses=comb(row,.015,fwidth(row));
   float lace=comb(3.*stepId,.104,wu*num*2.)*line(v-.478,.024,w);
   float scale=length(vec2(a*1.48,(v-.481)*14.));
   float enamel=line(scale-.31,.051,w*12.+wu*num);
   float rivet=(1.-smoothstep(.09,.14+w*12.,scale));
   float inset=line(v-.49,.029,w);
   vec3 material=mix(glaze,vec3(.267,.425,.412),face*.7);
   material=mix(material,alloy,sat(brass+.6*inset*fluted));
   material*=.84+.31*patina+.18*(grit-.5)-.37*seams-.41*wall*fluted;
   material*=1.-wall*.6*(1.-pier);
   float ao=1.-.69*smoothstep(.061,.58,z);
   c=(material*(.29+.88*lit+.18*face)*(.67+.33*face)+vec3(.16,.38,.4)*gloss)*ao;
   c*=1.-.42*wall*courses;
   c+=alloy*(.31*lace+.58*enamel+.86*rivet)*sat(r*.25);
   c*=1.-.31*line(v-.524,.006,w);
   c+=glaze*.69*wall*(1.-courses)*pier*lit;
   c+=vec3(.035,.075,.107)*wall*(.46+.72*lit);
   c*=penumbra;
   if(realm>0.&&(v>.84||v<.06)){
    float seed=mod(tag.y,251.);
    float end=1.-smoothstep(info.w-.61,info.w-.13,z);
    vec3 fog=vec3(.023,.041,.058)*(.53+patina);
    if(v<.06)c=mix(c,fog,smoothstep(.31,.61,z));
    else{
     vec3 lining=fog;
     if(end>.001){
      vec3 surface=realmWall(realm,u,z,tag.z,seed,info.y);
      float theta=tau*u+tag.z;
      vec3 projection=projectMusic(theta,z,seed);
      lining=mix(fog,surface*(.83+.12*penumbra+.19*reactor.x)+projection,end);
     }
     c=mix(c,lining,smoothstep(.155,.37,z));
    }
   }
   float plinth=line(v-.705,.009,w);
   c+=vec3(.41,.88,.78)*plinth*(.12+.92*shine);
   float bounce=exp(-abs(v-.84)*13.);
   c+=flame*(.21*firing+.68*shine)*bounce*(.54+patina);
   c+=flame*brass*.24*shine;
   float tooth=comb(u*tag.w,.082,wu*tag.w);
   float marker=line(v-.472,.024,w);
   float runner=fract(u-score.w*.175);
   float chase=pow(.5+.5*cos(runner*tau),5.);
   float wick=(.34+.66*chase)*(.55+.45*patina);
   c+=info.x*(vec3(1.,.51,.15)*((.51+wick)*marker+.57*fluted*line(v-.59,.024,w)+tooth*face*.45)
    +vec3(.62,.21,.038)*exp(-17.*abs(v-.49))
    +vec3(.86,.62,.32)*chase*(.5*face+.27*wall*exp(-z*2.))
    +flame*wall*(.17+pier*.34+wick*.19)*exp(-3.5*abs(z-.25)));
   c+=vec3(.12,.53,.49)*tooth*face*(.18+score.z*.17);
   c+=flame*(.25*shine+.69*info.x)*exp(-11.*abs(v-.51));
  }else if(tag.x<1.5){
   float strip=pow(sat(1.-abs(2.*v-1.)),3.);
   float ridge=line(v-.114,.024,w);
   float stress=sin(72.*u+tag.y)*.019;
   vec3 steel=mix(vec3(.071,.136,.165),vec3(.48,.65,.63),.16+.53*v+.18*strip+stress);
   c=steel*(.26+lit*.9)*(.74+.26*patina)*penumbra;
   c+=vec3(.72,.88,.96)*(.74*gloss+.52*ridge+.36*pow(sat(dot(H,n)),8.));
   c+=alloy*(.32+.86*shine)*line(u-.91,.02,fwidth(u));
   c+=flame*(.095+.79*firing)*(sq(v)+.53*line(u-.05,.04,fwidth(u)));
   c*=.56+.44*smoothstep(0.,.41,u);
  }else{
   // Deep fire behind the rotor, a fixed axle and a machined retaining ring.
   float fw=fwidth(z);
   c=vec3(.021,.052,.073)+flame*(.23+.86*firing+.24*shine)*(.6+.4*patina);
   c*=.32+.68*smoothstep(.12,.39,z);
   c+=vec3(.77,.31,.08)*line(z-.765,.023,fw)*(.37+firing);
   float screws=comb((u-info.x/tau)*8.,.088,wu*8.);
   float spiral=comb(u-info.x/tau-3.1*z,.046,wu+3.*fw);
   if(z<.192){
    c=vec3(.041,.094,.105)*(.72+.33*patina)+alloy*(.74*line(z-.154,.013,fw)+.61*screws*line(z-.127,.008,fw));
    c+=vec3(.94,.79,.53)*spiral*(1.-smoothstep(.093,.111,z));
   }
   if(info.x<0.){
    // Resolve subpixel branches into a single patterned end plate.
    float sector=tau/tag.w;
    float theta=(fract(u*tag.w+.5)-.5)*sector;
    float orbit=.804/(1.+sin(.5*sector));
    float d=length(vec2(z*cos(theta)-orbit,z*sin(theta)))/(.967*orbit*sin(.5*sector));
    float edge=fwidth(d);
    c=mix(vec3(.023,.048,.071),vec3(.068,.149,.164),smoothstep(.69,.98,d));
    c+=vec3(.46,.36,.19)*line(d-.92,.087,edge);
   }
  }
  float fog=1.-exp(-.0037*max(0.,world.z)-.0000025*sq(distance(eye,world)));
  vec3 vapor=mix(vec3(.004,.009,.021),vec3(.012,.05,.066),sat(.5+V.y));
  vec3 air=mix(c,vapor,fog);
  color=printFilm(air*exposure());
 }
 float seaAbsorption(float depth){
  return .37+.55*(1.-exp(-.039*max(0.,depth)));
 }
 vec3 transmission(float amount){
  return mix(vec3(1.),vec3(.23,.88,1.),amount);
 }
 void main(){
  // Filter the image behind each visible entrance, even in a side tunnel.
  // Measure the column at its native scale (10 units per bore radius).
  if(tag.x==27.&&info.w>0.){
   float column=seaAbsorption(10.*info.w);
   // Transmission multiplies. Remove the share already handled by immersion
   // so the overlap doesn't briefly restore red in the middle of the fade.
   color=vec4(transmission(column)/transmission(column*(1.-info.z)),1.);
   return;
  }
  shadeFoundry();
  if(sea.x>0.&&tag.x!=29.){
   float absorption=sea.x*seaAbsorption(world.z+pose.z);
   color.rgb*=transmission(absorption);
   if(tag.x!=16.&&tag.x!=2.&&tag.x!=7.&&tag.x!=8.&&tag.x!=26.&&tag.x!=27.)
    color.rgb+=vec3(.002,.069,.116)*absorption;
  }
 }`;
 s.mesh=tideMesh(s,vertex,fragment,[[168,16,128],[72,16,384],[36,16,1024],[9,6,4096],[120,6,256],[28,1,5000],[12,4,2400],[16,8,7500],[72,6,256],[1,1,1],[32,6,3200],[12,6,7600,null,true],[20,12,6400,null,true],[14,1,12500],[64,1,5000,null,true],[16,8,2000],[4,1,14500],[1,2,720],[60,4,440],[1,1,8300],[56,14,128],[36,4,8,"premultiplied"],[56,14,128,"multiply"]],2376000,16);
}
const m=tideSignal(a,s),opt=a.presetParams??{};
const [large,medium,small,rotor,gear,pool,spout,distant,motor,sky,,,,,,,sparks,laser,halo]=s.mesh.batches;
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
const worldCount=82;
const limit=Math.min(8,Math.max(3,Math.round(opt.branches??7)));
// Addresses remain stable while we pass through the lip. Changing origin
// every generation bounds depth and keeps the smallest visible rim precise.
function mix(n){
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
}
const unit=n=>mix(n)/4294967296;
function kiln(id,slot,n,angle,x,y,z,r){
 const sine=Math.sin(Math.PI/n),orbit=.804/(1+sine),size=.967*orbit*sine;
 const kind=unit(id+837)<.19?4:mix(id+18)%4;
 const drive=(unit(id+83)>.5?1:-1)*(.106+.095*unit(id+75));
 return {id,slot,n,angle,x,y,z,r,orbit,size,heart:.96*(orbit-size),kind,drive,
  shaft:3.15+1.20*unit(id+7),world:1+mix(id+317)%worldCount,door:unit(id+101)<.4?0:1+mix(id+84)%14};
}
function split(q){
 if(q.children)return q.children;
 q.children=[];
 for(let i=0;i<q.n;i++){
  const id=mix(q.id+Math.imul(0x9e3779b9,i+1)),a=q.angle+i*2*Math.PI/q.n;
  const n=3+Math.floor(unit(id+5)*(limit-2));
  q.children.push(kiln(id,i,n,a+.11+.58*unit(id+6),
   q.orbit*Math.cos(a),q.orbit*Math.sin(a),q.shaft+.24*(unit(id+9)-.5),q.size));
  q.children[i].carrier=q.drive;
  q.children[i].sealed=unit(id+341)<.32;
  if(q.children[i].sealed&&!q.children[i].door)q.children[i].door=1+mix(id+888)%14;
  q.children[i].world=1+((q.id%worldCount+11*i)%worldCount);
 }
 return q.children;
}
// A second orbit fits in the gaps. These are full kilns, sharing the
// parent's carrier. Build them once so a future pilot and the renderer
// always refer to exactly the same mouths.
function satellites(q){
 if(q.idlers)return q.idlers;
 const n=q.n;
 // Both rows are independent destinations. Limit the radius by the three
 // nearest solid surfaces, including the turbine at the centre.
 const outer=.704,inner=[0,0,0,.461,.514,.261,.316,.362,.403][n];
 const clearance=d=>Math.hypot(d-q.orbit*Math.cos(Math.PI/n),q.orbit*Math.sin(Math.PI/n))-q.size;
 const a=Math.min(.104,.883*clearance(outer));
 const b=.863*Math.min(inner-q.heart,clearance(inner),outer-a-inner);
 q.idlers=[];
 for(let row=0;row<2;row++)for(let i=0;i<n;i++){
  const phi=q.angle+2*Math.PI*(i+.5)/n,key=mix(q.id+319*i+171+row*58371);
  const d=row?inner:outer;
  const wheel=kiln(key,i,Math.min(limit,3+key%3),phi,d*Math.cos(phi),d*Math.sin(phi),q.shaft-.045,row?b:a);
  wheel.idler=true;wheel.kind=1;wheel.carrier=q.drive;
  if(row||unit(key+149)<.76)wheel.door=1+mix(key+954)%14;
  wheel.sealed=unit(key+221)<(row?.75:.39);
  q.idlers.push(wheel);
 }
 return q.idlers;
}
// The entrance and every subsequent destination share one shuffled cycle.
function drawWorld(id,previous){
 if(!s.bag.length){
  s.bag=Array.from({length:worldCount},(_,i)=>i+1);
  for(let i=worldCount-1;i>0;i--){
   const j=mix(id+i*37)%(i+1);
   [s.bag[i],s.bag[j]]=[s.bag[j],s.bag[i]];
  }
  if(s.bag.at(-1)===previous)[s.bag[worldCount-1],s.bag[0]]=[s.bag[0],s.bag.at(-1)];
 }
 return s.bag.pop();
}
if(!s.root||s.limit!==limit){
 s.bag=[];s.smallIn=2+mix((a.seed??1337)+86)%3;
 s.limit=limit;
 const outer=kiln(mix((a.seed??1337)+29),0,Math.min(5,limit),-1.49,0,0,0,1);
 // Keep the familiar five at the entrance unless the control asks for fewer.
 s.root=split(outer)[2];
 Object.assign(s.root,kiln(s.root.id,2,Math.min(5,limit),-1.51,s.root.x,s.root.y,s.root.z,s.root.r));
 s.inflow=0;s.reactor=new Float32Array(4);
 s.root.world=drawWorld(opt.shuffleSeed??s.root.id);s.waterTime=-9;s.waterSide=0;s.root.door=0;
 s.parents=[outer];s.travel=(a.reducedMotion||opt.descent===0)?0:s.root.world===29?.025:.27;s.depth=0;s.route=[];s.pace=.344;s.gears=0;s.rotor=0;s.embers=0;s.transit=0;
 s.nextFault=1;s.nextCore=2;s.heading=0;s.look=new Float32Array([1,0,1,0]);
 s.bankTime=-1.8-unit(s.root.id+41);s.sweep=0;s.bankDuration=0;
 s.roll=0;s.tilt=0;s.lean=0;s.bass=0;s.air=0;s.glide=null;s.sign=null;s.previousDepthSign=false;s.signCount=0;s.nextSign=mix((a.seed??1337)+411)%20;s.signOffset=mix((a.seed??1337)+189)%5;s.fps=null;s.broadcast=null;s.stationBands=new Float32Array(17);
 s.events=[];s.t=0;s.last=-8;s.store=0;s.count=0;s.gate=-30;s.saved=0;
}
// Reserve the complete path in local coordinates. Only one new kiln
// joins the tail at a crossing, without changing the nine already in view.
function prepare(){
 const parent=s.route.at(-1)??s.root;
 const small=s.smallIn--===0;
 if(small)s.smallIn=3+mix(parent.id+97)%4;
 const level=s.depth+s.route.length;
 const central=!small&&level>=s.nextCore&&level<s.nextFault;
 const list=small?satellites(parent):split(parent);
 const offset=Math.floor(m.balance*4.6+m.contrast*3+.5);
 const start=Math.floor(unit(parent.id+211)*list.length);
 let next=list[(start+offset+list.length)%list.length];
 if(central){
  const key=mix(parent.id+85632);
  next=parent.core=kiln(key,parent.n,3+key%(limit-2),parent.angle+.27,0,0,parent.shaft,parent.heart);
  next.carrier=0;next.axial=true;next.door=0;
  s.nextCore=level+3+key%4;
 }
 // Keep siblings distinct when the chosen destination already appears here.
 const world=drawWorld(next.id,parent.world);
 const other=list.find(q=>q.world===world);
 if(other)other.world=next.world;
 next.world=world;
 split(next);
 // Prefer a mechanical encounter on the flight path. Leave some mouths bare.
 if(!central&&!next.door&&unit(next.id+471)<.68)next.door=1+mix(next.id+473)%14;
 // Reserve a second approach before either mouth becomes visible.
 if(!small&&level>=s.nextFault){
  const hand=m.balance>.08?1:m.balance<-.08?-1:(mix(parent.id+6)&1?1:-1);
  const reject=list[(next.slot+hand+list.length)%list.length];
  reject.door=[3,6,9,12,13][mix(reject.id+72)%5];
  reject.sealed=true;
  parent.diversion={reject,spin:hand*(1.12+.54*unit(parent.id+83))};
  next.door=9+mix(next.id+529)%6;
  s.nextFault=level+5+mix(parent.id+12)%4;
 }
 // Keep the two choices legible even when neighbouring kilns drew
 // the same lock. Do not change any mouth after its first appearance.
 if(next.door&&next.door===parent.door)
  next.door=next.door===14?9:next.door+1;
 if(!small){
  const used=new Set([next.door]);
  const avoid=parent.diversion?.reject;
  if(avoid){
   if(used.has(avoid.door))avoid.door=3;
   used.add(avoid.door);
  }
  for(const sibling of list){
   if(!sibling.door||sibling===next||sibling===avoid)continue;
   while(used.has(sibling.door))sibling.door=1+(sibling.door+4)%14;
   used.add(sibling.door);
  }
 }
 // A compressor occupies a spare socket, never the pilot or the failed gate.
 const spare=list.filter(child=>child!==next&&child!==parent.diversion?.reject);
 if(spare.length&&(central||unit(parent.id+287)<.49)){
  const motor=spare[mix(parent.id+158)%spare.length];
  motor.compressor=true;
 }
 next.onPath=true;
 s.route.push(next);
}
while(s.route.length<10)prepare();
const speed=a.reducedMotion?0:Math.max(0,Math.min(12,opt.descent??1/3));
// The next ten entries define one continuous optical distance to the
// vanishing point. A local change of units must not restart an easing ramp.
const camZ=20.8,lead=camZ*.1;
function span(){
 let far=0;
 for(let i=s.route.length-1;i>0;i--)far=s.route[i].z+s.route[i].r*far;
 const target=s.route[0],end=target.r*far;
 const length=Math.log((lead+target.z+end)/(target.r*lead+end));
 return {length,end};
}
let leg=span();
// Filter the common clock's rate, not its dt. Preserve pause, speed controls
// and a steady glide between transients without applying rhythm speed twice.
const clock=m.dt>0?m.step/m.dt:1;
s.glide??=clock;
if(m.dt>0)s.glide+=(clock-s.glide)*-Math.expm1(-m.dt/2.15);
s.pace+=(.344+.033*m.weight-s.pace)*-Math.expm1(-m.dt/3.4);
let distance=s.travel*leg.length+s.pace*speed*m.dt*s.glide;
while(distance>=leg.length){
 distance-=leg.length;
 s.parents.push(s.root);
 if(s.parents.length>2)s.parents.shift();
 s.heading=s.root.diversion?.spin??0;
 s.root=s.route.shift();s.depth++;
 prepare();leg=span();
}
const target=s.target=s.route[0];
s.travel=distance/leg.length;
const tau=2*Math.PI;
s.gears+=m.step*(a.reducedMotion?0:.84+.44*m.body);
function position(q){
 const a=s.gears*(q.carrier??0),c=Math.cos(a),v=Math.sin(a);
 return [c*q.x-v*q.y,v*q.x+c*q.y];
}
// Aim through each threshold toward the next two moving apertures.
const [px,py]=position(target),[nx,ny]=position(s.route[1]),[fx,fy]=position(s.route[2]);
const t=s.travel,zoom=Math.pow(target.r,t),scale=10/zoom;
const start=target.z+lead,finish=target.r*lead;
const remaining=(start+leg.end)*Math.exp(-distance)-leg.end;
const dz=target.z-remaining+zoom*lead;
// Interpolate across the lip with nonzero shared slopes in physical space.
// Keep the line of flight inside the small branch even when the orbit turns.
const slide=(start-remaining)/(start-finish);
const aim=(current,next,far)=>{
 const a=.48*current+.12*target.r*next;
 const b=current+target.r*(.48*next+.12*s.route[1].r*far);
 // A tiny central bore has no lateral approach. Defer the outward turn
 // until the camera is within one child radius, keeping the exit slope.
 const bend=target.axial?1/(1+((1-slide)/target.r)**2):1;
 const tangent=.65*(start-finish)*slide*(1-slide)*bend;
 return a+(b-a)*smooth(slide)+tangent*((1-slide)*current/target.z-slide*next/s.route[1].z);
};
// Two pilot points in each bore draw an arc towards the clear side.
const axial=target.z-remaining;
let [dx,dy]=guideBore(s.root,target,px,py,aim(px,nx,fx),aim(py,ny,fy),axial,lead,smooth);
const motion=a.reducedMotion?0:sat(speed*6)*(opt.bank??1);
const detour=s.root.diversion;
s.reject=detour?.reject;
s.fault=0;s.jam=0;s.commit=1;
// Recover the horizon over the following shaft, without accumulating
// a new rotation on every visit or changing the optical speed.
let yaw=0,pitch=0,spin=s.heading*(1-smooth(t/.86));
if(detour){
 const [rx,ry]=position(detour.reject);
 // Let the pilot see the arc before pulling away. Match position and
 // velocity on the prepared route again just before the scale change.
 const approach=smooth((t-.12)/.44);
 const commit=s.commit=smooth((t-.63)/.344);
 const lure=approach*(1-commit);
 const warning=smooth((t-.49)/.083);
 s.fault=warning*(1-.48*smooth((t-.69)/.23));
 s.jam=.43*smooth((t-.34)/.209)*(1-.73*smooth((t-.596)/.061))+
  .038*warning*Math.sin((t-.54)*124)*(1-smooth((t-.62)/.08));
 const radius=Math.hypot(dx,dy)/s.root.orbit;
 dx+=lure*(rx*radius-dx);dy+=lure*(ry*radius-dy);
 const gaze=(a,b,eye)=>lure*(a-eye)+4*commit*(1-commit)*(b-eye)*.54;
 const maxLook=.168*motion/Math.max(1,speed);
 yaw=maxLook*Math.tanh(gaze(rx,px,dx)/(.188*remaining));
 pitch=maxLook*Math.tanh(gaze(ry,py,dy)/(.188*remaining));
 spin+=detour.spin*smooth((t-.563)/.436);
}
s.look[0]=Math.cos(yaw);s.look[1]=Math.sin(yaw);
s.look[2]=Math.cos(pitch);s.look[3]=Math.sin(pitch);
const water=seaCrossing(s,axial,m,a.reducedMotion,smooth);
if(water[1]>0)s.mesh.batches[20].add(0,0,0,1,0,0,0,0,29);
s.frame=[dx,dy,dz,zoom];
let x=0,y=0,z=0,r=1,top=s.root;
for(let i=s.parents.length-1;i>=0;i--){
 if((z-dz)*scale < -camZ && Math.hypot(x-dx,y-dy)<.818*r)break;
 const [ax,ay]=position(top);
 r/=top.r;x-=ax*r;y-=ay*r;z-=top.z*r;top=s.parents[i];
}
s.t+=m.dt/(opt.delay??1);
s.rotor-=m.step*(a.reducedMotion?.23:1)*(.92+1.17*m.body+.63*m.fire);
s.embers+=m.step*(a.reducedMotion?.32:1);
s.transit+=m.step*m.weight*(a.reducedMotion?.17:.94);
// Slow bank follows spectral colour. Impulses launch signal fronts along
// the bore, low notes in the direction of flight, high ones coming back.
const low=sat(1.78*m.low),high=sat(2.8*m.high);
s.bass+=(low-s.bass)*-Math.expm1(-m.dt/(low>s.bass?.114:.63));
s.air+=(high-s.air)*-Math.expm1(-m.dt/(high>s.air?.065:.38));
s.tilt+=(motion*(s.air-s.bass)*.158-s.tilt)*-Math.expm1(-m.dt/1.14);
s.lean+=(s.tilt-s.lean)*-Math.expm1(-m.dt/.84);
// Follow a carrier occasionally. Latch its direction at the start of
// the turn so that changing to a child cannot reverse a turn mid-flight.
s.bankTime+=motion>0?m.step:0;
if(s.bankTime>=0&&s.bankDuration===0){
 s.bankDuration=4.7+1.5*unit(target.id+831);
 s.sweep=Math.sign(s.root.drive)*(.43+.19*unit(target.id+673)+.08*m.body);
}
if(s.bankDuration&&s.bankTime>=s.bankDuration){
 s.bankTime=-4.8-5*unit(target.id+167);
 s.bankDuration=0;
}
const bank=s.bankDuration?Math.sin(Math.PI*s.bankTime/s.bankDuration)**2:0;
s.dodge=motion*spin;
s.roll=s.lean+motion*bank*s.sweep+s.dodge;
// Bar positions are logarithmic in Hz. Keep their envelopes alive between
// tunnels so a passing sign is already tuned to the current music.
const bands=s.stationBands,fft=a.spectrum,hz=a.binHz;
let riseLow=0,riseHigh=0;
let first=hz?Math.max(1,Math.round(43/hz)):0;
for(let i=0;i<bands.length;i++){
 let energy=i<6?m.low:i<12?(a.mid||0):m.high;
 if(fft?.length&&hz>0){
  const end=Math.round(43*Math.pow(2,(i+1)*.5)/hz);
  let sum=0,n=0;
  for(let j=first;j<Math.max(first+1,end)&&j<fft.length;j++){sum+=fft[j]*fft[j];n++;}
  energy=Math.sqrt(sum/Math.max(1,n));
  first=Math.max(1,end);
 }
 const level=a.audioMode==='silence'?0:sat(energy*1.24-.07);
 const rise=Math.max(0,level-bands[i]);
 if(i<7)riseLow+=rise;else riseHigh+=rise;
 bands[i]+=(level-bands[i])*-Math.expm1(-m.dt/(level>bands[i]?.036:.164));
}
if(s.broadcast&&(m.now<s.broadcast.time||m.now-s.broadcast.time>.5))s.broadcast=null;
if(m.hit){
 // Compare the attack against the local envelope. A steady bass line
 // shouldn't override a bright transient on the same beat.
 const reverse=fft?.length&&hz>0&&riseLow+riseHigh>.05?riseHigh>riseLow*10/7:m.tone>.42;
 s.broadcast={time:m.now,reverse,power:m.fire};
}
s.beacon=m.quiet>0?0:sat(a.rhythm?.beatPulse??0);
s.parked=speed===0;
scheduleSign(s,a,m,unit);
// Smooth unscaled beat confidence and the spectral balance independently.
const tempo=(a.rhythm?.confidence??0)>.4?Math.max(.65,Math.min(1.52,(a.rhythm.bpm||110)/110)):1;
s.flowRate??=1;
s.flowRate+=(tempo-s.flowRate)*-Math.expm1(-m.dt/1.36);
s.inflow+=m.dt*clock*(a.reducedMotion?.094:.26+.18*s.flowRate+.27*s.bass+.14*m.fire);
s.reactor.set([s.bass,s.air,(s.inflow*.37)%1,(a.reducedMotion?.22:1)*Math.max(m.fire,s.beacon)]);
s.store+=m.dt*(m.sustain&&m.body>.022 ? .33+m.body*.81 : 0);
if(m.dt&&s.t-s.last>2.3&&(m.hit||m.sustain&&s.store>1.24)){
 const band=Math.floor(sat(m.tone*1.46)*4.99);
 const direction=(m.tone>.35||m.contrast>.008)?1:-1;
 const enough=(m.tone<.37&&m.contrast<.017)||m.low>m.high*3.4||(m.sustain&&s.store>1.22&&m.weight<.2);
 const slot=(s.saved+band+(m.spacing<.47?2:1))%5;
 const clean=enough;
 s.events.push({start:s.t,slot,hand:direction,clean});
 s.count++;
 s.saved=clean?(slot+5+direction)%5:slot;
 if(s.t-s.gate>9&&(s.count===2||s.store>.8||m.hit&&m.fire>.58))s.gate=s.t;
 s.store=0;s.last=s.t;
}
// At most seven hops, six delay offsets and the kiln's final glow.
// Retire a cold wave before visiting every visible descendant.
const lifetime=(limit-1)*.62+6*.13+1.57;
while(s.events.length&&s.t-s.events[0].start>=lifetime)s.events.shift();
const bell=(x,a,b)=>smooth((x-a)/.34)*smooth((b-x)/.45);
const aspect=p.width/p.height;
const focal=(a.presetParams?.foundryFocal??2.62)*Math.min(1,aspect*1.19);
const pixels=.5*focal*Math.min(p.height*(a.shaderScale??1),Math.sqrt(2376000/aspect));
const mark=.36+.64*smooth(t/.35);

const rollX=Math.cos(s.roll),rollY=Math.sin(s.roll);
function compressor(q,x,y,z,r,angle,hot,glint){
 const style=mix(q.id+240)%3,blades=[12,9,15][style];
 const spin=(style===1?-1:1)*s.rotor*(.81+.45*unit(q.id+7))%tau+tau;
 if(r>.205){
  const lip=r>2?large:r>.65?medium:small;
  if(!q.compressor)lip.add(x,y,z,r,0,hot,glint,-1,0,q.id%251+256*style,angle,q.n);
  for(let j=0;j<blades;j++)
   rotor.add(x,y,z,r,spin,hot,glint,0,1,q.id%251,q.angle+j*tau/blades,blades);
 }
 pool.add(x,y,z,r,spin,hot,glint,0,3,q.id%251,q.angle,q.n);
}
function visit(q,x,y,z,r){
 const near=z+camZ,depth=near;
 const reach=Math.max(0,depth+.82*r)/focal;
 const swing=(Math.abs(s.look[1])+Math.abs(s.look[3]))*(1.1+aspect/focal);
 const reachX=reach*(aspect+.16+focal*swing),reachY=reach*(1+.16*aspect+focal*swing);
 if(Math.abs(rollX*x-rollY*y)>reachX+r*1.18||Math.abs(rollY*x+rollX*y)>reachY+1.18*r)return;
 const angle=q.angle+s.gears*q.drive;
 const spinAngle=q.angle-s.gears*(q.carrier??0)*q.orbit/q.size;
 const n=q.n,slot=q.slot,id=q.id%251;
 const focus=q===s.reject?1-s.commit:q===s.target?mark*s.commit:q===s.root?.98*(1-smooth(t/.31)):q===s.route[1]?.36*smooth((t-.55)/.45):0;
 let hot=0,glint=0,flow=-1;
 for(const e of s.events){
  const step=((slot-e.slot)*e.hand+2*n)%n;
  if(!e.clean&&step>0)continue;
  const age=s.t-e.start-step*.62-(q.id%7)*.13;
  if(age<-.26)continue;
  const heat=bell(age,-.1,1.57)*(.66+.34*unit(q.id+45));
  hot=Math.max(hot,heat*(e.clean?1:.61));
  glint=Math.max(glint,.73*bell(age,-.19,1.06));
  if(e.clean&&age>.14&&age<1.04)flow=(age-.14)/.9;
 }
 // Shorter side branches disappear below the projected rim size.
 const guided=q.onPath||q===s.root||s.parents.includes(q);
 const detail=r*Math.min(1,8*focal/Math.max(1,depth));
 const projected=pixels*r/Math.max(1,depth+q.shaft*r);
 const terminal=projected<(guided?2.1:7.4)||detail<.074;
 const quality=detail>2.7?large:detail>.92?medium:detail>.34?small:distant;
 const part=Math.hypot(x,y);
 // An opaque wall hides the entire interior of a bypassed mouth.
 const hidden=!guided&&near<-.4*r&&part>r;
 quality.add(x,y,z,r,focus,hot,glint,q.shaft,0,id+256*q.kind+2048*q.world,spinAngle,n);
 const heart=q.heart*r,base=z+r*q.shaft;
 const rimPixels=pixels*r/Math.max(.18*r,near);
 const activity=Math.min(1,.66*glint+.78*focus+.4*hot+.23*m.fire);
 if(hidden)return;
 if(q.compressor){
  compressor(q,x,y,z,r,spinAngle,hot,glint);
  return;
 }
 const blocked=(!q.idler||guided||rimPixels>55)&&near+q.shaft*r>0&&rimPixels>14&&
  populateRealm(s,m,q,x,y,z,r,near/r,rimPixels,unit,smooth,a.reducedMotion);
 if(q===s.reject&&s.fault>0&&near>0&&!a.reducedMotion){
  const age=(t-.574)/.244;
  if(age>0&&age<1){
   const burst=smooth(age/.113)*(1-smooth((age-.113)/.887));
   for(let j=0;j<82;j++){
    const key=q.id+j*197;
    const life=age*(.85+.85*unit(key+33));
    if(life>=1)continue;
    sparks.add(x,y,z+.14*r,r,life,.125+.17*unit(key+1),2.4+3.9*unit(key+7),
     .61+1.1*unit(key+5),2,burst*(.7+m.fire),tau*unit(key),.08+.29*unit(key+18));
   }
   // Blow neighbouring fuses in sequence along the failed coupling.
   for(let j=0;j<5;j++){
    const flash=Math.max(0,1-Math.abs(age*7-j-.58));
    const a=q.angle+j*2.4,rad=.35+.12*unit(q.id+j);
    if(flash>0)s.mesh.batches[19].add(x+rad*r*Math.cos(a),y+rad*r*Math.sin(a),
     z+.13*r,r,.59,.59,flash,0,16,35,0,0);
   }
   s.mesh.batches[19].add(x,y,z+.139*r,r,1.54,1.54,.49*burst,0,16,35,0,0);
  }
 }
 if(near>-.2*r&&rimPixels>11){
  if(q.kind===1)gear.add(x,y,z,r,0,hot,glint,0,5,id,spinAngle,n);
  if(q.kind===2||q.kind===4)motor.add(x,y,z,r,0,hot,glint,0,6,id,spinAngle,q.kind);
  halo.add(x,y,z,r,.34+1.48*activity,q.kind===4?1:0,0,0,8,id,angle);
 }
 // The frame and the flash are in front of the shutter. The hidden
 // subtree can be rebuilt from its address the moment a slit opens.
 if(blocked)return;
 // Each cutting station sweeps the bore. Fade it before the eye reaches the beam.
 if(q.kind===3&&rimPixels>9&&near+q.shaft*r>0&&(q.world===25||unit(q.id+337)<.23)){
  for(let k=0;k<2;k++){
   const plane=z+r*(.34+.34*k);
   const d=(plane+camZ)/r;
   if(d<.65||d>52)continue;
   const sweep=spinAngle+k*2.21+s.embers*(k%2?-.83:1.06);
   const power=(.83+.58*activity)*smooth((d-.65)/1.9)*(1-smooth((d-21)/31));
   const width=Math.max(.074,4.7*d/pixels);
   laser.add(x,y,plane,r,width,power,0,0,7,k%2,sweep);
   if(d<12)for(let j=0;j<16;j++){
    const life=(unit(q.id+j+48*k)+s.embers*(1.85+.32*unit(j)))%1;
    sparks.add(x,y,plane,r,life,.24,.44*(unit(j+2)-.5),.42,2,power,
     sweep+(j%2)*Math.PI-.31*life,.817-.38*life);
   }
  }
 }
 if(!terminal&&q.core){
  visit(q.core,x,y,base,heart);
 }else if(!terminal&&heart>.084&&part<36+heart){
  compressor(q,x,y,base,heart,angle,hot,glint);
 }
 // Recurrent jets at fixed ports on the rim. Extra streaks follow an attack.
 if(rimPixels>4&&near>-.1*r&&part<52+r){
  const count=(7+29*smooth(rimPixels/92)+57*activity*smooth(rimPixels/61))*smooth((rimPixels-4)/9);
  const budget=a.reducedMotion?count*.17:count;
  for(let j=0;j<budget;j++){
   const key=q.id+1327*j;
   const life=(s.embers*(.73+.86*unit(key+17))+unit(key+95))%1;
   const port=spinAngle+tau*(j%11)/11+.25*(unit(key+49)-.5);
   const long=j%4===1;
   const length=long?.18+.17*unit(key+28):.028+.085*unit(key+28);
   const swirl=.69*(unit(key+2)-.69);
   const gain=smooth((budget-j)/5)*(.84+.57*unit(key+26));
   const inside=j%3!==0;
   const nozzle=inside?.57+.229*unit(key+9):.91;
   const height=inside?.12+.55*unit(key+83):.022;
   if(gain>.04)sparks.add(x,y,z+height*r,r,life,length,swirl,
    .72+1.06*unit(key+64),2,gain,port,nozzle);
  }
 }
 if(terminal){
  pool.add(x,y,z+q.shaft*r,r,-1,hot*.43,glint*.16,0,3,id,angle,n);
  return;
 }
 if(near+(q.shaft+12)*r<0&&!guided)return;
 const children=split(q);
 // Small apertures can be the next destination, including on the
 // far side of a scale handoff. Never prune a pilot by its screen size.
 if((!q.idler||guided)&&(projected>49||q.idlers?.some(w=>w.onPath))&&base+camZ>0){
  const wheels=satellites(q),inside=wheels[n];
  pool.add(x,y,base+.125*r,r,wheels[0].r,inside.r,Math.hypot(inside.x,inside.y),q.heart,9,q.size,angle,n);
  for(const wheel of wheels){
   if(!wheel.onPath&&projected*wheel.r<3.6)continue;
   const [wx,wy]=position(wheel);
   visit(wheel,x+r*wx,y+r*wy,z+r*wheel.z,r*wheel.r);
  }
 }
 for(let i=0;i<n;i++){
  const child=children[i];
  const [tx,ty]=position(child);
  const cx=x+tx*r,cy=y+ty*r,cz=z+child.z*r;
  if(r>2.2&&r<34&&projected>37&&base+camZ>0){
   const edge=(q.orbit-child.r*.94)/q.orbit,stem=q.heart*.9/q.orbit;
   spout.add(x+tx*r*stem,y+ty*r*stem,base-.014*r,r*.018,
    x+tx*r*edge,y+ty*r*edge,cz-.014*r,0,4,flow);
  }
  visit(child,cx,cy,cz,child.r*r);
 }
}
visit(top,(x-dx)*scale,(y-dy)*scale,(z-dz)*scale,r*scale);
const e=(s.t-s.gate)/7;
const cut=1.72*e-.84;
const shutter=(opt.eclipse??1)*bell(e*4,0,4)*(a.reducedMotion?.34:.64);
sky.add(0,0,0,0,0,0,0,0,-1);
s.mesh.render(p,a,[cut,shutter,m.fire,s.t],[s.roll,s.bass,camZ,focal],water,bands);
