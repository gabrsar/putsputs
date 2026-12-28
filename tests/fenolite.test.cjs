const test=require('node:test'),assert=require('node:assert/strict');
require('../fenolite-circuit.js');
const {encode,drive,branches,traces,power,ground,controllers,pads,detector}=global.FenoliteCircuit;
test('24 saídas independentes, portas D e B ativas em nível baixo',()=>{
 for(let v=0;v<4096;v++){
  assert.equal(drive(v,0),v);
  assert.equal(drive(0,v),v*4096);
  assert.equal(drive(v,4095-v),v+(4095-v)*4096);
 }
 const ports=[];
 assert.equal(drive(4095,4095,ports),0xffffff);assert.deepEqual(ports,[0x3c00,0x3c00]);
 for(let i=0;i<12;i++){
  drive(1<<i,1<<i,ports);
  const bits=[0,1,2,3,4,14,15,5,6,7,8,9];
  assert.deepEqual(ports,[65535^(1<<bits[i]),65535^(1<<bits[11-i])]);
 }
});
test('Limiar inclusivo e saturação em barra e ponto',()=>{
 for(const [i,x] of [-20,-10,-7,-5,-3,-1,0,1,2,3,4,5].entries()){
  assert.equal(encode(x-.001,false),2**i-1);
  assert.equal(encode(x,false),2**(i+1)-1);
  assert.equal(encode(x,true),2**i);
 }
 for(const db of [-Infinity,NaN,-21])assert.equal(encode(db,false),0);
 assert.equal(encode(20,false),4095);assert.equal(encode(20,true),2048);
});
test('Detector do app, silêncio, L/R e queda após o corte',()=>{
 const read=detector(),o={ledGain:1};
 const frame=(l,r)=>({stereo:{available:true,left:{rms:l},right:{rms:r}}});
 assert.equal(read(frame(.35,0),o,.02),127);
 for(let i=0;i<60;i++)read({},o,1/60);
 assert.equal(read(frame(0,.7),o,.02),4095<<12);
 assert.equal(read({}, {ledTest:1,ledDb:5},0),0xffffff);
 assert.equal(read({}, {ledTest:1,ledDb:-21},0),0);
 assert.equal(detector()({level:.35},o,.02),127|(127<<12));
});
test('Cobre reconstruído sem usar os nomes das redes para estabelecer contato',()=>{
 assert.equal(branches.length,24);
 assert.equal(pads.length,190);
 for(const {points:[[x,y],[u,v]]} of traces)assert.ok(x===u||y===v,'trilha fora da grade ortogonal');
 const segments=traces.map(t=>[...t.points.flat(),t.width/2]);
 const rect=([x,y,u,v,r])=>[Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v),r];
 const shapes=[...pads.map(({x,y})=>[x,y,x,y,.94]),...segments].map(rect);
 const nets=shapes.map((_,i)=>i);
 const intended=i=>i<pads.length?pads[i].net:traces[i-pads.length].net;
 for(let i=0;i<shapes.length;i++){
  const [x,y,u,v,r]=shapes[i];assert.ok(x-r>=-53&&u+r<=53&&y-r>=-54&&v+r<=54);
  for(const mx of [-42,42])for(const my of [-46,46]){
   assert.ok(Math.hypot(Math.max(0,x-mx,mx-u),Math.max(0,y-my,my-v))-r>2.25,'furo de montagem');
  }
  for(let j=0;j<i;j++){
   const [a,b,c,d,s]=shapes[j];
   const gap=Math.hypot(Math.max(0,x-c,a-u),Math.max(0,y-d,b-v))-r-s;
   if(intended(i)!==intended(j))assert.ok(gap>.35,`${intended(i)} ${shapes[i]} / ${intended(j)} ${shapes[j]} folga ${gap}`);
   if(gap>0)continue;
   const merge=nets[i];nets.forEach((m,k)=>{if(m===merge)nets[k]=nets[j]});
  }
 }
 const net=p=>nets[pads.indexOf(p)];
 const seen=new Map();
 nets.forEach((n,i)=>{
  if(seen.has(intended(i)))assert.equal(n,seen.get(intended(i)),intended(i)+' aberto');
  seen.set(intended(i),n);
 });
 assert.equal(new Set(nets).size,seen.size);assert.equal(seen.size,78);
 for(const {k,pins:p,parts,input,shield} of controllers){
  assert.equal(p.length,29);
  assert.equal(net(p[7]),net(power));assert.notEqual(net(p[20]),net(power));
  for(const n of [8,22])assert.equal(net(p[n]),net(ground));
  assert.equal(net(shield),net(ground));
  const component=(kind,a,b)=>assert.ok(parts.some(c=>c.kind===kind&&net(c.a)===net(a)&&net(c.b)===net(b)),kind);
  component('10k',power,p[1]);component('10k',power,p[23]);component('10k',ground,p[23]);
  component('10u',input,p[23]);component('100n',p[21],ground);component('100n',p[20],ground);component('10uH',p[20],power);
  component('bypass',power,ground);component('47u',power,ground);
  assert.notEqual(net(p[23]),net(controllers[1-k].pins[23]));
  for(let n=1;n<=28;n++){
   const j=n<=14?n-1:28-n;
   assert.ok(Math.abs(p[n].x-(k?-1:1)*(-20.32+j*2.54))<1e-6);
   assert.equal(p[n].y,(k?-1:1)*(n<=14?30:37.62));
  }
 }
 for(const [j,b] of branches.entries()){
  assert.equal(b.id,j);assert.equal(b.k,+(j>=12));
  const pin=[2,3,4,5,6,9,10,11,12,13,14,15][b.k?23-j:j];
  assert.equal(b.pin,pin);assert.equal(net(b.r2),net(controllers[b.k].pins[pin]));
  assert.equal(b.color,[0,0,0,0,0,0,0,1,1,1,2,2][j%12]);
  assert.ok(Math.abs(b.a.y)<Math.abs(b.c.y));
  assert.ok(Math.abs(Math.abs(b.a.y-b.c.y)-2.54)<1e-6);
  assert.ok(Math.abs(Math.abs(b.r1.y-b.r2.y)-10.16)<1e-6);
  assert.equal(net(b.a),net(power));assert.equal(net(b.c),net(b.r1));
  assert.equal(new Set([net(power),net(b.c),net(b.out)]).size,3);
  assert.ok(5.25**2/(b.ohms*.95)<.25);
  assert.ok(7*5.25/(b.ohms*.95)<.1);
 }
});
test('Senoide, onda quadrada, ganho na captura e pausa com amostras antigas',()=>{
 const wave=Float32Array.from({length:960},(_,i)=>.35*Math.SQRT2*Math.sin(i*Math.PI/24));
 const square=wave.map((_,i)=>i%2?.35:-.35);
 const stereo=(waveform,gain=1)=>({available:true,left:{waveform,rms:.35*gain},right:{rms:0}});
 for(const [samples,mask] of [[wave,127],[square,15]]){
  const read=detector(),o={ledGain:1};
  const local={stereo:stereo(samples),audioMode:'live'};
  assert.equal(read(local,o,.03),mask);
  assert.equal(detector()({stereo:stereo(samples),stereoInputGain:2,audioMode:'remote'},o,.03),
   detector()({stereo:stereo(samples,2),audioMode:'live'},o,.03));
  for(let i=0;i<80;i++)read(local,{...o,ledMode:1},1/60);
  assert.equal(read(local,{...o,ledMode:1},0),64);
  global.avsPlayer={isPaused:true,sequenceTrack:{}};
  try{
   for(let i=0;i<80;i++)read(local,o,1/60);
   assert.equal(read(local,o,0),0);
  }finally{delete global.avsPlayer}
  assert.equal(read(local,o,.03),mask);
 }
});
