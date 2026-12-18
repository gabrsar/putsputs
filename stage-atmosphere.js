// Fade chrome unless the mouse is on a button or a control needs to stay visible.
(() => {
 const stage=document.getElementById('visual-screen'),body=document.body;let timer;
 const pin=document.getElementById('pin-ui');let pinned=false;
 try{pinned=localStorage.getItem('putsputs-ui-pinned')==='yes';}catch{}
 function renderPin(){pin.setAttribute('aria-pressed',String(pinned));const label=pinned?'Desafixar interface':'Fixar interface';pin.setAttribute('aria-label',window.PutsI18n?.t(label)??label);pin.title=window.PutsI18n?.t(label)??label;}
 pin.addEventListener('click',()=>{pinned=!pinned;try{localStorage.setItem('putsputs-ui-pinned',pinned?'yes':'no');}catch{}renderPin();wake();});
 document.addEventListener('puts-language-change',renderPin);renderPin();
 const intervalPicker=globalThis.CSS?.supports('selector(:open)') && document.getElementById('shuffle-interval');
 const busy=()=>{
  if(window.PutsOnboarding?.active||body.dataset.mode==='studio')return true;
  if(pointerPosition){
   const {x,y}=pointerPosition;
   const hovered=document.elementFromPoint(x,y);
   if(hovered?.closest('button,[role=button],input:is([type=button],[type=submit],[type=reset])'))return true;
  }
  if(intervalPicker&&intervalPicker.matches(':open'))return true;
  if(document.querySelector('#play-panel:not([hidden])'))return true;
  const active=document.activeElement;
  // A copied title or a focused button/slider/select is not ongoing editing.
  return document.querySelector('dialog[open]')||!document.getElementById('source-panel').hidden||(active?.checkVisibility()&&active.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):focus,textarea:focus,[contenteditable]:not([contenteditable=false]):focus,.ace_text-input:focus'));
 };
 function wake(){body.classList.remove('chrome-idle');stage.classList.remove('ui-idle');clearTimeout(timer);if(!pinned)timer=setTimeout(rest,(window.PutsOnboarding?.firstVisit||matchMedia("(pointer:coarse)").matches)?10000:3000);}
 function rest(){if(pinned)return;if(busy()){timer=setTimeout(rest,1000);return;}body.classList.add('chrome-idle');stage.classList.add('ui-idle');clearLight();}
 function activity(event){
  // Preset changes dispatch a synthetic change on the hidden library selector.
  if(event.type==='change'&&['preset','band-layout'].includes(event.target.id)&&!event.isTrusted)return;
  if(event.type==='keydown'&&['ArrowLeft','ArrowRight'].includes(event.code)&&!event.target.closest('input,textarea,select,[contenteditable],.ace_editor'))return;
  wake();
 }
 for(const event of ['pointermove','pointerdown','wheel','touchstart','focusin','keydown','click','input','change'])document.addEventListener(event,activity,{passive:true});
 document.addEventListener('selectionchange',()=>{const selection=window.getSelection();if(selection?.anchorNode&&document.getElementById('visual-title').contains(selection.anchorNode))wake();});
 document.addEventListener('fullscreenchange',wake);
 document.addEventListener('puts-intro-finished',wake);
 if(document.createElement){
 const hideButton=document.createElement('button');hideButton.id='hide-ui';hideButton.className='icon-button';hideButton.innerHTML='<svg class="icon" aria-hidden="true"><use href="#i-eye-off"/></svg>';hideButton.title='Esconder controles · H';hideButton.setAttribute('aria-label','Esconder controles');document.getElementById('full').before(hideButton);
 const hideNow=()=>{clearTimeout(timer);body.classList.add('chrome-idle');stage.classList.add('ui-idle');};
 hideButton.addEventListener('click',event=>{event.stopPropagation();hideNow();});
 document.addEventListener('keydown',event=>{if(event.code==='KeyH'&&!event.target.closest('input,textarea,select,[contenteditable],.ace_editor'))setTimeout(hideNow,0);});
 const keys=document.createElement('button');keys.type='button';keys.id='desktop-keys';keys.innerHTML='<span><kbd dir="ltr">← →</kbd> Trocar visual</span><span><kbd>F</kbd> Tela cheia</span><span><kbd>H</kbd> Esconder controles</span>';body.append(keys);
 const placeKeys=()=>{const deck=document.querySelector('.preset-deck');if(deck){const bottom=Math.max(16,innerHeight-deck.getBoundingClientRect().top+12)+'px';keys.style.bottom=bottom;document.documentElement.style.setProperty('--sound-prompt-bottom',bottom);}};
 placeKeys();window.addEventListener('resize',placeKeys);document.addEventListener('fullscreenchange',placeKeys);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(placeKeys).observe(document.querySelector('.preset-deck'));
 const dismissedKey='putsputs-shortcuts-dismissed';
 let keysDismissed=false;try{keysDismissed=localStorage.getItem(dismissedKey)==='yes';}catch{}
 keys.setAttribute('aria-label','Atalhos de teclado. Clique para não mostrar novamente.');
 keys.addEventListener('click',()=>{keysDismissed=true;keys.classList.remove('keys-ready');keys.hidden=true;try{localStorage.setItem(dismissedKey,'yes');}catch{}});
 setTimeout(()=>{if(!keysDismissed){placeKeys();keys.classList.add('keys-ready');}},10000);
 }

 for(const id of ['full']){
  const button=document.getElementById(id),key='putsputs-hint-used-'+id;
  let used=false;try{used=localStorage.getItem(key)==='yes';}catch{}
  if(!used)button.classList.add('discovery-glow');
  button.addEventListener('click',()=>{button.classList.remove('discovery-glow');try{localStorage.setItem(key,'yes');}catch{}},{once:true});
 }
 // Click events also cover buttons activated by application shortcuts.
 const feedbackTimers=new WeakMap();
 document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;
  wake();button.classList.remove('action-feedback');
  void button.offsetWidth;
  button.classList.add('action-feedback');
  clearTimeout(feedbackTimers.get(button));
  feedbackTimers.set(button,setTimeout(()=>button.classList.remove('action-feedback'),460));
 },true);
 // A single frame updates only nearby visible controls, with no layout mutations.
 const hoverPointer=matchMedia('(hover:hover) and (pointer:fine)');
 let lightFrame=0,pointerPosition;
 const lit=new Set();
 function clearLight(){for(const element of lit){element.style.removeProperty('--proximity');element.classList.remove('cursor-near');}lit.clear();document.querySelectorAll('.cursor-lit').forEach(element=>element.classList.remove('cursor-lit'));}
 function paintLight(){
  lightFrame=0;if(!pointerPosition||!hoverPointer.matches)return;
  const {x,y}=pointerPosition;
  for(const panel of document.querySelectorAll('.app-header,.preset-deck,.side-panel,#source-panel,dialog[open]')){
   const r=panel.getBoundingClientRect();
   const near=r.width&&r.height&&!panel.hidden&&x>=r.left-200&&x<=r.right+200&&y>=r.top-200&&y<=r.bottom+200;
   panel.classList.toggle('cursor-lit',Boolean(near));
   if(near){
    const relativeX=Math.max(0,Math.min(1,(x-r.left)/r.width));
    const relativeY=Math.max(0,Math.min(1,(y-r.top)/r.height));
    panel.style.setProperty('--cursor-x',(34+relativeX*32)+'%');
    panel.style.setProperty('--cursor-y',(38+relativeY*24)+'%');
   }
  }
  const next=new Set();
  for(const element of document.querySelectorAll('button:not(:disabled),select:not(:disabled),input:not([type=hidden]):not(:disabled)')){
   const r=element.getBoundingClientRect();if(!r.width||!r.height||!element.checkVisibility())continue;
   const distance=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
   if(distance>=220)continue;
   const strength=.28*(1-distance/220)**1.6;
   element.style.setProperty('--proximity',strength.toFixed(3));element.style.setProperty('--edge-light-x',((x-(r.left+r.width/2))/Math.max(r.width,1)*2).toFixed(2)+'px');element.style.setProperty('--edge-light-y',((y-(r.top+r.height/2))/Math.max(r.height,1)*2).toFixed(2)+'px');element.classList.add('cursor-near');next.add(element);
  }
  for(const element of lit)if(!next.has(element)){element.style.removeProperty('--proximity');element.classList.remove('cursor-near');}
  lit.clear();for(const element of next)lit.add(element);
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse')return;
  pointerPosition={x:event.clientX,y:event.clientY};
  if(hoverPointer.matches&&!lightFrame)lightFrame=requestAnimationFrame(paintLight);
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{pointerPosition=null;if(lightFrame)cancelAnimationFrame(lightFrame);lightFrame=0;clearLight();});
 window.addEventListener('blur',()=>{pointerPosition=null;clearLight();});
 hoverPointer.addEventListener('change',clearLight);
 wake();
})();
