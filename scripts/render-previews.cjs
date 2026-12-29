const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const browser = [
  process.env.PUTSPUTS_BROWSER,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .flatMap(dir => [
      path.join(dir, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(dir, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ]),
].find(candidate => candidate && fs.existsSync(candidate));
if(!browser)throw Error('Chrome/Edge required, or set PUTSPUTS_BROWSER.');
const runtime=path.join(root,'.dev');fs.mkdirSync(runtime,{recursive:true});
const profile=fs.mkdtempSync(path.join(runtime,'render-browser-'));
const chrome=spawn(browser,[
 '--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,
 '--no-first-run','--no-default-browser-check',
 '--window-size=1600,1000','about:blank'
],{windowsHide:true,stdio:['ignore','ignore','pipe']});
const watchdog=setTimeout(()=>{console.error('Preview generation timed out');chrome.kill();process.exit(1);},900000);
let stderr='';let next=0;const pending=new Map();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const endpoint=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Chrome startup timed out: '+stderr.slice(-1000))),15000);
  chrome.once('error',reject);
  chrome.stderr.on('data',d=>{stderr+=d;const m=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(m){clearTimeout(timer);resolve(m[1]);}});
 });
 const ws=new WebSocket(endpoint);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const q=pending.get(m.id);pending.delete(m.id);m.error?q.reject(m.error):q.resolve(m.result);}});
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));});
 const {targetInfos}=await call('Target.getTargets');
 const {sessionId}=await call('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
 const c=(method,params)=>call(method,params,sessionId);
 const evaluate=async(expression)=>{const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 ws.addEventListener('message',event=>{
  const {method,params}=JSON.parse(event.data);
  if(method==='Runtime.consoleAPICalled'&&params.args[0]?.value==='Preset preview:')
   console.warn(...params.args.map(arg=>arg.value));
 });
 await c('Page.enable');await c('Runtime.enable');

 await c('Page.navigate',{url:'http://localhost:7777/?intro=1'});
 const deadline=Date.now()+30000;
 while(!await evaluate("Boolean(window.AvsPreviews && document.getElementById('intro-skip'))")){if(Date.now()>deadline)throw Error('App did not initialize');await delay(200);}
 await evaluate("document.getElementById('intro-skip').click();document.getElementById('watch-script').checked=false;true");
 await evaluate(fs.readFileSync(path.join(root,'scripts/preview-renderer.js'),'utf8'));
 const catalog=await evaluate(`presetLibrary.entries({includeMerged:true}).filter(e=>e.value.startsWith('file:')).map(({value,staticPreview})=>({
  value,staticPreview,variants:PresetSettings.cardVariants(value,true).map(({model,params})=>({model,params}))
 }))`);
 if(!catalog.length)throw Error('Empty catalog');
 const {createHash}=require('node:crypto');
 const dir=path.join(root,'assets/previews');
 fs.mkdirSync(path.join(dir,'variants'),{recursive:true});
 const manifest=path.join(dir,'renders.json');
 const previous=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest,'utf8')):{};
 const updated={},choices={},errors=[];
 const settings=fs.readFileSync(path.join(root,'scripts/preview-renderer.js'));
 const adopt=process.argv.includes('--keep-existing');
 let rendered=0,variants=0;
 for(const {value,staticPreview,variants:models} of catalog){
  const name=value.slice(5).replaceAll('/','_').replace(/\.(?:js|frag)$/,'');
  const code=await evaluate('presetLibrary.getCode('+JSON.stringify(value)+')');
  if(value.endsWith('.frag')){
   const sliders=await evaluate('ShaderStudio.parameters('+JSON.stringify(code)+').filter(s=>s.labels)');
   if(sliders.length)choices[value]=sliders.map(({name,min,max,labels})=>[name,min,max,labels]);
   for(const {name,min,max} of sliders)for(let id=min;id<=max;id++)
    models.push({model:'u-'+name+'-'+id,params:{uniform:name,value:id}});
  }
  const hash=createHash('sha256').update(settings).update(code);
  for(const file of await evaluate('window.PresetDependencies?.files('+JSON.stringify(code)+')||[]'))
   hash.update(fs.readFileSync(path.join(root,file)));
  if(value.includes('milkdrop-'))hash.update(fs.readFileSync(path.join(root,'milkdrop.js')));
  const source=hash.digest('hex');
  for(const {model,params} of [{},...models]){
   const variant=model!=null;
   if(variant)variants++;
   const file=(variant?'variants/'+name+'--'+model:name)+'.webp';
   const dest=path.join(dir,file);
   const key=createHash('sha256').update(source+JSON.stringify(params)).digest('hex').slice(0,16);
   const exists=fs.existsSync(dest)&&fs.statSync(dest).size>0;
   // Audio-only variants are DOM scenes with no canvas draw pass.
   const curated=staticPreview&&(!variant||value==='file:presets/audio-only.js');
   if(curated&&!exists)throw Error('Missing curated image: '+file);
   const keepBase=curated||(!variant&&adopt);
   if(!exists||(!keepBase&&key!==previous[file])){
    try{
     const data=await evaluate('renderPreview('+JSON.stringify(value)+','+JSON.stringify(params)+')');
     if(!data?.startsWith('data:image/webp;base64,'))throw Error('Invalid WebP');
     fs.writeFileSync(dest,Buffer.from(data.split(',')[1],'base64'));
     rendered++;
    }catch(e){errors.push(file);console.warn(file,e.message.slice(0,400));continue;}
   }
   updated[file]=key;
  }
  if(rendered)fs.writeFileSync(manifest,JSON.stringify({...previous,...updated},null,1)+'\n');
 }
 if(errors.length)throw Error('Missing '+errors.length+' previews: '+errors.slice(0,8).join(', '));
 fs.writeFileSync(manifest,JSON.stringify(updated,null,1)+'\n');
 fs.writeFileSync(path.join(dir,'choices.json'),JSON.stringify(choices,null,1)+'\n');
 console.log({presets:catalog.length,variants,rendered});
 await call('Browser.close');ws.close();clearTimeout(watchdog);
})().catch(e=>{console.error(e);clearTimeout(watchdog);chrome.kill();process.exitCode=1;});
