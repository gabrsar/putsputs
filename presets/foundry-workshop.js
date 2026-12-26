// Bases are measured in each model's own +Y-up frame. The wall normal points
// into the bore. Unlisted props are loose and can turn about all three axes.
function supportY(k,variant){
 switch(k){
  case 30:return -.866;
  case 32:return -.477;
  case 33:return variant===0?-.532:variant===1?-.604:-.702;
  case 38:return -.889;
  case 42:return -.626;
  case 44:return -.719;
  case 45:return -.768;
  case 47:case 50:case 51:case 55:case 56:case 57:case 58:return -.76;
  case 63:return -.84;
  case 64:return -.668;
  case 67:return -.44;
  case 68:return -.85;
  case 69:return -.82;
  case 72:return -.64;
  case 74:return -.90;
  case 75:case 77:return -.86;
  case 78:return -.87;
 }
}
// Shuffle each group independently. Never renumber visible slots
// when an object leaves the frustum or changes its level of detail.
function propModel(q,i,unit,count=3){
 const key=q.id+931+Math.floor(i/count)*7229;
 const step=unit(key+60)<.5?1:count-1;
 return (Math.floor(count*unit(key))+(i%count)*step)%count;
}
function stageFigures(s,q,x,y,z,r,eye,px,unit,smooth,reduced){
 if(px<93)return;
 const k=q.world,b=s.mesh.batches,t=s.embers,cos=Math.cos,sin=Math.sin;
 const make=k<47?soundFigures:k<63||k>80?homeFigures:outdoorFigures;
 const rand=i=>unit(q.id+6101*i+173*k);
 const hero=q===s.root||q===s.target;
 const bee=k===76,bird=k===80,boat=k===67,fly=bee||bird||k===65||k===66||k===70;
 const tau=2*Math.PI,rows=3,cols=bee?3:fly?4:4+Math.floor(rand(21)*3);
 const phase=rand(870)*tau,pitch=(q.shaft-1.54)/rows;
 const scaleLimit=bee?.188:k===54?.159:fly?.157:boat?.159:.175;
 const lift=s.ear.fire*(reduced?.12:1);
 for(let row=0;row<rows;row++){
  const level=.37+pitch*(row+.5);
  if(eye+level<-.32)continue;
  const depthPx=px*Math.max(.18,eye)/Math.max(.38,eye+level);
  const fade=smooth((depthPx-55)/85);
  if(fade<.015)continue;
  const dir=(row+(q.id&1))%2?1:-1;
  const rate=(bee?.67:bird?.49:fly?.39:boat?.125:.039)+rand(row+511)*(fly?.19:.048);
  const start=q.angle+phase+row*2.4+rand(row+121)*1.6;
  for(let j=0;j<cols;j++){
   const i=row*cols+j,variant=propModel(q,i,unit);
   const base=supportY(k,variant),fixed=base!=null;
   const f=rand(i+42),seed=tau*rand(i+227),hand=rand(i+74)<.5?-1:1;
   const beat=s.stationBands[(j*3+row*5)%17];
   const hit=Math.min(1,lift*(.28+.45*rand(75+i))+beat*(reduced?.1:.55));
   // The derivative of each flight sets its heading. Neighbours can slow,
   // hover or dart within a sector without catching the next sector.
   const freq=bee?2.24:fly?1.18:.63,wave=t*freq+seed;
   const swing=bee?.29:fly?.15:fixed?0:.094;
   const speed=fixed&&!boat?0:rate*(boat?1:dir);
   const az=start+(j+(rand(i+401)-.5)*.52)*tau/cols+speed*t+swing*sin(wave);
   const omega=speed+swing*freq*cos(wave);
   const amplitude=bee?.044:fly?.057:fixed?0:.038;
   const bobRate=bee?2.51:fly?1.43:.83,bob=t*bobRate+seed;
   const depth=level+pitch*((rand(437+i)-.5)*.29+(fixed?0:(fly?.109:.071)*sin(1.26*t+seed)));
   const size=r*Math.min(scaleLimit,pitch*.323)*(.72+.28*f)*fade;
   const radial=fixed?.822+base*size/r:
    (bee?.559:fly?.541:.545)+.112*(rand(716+i)-.5)+amplitude*sin(bob);
   const cx=x+r*radial*cos(az),cy=y+r*radial*sin(az),cz=z+r*depth;
   const dr=amplitude*bobRate*cos(bob);
   const looseDisc=k===36&&variant===0;
   const tumbling=looseDisc||[31,34,37,39,40,41,49,52,54,59,60,61,79].includes(k)&&rand(i+319)<.51;
   let rot,bank,yaw;
   if(fixed){
    rot=az+Math.PI/2+(boat?.049*sin(wave):0);
    bank=boat?.093*cos(wave)+.028*hit:0;
    yaw=boat?0:(rand(i+652)-.5)*.73;
   }else if(fly){
    rot=az+Math.atan2(radial*omega,dr)-(k===66||k===70?Math.PI*.5:0);
    bank=.31*sin(wave+.26)+dir*.16*hit;
    yaw=Math.atan2(pitch*.109*1.26*cos(1.26*t+seed),Math.hypot(radial*omega,dr)+.06);
   }else{
    rot=hand*(tumbling?seed+t*(.27+.48*f):.39*cos(wave)+.55*(rand(461+i)-.5));
    bank=(tumbling?.54:.29)*sin(wave+.73)+hand*.12*hit;
    yaw=tumbling?seed+hand*t*((looseDisc?.87:.41)+.31*f):.53*sin(.57*t+seed)+.12*cos(bob);
   }
   const detail=hero&&depthPx>183;
   const h=(.137*k+.195*row+.097*j+f*.13)%1;
   const ctx=figureFrame(b,cx,cy,cz,size,rot,bank,yaw,k,i,variant,h,t,seed,hit,s.bass,detail);
   // A recessed foot gives bench equipment a visible seat and contact edge.
   if(fixed&&!boat&&k<63){
    ctx.box(0,base-.008,0,.72,.036,.32,-3);
    ctx.box(0,base+.003,.294,.69,.017,.025,-2);
   }
   make(k,ctx);
  }
 }
}
// Positive model Z faces the viewer. Apply the same rotation order here as
// in alignProp, so a screen and its frame share the exact same perspective.
function figureFrame(b,cx,cy,cz,size,rot,bank,yaw,k,i,variant,h,t,seed,hit,bass,detail){
 const C=Math.cos(rot),S=Math.sin(rot),B=Math.cos(bank),D=Math.sin(bank);
 const U=Math.cos(yaw),V=Math.sin(yaw);
 function at(X,Y,Z){
  const x=X*U+Z*V,z=X*V-Z*U,y=Y*B-z*D;
  return [cx+size*(x*C-y*S),cy+size*(y*C+x*S),cz+size*(Y*D+z*B)];
 }
 return {
  i,variant,h,t:t+seed,hit,bass,detail,
  box(X,Y,Z,w,l,d,h,a=0,tilt=0){b[11].add(...at(X,Y,Z),size,w,l,d,-tilt,21,k,a+rot,h,rot,bank,yaw);},
  orb(X,Y,Z,w,l,d,h,a=0,tilt=0){b[12].add(...at(X,Y,Z),size,w,l,d,-tilt,20,k,a+rot,h,rot,bank,yaw);},
  rod(X,Y,Z,U,V,W,w,h,end=w){
   if(w>0&&Math.abs(X-U)+Math.abs(Y-V)+Math.abs(Z-W)>1e-5)
    b[13].add(...at(X,Y,Z),size*w,...at(U,V,W),end/w,22,k,0,h);
  },
  disc(X,Y,Z,R,h,tilt=0,a=0){b[14].add(...at(X,Y,Z),size*R,0,1,-tilt,0,24,k,a+rot,h,rot,bank,yaw);},
  ring(X,Y,Z,R,w,h,tilt=0,a=0){b[14].add(...at(X,Y,Z),size,Math.max(.001,R-w*.5),R+w*.5,-tilt,0,24,k,a+rot,h,rot,bank,yaw);},
  sail(X,Y,Z,width,height,curve,h){
   b[12].add(...at(X,Y,Z),size,width,height,curve,0,33,k,rot,h,rot,bank,yaw);
  },
  crushedTin(h){
   b[12].add(cx,cy,cz,size,1,1,1,0,34,k,rot,h,rot,bank,yaw);
  },
  optical(X,Y,Z,R,tilt=0,a=0,art=0){
   const pos=at(X,Y,Z);
   art=(art+Math.floor(i/3)+Math.floor(seed))%6;
   for(const side of [-1,1])b[14].add(...pos,size*R,.123,1,-tilt,.009*side,32,k,rot+a,art,rot,bank,yaw);
   // A narrow silver band closes each open edge, including the centre hole.
   for(const radius of [.123,1])b[14].add(...pos,size*R,radius,radius,-tilt,0,32,k,rot+a,art,rot,bank,yaw);
  },
  screen(X,Y,Z,w,l,tilt=0,a=0,channel=0){
   const program=(i*5+k+(k===82&&channel===5?3:0))%6;
   const clearance=.006;
   Y-=clearance*Math.sin(tilt);
   Z+=clearance*Math.cos(tilt);
   b[14].add(...at(X,Y,Z),size,w,l,-tilt,seed+channel*.37,31,k,rot+a,program,rot,bank,yaw);
  },
  glow(X,Y,Z,R,h,power){b[19].add(...at(X,Y,Z),size,R,R,power,0,26,k,0,h);}
 };
}

// Distinct floors for listening rooms, domestic objects and open air.
function workshopSurface(){return `
vec3 workshopWall(float k,float a,float z,float seed,float noise,float fleck){
 float t=score.w;
 float course=a/tau;
 vec2 s=vec2(course, z*.18);
 vec2 p=s*vec2(7.+mod(k,6.),6.+mod(k,5.))+seed*.17;
 vec2 uv=fract(p)-.5,w=fwidth(p);
 float f=length(uv),h=fract(k*.237+seed*.007);
 vec3 hue=pigment(h);
 float clouds=rock(vec2(cos(a),sin(a))*1.87+z*.76+noise*.44+seed);
 float tile=grain(floor(p)+.5);
 vec3 c;
 if(k==76.){
  vec2 hex=vec2(course*18.,z*4.);
  vec2 spacing=vec2(1.,1.73205);
  vec2 a0=mod(hex,spacing)-.5*spacing;
  vec2 a1=mod(hex+.5*spacing,spacing)-.5*spacing;
  vec2 h0=abs(dot(a0,a0)<dot(a1,a1)?a0:a1);
  float wax=max(h0.x,dot(h0,vec2(.5,.866025)));
  c=vec3(.42,.167,.023)*(.54+clouds+.38*noise)+vec3(.58,.238,.031)*smoothstep(.397,.5,wax);
 }else if(k==74.||k==67.){
  float whitecap=pow(.5+.5*cos(48.*z+8.*noise+9.*a+.48*t),7.);
  c=mix(vec3(.01,.049,.113),vec3(.03,.331,.421),clouds*.81);
  c+=vec3(.32,.61,.78)*whitecap*pow(fleck,2.);
  if(k==67.){
   float current=sin(9.*a-1.35*t+3.*noise)+sin(41.*z+2.4*a-.87*t);
   c+=vec3(.13,.31,.33)*pow(sat(.5+.25*current),5.);
   c+=vec3(.47,.81,.89)*pow(sat(.5+.49*sin(14.*a-2.*t+4.*clouds+noise)),15.)*fleck*.44;
  }
  if(k==74.)c+=vec3(.69,.61,.33)*pow(.5+.5*cos(a-t*.79),52.)*.61;
 }else if(k==63.||k==79.){
  float coast=.5+.39*sin(3.*a+z*1.78)+.14*noise+.048*sin(t*1.3-z*4.);
  float foam=exp(-19.*abs(coast-.62))*(.35+fleck);
  vec3 sand=vec3(.85,.59,.291)*(.62+.45*fleck);
  vec3 tide=mix(vec3(.01,.12,.32),vec3(.041,.67,.65),coast)*(.69+.54*noise);
  c=mix(sand,tide,smoothstep(.54,.65,coast))+vec3(.85,.95,.89)*foam;
  if(k==79.)c=mix(sand,vec3(.349,.098,.027),.24+.14*sin(59.*a+noise*3.+z*4.));
 }else if(k==80.||k==65.||k==71.||k==73.||k==59.||k==77.){
  vec3 sky=mix(vec3(.054,.255,.57),vec3(.85,.49,.24),.5+.5*cos(a+seed));
  if(k==80.||k==65.||k==73.)sky=mix(vec3(.039,.141,.41),vec3(.256,.682,.809),clouds);
  if(k==77.)sky=mix(vec3(.149,.21,.126),vec3(.477,.578,.17),clouds);
  if(k==59.)sky=vec3(.09,.146,.219)+.24*fleck;
  c=mix(sky,vec3(.94,.907,.84),smoothstep(.47,.69,clouds+.12*noise))*.76;
 }else if(k==66.||k==68.||k==69.||k==75.||k==76.||k==78.){
  float blades=sin(a*107.+z*3.38+11.*noise+.26*t);
  c=mix(vec3(.013,.075,.054),k==75.?vec3(.57,.36,.146):vec3(.23,.48,.092),clouds);
  c*=.63+.34*noise+.18*blades;
  if(k==66.)c=mix(c,vec3(.075,.036,.156),.73)+hue*pow(clouds,4.);
  if(k==78.)c*=vec3(1.6,.61,.47);
  if(k==68.)c+=vec3(.94,.378,.083)*pow(fleck,6.);
  c+=hue*.24*pow(fleck,5.);
 }else if(k==70.||k==47.){
  float stars=pow(grain(vec2(a/tau*900.,z*135.)+vec2(seed,0.)),19.);
  c=vec3(.007,.014,.039)+hue*.39*pow(clouds,3.)+stars*vec3(.84,.95,1.);
 }else if(k==36.||k==37.||k==42.||k==45.||k==56.){
  float groove=comb(f*19.,.18,19.*fwidth(f));
  float label=1.-smoothstep(.088,.104,f);
  c=vec3(.039,.045,.078)*(.53+fleck+1.2*groove);
  c+=pigment(tile)*(.36*label+.13*pow(.5+.5*cos(8.*a+z*4.),6.));
  if(k==36.)c+=.31*pigment(fract(f*1.6+course*3.+t*.038))*groove;
 }else if(k==43.||k==44.||k==46.||k==50.||k==58.||k==62.){
  float grain=sin(a*65.+10.*noise+clouds*7.+z*.43);
  float seam=comb(24.*course,.023,24.*fwidth(course));
  c=vec3(.37,.166,.054)*(.69+.21*grain+.41*fleck-.53*seam);
  if(k==62.)c+=vec3(.34,.32,.223)*(.81+.16*grain);
  if(k==46.)c*=vec3(.32,.79,1.22);
  if(k==44.)c*=vec3(.79,.28,.8);
  if(k==50.)c+=vec3(.21,.243,.166)*noise;
  if(k==58.)c+=vec3(.11,.064,.051)*comb(p.x+p.y,.073,w.x+w.y);
 }else if(k==48.||k==60.||k==61.||k==53.){
  float stitch=comb(p.x+p.y,.027,w.x+w.y)+comb(p.x-p.y,.027,w.x+w.y);
  float quilt=.5+.45*cos(uv.x*tau)*cos(uv.y*tau);
  c=mix(vec3(.24,.177,.26),hue*.41,quilt)*(.81+.28*fleck)+.064*stitch;
 }else if(k==64.||k==51.||k==52.||k==49.||k==57.){
  float rib=comb(p.x*5.,.077,5.*w.x);
  float seam=comb(p.y,.037,w.y)*smoothstep(.24,.78,tile);
  c=mix(vec3(.091,.116,.142),hue*.39,tile)*(.8+noise*.27+.51*rib-.6*seam);
 }else if(k==39.||k==40.||k==34.){
  float stripe=a*(k==39.?13.:6.)+z*4.+2.8*sin(3.*z+.39*t+seed);
  float ripple=pow(.5+.5*sin(stripe),12.);
  c=vec3(.025,.019,.062)+pigment(fract(h+z*.11))*(.24*ripple+.09*noise);
 }else{
  float lineA=comb(p.x,.018,w.x)*smoothstep(.16,.64,tile);
  float lineB=comb(p.y,.018,w.y)*smoothstep(.34,.8,tile)*(1.-smoothstep(.24,.39,abs(uv.x)));
  float via=line(f-.136,.021,fwidth(f));
  float trace=comb(p.x*3.+abs(uv.y)*2.,.088,3.*w.x+2.*w.y);
  c=vec3(.021,.029,.065)+hue*(.082+.091*tile);
  if(mod(k,3.)<1.)c+=hue*(lineA+lineB)*.45+pigment(tile)*.24*via;
  else if(mod(k,3.)<2.)c+=hue*(.38*via+.21*trace)*tile;
  else c+=hue*(.42*lineA+.16*lineB)*(.36+.64*tile)+.17*via;
 }
 return c;
}
`}
