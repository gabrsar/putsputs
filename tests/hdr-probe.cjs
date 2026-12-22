// Run with make dev active. Sample the lens input before SDR compression.
const {chromium}=require('../lab-src/node_modules/playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage();
  await page.goto('http://localhost:7777/tests/vfd.html');
  for(const path of ['music-window','ink-sheet','shader-studio','shader-finish'])
   await page.addScriptTag({url:'/'+path+'.js'});
  for(const file of fs.readdirSync('presets').filter(x=>/^shader-/.test(x)&&fs.readFileSync('presets/'+x,'utf8').includes('iLensHDR'))){
   const result=await page.evaluate(async file=>{
    const code=await (await fetch('/presets/'+file)).text();
    const shader=ShaderStudio.isShader(code)?ShaderStudio.compile(code):null;
    const state={},draw=shader?.draw??new Function('p','a','s',code);
    const width=512,height=288,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const host={width,height,drawingContext:canvas.getContext('2d')};
    let surface;
    const spectrum=new Float32Array(512);
    const audio={shaderTier:3,shaderScale:1,dt:1/60,analysisDt:1/60,seed:1337,spectrum,binHz:46.875,
     waveform:new Float32Array(1024),presetParams:{model:0},directWebGL:true,presentWebGL(){},
     drawFinishedShader(s,...args){surface=s;window.drawFinishedShader(s,...args);}};
    const stats=[];
    try{
     for(const gain of [.08,.5,.95]){
      for(let i=0;i<512;i++)spectrum[i]=gain*(.7+.3*Math.cos(i*.21));
      for(let i=0;i<30;i++){
       Object.assign(audio,{time:3+stats.length*.5+i/60,level:gain*.32,bass:gain,mid:gain*.72,treble:gain*.55});
       draw(host,audio,shader?false:state);
      }
      const {gl,lens}=surface;
      const data=new Float32Array(width*height*4);
      gl.bindFramebuffer(gl.FRAMEBUFFER,lens.layers[0].framebuffer);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,data);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      if(gl.getError())throw Error('GL read failed');
      let peak=0,hot=0;
      for(let i=0;i<data.length;i+=4){
       const m=Math.max(data[i],data[i+1],data[i+2]);peak=Math.max(peak,m);hot+=m>1;
      }
      stats.push([+peak.toFixed(3),+(100*hot/(width*height)).toFixed(3)]);
     }
    }finally{shader?.dispose();state.dispose?.();}
    return stats;
   },file).catch(e=>{process.exitCode=1;return e.message.slice(0,165);});
   console.log(file,JSON.stringify(result));
  }
 }finally{await browser.close();}
})();
