// Fade chrome unless the mouse is on a button or a control needs to stay visible.
(() => {
 const stage=document.getElementById('visual-screen'),body=document.body;let timer;
 const hideSurfaces='.app-header,.preset-deck,.side-panel,.visual-heading,.unmute-stage,.fullscreen-audio,#quick-editor,#advanced-preview';
 const previewDistance=24,revealDistance=110,gesturePause=750;
 let manuallyHidden=false,gestureTimer,gesturePoint,gestureDistance=0,hiddenSurfaces=[];
 const repriseTools=document.getElementById('reprise-tools'),toggle=document.getElementById('reprise-toggle');
 const linkParams=()=>window.PutsLinkCode?.read().searchParams??new URLSearchParams(location.search);
 const tutorialLink=linkParams().get('reprise-exit')==='tutorial';
 const brand=document.getElementById('reprise-brand'),source=document.getElementById('reprise-source');
 if(tutorialLink)repriseTools.classList.add('tutorial-link');
 brand.addEventListener('click',()=>{
  if(tutorialLink)location.assign('?intro=1');
  else document.getElementById('about-toggle').click();
 });
 let reprise=false;
 function renderControls(){
  const mode=manuallyHidden?'hidden':'shown';
  body.dataset.repriseControls=mode;
  const t=key=>window.PutsI18n?.t(key)??key;
  if(tutorialLink){
   brand.title=t('Começar tutorial');
   brand.setAttribute('aria-label','putsputs — '+brand.title);
  }
  document.getElementById('reprise-source-label').textContent=t(manuallyHidden?'Sua música':'Fontes');
  source.title=t(manuallyHidden?'Escolher arquivos de música':'Escolher fonte de áudio');
  source.setAttribute('aria-controls',manuallyHidden?'upload':'source-panel');
  toggle.setAttribute('aria-expanded',String(!manuallyHidden));
  const label=manuallyHidden?'Mostrar controles':'Ocultar controles';
  toggle.title=document.getElementById('reprise-toggle-label').textContent=t(label);
 }
 document.addEventListener('puts-language-change',()=>{if(reprise)renderControls();});
 const pin=document.getElementById('pin-ui');let pinned=false;
 try{pinned=localStorage.getItem('putsputs-ui-pinned')==='yes';}catch{}
 function renderPin(){pin.setAttribute('aria-pressed',String(pinned));const label=pinned?'Desafixar interface':'Fixar interface';pin.setAttribute('aria-label',window.PutsI18n?.t(label)??label);pin.title=window.PutsI18n?.t(label)??label;}
 pin.addEventListener('click',()=>{if(reprise)return;pinned=!pinned;try{localStorage.setItem('putsputs-ui-pinned',pinned?'yes':'no');}catch{}renderPin();wake();});
 document.addEventListener('puts-language-change',renderPin);renderPin();
 const intervalPicker=globalThis.CSS?.supports('selector(:open)') && document.getElementById('shuffle-interval');
 const busy=()=>{
  if(window.PutsOnboarding?.active||window.PutsOnboarding?.controlsEntering||body.dataset.mode==='studio'||document.querySelector('#settings-discovery'))return true;
  if(pointerPosition&&!body.classList.contains('party-active')){
   const {x,y}=pointerPosition;
   const hovered=document.elementFromPoint(x,y);
   if(hovered?.closest('button,[role=button],input:is([type=button],[type=submit],[type=reset])'))return true;
  }
  if(intervalPicker&&intervalPicker.matches(':open'))return true;
  if(body.dataset.choicesOpen!==undefined||body.dataset.choiceFocus||document.querySelector('#play-panel:not([hidden])'))return true;
  const active=document.activeElement;
  // A copied title or a focused button/slider/select is not ongoing editing.
  return document.querySelector('dialog[open]')||!document.getElementById('source-panel').hidden||(active?.checkVisibility()&&active.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):focus,textarea:focus,[contenteditable]:not([contenteditable=false]):focus,.ace_text-input:focus'));
 };
 function resetGesture(){
  clearTimeout(gestureTimer);
  gestureDistance=0;
  body.classList.remove('chrome-preview');
 }
 function wake(force=false){
  if(reprise&&manuallyHidden&&force!==true)return;
  if(manuallyHidden){
   manuallyHidden=false;
   resetGesture();
   body.classList.remove('chrome-manual');
   body.classList.add('chrome-revealing');
   for(const surface of hiddenSurfaces)surface.inert=false;
   hiddenSurfaces=[];
  }
  body.classList.remove('chrome-idle');
  stage.classList.remove('ui-idle');
  clearTimeout(timer);
  if(reprise){renderControls();return;}
  if(!pinned||body.classList.contains('party-active'))timer=setTimeout(rest,3000);
 }
 function rest(){
  if(reprise)return;
  if(pinned&&!body.classList.contains('party-active'))return;
  if(busy()){timer=setTimeout(rest,1000);return;}
  body.classList.remove('chrome-revealing');
  body.classList.add('chrome-idle');
  stage.classList.add('ui-idle');
  clearLight();
 }
 function trackRevealGesture(event){
  if(event.pointerType!=='mouse'&&event.pointerType!=='pen')return;
  const point={x:event.clientX,y:event.clientY};
  const distance=gesturePoint?Math.hypot(point.x-gesturePoint.x,point.y-gesturePoint.y):0;
  if(!gesturePoint)gesturePoint=point;
  if(distance<3)return;
  gesturePoint=point;
  gestureDistance+=distance;
  if(gestureDistance>=revealDistance){wake();return;}
  if(gestureDistance>=previewDistance)body.classList.add('chrome-preview');
  clearTimeout(gestureTimer);
  gestureTimer=setTimeout(resetGesture,gesturePause);
 }
 function activity(event){
  if(reprise)return;
  if(event.target?.closest?.('#quality-indicator'))return;
  // Preset changes dispatch a synthetic change on the hidden library selector.
  if(event.type==='change'&&['preset','band-layout'].includes(event.target.id)&&!event.isTrusted)return;
  if(event.type==='keydown'&&['ArrowLeft','ArrowRight'].includes(event.code)&&!event.target.closest('input,textarea,select,[contenteditable],.ace_editor'))return;
  if(manuallyHidden){
   if(event.type==='pointermove'){trackRevealGesture(event);return;}
   if(!['pointerdown','touchstart','focusin','keydown','click'].includes(event.type))return;
  }
  wake();
 }
 for(const event of ['pointermove','pointerdown','wheel','touchstart','focusin','keydown','click','input','change'])document.addEventListener(event,activity,{passive:true});
 document.addEventListener('selectionchange',()=>{const selection=window.getSelection();if(!manuallyHidden&&selection?.anchorNode&&document.getElementById('visual-title').contains(selection.anchorNode))wake();});
 document.addEventListener('fullscreenchange',wake);
 document.addEventListener('puts-intro-finished',()=>reprise?hideControls():wake());
 document.addEventListener('puts-intro-controls-ready',()=>{
  if(!manuallyHidden&&!reprise)wake();
 });
 // Space is handled in capture, before the normal keyboard activity listener.
 document.addEventListener('puts-playback-toggle',()=>{
  if(manuallyHidden)return;
  body.classList.add('chrome-revealing');
  wake();
 });
 const hideButton=document.createElement('button');hideButton.id='hide-ui';hideButton.className='icon-button';hideButton.innerHTML='<svg class="icon" aria-hidden="true"><use href="#i-eye-off"/></svg>';hideButton.title='Esconder controles · H';hideButton.setAttribute('aria-label','Esconder controles');document.getElementById('full').before(hideButton);
 function hideControls(event){
  if(manuallyHidden)return;
  if(body.dataset.choiceFocus)PresetSettings.closeChoices();
  manuallyHidden=true;
  if(reprise)renderControls();
  gesturePoint=event?.detail>0?{x:event.clientX,y:event.clientY}:pointerPosition;
  clearTimeout(timer);
  body.classList.remove('chrome-revealing');
  body.classList.add('chrome-idle');
  body.classList.add('chrome-manual');
  stage.classList.add('ui-idle');
  // Keep the fading controls out of hit testing and keyboard navigation.
  hiddenSurfaces=[...document.querySelectorAll(hideSurfaces)].filter(surface=>!surface.inert);
  for(const surface of hiddenSurfaces)surface.inert=true;
  clearLight();
 }
 function toggleControls(event){
  event.stopPropagation();
  if(manuallyHidden){
   if(reprise&&event.currentTarget!==toggle)return;
   wake(true);
  }else {
   if(reprise&&!document.getElementById('play-panel').hidden)document.getElementById('settings-toggle').click();
   hideControls(event);
  }
  if(reprise)window.PutsRepriseAnalytics?.controls(manuallyHidden);
 }
 hideButton.addEventListener('click',toggleControls);
 toggle?.addEventListener('click',toggleControls);
 source.addEventListener('click',()=>{
  if(manuallyHidden)return document.getElementById('upload').click();
  // Expanded mode also offers the other sources and saved tracks.
  const full=document.getElementById('fullscreen-track-picker');
  const trigger=full?.getClientRects().length?full:document.getElementById('track-picker');
  trigger?.click();
 });
 document.getElementById('reprise-exit')?.addEventListener('click',()=>{
  const preset=document.getElementById('preset'),current=preset.value;
  window.presetLibrary.step(-1,false,'file:presets/terrain-history.js');
  if(preset.value===current)document.getElementById('library-toggle').click();
 });
 // This interactive visual uses the whole stage as a control surface.
 // A chart gesture should never reopen the player or restart an idle timer.
 document.addEventListener('avs-preset-presented',({detail})=>{
  const active=detail.value==='file:presets/reprise.js';
  if(!repriseTools||active===reprise)return;
  reprise=active;
  repriseTools.hidden=!active;
  if(!active)delete body.dataset.repriseControls;
  wake(true);
  if(active&&!window.PutsOnboarding?.active&&linkParams().get('reprise-controls')!=='shown')hideControls();
 });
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
  if(button.id!=='hide-ui')wake();
  button.classList.remove('action-feedback');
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
  lightFrame=0;if(manuallyHidden||!pointerPosition||!hoverPointer.matches)return;
  const {x,y}=pointerPosition;
  const changes=[],modal=document.querySelector('dialog[open]');
  for(const panel of document.querySelectorAll('.app-header,.preset-deck,.side-panel,#source-panel,dialog[open]')){
   const r=panel.getBoundingClientRect();
   const near=r.width&&r.height&&!panel.hidden&&x>=r.left-200&&x<=r.right+200&&y>=r.top-200&&y<=r.bottom+200;
   changes.push(()=>{
   panel.classList.toggle('cursor-lit',Boolean(near));
   if(near){
    const relativeX=Math.max(0,Math.min(1,(x-r.left)/r.width));
    const relativeY=Math.max(0,Math.min(1,(y-r.top)/r.height));
    panel.style.setProperty('--cursor-x',(34+relativeX*32)+'%');
    panel.style.setProperty('--cursor-y',(38+relativeY*24)+'%');
   }
   });
  }
  const next=new Set();
  const root=modal||document;
  for(const element of root.querySelectorAll(':is(button,select,input:not([type=hidden])):not(:disabled)')){
   if(element.closest('[hidden],dialog:not([open])'))continue;
   const r=element.getBoundingClientRect();if(!r.width||!r.height||!element.checkVisibility())continue;
   const distance=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
   if(distance>=220)continue;
   const strength=.28*(1-distance/220)**1.6;
   changes.push(()=>{element.style.setProperty('--proximity',strength.toFixed(3));element.style.setProperty('--edge-light-x',((x-(r.left+r.width/2))/Math.max(r.width,1)*2).toFixed(2)+'px');element.style.setProperty('--edge-light-y',((y-(r.top+r.height/2))/Math.max(r.height,1)*2).toFixed(2)+'px');element.classList.add('cursor-near');});next.add(element);
  }
  for(const apply of changes)apply();
  for(const element of lit)if(!next.has(element)){element.style.removeProperty('--proximity');element.classList.remove('cursor-near');}
  lit.clear();for(const element of next)lit.add(element);
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse')return;
  pointerPosition={x:event.clientX,y:event.clientY};
  if(!manuallyHidden&&hoverPointer.matches&&!lightFrame)lightFrame=requestAnimationFrame(paintLight);
 },{passive:true});
 function leaveStage(){pointerPosition=null;gesturePoint=null;resetGesture();if(lightFrame)cancelAnimationFrame(lightFrame);lightFrame=0;clearLight();}
 document.documentElement.addEventListener('pointerleave',leaveStage);
 window.addEventListener('blur',leaveStage);
 hoverPointer.addEventListener('change',clearLight);
 wake();
})();
