// Run with the local server on port 7777. Use a fresh browser profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const base='http://localhost:7777/';
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.goto(base+'?preset=analog-rhythm');
  await page.waitForSelector('#stage canvas.direct-webgl-stage',{timeout:10000});
  assert.equal(await page.locator('#error').textContent(),'');
  await page.goto(base+'tests/vfd.html');
  const frames=await page.evaluate(async()=>{
   const draw=new Function('p','a','s',await (await fetch('/presets/analog-rhythm.js')).text());
   const p={width:480,height:270},s={preparing:true};
   let canvas;
   const a={analysisDt:.05,directWebGL:true,presentWebGL:c=>canvas=c,level:.12,
    spectrum:new Float32Array(512).fill(.55),binHz:45,waveform:Float32Array.from({length:2048},(_,i)=>Math.sin(i*.04)*.35),
    presetParams:{duration:4}};
   draw(p,a,s);s.preparing=false;
   const {gl,program}=s.linked,cam=gl.getUniformLocation(program,'cam');
   const shutter=gl.getUniformLocation(program,'shutter');
   const lens=gl.getUniformLocation(program,'lens');
   const depths=[],tilts=[];
   const visited=new Set(),directions=new Set();
   function advance(count){
    let blur=0;
    for(let j=0;j<count;j++){
     draw(p,a,s);
     const view=gl.getUniform(program,cam);
     if(view[3]===0){
      depths.push(view[2]);tilts.push(gl.getUniform(program,lens)[2]);
     }
     if(view[3]>1){
      const [x,y]=gl.getUniform(program,shutter);
      if(Math.abs(y)>.8)directions.add(y<0?'up':'down');
      if(Math.abs(x)>.25&&Math.abs(y)>.1)directions.add('diagonal');
     }else visited.add(Math.floor(view[0]/800)+4*Math.floor(view[1]/480));
     blur=Math.max(blur,view[3]);
    }
    if(!canvas||gl.getError())throw Error('WebGL failed');
    return {x:gl.getUniform(program,cam)[0],blur};
   }
   const vu=advance(60),vfd=advance(60),crt=advance(105);
   const xy=advance(105);
   p.width=160;p.height=90;
   advance(1200);
   const auto=[...visited];
   const range=[Math.min(...depths),Math.max(...depths),Math.min(...tilts),Math.max(...tilts)];
   a.presetParams={angles:0,still:1,shot:5};advance(1);
   const flat=Array.from(gl.getUniform(program,lens));
   if(flat[2]||flat[5]||flat[1])throw Error('Front view is tilted');
   a.presetParams={transition:3,shot:5};advance(10);
   a.presetParams.shot=1;advance(10);
   a.presetParams={still:1,shot:2};
   const still=advance(1);
   // Sample just outside an isolated LED. Subtract the unlit face and glass.
   p.width=321;p.height=201;advance(1);
   const uniform=name=>gl.getUniformLocation(program,name);
   gl.uniformMatrix3fv(lens,false,[1,0,0,0,1,0,0,0,1]);
   gl.uniform3f(uniform('relief'),0,0,0);
   gl.uniform4f(uniform('optics'),1,0,0,0);
   gl.uniform4f(cam,1200,664,100.5,0);
   const levels=new Float32Array(68);
   function sample(peak){
    levels[65]=peak;gl.uniform2fv(uniform('band'),levels);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const pixel=new Uint8Array(4);
    return [[-20,0],[20,0],[0,-44],[0,44]].map(([x,y])=>{
     gl.readPixels(160+x,100+y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     return pixel[0];
    });
   }
   const dark=sample(0),halo=sample(.5).map((v,i)=>v-dark[i]);
   if(Math.min(...halo)<8||Math.abs(halo[0]-halo[1])>2||Math.abs(halo[2]-halo[3])>2)
    throw Error('Unbalanced halo '+halo);
   s.dispose();
   return {vu,vfd,crt,xy,still,auto,range,halo,directions:[...directions]};
  });
  assert.ok(frames.vu.x<800&&!frames.vu.blur);
  assert.ok(frames.vfd.x>1600&&frames.vfd.x<2400&&frames.vfd.blur>0);
  assert.ok(frames.crt.x>2400&&frames.crt.blur>0);
  assert.ok(frames.xy.x>2400&&frames.xy.blur>0);
  assert.equal(frames.auto.length,8);
  const [near,far,left,right]=frames.range;
  assert.ok(near<180&&far>350&&left<-.08&&right>.08);
  for(const direction of ['down','up','diagonal'])assert.ok(frames.directions.includes(direction));
  assert.equal(frames.still.x,1190);
  assert.equal(frames.still.blur,0);
  console.log(frames);
 }finally{await browser.close()}
})();
