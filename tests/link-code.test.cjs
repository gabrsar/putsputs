const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync(require.resolve('../link-code.js'),'utf8'),
 {window,URL,URLSearchParams,TextEncoder,TextDecoder,btoa,atob});
const {compact,read}=window.PutsLinkCode;
const base='https://putsputs.com/';
const common='&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337'+
 '&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1';
const entries=url=>[...url.searchParams].sort();
function roundTrip(url){
 const before=url.href,short=compact(url);
 assert.equal(url.href,before);
 assert(short.href.length<before.length);
 assert.match(short.searchParams.get('p'),/^A[\w-]+$/);
 const full=read(short);
 assert.equal(full.hash,url.hash);
 assert.equal(full.pathname,url.pathname);
 assert.deepEqual(entries(full),entries(url));
 assert.equal(compact(full).href,short.href);
 return short;
}
test('published codes retain their meaning across catalog and default changes',()=>{
 for(const [code,query] of [
  ['AB54BJg','terrain-history&variant=0'],
  ['AG58Baw','travessia&world=bruma&travel=auto&stay=music&journey-route=bruma,jade,neon&traveler=1&pace=music&character=male&action=auto'],
  ['Ah6gBJDyAgBRV','zen-string-spiral&variant=327680&zen-model=327680'],
  ['AA3dFUkZQClwO','reprise&track=pulso-v11&reprise-tab=pista&reprise-view=full']
 ]){
  const full=new URL(base+'?preset='+query+common);
  assert.deepEqual(entries(read(base+'?p='+code)),entries(full));
  assert.equal(roundTrip(full).search,'?p='+code);
 }
});
test('different group presence, typed values and future fields round-trip without rounding',()=>{
 const url=new URL(base+'sub/?preset=lab-150f003f-7526-41ac-a39a-47d40342cd6f'+common+
  '&uniform-Cor=001&adjust-trail=-0.003&stage-tint=%23abcdef&stage-intensity=100&variant=3'+
  '&reprise-eq=0%2C-5%2C2&dither-inkM=%23Ff00Ff&other=keep&other=2#stage');
 for(const val of ['0','59','60','128','4294967295','9999999999','123456789123456789','1.15','0.80','',
  '0.123456','café & céu + 🌙','\ufefffio','-1e-7','07']){
  url.searchParams.set('preset-seed',val);
  url.searchParams.set('uniform-Nível',val);
  const short=roundTrip(url);
  assert.deepEqual(short.searchParams.getAll('other'),['keep','2']);
 }
 url.searchParams.delete('stage-palette');
 url.searchParams.delete('render-quality');
 roundTrip(url);
});
test('different model and variant values, travel, replays and legacy aliases survive sharing',()=>{
 for(const query of [
  'fractal-julia&variant=0&fractal-model=4',
  'zen-string-spiral&variant=5&zen-model=6',
  'motion-studies&study=05&variant=4',
  'travessia&travel=auto&world=bruma&journey-route=bruma,jade,neon&pace=music&character=male&action=auto',
  'reprise&reprise-tab=estudio&reprise-view=effects&reprise-echo=1&reprise-eq=0,1,0,-2&reprise-pin=0.212345',
  'vfd&vfd-camera=rithym&vfd-route=single&vfd-model=scope&variant=33',
  'shader-nebular-afterglow&track=sem-chao&controls=quick'
 ]){
  const full=new URL(base+'?preset='+query+common);
  const reversed=new URL(base+'?'+new URLSearchParams([...full.searchParams].reverse()));
  assert.equal(roundTrip(full).searchParams.get('p'),roundTrip(reversed).searchParams.get('p'));
 }
});
test('old links, explicit overrides and broken codes never load partial state',()=>{
 const plain=base+'?preset=shader-fire&fire-model=128';
 assert.equal(read(plain).href,plain);
 const mixed=read(base+'?p=AB54BJg&preset-seed=1234');
 assert.equal(mixed.searchParams.get('preset-seed'),'1234');
 assert.equal(mixed.searchParams.get('preset'),'terrain-history');
 for(const code of ['AB54BJ','AB54BJh','AB54BKg','BB54BJg','A_','A!','A'.repeat(9000)]){
  const url=read(base+'?p='+code+'&other=keep');
  assert.deepEqual([...url.searchParams],[['p',code],['other','keep']]);
 }
 assert.equal(compact(new URL(base+'?track=cipher')).href,base+'?track=cipher');
});
