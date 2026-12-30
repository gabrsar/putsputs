// All world coordinates are millimetres. +Z faces the domes, +Y is the left channel.
window.PutsFenolite=(()=>{
 const {branches,traces,power,ground,negative,pads,controllers,detector,parts,chips,
  jumpers,buses,holes,width:W,height:H}=FenoliteCircuit;
 const cans=['47u','10u','1u'].flatMap(kind=>parts.filter(p=>p.kind===kind));
 const centers=list=>list.map(({x,y,s})=>'vec3('+x+','+y+','+s+'.)').join(',');
 const {sin,cos,PI,abs,min,max}=Math;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const load=name=>{
  const img=new Image();img.src='assets/fenolite/'+name+'.png';return img.decode().then(()=>img);
 };
 let assets;
 // The parts do not move relative to the board. Project their silhouettes
 // from a broad bench light once, in mm, so a camera move costs no extra passes.
 function castShadows(c){
  const map=document.createElement('canvas');
  map.width=Math.round(W*9);map.height=Math.round(H*9);
  const ctx=map.getContext('2d');
  ctx.setTransform(9,0,0,-9,map.width/2,map.height/2);
  ctx.fillStyle='rgba(12,5,2,.031)';
  for(let sample=0;sample<16;sample++){
   const t=sample*2.399963,r=Math.sqrt((sample+.5)/16);
   const dx=-.59+.46*cos(t)*r,dy=-.51+.41*sin(t)*r;
   ctx.beginPath();
   function cast(x,y,w,h,z,rad){
    ctx.roundRect(x+dx*z-w*.5,y+dy*z-h*.5,w,h,rad);
   }
   function cylinder(x,y,r,height){
    for(let z=.5;z<height;z+=1.25)cast(x,y,2*r,2*r,z,r);
   }
   for(const b of branches)cylinder(b.x,b.y,2.48,7.6);
   for(const {x,y,pins} of chips){
    for(const z of [1,2.5,4.25])cast(x,y,19.2,6.46,z,.3);
    for(const p of pins.slice(1))cast(p.x,p.y,1.12,1.3,1.63,.2);
   }
   for(const {kind,x,y,a,b} of parts){
    if(kind==='47u')cylinder(x,y,3.2,11);
    else if(kind==='10u'||kind==='1u')cylinder(x,y,2.1,8);
    else if(kind==='100n')for(const z of [1.5,3.5,5.1])cast(x,y,1.8,5.4,z,.75);
    else if(kind==='header')cast(x,y,2.5,abs(a.y-b.y)+2.5,2.45,.24);
    else{
     const r=kind==='diode'?1:1.16;
     cast(x,y,2*r,r===1?4.1:6.24,1.45,r*.76);
     cast(x,y,.48,abs(a.y-b.y),1.03,.21);
    }
   }
   for(const {a,b} of jumpers)cast((a.x+b.x)/2,(a.y+b.y)/2,abs(a.x-b.x)+.48,abs(a.y-b.y)+.48,.73,.22);
   for(const {x,y} of [power,ground,negative])cast(x-3,y,7,1.48,1.8,.72);
   for(const row of buses)cast(0,row[0].y,84,.64,.48,.31);
   for(const {input,shield,s} of controllers)for(const {x,y} of [input,shield])cast(x,y+3*s,1.48,7,1.8,.72);
   ctx.fill();
  }
  c.save();c.resetTransform();c.filter='blur(4px)';
  c.drawImage(map,0,0,c.canvas.width,c.canvas.height);
  c.restore();
 }
 // Artwork follows the same hole coordinates as the component mesh.
 function engrave(c){
  c.save();c.transform(0,-1,-1,0,0,0);
  c.lineJoin=c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
  function text(t,u,v,h=1.6){
   c.font='bold '+h+'px monospace';c.fillText(t,u,v);
  }
  function rule(u,v,x,y){
   c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.stroke();
  }
  function frame(u,v,w,h){
   c.beginPath();c.roundRect(u-w/2,v-h/2,w,h,.4);c.stroke();
  }
  // Do not print through a link or a neighbouring footprint. Try the other
  // side of the part before leaving the reference off the crowded board.
  const clear=(u,v,w,h)=>!jumpers.some(({a,b})=>
   -u+w>=min(a.y,b.y)-.44&&-u-w<=max(a.y,b.y)+.44&&-v+h>=min(a.x,b.x)-.44&&-v-h<=max(a.x,b.x)+.44)
   &&!FenoliteCircuit.keepouts.some(([x,y,r,t])=>-u+w>=y&&-u-w<=t&&-v+h>=x&&-v-h<=r);
  const labels=[];
  function refAt(ref,u,v,s,d,h){
   for(const shift of [d,-d,d+.65,-d-.65]){
    const y=v-s*shift;
    const w=h*.31*ref.length;
    if(abs(y)>W/2-h||!clear(u,y,w,h*.49))continue;
    if(labels.some(l=>abs(l.u-u)<w+l.w&&abs(l.y-y)<(h+l.h)*.61))continue;
    labels.push({u,y,w,h});text(ref,u,y,h);break;
   }
  }
  for(const lip of [true,false]){
   labels.length=0;
   c.save();if(lip)c.translate(.04,.08);
   c.fillStyle=c.strokeStyle=lip?'#ffcc8759':'#2c170ce6';
   c.lineWidth=.36;
   // Two-colour silkscreen centred above the stereo VU legend.
   c.save();
   c.font='900 6.4px Arial, sans-serif';c.letterSpacing='-.48px';
   c.fillStyle=lip?'#2c170ce6':'#ecfffa';c.fillText('puts',-32,-67.2);
   c.fillStyle=lip?'#2c170ce6':'#81ffe0';c.fillText('puts',-32,-67.2+6.4*.9);
   c.restore();
   text('VU  ESTÉREO    ·    12 + 12',-32,-55.7,2.14);
   text('BARRA   /   PONTO',32,56.8,2.12);
   rule(16,60,48,60);
   text('PP   24     ·     REV  1',32,64.4,1.77);
   c.lineWidth=.18;
   for(const {x,y,s,threshold} of branches){
    c.beginPath();c.arc(-y,-x,3.24,0,2*PI);c.stroke();
    rule(-y-3.25*s,-x-1.1,-y-3.25*s,-x+1.1);
    if(s>0)text((threshold>0?'+':'')+threshold,0,-x,1.67);
   }
   for(const {x,y,s,ref,pins} of chips){
    frame(-y,-x,9.86,20.16);
    c.beginPath();c.arc(-y,-x+10.08*s,1.3,s>0?PI:0,s>0?2*PI:PI);c.stroke();
    refAt(ref,-y,-x,s,11.69,1.92);
    text('1',-pins[1].y,-pins[1].x+3.62*s,1.33);
   }
   for(const {kind,ref,x,y,a,b,s} of parts){
    if(kind==='resistor'||kind==='diode'){
     const d=kind==='diode';
     frame(-y,-x,d?5.34:7.13,d?2.55:2.86);
     if(d)rule(-y-1.54*s,-x-1.19,-y-1.54*s,-x+1.19);
     refAt(ref,-y,-x,s,2.29,1.33);
    }else if(kind==='100n')frame(-y,-x,6.7,2.33);
    else if(kind==='header')frame(-y,-x,abs(a.y-b.y)+3.06,3.15);
    else{
     const r=kind==='47u'?3.62:2.51;
     c.beginPath();c.arc(-y,-x,r,0,2*PI);c.stroke();
     text('+',-y+(r+.78)*s,-x,1.82);
    }
   }
   for(const {ch,input,shield,mode,s} of controllers){
    text('IN '+ch,-input.y+4*s,-input.x+3.24*s,1.84);
    text('–',-shield.y+2*s,-shield.x);
    text('B',-mode.a.y,-mode.x+2.81*s);text('P',-mode.b.y,-mode.x+2.81*s);
    text(ch,-4.2*s,48.55,3.6);
    rule(-14*s,-50*s,-51*s,-50*s);
   }
   text('dB',0,-47.4,1.6);
   text('+9',-4.2,67.5);text('0',0,67.5);text('−9',4.2,67.5);
   c.restore();
  }
  c.restore();
 }
 function art(raw,side){
  const panel=document.createElement('canvas');panel.width=side===2?2650:3200;panel.height=side===2?2700:3306;
  const c=panel.getContext('2d'),front=side===0,back=side===1;
  c.drawImage(raw,0,0,panel.width,panel.height);
  if(side===2)c.setTransform(25,0,0,-25,1325,1350);
  else c.setTransform(panel.width/W,0,0,-panel.height/H,panel.width/2,panel.height/2);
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
   c.fillStyle='#2a11099a';c.fillRect(-W/2,-H/2,W,H);
   for(const p of pads)shade(p.x,p.y,2.3,.65);
   // Screen-space projection is handled by the mesh. These unmirrored copper
   // paths occupy the physical XY coordinates of the same component holes.
   c.lineCap='round';c.lineJoin='round';
   for(const edge of [true,false])for(const {points,width} of traces){
    c.beginPath();c.moveTo(...points[0]);
    for(let j=1;j<points.length;j++){
     const [a,b]=points[j-1],[x,y]=points[j],n=Math.ceil(Math.hypot(x-a,y-b)*3.5);
     for(let i=1;i<=n;i++){
      const t=i/n,wobble=sin(t*PI)*(.024*sin(t*6.3+a)+noise()*.038);
      c.lineTo(a+(x-a)*t+wobble,b+(y-b)*t-wobble*.78);
     }
    }
    c.strokeStyle=edge?'#371908':'#cf834e';c.lineWidth=width+(edge?.11:0);c.stroke();
   }
   for(const p of pads){
    disc(p.x,p.y,1,'#703714');disc(p.x,p.y,.88,'#d98553');
   }
   c.globalCompositeOperation='multiply';c.globalAlpha=.6;
   c.drawImage(raw,-W/2,-H/2,W,H);c.globalCompositeOperation='source-over';c.globalAlpha=1;
   for(let i=0;i<4500;i++){
    c.fillStyle=noise()>0?'#fad6a633':'#260e003d';c.fillRect(noise()*W,noise()*H,.03+abs(noise())*.52,.032);
   }
   for(const p of pads)disc(p.x,p.y,.47,'#160c04');
   label('+9',power.x+3.26,power.y,1.78,'#261408',true);
   label('−9',negative.x+3.26,negative.y,1.78,'#261408',true);
  }else if(front){
   c.fillStyle='#45281841';c.fillRect(-W/2,-H/2,W,H);
   // Paper fibres and hairline scuffs stay fixed in the laminated surface.
   for(let i=0;i<17400;i++){
    const x=noise()*W,y=noise()*H,l=.12+abs(noise())*(i<36?19:1.98);
    c.strokeStyle=noise()>0?'#fbe4b21a':'#2b130913';c.lineWidth=.024+abs(noise())*.073;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+noise()*l*1.6);c.stroke();
   }
   engrave(c);
   castShadows(c);
   for(const p of pads){shade(p.x,p.y,1.1,.64);disc(p.x,p.y,.5,'#261304')}
   for(const {x,y} of branches){
    shade(x,y,4.02,.83);shade(x-.3,y-.32,3.23,.79);
   }
   for(const {x,y} of chips)for(let j=-8;j<=8;j+=2)shade(x+j-.12,y-.14,4.62,.57);
   for(const {kind,a,b} of parts){
    const r=kind==='47u'?4.7:kind==='resistor'||kind==='diode'?1.83:2.67;
    for(let i=0;i<5;i++)shade(a.x-.18,a.y+(b.y-a.y)*i/4-.17,r,.39);
   }
  }else{
   c.fillStyle='#17191c';c.fillRect(-53,-54,106,108);
   for(let i=0;i<1600;i++){c.fillStyle=noise()>0?'#ffffff08':'#0000001f';c.fillRect(noise()*106,-24,.025,48)}
   // The unused strip outside the fascia carries the laser mark on the PDIPs.
   c.save();c.setTransform(1,0,0,1,0,0);
   for(const [i,name] of ['LM339N','LM324N'].entries()){
    const dy=i*200;
    c.fillStyle='#202021';c.fillRect(0,dy,680,200);
    c.fillStyle='#bebcb0';c.font='bold 53px monospace';c.fillText(name,188,dy+94);
    c.font='32px monospace';c.fillText('N   8817   DC',184,dy+145);
   }
   // White-on-black masks for the curved electrolytic sleeves.
   c.fillStyle='#000';c.fillRect(800,0,1800,240);
   c.fillStyle='#fff';c.font='bold 66px monospace';c.textAlign='center';
   for(const [i,value] of ['47 µF','10 µF','1 µF'].entries()){
    c.fillText(value,1100+i*600,102);
    c.fillText('16 V',1100+i*600,182);
   }
   c.restore();
   for(const {x,y,i,k,threshold} of branches){
    shade(x-.25,y-.33,4.08,.88);
    disc(x,y,2.88,'#080908');disc(x+.04,y+.05,2.77,'#555356');disc(x,y,2.69,'#020201');
    const sign=k?-1:1;
    c.fillStyle=i>9?'#b9684c':i>6?'#ac8850':'#85827b';
    c.fillRect(x-.064,sign*8.42,(i===6?.22:.128),sign*(i===6?3.76:1.66));
    if(!k)label((threshold>0?'+':'')+threshold,x,0,1.58,i>=7?'#ffa674':'#f7efdb');
   }
   label('L',-47,4.2,2,'#e7dfcc');label('R',-47,-4.2,2,'#e7dfcc');
   label('dB',-47,0,1.2,'#dbd1be');
  }
  return panel;
 }

 // Indexed surfaces of revolution. Material 0 board, 1 tinned wire, 2 resistor,
 // 3 insulated lead, 4 LED package, 5 solder, 6 edge, 7 instrument face.
 function hardware(){
  // Write directly in the GPU layout. These capacities fit today's circuit,
  // but a new part or a finer profile must never truncate a triangle.
  let vertices=new Float32Array(220000*10),indices=new Uint32Array(1120000);
  let countV=0,countI=0,lean=0,bendY=0,bendD=1;
  const vertex=(p,n,mat,id=0,u=0,v=0)=>{
   const i=countV*10;
   if(i===vertices.length){
    const next=new Float32Array(i*2);next.set(vertices);vertices=next;
   }
   vertices[i]=lean?p[0]+lean*sin(PI*(p[1]-bendY)/bendD):p[0];
   vertices[i+1]=p[1];vertices[i+2]=p[2];
   vertices[i+3]=n[0];vertices[i+4]=n[1];vertices[i+5]=n[2];
   vertices[i+6]=mat;vertices[i+7]=id;vertices[i+8]=u;vertices[i+9]=v;
   return countV++;
  };
  const triangle=(a,b,c)=>{
   if(countI+3>indices.length){
    const next=new Uint32Array(indices.length*2);next.set(indices);indices=next;
   }
   indices[countI++]=a;indices[countI++]=b;indices[countI++]=c;
  };
  const quad=(a,b,c,d)=>{triangle(a,b,c);triangle(c,d,a)};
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
  // Tubes and turned parts append complete, adjacent rings in winding order.
  const circles=[];
  function circle(n){
   return circles[n]??=Array.from({length:n},(_,i)=>{
    const a=i*2*PI/n;
    return {a,c:cos(a),s:sin(a)};
   });
  }
  function joinRings(n){
   const start=countV-2*n;
   for(let i=0;i<n;i++){
    const u=start+i,v=start+(i+1)%n;
    quad(u,v,v+n,u+n);
   }
  }
  function turn(x,y,z,profile,mat,id,axis=2,N=24){
   const points=circle(N);
   for(let j=0;j<profile.length;j++){
    const [v,r]=profile[j],prev=profile[max(0,j-1)],next=profile[min(profile.length-1,j+1)];
    const dr=next[1]-prev[1],dv=next[0]-prev[0];
    for(let i=0;i<N;i++){
     const {a,c,s}=points[i];
     const rad=mat===5?r*(1+.075*sin(a*3+x)+.04*cos(5*a+y)):r;
     let dx=c*rad,dy=s*rad;
     if(mat===4){
      // Flat on the flange faces the cathode, away from the centre rail.
      const sign=id<12?1:-1;
      if(v<1.85&&dy*sign>2.49)dy=sign*2.49;
      dx+=.011*sin(id*5.21)*v;dy+=.012*cos(id*2.53)*v;
     }
     if(axis===0)vertex([x+v,y+dy,z+dx],[-dr,s*dv,c*dv],mat,id,v,r);
     else if(axis===1)vertex([x+dy,y+v,z+dx],[s*dv,-dr,c*dv],mat,id,v,r);
     else vertex([x+dx,y+dy,z+v],[c*dv,s*dv,-dr],mat,id,v,r);
    }
    if(j)joinRings(N);
   }
  }
  // Loft a round rim into a pressed recess. Each sector follows one arm of
  // the drive or vent. Profiles give height, radius, occlusion, and optional
  // half-width of the arm. Occlusion uses the "along" varying on these parts.
  function stamp(x,y,z,mat,id,rotation,arms,profile){
   const screw=mat===16,half=PI/arms;
   // Outline from the tip of one arm to the bisector between two arms.
   function outline(length,w){
    const neck=w/Math.tan(half);
    return screw?
     [[length,0],[length,.31*w],[length,.61*w],[length-.038,.86*w],[length-.10,w],
      [length*.77,w],[length*.61,w*1.04],[length*.55,w*1.06],[length*.5,w*1.1],
      [neck*1.96,w*1.15],[neck*1.84,w*1.19],[neck*1.64,w*1.31],[neck*1.48,w*1.48]]:
     [[length,0],[length-.13*w,.61*w],[length-.52*w,.94*w],[length-w,w],
      [length*.67,w],[length*.4,w],[length*.24,w],
      ...Array.from({length:10},(_,j)=>[neck+w*(1-j/10)**2*2,w]),[neck,w]];
   }
   const lip=profile.find(p=>p[3]),ref=outline(lip[1],lip[3]);
   const rings=profile.map(([height,r,ao,w])=>{
    const edge=w?outline(r,w):null,ring=[];
    for(let arm=0;arm<arms;arm++)for(const side of [1,-1]){
     const a=rotation+(arm+(side<0?1:0))*2*half;
     for(let j=0;j<ref.length-1;j++){
      const i=side>0?j:ref.length-1-j;
      const t=Math.atan2(ref[i][1],ref[i][0]);
      const [u,v]=edge?edge[i]:[r*cos(t),r*sin(t)];
      const dz=screw&&w ? .045*(r*r-u*u-v*v):0;
      ring.push([u*cos(a)-side*v*sin(a),u*sin(a)+side*v*cos(a),z+height+dz,ao]);
     }
    }
    return ring;
   });
   // Average unit tangents so the very small bevels survive next to wide flats.
   const unit=(a,b)=>{
    const u=a[0]-b[0],v=a[1]-b[1],w=a[2]-b[2],d=Math.hypot(u,v,w)||1;
    return [u/d,v/d,w/d];
   };
   const tangent=(a,b,c)=>{
    const u=unit(b,a),v=unit(c,b);
    return [u[0]+v[0],u[1]+v[1],u[2]+v[2]];
   };
   const base=countV,count=rings[0].length;
   rings.forEach((ring,j)=>ring.forEach((p,i)=>{
    const [a,b,c]=tangent(ring[(i+count-1)%count],p,ring[(i+1)%count]);
    const [d,e,f]=tangent(rings[j-1]?.[i]??p,p,rings[j+1]?.[i]??p);
    // Keep the stamped sheet flat up to the lip. Interpolating the bevel
    // normal across the entire sector would give the lid a faceted highlight.
    const n=!screw&&profile[j]===lip?[0,0,1]:[b*f-c*e,c*d-a*f,a*e-b*d];
    const k=vertex([x+p[0],y+p[1],p[2]],n,mat,id,p[3]);
    const next=base+j*count+(i+1)%count;
    if(j)quad(k-count,next-count,next,k);
   }));
   const floor=rings.at(-1)[0],start=countV-count;
   const center=vertex([x,y,floor[2]],[0,0,1],mat,id,floor[3]);
   for(let i=0;i<count;i++)triangle(start+i,start+(i+1)%count,center);
  }
  function capacitorLid(x,y,z,r,id){
   const big=id<2,w=big ? .115:.089,l=r*.77;
   // The aluminium crimp sits just below the rolled end of the sleeve.
   stamp(x,y,z,13,id,[.71,.92,.21,-.38,.55,-.08][id],big?4:3,[
    [-.13,r+.13,.33],[.005,r+.075,.72],[.044,r,.93],[.044,r-.045,1],
    [.008,r-.098,.81],[0,r-.145,.96],[0,r-.21,1],
    [0,l,1,w],[-.008,l-.016,1,w*.83],[-.081,l-.085,.55,w*.32],
    [-.095,l-.11,.39,w*.18],[-.095,l-.12,.42,w*.12]
   ]);
  }
  function tube(path,r,mat=1,id=0,N=10){
   const points=circle(N);
   const side=abs(path.at(-1)[0]-path[0][0])>abs(path.at(-1)[1]-path[0][1])?[0,1,0]:[1,0,0];
   for(let j=0;j<path.length;j++){
    const p=path[j],q=path[min(path.length-1,j+1)],b=path[max(0,j-1)];
    let [x,y,z]=q.map((v,k)=>v-b[k]);
    const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;
    const radius=mat===3&&j===0?r*.68:r;
    const cross=([i,h,k])=>[y*k-z*h,z*i-x*k,x*h-y*i];
    let e=cross(side);const len=Math.hypot(...e);e=e.map(v=>v/len);const f=cross(e);
    for(let i=0;i<N;i++){
     const {c,s}=points[i];
     const nx=e[0]*c+f[0]*s,ny=e[1]*c+f[1]*s,nz=e[2]*c+f[2]*s;
     vertex([p[0]+nx*radius,p[1]+ny*radius,p[2]+nz*radius],[nx,ny,nz],mat,id);
    }
    if(j)joinRings(N);
   }
  }
  function joint(p,n){
   const h=.96+.23*sin(n*3.46);
   turn(p.x,p.y,-1.6,[[-h-.22,0],[-h-.22,.225],[-h,.25],[-h*.69,.36],[-.33,.58],[-.13,.85],[-.03,.875],[.01,.83]],5,n,2,20);
  }
  // Tapered moulding with a small bevel along the lid, above the lead frame.
  function dip(x,y,id){
   const ring=(z,w,h)=>{
    const a=w/2,b=h/2,d=.24;
    return [[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]]
     .map(([u,v])=>[x+u,y+v,z]);
   };
   let prev=ring(.8,18.79,5.95);
   for(const next of [ring(2.27,19.32,6.48),ring(2.5,19.32,6.48),ring(4.09,18.95,6.08),ring(4.38,18.45,5.53)]){
    for(let j=0;j<8;j++){
     const i=(j+1)%8,a=prev[j],b=prev[i],d=next[j];
     const dx=b[0]-a[0],dy=b[1]-a[1],dz=d[2]-a[2];
     const n=[dy*dz,-dx*dz,dx*(d[1]-a[1])-dy*(d[0]-a[0])];
     quad(...[a,b,next[i],d].map(v=>vertex(v,n,8,id)));
    }
    prev=next;
   }
   const lid=prev.map(v=>vertex(v,[0,0,1],9,id));
   for(let i=1;i<7;i++)triangle(lid[0],lid[i],lid[i+1]);
  }
  const resistor=[[-3.13,.21],[-3.08,.79],[-2.91,1.03],[-2.6,1.15],[-2.15,1.16],[-1.4,1.04],[1.4,1.04],[2.15,1.16],[2.6,1.15],[2.91,1.03],[3.08,.79],[3.13,.21]];
  box(0,0,-.8,W,H,1.6,0);
  // Unplated corner holes, away from the supply rails.
  for(const [x,y] of holes){
   turn(x,y,0,[[-1.6,1.88],[-1.43,1.6],[-.17,1.6],[0,1.88]],6,0,2,32);
  }
  const solderStart=countI;
  pads.forEach(joint);
  const solderEnd=countI;
  function cable(p,dx,dy,id){
   const {x,y}=p;
   // Expose the tinned bend where insulation ends at each input.
   turn(x,y,0,[[.01,.76],[.13,.61],[.21,.34]],1,0,2,16);
   // Equal bend radius and parallel straight runs from the actual pads.
   const path=[[x,y,-2.31]];
   for(let i=0;i<=8;i++){
    const a=i*PI/16,d=1.35*(1-cos(a));
    path.push([x+d*dx,y+d*dy,.91+1.35*sin(a)]);
   }
   for(const [d,z] of [[5,2.26],[10,2.12],[18,1.24],[27,-.15],[37,-1.24],[49,-1.7]])
    path.push([x+d*dx,y+d*dy,z]);
   tube(path.slice(0,10),.33,1,0,14);
   tube(path.slice(6),.76,3,id,20);
  }
  cable(power,-1,0,2);cable(ground,-1,0,3);cable(negative,-1,0,4);
  for(const {input,shield,s,k} of controllers){
   cable(input,0,s,k);cable(shield,0,s,3);
  }
  for(const {x,y,s,id,pins} of chips){
   for(const p of pins.slice(1)){
    const side=Math.sign(p.y-y);
    box(p.x,p.y,-.35,.49,.29,3.63,1);
    box(p.x,p.y,1.87,1.19,.29,.96,1);
    box(p.x,p.y-.5*side,2.36,1.19,1.17,.23,1);
   }
   dip(x,y,id);
   turn(x-7.66*s,y-1.6*s,4.386,[[0,.65],[.045,.52],[.05,0]],8,id,2,24);
  }
  for(const [j,item] of parts.entries()){
   const {kind,x,y,a,b,s,value,middle}=item;
   if(kind==='header'){
    for(const p of middle?[a,middle,b]:[a,b]){
     box(x,p.y,1.32,2.46,2.46,2.15,20);
     box(x,p.y,2.44,2.21,2.22,.17,20);
     box(x,p.y,2.38,.58,.58,9.2,21);
    }
    // Three-pin selector moves one pitch. In bar mode the two-pin links
    // are removed in the vertex shader, leaving both contacts exposed.
    const cy=middle?y-s*1.27:y,selector=middle?s:0;
    box(x,cy,4.85,2.42,4.96,4.62,18,selector);
    for(const d of [-1,1]){
     box(x,cy+d*1.27,7.18,1.24,1.41,.08,19,selector);
     box(x+d*1.19,cy,6.75,.17,4.9,.36,18,selector);
    }
    continue;
   }
   if(kind==='resistor'||kind==='diode'){
    const diode=kind==='diode',z=(diode?1.18:1.43)+.104*sin(j*5.1);
    const d=abs(a.y-b.y)/2,off=.14*sin(j*11.71);
    // Bend in double precision, before the one and only conversion to float.
    bendY=y;bendD=d;lean=.16*sin(j*2.38);
    tube([[x,y-d,-2.28],[x,y-d,z-.5],[x,y-d+.14,z-.14],[x,y-d+.52,z],
     [x,y+d-.52,z],[x,y+d-.14,z-.14],[x,y+d,z-.5],[x,y+d,-2.28]],.234,1,0,10);
    if(diode){
     turn(x,y+off,z,[[-2.05,.27],[-2.02,.68],[-1.79,.92],[-1.43,.94],[1.46,.94],[1.82,.91],[2.01,.71],[2.05,.27]],17,s,1,20);
    }else{
     // Three significant digits, multiplier and brown tolerance band.
     const exp=Math.floor(Math.log10(value))-2;
     turn(x,y+off,z,resistor,2,Math.round(value/10**exp)*10+exp,1,20);
    }
    lean=0;
    continue;
   }
   for(const p of [a,b])box(x,p.y,-.32,.44,.44,3.98,1);
   if(kind==='100n'){
    // A dipped radial ceramic disc stands on two bent leads.
    for(const p of [a,b])tube([[x,p.y,1.3],[x,p.y,1.95],[x,y+(p.y-y)*.65,2.91]],.28,10);
    turn(x,y,3.79,[[-.89,.03],[-.85,1.96],[-.64,2.55],[-.32,2.78],[.32,2.78],[.64,2.55],[.85,1.96],[.89,.03]],10,0,0,32);
   }else{
    const id=cans.indexOf(item);
    if(kind==='47u'){
     turn(x,y,0,[[.27,.1],[.27,3.04],[.46,3.22],[1.19,3.22],[1.45,3.11],[1.65,3.06],[1.89,3.22],[10.52,3.22],[10.71,3.17],[10.86,3.04],[10.94,2.91],[10.98,2.76],[10.98,2.64],[10.953,2.61],[10.79,2.60]],12,id,2,80);
     capacitorLid(x,y,10.86,2.56,id);
    }else{
     turn(x,y,0,[[.3,.05],[.3,1.96],[.5,2.11],[1.1,2.11],[1.4,2.01],[1.7,2.11],[7.6,2.11],[7.78,2.067],[7.91,1.98],[7.982,1.85],[8.01,1.73],[8.01,1.66],[7.986,1.632],[7.844,1.624]],12,id,2,64);
     capacitorLid(x,y,7.9,1.59,id);
    }
   }
  }
  for(const b of branches)for(const p of [b.a,b.c])box(p.x,p.y,.68,.49,.49,5.7,1);
  for(const {a,b} of jumpers){
   const dx=b.x-a.x,dy=b.y-a.y,t=.48/Math.hypot(dx,dy);
   tube([[a.x,a.y,-2.26],[a.x,a.y,.42],[a.x+t*dx,a.y+t*dy,.82],
    [b.x-t*dx,b.y-t*dy,.82],[b.x,b.y,.42],[b.x,b.y,-2.26]],.257,1,0,10);
  }
  for(const row of buses)tube(row.map(p=>[p.x,p.y,.47]),.31,1,0,12);
  // Draw the entire mounting assembly separately, after all opaque parts.
  const sleeves=countI;
  for(const [x,y] of holes)
   turn(x,y,0,[[-7.8,0],[-7.8,2.45],[-1.68,2.45],[-1.68,1.46]],15,1,2,40);
  for(const [x,y] of holes){
   // M3 shank, standoff, washer and domed cross-head screw.
   turn(x,y,0,[[-1.67,0],[-1.67,1.46],[.1,1.46]],15,0,2,40);
   turn(x,y,0,[[.012,1.62],[.012,3.38],[.042,3.47],[.103,3.5],[.38,3.5],[.435,3.47],[.46,3.39],[.46,3.31],[.46,1.59],[.39,1.55],[.04,1.55]],15,0,2,80);
   const index=(x>0?2:0)+(y>0?1:0);
   // Rounded pan head, flared Phillips socket, tapered flanks and driver stop.
   stamp(x,y,0,16,index,[.28,-.42,1.23,.64][index],4,[
    [.46,2.52,.36],[.49,2.68,.6],[.56,2.77,.87],[.68,2.8,.95],
    [1.35,2.76,1],[1.51,2.72,1],[1.66,2.62,1],[1.8,2.44,1],
    [1.96,2.13,1],[2.052,1.9,1],[2.09,1.78,1,.406],
    [2.087,1.704,.98,.36],[2.044,1.655,.87,.328],
    [1.94,1.59,.73,.303],[1.28,1.12,.46,.226],
    [.99,.85,.31,.175],[.91,.74,.24,.15],[.89,.68,.21,.135]
   ]);
  }
  const backdrop=countI;
  for(const [x,y] of [[-750,-750],[750,-750],[750,750],[-750,750]])vertex([x,y,0],[0,0,1],14);
  const end=countV;
  quad(end-4,end-3,end-2,end-1);
  const base=countI;
  box(0,0,1.72,106,48,.42,7);
  const face=countI-base;
  for(const {x,y,id} of branches){
   const profile=[[.84,.01],[.84,2.86],[.93,2.9],[1.7,2.9],[1.77,2.53],[1.86,2.5],[6.65,2.5]];
   for(let i=1;i<=18;i++){
    const a=i*PI/36;profile.push([6.65+2.5*sin(a),2.5*cos(a)]);
   }
   turn(x,y,0,profile,4,id,2,64);
  }
  return {vertices:vertices.subarray(0,countV*10),indices:indices.subarray(0,countI),
   base,face,sleeves,backdrop,solderStart,solderEnd};
 }
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 xyz;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec4 info;
 uniform vec3 right,up,eye,forward;
 uniform vec2 focal;
 uniform bool dotMode;
 out vec3 p,n;
 flat out int mat,id;
 out float along;
 void main(){
  p=xyz;n=normalize(normal);mat=int(info.x);id=int(info.y);along=info.z;
  if(mat==18||mat==19){
   if(id==0&&!dotMode){gl_Position=vec4(2.,2.,2.,1.);return;}
   if(dotMode)p.y+=float(id)*2.54;
  }
  if(mat==14)p.z=forward.z>0.?-7.8:112.;
  vec3 d=p-eye;
  float z=-dot(forward,d);
  // Infinite far plane. The full board can be over 500 mm away on tall screens.
  gl_Position=vec4(vec2(dot(right,d),dot(up,d))*focal,z-1.,z);
 }`;
 const fs=`#version 300 es
 precision highp float;
 precision highp int;
 in vec3 p,n;
 flat in int mat,id;
 in float along;
 out vec4 frag;
 uniform sampler2D glass,front,rear,face;
 uniform vec3 eye,forward;
 uniform int mask;
 uniform float bloom;
 uniform float dark;
 vec3 roomBlack(){return mix(vec3(.023,.023,.025),vec3(.002,.003,.007),dark);}
 uniform vec3 spill;
 const vec3 chipPos[8]=vec3[8](${centers(chips)});
 const vec3 canPos[6]=vec3[6](${centers(cans)});
 const vec2 board=vec2(${W/2},${H/2});
 const vec2 mount=vec2(${abs(holes[0][0])},${abs(holes[0][1])});
 vec3 bandColour(int i){
  const vec3 bands[10]=vec3[10](vec3(.049),vec3(.275,.106,.044),vec3(.77,.078,.04),
   vec3(.97,.321,.044),vec3(.94,.72,.047),vec3(.049,.39,.19),vec3(.064,.23,.52),
   vec3(.45,.134,.49),vec3(.455),vec3(.89,.883,.84));
  return bands[i];
 }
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
  float atlasBlend=1.-smoothstep(.145,.30,length(st+vec2(.475,.455)));
  vec2 alt=vec2(-st.x,st.y);
  image=mix(image,texture(glass,(rect.xy+alt*rect.zw)/vec2(1536,1024)).rgb,atlasBlend);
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
  side*=1.-.78*dark;
  if(on)side+=color*(.10+.29*edge+.36*bright+.12*cup-.10*lead);
  else image*=1.-.8*dark;
  side*=.65+.35*smoothstep(.86,1.12,p.z);
  side+=(1.-.88*dark)*vec3(.28,.29,.28)*pow(max(0.,dot(R,normalize(vec3(-.75,.6,-.21)))),24.);
  // Grazing reflections of the workshop along the resin barrel.
  float windowLight=pow(max(0.,dot(R,normalize(vec3(.52,.24,-.82)))),12.);
  side+=(1.-.88*dark)*vec3(.18,.21,.23)*windowLight*(.7+.24*sin(z*2.7));
  side*=.82+.18*smoothstep(-4.94,-3.7,z);
  side+=(1.-.82*dark)*color*.15*exp(-abs(z+4.71)*9.);
  // Long reflections follow the cylindrical wall before it rolls into the dome.
  float axial=dot(normalize(R.xy+vec2(.0001)),normalize(vec2(.59,.51)));
  float edgeLight=pow(max(0.,axial),36.)+.47*pow(max(0.,-axial),65.);
  side+=(1.-.88*dark)*vec3(.23,.236,.24)*edgeLight*line(p.z,1.84,6.66);
  side=mix(side,side*(.58+.46*facing),.69);
  side*=1.-.23*line(p.z,1.66,1.92);
  float wall=1.-smoothstep(-.74,1.12,z);
  vec3 base=mix(image*(.965+.035*jitter),side,wall);
  if(on)base+=color*(.042+.245*exp(-r*r*4.))*bloom*(1.-wall);
  // Keep the sides translucent under grazing light, with a darker lip at the base.
  base*=1.-.13*wall*(1.-smoothstep(.9,4.8,p.z));
  // Trace a refracted view ray inside the clear package. Neighbouring
  // emitters illuminate the resin and stamped cup, never the die itself.
  if(mask!=0){
   vec3 inside=q+ray*clamp((-1.46-q.z)/min(-.1,ray.z),0.,4.6);
   vec2 bowl=inside.xy-vec2(0.,.36*sy);
   float radius=length(bowl);
   float lip=exp(-46.*(radius-.91)*(radius-.91));
   float cupFace=1.-smoothstep(.74,1.05,radius);
   vec3 incoming=vec3(0.);
   for(int k=0;k<2;k++)for(int j=-2;j<=2;j++){
    int src=12*k+i+j;
    if(i+j<0||i+j>11||src==id||!activeLED(src))continue;
    vec2 d=center(src)-center(id);
    float dist2=dot(d,d);
    vec2 dir=d*inversesqrt(dist2);
    float alongRay=dot(inside.xy,dir);
    float path=max(0.,sqrt(max(0.,6.25-dot(inside.xy,inside.xy)+alongRay*alongRay))-alongRay);
    vec3 transmission=exp(-path*(.16+.36*(1.-color)));
    float entry=max(0.,dot(N.xy,dir));
    float focus=max(0.,-dot(bowl,dir));
    float metal=lip*(.22+.78*focus)+cupFace*(.16+.52*focus)+.21*lead;
    float scatter=(.27+.65*entry*entry+.23*fres)*(1.-.6*lead);
    incoming+=tint(src%12)*transmission*(scatter+metal)*pow(58./dist2,1.6);
   }
   incoming*=mix(.28,.63,dark)*(on ? .19 : 1.)*smoothstep(.85,3.,p.z);
   base+=(1.-min(base,vec3(1.)))*(1.-exp(-incoming));
  }
  vec3 emission=base;
  // Softbox reflected in the hemispherical epoxy, split by a narrow mullion.
  vec3 axis=normalize(vec3(.64,.62,.68)+.038*vec3(local,jitter));
  vec3 h=normalize(cross(axis,vec3(.32,1.,0)));
  vec2 delta=vec2(dot(R,h),dot(R,cross(h,axis)));
  float spot=(1.-smoothstep(.097,.174,abs(delta.x)))*(1.-smoothstep(.215,.30,abs(delta.y)))*
   smoothstep(.87,.92,dot(axis,R))*smoothstep(.004,.026,abs(delta.y-.098));
  base=mix(base,vec3(1.,.975,.94),spot*(.69+.1*facing));
  float soft=pow(max(0.,dot(R,axis)),14.);
  base+=soft*vec3(.128,.119,.111)*(1.-spot);
  float glancing=pow(max(0.,dot(R,normalize(vec3(.11,-.97,.31)))),65.);
  base+=vec3(.26,.34,.41)*glancing;
  base+=vec3(.26,.32,.4)*pow(max(0.,dot(R,normalize(vec3(.8,-.3,-.55)))),36.);
  base+=fres*(.10+.06*N.y)*vec3(.9,1.,1.);
  return mix(base,emission,.92*dark);
 }
 // Upper left window, cooler strip to the right and warm return from the
 // substrate. +X points up the instrument. Reverse the window for the rear.
 float wallOpacity(){return smoothstep(.12,.84,forward.z);}
 vec3 workbench(float grain){
  vec2 drop=vec2(-3.66,-3.16);
  vec2 delta=abs(p.xy-drop)-board;
  float edge=length(max(delta,vec2(0.)))+min(0.,max(delta.x,delta.y));
  float shade=smoothstep(-3.,5.,edge);
  vec2 uv=(p.xy-vec2(37.,42.))*.010;
  float pool=.22+.78*exp(-dot(uv,uv)*.72);
  float tooth=hash(floor(p.xy*6.))-.5;
  return (1.-.89*dark)*vec3(.11,.115,.125)*pool*(.24+.76*shade)*(1.+.12*tooth+.09*grain);
 }
 float distanceFade(){
  return 1.-smoothstep(0.,34.,max(abs(p.x)-board.x,abs(p.y)-board.y));
 }
 // Broad reflections in brushed zinc and satin aluminium. Keep the machining
 // marks in part coordinates and attenuate them below one pixel.
 vec3 stampedMetal(vec2 q,vec3 R,float direct,float footprint,float grain){
  float r=length(q);
  float detail=1.-smoothstep(.012,.065,footprint);
  float tool=sin(94.*r+.35*sin(20.*r))*.017+sin(134.*r)*.009;
  float brush=hash(vec2(floor(q.x*39.+q.y*8.),floor(q.y*4.)))-.5;
  vec3 key=normalize(vec3(.52,.43,.83));
  float window=pow(max(0.,dot(key,R)),6.);
  float sky=smoothstep(-.64,.34,R.x-.28*R.y);
  float bar=exp(-25.*pow(abs(dot(R,vec3(.16,.95,.23))),2.));
  float fill=exp(-13.*pow(abs(R.y+.82),2.));
  if(mat==13){
   // A broad strip reflected across the gently crowned sheet. The sleeve
   // lip occludes the last fraction of a millimetre around the crimp.
   vec2 sheet=q/(id<2?2.56:1.59);
   float band=dot(R.xy,vec2(.72,-.58))+.29*dot(sheet,vec2(.78,-.63));
   float glint=pow(max(0.,dot(R,key)),2.);
   vec3 satin=vec3(.39,.398,.404)+vec3(.18,.18,.166)*direct;
   satin+=vec3(.23,.214,.186)*glint+vec3(.09,.098,.12)*fill-.092*bar+.056*sky;
   satin+=detail*(.055*brush+.57*tool)+.046*grain;
   satin+=vec3(.106,.11,.118)*exp(-17.*pow(abs(band-.21),2.));
   satin-=.12*exp(-11.*pow(abs(band+.25),2.));
   float edge=smoothstep(.87,1.,length(sheet));
   return satin*along*(1.-.14*edge);
  }
  vec3 steel=vec3(.135,.14,.148)+vec3(.19,.183,.163)*direct;
  steel+=vec3(.21,.22,.235)*sky+vec3(.48,.46,.42)*window;
  steel+=vec3(.325,.354,.405)*fill-.145*bar;
  steel+=vec3(.21,.154,.096)*smoothstep(.25,.94,-R.z);
  // The washer sits in the shadow of the head.
  if(mat==15){
   float shade=id==1 ? .76:mix(.42,.96,smoothstep(2.68,3.19,r));
   return shade*(steel+detail*tool+grain*.059);
  }
  float a=float(id)*1.73+.58;
  vec2 uv=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
  float scratch=hash(vec2(floor(uv.y*32.+uv.x*2.),floor(uv.x*1.9)))-.5;
  float wear=exp(-2.*abs(r-1.39));
  steel+=detail*(tool*.45+.047*brush+.127*scratch*wear)+grain*.077;
  return steel*along;
 }
 // Ray from the laminate to a finite LED die. The first row of axial
 // resistors casts the strongest shadows. Closest approach in XZ gives
 // the cylinder hit, with a soft cutoff at the rounded ends in Y.
 float resistorVisibility(vec3 ray){
  float x=7.62*(clamp(round(p.x/7.62+5.5),0.,11.)-5.5);
  vec2 axis=vec2(x-p.x,1.43-p.z);
  float t=clamp(dot(axis,ray.xz)/max(.001,dot(ray.xz,ray.xz)),0.,1.);
  vec2 d=axis-t*ray.xz;
  float end=max(0.,abs(abs(p.y+t*ray.y)-15.24)-2.44);
  float penumbra=.19+1.8*t;
  return smoothstep(1.12-penumbra,1.12+penumbra,sqrt(dot(d,d)+end*end));
 }
 vec3 distantLight(vec2 point){
  vec2 uv=point/137.;
  return smoothstep(.12,.88,-forward.z)*exp(-dot(uv,uv)*1.28)*(vec3(.012,.013,.016)*(1.-.89*dark)+spill*(1.+.45*dark));
 }
 void main(){
  vec3 V=normalize(eye-p),N=normalize(n);
  float side=2.*smoothstep(-.28,.28,forward.z)-1.;
  vec3 L=normalize(vec3(.59,.51*side,side));
  vec3 R=reflect(-V,N);
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float grain=(hash(floor((p.xy+p.z*vec2(.31,.13))*38.))-.5)*(1.-smoothstep(.012,.064,footprint));
  if(mat==14){
   vec3 bg=roomBlack();
   if(forward.z>0.)bg=mix(bg,workbench(grain)*distanceFade(),wallOpacity()*(1.-smoothstep(105.,240.,length(p.xy))));
   else{
    // Distant diffuse reflection, without a second board-shaped shadow.
    bg+=distantLight(p.xy);
   }
   frag=vec4(bg,1.);return;
  }
  float direct=max(dot(N,L),0.);
  float rim=max(0.,dot(N,normalize(vec3(.12,-.94*side,.32*side))));
  float diffuse=.355+.69*direct+.167*rim;
  // Broad illumination varies over the actual surface, independently of zoom.
  vec2 field=(p.xy-vec2(35.,31.*side))/94.;
  float key=exp(-dot(field,field)*.93);
  vec3 light=mix(vec3(.83,.845,.86),vec3(1.08,1.066,1.04),key);
  float glint=pow(max(0.,dot(R,L)),13.);
  float strip=pow(max(0.,dot(R,normalize(vec3(.13,-.93*side,.43*side)))),28.);
  vec3 rgb;
  if(mat==4)rgb=packageColor(N,V);
  else if(mat==0||mat==7){
   float hole=length(abs(p.xy)-mount);
   if(mat==0&&hole<1.86)discard;
   vec2 uv=.5+vec2(p.x,-p.y)/(mat==7?vec2(106.,108.):2.*board);
   rgb=mat==7?texture(face,uv).rgb:N.z>0.?texture(front,uv).rgb:texture(rear,uv).rgb;
   float metal=smoothstep(.39,.68,rgb.r);
   if(N.z<0.&&mat==0){
    // Rolled copper catches a wide reflection that moves across the tracks.
    float streak=(hash(floor(p.xy*vec2(32.,1.4)))-.5)*(1.-smoothstep(.02,.075,footprint));
    float band=exp(-8.*pow(abs(R.x+.26*R.y-.11+.017*streak),2.));
    rgb*=mix(.68,.91+grain*.12+streak*.09,metal);
    rgb+=metal*band*vec3(.285,.198,.112)*(.84+.16*streak);
    rgb+=metal*glint*vec3(.26,.208,.164);
   }else if(mat==0){
    vec2 screw=p.xy-sign(p.xy)*mount;
    float shadow=.72*(1.-smoothstep(0.,5.4,length(screw+vec2(.8,.7))));
    shadow+=.78*(1.-shadow)*(1.-smoothstep(0.,4.1,hole));
    rgb*=1.-shadow*wallOpacity();
    float sheen=pow(max(0.,dot(R,normalize(vec3(.21,.38,.94)))),11.);
    float luminance=dot(rgb,vec3(.299,.587,.114));
    rgb=mix(vec3(luminance),rgb,.68)*vec3(.989,1.014,1.027)+vec3(.061,.057,.052)*sheen*(.48+rgb.r);
    float edge=min(board.x-abs(p.x),board.y-abs(p.y));
    rgb*=.67+.33*smoothstep(.0,.68,edge+.22*grain);
    rgb+=vec3(.12,.072,.035)*line(edge,.19,.3);
   }else{
    float brush=hash(vec2(floor(p.x*24.),floor(p.y*.21)))-.5;
    rgb*=.85+.22*brush*(1.-smoothstep(.025,.09,footprint));
    rgb+=vec3(.058,.067,.082)*exp(-6.*pow(abs(R.x-.26+R.y*.18),2.));
    float edge=min(53.-abs(p.x),24.-abs(p.y));
    rgb+=vec3(.21,.215,.225)*line(edge,.31,.47);
    rgb*=.68+.32*smoothstep(0.,.29,edge);
   }
   if(mat==0)rgb+=vec3(.14,.089,.041)*(1.-smoothstep(1.9,2.42+grain*.34,hole));
   rgb+=grain*.019;
  }else if(mat==6){
   rgb=vec3(.27,.135,.057)*(.62+.3*grain+.06*sin(p.z*28.));
  }else if(mat==8||mat==9){
   vec2 q=(p.xy-chipPos[id].xy)*chipPos[id].z;
   float edge=smoothstep(9.,9.64,abs(q.x))+smoothstep(2.66,3.2,abs(q.y));
   float nick=1.-smoothstep(.75,1.14,length(q+vec2(9.36,0.)));
   rgb=vec3(.11,.118,.121)*diffuse;
   if(mat==9&&N.z>.5){
    vec2 uv=(vec2(.5+q.x/19.34,.5-q.y/6.17)*vec2(680.,200.)+vec2(0.,id%4==3?200.:0.))/vec2(2650.,2700.);
    rgb=texture(face,uv).rgb*diffuse;
   }
   rgb+=grain*.043+edge*.022+.07*glint+.13*strip;
   rgb+=vec3(.055,.065,.08)*rim;
   rgb*=.74+.26*smoothstep(.62,2.42,p.z);
   rgb*=1.-.76*nick;
   if(p.z>4.39)rgb*=.38;
  }else if(mat==10){
   rgb=vec3(.77,.335,.084)*diffuse+.22*glint+.19*strip+grain*.037;
  }else if(mat==12||mat==13){
   vec2 q=(p.xy-canPos[id].xy)*canPos[id].z;
   if(mat==13){
    rgb=stampedMetal(q,R,direct,footprint,grain);
   }else{
    vec2 radial=normalize(q);
    float neg=radial.y;
    float stripe=smoothstep(.77,.81,neg);
    rgb=mix(vec3(.04,.117,.222),vec3(.75,.799,.79),stripe)*diffuse;
    if(neg>.9&&p.z<(id<2?10.52:7.6)&&fract(p.z*.35)<.12)rgb*=.25;
    rgb+=vec3(.37,.38,.39)*glint+vec3(.21,.256,.32)*strip;
    vec2 u=radial;
    float around=atan(u.x,-u.y)/3.141593;
    float height=(p.z-1.9)/(id<2?8.5:5.6);
    vec2 printUV=vec2(fract(around*1.55+.5),clamp(1.-height,0.,1.));
    vec2 corner=vec2(800.+600.*float(id/2),0.);
    float ink=texture(face,(corner+printUV*vec2(600.,240.))/vec2(2650.,2700.)).r;
    rgb=mix(rgb,vec3(.81,.82,.79)*diffuse,ink*(1.-stripe)*.88*line(height,.01,.99));
    rgb+=vec3(.078,.098,.128)*pow(max(0.,dot(normalize(R.xy+vec2(.0001)),vec2(.8,.6))),16.);
    rgb*=.57+.43*smoothstep(.15,3.2,p.z);
   }
  }else if(mat==2){
   // Five-band 1% metal film, value encoded in the immutable mesh.
   float pos=along+.037*sin(float(id)*.13+p.x*2.4+p.z*2.);
   rgb=vec3(.677,.532,.364);
   rgb=mix(rgb,bandColour(id/1000),line(pos,-2.37,-1.9));
   rgb=mix(rgb,bandColour(id/100%10),line(pos,-1.46,-1.0));
   rgb=mix(rgb,bandColour(id/10%10),line(pos,-.55,-.09));
   rgb=mix(rgb,bandColour(id%10),line(pos,.39,.85));
   rgb=mix(rgb,bandColour(1),line(pos,1.85,2.32));
   rgb*=.94+.036*sin(p.x*1.71+p.y*.07);
   rgb=rgb*diffuse+vec3(.245,.227,.19)*glint+vec3(.086,.097,.12)*strip+grain*.027;
  }else if(mat==17){
   // Glass DO-35. Refract the two axial contacts and small die under a
   // warm vitreous shell, then print the cathode band on the outer surface.
   float u=along*float(id),facing=abs(dot(N,V));
   float inner=u+.22*V.y*float(id)*(1.-facing);
   float metal=line(abs(inner),.35,2.01)*smoothstep(.69,.92,facing);
   rgb=mix(vec3(.53,.14,.027),vec3(.84,.55,.293),metal);
   rgb+=vec3(.21,.094,.05)*line(abs(inner),.66,1.62)*smoothstep(.78,.9,facing);
   rgb=mix(rgb,vec3(.23,.09,.045),line(inner,-.33,.21)*smoothstep(.71,.91,facing));
   rgb=mix(rgb,vec3(.077,.054,.049),line(u,1.04,1.61));
   float glassLine=pow(max(dot(R,normalize(vec3(.49,-V.y,.87))),0.),44.);
   rgb=rgb*(.42+.66*direct)+.32*glint+.36*glassLine+.28*strip+vec3(.19,.18,.15)*pow(1.-min(1.,facing),3.);
  }else if(mat==18||mat==20){
   rgb=(mat==20?vec3(.071,.064,.056):vec3(.14,.21,.22))*diffuse+.074*glint+.092*strip;
  }else if(mat==19){
   rgb=vec3(.044,.037,.023)*diffuse+.066*glint;
  }else if(mat==21){
   rgb=vec3(.734,.543,.278)*diffuse+.285*glint+.2*strip;
  }else if(mat==15||mat==16){
   vec2 q=p.xy-sign(p.xy)*mount;
   rgb=stampedMetal(q,R,direct,footprint,grain);
  }else if(mat==3){
   rgb=(id==4?vec3(.054,.186,.59):id==2?vec3(.69,.045,.019):id==3?vec3(.065,.068,.072):id==0?vec3(.78,.75,.64):vec3(.19,.32,.48))*diffuse;
   rgb+=.22*glint+.13*strip+.05*max(N.x,0.);
  }else{
   vec3 d=normalize(R+vec3(.035*grain,.024*sin(p.x*16.),.05*cos(p.y*11.))*(1.-smoothstep(.09,.31,footprint)));
   float shine=.24+.26*d.y+.29*abs(d.x)+.42*pow(max(0.,dot(d,L)),9.);
   shine+=.65*pow(max(0.,dot(d,normalize(vec3(.41,.75,-.55)))),18.);
   shine+=.36*smoothstep(.88,.98,abs(d.z))+.064*sin(9.*d.y);
   rgb=mix(vec3(.81,.85,.88),vec3(1.,.968,.89),direct)*max(.075,shine)+.044*grain;
   rgb+=.36*glint+vec3(.35,.41,.49)*strip;
   if(mat==5){
    vec3 tin=vec3(.53,.516,.475)*(.56+.35*direct)+vec3(.17,.18,.2)*strip+.16*glint;
    rgb=mix(tin,rgb,.37)*mix(.69,1.,smoothstep(1.57,2.08,-p.z));
   }else rgb=mix(rgb,vec3(.57,.53,.46)*diffuse,.24);
  }
  if(mat!=4){
   rgb*=light;
   // Amber return under leads and through the underside of raised components.
   if(p.z>0.&&mat!=7){
    float bounce=(1.-smoothstep(0.,4.,p.z))*(1.-max(N.z,0.));
    rgb=rgb*(1.-.28*bounce)+vec3(.084,.034,.012)*bounce;
   }
  }
  // Attenuate the workshop independently of the LED dies. Keep a low,
  // cool fill for the silhouette, the underside and the meter markings.
  vec3 surface=rgb;
  if(mat!=4){
   vec3 fill=mat==7?vec3(.32,.36,.44):vec3(.134,.17,.238);
   if(mat==7)fill+=.24*smoothstep(.22,.5,rgb.r);
   if(mat==0&&N.z<0.)fill*=1.48;
   rgb*=mix(vec3(1.),fill,dark);
  }
  if(p.z>=-.05&&mat!=4&&mat!=5&&mat!=6&&abs(p.y)<20.+dark*18.&&mask!=0&&bloom>0.){
   int nearId=int(clamp(round(p.x/7.62+5.5),0.,11.));
   int reach=dark>0.?2:1;
   for(int k=0;k<2;k++)for(int q=-reach;q<=reach;q++){
    int idx=nearId+q+12*k;
    if(nearId+q<0||nearId+q>11||!activeLED(idx))continue;
    vec3 delta=vec3(center(idx),6.8)-p;
    if(abs(q)>1&&abs(delta.y)>33.)continue;
    vec2 proj=delta.xy-V.xy*(delta.z/max(.48,V.z));
    float fall=abs(q)>1 ? 0. : mix(exp(-.036*dot(delta.xy,delta.xy)),exp(-.052*dot(proj,proj)),.48);
    float amount=.16;
    if(mat!=0&&mat!=7)amount*=.35+.85*max(dot(N,normalize(delta)),0.);
    vec3 energy=vec3(amount*fall);
    if(dark>0.){
     // Diffuse return stays fixed in board space, including below the
     // packages. Only the direct light is occluded, never the LED itself.
     float r2=dot(delta.xy,delta.xy);
     float spread=(1.-smoothstep(12.,19.05,abs(delta.x)))*(1.-smoothstep(25.,33.,abs(delta.y)));
     float diffusePool=exp(-.0036*r2);
     float directPool=exp(-.0052*r2);
     vec3 spill;
     if(mat==7){
      spill=vec3(.061*directPool);
     }else if(mat==0){
      float visible=abs(p.y)>8. ? resistorVisibility(delta):1.;
      spill=(.049*diffusePool+.104*directPool*visible)*(.34+1.38*surface);
     }else{
      vec3 dir=normalize(delta);
      float facing=max(dot(N,dir),0.);
      float highlight=pow(max(dot(R,dir),0.),12.);
      float wrap=.44+.56*max(-N.z,0.);
      spill=directPool*(.32*facing*(.17+surface)+.25*highlight)
           +.102*diffusePool*wrap*(.26+surface);
     }
     energy+=dark*spread*spill;
    }
    rgb+=tint(idx%12)*energy*bloom*(1.-rgb);
   }
  }
  if(mat==3){
   // Continue the background along the camera ray through each fading cable.
   vec3 bg=roomBlack();
   if(forward.z<-.12&&V.z<-.001)bg+=distantLight(p.xy+V.xy*((112.-p.z)/V.z));
   else if(V.z>.001){
    vec2 hit=p.xy+V.xy*((-7.8-p.z)/V.z);
    bg*=1.-wallOpacity()*(1.-smoothstep(105.,240.,length(hit)));
   }
   rgb=mix(bg,rgb,distanceFade());
  }
  frag=vec4(max(rgb,vec3(0.)),(mat==15||mat==16)?wallOpacity():1.);
 }`;
 // A hidden tab can suspend RAF indefinitely. Let an obsolete preparation
 // see the new revision and release its GL context even without a frame.
 function nextUpload(resume){
  const frame=requestAnimationFrame(advance);
  document.addEventListener('visibilitychange',advance);
  function advance(){
   cancelAnimationFrame(frame);
   document.removeEventListener('visibilitychange',advance);
   resume();
  }
 }
 function create(isCurrent){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true});
  if(!gl)throw Error('Fenolite requer WebGL 2');
  // Resolve this limit before uploads so the query never has to wait on a mip chain.
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');
  const anisotropy=ext&&Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  // Let the GPU process compilation while the CPU builds the circuit.
  gl.linkProgram(program);gl.flush();
  const {vertices,indices,...mesh}=hardware(),indexCount=indices.length;
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const errors=gl.getAttachedShaders(program).map(shader=>gl.getShaderInfoLog(shader)).filter(Boolean);
   throw Error(errors.join('\n')||gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  const loc=Object.fromEntries('right up forward eye focal dotMode mask bloom dark spill glass front rear face'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const ports=new Uint16Array(2),read=detector(ports);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(const [i,size,at] of [[0,3,0],[1,3,3],[2,4,6]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,at*4);
  }
  gl.enable(gl.DEPTH_TEST);
  let disposed=false,uploaded=false;
  assets??=Promise.all([load('led-5mm'),load('fenolite')]).catch(error=>{assets=null;throw error});
  const ready=assets.then(async ([atlas,raw])=>{
   if(disposed)return;
   // Give the previous scene a frame before the atlas and each large board.
   // The smaller stereo face fits beside the back panel.
   const names=['glass','front','rear','face'];
   for(let i=0;i<names.length;i++){
    if(i<3&&!document.hidden)await new Promise(nextUpload);
    if(disposed||(isCurrent&&!isCurrent()))return;
    if(gl.isContextLost())throw Error('Fenolite perdeu o contexto WebGL.');
    const t=gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(t,gl.createTexture());
    gl.texImage2D(t,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i?art(raw,i-1):atlas);
    gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(t);
    if(ext&&i)gl.texParameterf(t,ext.TEXTURE_MAX_ANISOTROPY_EXT,anisotropy);
    gl.uniform1i(loc[names[i]],i);
   }
   uploaded=true;
  });
  let last='',nx=0,ny=0,travel=0,panX=0,panY=0,model=-1;
  let held=null,drag=null,lastYaw,lastTilt,dark;
  const view={gl,ready,ports,dispose(){disposed=true;canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()},
   changed:o=>{
    view.inspect=window.avsInputs?.takePausedInput?.();
    return !!view.inspect||last!==JSON.stringify(o)||dark!==(o?.ledDark?1:0);
   },
   draw(p,a,viewIndex){
    if(!uploaded||disposed)return;
    const o=a.presetParams||{},m=viewIndex??o.model??0,back=m===2,macro=m===1;
    const dt=clamp(a.analysisDt??a.dt??1/60,0,.1);
    const bits=read(a,o,dt);
    last=JSON.stringify(o);
    // Supersample fine lettering and leads within a bounded pixel budget.
    const boost=a.shaderScale==null?1:clamp(Math.sqrt(4194304/(p.width*p.height))/Math.max(1,a.shaderScale),1,1.75);
    const scale=(a.shaderScale??1)*boost,w=max(1,Math.round(p.width*scale)),h=max(1,Math.round(p.height*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const targetDark=o.ledDark?1:0;
    if(dark==null||a.reducedMotion||a.pausedRedraw||!dt||a.paused)dark=targetDark;
    else dark+=clamp(targetDark-dark,-dt*3.6,dt*3.6);
    gl.uniform1f(loc.dark,dark);
    gl.clearColor(.023-.021*dark,.023-.02*dark,.025-.018*dark,1);
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const aspect=w/h;
    const pointer=view.inspect?.mouse??a.mouse,over=pointer?.inside;
    view.inspect=null;
    const gain=a.reducedMotion?0:o.ledAngle??.65;
    if(m!==model){
     panX=panY=nx=ny=0;model=m;held=drag=null;lastYaw=lastTilt=undefined;
     canvas.classList.toggle('fenolite-board',m!==3);
    }
    const x=over?clamp(1-2*pointer.ny,-1,1):0;
    const y=over?clamp(pointer.nx*2-1,-1,1):0;
    const ease=a.pausedRedraw?1:-Math.expm1(-dt/.17);
    nx+=(x-nx)*ease;ny+=(y-ny)*ease;
    travel+=gain*(a.dt??dt);
    const homeYaw=gain*((m===3?0:.10)+.15*sin(.56*travel)+.84*nx);
    const homeTilt=(back?PI:0)+gain*((m===3?0:.22)+.11*sin(.73*travel)+.69*ny);
    // Drag from the last visible pose, including a complete press/release
    // between frames. Manual rotation works even with automatic parallax off.
    if(m!==3&&pointer&&(pointer.clicked||pointer.pressed&&!drag)){
     drag={x:pointer.pressNX??pointer.nx,y:pointer.pressNY??pointer.ny,
      yaw:held?.yaw??lastYaw??homeYaw,tilt:held?.tilt??lastTilt??homeTilt};
    }
    if(drag){
     const dx=(pointer?.releaseNX??pointer?.nx??drag.x)-drag.x;
     const dy=(pointer?.releaseNY??pointer?.ny??drag.y)-drag.y;
     if(drag.moved||Math.hypot(dx*p.width,dy*p.height)>3){
      drag.moved=true;
      held={yaw:clamp(drag.yaw-dy*2.65,-1.2,1.2),tilt:drag.tilt+dx*2*PI};
     }
     if(!pointer?.pressed){
      if(pointer?.released&&!drag.moved)held=null;
      drag=null;
     }
    }
    const yaw=lastYaw=held?.yaw??homeYaw,tilt=lastTilt=held?.tilt??homeTilt;
    // Orbit about physical +X so the high LEDs stay up even on the reverse.
    const right=[0,-cos(tilt),sin(tilt)];
    const up=[cos(yaw),-sin(yaw)*sin(tilt),-sin(yaw)*cos(tilt)];
    const forward=[sin(yaw),cos(yaw)*sin(tilt),cos(yaw)*cos(tilt)];
    const zoom=(macro?2.37:m===3?1.03:1)*(o.ledZoom??1);
    const pivot=back?-1.8:macro?7.8:4;
    let fit=m===3?max(118,52/aspect):macro?max(118,58/aspect):max(W+13,(H+13)/aspect);
    // Keep the nearest corners in frame at 1x, especially when edge-on.
    // Apply the chosen magnification after fitting the unzoomed assembly.
    if(m===0||back){
     const d=fit*1.76+16;
     for(const x of [-W/2,W/2])for(const y of [-H/2,H/2])for(const z of [-1.6-pivot,-pivot]){
      const depth=d-x*forward[0]-y*forward[1]-z*forward[2];
      const sx=(y*right[1]+z*right[2])/aspect;
      const sy=x*up[0]+y*up[1]+z*up[2];
      fit=max(fit,2.08*d*max(abs(sx),abs(sy))/depth);
     }
    }
    const width=fit/zoom,distance=width*1.76+16;
    const rangeX=zoom<=1.04?0:max(0,(m===3?54:W/2)-width*.32);
    const rangeY=zoom<=1.04?0:max(0,(m===3?24:H/2)-width*aspect*.28);
    const rear=cos(tilt)<0;
    const focusX=macro&&!over?22.7:rangeX*x,focusY=macro&&!over?0:-rangeY*y*(rear?-1:1);
    // Hold the inspected part under the lens while dragging to tilt.
    if(!pointer?.pressed){
     panX+=(focusX-panX)*(macro&&!over&&!panX?1:ease);panY+=(focusY-panY)*ease;
    }
    const target=[panX,panY,pivot];
    const eye=forward.map((v,i)=>target[i]+distance*v);
    const fy=2*distance/width,fx=fy/aspect;
    gl.uniform3fv(loc.right,right);gl.uniform3fv(loc.up,up);gl.uniform3fv(loc.forward,forward);
    gl.uniform3fv(loc.eye,eye);gl.uniform2f(loc.focal,fx,fy);
    gl.uniform1i(loc.dotMode,o.ledMode?1:0);gl.uniform1i(loc.mask,bits);gl.uniform1f(loc.bloom,o.ledGlow??1);
    if(m===3)gl.drawElements(gl.TRIANGLES,indexCount-mesh.base,gl.UNSIGNED_INT,mesh.base*4);
    else{
     // At front angles the laminate occludes all rear joints. Avoid submitting
     // those triangles until the camera approaches an edge of the board.
     if(eye[2]>0&&abs(eye[0])<W/2+.25*eye[2]&&abs(eye[1])<H/2+.25*eye[2]){
      gl.drawElements(gl.TRIANGLES,mesh.solderStart,gl.UNSIGNED_INT,0);
      gl.drawElements(gl.TRIANGLES,mesh.sleeves-mesh.solderEnd,gl.UNSIGNED_INT,mesh.solderEnd*4);
     }else gl.drawElements(gl.TRIANGLES,mesh.sleeves,gl.UNSIGNED_INT,0);
     if(forward[2]<-.12){
      let green=0,amber=0,red=0;
      for(let i=0;i<24;i++)if(bits&(1<<i)){
       if(i%12<7)green++;else if(i%12<10)amber++;else red++;
      }
      const gain=.004*Math.min(1.5,o.ledGlow??1);
      gl.uniform3f(loc.spill,gain*(.73*green+amber+red),gain*(green+.59*amber+.025*red),gain*.012*green);
     }
     if(abs(forward[2])>.12)gl.drawElements(gl.TRIANGLES,mesh.base-mesh.backdrop,gl.UNSIGNED_INT,mesh.backdrop*4);
     const start=mesh.base+mesh.face;
     gl.drawElements(gl.TRIANGLES,indexCount-start,gl.UNSIGNED_INT,start*4);
     if(forward[2]>.12){
      gl.enable(gl.CULL_FACE);
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES,mesh.backdrop-mesh.sleeves,gl.UNSIGNED_INT,mesh.sleeves*4);
      gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
     }
    }
    Object.assign(view,{model:m,bits,dark,eye,target,right,up,forward,width});
    if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
    else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
    return true;
   }
  };
  return view;
 }
 return {create};
})();
