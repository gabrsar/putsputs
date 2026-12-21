const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.resolve('work/audit-som/gpu2'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
for(const name of process.argv.slice(3)){
let output=run(['--dump-dom','http://localhost:7777/work/audit-som/optics.html?shader-'+name+(['laser','tunnel'].includes(name)?'.js':'.frag')])?.match(/<pre>(.*?)<\/pre>/s)?.[1]
try{let {times,shot,gpu}=JSON.parse(output);fs.writeFileSync(__dirname+'/'+name+'-'+process.argv[2]+'.png',Buffer.from(shot,'base64'));let a=times.slice(8).sort((a,b)=>a-b);console.log(name,gpu,times[0],a[28],a[53])}catch{console.log(name,output?.slice(0,150))}}
