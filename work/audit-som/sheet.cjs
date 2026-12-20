const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.resolve('work/audit-som/gpu2'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
const names='chromatic-tide space-planes space-grid menger opal event-horizon club-fog laser octogram fire bulb-atlas aperture-run tunnel'.split(' '),prefix=process.argv[2]
fs.writeFileSync(__dirname+'/sheet.html','<style>body{margin:0;background:#111}img{width:320px;height:180px}</style>'+names.map(n=>'<img src="'+n+'-'+prefix+'.png">').join(''))
run(['--window-size=980,1000','--screenshot='+path.resolve(__dirname,prefix+'.png'),'http://localhost:7777/work/audit-som/sheet.html'])
