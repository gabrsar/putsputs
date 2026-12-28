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
    tags:row.tags,id:row.stationuuid}));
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
    info=meta&&{name:meta[2],tags:meta[1].match(/group-title="([^"]*)"/)?.[1]};
   }else if(line.trim()&&!line.startsWith('#')){
    if(info)stations.push({...info,url:line.trim(),countryCode:country});
    info=null;
   }
  }
  return stations;
 }
 function merge(picks,rows,genres){
  const streams=new Set(picks.map(station=>streamKey(new URL(station.url))));
  const names=new Set(picks.map(station=>station.countryCode+':'+normalize(station.name)));
  const aliases=picks.flatMap(s=>[s.catalogueName,...(s.aliases||[])].filter(Boolean).map(name=>[s.countryCode,normalize(name)]));
  const pool=[];
  for(const entry of rows){
   const name=typeof entry.name==='string'&&entry.name.trim().replace(/\s+/g,' ');
   const url=webAddress(entry.url),site=webAddress(entry.site);
   if(!name||!url||!code(entry.countryCode)||/\.(m3u8?|pls|asx|mp4|ts)$/i.test(url.pathname))continue;
   if([url,site].some(address=>/(^|\.)somafm\.com$/i.test(address?.hostname)))continue;
   const label=normalize(name),key=entry.countryCode+':'+label,href=url.href,stream=streamKey(url);
   if(!label||streams.has(stream)||names.has(key)||
    aliases.some(([country,alias])=>entry.countryCode===country&&(label===alias||label.startsWith(alias+' '))))continue;
   streams.add(stream);
   names.add(key);
   const tags=normalize(String(entry.tags||''));
   pool.push({name,url:href,site:site?.href,countryCode:entry.countryCode,id:entry.id,
    genres:Object.keys(genres).filter(key=>genres[key][1].test(tags))});
  }
  return pool;
 }
 function report(id){
  fetch(mirrors[0]+'url/'+encodeURIComponent(id),{signal:AbortSignal.timeout(4000)}).catch(()=>{});
 }
 return {countries,publicCountries,search,playlist,merge,report};
}
