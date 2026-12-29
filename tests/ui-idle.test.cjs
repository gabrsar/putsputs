const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function boot(pinned=false){
 let now=0,serial=0;const timers=new Map(),nodes=new Map(),events={};
 function element(id){if(nodes.has(id))return nodes.get(id);const classes=new Set(),listeners={};const el={dataset:{},hidden:['source-panel','play-panel','reprise-tools'].includes(id),editing:false,visible:true,inert:false,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},setAttribute(){},before(){},addEventListener:(k,f)=>listeners[k]=f,fire:(k,properties={})=>listeners[k]?.({stopPropagation(){},...properties}),contains:n=>n===el,matches:()=>el.editing,checkVisibility:()=>el.visible};nodes.set(id,el);return el;}
 const document={body:element('body'),documentElement:element('html'),activeElement:null,dialog:null,getElementById:element,createElement:()=>element('hide-ui'),elementFromPoint:()=>null,querySelector:()=>document.dialog,querySelectorAll:selector=>selector.startsWith('.app-header,')?[element('deck')]:[],addEventListener:(k,f)=>(events[k]??=[]).push(f)};
 const context={document,CSS:{supports:()=>true},window:{addEventListener(){},getSelection:()=>({anchorNode:document.activeElement})},localStorage:{getItem:k=>k==='putsputs-ui-pinned'&&pinned?'yes':null,setItem(){}},matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout:(f,ms)=>{timers.set(++serial,{f,time:now+ms});return serial;},clearTimeout:id=>timers.delete(id)};
 Object.assign(context,{URLSearchParams,location:{search:''}});
 vm.runInNewContext(fs.readFileSync(require.resolve('../stage-atmosphere.js'),'utf8'),context);
 return {document,element,intro(value,controlsEntering=false){context.window.PutsOnboarding={active:value,controlsEntering};},fire(k,properties={}){for(const f of events[k]??[])f({type:k,target:{closest:()=>null},...properties});},tick(ms){const end=now+ms;while(true){const next=[...timers].filter(([,t])=>t.time<=end).sort((a,b)=>a[1].time-b[1].time)[0];if(!next)break;now=next[1].time;timers.delete(next[0]);next[1].f();}now=end;},idle:()=>document.body.classList.contains('chrome-idle')&&element('visual-screen').classList.contains('ui-idle')};
}
test('idle starts at 3s; interaction cancels the old deadline and wakes both layers',()=>{const b=boot();b.tick(2999);assert(!b.idle());b.tick(1);assert(b.idle());for(const event of ['pointermove','pointerdown','wheel','touchstart','keydown','focusin','input','change','fullscreenchange']){b.fire(event);assert(!b.idle(),event);b.tick(2000);b.fire(event);b.tick(2999);assert(!b.idle(),event);b.tick(1);assert(b.idle(),event);}});
test('automatic preset changes leave the idle controls hidden',()=>{
 const b=boot();
 b.tick(3000);
 assert(b.idle());
 b.fire('change',{target:{id:'preset'},isTrusted:false});
 assert(b.idle());
});
test('focused controls and copied title do not hold the UI open',()=>{for(const id of ['full','range','select','visual-title']){const b=boot();b.document.activeElement=b.element(id);b.fire('focusin');b.fire('selectionchange');b.tick(3000);assert(b.idle(),id);assert.equal(b.document.activeElement,b.element(id),'keyboard focus preserved');}});
test('dialogs, source panel and visible text editing stay usable then release idle',()=>{for(const kind of ['dialog','source','editor']){const b=boot();if(kind==='dialog')b.document.dialog={};if(kind==='source')b.element('source-panel').hidden=false;if(kind==='editor'){b.document.activeElement=b.element('editor');b.document.activeElement.editing=true;}b.tick(10000);assert(!b.idle(),kind);b.document.dialog=null;b.element('source-panel').hidden=true;if(b.document.activeElement)b.document.activeElement.visible=false;b.tick(1000);assert(b.idle(),kind);}});
test('pin persists until unpinned and restarts the 3s deadline',()=>{const b=boot(true);b.tick(20000);assert(!b.idle());b.element('pin-ui').fire('click');b.tick(3000);assert(b.idle());b.element('pin-ui').fire('click');assert(!b.idle());b.tick(10000);assert(!b.idle());});

test('introduction keeps controls visible and completion restores the idle deadline',()=>{const b=boot();b.intro(true);b.tick(20000);assert(!b.idle());b.intro(false);b.fire('puts-intro-finished');b.tick(2999);assert(!b.idle());b.tick(1);assert(b.idle());});

test('idle waits for the last introductory glow, without undoing a manual hide',()=>{
 const b=boot();
 b.intro(false,true);b.fire('puts-intro-finished');
 b.tick(18600);assert(!b.idle());
 b.intro(false);b.fire('puts-intro-controls-ready');
 b.tick(2999);assert(!b.idle());b.tick(1);assert(b.idle());
 b.fire('pointerdown');b.element('hide-ui').fire('click');
 b.fire('puts-intro-controls-ready');assert(b.idle());
});

test('only an open interval menu holds the toolbar, even if the select keeps focus',()=>{
 const b=boot(),picker=b.element('shuffle-interval');
 let open=true;
 picker.matches=selector=>selector===':open'&&open;
 b.document.activeElement=picker;
 b.fire('focusin');
 b.tick(6000);
 assert(!b.idle());
 open=false;
 b.fire('change');
 b.tick(3000);
 assert(b.idle());
});

test('a stationary mouse over a button postpones fading until the mouse leaves',()=>{
 const b=boot();
 const button=b.element('full');
 b.document.elementFromPoint=(x,y)=>x===20&&y===30?{closest:selector=>selector.includes('button')?button:null}:null;
 b.fire('pointermove',{pointerType:'mouse',clientX:20,clientY:30});
 b.tick(10000);
 assert(!b.idle());
 b.fire('pointermove',{pointerType:'mouse',clientX:120,clientY:130});
 b.tick(2999);
 assert(!b.idle());
 b.tick(1);
 assert(b.idle());
});

test('an open quick choice holds the deck until the user dismisses it',()=>{
 const b=boot();
 b.document.body.dataset.choiceFocus='quick-model';
 b.tick(6000);assert(!b.idle());
 delete b.document.body.dataset.choiceFocus;
 b.fire('click');b.tick(3000);assert(b.idle());
});

test('manual hide previews intentional motion and forgets a gesture after a pause',()=>{
 const b=boot();
 const move=x=>b.fire('pointermove',{pointerType:'mouse',clientX:x,clientY:50});
 const preview=()=>b.document.body.classList.contains('chrome-preview');
 b.element('hide-ui').fire('click',{detail:1,clientX:50,clientY:50});
 assert(b.idle());
 assert(b.element('deck').inert);
 move(53);assert(b.idle());assert(!preview());
 move(80);assert(b.idle());assert(preview());assert(b.element('deck').inert);
 b.tick(750);assert(b.idle());assert(!preview());
 move(100);assert(b.idle());assert(!preview());
 move(140);assert(b.idle());assert(preview());
 move(194);assert(!b.idle());assert(!preview());assert(!b.element('deck').inert);
 b.tick(3000);assert(b.idle());
 move(195);assert(!b.idle());
});

test('click, tap, keyboard navigation and a second hide activation restore manual hide immediately',()=>{
 for(const restore of ['pointerdown','touchstart','keydown','focusin','hide-ui']){
  const b=boot(true);
  const toggle=()=>b.element('hide-ui').fire('click');
  toggle();assert(b.idle());
  b.fire('change',{target:{id:'preset'},isTrusted:false});
  b.fire('pointermove',{pointerType:'touch',clientX:200,clientY:200});
  assert(b.idle());
  if(restore==='hide-ui')toggle();else b.fire(restore);
  assert(!b.idle(),restore);
  b.tick(10000);assert(!b.idle());
 }
});

test('Reprise keeps controls manual and restores the previous pin and idle behavior on exit',()=>{
 for(const pinned of [true,false]){
  const b=boot(pinned);
  const present=value=>b.fire('avs-preset-presented',{detail:{value}});
  const toggle=b.element('reprise-toggle');
  present('file:presets/reprise.js');
  assert.equal(b.document.body.dataset.repriseControls,'hidden');
  assert.equal(b.element('reprise-tools').hidden,false);
  for(const x of [0,200,700])b.fire('pointermove',{pointerType:'mouse',clientX:x,clientY:150});
  for(const event of ['pointerdown','touchstart','keydown','click','fullscreenchange','puts-playback-toggle'])b.fire(event);
  assert(b.idle()&&b.element('deck').inert);
  assert(!b.document.body.classList.contains('chrome-preview'));
  b.element('hide-ui').fire('click');
  b.fire('puts-source-panel',{detail:{open:true}});
  assert(b.idle()&&b.element('deck').inert);
  toggle.fire('click',{currentTarget:toggle});
  b.tick(30000);
  assert(!b.idle()&&!b.element('deck').inert);
  assert.equal(b.document.body.dataset.repriseControls,'shown');
  toggle.fire('click',{currentTarget:toggle});
  assert(b.idle());
  present('file:presets/antese.js');
  assert.equal(b.document.body.dataset.repriseControls,undefined);
  assert(b.element('reprise-tools').hidden&&!b.element('deck').inert&&!b.idle());
  b.tick(3000);
  assert.equal(b.idle(),!pinned);
 }
});
