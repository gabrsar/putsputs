const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.resolve('work/audit-som/gpu2'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
for(let f of require('./list.json').filter(x=>/nebula-drift|luminous-corridor|neon-district|ruin-flight|fractal-halo|fractal-julia/.test(x))){let s=run(['--dump-dom','http://localhost:7777/work/audit-som/repeat.html?'+f]);console.log(f,s?.match(/<pre>(.*?)<\/pre>/s)?.[1])}


