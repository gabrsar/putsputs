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
const watchdog=setTimeout(()=>{console.error('Preview generation timed out');chrome.kill();process.exit(1);},180000);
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
 await evaluate("document.getElementById('intro-skip').click();document.getElementById('library-toggle').click()");await delay(700);

 const expected=await evaluate("presetLibrary.entries().filter(e=>e.value.startsWith('file:')).map(({value,staticPreview})=>({value,staticPreview}))");
 const snapshots=await evaluate('AvsPreviews.exportSnapshots()');
 for(const {value,staticPreview} of expected){
  if(staticPreview){
   const preview=path.join(root,'assets/previews',value.slice(5).replaceAll('/','_').replace(/\.(?:js|frag)$/,'')+'.webp');
   if(!fs.existsSync(preview)||!fs.statSync(preview).size)throw Error('Missing static preview: '+value);
  }else if(!snapshots[value]?.startsWith('data:image/webp;base64,'))throw Error('Missing render: '+value);
 }
 if(!expected.length)throw Error('No presets found');fs.mkdirSync(path.join(root,'assets/previews'),{recursive:true});
 for(const [key,data] of Object.entries(snapshots)){if(!key.startsWith('file:')||!data.startsWith('data:'))continue;const name=key.slice(5).replaceAll('/','_').replace(/\.(?:js|frag)$/,'')+'.webp';fs.writeFileSync(path.join(root,'assets/previews',name),Buffer.from(data.split(',')[1],'base64'));}console.log('SNAPSHOTS',Object.keys(snapshots).length);
 await call('Browser.close');ws.close();clearTimeout(watchdog);
})().catch(e=>{console.error(e);clearTimeout(watchdog);chrome.kill();process.exitCode=1;});
