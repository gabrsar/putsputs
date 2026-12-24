// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// @adaptive-blur
// Analog Rhythm • continuous 3200 × 960 panel artwork, viewed through a moving lens.
if(!s.draw){
 const {min,max,round,exp,sin,cos,PI}=Math;
 const clamp=window.PutsVFD.clamp, signal=window.PutsVFD.signals();
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('Analog Rhythm requer WebGL 2');
 s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()};
 function surface(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d');
 }
 // Keep the full rack for travel. Re-rasterize only the current close-up at high density.
 const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 function artwork(row,region){
  const [left,top,w,h,density]=region||[0,0,3200,480,min(2,limit/3200)];
  const c=surface(round(w*density),round(h*density));
  c.scale(density,density);c.translate(-left,-top);
  function box(x,y,w,h,r,color){
   c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function line(x,y,u,v,width,color){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function label(str,x,y,size,color,font='600 '+size+'px Arial'){
   c.font=font;c.textAlign='center';c.fillStyle=color;c.fillText(str,x,y);
  }
  function metal(y,h,colors){
   const g=c.createLinearGradient(0,y,0,y+h);
   colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
  }
  for(let i=row*4;i<row*4+4;i++){
   if(i%4*800>=left+w||i%4*800+800<=left)continue;
   c.save();c.translate(i%4*800,0);
   box(0,0,800,480,0,metal(0,480,['#414349','#232428','#121315','#242527']));
   box(8,27,784,419,20,metal(27,419,['#777777','#141517','#050605','#404144']));
   box(11,30,778,413,18,'#050607');
   box(18,40,764,395,13,metal(40,395,['#08090a','#262627','#080808']));
   const ink='#301c14',red='#bf3316';
   if(i<2){
    const g=c.createRadialGradient(400,275,30,400,230,400);
    ['#ffedbb','#ffda91','#efac56','#9a4a17','#331508'].forEach((v,k)=>g.addColorStop(k/4,v));
    box(29,55,742,367,9,g);
    c.save();c.translate(400,441);
    for(let j=0;j<=80;j++){
     const t=(j/80-.5)*1.8,col=j>=60?red:ink;
     c.save();c.rotate(t);
     line(0,-313,0,j%10===0?-342:j%5===0?-334:-324,j%10===0?3:1.25,col);
     line(0,-294,0,j%5===0?-284:-290,1.25,col);
     if(j%10===0)label(['−20','−10','−7','−5','−3','−1','0','+1','+3'][j/10],0,-349,22,col);
     c.restore();
    }
    for(const [start,end,col] of [[-.9,.45,ink],[.45,.9,red]]){
     for(const [radius,width] of [[310,col===red?11:5],[295,1.5]]){
      c.beginPath();c.arc(0,0,radius,start-PI/2,end-PI/2);c.strokeStyle=col;c.lineWidth=width;c.stroke();
     }
    }
    c.restore();
    label('VU',400,261,62,ink,'bold 62px Georgia');
    label('V O L U M E    U N I T S',400,285,11,ink);
    label('0 VU    •    +4 dBu',400,325,7,ink);
    label(i?'M–72   0419 R':'M–72   0419 L',400,337,6,ink);
    for(const x of [143,657]){
     line(x-6,327,x+6,327,.48,ink);line(x,321,x,333,.48,ink);
     c.beginPath();c.arc(x,327,3.6,0,PI*2);c.strokeStyle=ink;c.lineWidth=.45;c.stroke();
    }
    label(i?'R':'L',116,362,24,ink);
    label('AC   •   600 Ω',667,362,13,ink);
    box(198,382,404,48,18,metal(382,48,['#625044','#201c19','#080707']));
   }else if(i===2){
    box(26,48,748,377,10,'#081717');
    const cyan='#7ab9ae';
    label('S P E C T R U M     A N A L Y Z E R',196,89,14,cyan);
    label('32 BAND    •    PEAK HOLD',632,89,13,cyan);
    for(let j=0;j<32;j++){
     const x=90+j*20;
     if(j%4===0)label(['40','86','184','395','850','1.83k','3.94k','8.5k'][j/4],x,390,13,cyan);
     line(x,102,x,370,.65,'#42514b');
     box(x-2,100,4,4,1,'#887053');
    }
    for(let k=0;k<=6;k++)label(k?'−'+k*6:'dB',53,123+k*40,12,cyan);
    label('Hz',746,390,13,cyan);
   }else if(i===3){
    box(32,51,736,371,55,'#0b241c');
    for(let j=-8;j<=8;j++)line(400+j*40,76,400+j*40,396,j?1:1.7,'#32634a');
    for(let j=-4;j<=4;j++)line(80,236+j*40,720,236+j*40,j?1:1.7,'#32634a');
    for(let j=-40;j<=40;j++){
     line(400+j*8,232,400+j*8,240,1,'#689376');
     if(Math.abs(j)<=20)line(396,236+j*8,404,236+j*8,1,'#689376');
    }
    label('CH  1     ~     AUDIO',163,101,13,'#76bb88');
    label('TRIG   ↑   AUTO',646,101,13,'#76bb88');
   }else if(i===4){
    box(26,48,748,377,14,metal(48,377,['#130f0e','#49342a','#100f10']));
    label('S T E R E O    •    M A S T E R    T A P E',400,81,13,'#dfbe90');
    for(const x of [224,576]){
     c.save();c.translate(x,238);
     const disk=(r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()};
     disk(149,'#070606');disk(146,'#bea784');disk(144,'#433529');
     disk(140,'#c7b697');disk(135,'#756655');disk(134,'#b9a88d');
     disk(49,'#4f4031');disk(47,'#e4cb9f');disk(43,'#302822');
     for(let k=0;k<3;k++){
      c.rotate(2*PI/3);
      box(-33,-125,66,67,24,'#f1d6af');box(-33,-127,66,67,24,'#180e0a');
      c.save();c.clip();
      for(let r=67;r<(x===224?120:98);r+=1.5){
       c.strokeStyle=r%3?'#503127':'#3b241b';c.lineWidth=1.5;
       c.beginPath();c.arc(0,0,r,0,2*PI);c.stroke();
      }
      c.restore();
      box(-5,-39,10,31,5,'#0c0a09');
      label(k?'•    •    •':'P U T S    /    7',0,101,10,'#372b21');
     }
     for(let j=0;j<60;j++){
      c.rotate(PI/30);line(0,136,0,j%5?138:140,.42,'#493d31');
     }
     disk(17,'#090807');disk(13,'#988873');disk(9,'#36302a');
     c.restore();
    }
    label('REC',400,193,11,'#ebc096');
    box(379,202,42,79,7,'#120c09');
    label('L   R',400,298,11,'#ebc096');
    label('◀     19 cm/s     •     2 TRACK',400,405,12,'#c5ae8a');
   }else if(i===5){
    box(26,48,748,377,12,'#140e0b');
    const gold='#e0bd85';
    label('P E A K    P R O G R A M M E    M E T E R',272,113,16,gold);
    label('dB     /     HOLD',651,113,13,gold);
    for(let k=0;k<=40;k++){
     const x=100+k*15;
     line(x,221,x,k%5?226:231,1.4,gold);
     line(x,258,x,k%5?253:248,1.4,gold);
     if(k%5===0)label(['−60','−48','−36','−24','−18','−12','−6','0','+6'][k/5],x,245,15,k>=35?'#ff6242':gold);
    }
    label('L',69,192,21,gold);label('R',69,304,21,gold);
    for(let j=0;j<=40;j++){
     line(100+15*j,324,100+15*j,j%5?327:331,.6,'#85623f');
    }
    label('R E C    L E V E L',400,373,12,gold);
   }else if(i===6){
    box(26,48,748,377,12,metal(48,377,['#100e0c','#302921','#15110e']));
    label('E L E C T R O N    R A Y     •     I N D I C A T O R',400,89,13,'#bbab88');
    for(let k=0;k<3;k++){
     const x=170+230*k;
     for(const [r,fill] of [[109,'#050504'],[106,metal(121,212,['#f2cca2','#433021','#96785a'])],[101,'#090806'],[93,'#152320']]){
      c.beginPath();c.arc(x,226,r,0,PI*2);c.fillStyle=fill;c.fill();
     }
     label(['L O W','M I D','H I G H'][k],x,379,15,'#dbbd94');
    }
   }else{
    box(32,51,736,371,55,'#091921');
    c.save();c.translate(400,236);
    for(let j=0;j<48;j++){
     c.rotate(PI/24);
     line(0,154,0,j%6?159:166,1.5,'#64969b');
     if(j%6===0)line(0,0,0,151,1,'#345766');
     if(j%12===0){c.beginPath();c.arc(0,0,38*(1+j/12),0,2*PI);c.stroke()}
    }
    c.restore();
    label('L',264,120,17,'#8ac4cb');label('R',536,120,17,'#8ac4cb');
    label('X   /   Y',138,232,19,'#8ac4cb');
    label('P H A S E',656,232,14,'#8ac4cb');
   }
   label(['L E F T','R I G H T','F R E Q U E N C Y     •     H z','W A V E F O R M',
    'T A P E    T R A N S P O R T','S T E R E O','E M    3 4','V E C T O R S C O P E'][i],400,468,11,'#bbb8ac');
   c.restore();
  }
  return c.canvas;
 }
 const program=gl.createProgram();
 const parallel=gl.getExtension("KHR_parallel_shader_compile");
 const deferred=s.deferSetup&&parallel;
 function compile(type,src){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src);
  gl.compileShader(shader);
  if(!deferred&&!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 compile(gl.VERTEX_SHADER,`void main(){
  gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
 }`);
 compile(gl.FRAGMENT_SHADER,`
 uniform sampler2D plate,rack,trace,phaseTrace;
 uniform sampler2D detail;
 uniform vec4 crop;
 uniform vec3 relief;
 uniform vec4 drive;
 uniform vec3 shutter;
 uniform int taps;
 uniform mat3 lens;
 uniform vec2 res,needle,band[34];
 uniform vec4 cam,optics;
 out vec4 color;
 float noise(vec2 p){
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 // Object-space relief and pigment. Filter specks smaller than the pixel footprint.
 float mottling(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(noise(i),noise(i+vec2(1,0)),f.x),
             mix(noise(i+vec2(0,1)),noise(i+1.),f.x),f.y);
 }
 float capsule(vec2 p,vec2 halfSize,float radius){
  vec2 d=abs(p)-halfSize+radius;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
 }
 vec3 panel(vec2 pos,float lod,vec2 slope,float pixel){

  vec2 tile=floor(pos/vec2(800,480));
  if(any(lessThan(tile,vec2(0)))||tile.x>=4.||tile.y>=2.)return vec3(.035);
  int id=int(tile.x+tile.y*4.);
  vec2 p=mod(pos,vec2(800,480));
  vec2 q=(p-vec2(400,236))/vec2(370,185);
  if(id==3||id==7)p+=q*dot(q,q)*vec2(9,6);
  vec2 sampleAt=p;
  vec2 glass=pos-16.*slope;
  vec2 face=p-5.*slope;
  float aa=max(.065,pixel*.58)+.12*lod;
  float rim=max(abs(q.x),abs(q.y));
  float pupil=1.-smoothstep(.92,1.,rim);
  float sheen=1.;
  if(id==4){
   vec2 center=vec2(p.x<400.?224.:576.,238.);
   vec2 v=p-center-6.*slope;
   float radius=length(v);
   // The stationary recess stays behind the rotating metal flange.
   if(radius>=148.&&length(p-center)<150.)sampleAt=center+normalize(v)*150.;
   if(radius<148.){
    float a=drive.w*(p.x<400.?1.:1.22);
    sampleAt=center+mat2(cos(a),-sin(a),sin(a),cos(a))*v;
    float radial=atan(v.y,v.x+.001);
    sheen=.63+.44*pow(abs(sin(radial+.65)),5.)+.07*cos(3.5*radius)*(1.-smoothstep(.35,.9,pixel));
   }
  }
  vec2 tc=(vec2(tile.x*800.,0)+sampleAt)/vec2(3200,480);
  vec2 local=tile*vec2(800,480)+sampleAt;
  bool crisp=cam.w<=1.;
  float ink=0.;
  if(crisp&&optics.z>0.){
   ink=mottling(local*3.8)*(1.-smoothstep(.18,.65,pixel));
   vec2 jitter=vec2(ink-.5,mottling(local*1.9)-.5);
   local+=.13*optics.z*jitter;
  }
  vec2 inset=(local-crop.xy)/crop.zw;
  float border=min(min(inset.x,1.-inset.x),min(inset.y,1.-inset.y));
  float base=max(0.,lod-.585);
  vec3 c=vec3(0);
  if(border<.045)c=tile.y==0.?textureLod(plate,tc,base).rgb:textureLod(rack,tc,base).rgb;
  if(border>0.){
   float density=float(textureSize(detail,0).x)/crop.z;
   float level=log2(max(pixel*density,1.))+max(0.,lod-log2(max(pixel*3.,1.)));
   c=mix(c,textureLod(detail,inset,level).rgb,smoothstep(0.,.045,border));
  }
  c*=sheen;
  if(crisp&&optics.z>0.){
   float fiber=mottling(local*vec2(.74,5.2));
   float pits=smoothstep(.81,.98,ink+.13*(fiber-.5));
   float grain=(fiber-.5)*(1.-smoothstep(.15,.56,pixel));
   if(id<2){
    float printed=(1.-smoothstep(.22,.46,c.g))*(1.-smoothstep(.77,.96,rim));
    c=mix(c,vec3(.94,.68,.34),printed*pits*.57*optics.z);
    c+=grain*vec3(.047,.052,.042)*optics.z;
   }else{
    c*=1.+optics.z*(.115*grain-.42*pits);
   }
  }
  float edge=max(abs(q.x),abs(q.y));
  float halo=optics.x;
  if(id<2 && p.y<382. && edge<1.){
   vec2 d=p-vec2(400,441);
   float a=needle[max(0,id)];
   float x=dot(d,vec2(cos(a),sin(a))),r=length(d);
   float pointer=x-8.*dot(slope,vec2(cos(a),sin(a)));
   c*=1.-.38*exp(-.045*(x-6.)*(x-6.))*(1.-smoothstep(336.,348.,r));
   float w=mix(4.,1.25,smoothstep(70.,340.,r));
   c=mix(c,vec3(.084,.036,.018),(1.-smoothstep(w-aa,w+aa,abs(pointer)))*(1.-smoothstep(340.,343.,length(d-8.*slope))));
  }
  // Sum finite emitters across cell boundaries. Evaluate the halo outside the last cell too.
  if(id==2 && pupil>0.){
   vec2 v=face-vec2(90,351);
   int column=int(floor(v.x/20.+.5));
   float row=floor(-v.y/10.+.5);
   for(int off=-1;off<=1;off++){
    int k=column+off;
    if(k<0||k>=32)continue;
    vec2 b=band[k]*24.;
    float n=floor(b.x+.5),peak=clamp(floor(b.y-.55),0.,23.);
    vec2 d=v-vec2(20.*float(k),-10.*row);
    float dist=capsule(d,vec2(8.4,2.9),.68);
    vec3 cyan=vec3(.22,1.,.87),amber=vec3(1.,.43,.14);
    if(row>=0.&&row<24.&&off==0){
     float lit=max(1.-step(n,row),step(.6,b.y)*(1.-step(.5,abs(row-peak))));
     float mesh=.94+.06*cos((p.x-10.*slope.x)*3.6)*cos((p.y-10.*slope.y)*3.6)*(1.-smoothstep(.4,.9,pixel));
     c+=(1.-smoothstep(-aa,aa,dist))*(vec3(.043,.073,.068)+mix(cyan,amber,step(21.,row))*lit*mesh);
    }
    vec3 glow=vec3(0);
    for(int part=0;part<2;part++){
     float first=part==0?0.:21.,last=part==0?min(n,21.)-1.:n-1.;
     if(last<first)continue;
     float gap=capsule(vec2(d.x,v.y+5.*(first+last)),vec2(8.4,2.9+5.*(last-first)),.68);
     glow+=(part==0?cyan:amber)*exp(-max(0.,gap)*.205);
    }
    if(peak>=n&&b.y>=.6){
     float gap=capsule(vec2(d.x,v.y+10.*peak),vec2(8.4,2.9),.68);
     glow+=(peak>=21.?amber:cyan)*exp(-max(0.,gap)*.25);
    }
    c+=halo*.235*glow*pupil;
   }
  }
  if(id==4 && abs(face.x-400.)<30. && abs(face.y-242.)<48.){
   for(int k=0;k<2;k++){
    float level=band[32+k].x;
    vec2 v=face-vec2(391.+18.*float(k),267.);
    float row=clamp(floor(-v.y*.1+.5),0.,5.);
    float d=capsule(v+vec2(0,10.*row),vec2(6,3),.52);
    float n=floor(level*6.5+.5);
    float gap=capsule(v+vec2(0,5.*(n-1.)),vec2(6,3.+5.*(n-1.)),.52);
    c+=vec3(1.,.18,.045)*((.1+step(row+.5,n))*(1.-smoothstep(-aa,aa,d))+
      step(.5,n)*.31*halo*exp(-.3*max(0.,gap)));
   }
  }
  if(id==5 && pupil>0.){
   float x=face.x-100.,y=abs(face.y-240.)-56.;
   vec2 level=face.y<240.?band[32]:band[33];
   for(int off=-2;off<=2;off++){
    float k=floor(x/15.+.5)+float(off);
    if(k<0.||k>40.)continue;
    float d=capsule(vec2(x-15.*k,y),vec2(5.6,18),.96);
    float lit=max(step(k+.5,level.x*41.),step(.5,level.y*41.)*(1.-step(.51,abs(k-level.y*40.))));
    vec3 lamp=k>=35.?vec3(1.,.15,.055):vec3(1.,.62,.14);
    c+=lamp*(.07+lit*(.86+.08*cos(face.y*2.)))*(1.-smoothstep(-aa,aa,d));
    c+=lamp*lit*halo*.186*exp(-max(d,0.)*.153)*pupil;
   }
  }
  if(id==6){
   int k=clamp(int((p.x-55.)/230.),0,2);
   vec2 v=(p-vec2(170.+230.*float(k),226.))/91.;
   float r=length(v);
   if(r<1.){
    float wedge=abs(atan(v.x,-v.y+.0001))-(1.42-1.38*drive[k]);
    float ray=smoothstep(-.035,.035,wedge)+.48*exp(-32.*abs(wedge));
    float iris=smoothstep(.34,.39,r)*(1.-smoothstep(.84,.98,r));
    c+=vec3(.16,1.,.62)*iris*(.12+ray*(.52+.34*r)+halo*.22*exp(-9.*abs(r-.73)));
    c+=vec3(.13,.12,.1)*exp(-100.*abs(r-.32));
    c+=vec3(.34,.38,.4)*exp(-55.*length(v-vec2(-.38,-.58))*length(v-vec2(-.38,-.58)));
   }
  }
  if((id==3||id==7) && edge<1.){
   vec2 uv=(p+6.*slope-vec2(40,56))/360.;uv.x*=.5;
   vec3 light;
   if(id==3)light=vec3(textureLod(trace,uv,lod).r,textureLod(trace,uv,3.).r,textureLod(trace,uv,5.).r);
   else light=vec3(textureLod(phaseTrace,uv,lod).r,textureLod(phaseTrace,uv,3.).r,textureLod(phaseTrace,uv,5.).r);
   c+=(id==3?vec3(.42,1.25,.59):vec3(.39,.87,1.35))*(light.x+halo*.58*(light.y+light.z))*(.96+.04*cos(p.y*4.));
  }
  c*=1.-.56*smoothstep(.78,1.03,edge)*(1.-smoothstep(1.03,1.09,edge));
  // The lip sits in front of the dial. Optical dirt travels with the cover glass.
  vec2 front=q-16.*slope/vec2(370,185);
  float windowMask=1.-smoothstep(.96,1.03,max(abs(front.x),abs(front.y)));
  c*=1.-.38*smoothstep(.89,1.,max(abs(front.x),abs(front.y)))*pupil;
  float u=front.x+.24*front.y-.48*slope.x+.18*slope.y;
  float reflection=exp(-6.*pow(abs(u+.59),2.))+.27*exp(-90.*abs(u+.31));
  c+=vec3(.094,.108,.126)*reflection*(1.-smoothstep(-.98,.5,front.y))*windowMask;
  if(crisp&&optics.z>0.){
   vec2 cell=floor(glass/9.);
   float seed=noise(cell);
   vec2 v=mod(glass,9.)-2.-5.*vec2(noise(cell+17.),noise(cell+42.));
   float size=.055+.265*pow(seed,7.);
   float speck=(1.-smoothstep(size*.35,size+.15+pixel,length(v)))*min(1.,size/max(.001,pixel));
   float hair=0.;
   if(seed>.98){
    vec2 axis=vec2(cos(seed*719.),sin(seed*719.));
    float t=dot(axis,v);
    float dist=abs(dot(vec2(-axis.y,axis.x),v)+.08*t*t);
    hair=(1.-smoothstep(0.,.12+pixel,dist))*(1.-smoothstep(.4,2.,abs(t)));
   }
   vec2 scratchCell=floor(glass/37.);
   float mark=noise(scratchCell+117.);
   if(mark>.91){
    vec2 dir=vec2(cos(79.*mark),sin(79.*mark));
    vec2 offset=mod(glass,37.)-18.5;
    float along=dot(offset,dir);
    float crosswise=dot(offset,vec2(-dir.y,dir.x))+.002*along*along;
    float width=.052+pixel;
    float taper=1.-smoothstep(1.,14.,abs(along));
    float score=exp(-abs(crosswise)/width)-.74*exp(-abs(crosswise-.12)/width);
    c+=optics.z*windowMask*taper*score*(.04+.11*reflection)*min(1.,.18/width);
   }
   c+=optics.z*windowMask*(.74*speck+.32*hair)*(vec3(.19+.13*reflection)-.37*c);
  }
  return c;
 }
 void main(){
  vec2 st=(gl_FragCoord.xy-.5*res)/res.y;st.y=-st.y;
  vec3 ray=lens*vec3(st,1.);
  vec2 uv=cam.z*ray.xy/ray.z;
  vec2 p=cam.xy+uv;
  float grain=noise(gl_FragCoord.xy);
  float depth=abs(1./ray.z-1.);
  float defocus=smoothstep(.19,1.02,length(st))*2.2+smoothstep(.02,.32,depth)*1.45;
  float lod=max(0.,log2(cam.z*3./(res.y*ray.z)))+optics.y*defocus;
  float pixel=cam.z/(res.y*ray.z);
  vec2 slope=relief.xy+.48*uv/cam.z*relief.z;
  vec3 c;
  if(abs(cam.w)>1.){
   c=vec3(0);
   float n=float(taps);
   vec2 stride=(shutter.xy*cam.w+uv*shutter.z)/n;
   for(int i=0;i<taps;i++)c+=panel(p+(float(i)+grain-.5*n)*stride,max(lod,1.7+optics.w),slope,pixel);
   c/=n;
  }else c=panel(p,lod,slope,pixel);
  c+=optics.z*((grain-.5)*.025+.014*(noise(floor(p*vec2(.025,3.)))-.5));
  c*=max(.25,1.-.27*dot(st,st));
  color=vec4(c,1.);
 }`);
 gl.linkProgram(program);
 s.linked={gl,program,parallel};
 // Avoid synchronous shader status and uniform queries while linking.
 if(deferred){s.finishLink=setup;return;}
 setup();
 function setup(){
 s.finishLink=null;
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const uniforms=['cam','optics','res','needle','band','drive','shutter','lens','crop','relief','taps'].map(loc);
 const T=gl.TEXTURE_2D;
 function texture(name,unit,img){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,gl.createTexture());
  gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,dir,gl.CLAMP_TO_EDGE);
  gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(T);
  gl.uniform1i(loc(name),unit);
 }
 const crt=surface(1440,720),xy=surface(1440,720);
 let elapsed=0,xyElapsed=0,reel=0;
 texture('plate',0,artwork(0));texture('rack',1,artwork(1));
 texture('detail',4,surface(1,1).canvas);
 let patchKey='',patch=[-2,-2,1,1];
 function updatePrint(width){
  // Reuse one texture across shots, with guard space for the entire slow pan.
  const [x,y,h]=shots[shot],row=Math.floor(y/480),col=Math.floor(x/800);
  const narrow=h<200;
  const size=narrow?400:800;
  const density=(width>=2400?5:width>=980?4:width>=480?3:2)*(narrow?2:1);
  const scale=min(limit/size,density);
  const key=shot+':'+scale;
  if(key===patchKey)return;
  const left=round(max(col*800,min(col*800+800-size,x-size/2)));
  const top=round(max(0,min(480-size*.6,y-row*480-size*.3)));
  patch=[left,top+480*row,size,size*.6];
  const image=artwork(row,[left,top,size,size*.6,scale]);
  gl.activeTexture(gl.TEXTURE4);
  gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(T);
  image.width=image.height=1;patchKey=key;
 }
 texture('phaseTrace',2,xy.canvas);texture('trace',3,crt.canvas);
 function vectorscope(a,dt,trail,gain){
  const stereo=a.stereo?.available?a.stereo:null;
  const l=stereo?.left?.waveform??a.waveform,r=stereo?.right?.waveform??a.waveform;
  // Mono sources use a short delay portrait instead of fabricated stereo data.
  const delay=l===r?round((a.sampleRate||48000)*.001):0;
  xy.globalCompositeOperation='source-over';
  xy.fillStyle='rgba(0,0,0,'+(1-exp(-dt/trail))+')';xy.fillRect(0,0,1440,720);
  xy.globalCompositeOperation='lighter';xy.beginPath();
  const n=min(l?.length||0,r?.length||0);
  for(let i=max(delay,n-640);i<n;i++){
   const left=Math.tanh(l[i]*gain*2.1),right=Math.tanh(r[i-delay]*gain*2.1);
   xy.lineTo(720+151*(right-left),360-151*(left+right));
  }
  xy.strokeStyle='rgba(255,255,255,.46)';xy.lineWidth=2;xy.stroke();
  gl.activeTexture(gl.TEXTURE2);
  gl.texSubImage2D(T,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,xy.canvas);gl.generateMipmap(T);
 }
 function scope(wave,dt,trail,gain){
  gl.activeTexture(gl.TEXTURE3);
  crt.globalCompositeOperation='source-over';
  crt.fillStyle='rgba(0,0,0,'+(1-exp(-dt/trail))+')';crt.fillRect(0,0,1440,720);
  let start=0,n=wave?.length||0;
  for(let j=1;j<n*.35;j++)if(wave[j-1]<=0&&wave[j]>0){start=j;break}
  const count=min(n-start,512);
  crt.globalCompositeOperation='lighter';crt.lineJoin='round';crt.beginPath();
  for(let j=0;j<count;j++)crt.lineTo(45+j*1350/(count-1),360-300*Math.tanh(wave[start+j]*gain*1.9));
  crt.strokeStyle='#ffffff';crt.lineWidth=2.8;crt.stroke();
  gl.texSubImage2D(T,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,crt.canvas);gl.generateMipmap(T);
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const angle=[-.9,-.9],velocity=[0,0],bands=new Float32Array(68);
 const shots=[[400,219,337],[1190,230,405],[2000,238,399],[2800,236,398],
  [400,715,411],[1200,717,430],[2000,706,409],[2800,716,359],
  [536,181,237],[952,216,270],[1880,262,246],[2690,236,278],[800,226,433],
  [245,710,272],[1365,714,209],[1885,705,248],[2800,716,230],[570,734,254],
  [2004,706,181],[2160,231,247],
  // Detail shots: red scale, moving coil, phosphor cells, sweep, hub, peak lamps, iris and phase.
  [565,135,143],[1070,138,163],[1790,290,132],[2900,237,166],
  [573,720,153],[1422,716,164],[1770,705,139],[2800,716,148]];
 // Yaw, pitch, roll (degrees), end magnification, horizontal and vertical travel.
 const moves=[
  [10,-5,2.5,1.24,34,-18],[-14,6,-3,.89,-26,8],[-18,-6,-4,.83,28,-12],[8,11,2,1.17,-38,0],
  [-9,-4,-2,1.18,39,3],[12,3,3,.91,-26,0],[-12,8,-3,1.22,35,-3],[15,-7,4,.84,0,11],
  [23,8,5,1.2,25,-16],[-20,-8,-6,.8,25,0],[25,-9,-5,1.19,40,10],[-17,10,5,.86,58,0],
  [0,-13,0,1.13,0,-16],[19,5,-4,1.22,-27,8],[-19,10,5,.84,-55,0],[22,-8,4,1.24,54,0],
  [-16,-12,-5,.82,0,0],[-24,4,6,1.16,13,-21],[7,13,0,.78,0,0],[19,7,4,1.21,-38,0],
  [-24,-8,-6,.79,-34,-7],[21,12,6,1.15,36,-8],[-24,11,5,.76,43,-16],[22,-9,-4,1.13,-60,0],
  [18,-14,5,.74,-15,8],[-22,9,-5,1.17,-36,0],[20,12,5,.78,0,0],[-17,-12,-5,.8,0,0]];
 const lens=new Float32Array(9);
 // Project the screen onto the rack. Use the same transform to bound the four corners.
 function project(view,aspect){
  const [,,,yaw,pitch,roll]=view;
  const c=cos(roll),s=sin(roll),x=1/cos(yaw),y=1/cos(pitch);
  const k=sin(yaw)*sin(pitch)*x*y;
  const a=-.48*Math.tan(yaw)*y,b=-.48*Math.tan(pitch);
  lens.set([x*c+k*s,y*s,a*c+b*s,-x*s+k*c,y*c,b*c-a*s,0,0,1]);
  view[2]*=min(1,1.92/aspect);
  let left=0,right=0,top=0,bottom=0;
  for(const u of [-aspect*.5,aspect*.5])for(const v of [-.5,.5]){
   const z=view[2]/(1+lens[2]*u+lens[5]*v);
   const dx=(lens[0]*u+lens[3]*v)*z,dy=(lens[1]*u+lens[4]*v)*z;
   left=min(left,dx);right=max(right,dx);top=min(top,dy);bottom=max(bottom,dy);
  }
  view[0]=max(2-left,min(3198-right,view[0]));
  view[1]=max(2-top,min(958-bottom,view[1]));
  return {right:view[0]+right,top:view[1]+top,bottom:view[1]+bottom};
 }
 function pose(index,progress,o){
  const [x,y,h]=shots[index], [yaw,pitch,roll,zoom,dx,dy]=moves[index];
  const rad=PI/180*(o.angles??1);
  const t=progress*progress*(3-2*progress);
  const macro=o.macro??1;
  const height=h<200?h+(1-macro)*(272-h):h;
  const start=index===2?.86:index===7?.77:1;
  // Reframe only the close-ups, following sustained levels rather than individual attacks.
  let cx=x,cy=y;
  if(!o.still&&!reduced.matches&&o.activity!==0){
   if(index===20||index===21){
    const a=framing[index-20];
    cx+=max(-115,min(115,(400+(index-20)*800+315*sin(a)-x)*.64));
    cy+=(441-315*cos(a)-y)*.48;
   }
   if(index===22)cy+=max(-46,min(24,356-240*framing[2]-y));
   if(index===25)cx+=max(-160,min(25,(900+600*framing[3]-x)*.8));
  }
  const orbit=(o.orbit??1)*t,side=index%2?1:-1;
  const pan=(o.panRange??1)*t;
  const arc=sin(PI*t)*(o.orbit??1);
  return [cx+dx*pan+side*arc*h*.045,cy+dy*pan+arc*h*.018,height*start/Math.pow(zoom,t*macro),
   (yaw*(1-.19*t)+side*orbit*8)*rad,(pitch*(1-.23*t)+arc*3)*rad,
   (roll+side*orbit*(index%3===0?6:3.5))*rad];
 }
 const shutter=[0,0,0],framing=[0,0,0,0];
 let push=0,shot=0,age=0,flight=null,serial=0,progress=0,soft=0;
 const recent=[];
 // Prefer unvisited modules. Different phrases can take different routes through the rack.
 function choose(trend,energy){
  if(serial<3&&shot===[0,2,3][serial])return [2,3,7][serial];
  const module=i=>Math.floor(shots[i][0]/800)+4*Math.floor(shots[i][1]/480);
  const here=module(shot);
  let best=-Infinity,next=0;
  shots.forEach(([x,y],i)=>{
   const id=module(i);
   if(id===here||recent.slice(-2).some(k=>module(k)===id))return;
   const dx=x-shots[shot][0],dy=y-shots[shot][1];
   let score=sin((i+1)*13.71+serial*4.31+energy*8)-Math.abs(dx)/2100;
   if(!recent.some(k=>module(k)===id))score+=3;
   if(recent.includes(i))score-=1.7;
   // Alternate close details with establishing views, avoiding back-to-back extreme macros.
   if(shots[i][2]<200)score+=shots[shot][2]<220?-4:serial%3===1?2.6:-.5;
   if(shots[shot][2]<220&&shots[i][2]>330)score+=1.6;
   if(trend<-.16&&(id===7||id===3))score+=1.6;
   if(trend>.15&&(id===2||id===5))score+=1.6;
   if(serial%3===0&&Math.abs(dy)>300)score+=1.3;
   if(score>best){best=score;next=i}
  });
  return next;
 }
 function direct(dt,o,r,level){
  const still=o.still||reduced.matches,activity=o.activity??1;
  const energy=clamp(signal.energy*1.65),trend=r.energyTrend||0;
  push+=(clamp(trend*3)-push)*(1-exp(-dt/1.4));
  const active=signal.activity>.12||level>.003;
  if(active&&!flight)age+=dt;
  const beat=r.confidence>.4&&r.bpm>0?60/r.bpm:0;
  const seconds=(o.duration??8)*(1.38-.65*energy)/max(.25,activity);
  const hold=max(4,min(25,beat?round(seconds/(4*beat))*4*beat:seconds));
  if(active&&!flight&&!still&&activity){
   progress+=dt/(hold+.3);
   // A pinned instrument alternates to-and-fro. Free shots settle before departure.
   if(!o.shot)progress=min(1,progress);
  }
  const current=pose(shot,still?0:1-Math.abs(1-progress%2),o);
  const travel=(o.pan??190)*.001;
  const lead=r.nextBeatIn;
  const anticipate=lead!=null&&lead<=travel&&lead>=max(.06,travel-max(.035,dt));
  const change=signal.pulse>.35||Math.abs(trend)>.23;
  const due=active&&activity&&age>=4&&((age>=hold-.25&&anticipate)||age>=hold+(.5+beat)||age>=hold*.72&&change);
  const forced=(o.shot||0)-1;
  if(!flight&&(forced>=0?shot!==forced:due)){
   const next=forced>=0?forced:choose(trend,energy);
   const mode=o.transition||[1,2,1,3,2,4,1,3][serial%8];
   if(forced<0){recent.push(shot);if(recent.length>7)recent.shift();serial++}
   const duration=travel*(mode===2?1.24:mode===4?.76:1);
   flight={from:current,to:next,t:-dt,d:anticipate?lead:duration,mode};
  }
  let view=current,blur=0;
  shutter.fill(0);soft=0;
  if(flight){
   const f=flight,target=pose(f.to,0,o);
   f.t+=dt;
   const t=still?1:clamp(f.t/f.d);
   const path=u=>{
    const mix=u*u*(3-2*u),arch=sin(PI*mix);
    const v=f.from.map((x,i)=>x+(target[i]-x)*mix);
    if(f.mode===2){
     // A shallow arc perpendicular to the travel axis.
     const dx=target[0]-f.from[0],dy=target[1]-f.from[1];
     const bend=arch*64/Math.max(1,Math.hypot(dx,dy));
     v[0]-=dy*bend;v[1]+=dx*bend;v[2]*=1+.09*arch;
    }
    if(f.mode===3)v[2]*=1-.28*arch;
    return v;
   };
   view=path(t);
   const prev=path(clamp(t-dt/f.d)),dx=view[0]-prev[0],dy=view[1]-prev[1];
   const dist=Math.hypot(dx,dy)||1,amount=o.blur??.65;
   blur=min(430,dist*amount);
   shutter[0]=dx/dist;shutter[1]=dy/dist;shutter[2]=(view[2]-prev[2])*amount/view[2];
   if(f.mode===4)soft=3.5*sin(PI*t)*amount;
   if(t===1){shot=f.to;flight=null;age=0;progress=0;blur=0}
  }
  view[2]*=(still?1:1-.04*push*activity)/(o.zoom??1);
  return {view,blur};
 }
 s.draw=(p,a)=>{
  const o=a.presetParams||{},dt=min(.08,max(0,a.analysisDt??a.dt??.016)),gain=o.gain??1;
  signal.update(a,dt,gain,false);
  for(let i=0;i<34;i++){bands[2*i]=signal.bands[i];bands[2*i+1]=signal.peak[i]}
  const steps=Math.ceil(dt*160);
  for(let i=0;i<2;i++)for(let j=0;j<steps;j++){
   const d=dt/steps;
   velocity[i]+=d*(620*(1.8*signal.vu[i]-.9-angle[i])-36*velocity[i]);
   angle[i]=min(.93,max(-.93,angle[i]+velocity[i]*d));
  }
  const follow=1-exp(-dt/2.4);
  const subjects=[angle[0],angle[1],signal.bass,max(signal.bands[32],signal.bands[33])];
  for(let i=0;i<4;i++)framing[i]+=follow*(subjects[i]-framing[i]);
  const {view,blur}=direct(dt,o,a.rhythm||{},a.level);
  const scale=a.shaderScale??1,w=max(1,round(p.width*scale)),h=max(1,round(p.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const bounds=project(view,w/h);
  if(!flight)updatePrint(w);
  const depth=o.parallax??1;
  gl.uniform4fv(uniforms[8],patch);
  gl.uniform3f(uniforms[9],depth*Math.tan(view[3]),depth*Math.tan(view[4]),depth);
  reel=(reel+dt*signal.activity*(a.presetParams?.reelRate??1.65))%(100*PI);
  elapsed+=dt;xyElapsed+=dt;
  if(bounds.right>2400&&bounds.bottom>480){
   vectorscope(a,xyElapsed,(o.trail??48)/1000,gain);xyElapsed=0;
  }
  if(bounds.right>2400&&bounds.top<480){
   scope(a.waveform,elapsed,(o.trail??48)/1000,gain);elapsed=0;
  }
  gl.viewport(0,0,w,h);
  gl.uniform4f(uniforms[0],view[0],view[1],view[2],blur);
  gl.uniformMatrix3fv(uniforms[7],false,lens);
  gl.uniform4f(uniforms[1],o.bloom??1,o.focus??1,o.wear??1,soft);
  gl.uniform4f(uniforms[5],clamp(signal.bass*1.2),clamp(signal.mid*1.4),clamp(signal.high*1.7),reel);
  gl.uniform3fv(uniforms[6],shutter);
  const tier=a.shaderTier??3;
  gl.uniform1i(uniforms[10],tier===3?12:tier===2?8:tier===1?5:3);
  gl.uniform2f(uniforms[2],w,h);gl.uniform2fv(uniforms[3],angle);gl.uniform2fv(uniforms[4],bands);
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
 }
}
if(!s.preparing)s.draw(p,a);
