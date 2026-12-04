const width=p.width,height=p.height,size=Math.min(width,height);
const dt=Math.min(.06,a.dt??1/60),bands=Object.values(a.groups||{}).filter(group=>group.enabled);
const channels=24,limit=480,interval=1/72;
if(!s.pen){
 const rows=[];
 for(let j=limit-1;j>0;j--){
  const time=-j*interval;
  const angles=Float32Array.from({length:channels},(_,i)=>.035*Math.sin(time*Math.PI*2*(1.15+i*.052)));
  rows.push({time,angles});
 }
 s.pen={phase:new Float32Array(channels),level:new Float32Array(channels),rows,elapsed:0,clock:0};
}
const pen=s.pen;
const fallback=[a.bass||0,a.mid||0,a.treble||0];
for(let i=0;i<channels;i++){
 const frequency=55*Math.pow(8800/55,(i+.5)/channels);
 const band=bands.find(group=>frequency>=group.low&&frequency<group.high);
 const bin=frequency/(a.binHz||24);
 const left=Math.floor(bin),fraction=bin-left;
 const fft=(a.spectrum?.[left]||0)*(1-fraction)+(a.spectrum?.[left+1]||0)*fraction;
 const grouped=band?(a.visualLevel?a.visualLevel(band.db??-120):((band.db??-120)+80)/55):fallback[Math.floor(i*3/channels)];
 const level=Math.max(fft*.86,grouped*.74);
 const target=.04+.96*Math.min(1,Math.max(0,level));
 pen.level[i]+=(target-pen.level[i])*(1-Math.exp(-dt/.14));
}
pen.elapsed+=dt;pen.clock+=dt;
while(pen.elapsed>=interval){
 pen.elapsed-=interval;
 const angles=new Float32Array(channels);
 for(let i=0;i<channels;i++){
  pen.phase[i]=(pen.phase[i]+Math.PI*2*(1.15+i*.052+pen.level[i]*.52)*interval)%(Math.PI*2);
  angles[i]=Math.sin(pen.phase[i])*pen.level[i]*.84;
 }
 pen.rows.push({time:pen.clock-pen.elapsed,angles});
 if(pen.rows.length>limit)pen.rows.shift();
}
const yaw=.31+Math.sin(pen.clock*.22)*.24,cos=Math.cos(yaw),sin=Math.sin(yaw);
function project(sample,track){
 const angle=sample.angles[track],age=pen.clock-sample.time;
 const x=.9-age*.32+(1-Math.cos(angle))*.37;
 const y=Math.sin(angle)*.39;
 const z=(track-(channels-1)/2)*.032;
 const across=x*cos-z*sin,depth=x*sin+z*cos;
 const scale=size/(1.67+.36*depth);
 return [width*.5+across*scale,height*.5-(y+depth*.46)*scale];
}
p.background(6,8,17);
const ctx=p.drawingContext;
ctx.save();
const halo=ctx.createRadialGradient(width*.52,height*.53,0,width*.52,height*.53,size*.76);
halo.addColorStop(0,'#203554');halo.addColorStop(.62,'#101f36');halo.addColorStop(1,'#060811');
ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);ctx.restore();
p.stroke(75,123,170,36);p.strokeWeight(1);
const baseline=new Float32Array(channels).fill(-.66);
for(let i=0;i<channels;i+=2){
 const near=project({angles:baseline,time:pen.clock},i);
 const far=project({angles:baseline,time:pen.clock-6.6},i);
 p.line(...near,...far);
}
for(let i=0;i<=12;i++){
 const sample={angles:baseline,time:pen.clock-i*.55};
 p.line(...project(sample,0),...project(sample,channels-1));
}
p.noFill();
p.colorMode(p.HSB,360,100,100,255);
const stride=(a.renderScale??1)<.65?4:2;
for(let i=channels-1;i>=0;i--){
 const hue=184+i*10;
 const level=pen.level[i];
 for(const [weight,alpha] of [[7,12+level*25],[2.1,35+level*58],[.85,74+level*145]]){
  p.strokeWeight(weight);
  for(let section=0;section<4;section++){
   const start=Math.floor(section*pen.rows.length/4),end=Math.min(pen.rows.length,Math.ceil((section+1)*pen.rows.length/4)+stride);
   p.stroke(hue,weight>2?80:45,100,alpha*(.22+.26*section));
   if(section===3&&weight<1){
    ctx.shadowColor=`hsla(${hue},86%,66%,.40)`;
    ctx.shadowBlur=4+level*5;
   }
   p.beginShape();
   for(let j=start;j<end;j+=stride)p.vertex(...project(pen.rows[j],i));
   p.endShape();
   ctx.shadowBlur=0;
  }
 }
}
p.colorMode(p.RGB,255);
