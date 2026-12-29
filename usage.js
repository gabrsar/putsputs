// Personal statistics stay in this browser. No track names or file paths are stored here.
(() => {
 const get=id=>document.getElementById(id);
 const key='putsputs-usage-v1';
 const t=label=>PutsI18n.t(label);
 const read=(name,fallback)=>{try{return JSON.parse(localStorage.getItem(name))??fallback}catch{return fallback}};
 function readStats(){
  const data=read(key,null);
  return data&&data.times&&typeof data.times==='object'&&!Array.isArray(data.times)&&
   ['since','visits','changes','visible','listening'].every(k=>Number.isFinite(data[k]))&&
   Object.values(data.times).every(ms=>Number.isFinite(ms)&&ms>=0)?data:null;
 }
 let stats=readStats()||{since:Date.now(),visits:0,changes:0,visible:0,listening:0,times:{}};
 let saved={...stats,times:{...stats.times}};
 stats.visits++;
 let last=performance.now(),active='',visible=!document.hidden,saveAt=last;
 function save(){
  if(window.putsResetting)return;
  // Merge just this tab's increments with the latest totals from other tabs.
  try{
   const latest=readStats();
   if(latest&&latest.since===saved.since){
    for(const k of ['visits','changes','visible','listening'])latest[k]+=stats[k]-saved[k];
    for(const [id,ms] of Object.entries(stats.times)){
     latest.times[id]=(latest.times[id]||0)+ms-(saved.times[id]||0);
    }
    stats=latest;
   }
   localStorage.setItem(key,JSON.stringify(stats));
   saved={...stats,times:{...stats.times}};
  }catch{}
  saveAt=performance.now();
 }
 function tick(){
  const now=performance.now(),elapsed=now-last;
  last=now;
  if(visible){
   stats.visible+=elapsed;
   if(active&&elapsed>0)stats.times[active]=(stats.times[active]||0)+elapsed;
  }
  const external=document.body.dataset.externalAudio==='true';
  if(window.avsPlayer?.isPlaying||external&&!get('audio-signal').hidden&&get('audio-signal').classList.contains('receiving'))stats.listening+=elapsed;
  if(now-saveAt>=10000)save();
 }
 document.addEventListener('avs-preset-presented',({detail:{value}})=>{
  tick();
  if(active&&value&&active!==value)stats.changes++;
  active=value;
  save();
 });
 document.addEventListener('visibilitychange',()=>{tick();visible=!document.hidden;save()});
 window.addEventListener('pagehide',()=>{tick();save()});
 window.addEventListener('pageshow',()=>{last=performance.now();visible=!document.hidden});
 tick();
 setInterval(tick,1000);
 save();
 const title=()=>{
  const source=get('source-label').textContent.trim(),visual=get('visual-title').textContent.trim();
  if(!visual||!window.PutsI18n)return;
  const site=t('putsputs · Visualizador de música online');
  const title=visual+' · '+source+' | '+site;
  if(document.title!==title)document.title=title;
 };
 const observer=new MutationObserver(title);
 for(const id of ['source-label','visual-title'])observer.observe(get(id),{subtree:true,characterData:true,childList:true});
 document.addEventListener('puts-language-change',title);
 title();
})();
