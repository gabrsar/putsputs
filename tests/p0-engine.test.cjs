const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
test('worklet publishes the latest mono window with two transfer slots',()=>{
 let Processor;
 const packets=[];
 const env={sampleRate:48000,currentTime:0,registerProcessor:(_,ctor)=>Processor=ctor,
  AudioWorkletProcessor:class{constructor(){this.port={postMessage:data=>packets.push(data)};}}};
 vm.runInNewContext(read('analysis-worklet.js'),env);
 const tap=new Processor({processorOptions:{size:512}});
 function block(value,n){
  const data=new Float32Array(128).fill(value);
  while(n--){tap.process([[data]]);env.currentTime+=128/48000;}
 }
 block(.25,125);
 assert.equal(packets.length,2);
 assert.equal(packets[0].inputLevel.rms,.25);
 assert.equal(packets[0].inputLevel.crestDb,0);
 tap.port.onmessage({data:packets[0].wave});
 block(-.5,7);
 assert.equal(packets[2].sequence,21);
 assert.ok(packets[2].wave.every(x=>x===-.5));
 assert.equal(packets[2].inputLevel.peak,.5);
 assert.equal(tap.process([[]]),false);
});
test('a 60 Hz interface cannot mask a 30 Hz shader worker',()=>{
 const env={window:{devicePixelRatio:1},document:{},performance};
 vm.runInNewContext(read('render-quality.js'),env);
 const output={},q=env.createRenderQuality({value:'auto'},{},output);
 const p={width:1920,height:1080,deltaTime:1000/60,pixelDensity(){},drawingContext:{}};
 q.reset(p);
 for(let i=0;i<92;i++)q.observe(p,true,false,false,false,Math.floor(i/2));
 q.apply(p,{nativeShader:true,directWebGL:true});
 assert.equal(output.shaderScale,.5);
 assert.equal(output.qualityReason,'scale-down');
});
test('GPU timer avoids stalls, discards disjoint samples and releases its query',()=>{
 const source=read('shader-studio.js');
 const timer=vm.runInNewContext(source.replace('return {template,isShader,','return {createGpuTimer,template,isShader,')+'\nShaderStudio.createGpuTimer');
 assert.equal(timer({getExtension:()=>null}),undefined);
 let available=false,disjoint=false,active=false,reads=0,deleted=0;
 const gl={getExtension:()=>({TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}),isContextLost:()=>false,
  QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,createQuery:()=>({}),deleteQuery(){deleted++;},
  beginQuery(){assert.ok(!active);active=true;},endQuery(){active=false;},
  getParameter:()=>disjoint,getQueryParameter(_,field){
   if(field===3)return available;
   assert.ok(available&&!disjoint);reads++;return 5500000;
  }};
 const t=timer(gl);
 function sample(){for(let i=0;i<8;i++)if(t.begin())t.end();}
 sample();sample();assert.equal(reads,0);
 available=true;sample();assert.equal(t.ms,5.5);
 disjoint=true;sample();assert.equal(t.ms,undefined);assert.equal(reads,1);
 t.dispose();assert.equal(deleted,1);
});
