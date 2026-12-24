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
 const duration=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
 const donate=get('donate'),other=get('stats-donate');
 if(donate.href)other.href=donate.href;
 function save(){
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
  if(donate.hidden&&stats.visible>600000&&donate.href)save();
  donate.hidden=other.hidden=!(stats.visible>600000&&donate.href);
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
 function render(){
  if(!get('about-dialog').open||document.querySelector('[data-about-panel="stats"]').hidden)return;
  const names=new Map(presetLibrary.entries({includeMerged:true}).map(e=>[e.value,e.name]));
  const name=id=>names.get(id)||id;
  const rows=Object.entries(stats.times).sort((a,b)=>b[1]-a[1]);
  const saved=read('putsputs-visual-favorites',[]);
  const favorites=Array.isArray(saved)?saved.map(name):[];
  const table=(id,entries)=>{
   const frag=document.createDocumentFragment();
   for(const [label,value] of entries){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;frag.append(dt,dd);
   }
   get(id).replaceChildren(frag);
  };
  let consent,keys=[];
  try{consent=localStorage.getItem('putsputs-analytics');keys=Object.keys(localStorage).filter(k=>/^(puts|avs-)/.test(k)).sort()}catch{}
  table('usage-totals',[
   [t('Desde'),new Date(stats.since).toLocaleDateString(PutsI18n.language)],
   ['Google Analytics',t(consent==='yes'?'Aceito':consent==='no'?'Recusado':'—')],
   [t('Visitas'),stats.visits],[t('Trocas de visual'),stats.changes],
   [t('Tempo de uso'),duration(stats.visible)],[t('Tempo de escuta'),duration(stats.listening)],
   [t('Mais visto'),rows.length?name(rows[0][0]):'—'],[t('Favoritos'),favorites.join(', ')||'—']
  ]);
  table('usage-times',rows.map(([id,time])=>[name(id),duration(time)]));
  const cookies=document.cookie.split(';').map(c=>c.trim().split('=')[0]).filter(Boolean);
  get('storage-items').replaceChildren(...[...cookies.map(k=>'Cookie · '+k),...keys.map(k=>'localStorage · '+k)].map(label=>{
   const li=document.createElement('li');li.textContent=label;return li;
  }));
 }
 get('about-dialog').addEventListener('click',()=>queueMicrotask(render));
 get('about-toggle').addEventListener('click',()=>queueMicrotask(render));
 tick();
 setInterval(()=>{tick();render()},1000);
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
 title();
})();
