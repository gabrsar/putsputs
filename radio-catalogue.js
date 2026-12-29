// Directory metadata only. The player opens the station's own stream.
export default function createRadioCatalogue({webAddress,normalize,pageSize}){
 const iprd='https://iprd-org.github.io/iprd/site_data/';
 const mirrors=['all','de1','fi1'].map(host=>'https://'+host+'.api.radio-browser.info/json/');
 const code=value=>typeof value==='string'&&/^[A-Z]{2}$/.test(value);
 function streamKey(url){
  // Ignore tracking on redirects, but keep parameters that select a stream.
  if(url.search)for(const key of ['dist','zs','utm_source','utm_medium','utm_campaign'])url.searchParams.delete(key);
  return url.host+url.pathname.replace(/[;/]+$/,'')+url.search;
 }
 async function read(url,signal,format='json'){
  const timeout=AbortSignal.timeout(6000);
  const response=await fetch(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout,referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Radio directory unavailable');
  return response[format]();
 }
 async function browser(path,signal){
  for(const mirror of mirrors){
   try{
    const entries=await read(mirror+path,signal);
    if(Array.isArray(entries)&&(entries.length||path.startsWith('stations/')))return entries;
   }catch(error){if(signal?.aborted)throw error;}
  }
  throw Error('Radio Browser unavailable');
 }
 async function countries(signal){
  const data=await browser('countries?hidebroken=true',signal);
  return data.map(country=>country?.iso_3166_1).filter(code);
 }
 async function publicCountries(signal){
  const data=await read(iprd+'summary.json',signal);
  const codes=data.countries.map(country=>country?.code).filter(code);
  if(!codes.length)throw Error('IPRD unavailable');
  return codes;
 }
 async function search(country,name,signal,offset=0){
  const query=new URLSearchParams({is_https:'true',hidebroken:'true',order:'clickcount',reverse:'true',
   limit:String(pageSize)});
  if(offset)query.set('offset',String(offset));
  if(country)query.set('countrycode',country);
  if(name)query.set('name',name);
  const results=await browser('stations/search?'+query,signal);
  const rows=results.filter(row=>row&&!Number(row.hls)&&/^(mp3|aac\+?|ogg|flac)$/i.test(row.codec))
   .map(row=>({name:row.name,url:row.url_resolved,site:row.homepage,countryCode:row.countrycode,
    tags:row.tags,id:row.stationuuid,logo:row.favicon}));
  return {rows,next:results.length===pageSize?offset+pageSize:null};
 }
 async function playlist(country,signal){
  if(!code(country))return [];
  const data=await read(iprd+'by_country/'+country.toLowerCase()+'.m3u',signal,'text');
  if(!data.trimStart().startsWith('#EXTM3U'))throw Error('Invalid IPRD playlist');
  const stations=[];
  let info;
  for(const line of data.split(/\r?\n/)){
   if(line.startsWith('#EXTINF:')){
    const meta=line.match(/^#EXTINF:((?:"[^"]*"|[^",])*),(.*)$/);
    info=meta&&{name:meta[2],logo:meta[1].match(/tvg-logo="([^"]*)"/i)?.[1],
     tags:meta[1].match(/group-title="([^"]*)"/)?.[1]};
   }else if(line.trim()&&!line.startsWith('#')){
    if(info)stations.push({...info,url:line.trim(),countryCode:country});
    info=null;
   }
  }
  return stations;
 }
 function merge(picks,rows,genres){
  const streams=new Map(picks.map(station=>[streamKey(new URL(station.url)),station]));
  const names=new Set(picks.map(station=>station.countryCode+':'+normalize(station.name)));
  const aliases=picks.flatMap(s=>[s.catalogueName,...(s.aliases||[])].filter(Boolean).map(name=>[s.countryCode,normalize(name)]));
  const pool=[];
  for(const entry of rows){
   const name=typeof entry.name==='string'&&entry.name.trim().replace(/\s+/g,' ');
   const url=webAddress(entry.url),site=webAddress(entry.site);
   if(!name||!url||!code(entry.countryCode)||/\.(m3u8?|pls|asx|mp4|ts)$/i.test(url.pathname))continue;
   if([url,site].some(address=>/(^|\.)somafm\.com$/i.test(address?.hostname)))continue;
   const label=normalize(name),key=entry.countryCode+':'+label,href=url.href,stream=streamKey(url);
   const duplicate=streams.get(stream);
   if(duplicate){
    duplicate.logo||=webAddress(entry.logo)?.href;
    continue;
   }
   if(!label||names.has(key)||
    aliases.some(([country,alias])=>entry.countryCode===country&&(label===alias||label.startsWith(alias+' '))))continue;
   names.add(key);
   const tags=normalize(String(entry.tags||''));
   const station={name,url:href,site:site?.href,logo:webAddress(entry.logo)?.href,countryCode:entry.countryCode,id:entry.id,
    genres:Object.keys(genres).filter(key=>genres[key][1].test(tags))};
   streams.set(stream,station);
   pool.push(station);
  }
  return pool;
 }
 // Read public metadata separately from the player. Never reopen the audio stream.
 function trackSource(stream){
  const url=webAddress(stream);
  if(!url)return;
  if(url.hostname==='kexp.streamguys1.com'&&/^\/kexp\d*\.(aac|mp3)$/.test(url.pathname)){
   return ['https://api.kexp.org/v2/plays/?limit=1',data=>{
    const play=data.results?.[0],age=Date.now()-Date.parse(play?.airdate);
    if(play?.play_type==='trackplay'&&age>=-60000&&age<20*60000)return [play.artist,play.song];
   }];
  }
  if(url.hostname==='icecast.radiofrance.fr'&&/^\/fip-(midfi|hifi|lofi)\./.test(url.pathname)){
   return ['https://api.radiofrance.fr/livemeta/pull/7',data=>{
    const now=Date.now()/1000;
    const song=Object.values(data.steps||{}).find(step=>step.embedType==='song'&&step.start<=now&&now<step.end);
    if(song)return [song.authors||song.performers,song.title];
   }];
  }
  // AzuraCast publishes a station-specific feed on the same host as /listen/{shortcode}/{mount}.
  const code=url.pathname.match(/^\/listen\/([\w-]+)\/[^/]+$/)?.[1];
  if(code)return [url.origin+'/api/nowplaying/'+code,data=>{
   const song=data.now_playing?.song;
   if(data.is_online&&data.station?.shortcode===code&&song)return [song.artist,song.title||song.text];
  }];
 }
 function watchTrack(stream,display){
  const source=trackSource(stream);
  if(!source){display('');return;}
  const [url,parse]=source,request=new AbortController();
  let timer;
  const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,240):'';
  async function refresh(){
   let label='',delay=20000;
   try{
    const response=await fetch(url,{signal:AbortSignal.any([request.signal,AbortSignal.timeout(6000)]),
     credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'});
    if(!response.ok||!response.headers.get('content-type')?.includes('json')){
     await response.body?.cancel();
     delay=response.status>=500?60000:0;
    }else{
     const fields=(parse(await response.json())||[]).map(clean).filter(value=>
      value&&!/^(unknown( artist| title)?|now playing info goes here|n\/a)$/i.test(value));
     label=[...new Set(fields)].join(' — ');
    }
   }catch{
    // A temporary metadata failure must not affect the audio.
    delay=60000;
   }
   if(request.signal.aborted)return;
   display(label);
   if(delay)timer=setTimeout(refresh,delay);
  }
  refresh();
  return ()=>{clearTimeout(timer);request.abort();};
 }
 function report(id){
  fetch(mirrors[0]+'url/'+encodeURIComponent(id),{signal:AbortSignal.timeout(4000)}).catch(()=>{});
 }
 // Keep only parsed directory data on disk. Never persist name searches,
 // play reports, stream responses or now-playing metadata.
 const day=86400000,queries=new Map();
 async function cached(key,load){
  let cache,saved;
  const request=new URL('./radio-directory/'+key,import.meta.url).href;
  try{
   cache=await caches.open('putsputs-radio-directory-v1');
   const response=await cache.match(request);
   if(response){
    const {time,value}=await response.json(),age=Date.now()-time;
    if(age>=0&&age<day)return value;
    if(age>=day&&age<7*day)saved=value;
   }
  }catch{} // Storage can be disabled or full.
  let value;
  try{value=await load();}
  catch(error){
   if(saved!==undefined)return saved;
   throw error;
  }
  if(cache)try{
   await cache.put(request,Response.json({time:Date.now(),value}));
   const keys=await cache.keys();
   await Promise.all(keys.slice(0,Math.max(0,keys.length-32)).map(key=>cache.delete(key)));
  }catch{}
  return value;
 }
 async function find(country,name,signal,offset=0){
  const load=()=>search(country,name,signal,offset);
  const key=[country||'all',pageSize,offset].join('-');
  if(!name)return cached('stations/'+key,load);
  const id=key+':'+name.toLowerCase(),hit=queries.get(id);
  if(hit&&Date.now()-hit.time<15*60000)return hit.value;
  const value=await load();
  if(!signal?.aborted){
   queries.set(id,{time:Date.now(),value});
   if(queries.size>32)queries.delete(queries.keys().next().value);
  }
  return value;
 }
 return {
  countries:()=>cached('countries',countries),
  publicCountries:()=>cached('iprd',publicCountries),
  playlist:country=>cached('playlist/'+country,()=>playlist(country)),
  search:find,merge,report,watchTrack
 };
}
