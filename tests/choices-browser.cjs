// ./dev.sh && node tests/choices-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const root='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 const errors=[];
 try{
  const fixture=async(locale,width=1280,touch=false)=>{
   const page=await browser.newPage({locale,hasTouch:touch,viewport:{width,height:touch?680:870}});
   page.setDefaultTimeout(7000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    const headers={'Access-Control-Allow-Origin':'*'};
    const json=data=>route.fulfill({json:data,headers});
    if(req.resourceType()==='media')return route.fulfill({path:'assets/audio/brown-noise.mp3',headers,contentType:'audio/mpeg'});
    if(url.origin===root.slice(0,-1))return route.continue();
    if(url.pathname==='/json/countries')return json(['BR','US','JP','PT','IT','ES','FR','CL','IN','CN','ZA','GB','DE','AR','AT'].map(iso_3166_1=>({iso_3166_1})));
    if(url.pathname.endsWith('summary.json'))return json({countries:[{code:'DE'}]});
    if(url.pathname.endsWith('.m3u'))return route.fulfill({body:'#EXTM3U',headers});
    if(url.pathname.includes('stations/search')){
     const c=url.searchParams.get('countrycode')||'CL',offset=Number(url.searchParams.get('offset'));
     return json(Array.from({length:offset?7:50},(_,i)=>({name:c+' Test '+(i+offset),countrycode:c,
      url_resolved:'https://example.test/'+c+(i+offset),codec:'MP3',tags:i%2?'rock':'jazz'})));
    }
    return route.abort();
   });
   return page;
  };
  const page=await fixture('pt-BR');
  const click=s=>page.click(s);
  const key=s=>page.keyboard.press(s);
  const show=async p=>{
   await p.goto(root+'?preset=fft-playground',{waitUntil:'domcontentloaded'});
   await p.click('#track-picker');await p.click('#radio-options summary');
   await p.waitForSelector('#radio-content[aria-busy=false]');
  };
  const selected=selector=>page.locator(selector).evaluate(el=>[...el.selectedOptions].map(o=>o.value));
  const search=async text=>page.fill('#pp-picker input',text);
  await show(page);
  assert.deepEqual(await selected('#radio-country'),['BR']);
  assert.equal(await page.textContent('#radio-country-trigger .pp-flag'),'🇧🇷');
  await click('#radio-country-trigger');
  await search('in');
  assert.equal(await page.textContent('#pp-picker .pp-active .pp-iso'),'IN');
  await search('portu');await key('Enter');
  assert.deepEqual(await selected('#radio-country'),['BR','PT']);
  await key('Escape');
  assert(await page.isVisible('#source-panel'));
  assert.equal(await page.evaluate(()=>document.activeElement.id),'radio-country-trigger');
  await page.waitForSelector('#radio-content[aria-busy=false]');
  const names=()=>page.locator('.radio-name').allTextContents();
  assert((await names()).includes('BR Test 1')&&(await names()).includes('PT Test 1'));
  await click('#radio-genre-trigger');
  assert.equal(await page.locator('#pp-picker [role=option]>.pp-icon').count(),10);
  await search('jazz');await key('Enter');await search('rock');await key('Enter');
  await click('#pp-picker .pp-done');
  assert.deepEqual((await selected('#radio-genre')).sort(),['jazz','rock']);
  assert(!(await names()).includes('Antena 1'));
  await click('#radio-genre-trigger + .pp-clear');
  assert.deepEqual(await selected('#radio-genre'),['']);
  assert((await names()).includes('Antena 1'));
  await click('#radio-country-trigger');
  await click('#pp-picker .pp-reset');await click('#pp-picker .pp-done');
  assert.deepEqual(await selected('#radio-country'),['']);
  await click('#source-close');
  await click('#track-picker');await click('#radio-options summary');
  assert.deepEqual(await selected('#radio-country'),['']);
  await click('#source-close');
  await click('#library-toggle');await click('#preset-category');await search('favor');
  await key('Enter');assert.equal(await page.inputValue('#preset-category'),'favorites');
  await key('Escape');await click('#about-toggle');await click('#language-select');
  assert.equal(await page.locator('#pp-picker .pp-flag').count(),6);
  const portuguese=page.locator('#pp-picker [role=option][data-index="1"]');
  assert.equal(await portuguese.locator('.pp-text').textContent(),'Português');
  assert.equal(await portuguese.locator('.pp-flag').textContent(),'🇧🇷');
  await click('#pp-picker [role=option]:has-text("English")');
  assert.equal(await page.textContent('#language-flag'),'🇺🇸');
  assert.equal(await page.getAttribute('html','lang'),'en');
  await key('Escape');
  if(!await page.isVisible('#shuffle-interval'))await click('#shuffle-mode');
  await click('#shuffle-interval');
  await page.waitForSelector('#pp-picker');
  assert(!await page.locator('#shuffle-interval').evaluate(el=>el.matches(':open')));
  await key('Escape');
  console.log('Passed radio filters, search, clear, keyboard, library, language and shuffle');
  await page.goto(root+'lab/',{waitUntil:'domcontentloaded'});
  const speed=page.locator('select:visible').first();
  await speed.click();await click('#pp-option-0');
  assert.equal(await speed.inputValue(),'0.25');
  await page.goto(root+'instrumentos/#vu',{waitUntil:'domcontentloaded'});
  await click('#duration');await key('ArrowDown');await key('Enter');
  assert.equal(await page.inputValue('#duration'),'100');
  console.log('Passed MilkDrop Lab and Instrumentos');
  for(const [locale,country] of [['en-US','US'],['pt-PT','PT'],['ar','']]){
   const phone=await fixture(locale,340,true);
   await show(phone);
   assert.equal(await phone.inputValue('#radio-country'),country);
   await phone.tap('#radio-country-trigger');
   const menu=phone.locator('#pp-picker');
   await menu.waitFor();
   await phone.waitForTimeout(160);
   assert(await menu.evaluate(el=>{
    const b=el.getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
   }));
   await menu.locator('.pp-option[aria-selected=false]').first().tap();
   assert(await phone.evaluate(()=>document.activeElement.id==='pp-list'));
   await phone.tap('#pp-picker .pp-done');
   await phone.tap('#source-close');await phone.tap('#about-toggle');
   await phone.tap('#language-select');await menu.waitFor();
   await phone.keyboard.press('Escape');
   assert(await phone.isVisible('#language-select'));
   await phone.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Passed mobile, region defaults and RTL');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
