// After ./dev.sh, run node scripts/pista-review.cjs <new directory> [previous directory].
// Developer review only. Chrome and ffmpeg render the same events on every pass.
// The gallery is read from the local app. Nothing is written into the app or its catalog.
const fs=require('node:fs'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require('../lab-src/node_modules/playwright');
const base='http://localhost:7777/',fps=24,seconds=16;
const [output,previous]=process.argv.slice(2);
if(!output)throw Error('Specify a new directory for this pass.');
const dest=path.resolve(output);
const file=name=>path.join(dest,name);
const engine=fs.readFileSync(path.join(__dirname,'..','pista.js'),'utf8');
const report={fps,seconds,seed:547,scenes:[]};
const prior=previous&&JSON.parse(fs.readFileSync(path.resolve(previous,'report.json')));
if(prior&&(prior.seed!==report.seed||prior.fps!==fps||prior.seconds!==seconds))throw Error('Incompatible review timeline.');
execFileSync('ffmpeg',['-version'],{stdio:'ignore'});
fs.mkdirSync(dest);
function encoder(filename){
 const ff=spawn('ffmpeg',['-v','error','-n','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-',
  '-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709',
  '-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',filename],
 {stdio:['pipe','ignore','inherit']});
 const closed=once(ff,'close');
 return {
  async frame(jpeg){if(!ff.stdin.write(Buffer.from(jpeg,'base64')))await once(ff.stdin,'drain');},
  async finish(){ff.stdin.end();if((await closed)[0]!==0)throw Error('Could not encode '+filename);}
 };
}
function setup({sources,seed,fps}){
 let state,p,frame,out,draw;
 const check=document.createElement('canvas');
 check.width=96;check.height=54;
 const meter=check.getContext('2d',{willReadFrequently:true});
 let prev=0,stats;
 window.begin=(id,model,width,height)=>{
  state?.dispose();
  draw=new Function('p','a','s',sources[id]);
  state={};p={width,height};
  frame={seed,directWebGL:true,presentWebGL(c){out=c;},shaderScale:1,presetParams:{model},
   audioMode:'test',stereo:{available:true,width:.61},rhythm:{confidence:.9,phaseConfidence:.86,bpm:120}};
  stats={order:[],litMin:1,whiteMax:0,brightestJump:0};prev=0;
 };
 window.take=(k,save,measure)=>{
  const t=k/fps,b=2*t%1,gap=t>=5&&t<9.5;
  const kick=gap?0:Math.exp(-6.6*b);
  const mid=.08+.25*Math.exp(-3.6*((t*2+.5)%2))+.05*(1+Math.sin(2*t));
  const high=.03+.36*Math.exp(-7*((4*t+.12)%1));
  const dt=1/fps;
  Object.assign(frame,{analysisTime:t,analysisDt:dt,dt,time:t,level:.17,mid,treble:high,bass:gap ? .027 : .065+.74*kick+.04*Math.cos(4*t)});
  frame.stereo.balance=.47*Math.sin(t*1.47);
  Object.assign(frame.rhythm,{beatPulse:kick,nextBeatIn:(1-b)*.5,energyTrend:.28*Math.cos(t*2.1),onset:b<.03?kick:0});
  draw(p,frame,state);
  if(state.pista.changed)stats.order.push([k,state.pista.scene]);
  if(measure){
   meter.drawImage(out,0,0,96,54);
   const pixels=meter.getImageData(0,0,96,54).data;
   let white=0,lit=0,sum=0;
   for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(Math.max(r,g,b)>42)lit++;
    if(Math.min(r,g,b)>235)white++;
    sum+=(.213*r+.715*g+.072*b)/255;
   }
   sum/=96*54;
   const jump=Math.abs(sum-prev);
   if(k&&jump>stats.brightestJump){stats.brightestJump=jump;stats.jumpFrame=k;}
   prev=sum;
   if(lit/(96*54)<stats.litMin){stats.litMin=lit/(96*54);stats.darkFrame=k;}
   stats.whiteMax=Math.max(stats.whiteMax,white/(96*54));
  }
  if(save)return out.toDataURL('image/jpeg',.955).split(',')[1];
 };
 window.finish=()=>{
  const gl=out.getContext('webgl2');
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL failed during review.');
  state.dispose();state=null;
  return stats;
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR'});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>{if(location.protocol==='http:')localStorage.setItem('putsputs-analytics','no');});
  await page.goto(base+'?preset=pista-febre&pista-model=0',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.pista);
  const scenes=await page.evaluate(async()=>{
   const prefix='file:presets/pista-';
   const entries=presetLibrary.entries().filter(e=>e.value.startsWith(prefix));
   return Promise.all(entries.map(async e=>({id:e.value.slice(prefix.length,-3),code:await presetLibrary.getCode(e.value),
    modes:PresetSettings.cardVariants(e.value,true).map(o=>o.model).filter(Boolean)})));
  });
  if(scenes.length!==9)throw Error('Missing Pista presets.');
  await page.goto('about:blank');
  await page.addScriptTag({content:engine});
  await page.evaluate(setup,{sources:Object.fromEntries(scenes.map(e=>[e.id,e.code])),seed:report.seed,fps});
  for(const {id,modes} of scenes){
   const movie=id+'.mp4',writer=encoder(file(movie));
   await page.evaluate(id=>begin(id,0,768,432),id);
   for(let k=0;k<fps*seconds;k+=12){
    const batch=await page.evaluate(k=>Array.from({length:12},(_,j)=>take(k+j,true,true)),k);
    for(const jpeg of batch)await writer.frame(jpeg);
   }
   await writer.finish();
   const metrics=await page.evaluate(()=>finish());
   if(metrics.order.length<2||metrics.litMin===0)throw Error(id+': stalled director or empty frame');
   for(const model of modes){
    // The same kick in a wide, tall and panoramic frame. Also sample the recovery.
    const stills=await page.evaluate(([id,model])=>{
     const result={};
     for(const [w,h] of [[768,432],[332,716],[960,360]]){
      begin(id,model,w,h);
      for(let k=0;k<83;k++){
       const save=k===73||w===768&&(k===10||k===39||k===63);
       const img=take(k,save,false);
       if(save)result[[id,model,w,k].join('-')+'.jpg']=img;
      }
      finish();
     }
     return result;
    },[id,model]);
    for(const [name,body] of Object.entries(stills))fs.writeFileSync(file(name),Buffer.from(body,'base64'));
   }
   if(previous){
    execFileSync('ffmpeg',['-v','error','-n','-i',path.resolve(previous,movie),'-i',file(movie),
     '-filter_complex','[0:v][1:v]hstack','-an','-c:v','libx264','-crf','17','-threads','4','-preset','veryfast',
     '-movflags','+faststart',file(id+'-ab.mp4')]);
   }
   report.scenes.push({id,modes,...metrics});
  }
  fs.writeFileSync(file('report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report.scenes.length+' Rhythm sequences, '+report.scenes.flatMap(s=>s.modes).length+' movements in three aspect ratios.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
