const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../onboarding.js'),'utf8');
function boot(cookie='',search=''){
 const document={cookie,documentElement:{dataset:{}},addEventListener(){}};
 const window={};
 vm.runInNewContext(source,{document,window,location:{search},URLSearchParams});
 assert.equal(window.PutsOnboarding.track,'visual-huricane');
 return {active:window.PutsOnboarding.active,step:document.documentElement.dataset.intro};
}
test('first visit waits for interaction; unrelated or partial cookies do not suppress it',()=>{
 for(const cookie of ['', 'other=done', 'putsputs-intro-v1=started','prefix-putsputs-intro-v1=done'])assert.deepEqual(boot(cookie),{active:true,step:'welcome'});
});
test('completion persists, and explicit replay overrides the cookie',()=>{
 assert.deepEqual(boot('other=value; putsputs-intro-v1=done'),{active:false,step:undefined});
 assert.deepEqual(boot('putsputs-intro-v1=done','?intro=1'),{active:true,step:'welcome'});
 assert.equal(boot('putsputs-intro-v1=done','?preset=see-sound').active,false);
});

test('Shared Odyssey flights open directly while the tutorial remains available',()=>{
 const link='?preset=relativistic-odyssey&odyssey-model=8';
 assert.equal(boot('',link).active,false);
 assert.equal(boot('',link+'&intro=1').active,true);
 assert.equal(boot('',link+'9').active,true);
});
