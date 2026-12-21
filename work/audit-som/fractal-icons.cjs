const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.join(require('os').tmpdir(),'putsputs-optics-check'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}

const url='http://localhost:7777/work/audit-som/fractal-icons.html'
const data=run(['--window-size=1000,650','--virtual-time-budget=170000','--dump-dom',url])
console.log(data?.match(/<pre>(.*?)<\/pre>/s)?.[1]?.slice(0,1000))
