// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @element-color 212
// WebGL geometry pass for the tunnel and first-person flight instruments.
if(!s.iris){
  const canvas=typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:true});
  if(!gl)throw Error('WebGL 2 indisponível.');
  const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 rgba;
layout(location=2) in vec2 local;
layout(location=3) in vec4 material;
uniform vec2 resolution;
out vec4 color;
out vec2 uv;
flat out vec4 style;
void main(){
  float depth=position.z;
  vec2 screen=position.xy/resolution*vec2(2.,-2.)+vec2(-1.,1.);
  gl_Position=vec4(screen*depth,depth-.42,depth);
  color=rgba;
  uv=local;
  style=material;
}`;
  const fragment=`#version 300 es
precision highp float;
in vec4 color;
in vec2 uv;
flat in vec4 style;
out vec4 outputColor;
void main(){
  float alpha=color.a;
  vec3 light=color.rgb;
  if(style.x==1.){
    float falloff=max(0.,1.-length(uv));
    alpha*=falloff*falloff;
  }else if(style.x==2.){
    float edge=max(length(uv)-3.02,.93-length(uv-style.yz));
    if(style.w>1.5)edge=max(edge,.93-length(uv+style.yz));
    float aa=max(fwidth(edge)*.7,.002);
    alpha*=1.-smoothstep(-aa,aa,edge);
    float bevel=exp(-abs(edge+.038)*41.);
    light+=vec3(.42,.78,1.)*bevel*(.21+.19*cos(uv.y*5.));
    light+=vec3(.08,.66,.87)*exp(-abs(edge)*17.);
    light*=mix(.78,1.25,1.-smoothstep(.05,.41,abs(uv.y)*.14));
  }else if(style.x==3.){
    float edge=length(uv)-2.975;
    alpha*=smoothstep(0.,max(.002,fwidth(edge)),edge);
  }else if(style.x==4.){
    alpha*=smoothstep(.36,1.04,length(uv));
  }else if(style.x==5.){
    vec2 q=uv;
    float radius=length(q);
    float hole;
    if(style.y<.5){
      hole=max(abs(q.x)-1.52,abs(q.y)-.76);
    }else if(style.y<1.5){
      vec2 top=q-vec2(0.,1.46);
      vec2 side=vec2(abs(q.x)-1.28,q.y+.77);
      hole=sqrt(min(dot(top,top),dot(side,side)))-.71;
    }else if(style.y<2.5){
      hole=max(max(1.06-radius,radius-2.54),abs(q.x)-q.y*.88);
    }else{
      float slot=max(max(.56-radius,radius-2.40),abs(q.x)+q.y*.77);
      hole=min(radius-.79,slot);
    }
    float edge=max(radius-3.02,-hole);
    float aa=max(.002,fwidth(edge)*.8);
    alpha*=1.-smoothstep(-aa,aa,edge);
    if(alpha<.004)discard;
    float rim=exp(-abs(hole)*12.);
    float phase=26.*atan(q.y,q.x+1e-7)+radius*6.;
    float stripe=mix(smoothstep(-.12,.12,sin(phase)),.5,smoothstep(.85,3.,26.*aa/max(radius,.01)));
    light+=mix(vec3(.13,.68,.91),vec3(1.,.46,.09),stripe)*rim;
    light*=.84+.22*cos(radius*4.8)+.31*exp(-abs(hole)*14.);
  }
  if(alpha<.004)discard;
  outputColor=vec4(light,alpha);
}`;
  const program=gl.createProgram();
  try{
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      const error=gl.getShaderParameter(shader,gl.COMPILE_STATUS)?null:gl.getShaderInfoLog(shader);
      if(error===null)gl.attachShader(program,shader);
      gl.deleteShader(shader);
      if(error!==null)throw Error(error||'Falha ao compilar o shader Íris.');
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  }catch(error){
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const buffer=gl.createBuffer(), vao=gl.createVertexArray(), stride=13;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [location,size,offset] of [[0,3,0],[1,4,3],[2,2,7],[3,4,9]]){
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,stride*4,offset*4);
  }
  gl.bindVertexArray(null);
  const resolution=gl.getUniformLocation(program,'resolution');
  const colors=new Map(), solid=[0,0,0,0], origin=[0,0];
  let vertices=new Float32Array(131072), used=0, allocated=0;
  function rgba(value){
    let result=colors.get(value);
    if(result)return result;
    if(value[0]==='#'){
      const hex=value.slice(1);
      result=[0,2,4,6].map(offset=>offset<hex.length?parseInt(hex.slice(offset,offset+2),16)/255:1);
    }else{
      const [a,b,c,d]=value.match(/-?[\d.]+/g).map(Number);
      if(value.startsWith('hsl')){
        const chroma=(1-Math.abs(2*c/100-1))*b/100;
        const h=a/60, component=chroma*(1-Math.abs(h%2-1)), base=c/100-chroma/2;
        const [r,g,blue]=h<1?[chroma,component,0]:h<2?[component,chroma,0]:
          h<3?[0,chroma,component]:h<4?[0,component,chroma]:
          h<5?[component,0,chroma]:[chroma,0,component];
        result=[r+base,g+base,blue+base,d??1];
      }else result=[a/255,b/255,c/255,d??1];
    }
    colors.set(value,result);
    return result;
  }
  function triangle(a,b,c,color,style=solid,uvA=origin,uvB=origin,uvC=origin){
    if(used+stride*3>vertices.length){
      const larger=new Float32Array(vertices.length*2);
      larger.set(vertices);vertices=larger;
    }
    writeVertex(a,uvA,color,style);
    writeVertex(b,uvB,color,style);
    writeVertex(c,uvC,color,style);
  }
  function writeVertex(point,uv,color,style){
    vertices[used]=point[0];
    vertices[used+1]=point[1];
    vertices[used+2]=point[2]??.211;
    vertices[used+3]=color[0];vertices[used+4]=color[1];
    vertices[used+5]=color[2];vertices[used+6]=color[3];
    vertices[used+7]=uv[0];vertices[used+8]=uv[1];
    vertices[used+9]=style[0];vertices[used+10]=style[1];
    vertices[used+11]=style[2];vertices[used+12]=style[3];
    used+=stride;
  }
  function shape(points,color,style=solid,uv){
    for(let k=1;k<points.length-1;k++){
      triangle(points[0],points[k],points[k+1],color,style,uv?.[0],uv?.[k],uv?.[k+1]);
    }
  }
  function segment(a,b,color,width){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
    const x=-dy/d*width*.5,y=dx/d*width*.5;
    shape([[a[0]+x,a[1]+y,a[2]],[b[0]+x,b[1]+y,b[2]],[b[0]-x,b[1]-y,b[2]],[a[0]-x,a[1]-y,a[2]]],color);
  }
  const square=[[-1,-1],[1,-1],[1,1],[-1,1]];
  function halo([x,y,depth],radius,color){
    shape(square.map(([u,v])=>[x+u*radius,y+v*radius,depth]),rgba(color),[1,0,0,0],square);
  }
  const speed = 18, interval = 4.2, first = 3.5;
  const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = (x) => { x=clamp(x); return x*x*(3-2*x); };
  const mod = (x,n) => ((x%n)+n)%n;
  const sequence=['door','rect','press','laser','disk','triple','gun','sector','vertical','keyhole','arc','solo','swing'];
  const routeChoice=new Map(), damage=new Map(), shots=[];
  const ramps=[-1.9,-1.1,-.4,.4,1.1,1.9];
  const kindOf=i=>sequence[i%sequence.length];
  const eventTime=i=>first+i*interval;
  const diskKind=kind=>kind==='disk'||kind==='solo';
  const apertures=['rect','triple','sector','keyhole'];
  const apertureTarget=kind=>kind==='triple'?[0,1.46]:kind==='sector'?[0,1.80]:[0,0];
  const chooseDefault=i=>Math.floor(i/sequence.length)%2===0?1:-1;
  const isVertical=i=>Math.floor(i/sequence.length)%2===1;
  const sides=i=>kindOf(i)==='solo'?[1]:[-1,1];
  const selected=i=>kindOf(i)==='solo'?1:(routeChoice.get(i)??chooseDefault(i));
  const hack=(u)=>smooth((u+1.95)/1.58);
  const press=(u,side)=>.5+2.15*Math.exp(-((u+(side===1?.12:-.08)+.86)**2)/.25**2)
    +1.85*Math.exp(-((u+(side===1?.12:-.08)-.35)**2)/.24**2);
  function lasers(u,x){
    return Array.from({length:5},(_,j)=>{
      const y=-.54+j*.58+.27*Math.sin(u*2.7+j*.52);
      return y+clamp((x+3.4)/6.8)*.3*Math.sin(u*2-j*.48);
    });
  }
  function diskHole(i,side,u){
    const rate=.52+(i%5)*.14;
    const angle=u*rate+spinTime*(.45+(i%4)*.25)+(isVertical(i)?Math.PI/2:0)+.19;
    return [side*1.78*Math.cos(angle),side*1.78*Math.sin(angle)];
  }
  function safe(i,u,x,y){
    const kind=kindOf(i), hull=.39;
    if(kind==='press'){
      const bottom=.88-2.05+press(u,-1)+.2;
      const top=.88+2.05-press(u,1)-.2;
      return Math.min(top-y,y-bottom)-hull;
    }
    if(kind==='laser')return Math.min(...lasers(u,x).map(height=>Math.abs(y-height)))-hull;
    if(kind==='arc')return Math.abs(x-arcX(u))-.86;
    if(kind==='swing')return Math.hypot(x-swingX(u),y-swingY(u))-1.36;
    return 1;
  }
  const arcX=u=>1.52*Math.sin(1.65*u+.58);
  const swingX=u=>2.75*Math.sin(1.6*u+.32);
  const swingY=u=>2.75-2.95*Math.cos(1.09*Math.sin(1.6*u+.32));
  function scan(i,u){
    const kind=kindOf(i);
    const candidates=ramps.flatMap(y=>[-1.85,-.9,0,.9,1.85].map(x=>{
      const clearance=safe(i,u,x,y);
      const preference=kind==='press'?Math.hypot(x-.9,y-1):kind==='laser'?Math.hypot(x+.8,y+1.4):Math.hypot(x,y)*.8;
      return {x,y,clearance,score:Math.min(.68,clearance)-preference*.23};
    }));
    return candidates.sort((a,b)=>b.score-a.score);
  }
  const scanCache=new Map();
  function solution(i){
    if(!scanCache.has(i))scanCache.set(i,scan(i,0));
    return scanCache.get(i);
  }
  const tracks = [
   [[-2.4,.75,.25,0],[-.35,-1.35,.1,-.52],[.55,-1.05,.08,0]],
   [[-2.2,-.9,-.7,0],[-.35,.9,1.15,.44],[.55,.82,1.04,0]],
   [[-2.2,.65,1.1,0],[-.48,-.85,-1.35,Math.PI],[.55,-.9,-1.33,Math.PI*2]],
   [[-2.5,0,.15,0],[-1.2,-1.75,.8,-.56],[.08,1.9,-.85,1.1],[.65,1.35,-.85,0]],
   [[-2.3,1.45,-.5,0],[-.35,-.35,1.22,-.45],[.55,-.28,1.1,0]]
  ];
  function flight(t) {
    const index = Math.max(0,Math.floor((t-first+2.75)/interval)), u = t-first-index*interval;
    const kind=kindOf(index);
    let track=tracks[kind==='gun'?3:kind==='vertical'?4:0];
    if(apertures.includes(kind)){
      const [x,y]=apertureTarget(kind);
      track=[[-1.95,0,0,0],[-.48,x,y,0],[.24,x,y,0]];
    }
    if(['press','laser','arc','swing'].includes(kind)){
      const {x,y}=solution(index)[0];
      const roll=kind==='laser'?Math.PI*2:.68;
      track=[[-2.18,-x*.28,-y*.2,0],[-.52,x,y,roll*.52],[.35,x,y,roll]];
    }
    if(diskKind(kind)){
      const side=selected(index), [x,y]=diskHole(index,side,0);
      track=[[-2.12,-x*.16,-y*.16,0],[-.28,x,y,side*.62],[.18,x,y,side*.64],[.85,0,0,0]];
    }
    const points=[[-2.75,0,0,0],...track,[1.35,0,0,kind==='laser'?Math.PI*2:0]];
    const i = points.findIndex(point => point[0]>u);
    if(i<1) return [0,0,0];
    const a=points[i-1], b=points[i], s=smooth((u-a[0])/(b[0]-a[0]));
    return [mix(a[1],b[1],s),mix(a[2],b[2],s),mix(a[3],b[3],s)];
  }
  const seed=Number(a.seed)||1337;
  function lattice(index, channel) {
    let n = (index ^ seed) + Math.imul(channel, 374761393);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  }
  function noise(position, channel) {
    const i=Math.floor(position), u=position-i;
    const blend=u*u*u*(u*(u*6-15)+10);
    return mix(lattice(i,channel),lattice(i+1,channel),blend);
  }
  function layered(z, wavelength, channel) {
    return .73*noise(z/wavelength,channel)+.19*noise(z/wavelength*2,channel+31)
      +.08*noise(z/wavelength*4,channel+67);
  }
  const bendCache=new Map(), sectionCache=new Map();
  function branchAt(z) {
    const i=Math.floor((z/speed-first)/interval);
    if(i<0||!diskKind(kindOf(i)))return null;
    const depth=z-eventTime(i)*speed;
    if(depth>64)return null;
    return {i,depth};
  }
  function branchOffset(i,side,depth) {
    const [x,y]=diskHole(i,side,0);
    const reach=smooth(depth/17)*(1-smooth((depth-40)/24));
    const vector=side*(4.8+1.9*Math.sin(Math.PI*clamp((depth-10)/52)));
    return isVertical(i)?[x*.35*reach,vector*reach]:[vector*reach,y*.35*reach];
  }
  function center(z) {
    if(!bendCache.has(z)){
      const branch=branchAt(z);
      const shift=branch?branchOffset(branch.i,selected(branch.i),branch.depth):[0,0];
      bendCache.set(z,[11*layered(z,94,1)+shift[0],3*layered(z,108,2)+shift[1]]);
    }
    return bendCache.get(z);
  }
  const bays=[{start:-28,index:0}];
  function extendBays(end) {
    while(bays.at(-1).start<end){
      const {start,index}=bays.at(-1);
      const length=12+6*layered(start,110,3)+3*layered(start,48,4);
      bays.push({start:start+length,index:index+1});
    }
  }
  function section(z) {
    if(sectionCache.has(z)) return sectionCache.get(z);
    const phase=Math.PI*(z-first*speed)/(interval*speed);
    const room=Math.pow(Math.sin(phase),2);
    const hall=1+room*(.28+.23*layered(z,105,5));
    const dimensions=[
      3.85*hall*(1+.14*room*layered(z,59,6)),
      3.04*hall*(1+.24*room*layered(z,77,7)),
      .15+.12*(1+layered(z,86,8))
    ];
    sectionCache.set(z,dimensions);
    return dimensions;
  }
  let panes=3,options=0,levels,wallWave=[],spinTime=0;
  let elementHue,t=0, energy=0, attack=0, quality=3, w,h,f,cx,cy,camX,camY,camZ,lookX,lookY,rollCos,rollSin;
  function project([x,y,z]) {
    const offset=center(z), d=Math.max(.2,z-camZ);
    const right=x+offset[0]-camX-d*lookX;
    const up=y+offset[1]-camY-d*lookY;
    return [cx+(right*rollCos+up*rollSin)*f/d,cy-(up*rollCos-right*rollSin)*f/d,d];
  }
  function polygon(points,fill,stroke) {
    const near=camZ+.211,clipped=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const aVisible=a[2]>=near,bVisible=b[2]>=near;
      if(aVisible)clipped.push(a);
      if(aVisible!==bVisible){
        const u=(near-a[2])/(b[2]-a[2]);
        clipped.push([mix(a[0],b[0],u),mix(a[1],b[1],u),near]);
      }
    }
    if(clipped.length<3)return;
    const screen=clipped.map(project);
    if(fill)shape(screen,rgba(fill));
    if(stroke)for(let i=0;i<screen.length;i++)segment(screen[i],screen[(i+1)%screen.length],rgba(stroke),.8);
  }
  function beam(a,b,color,width=1,glow=0) {
    if(Math.max(a[2],b[2])<=camZ+.211)return;
    if(a[2]<camZ+.211||b[2]<camZ+.211){
      if(b[2]<a[2])[a,b]=[b,a];
      const u=(camZ+.211-a[2])/(b[2]-a[2]);
      a=[mix(a[0],b[0],u),mix(a[1],b[1],u),camZ+.211];
    }
    const from=project(a),to=project(b), base=rgba(color);
    if(glow){
      const [r,g,b,opacity]=base;
      segment(from,to,[r,g,b,opacity*.085],width+glow*.69);
      segment(from,to,[r,g,b,opacity*.14],width+glow*.28);
    }
    segment(from,to,base,width);
  }
  const metal=['#253e46','#3b5760','#54727a'], amber=['#513722','#86603a','#c39152'], violet=['#302549','#514076','#6e5c9c'];
  function box(x,y,z,dx,dy,dz,palette=metal) {
    const l=x-dx/2,r=x+dx/2,b=y-dy/2,a=y+dy/2,n=z-dz/2,k=z+dz/2;
    const A=[l,b,n],B=[r,b,n],C=[r,a,n],D=[l,a,n],E=[l,b,k],F=[r,b,k],G=[r,a,k],H=[l,a,k];
    const edge='#819aa266';
    if(camX<l) polygon([A,D,H,E],palette[0],edge);
    if(camX>r) polygon([B,F,G,C],palette[0],edge);
    if(camY>a) polygon([D,C,G,H],palette[1],edge);
    if(camY<b) polygon([A,E,F,B],palette[1],edge);
    polygon([A,B,C,D],palette[2],edge);
  }
  const rim=[[-1,-.735],[-.766,-1],[.766,-1],[1,-.735],[1,.735],[.766,1],[-.766,1],[-1,.735]];
  function wallPoint(edge, fraction, z, inset=0) {
    const a=rim[edge], b=rim[(edge+1)%8], [width,height]=section(z);
    return [mix(a[0],b[0],fraction)*(width-inset),mix(a[1],b[1],fraction)*(height-inset),z];
  }
  function warning(edge, z, index, fade) {
    const width=section(z)[0], side=edge===3?1:-1;
    const hue=elementHue?.(index)??(t*34+index*24+energy*90+360)%360;
    const tempo=1.12+.48*layered(z,94,11);
    const angle=t*tempo+index*.91;
    const base=[side*(width-.1),1.18,z];
    const p=project(base), d=z-camZ, intensity=.44+.56*Math.pow(.5+.5*Math.cos(angle),2);
    const radius=clamp(f/d*.21,1,18);
    if(p[0]<-radius||p[0]>w+radius||p[1]<-radius||p[1]>h+radius) return;
    const reach=1.8+1.4*Math.cos(angle), drift=Math.sin(angle)*1.26;
    const lamp=(alpha,light)=>`hsla(${hue},100%,${light}%,${alpha})`;
    const hit=[side*(width-.07),1.18+drift,z+reach];
    polygon([base,[hit[0],hit[1]-.28,hit[2]-.29],[hit[0],hit[1]+.28,hit[2]+.29]],lamp(.31*intensity*fade,62));
    halo(p,radius*(2.8+energy+.18*Math.sin(t*.31+side)),lamp(.79*intensity*fade,69));
    beam([base[0],base[1]-.12,z],[base[0],base[1]+.12,z],lamp(Math.max(.45,intensity)*fade,78),Math.max(1,radius*.48));
  }
  function tunnel() {
    extendBays(camZ+174);
    let start=bays.findIndex((bay,i)=>bays[i+1]?.start>camZ+.24);
    if(start>64){bays.splice(0,start);start=0;}
    const end=bays.findIndex(bay=>bay.start>=camZ+(quality<2?116:164));
    for(let k=end-1;k>=start;k--){
      const {start:z,index}=bays[k], far=bays[k+1].start;
      const near=Math.max(z,camZ+.24), span=far-z;
      const fade=clamp(1-(far-camZ)/190,.14,1);
      const thickness=section(far)[2];
      // A passing reflection follows the ribs, away from the flight reticle.
      const rake=.5+.5*Math.cos(far*.19-spinTime*1.3);
      const marks=[near,z+span*.34,z+span*.66,far-thickness*3,far].filter(depth=>depth>=near);
      for(let slice=marks.length-2;slice>=0;slice--){
        const a=marks[slice],b=marks[slice+1];
        const rib=b===far&&a>=far-thickness*3;
        for(let edge=0;edge<8;edge++){
          const shade=[20,17,24,35,25,27,26,32][edge];
          const color=(v)=>`rgb(${v*fade},${(v+10)*fade},${(v+17)*fade})`;
          const inset=rib?thickness:0;
          polygon([wallPoint(edge,0,a),wallPoint(edge,1,a),wallPoint(edge,1,b,inset),wallPoint(edge,0,b,inset)],
            color(shade+(rib?14+8*rake:0)),color(shade+(rib?19+14*rake:4)));
          if(rib) polygon([wallPoint(edge,0,b,inset),wallPoint(edge,1,b,inset),wallPoint(edge,1,b),wallPoint(edge,0,b)],color(shade+9));
          if(!rib&&(edge===3||edge===7)&&slice===1&&(options&1792)){
            const mode=index%3;
            let previous=null;
            for(let j=0;j<25;j++){
              const u=j/24;
              const level=levels[Math.min(11,Math.floor(u*12))]??0;
              const wave=wallWave[Math.min(wallWave.length-1,Math.floor(u*wallWave.length))]??0;
              const note=mode===2?.5+wave*.47:.11+clamp(level)*.77;
              const point=wallPoint(edge,.12+.76*u,a+(b-a)*(.08+.78*note),.043);
              const hue=elementHue?.(index,mode===1)??165+(index*19+j*4)%156;
              const ink=`hsla(${hue},100%,72%,.83)`;
              if(mode===1)beam(wallPoint(edge,.12+.76*u,a+(b-a)*.08,.043),point,ink,2.4);
              else if(previous)beam(previous,point,ink,1.8,3);
              previous=point;
            }
          }else if(!rib&&(edge===3||edge===7)&&slice===1){
            const count=panes,step=.66/count;
            const panelStart=a+(b-a)*.1;
            for(let pane=0;pane<count;pane++){
              const lane=.17+pane*step;
              const note=levels[Math.floor(pane*12/count)];
              const panelEnd=panelStart+(b-a)*(.15+.69*clamp(note*1.75));
              const size=step*(.61+.20*rake);
              const glow=clamp(.12+note*1.5+attack*.32);
              const color=elementHue?`hsl(${elementHue(index)},87%,${16+glow*48}%)`:`rgb(${22+glow*80},${44+glow*135},${62+glow*153})`;
              polygon([wallPoint(edge,lane,panelStart,.025),wallPoint(edge,lane+size,panelStart,.025),
                wallPoint(edge,lane+size,panelEnd,.025),wallPoint(edge,lane,panelEnd,.025)],color,'#587487');
              if(quality>=2&&fade>.84&&glow>.18){
                beam(wallPoint(edge,lane,panelEnd,.027),wallPoint(edge,lane+size,panelEnd,.027),
                  'rgba(178,244,255,.64)',1.2,4*glow);
              }
            }
          }
          if(!rib&&(edge===0||edge===2||edge===4||edge===6)){
            const x=Math.max(a,z+span*.19),y=Math.min(b,far-span*.2);
            if(y>x&&quality>=1) for(const lane of [.14,.86]) beam(wallPoint(edge,lane,x),wallPoint(edge,lane,y),
              `hsla(${elementHue?.(index,edge===0)??(360+t*24+index*14+edge*21+energy*65)%360},95%,${62+attack*20}%,${.58+.34*energy})`,Math.max(.5,2.8*fade),fade>.72?6:0);
          }
        }
      }
      if(far-span*.18>camZ+2){
        const edge=index%2?3:7;
        warning(edge,far-span*.18,index,fade);
      }
    }
  }
  // Wing pilots run ahead of the viewer. Each gate and lane has its own
  // seeded outcome, so the same crash persists throughout the approach.
  function escort(side){
    const lead=side<0?.76:.48;
    const pilotTime=t+lead;
    const gate=Math.max(0,Math.round((pilotTime-first)/interval));
    const offset=pilotTime-eventTime(gate);
    const z=pilotTime*speed;
    const close=1-smooth(Math.abs(offset)/1.22);
    const failed=lattice(gate,62+side)<-.34;
    const wall=[side*(section(eventTime(gate)*speed)[0]-.24),side*.68,eventTime(gate)*speed];
    if(failed&&offset>=0){
      if((options&64)&&wall[2]>camZ+.3)debris(wall,offset);
      return;
    }
    const [tx,ty]=flight(pilotTime);
    const approach=failed?smooth((offset+.86)/.86):0;
    const x=mix(tx+side*mix(1.36,.14,close)+.18*Math.sin(t*3+side)*(1-close),wall[0],approach);
    const y=mix(ty+side*(.32+.38*Math.cos(t*2))*(1-close),wall[1],approach);
    const bank=.33*Math.sin(t*2.4+side)+approach*side;
    const scale=.72+.28*(1-close);
    const at=(dx,dy,dz)=>[x+scale*(dx*Math.cos(bank)-dy*Math.sin(bank)),
                            y+scale*(dy*Math.cos(bank)+dx*Math.sin(bank)),z+dz];
    const glow=side<0?'#60faff':'#ff925e';
    for(const wing of [-1,1]){
      const tip=at(.57*wing,-.09,-.42), engine=at(.14*wing,0,-.46);
      polygon([at(0,.12,.74),tip,engine],'#355175','#b4d4ea');
      polygon([at(0,.22,.22),at(0,-.12,-.52),engine],'#d2e9ff');
      beam(tip,engine,glow,1.3,5);
      beam(engine,at(.16*wing,0,-1.08-attack*.85),glow,2.4,12);
      halo(project(engine),clamp(f/lead/speed*.31,2,28),glow);
    }
  }
  function obstacle(i) {
    const time=eventTime(i), z=time*speed, u=t-time, kind=kindOf(i);
    if(z<camZ+1) return;
    const at=(x,y,depth=0)=>[x,y,z+depth];
    const hit=damage.get(i);
    if(hit && t>=hit.time){
      if(options&64)debris(hit.target,t-hit.time);
      if(kind!=='gun')return;
    }
    if(kind==='gun'&&!(options&16))return;
    if(diskKind(kind))drawDisk(i,z,u);
    if(apertures.includes(kind)){
      const [width,height]=section(z);
      const frame=rim.map(([x,y])=>[x*width,y*height]);
      shape(frame.map(([x,y])=>project([x,y,z+.03])),rgba('#222d38'),[3,0,0,0],frame);
      const plate=square.map(([x,y])=>[x*3.02,y*3.02]);
      shape(plate.map(([x,y])=>project([x,y,z])),rgba('#566777'),[5,apertures.indexOf(kind),0,0],plate);
      polygon(ring(0,0,z-.035,3.01,54),null,'#d1ad77');
    }
    if(kind==='arc'){
      const x=arcX(u);
      for(const y of [-2.73,2.73])box(x,y,z,.83,.48,.95,violet);
      for(const dx of [-.35,0,.35]){
        for(let n=0;n<12;n++){
          const spark=k=>at(x+dx+Math.sin(k*2.6+t*19+dx*8)*.12*Math.sin(k*Math.PI/12),-2.55+k*.425,-.25);
          beam(spark(n),spark(n+1),'#929aff',2.05,12);
        }
      }
    }
    if(kind==='swing'){
      const x=swingX(u),y=swingY(u);
      box(0,2.75,z,1,.45,1.4,amber);
      beam(at(0,2.75),at(x,y),'#9badb4',clamp(160/(z-camZ),1,9));
      box(x,y,z,1.72,1.19,1.67,amber);
      for(const d of [-.55,0,.55])beam(at(x+d-.17,y-.44,-.85),at(x+d+.17,y+.44,-.85),'#ffe08d',1.8);
    }
    if(kind==="door"||kind==="vertical"){
      const open = hack(u)*(1-smooth((u-.18)/.55));
      const vertical=kind==="vertical";
      for(const side of [-1,1]) {
        const inner=vertical ? 2.55*open : 3.65*open;
        const outside=vertical ? 3.05 : 3.95;
        const center=side*(outside+inner)/2, size=outside-inner;
        box(vertical?0:center,vertical?center:0,z,vertical?7.55:size,vertical?size:5.5,1.48);
        for(const rail of [-1.75,-.88,0,.88,1.75]){
          box(vertical?rail:center,vertical?center:rail,z-.8,vertical?.18:size*.86,vertical?size*.79:.17,.16,amber);
        }
        const tip=side*(inner+.06);
        beam(vertical?at(-3.35,tip,-.89):at(tip,-2.35,-.89),vertical?at(3.35,tip,-.89):at(tip,2.35,-.89),'#ffbb68',1.8,9);
      }
    }
    if(kind==="press"){
      for(const side of [-1,1]) {
        const extension=press(u,side);
        const y=.88+side*(2.05-extension/2);
        for(const x of [-1.15,1.15]){
          box(x,.88+side*2,z,.52,1.6,1.85);
          box(x,y,z,.56,extension,1.1);
        }
        const edge=.88+side*(2.05-extension);
        box(0,edge,z,5.6,.39,2.35,amber);
        for(let x=-2.45;x<2.6;x+=.48) beam(at(x,edge-.15,-1.2),at(x+.2,edge+.15,-1.2),'#ffd58e',1);
      }
    }
    if(kind==="laser") {
      const starts=lasers(u,-3.4), ends=lasers(u,3.4), live=u> -1.45 && u<.42;
      for(let j=0;j<5;j++) {
        const y=starts[j], end=ends[j];
        box(-3.65,y,z,.53,.28,1.2,violet);box(3.65,end,z,.53,.28,1.2,violet);
        const width=clamp(175/(z-camZ),.65,8);
        if(live) {
          beam(at(-3.4,y,-.22),at(3.4,end,-.22),'#fb3182',width,14);
          beam(at(-3.4,y,-.22),at(3.4,end,-.22),'#fff0f8',Math.max(.8,width*.26),5);
        } else if(u<0) beam(at(-3.4,y,-.22),at(3.4,end,-.22),'#ff5e9a60',1);
      }
    }
    if(kind==="gun"){
      for(const side of [-1,1]){
        if(hit?.sides?.has(side)&&t>=hit.sides.get(side))continue;
        const x=side*3.35,y=side*.9;
        const aim=flight(t-.22);
        const muzzle=[x*.72+aim[0]*.28,y*.75+aim[1]*.25,z-1.25];
        box(x,y,z,.92,1.05,1.9,amber);
        box(x,y+.45,z-.45,.55,.3,.42);
        for(let barrel=0;barrel<5;barrel++){
          const angle=t*24+barrel*Math.PI*2/5, dx=.21*Math.cos(angle),dy=.21*Math.sin(angle);
          beam(at(x+dx,y+dy,-.55),[muzzle[0]+dx,muzzle[1]+dy,muzzle[2]],'#acb9bd',clamp(100/(z-camZ),1,8));
        }
        const tick=Math.floor((u+2.1)*10);
        for(let j=0;j<12;j++){
          const shot=time-2.1+(tick-j)/10+ (side===1?.047:0), age=t-shot;
          if(shot<time-2.08 || shot>time-.15 || age<0 || age>.98) continue;
          const lock=flight(shot-.18), distance=z-shot*speed, hit=Math.max(.14,distance/(53+speed));
          const start=[x*.72+lock[0]*.28,y*.75+lock[1]*.25,z-1.25];
          const target=[lock[0]+Math.sin(j+tick)*.13,lock[1],shot*speed+speed*hit];
          const tracer = d=>[mix(start[0],target[0],d/hit),mix(start[1],target[1],d/hit),start[2]-53*d];
          beam(tracer(age),tracer(Math.max(0,age-.044)),'#ffb45e',clamp(105/(z-camZ),1,4),10);
          if(age<.036) beam(start,tracer(.019),'#fff3bc',clamp(250/(z-camZ),2,11),19);
        }
      }
    }
  }
  function ring(x,y,z,r,steps=32) {
    return Array.from({length:steps},(_,j)=>{
      const angle=j*Math.PI*2/steps;
      return [x+r*Math.cos(angle),y+r*Math.sin(angle),z];
    });
  }
  function drawDisk(i,z,u) {
    const r=3.02, exits=sides(i);
    const [width,height]=section(z);
    const frame=rim.map(([x,y])=>[x*width,y*height]);
    shape(frame.map(([x,y])=>project([x,y,z+.03])),rgba('#222d38'),[3,0,0,0],frame);
    const plate=square.map(([x,y])=>[x*r,y*r]);
    const hole=diskHole(i,1,u);
    shape(plate.map(([x,y])=>project([x,y,z])),rgba('#354452'),[2,...hole,exits.length],plate);
    const rimPoints=ring(0,0,z-.015,r,54);
    const widthPx=clamp(105/(z-camZ),1,6);
    for(let j=0;j<rimPoints.length;j++)beam(rimPoints[j],rimPoints[(j+1)%rimPoints.length],'#a1afb7',widthPx);
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10+u*.76;
      const radial=d=>[d*Math.cos(a),d*Math.sin(a),z-.03];
      beam(radial(j%5===0?2.77:2.88),radial(2.98),j%5===0?'#ffcd82':'#6a8997',2);
    }
    box(0,0,z-.2,.44,.44,.26);
    for(const side of exits){
      const [x,y]=diskHole(i,side,u);
      polygon(ring(x,y,z-.06,.91),null,side===selected(i)?'#a2ffdb':'#ba9cff');
    }
  }
  function drawBranches(i) {
    if(!diskKind(kindOf(i)))return;
    const z=eventTime(i)*speed;
    for(const side of sides(i)){
      const selectedSide=side===selected(i);
      const color=selectedSide?'#60f9d6':'#b483ff';
      function at(depth,x,y){
        const [hx,hy]=diskHole(i,side,0);
        const from=branchOffset(i,side,depth), to=branchOffset(i,selected(i),depth);
        const taper=1-smooth(depth/19);
        return [from[0]-to[0]+hx*taper+x,from[1]-to[1]+hy*taper+y,z+depth];
      }
      for(let d=58;d>=3;d-=5){
        if(z+d<=camZ+.3)continue;
        const size=.95+1.48*smooth(d/11);
        const contour=[[-.8,-1],[.8,-1],[1,-.66],[1,.66],[.8,1],[-.8,1],[-1,.66],[-1,-.66]];
        const points=contour.map(([x,y])=>at(d,x*size,y*size));
        if(!selectedSide&&d<49){
          const nextSize=.95+1.48*smooth((d+5)/11);
          const farther=contour.map(([x,y])=>at(d+5,x*nextSize,y*nextSize));
          for(const edge of [0,1,2,4,5,6]){
            const j=(edge+1)%8;
            polygon([points[edge],points[j],farther[j],farther[edge]],edge<3?'#392b4b':'#291f39','#7b609744');
          }
        }
        if(d%10===3)polygon(points,null,selectedSide?'#397f79':'#926bba');
        for(const j of [0,2,5,7]){
          const [x,y]=contour[j];
          beam(points[j],at(d+4,x*size,y*size),color,1);
        }
      }
    }
  }
  function debris(target,age){
    if(age<0||age>1.05)return;
    const [x,y,z]=target, alpha=1-age/1.05;
    const p=project(target), radius=clamp((.24+age*2)*f/(z-camZ),2,150);
    if(age<.45)halo(p,radius,`rgba(255,206,123,${1-age/.45})`);
    for(let j=0;j<23;j++){
      const a=j*2.39996, k=.7+(j%6)*.33, d=age*k;
      const end=[x+Math.cos(a)*d,y+Math.sin(a)*d-age*age*.7,z+Math.sin(j)*d];
      beam(end,[mix(x,end[0],.83),mix(y,end[1],.83),mix(z,end[2],.83)],`rgba(255,164,78,${alpha})`,1.7,8);
    }
  }
  function marker(point,r,color,rotation=0){
    if(point[2]<=camZ+.2)return;
    const [x,y]=project(point);
    const corners=Array.from({length:4},(_,i)=>{
      const angle=i*Math.PI/2+rotation;
      return [x+r*Math.cos(angle),y+r*Math.sin(angle)];
    });
    for(let i=0;i<4;i++)segment(corners[i],corners[(i+1)%4],rgba(color),1.4);
  }
  // Screen-space beveled flight instruments use the scene batch.
  function cockpit(i,audio){
    const unit=Math.min(w*.49,h*.79);
    for(const side of [-1,1]){
      const xy=(x,y)=>[side<0?x*unit:w-x*unit,h-y*unit,.2101];
      const panel=(points,tint)=>shape(points.map(([x,y])=>xy(x,y)),rgba(tint));
      const wire=(x,y,u,v,color,width)=>segment(xy(x,y),xy(u,v),rgba(color),width*unit);
      panel([[0,0],[.63,0],[.49,.145],[.105,.192],[0,.32]],'#070d19');
      panel([[0,0],[.59,0],[.48,.13],[.092,.177],[0,.29]],'#354457');
      panel([[0,.29],[.092,.177],[.105,.03],[0,0]],'#182437');
      wire(0,.302,.10,.186,'#7991a5',.008);
      wire(.10,.186,.49,.14,'#8ba8b9',.006);
      wire(.49,.14,.615,.002,'#56667b',.008);
      panel([[.096,.024],[.49,.024],[.45,.114],[.112,.15]],'#050f1c');
      const tint=side<0?'#50fcdf':'#ffb752';
      for(let j=0;j<18;j++){
        const x=.131+j*.016;
        const v=side<0?audio.spectrum[j%12]:audio.spectrum[11-j%12];
        const top=.047+(.08-j*.0018)*clamp(v*1.35+.09);
        wire(x,.045,x,.13-j*.0018,'#1e3545',.011);
        wire(x,.045,x,top,tint,.01);
      }
      for(let j=0;j<4;j++)wire(.022,.04+j*.024,.068,.056+j*.024,j===i%4?tint:'#455771',.011);
      for(let j=0;j<6;j++)wire(.484+j*.012,.017,.467+j*.012,.039,'#0e1727',.006);
      const x=w*.5+side*unit*.042;
      segment([x,h*.5],[x+side*unit*.032,h*.5],rgba('#b3ffe3ba'),unit*.0025);
      segment([x,h*.5-unit*.008],[x,h*.5+unit*.008],rgba('#b3ffe3ba'),unit*.0025);
    }
  }
  function drawHud(i,pos){
    const crossing=eventTime(i), z=crossing*speed, eta=crossing-t, kind=kindOf(i);
    if(eta<0||eta>3.35)return;
    const source=[pos[0],pos[1],t*speed+.9];
    const mint='#9bffdf', faint='#74ebcf55';
    const route=[...flight(crossing).slice(0,2),z-.1];
    if(diskKind(kind)){
      for(const side of sides(i)){
        const locked=selected(i)===side;
        const [x,y]=diskHole(i,side,-eta);
        const portal=[x,y,z-.2];
        marker(portal,clamp(f/(z-camZ)*.77,7,52),locked?mint:'#c393ff',Math.PI/4);
        const future=[...diskHole(i,side,0),z-.24];
        if(eta>.72){
          beam(portal,future,locked?'#9bffdf88':'#c393ff77',1);
          marker(future,5,locked?mint:'#c393ff');
        }
      }
    }else if(kind==='door'||kind==='vertical'){
      if(!(damage.get(i)?.time<=t)){
        const vertical=kind==='vertical', open=hack(-eta);
        const latch=vertical?[0,2.55*open+.21,z-.94]:[3.65*open+.21,.39,z-.94];
        if(eta<1.95){
          beam(source,latch,'#30e6b6a8',2.4,12);
          const pulse=1-mod(t*3.5,1);
          const packet=source.map((v,j)=>mix(v,latch[j],pulse));
          marker(packet,4,'#d8fff3');
          marker(latch,7+4*Math.sin(t*9)**2,mint,t*1.6);
        }else marker(latch,6,'#ffc67e',Math.PI/4);
      }
    }else if(['press','laser','arc','swing'].includes(kind)){
      const ranks=solution(i).slice().sort((a,b)=>a.y-b.y||a.x-b.x);
      const active=Math.floor(clamp((3.1-eta)/2)*ranks.length);
      for(const [j,spot] of ranks.entries()){
        if(j>active)break;
        const point=[spot.x,spot.y,z-.31];
        if(spot.clearance>.05){
          marker(point,2.5,faint);
        }else{
          beam([spot.x-.09,spot.y-.09,z-.31],[spot.x+.09,spot.y+.09,z-.31],'#ff70819c',1);
          beam([spot.x-.09,spot.y+.09,z-.31],[spot.x+.09,spot.y-.09,z-.31],'#ff70819c',1);
        }
        if(j===active&&eta>.84)beam(source,point,'#a0ffed66',1);
      }
      marker(route,clamp(f/(z-camZ)*.39,5,27),mint);
    }else{
      for(const side of [-1,1]){
        const turret=[side*3.35,side*.9,z-.7];
        if(!(damage.get(i)?.sides?.get(side)<=t))marker(turret,9,'#ffc47b',Math.PI/4);
      }
    }
    if(eta<2.28){
      for(let j=0;j<13;j++){
        if(j%3===2)continue;
        const a=mix(t+.12,crossing,j/13),b=mix(t+.12,crossing,(j+1)/13);
        const A=flight(a),B=flight(b);
        beam([A[0],A[1]-.15,a*speed],[B[0],B[1]-.15,b*speed],'#92ffe8bc',1.45,3);
      }
    }
  }
  const nextEvent=()=>Math.max(0,Math.ceil((t-first)/interval));
  function choose(side){
    const i=nextEvent();
    if(kindOf(i)==='disk'&&eventTime(i)-t>1.18)routeChoice.set(i,side);
  }
  let lastFire=-1;
  function fire(){
    if(t-lastFire<.18)return;
    lastFire=t;
    const i=nextEvent(), kind=kindOf(i), z=eventTime(i)*speed, pos=flight(t);
    const eta=eventTime(i)-t;
    const isDoor=kind==='door'||kind==='vertical';
    const prior=damage.get(i);
    const side=prior?.sides?.has(1)?-1:1;
    const target=kind==='gun'?[side*3.35,side*.9,z-.75]:[.3,.35,z-.95];
    const start=[pos[0],pos[1],t*speed+1.15];
    const duration=clamp((target[2]-start[2])/123,.055,.63);
    const canHit=eta<2.5&&eta>duration+.04&&((isDoor&&!prior&&eta>1.3)||kind==='gun'&&!prior?.sides?.has(side));
    if(canHit){
      const sides=new Map(prior?.sides);
      sides.set(side,t+duration);
      damage.set(i,{side,target,time:t+duration,sides});
    }
    const end=canHit?target:[pos[0]*.65,pos[1]*.65,t*speed+34];
    shots.push({start,end,at:t,duration:canHit?duration:.27});
  }
  function drawFire(){
    while(shots.length&&t-shots[0].at>.85)shots.shift();
    for(const {start,end,at,duration} of shots){
      const elapsed=(t-at)/duration;
      if(elapsed>1)continue;
      const point=q=>start.map((value,i)=>mix(value,end[i],q));
      beam(point(Math.max(elapsed-.22,0)),point(elapsed),'#ffdab3',3,15);
    }
  }

  const surface={canvas,gl,program,needsDepth:true,depthFormat:gl.DEPTH_COMPONENT24,renderScene(){
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.uniform2f(resolution,w,h);
    if(allocated<vertices.length){
      allocated=vertices.length;
      gl.bufferData(gl.ARRAY_BUFFER,allocated*4,gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices,0,used);
    gl.clearColor(.031,.047,.074,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    gl.drawArrays(gl.TRIANGLES,0,used/stride);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
  }};
  function update(input,width,height,audio){
    elementHue=input.elementHue;
    const previousTime=t;
    const pace=input.presetParams?.flightPace??.86;
    t+=clamp(input.dt??1/60,0,.07)*pace;
    quality=input.shaderTier??3;
    options=input.presetParams?.model??240;
    panes=options&8?12:options&2?6:3;
    wallWave=input.waveform??[];
    spinTime+=clamp(input.dt??1/60,0,.07)*(.33+energy*.80+attack*.62);
    levels=audio.spectrum;
    const audioDt=clamp(input.analysisDt??input.dt??1/60,0,.1);
    energy=mix(energy,clamp(audio.phrase),-Math.expm1(-audioDt/.24));
    const accent=clamp(audio.attack[0]);
    attack=mix(attack,accent,-Math.expm1(-audioDt/(accent>attack?.07:.2)));
    const keys=input.keyboard;
    const id=nextEvent();
    const vertical=isVertical(id);
    if(keys?.pressed(vertical?'ArrowDown':'ArrowLeft'))choose(-1);
    if(keys?.pressed(vertical?'ArrowUp':'ArrowRight'))choose(1);
    if(keys?.down('KeyF')||input.mouse?.clicked)fire();
    w=width;h=height;used=0;
    if(colors.size>1200)colors.clear();
    const pos=flight(t), z=t*speed;
    bendCache.clear();sectionCache.clear();
    cx=w*.5;cy=h*.5;f=h*.80;camZ=z;
    const camera=center(camZ), ahead=center(z+16);
    camX=camera[0]+pos[0];camY=camera[1]+pos[1];
    const pass=Math.max(0,Math.round((t-first)/interval));
    const phase=t-eventTime(pass);
    // Commit to the roll before entering the gate. Finish any turn
    // already under way if the motion preference changes mid-flight.
    if(s.rollPass!==pass||phase<=-1.68){
      s.rollPass=pass;s.rollEnabled=!input.reducedMotion;
    }
    const spin=s.rollEnabled&&pass%4===1 ? smooth((phase+1.68)/2.05)*Math.PI*2*(pass%8===1?1:-1) : 0;
    const shake=input.reducedMotion?0:(.0013+.004*attack+.006*Math.exp(-phase*phase*(input.presetParams?.aperturePassageShakeProfile??18)))*(input.presetParams?.cameraShake??1);
    cx+=h*shake*noise(t*23,71);
    cy+=h*shake*noise(t*29,72);
    const roll=spin+(s.rollEnabled?(input.presetParams?.apertureRollDepth??.15):0)*Math.sin(pos[2])+.45*shake*noise(t*14,73);
    rollCos=Math.cos(roll);rollSin=Math.sin(roll);
    lookX=(ahead[0]-camera[0])/16;lookY=(ahead[1]-camera[1])/16;
    tunnel();
    const focus=Math.max(0,Math.floor((t-first-.63)/interval)+1);
    for(let i=Math.max(0,focus-1);i<=focus+1;i++)drawBranches(i);
    // Painter order keeps the escort behind the gate until it opens.
    const planes=options&32?[{depth:z+.76*speed,side:-1},{depth:z+.48*speed,side:1}]:[];
    for(let i=focus+2;i>=Math.max(0,focus-1);i--){
      const depth=eventTime(i)*speed;
      if(depth>=z)planes.push({depth,gate:i});
    }
    planes.sort((a,b)=>b.depth-a.depth);
    for(const plane of planes){
      if(plane.side)escort(plane.side);
      else obstacle(plane.gate);
    }
    if(options&128)drawHud(focus,pos);
    drawFire();
    for(let i=focus;i>=Math.max(0,focus-1);i--)
      if(eventTime(i)*speed<z)obstacle(i);
    shape([[0,0],[w,0],[w,h],[0,h]],rgba('#05091091'),[4,0,0,0],square);
    if(options&128)cockpit(focus,audio);
    if(focus>3&&Math.floor((previousTime-first-.63)/interval)+1<focus){
      for(const history of [routeChoice,damage,scanCache]){
        for(const index of history.keys())if(index<focus-2)history.delete(index);
      }
    }
  }
  s.iris={surface,update};
  s.dispose=()=>{
    gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {surface,update}=s.iris;
const {gl,canvas}=surface;
const scale=a.shaderScale??1;
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;
if(canvas.height!==height)canvas.height=height;
gl.viewport(0,0,width,height);
update(a,width,height,window.avsShaderAudio(a,s));
if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'shader-aperture-run');
else surface.renderScene();
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
