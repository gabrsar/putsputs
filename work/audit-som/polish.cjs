const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.join(require('os').tmpdir(),'putsputs-optics-check'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
for(const name of process.argv.length>3?process.argv.slice(3):fs.readdirSync('presets').filter(n=>n.startsWith('shader-')).map(n=>path.parse(n).name.slice(7))){
let output=run(['--dump-dom','http://localhost:7777/work/audit-som/polish.html?shader-'+name+(fs.existsSync('presets/shader-'+name+'.js')?'.js':'.frag')])?.match(/<pre>(.*?)<\/pre>/s)?.[1]
try{let {times,shot,gpu}=JSON.parse(output);fs.writeFileSync(__dirname+'/'+name+'-'+process.argv[2]+'.png',Buffer.from(shot,'base64'));let a=times.slice(8).sort((a,b)=>a-b);console.log(name,gpu.slice(0,2),times[0],a[28],a[53])}catch{console.log(name,output?.slice(0,150))}}
