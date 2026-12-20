const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.resolve('work/audit-som/gpu'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
for(let f of fs.readdirSync('presets').filter(f=>f.startsWith('science-')||f.startsWith('zen-string'))){let s=run(['--dump-dom','http://localhost:7777/work/audit-som/bench.html?'+f]);console.log(f,s?.match(/<pre>(.*?)<\/pre>/s)?.[1])}

