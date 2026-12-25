// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// @adaptive-blur
// Analog Rhythm • continuous 3200 × 960 panel artwork, viewed through a moving lens.
if(!s.draw){
 const {min,max,round,exp,sin,cos,PI}=Math;
 const clamp=window.PutsVFD.clamp, signal=window.PutsVFD.signals();
 signal.setModel('analog-rhythm');
 const vuMarks=[-20,-10,-7,-5,-3,-1,0,1,3],peakMarks=[-60,-48,-36,-24,-18,-12,-6,0,6];
 const frequencyLabels=['40','86','184','395','850','1.83k','3.94k','8.5k'];
 const frequencyMarks=[40,86,184,395,850,1830,3940,8500];
 const centers=Array.from({length:32},(_,i)=>{
  const group=min(6,Math.floor(i/4));
  return frequencyMarks[group]*(frequencyMarks[group+1]/frequencyMarks[group])**(i/4-group);
 });
 const edges=Array.from({length:33},(_,i)=>i===0?centers[0]*Math.sqrt(centers[0]/centers[1]):
  i===32?centers[31]*Math.sqrt(centers[31]/centers[30]):Math.sqrt(centers[i-1]*centers[i]));
 const referencePeak=.18*Math.SQRT2;
 const analyzerReference=.2;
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
  const [left,top,w,h,density]=region||[0,0,3200,480,min(1.5,limit/3200)];
  const substrate=surface(round(w*density),round(h*density));
  const pigment=surface(substrate.canvas.width,substrate.canvas.height);
  for(const context of [substrate,pigment]){
   context.scale(density,density);context.translate(-left,-top);
  }
  let c=substrate;
  function box(x,y,w,h,r,color){
   c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function line(x,y,u,v,width,color){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function label(str,x,y,size,color,font='600 '+size+'px Arial'){
   pigment.font=font;pigment.textAlign='center';pigment.fillStyle=color;pigment.fillText(str,x,y);
  }
  function metal(y,h,colors){
   const g=c.createLinearGradient(0,y,0,y+h);
   colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
  }
  for(let i=row*4;i<row*4+4;i++){
   if(i%4*800>=left+w||i%4*800+800<=left)continue;
   for(const context of [substrate,pigment]){
    context.save();context.translate(i%4*800,0);
   }
   c=substrate;
   box(0,0,800,480,0,metal(0,480,['#414349','#232428','#121315','#242527']));
   box(8,27,784,419,20,metal(27,419,['#777777','#141517','#050605','#404144']));
   box(11,30,778,413,18,'#050607');
   box(18,40,764,395,13,metal(40,395,['#08090a','#262627','#080808']));
   const ink='#301c14',red='#bf3316';
   if(i<2){
    const g=c.createRadialGradient(400,275,30,400,230,400);
    ['#ffedbb','#ffda91','#efac56','#9a4a17','#331508'].forEach((v,k)=>g.addColorStop(k/4,v));
    box(29,55,742,367,9,g);
    c=pigment;c.save();c.translate(400,441);
    for(let j=0;j<=80;j++){
     const t=(j/80-.5)*1.8,col=j>=60?red:ink;
     c.save();c.rotate(t);
     line(0,-313,0,j%10===0?-342:j%5===0?-334:-324,j%10===0?3:1.25,col);
     line(0,-294,0,j%5===0?-284:-290,1.25,col);
     if(j%10===0)label(vuMarks[j/10].toString().replace('-', '−').replace(/^[13]$/, '+$&'),0,-349,22,col);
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
    label('0 VU    •    RELATIVE RMS',400,325,8,ink);
    label(i?'M–72   0419 R':'M–72   0419 L',400,337,6,ink);
    for(const x of [143,657]){
     line(x-6,327,x+6,327,.48,ink);line(x,321,x,333,.48,ink);
     c.beginPath();c.arc(x,327,3.6,0,PI*2);c.strokeStyle=ink;c.lineWidth=.45;c.stroke();
    }
    label(i?'R':'L',116,362,24,ink);
    label('AUDIO   •   RMS',667,362,13,ink);
    c=substrate;
    box(198,382,404,48,18,metal(382,48,['#625044','#201c19','#080707']));
    box(364,389,72,14,6,'#0c0a08');
   }else if(i===2){
    box(26,48,748,377,10,'#081717');
    c=pigment;
    const cyan='#7ab9ae';
    label('S P E C T R U M     A N A L Y Z E R',196,89,14,cyan);
    label('32 BAND    •    PEAK HOLD',632,89,13,cyan);
    for(let j=0;j<32;j++){
     const x=90+j*20;
     if(j%4===0)label(frequencyLabels[j/4],x,390,13,cyan);
     line(x,102,x,370,.65,'#42514b');
     box(x-2,100,4,4,1,'#887053');
    }
    for(let k=0;k<=6;k++)label(k?'−'+k*6:'0',53,125+k*230/6,12,cyan);
    label('dB REL',54,104,9,cyan);
    label('Hz',746,390,13,cyan);
   }else if(i===3){
    box(32,51,736,371,55,'#0b241c');
    c=pigment;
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
    // Tangents leave both wound packs toward two guide rollers and the head.
    for(const [reelX,guideX,radius,direction] of [[224,324,120,-1],[576,474,98,1]]){
     const dx=guideX-reelX,dy=374-238,distance=Math.hypot(dx,dy);
     const tangent=Math.atan2(dy,dx)-direction*Math.acos(radius/distance);
     line(reelX+radius*cos(tangent),238+radius*sin(tangent),guideX,374,3.4,'#493127');
    }
    line(324,374,474,374,3.4,'#493127');
    for(const x of [324,474])box(x-7,367,14,14,7,metal(367,14,['#7e6d5b','#241b16','#967b60']));
    box(370,366,60,17,4,metal(366,17,['#977f68','#28211d','#60503f']));
    for(const x of [224,576]){
     c.save();c.translate(x,238);pigment.save();pigment.translate(x,238);
     const disk=(r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()};
     disk(149,'#070606');disk(146,'#bea784');disk(144,'#433529');
     disk(140,'#c7b697');disk(135,'#756655');disk(134,'#b9a88d');
     disk(49,'#4f4031');disk(47,'#e4cb9f');disk(43,'#302822');
     for(let k=0;k<3;k++){
      c.rotate(2*PI/3);pigment.rotate(2*PI/3);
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
     c.restore();pigment.restore();
    }
    label('REC',400,193,11,'#72604d');
    box(379,202,42,79,7,'#120c09');
    label('L   R',400,298,11,'#ebc096');
    label('→     19 cm/s     •     2 TRACK',400,405,12,'#c5ae8a');
   }else if(i===5){
    box(26,48,748,377,12,'#140e0b');
    c=pigment;
    const gold='#e0bd85';
    label('P E A K    P R O G R A M M E    M E T E R',272,113,16,gold);
    label('dB REL    /    HOLD',651,113,13,gold);
    for(let k=0;k<=40;k++){
     const x=100+k*15;
     line(x,221,x,k%5?226:231,1.4,gold);
     line(x,258,x,k%5?253:248,1.4,gold);
     if(k%5===0)label(peakMarks[k/5].toString().replace('-', '−').replace(/^6$/, '+6'),x,245,15,k>=35?'#ff6242':gold);
    }
    label('L',69,192,21,gold);label('R',69,304,21,gold);
    for(let j=0;j<=40;j++){
     line(100+15*j,324,100+15*j,j%5?327:331,.6,'#85623f');
    }
    label('S A M P L E    P E A K',400,373,12,gold);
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
    c=pigment;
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
    label('R−L   /   L+R',400,420,10,'#8ac4cb');
    label('MONO DELAY  •  1 ms',646,403,11,'#8ac4cb');
   }
   label(['L E F T','R I G H T','F R E Q U E N C Y     •     H z','W A V E F O R M',
    'T A P E    T R A N S P O R T','S T E R E O','T U N I N G    E Y E','V E C T O R S C O P E'][i],400,468,11,'#bbb8ac');
   substrate.restore();pigment.restore();
  }
  return [substrate.canvas,pigment.canvas];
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
 uniform sampler2D detail,plateInk,rackInk,detailInk;
 uniform vec4 focusControl;
 uniform vec4 mechanism;
 uniform vec2 reelLevel;
 ${window.PutsVFD.opticalGLSL}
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
 // Object-space circle of confusion. The lens tilt varies the subject distance
 // across the plate even when the target is locked at the center.
 float circleOfConfusion(float layer,float target,float field){
  float macro=pow(clamp(245./cam.z,0.,2.4),1.35);
  return min(5.,optics.y*.52*macro*abs(layer-target+field));
 }
 float layerLOD(float density,float pixel,float coc){
  return log2(max(1.,density*sqrt(pixel*pixel+coc*coc*2.7)))+optics.w;
 }
 // A single distance threshold leaves an X inside a defocused rectangle.
 // Integrate the two finite intervals separately as the lens opens. Keep
 // the original rounded corners and powder when the emitter is in focus.
 float softCell(vec2 p,vec2 extent,float dist,float aa){
  float sharp=1.-smoothstep(-aa,aa,dist);
  if(aa<.55)return sharp;
  vec2 cover=smoothstep(-aa,aa,p+extent)-smoothstep(-aa,aa,p-extent);
  return mix(sharp,cover.x*cover.y,smoothstep(.55,1.35,aa));
 }
 // Thin CRT traces alias if a whole bend fits into one coarse mip texel.
 // Integrate the core one level finer, with a small separable tent.
 float beamLight(sampler2D img,vec2 p,float lod,float halo){
  float glow=halo*.58*(textureLod(img,p,3.).r+textureLod(img,p,5.).r);
  if(lod<.01||cam.w>1.)return glow+textureLod(img,p,lod).r;
  vec2 stepUV=.55*exp2(lod)/vec2(textureSize(img,0));
  float sum=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   float weight=float((2-abs(i))*(2-abs(j)));
   sum+=weight*textureLod(img,p+vec2(i,j)*stepUV,max(0.,lod-1.)).r;
  }
  return glow+mix(textureLod(img,p,lod).r,sum/16.,smoothstep(0.,1.,lod));
 }
 vec3 panel(vec2 pos,float field,vec2 slope,float pixel){

  vec2 tile=floor(pos/vec2(800,480));
  if(any(lessThan(tile,vec2(0)))||tile.x>=4.||tile.y>=2.)return vec3(.035);
  int id=int(tile.x+tile.y*4.);
  vec2 p=mod(pos,vec2(800,480));
  vec2 q=(p-vec2(400,236))/vec2(370,185);
  if(id==3||id==7)p+=q*dot(q,q)*vec2(9,6);
  float target=focusControl.x<.5?(id==4?.72:id==6?.35:0.):
               focusControl.x<3.5?focusControl.x-1.:focusControl.y;
  float rearCoC=circleOfConfusion(0.,target,field);
  float middleCoC=circleOfConfusion(1.,target,field);
  float glassCoC=circleOfConfusion(2.,target,field);
  vec2 sampleAt=p;
  vec2 glass=pos-16.*slope;
  vec2 face=p; // The rack artwork sets the reference plane of the emitters.
  float aa=sqrt(pow(max(.055,pixel*.58),2.)+rearCoC*rearCoC);
  float rim=max(abs(q.x),abs(q.y));
  float pupil=1.-smoothstep(.92,1.,rim);
  float sheen=1.,artCoC=rearCoC;
  vec2 printAt=sampleAt;
  float inkCoC=(id==3||id==7)?middleCoC:rearCoC;
  if(id==3||id==7)printAt-=8.*slope;
  if(id==4){
   vec2 center=vec2(p.x<400.?224.:576.,238.);
   vec2 v=p-center-7.*slope;
   float radius=length(v);
   if(radius>=148.&&length(p-center)<150.)sampleAt=center+normalize(v)*150.;
   if(radius<148.){
    float a=p.x<400.?drive.w:mechanism.x;
    sampleAt=center+mat2(cos(a),-sin(a),sin(a),cos(a))*v;
    printAt=sampleAt;artCoC=middleCoC;inkCoC=middleCoC;
    vec2 brush=sampleAt-center;
    float radial=atan(v.y,v.x+.001);
    float fine=1.-smoothstep(.15,1.1,max(pixel,middleCoC));
    sheen=.77+.31*pow(abs(sin(radial+.65)),7.)+.075*fine*cos(3.5*length(brush));
   }
  }
  vec2 tileOrigin=tile*vec2(800,480);
  vec2 local=tileOrigin+sampleAt;
  printAt+=tileOrigin;
  vec2 inkSeed=vec2(focusControl.w*.137,focusControl.w*.311);
  float printFilter=1.-smoothstep(.11,.57,max(pixel,inkCoC));
  if(focusControl.z>0.&&printFilter>0.){
   vec2 shift=vec2(mottling((printAt+inkSeed)*3.8),mottling((printAt+inkSeed+19.)*3.9))-.42;
   printAt+=.26*focusControl.z*printFilter*shift;
  }
  vec2 rowSize=vec2(3200,480),rowOrigin=vec2(0,tileOrigin.y);
  vec2 tc=(local-rowOrigin)/rowSize,printTC=(printAt-rowOrigin)/rowSize;
  vec2 inset=(local-crop.xy)/crop.zw,printInset=(printAt-crop.xy)/crop.zw;
  float border=min(min(inset.x,1.-inset.x),min(inset.y,1.-inset.y));
  float inkBorder=min(min(printInset.x,1.-printInset.x),min(printInset.y,1.-printInset.y));
  float density=float(textureSize(plate,0).x)/3200.;
  float detailDensity=float(textureSize(detail,0).x)/crop.z;
  vec3 c=vec3(0);
  vec4 ink=vec4(0);
  // Only the enlarged patch needs cubic reconstruction. The full rack
  // remains the low-cost source for camera travel and the edge crossfade.
  if(border<.045)c=tile.y==0.?textureLod(plate,tc,layerLOD(density,pixel,artCoC)).rgb:
                            textureLod(rack,tc,layerLOD(density,pixel,artCoC)).rgb;
  if(border>0.)c=mix(c,lensPrint(detail,inset,layerLOD(detailDensity,pixel,artCoC),artCoC,pixel).rgb,smoothstep(0.,.045,border));
  if(inkBorder<.045)ink=tile.y==0.?textureLod(plateInk,printTC,layerLOD(density,pixel,inkCoC)):
                                  textureLod(rackInk,printTC,layerLOD(density,pixel,inkCoC));
  if(inkBorder>0.)ink=mix(ink,lensPrint(detailInk,printInset,layerLOD(detailDensity,pixel,inkCoC),inkCoC,pixel),smoothstep(0.,.045,inkBorder));
  vec2 printLocal=printAt-tileOrigin;
  if(id==7&&mechanism.y<.5&&printLocal.x>565.&&printLocal.y>383.&&printLocal.y<409.)ink=vec4(0);
  float stockFilter=1.-smoothstep(.15,.61,max(pixel,artCoC));
  if(stockFilter>0.){
   float fiber=mottling((local+inkSeed)*vec2(.74,5.2))-.5;
   c+=(id<2?vec3(.051,.047,.034):vec3(.021,.019,.017))*fiber*stockFilter;
  }
  if(focusControl.z>0.&&printFilter>0.){
   float grain=mottling((printAt+inkSeed)*4.7);
   // Grow the partially covered edge while preserving premultiplied color.
   ink*=1.+.24*focusControl.z*printFilter*(1.-ink.a);
   ink*=1.-printFilter*min(1.,focusControl.z)*(.11*(1.-grain)+.12*(1.-smoothstep(0.,.05,grain)));
  }
  c=c*(1.-ink.a)+ink.rgb;
  c*=sheen;
  float edge=max(abs(q.x),abs(q.y));
  float halo=optics.x;
  if(id<2&&p.y<402.&&edge<1.){
   vec2 d=p-vec2(400,441),offset=d-8.*slope;
   float a=needle[max(0,id)];
   vec2 across=vec2(cos(a),sin(a)),along=vec2(sin(a),-cos(a));
   float x=dot(d,across),pointer=dot(offset,across),r=dot(offset,along);
   float da=sqrt(pow(max(.055,pixel*.58),2.)+middleCoC*middleCoC);
   c*=1.-.28*exp(-.046*(x-5.)*(x-5.))*(1.-smoothstep(336.,348.,dot(d,along)));
   float w=mix(3.6,1.05,smoothstep(74.,342.,r));
   float slot=1.-smoothstep(388.,393.,p.y-8.*slope.y);
   float body=(1.-smoothstep(w-da,w+da,abs(pointer)))*(1.-smoothstep(340.-da,342.+da,r))*slot;
   vec3 lacquer=mix(vec3(.065,.022,.013),vec3(.22,.087,.044),smoothstep(-w,w,pointer));
   c=mix(c,lacquer,body);
  }
  // Sum finite emitters across cell boundaries. Evaluate the halo outside the last cell too.
  if(id==2 && pupil>0.&&face.y>91.&&face.y<380.){
   vec2 v=face-vec2(90,351);
   int column=int(floor(v.x/20.+.5));
   float nearest=floor(-v.y/10.+.5);
   vec3 emission=vec3(0),diffuse=vec3(0),deposit=vec3(0);
   vec3 cyan=vec3(.22,.91,.80),amber=vec3(1.,.43,.14);
   float phosphorFilter=1.-smoothstep(.12,.85,max(pixel,rearCoC));
   float irregularity=0.,densityGrain=1.;
   if(phosphorFilter>0.){
    irregularity=min(.48,depositEdge((face+inkSeed)*2.2,.26*focusControl.z)/2.2)*phosphorFilter;
    float gr=mottling((face+inkSeed)*4.9);
    densityGrain=1.+phosphorFilter*(.22*(gr-.5)-.44*(1.-smoothstep(.025,.13,gr)));
   }
   for(int off=-1;off<=1;off++){
    int k=column+off;
    if(k<0||k>=32)continue;
    vec2 b=band[k];
    float n=1.+floor(b.x*23.+.001),peak=floor(b.y*23.+.001);
    vec2 d=v-vec2(20.*float(k),0.);
    for(int offset=-1;offset<=1;offset++){
     float row=nearest+float(offset);
     if(row<0.||row>=24.||abs(d.x)>8.9+aa||abs(d.y+10.*row)>3.4+aa)continue;
     vec2 offsetInCell=d+vec2(0,10.*row);
     float dist=capsule(offsetInCell,vec2(8.4,2.9),.68)-irregularity;
     float cover=softCell(offsetInCell,vec2(8.4,2.9),dist,aa);
     float lit=max(1.-step(n,row),1.-step(.5,abs(row-peak)));
     vec3 phosphor=mix(cyan,amber,step(21.,row));
     deposit+=cover*phosphor*.079*densityGrain;
     emission+=cover*phosphor*lit*densityGrain;
    }
    if(halo>0.){
     for(int part=0;part<2;part++){
      float first=part==0?0.:21.,last=part==0?min(n,21.)-1.:n-1.;
      if(last<first)continue;
      float gap=capsule(vec2(d.x,v.y+5.*(first+last)),vec2(8.4,2.9+5.*(last-first)),.68);
      diffuse+=(part==0?cyan:amber)*exp(-max(0.,gap)*.205);
     }
     if(peak>=n&&peak>=0.){
      float gap=capsule(vec2(d.x,v.y+10.*peak),vec2(8.4,2.9),.68);
      diffuse+=(peak>=21.?amber:cyan)*exp(-max(0.,gap)*.25);
     }
    }
   }
   vec2 gridAt=p-9.*slope;
   float window=1.-smoothstep(0.,max(1.,middleCoC),capsule(gridAt-vec2(401.,238.),vec2(332.,131.),12.)+1.);
   if(window>0.){
    vec3 grid=tubeGrid(gridAt*2.6,mechanism.z,middleCoC*2.6,slope);
    float occlusion=clamp(grid.x*.88+grid.z*.14,0.,.94)*window;
    float feedback=max(emission.g,.23*diffuse.g);
    float filament=1.-smoothstep(.10,.18+pixel+middleCoC,abs(mod(p.y-12.*slope.y,64.)-25.));
    c*=1.-.30*occlusion;
    c+=(vec3(.082,.087,.091)*grid.y*(.23+feedback*.34)+
        vec3(.15,.11,.079)*filament*.12)*window;
    emission*=1.-occlusion;
    deposit*=1.-.76*occlusion;
   }
   c+=deposit+emission+halo*.20*diffuse*pupil;
  }
  if(id==4 && abs(face.x-400.)<30. && abs(face.y-242.)<48.){
   for(int k=0;k<2;k++){
    float level=reelLevel[k];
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
   vec2 lampPlane=p-8.*slope;
   float x=lampPlane.x-100.,y=abs(lampPlane.y-240.)-56.;
   float lampAA=sqrt(pow(max(.055,pixel*.58),2.)+middleCoC*middleCoC);
   vec2 level=lampPlane.y<240.?band[32]:band[33];
   float retained=floor(level.y*40.+.001);
   float threshold=floor(level.x*40.+.001);
   for(int off=-2;off<=2;off++){
    float k=floor(x/15.+.5)+float(off);
    if(k<0.||k>40.)continue;
    vec2 relative=vec2(x-15.*k,y);
    float d=capsule(relative,vec2(5.6,18),.96);
    float lit=max(1.-step(threshold+.5,k),1.-step(.5,abs(k-retained)));
    vec3 lamp=k>=35.?vec3(1.,.15,.055):vec3(1.,.62,.14);
    c+=lamp*(.07+lit*.94)*softCell(relative,vec2(5.6,18),d,lampAA);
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
   float traceLOD=layerLOD(2.,pixel,rearCoC);
   float beam=id==3?beamLight(trace,uv,traceLOD,halo):beamLight(phaseTrace,uv,traceLOD,halo);
   c+=(id==3?vec3(.42,1.25,.59):vec3(.39,.87,1.35))*beam*(.96+.04*cos(p.y*4.));
  }
  c*=1.-.56*smoothstep(.78,1.03,edge)*(1.-smoothstep(1.03,1.09,edge));
  // The lip sits in front of the dial. Optical dirt travels with the cover glass.
  vec2 front=q-16.*slope/vec2(370,185);
  float windowMask=1.-smoothstep(.96,1.03,max(abs(front.x),abs(front.y)));
  if(id==4)windowMask*=1.-smoothstep(.1,.95,length((p-vec2(400.,242.))/vec2(31.,57.)));
  c*=1.-.38*smoothstep(.89,1.,max(abs(front.x),abs(front.y)))*pupil;
  float u=front.x+.24*front.y-.48*slope.x+.18*slope.y;
  float reflection=exp(-6.*pow(abs(u+.59),2.))+.27*exp(-90.*abs(u+.31));
  c+=vec3(.094,.108,.126)*reflection*(1.-smoothstep(-.98,.5,front.y))*windowMask;
  if(optics.z>0.&&glassCoC<1.5){
   glass+=inkSeed;
   float glassWidth=sqrt(pixel*pixel+glassCoC*glassCoC);
   vec2 cell=floor(glass/9.);
   float seed=noise(cell);
   vec2 v=mod(glass,9.)-2.-5.*vec2(noise(cell+17.),noise(cell+42.));
   float size=.055+.265*pow(seed,7.);
   float speck=(1.-smoothstep(size*.35,size+.15+glassWidth,length(v)))*min(1.,size/max(.001,glassWidth));
   float hair=0.;
   if(seed>.98){
    vec2 axis=vec2(cos(seed*719.),sin(seed*719.));
    float t=dot(axis,v);
    float dist=abs(dot(vec2(-axis.y,axis.x),v)+.08*t*t);
    hair=(1.-smoothstep(0.,.12+glassWidth,dist))*(1.-smoothstep(.4,2.,abs(t)));
   }
   vec2 scratchCell=floor(glass/37.);
   float mark=noise(scratchCell+117.);
   if(mark>.91){
    vec2 dir=vec2(cos(79.*mark),sin(79.*mark));
    vec2 offset=mod(glass,37.)-18.5;
    float along=dot(offset,dir);
    float crosswise=dot(offset,vec2(-dir.y,dir.x))+.002*along*along;
    float width=.052+glassWidth;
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
  float field=(1./ray.z-1.)*4.5;
  float pixel=max(length(dFdx(p)),length(dFdy(p)));
  vec2 slope=relief.xy+.48*uv/cam.z*relief.z;
  vec3 c;
  if(abs(cam.w)>1.){
   c=vec3(0);
   float n=float(taps);
   vec2 stride=(shutter.xy*cam.w+uv*shutter.z)/n;
   for(int i=0;i<taps;i++)c+=panel(p+(float(i)+grain-.5*n)*stride,field,slope,max(1.8,pixel));
   c/=n;
  }else c=panel(p,field,slope,pixel);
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
 const uniforms=['cam','optics','res','needle','band','drive','shutter','lens','crop','relief','taps','focusControl','mechanism','reelLevel'].map(loc);
 const T=gl.TEXTURE_2D;
 function texture(name,unit,img){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,gl.createTexture());
  gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,dir,gl.CLAMP_TO_EDGE);
  upload(img,unit>=5);
  gl.uniform1i(loc(name),unit);
 }
 function upload(img,ink){
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,ink);
  gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(T);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 }
 const crt=surface(1440,720),xy=surface(1440,720);
 let elapsed=0,xyElapsed=0,tapeTravel=0,playhead;
 for(const row of [0,1]){
  const [base,ink]=artwork(row);
  texture(row?'rack':'plate',row,base);
  texture(row?'rackInk':'plateInk',row+5,ink);
 }
 texture('detail',4,surface(1,1).canvas);
 texture('detailInk',7,surface(1,1).canvas);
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
  const [image,ink]=artwork(row,[left,top,size,size*.6,scale]);
  gl.activeTexture(gl.TEXTURE4);upload(image,false);
  gl.activeTexture(gl.TEXTURE7);upload(ink,true);
  image.width=image.height=ink.width=ink.height=1;patchKey=key;
 }
 texture('phaseTrace',2,xy.canvas);texture('trace',3,crt.canvas);
 function vectorscope(wave,stereo,a,dt,trail,gain){
  const l=stereo?.left?.waveform??wave,r=stereo?.right?.waveform??wave;
  // Mono sources use a short delay portrait instead of fabricated stereo data.
  const delay=!stereo?round((a.sampleRate||48000)*.001):0;
  xy.globalCompositeOperation='source-over';
  xy.fillStyle='rgba(0,0,0,'+(1-exp(-dt/trail))+')';xy.fillRect(0,0,1440,720);
  xy.globalCompositeOperation='lighter';xy.beginPath();
  const n=min(l?.length||0,r?.length||0);
  if(n-delay>=2)for(let i=max(delay,n-640);i<n;i++){
   const left=l[i],right=r[i-delay];
   const x=(right-left)*gain*.5,y=(left+right)*gain*.5;
   const radius=Math.hypot(x,y),scale=radius?306*Math.tanh(radius*2.1)/radius:0;
   xy.lineTo(720+scale*x,360-scale*y);
  }
  xy.strokeStyle='rgba(255,255,255,.46)';xy.lineWidth=2;xy.stroke();
  gl.activeTexture(gl.TEXTURE2);
  gl.texSubImage2D(T,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,xy.canvas);gl.generateMipmap(T);
 }
 function scope(wave,dt,trail,gain){
  gl.activeTexture(gl.TEXTURE3);
  crt.globalCompositeOperation='source-over';
  crt.fillStyle='rgba(0,0,0,'+(1-exp(-dt/trail))+')';crt.fillRect(0,0,1440,720);
  const n=wave?.length||0,count=min(n,512);
  let start=0;
  for(let j=1;j<=min(n-count,Math.floor(n*.35));j++){
   if(wave[j-1]<=0&&wave[j]>0){start=j;break;}
  }
  crt.globalCompositeOperation='lighter';crt.lineJoin='round';crt.beginPath();
  if(count>=2)for(let j=0;j<count;j++){
   crt.lineTo(80+j*1280/(count-1),360-320*Math.tanh(wave[start+j]*gain*1.9));
  }
  crt.strokeStyle='#ffffff';crt.lineWidth=2.8;crt.stroke();
  gl.texSubImage2D(T,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,crt.canvas);gl.generateMipmap(T);
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const angle=[-.9,-.9],velocity=[0,0],bands=new Float32Array(68);
 const analyzer=new Float32Array(32),analyzerPeak=new Float32Array(32),analyzerHold=new Float32Array(32);
 const ppm=new Float32Array(2),ppmPeak=new Float32Array(2),ppmHold=new Float32Array(2);
 const reelLevels=new Float32Array(2);
 function follow(value,target,dt,attack,release){
  return value+(target-value)*-Math.expm1(-dt/(target>value?attack:release));
 }
 function magnitudeDB(magnitude,reference){
  return 20*Math.log10(max(1e-8,magnitude/reference));
 }
 function meterPosition(db,marks){
  if(db<marks[0]-.00001)return -1;
  for(let i=1;i<marks.length;i++){
   if(db<=marks[i])return (i-1+clamp((db-marks[i-1])/(marks[i]-marks[i-1])))/(marks.length-1);
  }
  return 1;
 }
 function updateMeters(a,stereo,dt,gain){
  const detail=a.detailMagnitude?.length;
  const fft=detail?a.detailMagnitude:a.spectrum;
  const hz=detail?a.detailBinHz:a.binHz;
  // Detail FFT is linear magnitude. The legacy normalized FFT has an
  // approximate display conversion from the app's −100 dB / 85 dB span.
  const spectrumMagnitude=i=>detail?fft[i]:10**((85*fft[i]-100)/20);
  for(let i=0;i<32;i++){
   let power=0;
   if(fft?.length&&hz>0){
    // The first center may round into the bin just below the nominal edge.
    const lower=i===0?min(edges[0],round(centers[0]/hz)*hz):edges[i];
    const low=max(1,Math.ceil(lower/hz)),high=min(fft.length,Math.ceil(edges[i+1]/hz));
    for(let bin=low;bin<high;bin++)if(fft[bin]>0)power+=spectrumMagnitude(bin)**2;
   }
   analyzer[i]=follow(analyzer[i],Math.sqrt(power)*gain,dt,.037,.21);
   if(analyzer[i]>=analyzerPeak[i]){
    analyzerPeak[i]=analyzer[i];analyzerHold[i]=.48;
   }else if((analyzerHold[i]-=dt)<=0)analyzerPeak[i]=max(analyzer[i],analyzerPeak[i]*exp(-dt*2.5));
   const segment=m=>{
    const db=magnitudeDB(m,analyzerReference);
    return db<-36?-1:clamp(1+db/36);
   };
   bands[i*2]=segment(analyzer[i]);bands[i*2+1]=segment(analyzerPeak[i]);
  }
  for(let i=0;i<2;i++){
   const channel=stereo?.[i?'right':'left'];
   const wave=channel?.waveform??(!stereo?a.waveform:null);
   let peak=0;
   if(wave?.length){for(const sample of wave)peak=max(peak,Math.abs(sample));}
   else if(!stereo)peak=a.input?.peak??0;
   peak*=gain;
   ppm[i]=max(peak,ppm[i]*exp(-dt*2.25));
   if(ppm[i]>=ppmPeak[i]){
    ppmPeak[i]=ppm[i];ppmHold[i]=.56;
   }else if((ppmHold[i]-=dt)<=0)ppmPeak[i]=max(ppm[i],ppmPeak[i]*exp(-dt*2.25));
   bands[64+i*2]=meterPosition(magnitudeDB(ppm[i],referencePeak),peakMarks);
   bands[65+i*2]=meterPosition(magnitudeDB(ppmPeak[i],referencePeak),peakMarks);
   reelLevels[i]=signal.bands[32+i];
  }
 }
 const shots=[[400,235,407],[1190,236,405],[2000,238,416],[2800,236,398],
  [400,715,411],[1200,717,430],[2000,706,409],[2800,716,359],
  [536,181,237],[952,216,270],[1880,262,246],[2690,236,278],[800,226,433],
  [245,710,272],[1365,714,209],[1885,705,248],[2800,716,230],[570,734,254],
  [2004,706,181],[2160,231,247],
  // Detail shots: red scale, upper scale with pointer, phosphor cells, sweep, hub, peak lamps, iris and phase.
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
  const start=index===7?.83:1;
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
  const inspect=o.analogInspect&&o.shot>0&&o.shot<=8;
  // The final eight detail shots follow the same module order as the selector.
  const forced=(o.shot||0)-1+(inspect?20:0);
  if(inspect&&flight&&flight.to!==forced)flight=null;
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
  const settings=a.presetParams||{};
  const inspect=settings.analogInspect&&settings.shot>0&&settings.shot<=8;
  const o=inspect?{...settings,still:1,macro:1}:a.reducedMotion?{...settings,still:1}:settings;
  const dt=min(.08,max(0,a.analysisDt??a.dt??.016)),gain=o.gain??1;
  const player=window.avsPlayer;
  const playback=(player?.sequenceTrack||player?.currentStation)&&(a.audioMode==='live');
  const connected=a.audioMode!=='silence'&&(!playback||!player.isPaused);
  // A paused input can still carry the last frame of spectrum and stereo samples.
  const input=connected?a:{audioMode:'silence'};
  signal.update(input,dt,gain,false);
  const stereo=connected&&a.stereo?.available?a.stereo:null;
  const wave=connected?a.waveform:null;
  updateMeters(input,stereo,dt,gain);
  const steps=Math.ceil(dt*160);
  for(let i=0;i<2;i++)for(let j=0;j<steps;j++){
   const d=dt/steps;
   velocity[i]+=d*(620*(1.8*signal.vu[i]-.9-angle[i])-36*velocity[i]);
   angle[i]=min(.93,max(-.93,angle[i]+velocity[i]*d));
  }
  const follow=1-exp(-dt/2.4);
  const subjects=[angle[0],angle[1],signal.bass,max(signal.bands[32],signal.bands[33])];
  for(let i=0;i<4;i++)framing[i]+=follow*(subjects[i]-framing[i]);
  const travel=max(0,a.dt??dt);
  const {view,blur}=direct(travel,o,input.rhythm||{},input.level||0);
  const scale=a.shaderScale??1,w=max(1,round(p.width*scale)),h=max(1,round(p.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const bounds=project(view,w/h);
  if(!flight)updatePrint(w);
  const depth=o.parallax??1;
  gl.uniform4fv(uniforms[8],patch);
  gl.uniform3f(uniforms[9],depth*Math.tan(view[3]),depth*Math.tan(view[4]),depth);
  // Use actual transport position only while the player owns the audio.
  // A live or synthetic source animates the same mechanical model by activity.
  const stablePlayhead=playback?player.playbackTime:null;
  if(stablePlayhead!=null){
   if(playhead!=null)tapeTravel+=(stablePlayhead-playhead)*118*(o.reelRate??1.65)/1.65;
  }else if(connected)tapeTravel+=travel*signal.activity*(o.reelRate??1.65)*118;
  playhead=stablePlayhead;
  const takeUpAngle=(-tapeTravel/98)%(2*PI),supplyAngle=(-tapeTravel/120)%(2*PI);
  elapsed+=dt;xyElapsed+=dt;
  if(bounds.right>2400&&bounds.bottom>480){
   vectorscope(wave,stereo,a,xyElapsed,(o.trail??48)/1000,gain);xyElapsed=0;
  }
  if(bounds.right>2400&&bounds.top<480){
   scope(wave,elapsed,(o.trail??48)/1000,gain);elapsed=0;
  }
  gl.viewport(0,0,w,h);
  gl.uniform4f(uniforms[0],view[0],view[1],view[2],blur);
  gl.uniformMatrix3fv(uniforms[7],false,lens);
  gl.uniform4f(uniforms[1],o.bloom??1,o.focus??1,o.wear??1,soft);
  gl.uniform4f(uniforms[5],clamp(signal.bass*1.2),clamp(signal.mid*1.4),clamp(signal.high*1.7),supplyAngle);
  gl.uniform3fv(uniforms[6],shutter);
  gl.uniform4f(uniforms[11],o.focalPlane??0,o.focusDistance??1,o.inkSpread??1,(a.seed??1337)%65521);
  const xyMode=stereo||!wave?.length?0:1;
  gl.uniform4f(uniforms[12],takeUpAngle,xyMode,o.mesh||3,0.);
  gl.uniform2fv(uniforms[13],reelLevels);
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
