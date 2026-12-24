const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const [preset='zen-string-spiral', model='0', mode='render', times='0,2,8', audio='pulse'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(preset) || !/^\d+$/.test(model) || !/^\d+(,\d+)*$/.test(times)
    || !['render','record','check'].includes(mode) || !['silent','pulse','bass','mid','treble','sweep','brushes'].includes(audio)) throw Error('Invalid arguments');
const config = {preset,model,times,audio,width:480,height:270,fps:12,seed:1337};
const root = path.resolve(__dirname,'../work/shader-tests');
const dir = path.join(root,[preset,model,audio].join('-'));
fs.mkdirSync(dir,{recursive:true});
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = spawnSync(chrome,['--headless','--no-first-run','--disable-background-networking',
  '--user-data-dir='+path.join(root,'profile'),'--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--dump-dom','http://localhost:7777/tests/shader-render.html?'+new URLSearchParams(config)],
  {windowsHide:true,timeout:180000,maxBuffer:128*1024*1024,encoding:'utf8'});
if(run.error) throw run.error;
const payload = run.stdout.match(/<pre>(.*?)<\/pre>/s)?.[1];
if(!payload) throw Error(run.stderr.slice(-800) || run.stdout.slice(-400));
const {frames,error,motion,responseByScreen} = JSON.parse(payload);
if(error || frames.length!==times.split(',').length) throw Error(error || 'Missing frames');
if(motion)console.log('motion',model,motion);
if(responseByScreen){
  console.log('sweep',model,JSON.stringify(responseByScreen));
  if(responseByScreen.some(n=>n<10))process.exitCode=1;
}
// Both freehand modes start with untouched paper and wait for sound.
const blankPaper=preset==='zen-string-spiral'&&audio==='silent'&&[1024,4096].includes(Number(model)&131071&~240);
let previous;
function diff(a,b) {
  if(a.length!==b.length) throw Error('Frame dimensions differ');
  let sum=0;
  for(let i=0;i<a.length;i+=4) for(let c=0;c<3;c++) sum+=Math.abs(a[i+c]-b[i+c]);
  return sum/(a.length*.75);
}
for(const {time,png,raw} of frames){
  const base=path.join(dir,String(time));
  const bytes=Buffer.from(raw,'base64');
  fs.writeFileSync(base+'.png',Buffer.from(png,'base64'));
  let mean=0, square=0;
  const n=bytes.length/4;
  for(let i=0;i<bytes.length;i+=4){
    const v=.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2];
    mean+=v/n; square+=v*v/n;
  }
  const contrast=Math.sqrt(Math.max(0,square-mean*mean));
  const delta=previous?diff(bytes,previous):null;
  const reference=base+'.rgba';
  const mae=mode==='check'?diff(bytes,fs.readFileSync(reference)):null;
  console.log({time,mean,contrast,delta,mae});
  if(mode==='record'){
    fs.writeFileSync(reference,bytes);
    fs.copyFileSync(base+'.png',base+'.ref.png');
  }
  const invalidImage=blankPaper ? mean<240||delta>0 : time>0&&contrast<1;
  if((audio==="pulse" && delta===0) || mae>1 || invalidImage) process.exitCode=1;
  previous=bytes;
}
console.log(dir);
