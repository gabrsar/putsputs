const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function boot(userAgent, extras = {}) {
  const elements = {};
  function element(id) {
    return elements[id] ||= {
      classList:{add(){}}, setAttribute(key,value){this[key]=value},
      replaceChildren(...children){this.children=children},
      querySelector:element, click(){}, showModal(){this.open=true}
    };
  }
  const document = {getElementById:element,querySelector:element,createElement:()=>({}),
    documentElement:{dataset:{}},addEventListener(){}};
  const window = {isSecureContext:true, PutsI18n:{t:s=>s}};
  const context = vm.createContext({window,document,location:{hostname:'localhost'},
    navigator:{userAgent,mediaDevices:{getDisplayMedia(){}},...extras}});
  const load = name => vm.runInContext(fs.readFileSync(require.resolve('../'+name+'.js'),'utf8'),context);
  load('capture-browser');
  return {profile:window.captureBrowser,element,load,context};
}

test('Chromium browser names take precedence over Chrome compatibility token',()=>{
  for (const [suffix,name] of [['','Chrome'],['Edg/130','Edge'],['OPR/112','Opera'],['Vivaldi/7','Vivaldi']])
    assert.equal(boot('Chrome/130 Safari/537 '+suffix).profile.name,name);
  assert.equal(boot('Chrome/130',{brave:{}}).profile.name,'Brave');
  assert.equal(boot('Chrome/130',{userAgentData:{brands:[{brand:'Chromium'}]}}).profile.name,'Chromium');
});

for(const [ua,name] of [['Firefox/140','Firefox'],['FxiOS/140 Safari/605','Firefox'],['Version/18 Safari/605','Safari']]){
  test(ua+' warns in guide and capture window even when screen sharing exists',()=>{
    const {load,element}=boot(ua);
    load('capture-guide');
    element('system').onclick();
    assert.equal(element('capture-guide').open,true);
    assert.equal(element('capture-start').hidden,true);
    load('tab-tour');
    for(const id of ['capture-browser-note','.tab-tour']){
      assert.equal(element(id).role,'alert');
      assert.ok(element(id).children[0].textContent.includes(name));
      assert.match(element(id).children[1].textContent,/microfone/);
    }
    assert.equal(element('pick-tab').hidden,true);
    assert.equal(element('share').hidden,true);
  });
}

for (const hostname of ['localhost','putsputs.com']) {
  for (const intro of ['source','done']) {
    test(hostname+' opens the integrated audio guide during '+intro,()=>{
      const {element,load,context}=boot('Chrome/130',{mediaDevices:{getDisplayMedia(){},getUserMedia(){}}});
      context.location.hostname=hostname;
      context.document.documentElement.dataset.intro=intro;
      const calls=[];
      context.window.remoteAudio={open:()=>calls.push('popup')};
      context.capture=kind=>calls.push(kind);
      const dialog=element('capture-guide');
      dialog.close=()=>{dialog.open=false;};
      load('capture-guide');
      element('system').onclick();
      assert.equal(dialog.open,true);
      assert.equal(element('.tab-tour').hidden,false);
      assert.deepEqual(calls,[]);
      element('capture-start').onclick();
      assert.equal(dialog.open,false);
      assert.deepEqual(calls,['system']);
      assert.equal(element('capture-persistent').hidden,hostname!=='localhost');
      if(hostname==='localhost'){
        element('system').onclick();
        element('capture-persistent').onclick();
        assert.deepEqual(calls,['system','popup']);
      }
    });
  }
}
