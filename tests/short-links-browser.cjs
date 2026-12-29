// bash dev.sh && node tests/short-links-browser.cjs [optional screenshot directory]
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const base='http://localhost:7777/';
const output=process.argv[2];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 const errors=[];
 async function open(url,mobile=false){
  const page=await browser.newPage({locale:mobile?'en-US':'pt-BR',hasTouch:mobile,
   viewport:mobile?{width:375,height:760}:{width:1280,height:850}});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,r=>r.abort());
  await page.route('**/__putsputs__/audio',r=>r.abort());
  await page.addInitScript(mobile=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-quality-notices','off');
   Object.defineProperty(navigator,'share',{value:mobile?async data=>{window.link=data.url;}:undefined});
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.link=url;}}});
  },mobile);
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await ready(page);
  if(url.includes('audio=auto'))await page.waitForFunction(()=>avsPlayer.currentTrack===PutsTracks['sem-chao']);
  return page;
 }
 const ready=page=>page.waitForFunction(()=>window.PutsLinkCode&&PutsLinkCode.read().searchParams.has('stage-style')&&
  !$('share-current').disabled&&$('visual-loading').hidden&&!visualTransition.active);
 const share=page=>page.evaluate(async()=>{window.link=null;await PresetLinks.share();return window.link;});
 const view=page=>page.evaluate(()=>[PresetLinks.initialPreset,PresetSettings.model,$('visual-speed').value,
  $('preset-seed').value,$('stage-palette').value,$('stage-tint').value,avsPlayer.currentTrack===PutsTracks['sem-chao']]);
 const about=async(page,name)=>{
  await page.locator('#about-toggle').click();
  await page.locator('#short-links').waitFor();
  assert(await page.locator('.about-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if(output)await page.locator('#about-dialog').screenshot({path:output+'/'+name+'.png'});
 };
 try{
  const page=await open(base+'?preset=zen-string-spiral&zen-model=327680&preset-seed=987&visual-speed=0.8&audio=auto&track=sem-chao&stage-palette=custom&stage-tint=%23ff0088&other=keep#stage');
  const short=page.url(),params=new URL(short).searchParams;
  assert.match(params.get('p'),/^A[\w-]+$/);
  assert(!params.has('preset')&&!params.has('track'));
  assert.equal(params.get('other'),'keep');
  assert.equal(new URL(short).hash,'#stage');
  assert.equal(await share(page),short);
  const expected=['file:presets/zen-string-spiral.frag',327680,'0.8','987','custom','#ff0088',true];
  assert.deepEqual(await view(page),expected);
  const length=await page.evaluate(()=>history.length);
  await about(page,'desktop');
  const toggle=page.locator('#short-links');
  assert(await toggle.isChecked());
  await toggle.press('Space');
  const long=page.url(),full=new URL(long).searchParams;
  assert.equal(full.get('preset'),'zen-string-spiral');
  assert.equal(full.get('track'),'sem-chao');
  assert.equal(full.get('stage-tint'),'#ff0088');
  assert(!full.has('p'));
  assert.equal(await share(page),long);
  assert.deepEqual(await view(page),expected);
  assert.equal(await page.evaluate(()=>history.length),length);
  await page.reload({waitUntil:'domcontentloaded'});await ready(page);
  assert(!await toggle.isChecked());
  assert.equal(new URL(page.url()).searchParams.get('preset-seed'),'987');
  await about(page,'full');
  await toggle.click();
  assert.equal(page.url(),short);
  await page.close();
  const phone=await open(short,true);
  assert.deepEqual(await view(phone),expected);
  assert.equal(await share(phone),short);
  await about(phone,'mobile');
  assert.match(await phone.locator('.about-short-links').innerText(),/Use short links/);
  await phone.locator('#short-links').tap();
  assert.equal(new URL(phone.url()).searchParams.get('zen-model'),'327680');
  await phone.locator('#short-links').tap();
  assert.equal(phone.url(),short);
  await phone.close();
  const home=await open(base+'?preset=terrain-history');
  assert.match(home.url(),/^http:\/\/localhost:7777\/\?p=A[\w-]{4,10}$/);
  const initial=home.url();
  await home.evaluate(()=>{$('preset-seed').value='294';$('preset-seed').dispatchEvent(new Event('change'));});
  assert.notEqual(home.url(),initial);
  assert.equal(await share(home),home.url());
  await home.reload({waitUntil:'domcontentloaded'});await ready(home);
  assert.equal(await home.locator('#preset-seed').inputValue(),'294');
  await home.evaluate(()=>$('new-seed').click());
  assert.equal(await home.evaluate(()=>PutsLinkCode.read().searchParams.get('preset-seed')),await home.locator('#preset-seed').inputValue());
  await home.evaluate(()=>document.dispatchEvent(new Event('avs-editor-user-edit')));
  assert.equal(home.url(),base);
  assert(await home.locator('#share-current').isDisabled());
  await home.close();

  const trip=await open(base+'?preset=travessia&world=jade&pace=jog&character=alien&travel=custom&journey-route=jade,neon');
  assert(new URL(trip.url()).searchParams.has('p'));
  await trip.reload({waitUntil:'domcontentloaded'});await ready(trip);
  const journey=await trip.evaluate(()=>PresetSettings.journey);
  assert.equal(journey.world,'jade');
  assert.equal(journey.character,'alien');
  assert.equal(journey.pace,'jog');
  assert.equal(journey['journey-route'],'jade,neon');
  await trip.evaluate(()=>presetLibrary.load('file:presets/fft-playground.js'));
  await trip.waitForFunction(()=>PutsLinkCode.read().searchParams.get('preset')==='fft-playground');
  assert(!await trip.evaluate(()=>PutsLinkCode.read().searchParams.has('world')));
  await trip.close();

  const replay=await open(base+'?preset=reprise&track=visual-huricane&reprise-tab=estatisticas&reprise-window=30&reprise-stat=8&reprise-controls=shown');
  const stats=()=>replay.waitForFunction(()=>state.reprise?.page==='stats'&&state.reprise.stat===8&&
   state.reprise.windowMode==='30'&&state.reprise.controls==='shown');
  await stats();
  const saved=await share(replay);
  assert(new URL(saved).searchParams.has('p'));
  await replay.reload({waitUntil:'domcontentloaded'});await ready(replay);await stats();
  await replay.locator('.reprise-access [data-action="window5"]').press('Enter');
  await replay.waitForFunction(()=>!PutsLinkCode.read().searchParams.has('reprise-window'));
  assert.notEqual(replay.url(),saved);
  assert.deepEqual(errors,[]);
  console.log('Short links OK',initial,short.length,'vs',long.length);
 }catch(error){
  console.error(errors,browser.contexts().flatMap(ctx=>ctx.pages().map(p=>p.url())));
  throw error;
 }finally{await browser.close();}
})();
