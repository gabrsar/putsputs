// All world coordinates are millimetres. +Z faces the domes, +Y is the left channel.
window.PutsFenolite=(()=>{
 const {branches,traces,power,ground,pads,controllers,detector}=FenoliteCircuit;
 const {sin,cos,PI,abs,min,max}=Math;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const load=name=>{
  const img=new Image();img.src='assets/fenolite/'+name+'.png';return img.decode().then(()=>img);
 };
 let assets;
 function art(raw,side){
  const panel=document.createElement('canvas');panel.width=2650;panel.height=2700;
  const c=panel.getContext('2d'),front=side===0,back=side===1;
  c.drawImage(raw,0,0,panel.width,panel.height);
  c.setTransform(25,0,0,-25,1325,1350);
  let seed=273;const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
  function disc(x,y,r,ink){
   c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  function shade(x,y,r,a){
   const grad=c.createRadialGradient(x,y,0,x,y,r);
   grad.addColorStop(0,'rgba(9,4,0,'+a+')');grad.addColorStop(1,'#12050000');
   disc(x,y,r,grad);
  }
  function label(txt,x,y,h,ink,flip=false){
   c.save();c.translate(x,y);c.scale(1,flip?1:-1);c.rotate(PI/2+noise()*.09);
   c.font='bold '+h+'px Arial';c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,0);c.restore();
  }
  if(back){
   c.fillStyle='#2a1109aa';c.fillRect(-53,-54,106,108);
   for(const p of pads)shade(p.x,p.y,2.3,.65);
   // Screen-space projection is handled by the mesh. These unmirrored copper
   // paths occupy the physical XY coordinates of the same component holes.
   c.lineCap='round';c.lineJoin='round';
   for(const edge of [true,false])for(const {points,width} of traces){
    const [[a,b],[x,y]]=points,n=Math.ceil(Math.hypot(x-a,y-b)*3);
    c.beginPath();
    for(let i=0;i<=n;i++){
     const t=i/n,drift=sin(t*PI)*(.043*sin(t*6.3+a)+.038*sin(t*2.8+y));
     c.lineTo(a+(x-a)*t+noise()*.064+(a===x?drift:0),b+(y-b)*t+noise()*.064+(b===y?drift:0));
    }
    c.strokeStyle=edge?'#371908':'#d7834a';c.lineWidth=width+(edge?.14:0);c.stroke();
   }
   for(const p of pads){
    disc(p.x,p.y,1,'#703714');disc(p.x,p.y,.94,'#d98553');
   }
   c.globalCompositeOperation='multiply';c.globalAlpha=.6;
   c.drawImage(raw,-53,-54,106,108);c.globalCompositeOperation='source-over';c.globalAlpha=1;
   for(let i=0;i<4500;i++){
    c.fillStyle=noise()>0?'#fad6a633':'#260e003d';c.fillRect(noise()*106,noise()*108,.03+abs(noise())*.52,.032);
   }
   for(const p of pads)disc(p.x,p.y,.47,'#160c04');
   label('+',-47,2.6,2,'#241208',true);
  }else if(front){
   c.fillStyle='#34140045';c.fillRect(-53,-54,106,108);
   for(const p of pads){shade(p.x,p.y,1.1,.64);disc(p.x,p.y,.5,'#261304')}
   for(const {x,y,s} of branches){
    shade(x+.65,y-.72,4.6,.9);shade(x+1.15,y-1.6,3.65,.69);
    for(let i=-3;i<=3;i++)shade(x+.36,s*13.78+i-.39,1.91,.58);
   }
   for(const {s,ch,parts,input,shield} of controllers){
    shade(s*-3.5,s*33.81,13,.45);
    for(let j=-20;j<=14;j+=2)shade(s*j+.52,s*33.81-.7,5,.63);
    for(const {kind,a,b} of parts){
     if(kind==='bypass')continue;
     const r=kind==='47u'?5:kind==='10k'?2:3;
     for(let i=0;i<4;i++)shade(a.x+(b.x-a.x)*i/3+.46,a.y+(b.y-a.y)*i/3-.42,r,.4);
    }
    label('IN '+ch,s*-27,s*48,2.3,'#261508');
    label('–',shield.x+s*2,shield.y-2*s,2.5,'#261508');
    label(ch,-48.3,s*7.1,3.2,'#301504');
    label('U'+(s>0?1:2),s*-25.9,s*35.7,2.1,'#281002');
    label('−',s*33,s*44,2.4,'#281002');
    label('+',s*33,s*41,2.4,'#281002');
   }
   label('+5',-49.6,3.3,2,'#321305');label('–',-50,-7,2.6,'#321305');
   for(const s of [1,-1]){
    label('K',46.8,s*5.5,1.5,'#34170d');
    label('+',46.8,s*2.85,2,'#34170d');
   }
  }else{
   c.fillStyle='#0e1012';c.fillRect(-53,-54,106,108);
   for(let i=0;i<1600;i++){c.fillStyle=noise()>0?'#ffffff08':'#0000001f';c.fillRect(noise()*106,-24,.025,48)}
   // The unused strip outside the fascia carries the laser mark on the PDIPs.
   c.save();c.setTransform(1,0,0,1,0,0);
   c.fillStyle='#1f2021';c.fillRect(0,0,1200,200);
   c.fillStyle='#a5a59c';c.font='bold 54px monospace';c.fillText('ATMEGA328P-PU',260,95);
   c.font='37px monospace';c.fillText('8-BIT   AVR      2319',260,155);
   c.restore();
   for(const {x,y,i,k,threshold} of branches){
    disc(x,y,2.79,'#373636');disc(x,y+.04,2.74,'#020201');
    if(!k)label((threshold>0?'+':'')+threshold,x,0,1.48,i>=7?'#ff9057':'#ded5c2');
   }
   label('L',-47,4.2,2,'#e7dfcc');label('R',-47,-4.2,2,'#e7dfcc');
   label('dB',-47,0,1.2,'#dbd1be');
  }
  return panel;
 }

 // Indexed surfaces of revolution. Material 0 board, 1 tinned wire, 2 resistor,
 // 3 insulated lead, 4 LED package, 5 solder, 6 edge, 7 instrument face.
 function hardware(){
  const vertices=[],indices=[];
  const vertex=(p,n,mat,id=0,u=0,v=0)=>{
   vertices.push(...p,...n,mat,id,u,v);return vertices.length/10-1;
  };
  const quad=(a,b,c,d)=>indices.push(a,b,c,c,d,a);
  function box(x,y,z,w,h,d,mat,id=0){
   for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    const idx=[],n=[0,0,0];n[axis]=sign;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const pos=[0,0,0];pos[axis]=sign;pos[(axis+1)%3]=a;pos[(axis+2)%3]=b;
     idx.push(vertex([x+pos[0]*w/2,y+pos[1]*h/2,z+pos[2]*d/2],n,axis===2||mat!==0&&mat!==7?mat:6,id));
    }
    quad(...idx);
   }
  }
  function turn(x,y,z,profile,mat,id,axis=2,N=24){
   let last;
   for(let j=0;j<profile.length;j++){
    const [v,r]=profile[j],prev=profile[max(0,j-1)],next=profile[min(profile.length-1,j+1)];
    const dr=next[1]-prev[1],dv=next[0]-prev[0],ring=[];
    for(let i=0;i<N;i++){
     const a=i*2*PI/N,cs=cos(a),sn=sin(a);
     const rad=mat===5?r*(1+.075*sin(a*3+x)+.04*cos(5*a+y)):r;
     const local=[cs*rad,sn*rad,v],normal=[cs*dv,sn*dv,-dr];
    if(mat===4){
     // Flat on the flange faces the cathode, away from the centre rail.
     const sign=id<12?1:-1;
     if(v<1.85&&local[1]*sign>2.49)local[1]=sign*2.49;
     local[0]+=.011*sin(id*5.21)*v;local[1]+=.012*cos(id*2.53)*v;
    }
     if(axis===0){local.reverse();normal.reverse()}
     if(axis===1){local.reverse();normal.reverse();[local[0],local[1]]=[local[1],local[0]];[normal[0],normal[1]]=[normal[1],normal[0]]}
     ring.push(vertex([x+local[0],y+local[1],z+local[2]],normal,mat,id,v,r));
    }
    if(last)for(let i=0;i<N;i++){const k=(i+1)%N;quad(last[i],last[k],ring[k],ring[i])}
    last=ring;
   }
  }
  function tube(path,r,mat=1,id=0,N=10){
   let last;
   const side=abs(path.at(-1)[0]-path[0][0])>abs(path.at(-1)[1]-path[0][1])?[0,1,0]:[1,0,0];
   for(let j=0;j<path.length;j++){
    const p=path[j],q=path[min(path.length-1,j+1)],b=path[max(0,j-1)];
    let [x,y,z]=q.map((v,k)=>v-b[k]);
    const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;
    const ring=[];
    const cross=([i,h,k])=>[y*k-z*h,z*i-x*k,x*h-y*i];
    let e=cross(side);const len=Math.hypot(...e);e=e.map(v=>v/len);const f=cross(e);
    for(let i=0;i<N;i++){
     const a=2*PI*i/N,n=e.map((v,k)=>v*cos(a)+f[k]*sin(a));
     ring.push(vertex(p.map((v,k)=>v+n[k]*r),n,mat,id));
    }
    if(last)for(let i=0;i<N;i++){const k=(i+1)%N;quad(last[i],last[k],ring[k],ring[i])}
    last=ring;
   }
  }
  function joint(p,n){
   const h=.96+.17*sin(n*3.46);
   turn(p.x,p.y,-1.6,[[-h-.22,0],[-h-.22,.225],[-h,.25],[-h*.69,.36],[-.33,.58],[-.13,.85],[-.03,.875],[.01,.83]],5,n,2,20);
  }
  const resistor=[[-3.13,.21],[-3.08,.79],[-2.91,1.03],[-2.6,1.15],[-2.15,1.16],[-1.4,1.04],[1.4,1.04],[2.15,1.16],[2.6,1.15],[2.91,1.03],[3.08,.79],[3.13,.21]];
  box(0,0,-.8,106,108,1.6,0);
  // Unplated corner holes, away from the supply rails.
  for(const x of [-42,42])for(const y of [-46,46])
   turn(x,y,0,[[-1.6,1.88],[-1.43,1.6],[-.17,1.6],[0,1.88]],6,0,2,32);
  pads.forEach(joint);
  function cable(p,dx,dy,id){
   const {x,y}=p;
   tube([[x,y,-2.42],[x,y,1.14],[x+.55*dx,y+.55*dy,1.65]],.29);
   tube([[x,y,.62],[x,y,1.21],[x+.34*dx,y+.34*dy,1.7],[x+1.3*dx,y+1.3*dy,1.95],
    [x+5*dx,y+5*dy,2.17],[x+11*dx-.68*dy,y+11*dy+.68*dx,1.73],
    [x+23*dx-2*dy,y+23*dy+2*dx,.96],[x+125*dx-4*dy,y+125*dy+4*dx,-2]],.76,3,id,16);
  }
  cable(power,-1,0,2);cable(ground,-1,0,3);
  for(const {k,s,pins,parts,input,shield} of controllers){
   cable(input,0,s,k);cable(shield,0,s,3);
   const cx=-3.81*s,cy=33.81*s;
   // Formed legs curl inwards to the narrow plastic package.
   for(const p of pins.slice(1)){
    const side=Math.sign(p.y-cy);
    box(p.x,p.y,-.51,.49,.29,3.94,1);
    box(p.x,p.y,1.87,1.19,.29,.96,1);
    box(p.x,p.y-.5*side,2.36,1.19,1.17,.23,1);
   }
   box(cx,cy,2.55,35.5,6.48,3.5,8,k);
   box(cx,cy,4.34,35.14,6.17,.14,9,k);
   turn(cx-15.8*s,cy-1.6*s,4.417,[[0,.65],[.045,.52],[.05,0]],8,k,2,24);
   for(const {kind,a,b} of parts){
    const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    if(kind==='bypass'){
     box(x,y,-2.47,2,.94,.82,10);
     for(const p of [a,b])box(p.x,y,-2.42,.81,.97,.88,1);
     continue;
    }
    if(kind==='10k'||kind==='10uH'){
     tube([[a.x,y,-2.4],[a.x,y,.97],[a.x+s*.34,y,1.39],[b.x-s*.34,y,1.39],[b.x,y,.97],[b.x,y,-2.4]],.23);
     turn(x,y,1.39,resistor,2,kind==='10k'?24+k:26+k,0);
     continue;
    }
    for(const p of [a,b])box(p.x,p.y,-.32,.44,.44,4.31,1);
    if(kind==='10u'){
     turn(x,y,0,[[.3,.05],[.3,1.96],[.5,2.11],[1.1,2.11],[1.4,2.01],[1.7,2.11],[7.6,2.11],[7.86,1.96],[7.94,0]],12,k+2,2,32);
     turn(x,y,7.95,[[0,1.72],[.06,1.65],[.06,0]],13,k+2,2,32);
    }
    if(kind==='100n'){
     box(x,y,2.98,1.46,5.92,3.86,10);
     turn(x,y,4.93,[[-2.96,.025],[-2.82,.53],[-2.54,.73],[2.54,.73],[2.82,.53],[2.96,.025]],10,0,1);
    }
    if(kind==='47u'){
     turn(x,y,0,[[.27,.1],[.27,3.04],[.46,3.22],[1.19,3.22],[1.45,3.11],[1.65,3.06],[1.89,3.22],[10.52,3.22],[10.8,3.11],[10.91,2.79],[10.91,0]],12,k,2,44);
     turn(x,y,10.92,[[0,2.65],[.08,2.58],[.08,0]],13,k,2,44);
    }
   }
  }
  for(const b of branches){
   const {id,x,s,y}=b;
   for(const p of [b.a,b.c])box(x,p.y,.5,.49,.49,5.7,1);
   const cy=s*13.78,z=1.38+.11*sin(5.1*id);
   tube([[x,cy-5.08,-2.45],[x,cy-5.08,z-.6],[x,cy-4.92,z-.19],[x,cy-4.5,z],[x,cy+4.5,z],[x,cy+4.92,z-.19],[x,cy+5.08,z-.6],[x,cy+5.08,-2.45]],.245);
   turn(x,cy,z,resistor,2,id,1);
  }
  const base=indices.length;
  box(0,0,1.72,106,48,.42,7);
  const face=indices.length-base;
  for(const {x,y,id} of branches){
   const profile=[[.84,.01],[.84,2.86],[.93,2.9],[1.7,2.9],[1.77,2.53],[1.86,2.5],[6.65,2.5]];
   for(let i=1;i<=18;i++){
    const a=i*PI/36;profile.push([6.65+2.5*sin(a),2.5*cos(a)]);
   }
   turn(x,y,0,profile,4,id,2,64);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices),base,face};
 }
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 xyz;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec4 info;
 uniform vec3 right,up,eye,forward;
 uniform vec2 focal;
 out vec3 p,n;
 flat out int mat,id;
 out float along;
 void main(){
  p=xyz;n=normalize(normal);mat=int(info.x);id=int(info.y);along=info.z;
  vec3 d=xyz-eye;
  float z=-dot(forward,d);
  gl_Position=vec4(vec2(dot(right,d),dot(up,d))*focal,z*1.002-1.002,z);
 }`;
 const fs=`#version 300 es
 precision highp float;
 precision highp int;
 in vec3 p,n;
 flat in int mat,id;
 in float along;
 out vec4 frag;
 uniform sampler2D glass,front,rear,face;
 uniform vec3 eye;
 uniform int mask;
 uniform float bloom;
 float hash(vec2 v){vec3 q=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 tint(int i){return i<7?vec3(.73,1.,.012):i<10?vec3(1.,.59,.008):vec3(1.,.025,.002);}
 bool activeLED(int j){return (mask&(1<<j))!=0;}
 vec2 center(int j){return vec2((float(j%12)-5.5)*7.62,j<12?4.2:-4.2);}
 float line(float x,float a,float b){
  float w=max(.014,fwidth(x)*.72);
  return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));
 }
 vec3 packageColor(vec3 N,vec3 V){
  int i=id%12;
  bool on=activeLED(id);
  vec2 local=(p.xy-center(id)-p.z*vec2(.011*sin(float(id)*5.21),.012*cos(float(id)*2.53)))/2.5;
  vec2 uv=vec2(local.x,-local.y);
  float z=p.z-6.65;
  vec2 slope=vec2(V.x,-V.y);
  // The curved lens shifts the image of the emitter behind the surface.
  uv-=slope*(.50*max(0.,z)/2.5+.08);
  float jitter=sin(float(id)*14.17);
  uv*=mat2(1.,.031*jitter,-.031*jitter,1.);
  float r=length(uv);
  vec2 st=uv/max(1.,r/.992);
  vec4 rect=i<7?(on?vec4(264,760,166,174):vec4(263,264,173,179)):
            i<10?(on?vec4(766,762,167,175):vec4(768,265,172,178)):
                  (on?vec4(1272,763,168,175):vec4(1273,265,175,179));
  vec3 image=texture(glass,(rect.xy+st*rect.zw)/vec2(1536,1024)).rgb;
  // Remove the fixed window in the atlas. Its reflection is computed below.
  if(uv.x<-.18&&uv.y<-.15&&r<.92){
   float w=smoothstep(.07,.26,image.b);
   vec2 alt=vec2(-st.x,st.y);
   image=mix(image,texture(glass,(rect.xy+alt*rect.zw)/vec2(1536,1024)).rgb,w);
  }
  vec3 color=tint(i);
  float facing=clamp(dot(N,V),0.,1.);
  float fres=pow(1.-facing,3.);
  vec3 R=reflect(-V,N);
  vec3 body=i<7?vec3(.035,.29,.024):i<10?vec3(.39,.203,.024):vec3(.38,.017,.012);
  // Side view into the tinted epoxy. Internal rays approach the two
  // stamped leads and the reflector cup from different angles.
  vec3 ray=refract(-V,N,.65);
  vec3 q=vec3(local*2.5,z);
  float t=clamp(-dot(ray.xy,q.xy)/max(.001,dot(ray.xy,ray.xy)),0.,4.);
  vec3 hit=q+t*ray;
  float sy=id<12?1.:-1.;
  float stem=abs(abs(hit.y)-1.27);
  float lead=(1.-smoothstep(.18,.36,stem))*(1.-smoothstep(.17,.38,abs(hit.x)))*smoothstep(.35,2.,-hit.z);
  float cup=(1.-smoothstep(.73,1.04,length(hit.xy-vec2(0.,.36*sy))))*line(hit.z,-2.1,-1.05);
  float stripe=pow(max(0.,dot(R,normalize(vec3(.17,.97,-.15)))),22.);
  float bright=exp(-.63*abs(hit.z+1.46))*(.36+.64*facing);
  float edge=.25+.62*facing+.12*sin(8.*dot(N.xy,vec2(.71,.4)));
  vec3 side=body*(.27+.36*edge+.35*lead+.47*cup)+.075*stripe;
  if(on)side+=color*(.10+.29*edge+.36*bright+.12*cup-.10*lead);
  side*=.65+.35*smoothstep(.86,1.12,p.z);
  side+=vec3(.28,.29,.28)*pow(max(0.,dot(R,normalize(vec3(-.75,.6,-.21)))),24.);
  // Grazing reflections of the workshop along the resin barrel.
  float windowLight=pow(max(0.,dot(R,normalize(vec3(.52,.24,-.82)))),12.);
  side+=vec3(.18,.21,.23)*windowLight*(.7+.24*sin(z*2.7));
  side*=.82+.18*smoothstep(-4.94,-3.7,z);
  side+=color*.15*exp(-abs(z+4.71)*9.);
  float wall=1.-smoothstep(-.41,.93,z);
  vec3 base=mix(image*(.965+.035*jitter),side,wall);
  if(on)base+=color*(.06+.29*exp(-r*r*4.))*bloom*(1.-wall);
  // Softbox reflected in the hemispherical epoxy, split by a narrow mullion.
  vec3 axis=normalize(vec3(-.64,.71,.28)),h=normalize(cross(axis,vec3(0,1,0)));
  vec2 delta=vec2(dot(R,h),dot(R,cross(h,axis)));
  float spot=(1.-smoothstep(.16,.2,abs(delta.x)))*(1.-smoothstep(.22,.25,abs(delta.y)))*
   smoothstep(.87,.92,dot(axis,R))*smoothstep(.006,.022,abs(delta.x+.095));
  base=mix(base,vec3(.87,.93,1.),spot*.86);
  base+=vec3(.26,.32,.4)*pow(max(0.,dot(R,normalize(vec3(.8,-.3,-.55)))),36.);
  base+=fres*(.10+.06*N.y)*vec3(.9,1.,1.);
  return base;
 }
 void main(){
  vec3 V=normalize(eye-p),N=normalize(n),L=normalize(vec3(-.52,.68,.82));
  vec3 R=reflect(-V,N);
  float diffuse=.42+.65*max(dot(N,L),0.);
  float grain=hash(floor((p.xy+p.z*vec2(.31,.13))*38.))-.5;
  vec3 rgb;
  if(mat==4)rgb=packageColor(N,V);
  else if(mat==0||mat==7){
   float hole=length(abs(p.xy)-vec2(42.,46.));
   if(mat==0&&hole<1.86)discard;
   vec2 uv=vec2(.5+p.x/106.,.5-p.y/108.);
   rgb=mat==7?texture(face,uv).rgb:N.z>0.?texture(front,uv).rgb:texture(rear,uv).rgb;
   float metal=smoothstep(.36,.6,rgb.r);
   if(N.z<0.&&mat==0){
    rgb*=.84+.20*V.z*V.z+.08*sin(19.*p.x+3.*p.y)*grain;
    rgb+=metal*vec3(.36,.23,.156)*pow(max(0.,dot(R,normalize(vec3(-.42,.21,-.89)))),6.);
   }else rgb*=.79+.09*sin(uv.x*5.+uv.y*2.);
   if(mat==0)rgb+=vec3(.14,.089,.041)*(1.-smoothstep(1.9,2.42+grain*.34,hole));
   rgb+=grain*.019;
  }else if(mat==6){
   rgb=vec3(.27,.135,.057)*(.62+.3*grain+.06*sin(p.z*28.));
  }else if(mat==8||mat==9){
   float s=id==0?1.:-1.;
   vec2 q=p.xy*s-vec2(-3.81,33.81);
   float edge=smoothstep(16.8,17.7,abs(q.x))+smoothstep(2.66,3.2,abs(q.y));
   float nick=1.-smoothstep(1.,1.23,length(q+vec2(17.66,0.)));
   rgb=vec3(.11,.118,.121)*diffuse;
   if(mat==9&&N.z>.5){
    vec2 uv=vec2(.5+q.x/35.14,.5-q.y/6.17)*vec2(1200.,200.)/vec2(2650.,2700.);
    rgb=texture(face,uv).rgb*diffuse;
   }
   rgb+=grain*.052+edge*.032+.085*pow(max(dot(R,L),0.),10.);
   rgb*=1.-.76*nick;
   if(p.z>4.42)rgb*=.38;
  }else if(mat==10){
   rgb=vec3(.79,.345,.066)*diffuse+.29*pow(max(dot(R,L),0.),12.)+grain*.032;
  }else if(mat==12||mat==13){
   vec2 q=p.xy*((id%2)==0?1.:-1.)-(id<2?vec2(28.,42.75):vec2(-12.11,48.));
   if(mat==13){
    float vent=1.-smoothstep(.02,.09,abs(abs(q.x)-abs(q.y)));
    rgb=vec3(.69,.69,.65)*(.69+.21*cos(1.78*q.x+q.y)+.16*grain+.38*pow(max(dot(R,L),0.),8.));
    rgb*=1.-.62*vent;
   }else{
    float neg=id<2?q.y/3.22:-q.x/2.11;
    float stripe=smoothstep(.77,.81,neg);
    rgb=mix(vec3(.034,.096,.18),vec3(.75,.799,.79),stripe)*diffuse;
    if(neg>.9&&fract(p.z*.35)<.12)rgb*=.25;
    rgb+=vec3(.32,.34,.38)*pow(max(dot(R,L),0.),15.)+.12*pow(max(dot(R,normalize(vec3(.8,-.4,.3))),0.),9.);
   }
  }else if(mat==2){
   float pos=along+.06*sin(float(id)*3.1);
   bool bias=id>=24&&id<26,coil=id>=26;
   rgb=coil?vec3(.26,.52,.35):vec3(.73,.56,.37);
   rgb=mix(rgb,id<24?vec3(.99,.78,.04):vec3(.31,.12,.04),line(pos,-2.37,-1.81));
   rgb=mix(rgb,id<24?vec3(.50,.12,.57):vec3(.05),line(pos,-1.36,-.8));
   rgb=mix(rgb,bias?vec3(.99,.31,.035):coil?vec3(.05):vec3(.32,.117,.042),line(pos,-.28,.29));
   rgb=mix(rgb,vec3(.75,.55,.20),line(pos,1.71,2.3));
   rgb=rgb*diffuse+vec3(.34,.31,.27)*pow(max(0.,dot(R,L)),10.)+grain*.03;
  }else if(mat==3){
   rgb=(id==2?vec3(.69,.045,.019):id==3?vec3(.065,.068,.072):id==0?vec3(.78,.75,.64):vec3(.19,.32,.48))*diffuse;
   rgb+=.24*pow(max(0.,dot(R,L)),15.);
  }else{
   vec3 d=normalize(R+vec3(.035*grain,.024*sin(p.x*16.),.065*cos(p.y*11.)));
   float shine=.24+.26*d.y+.29*abs(d.x)+.42*pow(max(0.,dot(d,L)),9.);
   shine+=.65*pow(max(0.,dot(d,normalize(vec3(.41,.75,-.55)))),18.);
   shine+=.36*smoothstep(.88,.98,abs(d.z))+.15*sin(12.*d.y);
   rgb=vec3(.96,.954,.9)*max(.08,shine)+.055*grain;
  }
  if(p.z>=-.05&&mat!=5&&mat!=6&&abs(p.y)<20.&&mask!=0){
   int nearId=int(clamp(round(p.x/7.62+5.5),0.,11.));
   for(int k=0;k<2;k++)for(int q=-1;q<=1;q++){
    int idx=nearId+q+12*k;
    if(nearId+q<0||nearId+q>11||!activeLED(idx))continue;
    vec3 delta=vec3(center(idx),6.8)-p;
    vec2 proj=delta.xy-V.xy*(delta.z/max(.48,V.z));
    float fall=mix(exp(-.031*dot(delta.xy,delta.xy)),exp(-.047*dot(proj,proj)),.53);
    float amount=mat==4?(idx==id?.0:.16):.35;
    rgb+=tint(idx%12)*amount*fall*bloom*(1.-rgb);
   }
  }
  frag=vec4(max(rgb,vec3(0.)),1.);
 }`;
 function create(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true});
  if(!gl)throw Error('Fenolite requer WebGL 2');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=Object.fromEntries('right up forward eye focal mask bloom glass front rear face'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const mesh=hardware(),ports=new Uint16Array(2),read=detector(ports);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  for(const [i,size,at] of [[0,3,0],[1,3,3],[2,4,6]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,at*4);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.023,.023,.025,1);
  let disposed=false,uploaded=false;
  assets??=Promise.all([load('led-5mm'),load('fenolite')]).catch(error=>{assets=null;throw error});
  const ready=assets.then(([atlas,raw])=>{
   if(disposed)return;
   ['glass','front','rear','face'].forEach((name,i)=>{
    const t=gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(t,gl.createTexture());
    gl.texImage2D(t,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i?art(raw,i-1):atlas);
    gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(t);
    gl.uniform1i(loc[name],i);
   });
   uploaded=true;
  });
  let last='',nx=0,ny=0,travel=0,panX=0,panY=0,model=-1;
  const view={gl,ready,ports,dispose(){disposed=true;canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()},
   changed:o=>{
    view.inspect=window.avsInputs?.takePausedInput?.();
    return !!view.inspect||last!==JSON.stringify(o);
   },
   draw(p,a,viewIndex){
    if(!uploaded||disposed)return;
    const o=a.presetParams||{},m=viewIndex??o.model??0,back=m===2,macro=m===1;
    const dt=clamp(a.analysisDt??a.dt??1/60,0,.1);
    const bits=read(a,o,dt);
    last=JSON.stringify(o);
    const scale=a.shaderScale??1,w=max(1,Math.round(p.width*scale)),h=max(1,Math.round(p.height*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const aspect=w/h;
    const pointer=view.inspect?.mouse??a.mouse,over=pointer?.inside;
    view.inspect=null;
    const gain=a.reducedMotion?0:o.ledAngle??.65;
    if(m!==model){panX=panY=nx=ny=0;model=m}
    const x=over?clamp(1-2*pointer.ny,-1,1):0;
    const y=over?clamp(pointer.nx*2-1,-1,1):0;
    const ease=a.pausedRedraw?1:-Math.expm1(-dt/.17);
    nx+=(x-nx)*ease;ny+=(y-ny)*ease;
    travel+=gain*(a.dt??dt);
    const yaw=gain*((m===3?0:.10)+.15*sin(.56*travel)+.84*nx);
    const tilt=(back?PI:0)+gain*((m===3?0:.22)+.11*sin(.73*travel)+.69*ny);
    let right=[cos(yaw),0,-sin(yaw)],up=[-sin(yaw)*sin(tilt),cos(tilt),-cos(yaw)*sin(tilt)];
    const forward=[sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)];
    // Physical +X (higher thresholds) is always up. +Y is L, on the left.
    [right,up]=[up.map(v=>-v),right];
    const zoom=(macro?2.37:m===3?1.03:1)*(o.ledZoom??1);
    const width=max(118,(m===3?52:macro?58:118)/aspect)/zoom;
    const distance=width*1.76+16;
    const rangeX=zoom<=1.04?0:max(0,54-width*.41);
    const rangeY=zoom<=1.04?0:max(0,(m===3?24:54)-width*aspect*.28);
    const focusX=macro&&!over?22.7:rangeX*x,focusY=macro&&!over?0:-rangeY*y*(back?-1:1);
    // Hold the inspected part under the lens while dragging to tilt.
    if(!pointer?.pressed){
     panX+=(focusX-panX)*(macro&&!over&&!panX?1:ease);panY+=(focusY-panY)*ease;
    }
    const target=[panX,panY,back?-1.8:macro?7.8:4];
    const eye=forward.map((v,i)=>target[i]+distance*v);
    const fy=2*distance/width,fx=fy/aspect;
    gl.uniform3fv(loc.right,right);gl.uniform3fv(loc.up,up);gl.uniform3fv(loc.forward,forward);
    gl.uniform3fv(loc.eye,eye);gl.uniform2f(loc.focal,fx,fy);
    gl.uniform1i(loc.mask,bits);gl.uniform1f(loc.bloom,o.ledGlow??1);
    if(m===3)gl.drawElements(gl.TRIANGLES,mesh.indices.length-mesh.base,gl.UNSIGNED_INT,mesh.base*4);
    else{
     gl.drawElements(gl.TRIANGLES,mesh.base,gl.UNSIGNED_INT,0);
     const start=mesh.base+mesh.face;
     gl.drawElements(gl.TRIANGLES,mesh.indices.length-start,gl.UNSIGNED_INT,start*4);
    }
    Object.assign(view,{model:m,bits,eye,target,right,up,forward,width});
    if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
    else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
    return true;
   }
  };
  return view;
 }
 return {create};
})();
