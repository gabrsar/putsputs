const fs=require('fs'),cp=require('child_process'),path=require('path')
function run(args){return cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+path.resolve('work/audit-som/gpu2'),...args],{windowsHide:true,encoding:'utf8',maxBuffer:12000000,timeout:60000}).stdout}
const url='http://localhost:7777/work/audit-som/acabamento.html'
const dom=run(['--dump-dom',url])
console.log(dom.match(/<option /g)?.length,dom.includes('src="opal-post.png"'))
for(const [,key] of dom.matchAll(/\['([-a-z0-9]+)','/g)) for(let when of ['pre','post'])if(!fs.existsSync(__dirname+'/'+key+'-'+when+'.png'))throw Error(key)
