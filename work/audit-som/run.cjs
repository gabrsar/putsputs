const fs=require('fs'),cp=require('child_process'),path=require('path')
const files=fs.readdirSync('presets').filter(f=>f.endsWith('.frag')||fs.readFileSync('presets/'+f,'utf8').includes('@putsputs-direct-webgl'))
fs.writeFileSync('work/audit-som/index.html','<style>body{margin:0;background:#111;color:white;font:12px Arial}div{display:inline-block;width:192px;height:119px;overflow:hidden}img{display:block;width:190px;height:100px}</style>'+files.map(f=>'<div><img src="../../assets/previews/presets_'+f.split('.')[0]+'.webp">'+f.split('.')[0].replace('milkdrop-','')+'</div>').join(''))
fs.writeFileSync('work/audit-som/list.json',JSON.stringify(files))
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.resolve('work/audit-som/profile'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
run(['--window-size=1152,2200','--screenshot='+path.resolve('work/audit-som/view.png'),'http://localhost:7777/work/audit-som/index.html'])
for(const f of files.filter(f=>f.endsWith('.frag'))){
let data=[]
for(const audio of ['silent','pulse','bass','mid','treble']){
let s=run(['--dump-dom','http://localhost:7777/tests/shader-render.html?preset='+f.split('.')[0]+'&width=320&height=180&model=0&times=2&fps=6&seed=1337&audio='+audio])
try{let a=JSON.parse(s.match(/<pre>(.*?)<\/pre>/s)[1]).frames[0];data.push(Buffer.from(a.raw,'base64'));if(audio==='pulse')fs.writeFileSync('work/audit-som/'+f+'.png',Buffer.from(a.png,'base64'))}catch{data.push(null)}}
console.log(f,data.map(b=>b&&data[0]?(b.reduce((n,v,i)=>n+(i%4===3?0:Math.abs(v-data[0][i])),0)*4/3/b.length).toFixed(2):'-').join(' '))
}
