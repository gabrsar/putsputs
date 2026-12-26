const test=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const construct=new Function(src.slice(src.indexOf('function constructCurve'))+';return constructCurve')();
test('recursive curves have bounded orders and matching vertex counts across audio endpoints',()=>{
 for(const [shape,n,count] of [[8,4,6480],[16,5,3072],[32,12,4095],[128,13,8192],[256,12,4096],[512,5,16807]]){
  for(const bend of [0,1]){
   const path=construct(shape,n,bend);
   assert.equal(path.length,count*5);
   assert.ok(path.every(Number.isFinite));
   if(shape===16)assert.ok(Math.hypot(path[0]-path.at(-3),path[1]-path.at(-2))<1e-5);
  }
 }
});
const draw=new Function('p','a','s','window','ShaderStudio',src);
function frame(shape,response,level){
 const result={},state={curves:{draw(p,a,m,id,order,warp,palette,time,zoom){Object.assign(result,{order,warp,palette,time,zoom})},dispose(){}}};
 const shader={setUniform(k,v){result[k]=v},draw(){}};
 const api={avsShaderAudio:()=>({body:[level,level,level],spectrum:Array(12).fill(level)}),avsFractalBungee:(s,dt,v)=>v};
 for(let i=0;i<30;i++)draw({width:800,height:600},{dt:.01+level*.02,analysisDt:1/60,shaderScale:1,presetParams:{model:shape|response}},state,api,{compile:()=>shader});
 return result;
}
test('single-channel responses isolate color, formula, depth and independent animation',()=>{
 for(const shape of [0,4,64]){
  for(const mode of [1024,2048,4096,8192]){
   const a=frame(shape,mode,0),b=frame(shape,mode,.8);
   assert.equal(a.time,b.time);
   if(shape===64){
    for(const [key,id] of [['warp',1024],['palette',2048],['order',4096]])assert.equal(a[key]!==b[key],mode===id);
   }else{
    assert.equal(a.cameraZoom!==b.cameraZoom,mode===4096);
    assert.equal(a.reaction[0]!==b.reaction[0],mode===1024);
    assert.equal(a.reaction[1]!==b.reaction[1],mode===2048);
    if(mode!==1024)assert.deepEqual(a.juliaParameter,b.juliaParameter);
   }
   if(mode===8192)assert.deepEqual(a,b);
  }
 }
});

test('each array channel responds independently and variants survive silence',()=>{
 for(const shape of [0,4]){
  for(const [i,flag] of [65536,131072,262144].entries()){
   const {arrayMotion}=frame(shape,flag|524288,.8);
   assert.deepEqual(Array.from(arrayMotion,x=>x>0),[i===0,i===1,i===2,true]);
  }
  assert.deepEqual(Array.from(frame(shape,8192|524288,.8).arrayMotion),[0,0,0,1]);
 }
});
test('spin history replays the same gesture in seconds across frame rates and wraparound',()=>{
 const api={};
 const source=require('node:fs').readFileSync(require.resolve('../music-window.js'),'utf8');
 new Function('window',source.slice(source.indexOf('window.avsSpinTrail=')))(api);
 for(const fps of [30,60,120]){
  const state={},angles=[0];
  for(let i=1;i<=fps*5;i++){
   const sample=api.avsSpinTrail(state,{},.35,i%fps===0?1:0,1/fps);
   angles.push(sample(0));
   for(const delay of [.8,2]){
    assert.ok(Math.abs(sample(delay)-angles[Math.max(0,i-delay*fps)])<1e-6);
   }
  }
  assert.ok(angles.at(-1)>1);
  assert.equal(api.avsSpinTrail(state,{reducedMotion:true},1,1,1/fps)(0),0);
 }
});
const refine=new Function(src.slice(src.indexOf('function constructCurve'))+';return refinement')();
const [locate,ranges,budget]=new Function(src.slice(src.indexOf('function constructCurve'))+
 ';return [hilbertOrigin,hilbertRanges,hilbertOrder]')();
test('Hilbert traverses every cell once, with one continuous orthogonal path during subdivision',()=>{
 for(let n=3;n<=10;n++){
  const size=2**n,grid=refine(64,n),parent=refine(64,n-1),cells=new Uint8Array(size*size);
  assert.equal(grid.length,2*size*size);
  let bridges=0;
  for(let j=0;j<grid.length;j+=2){
   const x=grid[j],y=grid[j+1],slot=(j>>3)*2;
   assert.ok(x<size&&y<size&&!cells[x+size*y]);
   cells[x+size*y]=1;
   assert.ok((x>>1)===parent[slot]&&(y>>1)===parent[slot+1]);
   if(!j)continue;
   const u=grid[j-2],v=grid[j-1];
   assert.ok(Math.abs(x-u)+Math.abs(y-v)===1);
   if((x>>1)!==(u>>1)||(y>>1)!==(v>>1))bridges++;
  }
  assert.equal(bridges,size*size/4-1);
  const a=[],b=[];
  for(let i=0;i<=80;i++){
   locate(grid,0,i/80,a);locate(parent,1,i/80,b);
   assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8);
  }
 }
});
test('Hilbert tile culling includes the visible path and its bridges in rotated close-ups',()=>{
 for(const n of [8,9,10]){
  const grid=refine(64,n);
  for(const [angle,x,y,w,h] of [[.39,.57,-.38,.37,.21],[-.64,-.3,.58,.23,.49],[.1,0,0,.5,.29]]){
   const c=Math.cos(angle),s=Math.sin(angle),runs=ranges(grid,n,[x,y,c,s],w,h);
   let drawn=0;
   for(let j=0;j<runs.length;j+=2)drawn+=runs[j+1]-runs[j];
   assert.ok(drawn>0&&drawn<grid.length/3);
   const point=[];
   for(let i=0;i<=8192;i++){
    const t=i/8192;
    locate(grid,1,t,point);
    const a=point[0]-x,b=point[1]-y;
    if(Math.abs(c*a-s*b)>w||Math.abs(s*a+c*b)>h)continue;
    const step=Math.min(grid.length/2-2,Math.floor(t*(grid.length/2-1)));
    assert.ok(runs.some((start,j)=>j%2===0&&start<=step&&step<runs[j+1]));
   }
  }
 }
});
test('Hilbert detail follows projected size and quality with slow recovery after frame pressure',()=>{
 const s={order:9,detail:1,lens:{zoom:7}},a={shaderTier:3,renderFrameMs:5};
 const goal=side=>budget(s,a,1/60,1,side,true);
 assert.equal(goal(2160),10);
 assert.ok(goal(390)<goal(1080)&&goal(1080)<goal(2160));
 a.shaderTier=0;assert.equal(goal(2160),6);
 a.shaderTier=3;a.renderFrameMs=16;
 for(let i=0;i<10;i++)assert.equal(goal(2160),10);
 for(let i=0;i<14;i++)goal(2160);
 assert.equal(goal(2160),8);
 a.renderFrameMs=4;
 for(let i=0;i<350;i++)assert.equal(goal(2160),8);
 for(let i=0;i<20;i++)goal(2160);
 assert.equal(goal(2160),9);
 assert.equal(budget(s,a,1/60,1,2160,false),3);
});
test('folds and coastline preserve their anchors and parent-child joints',()=>{
 for(const [shape,min,max] of [[16,2,5],[128,8,13],[256,7,12],[512,2,5]]){
  for(let n=min;n<=max;n++){
   const pair=refine(shape,n);
   for(const [i,j] of [[0,4],[1,5],[-10,-6],[-9,-5]])assert.ok(Math.abs(pair.at(i)-pair.at(j))<1e-6);
   for(let i=12;i<pair.length;i+=12)for(const k of [0,1,4,5]){
    assert.ok(Math.abs(pair[i+k]-pair[i+k-10])<1e-6);
   }
   if(shape===16)for(const k of [0,1,4,5])assert.ok(Math.abs(pair[k]-pair.at(k-10))<1e-6);
  }
 }
});
test('branches share the root and the same travel distance at each fork across generations',()=>{
 const full=construct(32,12),trunk=construct(32,7);
 assert.deepEqual(full.slice(0,5),trunk.slice(0,5));
 assert.equal(full[9],1);
 assert.equal(full[2],full[5]);assert.equal(full[3],full[6]);
 const right=5*2**11;
 assert.equal(full[2],full[right]);assert.equal(full[3],full[right+1]);
 assert.equal(full[9],full[right+4]);
});
test('one sustained attack cannot launch repeated waves, silence and reduced motion suppress them',()=>{
 const sound={body:[.8,.4,.1],attack:[1,0,0],phrase:.6,center:.5};
 const api={avsShaderAudio:()=>sound};
 const args={dt:.05,analysisDt:.05,shaderScale:1,presetParams:{model:66}};
 const state={curves:{draw(){}}};
 const tick=()=>draw({width:1280,height:720},args,state,api);
 for(let i=0;i<100;i++)tick();
 assert.equal(state.accent,1);assert.equal(state.order,5);
 sound.attack[0]=0;tick();sound.attack[0]=1;tick();
 assert.equal(state.accent,2);assert.ok(state.waves[2]>4);
 args.reducedMotion=true;const pos=state.travel;
 tick();assert.equal(state.travel,pos);assert.equal(state.order,3);
 assert.equal(state.waves[1]+state.waves[3],0);
 args.reducedMotion=false;args.presetParams.model=64|8192;
 for(let i=0;i<60;i++)tick();
 assert.equal(state.order,3);assert.equal(state.accent,2);
 assert.equal(state.drive+state.color+state.detail,0);
});
const light=new Function(src.slice(src.indexOf('function constructCurve'))+';return hilbertLight')();
const alpha=(layer,t)=>layer.strip[4*Math.round(t*(layer.strip.length/4-1))+3];
test('Hilbert assigns 36 distinct sites with the four lowest bands near the spatial centre',()=>{
 for(const seed of [0,7,1337,2918]){
  const {sites}=light(seed);
  assert.deepEqual(sites,light(seed).sites);
  assert.deepEqual(sites,light(seed+1).sites);
  assert.equal(new Set(sites.flat()).size,36);
  for(const s of sites){
   assert.equal(s.length,3);
   assert.equal(new Set(s.map(t=>Math.floor(t*4))).size,3);
  }
  for(const n of [3,4,7,9]){
   const grid=refine(64,n),point=[];
   for(const t of sites.slice(0,4).flat())for(const pos of [t,1-t]){
    locate(grid,1,pos,point);
    assert.ok(Math.hypot(...point)<.46);
   }
   for(const t of sites.slice(4).flat()){
    locate(grid,1,t,point);
    assert.ok(Math.hypot(...point)>.39);
   }
  }
 }
});
test('Hilbert resolves 36 stable FFT regions and follows pitch within each region',()=>{
 function tone(n,fraction,span=1,seed=7){
  const layer=light(seed),fft=new Float32Array(20001),spectrum=new Float32Array(12);
  spectrum[Math.floor(n/3)]=.75;
  fft[Math.round(25*800**((n+fraction)/36))]=1;
  layer.advance({spectrum},1/60,1/60,5,true,true,0,span,fft,1);
  const i=layer.levels.findIndex(x=>x>.5);
  assert.equal(i,Math.floor(n/3)+12*(n%3));
  return layer.address[i];
 }
 const cells=new Set();
 for(let n=0;n<36;n++){
  const lo=tone(n,.2),hi=tone(n,.8),center=tone(n,.2,0);
  assert.ok(lo<center&&hi>center);
  assert.equal(lo,tone(n,.2,1,42));
  assert.equal(Math.floor(lo*64),Math.floor(hi*64));
  cells.add(Math.floor(lo*64));
 }
 assert.equal(cells.size,36);
});
test('a sustained pitch slide moves the filament while the attack keeps its own address',()=>{
 const layer=light(17),spectrum=new Float32Array(12),fft=new Float32Array(10000);
 spectrum[6]=.36;
 function pitch(f){
  fft.fill(0);fft[Math.round(25*800**((18+f)/36))]=1;
  // Isolate the pitch offset by holding the independent orbit clock.
  layer.advance({spectrum},1/60,1/60,6,true,true,0,1,fft,1,0);
 }
 pitch(.12);
 const from=layer.address[6],to=layer.sites[6][0]+.38/64;
 for(let n=0;n<90;n++)pitch(.12);
 assert.ok(alpha(layer,from)>70&&alpha(layer,to)===0);
 for(let n=0;n<30;n++)pitch(.88);
 assert.equal(layer.address[6],from);
 assert.ok(alpha(layer,to)>70&&alpha(layer,from)===0);
 assert.equal(layer.burst[2],0);
});
test('a 30 s orbit rotates each FFT region in quarter turns while keeping bass in the centre',()=>{
 const grid=refine(64,3),fft=new Float32Array(20001),spectrum=new Float32Array(12);
 for(let j=0;j<36;j++)fft[Math.round(25*800**((j+.5)/36))]=1;
 const xy=t=>Array.from(grid.subarray(2*Math.floor(t*64),2*Math.floor(t*64)+2));
 for(const fps of [30,60,120]){
  const layer=light(1337),dt=1/fps;
  let expected;
  for(let f=0;f<=30*fps;f++){
   const strike=f%(fps*7.5)===0;
   spectrum.fill(strike?.9:0);
   layer.advance({spectrum},dt,dt,6,true,true,0,0,fft,1);
   if(!strike)continue;
   const actual=Array.from(layer.address,xy);
   assert.equal(new Set(layer.address).size,36);
   if(expected)assert.deepEqual(actual,expected);
   expected=actual.map(([x,y],i)=>{
    assert.equal(Math.hypot(x-3.5,y-3.5)<1.75,i%12<4);
    return [7-y,x];
   });
  }
 }
});
test('held light crosses between nearby cells without dragging the attack around the curve',()=>{
 const layer=light(1337),spectrum=new Float32Array(12);
 spectrum[0]=.45;
 const hold=dt=>layer.advance({spectrum},.05,dt,6,true,true);
 // The innermost ring has four sites. Its first hand-off crosses a long
 // gap in visit order even though the two cells are spatial neighbours.
 const first=layer.sites[0][0],next=layer.sites[1][0];
 for(let i=0;i<75;i++)hold(.05);
 hold(0);
 const a=alpha(layer,first),b=alpha(layer,next);
 assert.ok(a>45&&Math.abs(a-b)<2);
 assert.equal(alpha(layer,(first+next)/2),0);
 const frozen=layer.strip.slice();
 for(let i=0;i<40;i++)hold(0);
 assert.deepEqual(layer.strip,frozen);
 for(let i=0;i<75;i++)hold(.05);
 hold(0);
 assert.equal(alpha(layer,first),0);
 assert.ok(alpha(layer,next)>80);
 assert.equal(layer.address[0],first);
 assert.equal(layer.burst[2],0);
 for(let i=0;i<450;i++)hold(.05);
 hold(0);
 assert.ok(alpha(layer,first)>80&&alpha(layer,next)===0);
});
test('perspective follows the music, accelerates on bass and fades back to silence',()=>{
 const layer=light(1337),spectrum=new Float32Array(12);
 function tick(bass,dt=1/60,impact=true){
  layer.advance({body:[bass,0,0],spectrum},1/60,dt,5,true,impact);
 }
 for(let n=0;n<30;n++)tick(0);
 assert.ok(layer.space.every(x=>!x));
 spectrum[6]=.5;
 for(let n=0;n<60;n++)tick(0);
 const drift=layer.space[0];
 assert.ok(drift>0);
 for(let n=0;n<60;n++)tick(.95);
 assert.ok(layer.space[0]-drift>drift*3);
 const stop=layer.space[0];
 tick(.95,0);
 assert.equal(layer.space[0],stop);
 spectrum.fill(0);
 for(let n=0;n<180;n++)tick(0);
 assert.ok(layer.space[1]<.01);
 tick(1,0,false);
 assert.ok(layer.space.every(x=>!x));
});
test('ordinary Hilbert notes send visible light in both directions without sparks or flash',()=>{
 for(const fps of [30,60,120]){
  const layer=light(1337),grid=refine(64,4),spectrum=new Float32Array(12);
  const reached=new Set();
  for(let f=0;f<=fps*.5;f++){
   spectrum[5]=.22*Math.exp(-f*6/fps);
   layer.advance({spectrum,attack:[0,f?0:.53,0]},1/fps,1/fps,4,true,true);
   assert.equal(layer.project(grid,4,false),0);
   assert.equal(layer.burst[2],0);
   const at=layer.address[5];
   if(!f)assert.ok(alpha(layer,at)>95);
   for(const dir of [-1,1]){
    const path=at+dir*.012;
    if(!f)assert.equal(alpha(layer,path),0);
    if(alpha(layer,path)>45)reached.add(dir);
   }
  }
  assert.equal(reached.size,2);
 }
});
test('Hilbert reserves sparks and optical impacts for the top five percent of distinct strikes',()=>{
 const layer=light(1337),grid=refine(64,4),spectrum=new Float32Array(12);
 const peaks=[];
 for(let i=1;i<=100;i++){
  const level=i%20===0?1:.65;
  for(let frame=0;frame<5;frame++){
   const value=frame?0:level;
   spectrum.fill(value);
   layer.advance({spectrum,attack:[value,value,value]},.05,.05,4,true,true);
   const count=layer.project(grid,4,false);
   if(layer.burst[2]===1){peaks.push(i);assert.ok(count>0);}
   if(i<20){
    assert.equal(count,0);
    assert.equal(layer.flare[3],0);
    if(!frame)assert.ok(alpha(layer,layer.address[1])>80&&alpha(layer,layer.address[1])<200);
   }
  }
 }
 assert.deepEqual(peaks,[20,40,60,80,100]);
});
test('Hilbert flash falls fast, leaves heat at the strike and launches unequal fronts',()=>{
 for(const fps of [30,60,120]){
  const layer=light(7),spectrum=new Float32Array(12),dt=1/fps;
  function tick(value,level){
   spectrum[5]=value;layer.advance({spectrum,attack:[0,value,0]},dt,dt,level,false,true);
  }
  tick(1,4);
  const center=layer.address[5],k=layer.strip.length*center;
  assert.ok(alpha(layer,center)>235&&layer.strip[k]>240);
  for(let i=0;i<fps/10;i++)tick(0,4);
  assert.ok(layer.strip[k]<12&&alpha(layer,center)>85&&alpha(layer,center)<125);
  for(let i=fps/10+1;i<fps*.4;i++)tick(0,4);
  tick(0,5);
  assert.equal(layer.address[5],center);
  assert.ok(alpha(layer,center)>50&&alpha(layer,center)<100);
  const left=alpha(layer,center-.021),right=alpha(layer,center+.016);
  assert.ok(left>50&&right>50&&alpha(layer,center+.021)<.65*left);
  for(let i=0;i<fps*.4;i++)tick(0,5);
  assert.ok(alpha(layer,center)>0&&alpha(layer,center)<45);
  for(let i=0;i<fps*2;i++)tick(1,5);
  assert.equal(layer.project(refine(64,5),5,false),0);
  assert.ok(layer.strip.every(x=>x===0));
 }
});
test('Hilbert fronts cover less actual path length with each finer grid',()=>{
 const rate=new Function(src.slice(src.indexOf('function constructCurve'))+';return hilbertRate')();
 let prev=Infinity;
 for(let n=3;n<=10;n++){
  const length=1.68*(2**n+1);
  assert.ok(rate(n)*length<prev);
  prev=rate(n)*length;
 }
 for(const fps of [30,60,120]){
  let last=Infinity;
  for(let level=3;level<=8;level++){
   const layer=light(7),spectrum=new Float32Array(12);
   for(let frame=0;frame<=fps*.4;frame++){
    spectrum[5]=+(frame===0);
    layer.advance({spectrum,attack:[0,spectrum[5],0]},1/fps,1/fps,level,false,true);
   }
   const size=layer.strip.length/4,center=layer.address[5]*size;
   const peaks=[-1,1].map(dir=>{
    let peak=0,at=0;
    for(let j=0;j<.07*size;j++){
     const power=layer.strip[4*(center+(dir>0?j:-1-j))+3];
     if(power>peak){peak=power;at=j;}
    }
    return at+.5;
   });
   assert.ok(peaks[0]>peaks[1]&&peaks[1]>1);
   const distance=(peaks[0]+peaks[1])*(2**level+1)/size;
   assert.ok(distance<last);
   last=distance;
  }
 }
});
test('a late common transient intensifies the current site without spending the next one',()=>{
 const layer=light(1337),spectrum=new Float32Array(12);
 function tick(level,high){
  spectrum[10]=level;
  layer.advance({spectrum,attack:[0,0,high]},1/60,1/60,5,false,true,0,level<.1?1:0);
 }
 tick(.07,0);
 const at=layer.address[10];
 tick(.12,0);tick(.18,1);
 assert.equal(layer.address[10],at);
 assert.equal(layer.burst[0],Math.fround(at));
 assert.equal(layer.burst[2],1);
 for(let i=0;i<30;i++)tick(0,0);
 assert.equal(layer.burst[2],0);
 assert.ok(alpha(layer,at)>0);
 for(let i=0;i<65;i++)tick(0,0);
 assert.equal(layer.flare[3],0);
 assert.ok(layer.strip.every(x=>x===0));
});
test('Hilbert isolates a strong transient only while in view, with a cooldown and motion gate',()=>{
 const layer=light(1337),spectrum=new Float32Array(12),lines=refine(64,4);
 function tick(value,attack,impact=true){
  spectrum[1]=value;layer.advance({spectrum,attack:[attack,0,0]},.05,.05,4,false,impact,1);
 }
 tick(.6,0);
 assert.equal(layer.burst[2],0);
 for(let j=0;j<4;j++)tick(0,0);
 tick(1,1);
 assert.equal(layer.burst[2],1);
 assert.equal(layer.burst[0],layer.address[1]);
 layer.project(lines,4,false,[.82,.82,1,0],4,1);
 assert.equal(layer.burst[2],0);
 assert.equal(layer.flare[3],0);
 tick(0,0);
 assert.ok(layer.burst[2]>.6);
 for(let j=0;j<10;j++)tick(0,0);
 tick(1,1);
 assert.equal(layer.burst[2],0);
 tick(1,1,false);
 assert.ok(layer.strip.every(x=>x===0));
 assert.equal(layer.project(lines,4,false),0);
});
test('Hilbert keeps color independent of movement and never retriggers a sustained note',()=>{
 const spectrum=new Float32Array(12);spectrum[6]=1;
 const sound={body:[0,.6,0],attack:[0,1,0],spectrum},api={avsShaderAudio:()=>sound};
 let step;
 const state={curves:{draw(...args){step=args.at(-2);}}};
 const tick=(speed,slider=1)=>draw({width:1280,height:720},
  {dt:speed*slider/60,analysisDt:1/60,rhythm:{speed},presetParams:{model:66}},state,api);
 tick(1);
 const layer=state.hilbert,at=layer.address[6];
 assert.ok(alpha(layer,at)>245);
 for(let i=0;i<120;i++)tick(1);
 assert.equal(layer.address[6],at);
 assert.ok(alpha(layer,at)>30&&alpha(layer,at)<140);
 assert.equal(layer.project(refine(64,4),4,false),0);
 tick(1.5);assert.equal(step,1/60);
 tick(1.5,2);assert.equal(step,2/60);
 layer.advance(sound,.05,0,4,true,false);
 const fixed=layer.strip.slice();
 for(let n=0;n<60;n++)layer.advance(sound,.05,0,4,true,false);
 assert.deepEqual(fixed,layer.strip);
 layer.advance(sound,.05,.05,4,false,false);
 assert.ok(layer.strip.every(x=>x===0));
});
test('Hilbert spark origins lie on lit segments during unfolding and in reverse',()=>{
 for(const reverse of [0,1])for(const n of [3,3.3,4.5,5.8,6]){
  const lines=refine(64,Math.ceil(n)),g=n-Math.ceil(n)+1;
  const layer=light(28),spectrum=new Float32Array(12);
  spectrum[1]=spectrum[6]=spectrum[10]=1;
  layer.advance({spectrum,attack:[1,1,1]},.05,.05,n,true,true);
  const count=layer.project(lines,n,reverse);
  assert.ok(count>=45);
  for(let i=0;i<count;i++){
   const px=layer.points[i*6],py=layer.points[i*6+1];
   let found=false;
   const side=2**Math.ceil(n);
   for(let k=0;k<lines.length-2;k+=2){
    const v=j=>-.84+1.68*(lines[k+j]*g/(side-1)+(lines[k+j]>>1)*(1-g)/(side/2-1));
    const dx=v(2)-v(0),dy=v(3)-v(1);
    const u=Math.max(0,Math.min(1,((px-v(0))*dx+(py-v(1))*dy)/(dx*dx+dy*dy)));
    if(Math.hypot(px-v(0)-u*dx,py-v(1)-u*dy)>1e-6)continue;
    const t=(k/2+u)/(lines.length/2-1)*g+((k>>3)*(1-u)+((k+2)>>3)*u)*(1-g)/(lines.length/8-1);
    if(alpha(layer,reverse?1-t:t)>30){found=true;break;}
   }
   assert.ok(found,'order '+n+' direction '+reverse+' spark '+i);
  }
 }
});

test('Hilbert releases fine short-lived sparks and clears them on reduced motion',()=>{
 const layer=light(1337),spectrum=new Float32Array(12),grid=refine(64,4);
 spectrum[5]=.92;
 layer.advance({spectrum,attack:[0,spectrum[5],0]},1/60,1/60,4,true,true);
 const count=layer.project(grid,4,false);
 assert.ok(count>=44);
 for(let i=0;i<count;i++)assert.ok(layer.points[6*i+5]<=1.121);
 spectrum.fill(0);
 // The travelling fronts keep shedding sparks after the initial flash.
 for(let i=0;i<108;i++){
  layer.advance({spectrum,attack:[0,spectrum[5],0]},1/60,1/60,4,true,true);
  layer.project(grid,4,false);
 }
 assert.equal(layer.project(grid,4,false),0);
 spectrum[5]=1;
 layer.advance({spectrum,attack:[0,spectrum[5],0]},1/60,1/60,4,true,true);
 assert.ok(layer.project(grid,4,false)>0);
 layer.advance({spectrum},.05,0,4,true,false);
 assert.equal(layer.project(grid,4,false),0);
});

const camera=new Function(src.slice(src.indexOf('function constructCurve'))+';return hilbertCamera')();
test('Hilbert keeps the full square onscreen and holds its roll independently of the active band',()=>{
 for(const fps of [30,60,120]){
  const eye=camera(),demo=camera();
  const layer={activity:1,address:new Float64Array(12)};
  let positive=0,negative=0;
  for(let i=0;i<70*fps;i++){
   const time=i/fps,angle=eye.angle;
   layer.address.fill(time*4%1);
   layer.activity=time<60?.7:0;
   eye.advance(1/fps,layer,false);
   demo.advance(1/fps,{},true);
   if(time<60){
    assert.equal(eye.angle,demo.angle);
    assert.equal(eye.zoom,demo.zoom);
   }
   const reach=.84*eye.zoom*(Math.abs(Math.sin(eye.angle))+Math.cos(eye.angle));
   assert.ok(reach<1&&eye.zoom>.82&&eye.zoom<=1);
   assert.ok(Math.abs(eye.angle-angle)*fps<.18);
   if(eye.angle===.61)positive++;
   if(eye.angle===-.61)negative++;
  }
  assert.ok(positive>5*fps&&negative>5*fps);
  assert.deepEqual([eye.zoom,eye.angle,eye.mode],[1,0,0]);
 }
});
test('Hilbert camera respects pause, Bungee and reduced motion',()=>{
 const eye=camera();
 for(let i=0;i<660;i++)eye.advance(1/60,{activity:1},false);
 const frozen={...eye};
 eye.advance(0,{activity:0},false);
 assert.deepEqual(eye,frozen);
 const state={curves:{draw(){}}},api={avsShaderAudio:()=>({body:[0,0,0]})};
 for(const [model,reducedMotion] of [[66,false],[64,false],[66,true],[66,false],[16,false]]){
  draw({width:640,height:360},{dt:.03,presetParams:{model},reducedMotion},state,api);
  assert.equal(!!state.lens,model===66&&!reducedMotion);
 }
});
const mirrors=new Function(src.slice(src.indexOf('function constructCurve'))+';return hilbertMirrors')();
test('Hilbert reflections share the grid pitch and the rotated camera through each corner',()=>{
 for(const n of [3,5,8,10])for(const angle of [0,.41,-.56]){
  const pose=[.25,-.37,Math.cos(angle),Math.sin(angle)],gap=1.68/(2**n-1);
  const tiles=new Set();
  const project=([x,y,c,s],a,b)=>[(a-x)*c-(b-y)*s,(a-x)*s+(b-y)*c];
  mirrors(pose,gap,4,4,(eye,sx,sy,tx,ty)=>{
   tiles.add(tx+','+ty);
   assert.equal(sx,tx?-1:1);
   assert.equal(sy,ty?-1:1);
   for(const offset of [tx,ty])if(offset)assert.ok(Math.abs(Math.abs(offset)-1.68-gap)<1e-6);
   for(const [a,b] of [[-.84,-.84],[.84,.84],[.16,-.38]]){
    const [x,y]=project(eye,a,b),[u,v]=project(pose,tx+sx*a,ty+sy*b);
    assert.ok(Math.hypot(x*sx-u,y*sy-v)<1e-6);
   }
  });
  assert.equal(tiles.size,9);
 }
});
test('Hilbert omits invisible reflections and switches axes in portrait',()=>{
 const visible=(w,h)=>{
  const tiles=[];
  mirrors([0,0,1,0],.12,w,h,(_,sx,sy,tx,ty)=>tiles.push([Math.sign(tx),Math.sign(ty)]));
  return tiles;
 };
 assert.deepEqual(visible(.7,.5),[[0,0]]);
 assert.deepEqual(visible(1.8,.6),[[-1,0],[0,0],[1,0]]);
 assert.deepEqual(visible(.6,1.8),[[0,-1],[0,0],[0,1]]);
});
