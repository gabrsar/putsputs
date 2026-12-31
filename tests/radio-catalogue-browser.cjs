// ./dev.sh && node tests/radio-catalogue-browser.cjs
// Only local fixtures, including the audio that exercises the real player.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:780},locale:'pt-BR'});
  const errors=[],queries=[],batches=[],images=[];
  let iprdAttempts=0,brLoads=0,mirrors=0,modules=0,pageAttempts=0;
  const station=(name,code='BR',url='https://radio.example/'+encodeURIComponent(name))=>
   ({name,countrycode:code,codec:'AAC+',url_resolved:url,tags:'jazz'});
  let kexpRequests=0,finishLateTrack;
  let song={artist:'Artista',title:'Uma faixa'};
  const lateTrack=new Promise(resolve=>{finishLateTrack=resolve;});
  const brazil=[
   station('Antena 100 FM'),station('Antena 1 100.1 FM Salvador'),
   {...station('São José FM','BR','https://radio.example/listen/jose/radio.mp3'),favicon:'https://radio.example/logo.png'},station('Outro nome','BR','https://antenaone.crossradio.com.br/stream/1;'),
   {...station('HLS'),hls:1},station('HTTP','BR','http://radio.example/music'),station('Playlist','BR','https://radio.example/live.m3u8'),
   ...Array.from({length:9},(_,i)=>station('Brasil '+i)),
   {...station('Brasil 9'),favicon:'https://radio.example/last.png'}
  ];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(9000);
  await page.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url()),params=url.searchParams;
   const headers={'Access-Control-Allow-Origin':'*'};
   const json=data=>route.fulfill({json:data,headers});
   if(request.resourceType()==='media')return route.fulfill({path:'assets/audio/brown-noise.mp3',contentType:'audio/mpeg',headers});
   if(url.pathname==='/radio-catalogue.js')modules++;
   if(url.origin==='http://localhost:7777')return route.continue();
   if(request.resourceType()==='image'){
    images.push(url.pathname);
    if(url.pathname==='/a,b.png')return route.abort();
    return route.fulfill({path:'assets/putsputs-tutorial-192.png',contentType:'image/png'});
   }
   if(url.pathname==='/api/nowplaying/jose')return json({is_online:true,station:{shortcode:'jose'},
    now_playing:{song}});
   if(url.hostname==='api.radiofrance.fr'){
    const start=Date.now()/1000-20;
    return json({steps:[
     {embedType:'song',start:start-100,end:start,title:'Anterior'},
     {embedType:'song',start,end:start+180,authors:'Conjunto',title:'Ao vivo'}
    ]});
   }
   if(url.hostname==='api.kexp.org'){
    if(++kexpRequests===2)return json({results:[{play_type:'airbreak'}]});
    if(kexpRequests===3)await lateTrack;
    return json({results:[{play_type:'trackplay',airdate:new Date().toISOString(),artist:'Banda',song:'Primeira faixa'}]});
   }
   if(url.hostname==='iprd-org.github.io'){
    if(url.pathname.endsWith('summary.json')){
     if(!iprdAttempts++)return route.fulfill({status:503,headers});
     return json({countries:[{code:'BR'},{code:'CL'}]});
    }
    return route.fulfill({headers,body:'#EXTM3U\n#EXTINF:-1 tvg-logo="https://banda.example/a,b.png" group-title="Rock;Hits",Banda, FM\nhttps://banda.example/stream\n#EXTINF:-1,Duplicada\nhttps://antenaone.crossradio.com.br/stream/1'});
   }
   if(!url.hostname.endsWith('.api.radio-browser.info'))return route.abort();
   if(url.pathname==='/json/countries')return json([{iso_3166_1:'BR'},{iso_3166_1:'JP'}]);
   if(url.pathname!=='/json/stations/search')return json({});
   const country=params.get('countrycode'),name=params.get('name');
   queries.push([country,name]);
   if(name==='Teste'){
    const offset=Number(params.get('offset'));
    return json(Array.from({length:offset?8:50},(_,i)=>station('Teste '+(i+offset),country)));
   }
   if(name)return json([station('Distante FM',country||'CL')]);
   if(country==='BR'){brLoads++;return json(brazil);}
   if(country==='DE'){
    const offset=Number(params.get('offset'));
    batches.push([offset,Number(params.get('limit'))]);
    if(offset===100)return json([station('Berlin Jazz','DE')]);
    if(offset===50)await new Promise(resolve=>setTimeout(resolve,180));
    return json(Array.from({length:50},(_,i)=>({...station('DE '+(i+offset),'DE'),tags:i+offset<7?'jazz':'pop'})));
   }
   if(country==='US'){
    if(!Number(params.get('offset')))return json(Array.from({length:50},(_,i)=>station('US '+i,'US')));
    if(++pageAttempts<=3)return route.fulfill({status:503,headers});
    return json([station('Boston FM','US')]);
   }
   if(country==='JP'){
    mirrors++;
    if(url.hostname.startsWith('all.'))return route.fulfill({status:502,headers});
    await new Promise(resolve=>setTimeout(resolve,350));
    return json([station('Tokyo FM','JP')]);
   }
   return json([]);
  });
  const wait=()=>page.waitForFunction(()=>document.querySelector('#radio-content').ariaBusy==='false');
  const names=()=>page.locator('.radio-name').allTextContents();
  const set=code=>page.selectOption('#radio-country',code);
  const find=async text=>{await page.fill('#radio-search',text);await wait();};
  const toggle=()=>page.click('#radio-options summary');
  const feed=page.locator('#radio-feed');
  const bottom=()=>feed.evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop;});
  const count=n=>page.waitForFunction(n=>document.querySelector('#radio-stations').childElementCount===n,n);
  await page.goto('http://localhost:7777/?preset=fft-playground',{waitUntil:'domcontentloaded'});
  await page.click('#track-picker');
  assert.equal(queries.length,0);
  assert.equal(modules,0);
  assert.equal(iprdAttempts,0);
  assert.equal((await names()).length,0);
  await toggle();
  await page.waitForSelector('#radio-partial');
  await page.waitForFunction(()=>document.querySelector('#radio-country option[value=JP]'));
  await set('BR');await wait();
  assert.equal((await names())[0],'Antena 1');
  await toggle();await toggle();
  await page.waitForFunction(()=>document.querySelector('#radio-country option[value=CL]'));
  await wait();
  assert.equal(iprdAttempts,2);
  assert.equal(modules,1);
  assert.equal(await page.isVisible('#radio-partial'),false);
  assert.equal(await page.textContent('#radio-count'),'22');
  assert.equal((await names()).length,22);
  const backdrop='.radio-station canvas.radio-backdrop';
  await page.waitForSelector(backdrop);
  assert.deepEqual(await page.locator(backdrop).first().evaluate(c=>[c.width,c.height,c.ariaHidden,getComputedStyle(c).pointerEvents]),[16,8,'true','none']);
  const badge=page.locator('.radio-station .radio-badge').first();
  await badge.waitFor();
  assert(await badge.evaluate(icon=>{
   const box=icon.getBoundingClientRect(),name=icon.parentElement.querySelector('.radio-name').getBoundingClientRect();
   return icon.ariaHidden==='true'&&getComputedStyle(icon).pointerEvents==='none'&&
    box.width>=22&&box.width===box.height&&box.right<name.left&&icon.width>=box.width*2;
  }));
  const firstRadio=page.locator('.radio-station').first();
  await firstRadio.hover();
  const spin=firstRadio.locator('.radio-spin');
  await spin.waitFor();
  const angle=await spin.evaluate(c=>getComputedStyle(c).rotate);
  await page.waitForFunction(start=>getComputedStyle(document.querySelector('.radio-spin')).rotate!==start,angle);
  assert.equal(await badge.evaluate(c=>getComputedStyle(c).rotate),'none');
  await page.mouse.move(0,0);
  await spin.waitFor({state:'detached'});
  assert(!images.includes('/last.png'));
  await bottom();
  await page.waitForSelector('.radio-station.radio-enter');
  await page.waitForFunction(()=>!document.querySelector('.radio-station.radio-enter'));
  await page.locator('.radio-station').filter({hasText:'Brasil 9'}).locator('.radio-backdrop').waitFor();
  assert.equal(images.filter(path=>path==='/last.png').length,1);
  assert.equal(await page.locator('.radio-station').filter({hasText:'Brasil 9'}).locator('.radio-badge').count(),1);
  assert.equal(await page.isVisible('#radio-more'),false);
  await page.emulateMedia({reducedMotion:'reduce'});
  await firstRadio.hover();
  assert.equal(await spin.count(),0);
  await page.mouse.move(0,0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await find('Teste');
  assert.equal(await page.textContent('#radio-count'),'50+');
  assert.equal(await feed.evaluate(el=>el.scrollTop),0);
  await bottom();await count(58);
  assert.equal(await page.isVisible('#radio-more'),false);
  await find('Antenna 1');
  assert.deepEqual(await names(),['Antena 1','Antena 1 100.1 FM Salvador']);
  assert.deepEqual(queries.at(-1),['BR','Antena 1']);
  await find('sao jose');
  assert.deepEqual(await names(),['São José FM']);
  await page.waitForSelector(backdrop);
  await find('Banda');
  assert.deepEqual(await names(),['Banda, FM']);
  assert.equal(await page.locator(backdrop).count(),0);
  await find('Distante');
  assert.deepEqual(await names(),['Distante FM']);
  await find('');
  await page.selectOption('#radio-genre','rock');
  assert((await names()).includes('Banda, FM'));
  await page.selectOption('#radio-genre','');
  await set('JP');
  await page.waitForFunction(()=>document.querySelector('#radio-content').ariaBusy==='true');
  await set('BR');await wait();
  await page.waitForTimeout(550);
  assert.equal((await names())[0],'Antena 1');
  assert.equal(mirrors,2);
  await set('DE');await wait();
  assert.deepEqual(batches,[[0,50]]);
  assert.equal(await page.textContent('#radio-count'),'51+');
  assert.equal((await names()).length,50);
  await page.emulateMedia({reducedMotion:'reduce'});
  const focusBefore=await page.evaluate(()=>document.activeElement.id);
  await bottom();
  await page.waitForFunction(()=>document.querySelector('#radio-content').ariaBusy==='true');
  const position=await bottom();await count(100);
  assert.equal(await feed.evaluate(el=>el.scrollTop),position);
  assert.equal(await page.evaluate(()=>document.activeElement.id),focusBefore);
  assert.equal(await page.locator('.radio-station:is(.radio-enter,.radio-waiting)').count(),0);
  assert.deepEqual(batches,[[0,50],[50,50]]);
  await page.selectOption('#radio-genre','jazz');
  await page.click('#radio-more');await wait();
  assert.deepEqual(batches,[[0,50],[50,50],[100,50]]);
  assert((await names()).includes('Berlin Jazz'));
  assert.equal(await page.textContent('#radio-count'),'8');
  await page.selectOption('#radio-genre','');
  await bottom();await count(100);
  await page.focus('#radio-more');
  await page.keyboard.press('Enter');
  await count(102);
  assert.equal(await page.evaluate(()=>document.activeElement===document.querySelectorAll('#radio-stations .radio-station')[100]),true);
  assert.equal(batches.length,3);
  await set('US');await wait();
  await bottom();
  await page.waitForSelector('#radio-partial');
  assert.equal(pageAttempts,3);
  assert.equal(await page.locator("#radio-stations .radio-station.pinned").filter({hasText:"Sunset Chillout Lounge"}).count(),1);
  assert.equal((await names()).length,53);
  await page.click('#radio-more');await count(54);
  assert.equal(pageAttempts,4);
  assert.equal(await page.isVisible('#radio-partial'),false);
  assert.equal(await page.isVisible('#radio-more'),false);
  await set('JP');await wait();
  assert.deepEqual(await names(),['Tokyo FM']);
  await set('BR');await wait();
  assert.equal(brLoads,1);
  await page.fill('#radio-search','Cancelada');
  await toggle();
  await page.waitForTimeout(450);
  assert(!queries.some(([,name])=>name==='Cancelada'));
  await toggle();
  await find('');
  await page.locator('.radio-station').first().click();
  await page.waitForSelector('#radio-now');
  assert.equal(await page.textContent('#radio-site'),'Antena 1');
  assert.equal(await page.getAttribute('#radio-star','aria-pressed'),'true');
  await page.click('#radio-star');
  assert.equal(await page.getAttribute('#radio-star','aria-pressed'),'false');
  await page.click('#radio-star');
  assert.equal(await page.getAttribute('#radio-star','aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>document.querySelector('#source-panel').scrollWidth>document.querySelector('#source-panel').clientWidth),false);
  const choose=async name=>{
   await page.locator('.radio-station').filter({has:page.getByText(name,{exact:true})}).evaluate(button=>button.click());
   await page.waitForFunction(name=>document.getElementById('radio-site').textContent===name,name);
  };
  const track=title=>page.waitForFunction(title=>document.getElementById('radio-track').textContent===title,title);
  const logo=src=>page.waitForFunction(src=>document.querySelector('#radio-logo canvas')?.dataset.logo===src,src);
  const joseLoads=images.filter(path=>path==='/logo.png').length;
  await choose('São José FM');
  await logo('https://radio.example/logo.png');
  await track('Artista — Uma faixa');
  const selected=page.locator('.radio-station[aria-current=true]');
  const caption=page.locator('.radio-station[aria-current=true] + #radio-track');
  assert(await caption.isVisible());
  assert((await caption.boundingBox()).y>=(await selected.boundingBox()).y+(await selected.boundingBox()).height);
  assert.equal(await selected.getAttribute('aria-describedby'),'radio-track');
  await find('Antena');
  assert(await page.isHidden('#radio-track'));
  await find('');
  await track('Artista — Uma faixa');
  assert.equal(images.filter(path=>path==='/logo.png').length,joseLoads);
  await choose('Banda, FM');
  await track('');
  assert.equal(await page.evaluate(()=>avsPlayer.currentStation.logo),'https://banda.example/a,b.png');
  assert(await page.isVisible('#radio-logo .icon'));
  assert.equal(await selected.locator('.radio-backdrop,.radio-badge').count(),0);
  // Let the list settle before hovering. Scrolling dismisses open hints.
  await selected.scrollIntoViewIfNeeded();
  await selected.hover();
  await page.waitForSelector('#puts-control-hint:not([hidden])');
  assert.match(await page.textContent('#puts-control-hint'),/não informa o artista nem o título/);
  await page.mouse.move(0,0);
  for(const [metadata,expected] of [[{artist:'Só artista'},'Só artista'],[{title:'Só música'},'Só música']]){
   song=metadata;
   await choose('São José FM');
   await track(expected);
   assert(await caption.isVisible());
   assert.equal(await selected.getAttribute('data-no-track'),null);
   await choose('Banda, FM');
   await track('');
  }
  await set('');
  await wait();
  await choose('KEXP');
  await track('Banda — Primeira faixa');
  await page.click('#radio-star');
  assert.equal(kexpRequests,1);
  await page.evaluate(()=>avsPlayer.toggle());
  await track('');
  const airbreak=page.waitForResponse(response=>response.url().includes('api.kexp.org'));
  await page.evaluate(()=>avsPlayer.toggle());
  await airbreak;
  await page.waitForSelector('.radio-station[aria-current=true][data-no-track]');
  assert.equal(await page.isVisible('#radio-track'),false);
  await toggle();
  const pending=page.waitForRequest(request=>request.url().includes('api.kexp.org'));
  await toggle();
  await pending;
  await choose('FIP');
  finishLateTrack();
  await track('Conjunto — Ao vivo');
  await logo('https://www.radiofrance.fr/external/favicons/fip/favicon.png');
  assert.equal(await page.locator('#source-panel').evaluate(p=>p.scrollWidth>p.clientWidth),false);
  // Reload with the directories offline: both public lists survive, searches stay private.
  const cacheName='putsputs-radio-directory-v1';
  const keys=await page.evaluate(async name=>(await (await caches.open(name)).keys()).map(r=>r.url),cacheName);
  assert(keys.length>0&&keys.length<=32&&!keys.some(key=>key.includes('name=')));
  await page.route(/^https:\/\//,route=>route.abort());
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#track-picker');
  await toggle();
  await page.waitForFunction(()=>document.querySelector('#radio-country option[value=CL]'));
  await set('BR');await wait();
  assert((await names()).includes('São José FM')&&(await names()).includes('Banda, FM'));
  assert.equal(await page.isVisible('#radio-partial'),false);
  // Even without a cache or network, local picks and favorites remain.
  await page.evaluate(name=>caches.delete(name),cacheName);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#track-picker');
  await toggle();
  await page.waitForSelector('#radio-partial');
  await set('BR');await wait();
  assert.equal((await names()).length,8);
  assert.equal(await page.textContent('.radio-station.pinned .radio-name'),'Antena 1');
  assert.deepEqual(errors,[]);
  console.log('Passed radio catalogues, infinite scroll, fallback, search, filters, race, playback and favorites');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
