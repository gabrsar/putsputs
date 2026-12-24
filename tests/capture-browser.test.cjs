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
      querySelector:element, click(){this.onclick?.()}, focus(){document.activeElement=this},
      showModal(){this.open=true}, close(){this.open=false}
    };
  }
  const document = Object.assign(new EventTarget(),{getElementById:element,querySelector:element,createElement:()=>({}),
    documentElement:{dataset:{}}});
  const window = {isSecureContext:true, PutsI18n:{t:s=>s}};
  const context = vm.createContext({window,document,CustomEvent,location:{hostname:'localhost'},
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

test('device entry opens the guide directly and preserves file and microphone choices', () => {
  const {element,load,context}=boot('Chrome/130',{mediaDevices:{getDisplayMedia(){},getUserMedia(){}}});
  const calls=[];
  context.capture=kind=>calls.push(kind);
  load('capture-guide');
  element('system').click();
  assert.equal(element('capture-guide').open,true);
  assert.equal(element('personal-audio').hidden,true);
  element('capture-guide-file').click();
  assert.equal(element('personal-audio').hidden,false);
  assert.equal(element('capture-main').hidden,true);
  assert.equal(context.document.activeElement,element('file'));
  element('capture-guide-back').click();
  assert.equal(element('capture-main').hidden,false);
  assert.equal(context.document.activeElement,element('capture-guide-file'));
  assert.deepEqual(calls,[]);
  element('capture-guide-mic').click();
  assert.equal(element('capture-guide').open,false);
  assert.deepEqual(calls,['mic']);
});

test('the companion follows each picker on the same click without receiving the stream',async()=>{
  const requests = [];
  const {profile,context} = boot('Macintosh Chrome/130', {
    mediaDevices:{getDisplayMedia(){
      return new Promise((resolve,reject)=>requests.push({resolve,reject}));
    }}
  });
  const events = [];
  context.document.addEventListener('puts-display-picker',event=>events.push(event.detail));
  const first = profile.shareDisplay(undefined,true);
  assert.equal(events.length,1);
  assert.equal('request' in events[0],false);
  assert.equal(events[0].preferredSurface,undefined);
  requests[0].reject(new DOMException('Cancelled','NotAllowedError'));
  await assert.rejects(first,{name:'NotAllowedError'});
  assert.equal(await events[0].closed,'NotAllowedError');
  const second = profile.shareDisplay('window');
  assert.equal(events.length,2);
  assert.notEqual(events[1].closed,events[0].closed);
  assert.equal(events[1].preferredSurface,'window');
  requests[1].resolve('stream');
  assert.equal(await second,'stream');
  assert.equal(await events[1].closed,null);
});

test('macOS display sharing configures a fresh controller before each request', () => {
  const events = [];
  class CaptureController {
    setFocusBehavior(behavior) {
      events.push(['focus', this, behavior]);
    }
  }
  const request = Promise.resolve({});
  const {profile, context} = boot('Chrome/130', {
    userAgentData: {platform: 'macOS'},
    mediaDevices: {getDisplayMedia(options) {
      events.push(['share', options.controller]);
      return request;
    }}
  });
  context.window.CaptureController = CaptureController;

  assert.equal(profile.mac, true);
  assert.equal(profile.shareDisplay('browser'), request);
  assert.equal(profile.shareDisplay('window'), request);
  const firstController = events[0][1];
  const secondController = events[2][1];
  assert.ok(firstController instanceof CaptureController);
  assert.ok(secondController instanceof CaptureController);
  assert.notEqual(firstController, secondController);
  assert.deepEqual(events, [
    ['focus', firstController, 'no-focus-change'],
    ['share', firstController],
    ['focus', secondController, 'no-focus-change'],
    ['share', secondController]
  ]);
});

for (const [description, CaptureController] of [
  ['without CaptureController', undefined],
  ['when focus configuration throws', class {
    setFocusBehavior() { throw new Error('Focus configuration unavailable'); }
  }]
]) {
  test(`display sharing preserves its options ${description}`, () => {
    const calls = [];
    const {profile, context} = boot('Macintosh Chrome/130', {
      mediaDevices: {getDisplayMedia(options) { calls.push(options); return Promise.resolve({}); }}
    });
    context.window.CaptureController = CaptureController;

    profile.shareDisplay('browser', true);
    profile.shareDisplay();
    assert.equal(calls.length, 2);
    assert.equal('controller' in calls[0], false);
    assert.equal('controller' in calls[1], false);
    assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
      {
        video: {frameRate: {ideal: 1, max: 1}, displaySurface: 'browser'},
        audio: {suppressLocalAudioPlayback: false},
        systemAudio: 'include',
        surfaceSwitching: 'include'
      },
      {
        video: {frameRate: {ideal: 1, max: 1}},
        audio: {suppressLocalAudioPlayback: false},
        systemAudio: 'include'
      }
    ]);
  });
}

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
