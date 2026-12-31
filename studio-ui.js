(() => {
 const $=id=>document.getElementById(id),body=document.body;
 // Keep each translatable field independent of artist names and license codes.
 function trackInfo(element, fields, separator){
  for(const value of fields.filter(Boolean)){
   if(element.childNodes.length)element.append(separator);
   element.append(document.createTextNode(value));
  }
 }
 const sampleCredits=$('sample-credits');
 if(sampleCredits)for(const track of Object.values(window.PutsTracks||{})){const row=document.createElement('li'),link=document.createElement(track.source?'a':'span');
  if(track.source){link.href=track.source;link.target='_blank';link.rel='noopener noreferrer';}
  trackInfo(link,[track.name,track.author],' — ');
  row.append(link);
  if(track.license){
   const license=document.createElement('small');
   if(track.licenseUrl){
    const terms=document.createElement('a');
    terms.href=track.licenseUrl;terms.target='_blank';terms.rel='noopener noreferrer';
    terms.textContent=track.license;license.append(terms);
   }else license.textContent=track.license;
   row.append(license);
  }
  sampleCredits.append(row);
 }
 const categories={organic:'Orgânico',geometry:'Geometria',worlds:'Mundos',lounge:'Lounge',science:'Ciência',classic:'AVS',milkdrop:'MilkDrop',local:'Seus presets'};
 const palette={organic:'#ba8bc9',geometry:'#84b4ad',worlds:'#b6c880',lounge:'#cc906c',science:'#8fa3cf',classic:'#ac9ac5',milkdrop:'#d49dcf',local:'#a3be83'};
 function readPresetList(key){
  try{
   const values=JSON.parse(localStorage.getItem(key));
   if(!Array.isArray(values))return [];
   const current=values.filter(value=>typeof value==='string'&&value!=='file:presets/motion-study-24.frag')
    .map(value=>/^file:presets\/(doom-fire|fire-pilot)\.js$/.test(value)?'file:presets/shader-fire.js':value);
   return [...new Set(current)];
  }catch{return [];}
 }
 const favoritesKey='putsputs-visual-favorites';
 const recentsKey='putsputs-visual-recents';
 const favoritePresets=new Set(readPresetList(favoritesKey));
 let recentPresets=readPresetList(recentsKey);
 function savePresetList(key,values){
  try{localStorage.setItem(key,JSON.stringify([...values]));return true;}catch(error){window.putsMetrics?.failure('storage',undefined,error);return false;}
 }
 let dirty=false,draftTimer;
 function category(entry){if(entry.milkdrop)return 'milkdrop';if(entry.value.startsWith('local:'))return 'local';if(/avs-/i.test(entry.value))return 'classic';if(/fractal|lorenz|lissajous/i.test(entry.value))return 'science';if(/wine|negroni|waiting-room/i.test(entry.value))return 'lounge';if(/hyperdrive|terrain|matrix|doom|visual.js/i.test(entry.value))return 'worlds';if(/aurora|mycelium|psychedelic|polar|permanent/i.test(entry.value))return 'organic';return 'geometry';}
 const header=document.querySelector('.app-header');
 const visualScreen=$('visual-screen'),fullscreenAudio=$('fullscreen-audio');
 const measureChrome=()=>{
  body.style.setProperty('--header-bottom',header.getBoundingClientRect().bottom+'px');
  visualScreen.style.setProperty('--fullscreen-audio-height',fullscreenAudio.offsetHeight+'px');
 };
 const chromeObserver=new ResizeObserver(measureChrome);
 for(const element of [header,fullscreenAudio])chromeObserver.observe(element);
 const settingsPanel=$('play-panel');
 const settingsFocus=()=>settingsPanel.querySelector('#cs-welcome:not([hidden]) button')||$('studio-close');
 const settingsToggle=$('settings-toggle'),visualHeading=document.querySelector('.visual-heading');
 const settingsIcons=['#i-gear-off','#i-sliders','#i-gear'];
 const settingsLabels=['Configurações ocultas','Cores, variantes e ajustes','Editar visual'];
 const picker=$('model-picker');

 let settingsLevel=0;
 const stageMotion=$('reduce-stage-motion');
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 const motionKey='putsputs-stage-motion';
 let motionOverride=null;
 try{motionOverride=localStorage.getItem(motionKey);}catch{}
 function syncMotion(){
  stageMotion.toggleAttribute('data-follow-system',motionOverride===null);
  stageMotion.checked=motionOverride===null?motionPreference.matches:motionOverride==='reduced';
 }
 stageMotion.onchange=()=>{
  motionOverride=stageMotion.checked?'reduced':'full';
  try{localStorage.setItem(motionKey,motionOverride);}catch{}
  syncMotion();
 };
 stageMotion.addEventListener('reset-motion',()=>{
  motionOverride=null;
  try{localStorage.removeItem(motionKey);}catch{}
  syncMotion();
 });
 motionPreference.addEventListener('change',syncMotion);
 syncMotion();
 const compactSettings=matchMedia('(max-width: 759px)');
 const compactDeck=matchMedia('(max-width:420px), (pointer:coarse) and (max-width:550px), (max-height:500px) and (max-width:1000px)');
 const settingsBackground=[header,$('studio-main'),$('stage')];
 function updateSettingsAccessibility(){
  const modal=compactSettings.matches&&!settingsPanel.hidden&&!document.documentElement.hasAttribute('data-intro');
  for(const element of settingsBackground)element.inert=modal;
  if(!document.documentElement.hasAttribute('data-intro'))document.querySelector('.skip-link').inert=modal;
  if(modal){
   settingsPanel.setAttribute('role','dialog');
   settingsPanel.setAttribute('aria-modal','true');
   if(!settingsPanel.contains(document.activeElement))settingsFocus().focus({preventScroll:true});
  }else{
   settingsPanel.removeAttribute('role');
   settingsPanel.removeAttribute('aria-modal');
  }
 }
 compactSettings.addEventListener('change',updateSettingsAccessibility);
 compactDeck.addEventListener('change',updateSettingsAccessibility);
 // A small canvas follows each button just for the lifetime of its embers.
 function sparkControl(entrance){
  const control=entrance.effect.target;
  const {delay,duration}=entrance.effect.getTiming();
  const ignition=delay+duration*.14;
  const timer=setTimeout(emit,ignition);
  entrance.oncancel=()=>clearTimeout(timer);
  function emit(){
   if(entrance.playState!=='running'||!control.offsetWidth)return;
   const canvas=document.createElement('canvas'),ink=canvas.getContext('2d');
   canvas.className='intro-embers';
   canvas.setAttribute('aria-hidden','true');
   const w=control.offsetWidth,h=control.offsetHeight,dpr=Math.min(2,devicePixelRatio);
   canvas.width=(w+144)*dpr;canvas.height=(h+144)*dpr;
   canvas.style.width=w+144+'px';canvas.style.height=h+144+'px';
   ink.setTransform(dpr,0,0,dpr,canvas.width/2,canvas.height/2);
   ink.lineCap='round';ink.shadowColor='#ff802a';ink.shadowBlur=4*dpr;
   const count=Math.min(32,12+Math.round(w/10));
   const particles=Array.from({length:count},(_,i)=>{
    // Distribute origins along the perimeter, including the long sides of wide buttons.
    const edge=(i+Math.random())/count*2*(w+h),side=edge<w+h?1:-1;
    const along=edge%(w+h),top=along<w;
    const x=side*(top?along-w/2:w/2),y=side*(top?-h/2:along-w-h/2);
    const angle=Math.atan2(y/h,x/w)+(Math.random()-.5)*.94;
    const reach=21+Math.random()*37;
    return {x,y,dx:Math.cos(angle)*reach,dy:Math.sin(angle)*reach,
     start:Math.random()*350,life:520+Math.random()*670,size:1.3+Math.random()*1.7};
   });
   (document.fullscreenElement||body).append(canvas);
   function draw(){
    const elapsed=entrance.currentTime-ignition;
    if(elapsed>1540||entrance.playState!=='running'||body.classList.contains('chrome-manual')||
       !control.checkVisibility({visibilityProperty:true})||stageMotion.checked){
     canvas.remove();return;
    }
    const rect=control.getBoundingClientRect();
    canvas.style.left=rect.left+rect.width/2+'px';
    canvas.style.top=rect.top+rect.height/2+'px';
    ink.clearRect(-w/2-72,-h/2-72,w+144,h+144);
    for(const p of particles){
     const t=(elapsed-p.start)/p.life;
     if(t<=0||t>=1)continue;
     const drift=t*(2-t),tail=.13*(1-t)**2;
     const x=p.x+p.dx*drift,y=p.y+p.dy*drift+13*t*t;
     ink.globalAlpha=Math.min(1,t*12)*(1-t*t);
     ink.strokeStyle=t<.22?'#fff6ca':t<.56?'#ffbd58':'#ff782d';
     ink.lineWidth=p.size*(1-.75*t);
     ink.beginPath();ink.moveTo(x-p.dx*tail,y-p.dy*tail);ink.lineTo(x,y);ink.stroke();
    }
    requestAnimationFrame(draw);
   }
   requestAnimationFrame(draw);
  }
 }
 document.addEventListener('puts-intro-finished',()=>{
  if(settingsLevel)setSettingsLevel(0);
  else updateSettingsAccessibility();
  // Even level zero can show several rows of model choices on desktop.
  visualHeading.setAttribute('data-after-intro','');
  placeQuickReset();
  const notice=intro.notice,reduced=motionPreference.matches||stageMotion.checked;
  if(body.dataset.repriseControls||(reduced&&!notice))return;
  // Leave the familiar arrows and music picker in place. On compact screens
  // the secondary actions live in More, so don't wait for those empty beats.
  const compact=compactDeck.matches;
  const initialDelay=4000;
  const groups=[
   [0,'library-toggle','music-mute','local-player'],
   [2280,'preset-random','shuffle-mode','shuffle-interval','turn-ink-page'],
   [4520,'stage-star','share-current','preset-reset','visual-credit'],
   [compact?3240:7020,'settings-toggle','deck-more'],
   [compact?5960:8240,'record-visual','party'],
   [9920,'pin-ui','hide-ui','full']
  ];
  const entrances=[];
  intro.controlsEntering=true;
  for(const [offset,...ids] of groups)ids.forEach((id,i)=>{
   const control=$(id);
   if(control.closest('#deck-actions'))return;
   // A linked preset may finish loading its reset and credits after Skip.
   if(!control.getClientRects().length&&id!=='preset-reset'&&id!=='visual-credit')return;
   const peak=control.offsetWidth>90?'1.018':'1.055';
   const entrance=control.animate(reduced?[{visibility:'hidden',offset:0}]:[
    {visibility:'hidden',opacity:0,scale:'.84',boxShadow:'none',easing:'ease-out'},
    {opacity:1,scale:peak,offset:.25,easing:'ease-in-out',
     boxShadow:'0 0 0 1px #ffe0a3, 0 0 10px #ffad55bf, 0 0 26px #ff722e80, inset 0 0 12px #ffb65366'},
    {scale:'1',offset:.45,easing:'ease-out',
     boxShadow:'0 0 0 1px #ffc77980, 0 0 8px #ff973970, 0 0 20px #ff612a45, inset 0 0 8px #ff9a3d30'},
    {scale:'1'}
   ],{id:'intro-control',delay:initialDelay+(reduced?0:offset+i*(compact?1120:640)),
    duration:reduced?0:3360,fill:'backwards'});
   entrances.push(entrance);
   if(notice)entrance.pause();
   else sparkControl(entrance);
  });
  // The invitation can finish early on click or stay paused while it has focus.
  // Hold the first frame now, then start the four-second delay when it disappears.
  if(notice)notice.finished.then(()=>{
   for(const entrance of entrances){
    if(entrance.playState!=='paused')continue;
    entrance.play();
    if(!reduced)sparkControl(entrance);
   }
  });
  // Leaving the invitation with Tab must not skip the pause before the first button.
  const reveal=()=>{
   if(notice&&entrances[0]?.currentTime<initialDelay)return;
   for(const animation of entrances)animation.cancel();
  };
  window.addEventListener('keydown',reveal,true);
  Promise.allSettled(entrances.map(animation=>animation.finished)).then(()=>{
   window.removeEventListener('keydown',reveal,true);
   delete intro.controlsEntering;
   document.dispatchEvent(new Event('puts-intro-controls-ready'));
  });
 },{once:true});
 const title=name=>name.replace(/^★\s*/,'').replace(/ · visual\.js$/,'');
 const galleryNames={
  'see-sound':'Primeira escuta','spectral-stereo':'Trama estéreo',
  'spectral-wow':'Picos de tinta','guitar-resonance':'Violão','handdrawn-garden':'Sismógrafo',
  'infinity-ribbon':'Fita infinita','couch-jacquard':'Trama 70','embroidery-hoop':'Bordado','dog-friendly':'Ruby',
  vfd:'VFD','sound-wave-field':'Interferência',
  'moire-fluid':'Moiré fluido','shader-arrays':'Íris de vidro','shader-laser':'Difração',
  'shader-octogram':'Octogramas','mandelbrot-dive':'Mandelbrot','shader-menger':'Menger',
  'shader-nebular-afterglow':'Nebular Afterglow','color-additive':'Sirenes','hyperdrive':'Hyperdrive',
  mograph:'MoGraph',arrays:'Arrays 3D','fractal-julia':'Fractais vivos','organic-mycelium':'Micélio',
  'terrain-history':'Terreno neon','science-cochlea-3d':'Cóclea 3D','science-chladni':'Chladni',
  'milkdrop-neon-mindblob-grafitti':'Neon Mindblob','milkdrop-swing-out-on-the-spiral':'Swing Out',
  'milkdrop-infused-with-the-spiral':'Infused Spiral','milkdrop-glowsticks-v2-05-and-proton-lights':'Glowsticks',
  'milkdrop-the-neverending-explosion-of-red-liquid-fire':'Red Liquid Fire',
  'milkdrop-leonardo-da-vincis-balloon':'Da Vinci’s Balloon','milkdrop-mashup-431':'Mashup 431'
 };
 const symbols={
  Fractal:'M12 2 2 21h20ZM7 11.5h10L12 21ZM9.5 7h5L12 11.5Z',
  Caleidoscópio:'M12 2 21 7v10l-9 5-9-5V7ZM12 2v20M3 7l18 10M3 17 21 7M12 2l9 15H3Z',
  Mandala:'M12 12C-1-1 25-1 12 12C25 25-1 25 12 12C-1 25-1-1 12 12C25-1 25 25 12 12Z',
  Geométrico:'M12 2 22 7.5v10l-10 5-10-5v-10ZM2 7.5l10 5 10-5M12 12.5v10',
  Zen:'M2 18q5-2 10 0t10 0M2 22q5-2 10 0t10 0M6 14a6 6 0 1 1 12 0Z',
  Espectro:'M3 10v4M8 5v14M13 2v20M18 7v10M22 10v4',
  Espaço:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM5 13Q-5 23 12 15T19 9',
  Orgânico:'M4 19Q0 6 21 3Q21 22 4 19ZM2 22 15 9',
  MilkDrop:'M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2ZM9 15q0 3 3 3'
 };
 function galleryLabel(entry){
  const slug=entry.value.replace(/^file:presets\//,'').replace(/\.(js|frag)$/,'');
  const raw=title(entry.name);
  let label=raw;
  if(entry.value.startsWith('file:')){
   const parts=raw.split(' · ');
   label=galleryNames[slug]||(entry.milkdrop?parts[1]?.split(' (')[0]:parts.at(-1))||raw;
   label=label[0].toUpperCase()+label.slice(1);
  }else if(entry.archive||(entry.milkdrop&&!entry.value.startsWith('local:'))){
   const parts=raw.replace(/\.milk$/i,'').replaceAll('_',' ').split(/\s+[-–—]\s+/);
   label=/^A Bit Storm Effected/i.test(raw)?'Bit Storm':(parts[1]||parts[0]).replace(/\s+[[(].*$/,'').trim()||raw;
  }
  const kind=/kaleido/.test(slug)?'Caleidoscópio':/mandala/i.test(slug)?'Mandala':
   /fractal|mandel|menger|shader-opal|bulb-atlas/.test(slug)?'Fractal':
   /^(zen-|wine-|negroni)/.test(slug)?'Zen':entry.milkdrop?'MilkDrop':
   /spectral|scope|retro|vfd|science|sound|fft|guitar|visual.js|cochlea/.test(entry.value)?'Espectro':
   /star|nebula|space-|hyperdrive|terrain|peaks|district|ruin/.test(slug)?'Espaço':
   /organic|cloud|aurora|fire|storm|tide|perlin|dog-|embroidery/.test(slug)?'Orgânico':'Geométrico';
  return {label,kind};
 }
 function setSettingsLevel(level,persist=true,changes=false){
  const studio=level===2;
  settingsLevel=level;
  if(level&&visualHeading.hasAttribute('data-after-intro')){
   visualHeading.removeAttribute('data-after-intro');
   placeQuickReset();
  }
  PresetSettings.closeChoices();
  PresetSettings.showIntensity(studio);
  body.dataset.mode=studio?'play':'discover';
  settingsPanel.hidden=$('control-studio').hidden=!studio;
  visualHeading.dataset.settingsLevel=settingsToggle.dataset.settingsLevel=String(level);
  settingsToggle.setAttribute('aria-expanded',String(level>0));
  settingsToggle.title=translateAction(settingsLabels[level]);
  settingsToggle.setAttribute('aria-label',settingsToggle.title);
  $('settings-icon').setAttribute('href',settingsIcons[level]);
  ControlStudio.show(studio,changes);
  closeMore();
  updateSettingsAccessibility();
  if(persist)try{localStorage.setItem('avs-palco-mode',String(level));}catch{}
  window.dispatchEvent(new Event('resize'));
 }
 // Close a restored inspector before the Reprise lock makes the deck inert.
 // This automatic change should not replace the user's saved setting.
 document.addEventListener('avs-preset-presented',({detail})=>{
  if(detail.value==='file:presets/reprise.js'&&!settingsPanel.hidden)setSettingsLevel(0,false);
 },true);
 function leaveStudio(level){
  setSettingsLevel(level);
  settingsToggle.focus({preventScroll:true});
 }
 $('control-studio').addEventListener('close-studio',()=>leaveStudio(0));
 $('studio-basic').onclick=()=>leaveStudio(1);
 $('advanced-flag').addEventListener('open-advanced',event=>{
  sourcePanel(false);
  setSettingsLevel(2,true,true);
  ControlStudio.showChanges(event.detail);
 });
 settingsToggle.onclick=()=>{
  const next=(settingsLevel+1)%settingsLabels.length;
  if(next===2)sourcePanel(false);
  setSettingsLevel(next);
  (next===2?settingsFocus():settingsToggle).focus({preventScroll:true});
 };
 const trackPicker=$('track-picker'),fullscreenTrackPicker=$('fullscreen-track-picker');
 const audioGroups=[...$('source-panel').querySelectorAll('details.audio-disclosure')];
 const sampleList=$('sample-track-list');
 const sourceTriggers=[trackPicker,fullscreenTrackPicker];
 let sourceAnchor=trackPicker;
 function placeSource(){
  const panel=$('source-panel');
  if(panel.hidden||document.documentElement.dataset.intro==='choose')return;
  if(!sourceAnchor.getClientRects().length){sourcePanel(false);return;}
  const r=sourceAnchor.getBoundingClientRect(),gap=12,edge=12;
  const width=Math.min(440,innerWidth-edge*2);
  const anchorGroup=sourceAnchor.closest('.header-controls,.fullscreen-audio');
  const groupRect=anchorGroup?.getClientRects().length?anchorGroup.getBoundingClientRect():r;
  const left=getComputedStyle(sourceAnchor).direction==='rtl'?groupRect.left:groupRect.right-width;
  panel.style.width=width+'px';
  panel.style.left=Math.max(edge,Math.min(left,innerWidth-width-edge))+'px';
  panel.style.right='auto';
  const bottom=groupRect.bottom;
  const below=innerHeight-bottom-gap-edge,above=r.top-gap-edge;
  const down=below>=Math.min(panel.scrollHeight,260)||below>=above;
  panel.style.maxHeight=Math.max(0,down?below:above)+'px';
  panel.style.top=(down?bottom+gap:Math.max(edge,r.top-gap-panel.offsetHeight))+'px';
 }
 function panelReset(){
  for(const group of audioGroups)group.open=false;
  $('source-panel').scrollTop=0;
  window.avsPlayer?.refresh();
 }
 function sourcePanel(open,anchor){
  if(anchor)sourceAnchor=anchor;
  const panel=$('source-panel');
  if(!open&&panel.contains(document.activeElement)){
   const trigger=sourceAnchor.getClientRects().length?sourceAnchor:sourceTriggers.find(item=>item.getClientRects().length);
   trigger?.focus({preventScroll:true});
  }
  panel.hidden=!open;
  // Keep feedback with the active audio controls, including in fullscreen.
  if(open)$('source-now').before($('player-notices'));
  else if(panel.contains($('player-notices')))$('capture-recovery').after($('player-notices'));
  for(const trigger of sourceTriggers)trigger.setAttribute('aria-expanded',String(open&&trigger===sourceAnchor));
  if(open){panelReset();placeSource();}
  document.dispatchEvent(new CustomEvent('puts-source-panel',{detail:{open}}));
 }
 for(const trigger of sourceTriggers)trigger.onclick=event=>{
  const open=$('source-panel').hidden||sourceAnchor!==trigger;
  sourcePanel(open,trigger);
  if(open&&(event.detail===0||trigger===fullscreenTrackPicker))$('source-close').focus({preventScroll:true});
 };
 for(const group of audioGroups)group.addEventListener('toggle',()=>{
  if(group.open){
   if(document.documentElement.dataset.intro!=='choose'){
    for(const other of audioGroups)if(other!==group)other.open=false;
   }
  }else if(group===sampleList.parentElement||group===$('radio-options'))avsPlayer.stopSample();
  placeSource();
 });
 $('source-close').onclick=()=>sourcePanel(false);
 window.addEventListener('resize',placeSource);
 document.addEventListener('fullscreenchange',()=>{
  const panel=$('intro-sources')||$('source-panel');
  const host=document.fullscreenElement===visualScreen?visualScreen:$('studio-main');
  if(panel.parentElement!==host)host.prepend(panel);
  measureChrome();
  placeSource();
 });
 document.addEventListener('puts-language-change',()=>requestAnimationFrame(placeSource));
 const brandButton=$('about-toggle'),repriseBrand=$('reprise-brand');
 repriseBrand.append(brandButton.querySelector('.brand-wordmark').cloneNode(true));
 const reduceBrandMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let brandPointer,brandFrame=0,litBrand;
 function updateBrandProximity(){
  brandFrame=0;
  const active=document.body.dataset.repriseControls==='hidden'?repriseBrand:!header.inert&&brandButton;
  const target=brandPointer&&!reduceBrandMotion.matches&&active;
  if(litBrand&&litBrand!==target){
   litBrand.removeAttribute('data-near');
   litBrand.style.removeProperty('--brand-proximity');
  }
  litBrand=target;
  if(!target)return;
  const {clientX,clientY}=brandPointer;
  const {left,right,top,bottom}=target.getBoundingClientRect();
  const dx=Math.max(left-clientX,clientX-right,0);
  const dy=Math.max(top-clientY,clientY-bottom,0);
  const proximity=Math.max(0,1-Math.hypot(dx,dy)/128);
  const intensity=proximity*proximity*(3-2*proximity);
  target.style.setProperty('--brand-proximity',intensity);
  target.toggleAttribute('data-near',intensity>0);
 }
 function queueBrandProximity(){
  if(!brandFrame)brandFrame=requestAnimationFrame(updateBrandProximity);
 }
 function clearBrandPointer(){
  brandPointer=null;
  queueBrandProximity();
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch'||reduceBrandMotion.matches)return;
  brandPointer=event;
  queueBrandProximity();
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',clearBrandPointer);
 document.addEventListener('pointercancel',clearBrandPointer);
 window.addEventListener('blur',clearBrandPointer);
 reduceBrandMotion.addEventListener('change',clearBrandPointer);
 const feedbackForms={
  "pt-BR": "1FAIpQLSccdfEUfuPL4AVxGqCljnPBQn43JKC-h3q3zMlEEvAbb1kKYQ",
  "en": "1FAIpQLSevowqDZj5JIoFI8iZB6JBmfhPAlRhIPJdlu3iAPOH8PEiDcg",
  "es": "1FAIpQLSdwVeMVzbzMGTQ5TrbMWTf5Az-URK17oBJs5vrnRI6lnXGzYA",
  "zh-CN": "1FAIpQLSdsHRd70ENnalSDREPC_hrZxwCc_KpCiY28EngDXmMQWb7phA",
  "hi": "1FAIpQLSfg8Na3ToViILRKPSTcV8Cokrpz97mRB6oSJlFF8otkqERTxw",
  "ar": "1FAIpQLSeMILdEsoWLGj3uEr3r8lOC4Efjz3AoA1erLX8fLBdoJCCe6w"
};
 function syncFeedback(){
  const language=window.PutsI18n?.language||'pt-BR';
  const id=feedbackForms[language]||feedbackForms.en;
  const href='https://docs.google.com/forms/d/e/'+id+'/viewform?hl='+language;
  for(const link of document.querySelectorAll('#feedback-form,[data-faq-feedback]'))link.href=href;
 }
 syncFeedback();
 document.addEventListener('puts-language-change',syncFeedback);
 const aboutDialog=$('about-dialog');
 // A reset belongs to this browser and origin. The short-lived storage event
 // tells the other players to discard their in-memory drafts and checkpoints.
 const resetKey='putsputs-reset-all';
 function restartClean(){
  window.putsResetting=true;
  dirty=false;
  clearTimeout(draftTimer);
  sessionStorage.clear();
  location.replace('./');
 }
 window.addEventListener('storage',event=>{
  if(event.key===resetKey&&event.newValue&&!window.putsResetting)restartClean();
 });

 async function clearSiteData(){
  // The music database closes its live connection on versionchange. Do this
  // before touching preferences so an old tab blocking deletion is visible.
  if(window.indexedDB){
   const names=indexedDB.databases ? (await indexedDB.databases()).map(db=>db.name) : ['putsputs-local-music'];
   await Promise.all(names.map(name=>new Promise((resolve,reject)=>{
    const request=indexedDB.deleteDatabase(name);
    request.onsuccess=resolve;
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Blocked IndexedDB reset'));
   })));
  }
  if(navigator.serviceWorker){
   const workers=await navigator.serviceWorker.getRegistrations();
   await Promise.all(workers.map(worker=>worker.unregister()));
  }
  if(window.caches)await Promise.all((await caches.keys()).map(key=>caches.delete(key)));
  // Cache Storage and the HTTP cache are separate. The development server
  // can send Clear-Site-Data. Static hosting can only request a fresh page.
  if(location.origin==='http://localhost:7777'){
   const response=await fetch('/__putsputs__/clear-cache',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store'
   });
   if(!response.ok)throw new Error('HTTP cache reset failed');
   await window.avsPlayer?.resetAudioSelection();
  }else{
   await fetch('./',{cache:'reload'});
  }
  // Cookies do not respect ports. Only remove the tutorial and our analytics.
  document.cookie='putsputs-intro-v1=; Max-Age=0; Path=/';
  if(['putsputs.com','www.putsputs.com'].includes(location.hostname)){
   for(const name of ['_ga','_ga_CX70ZVEJPF']){
    for(const domain of ['', '; Domain=putsputs.com']){
     document.cookie=name+'=; Max-Age=0; Path=/'+domain;
    }
   }
  }
  localStorage.clear();
  localStorage.setItem(resetKey,String(Date.now()));
  localStorage.removeItem(resetKey);
  restartClean();
 }

 const resetButton=document.createElement('button');
 resetButton.id='reset-site';
 resetButton.type='button';
 resetButton.textContent='Resetar tudo';
 $('analytics-settings').after(resetButton);
 const resetDialog=document.createElement('dialog');
 resetDialog.id='reset-site-dialog';
 resetDialog.setAttribute('aria-labelledby','reset-site-title');
 resetDialog.setAttribute('aria-describedby','reset-site-info');
 resetDialog.innerHTML=`
  <h2 id="reset-site-title">Apagar todos os dados do PutsPuts?</h2>
  <div id="reset-site-info">
   <p>Este navegador perderá o histórico, os favoritos, os ajustes, as estatísticas, os presets salvos, os rascunhos do Lab e as músicas importadas.</p>
   <p>O cache e os cookies do PutsPuts serão limpos. Os arquivos originais no dispositivo ficam intactos.</p>
   <strong>As abas do visualizador serão reiniciadas. Não dá para desfazer.</strong>
  </div>
  <p role="alert" hidden>Não foi possível concluir a limpeza. Feche as outras abas do PutsPuts e tente de novo.</p>
  <div class="about-actions">
   <button type="button" autofocus id="reset-site-cancel">Cancelar</button>
   <button type="button" id="reset-site-confirm">Apagar tudo e reiniciar</button>
  </div>`;
 body.append(resetDialog);
 const cancelReset=$('reset-site-cancel'),confirmReset=$('reset-site-confirm');
 const resetError=resetDialog.querySelector('[role=alert]');
 resetButton.onclick=()=>{
  resetError.hidden=true;
  resetDialog.showModal();
 };
 cancelReset.onclick=()=>resetDialog.close();
 resetDialog.oncancel=event=>{if(confirmReset.disabled)event.preventDefault();};
 confirmReset.onclick=async()=>{
  if(confirmReset.disabled)return;
  cancelReset.disabled=confirmReset.disabled=true;
  confirmReset.textContent='Apagando…';
  resetError.hidden=true;
  try{
   await clearSiteData();
  }catch(error){
   window.putsResetting=false;
   cancelReset.disabled=confirmReset.disabled=false;
   confirmReset.textContent='Apagar tudo e reiniciar';
   resetError.hidden=false;
   cancelReset.focus();
  }
 };

 brandButton.onclick=()=>{
  sourcePanel(false);
  aboutDialog.showModal();
 };
 $('about-close').onclick=()=>aboutDialog.close();
 $('faq-jump').onclick=()=>{
  const title=$('faq-title');
  title.focus({preventScroll:true});
  title.scrollIntoView({block:'start'});
 };
 aboutDialog.querySelector('[data-faq-sound]').onclick=()=>{
  const tab=aboutDialog.querySelector('[data-about-tab="sound"]');
  tab.click();
  tab.focus();
 };
 aboutDialog.addEventListener('click',e=>{if(e.target!==aboutDialog)return;const r=aboutDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)aboutDialog.close();});
 document.querySelectorAll('[data-about-tab]').forEach(button=>button.onclick=()=>{document.querySelectorAll('[data-about-tab]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));document.querySelectorAll('[data-about-panel]').forEach(panel=>panel.hidden=panel.dataset.aboutPanel!==button.dataset.aboutTab);document.querySelector('.about-body').scrollTop=0;});
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if(!$('source-panel').hidden){
   if(event.target===$('radio-search')&&event.target.value)return;
   sourcePanel(false);
   event.stopImmediatePropagation();
   return;
  }
  if($('quick-editor').matches(':popover-open')||picker.querySelector('.model-summary[aria-expanded=true]'))return;
  if(!$('play-panel').hidden){
   setSettingsLevel(0);
   settingsToggle.focus();
   event.stopImmediatePropagation();
  }
 },true);
 document.addEventListener('pointerdown',e=>{
  if(!$('source-panel').hidden&&!e.target.closest('#source-panel,#track-picker,#fullscreen-track-picker,#intro-panel,#mode-warning,#capture-guide,#missing-track'))sourcePanel(false);
 });
 const stations = [
  {name:'Radio Paradise', countryCode:'US', genres:['eclectic','rock'], credit:'Main Mix', logo:'https://radioparadise.com/apple-touch-icon.png',site:'https://radioparadise.com/', url:'https://stream.radioparadise.com/mp3-128'},
  {name:'FIP', countryCode:'FR', genres:['eclectic','jazz'], credit:'Radio France', logo:'https://www.radiofrance.fr/external/favicons/fip/favicon.png',site:'https://www.radiofrance.fr/fip', url:'https://icecast.radiofrance.fr/fip-midfi.mp3?id=openapi'},
  {name:'NTS 1', catalogueName:'NTS Radio 1', countryCode:'GB', genres:['eclectic','electronic'], credit:'Londres', logo:'https://www.nts.live/apple-touch-icon.png',site:'https://www.nts.live/', url:'https://streams.radiomast.io/nts1'},
  {name:'KEXP', countryCode:'US', genres:['rock'], credit:'Seattle', logo:'https://www.kexp.org/static/assets/img/KEXP_ios_safari_152px.png',site:'https://www.kexp.org/listen/', url:'https://kexp.streamguys1.com/kexp160.aac'},
  {name:'Antena 3', catalogueName:'RTP Antena 3', countryCode:'PT', genres:['rock','eclectic'], credit:'RTP', logo:'https://antena3.rtp.pt/wp-content/themes/antena3/includes/img/favicon_A3.ico',site:'https://antena3.rtp.pt/', url:'https://radiocast.rtp.pt/antena380a.mp3'},
  {name:'DLF Nova', catalogueName:'Deutschlandfunk Nova', countryCode:'DE', genres:['pop','eclectic'], credit:'Deutschlandfunk Nova', logo:'https://www.deutschlandfunknova.de/apple-touch-icon.png',site:'https://www.deutschlandfunknova.de/', url:'https://st03.sslstream.dlf.de/dlf/03/128/mp3/stream.mp3'}
 ];
 // Keep the onboarding rotation separate from the regional picks.
 const picks=[...stations,
  {name:'Antena 1',aliases:['Rádio Antena 1 - São Paulo','Antena 1 94.7 São Paulo'],credit:'São Paulo · 94,7 FM',genres:['pop'],logo:'https://a1media.antena1.com.br/image/album/400x400/default-antena1.jpg',site:'https://www.antena1.com.br/',url:'https://antenaone.crossradio.com.br/stream/1'},
  {name:'89 FM • A Rádio Rock',genres:['rock'],logo:'https://www.radiorock.com.br/favicon-89.png',site:'https://www.radiorock.com.br/',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_89FM_ADP.aac?dist=site-89fm'},
  {name:'Bossa Jazz Brasil',genres:['jazz','world'],logo:'https://bossajazzbrasil.com/wp-content/uploads/2020/12/cropped-bjs-app-192x192.png',site:'https://bossajazzbrasil.com/',url:'https://centova5.transmissaodigital.com:20104/live'},
  {name:'Mix FM São Paulo',genres:['pop'],logo:'https://radiomixfm.com.br/ao-vivo/apple-touch-icon-mix.png',site:'https://aovivo.radiomixfm.com.br/',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/MIXFM_SAOPAULOAAC.aac'},
  {name:'Sertaneja 106.7',genres:['world'],logo:'https://assets.clubefm.com.br/uploads/site/favicon_big/2/semfundo.png',site:'https://www.106sertaneja.com.br/',url:'https://sc4s.cdn.upx.com:8067/stream'},
  {name:'Kiss FM São Paulo',genres:['rock'],logo:'https://kissfm.com.br/wp-content/uploads/2024/05/KISSFMSP.svg',site:'https://kissfm.com.br/',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_KISSFMAAC.aac'},
  {name:'Saudade FM',genres:['pop'],logo:'https://arquivos.cadena.com.br/t3bupyxrkp282ej59hn6pv5vd2nv',site:'https://www.saudadefm.com.br/',url:'https://playerservices.streamtheworld.com/api/livestream-redirect/SAUDADE_FMAAC.aac'},
  {name:'Itatiaia 95.7 FM',credit:'Belo Horizonte',genres:[],logo:'https://www.itatiaia.com.br/favicon/icon.png',site:'https://www.itatiaia.com.br/',url:'https://8903.brasilstream.com.br/stream'}
 ].map(station=>station.countryCode?station:{...station,countryCode:'BR'});
 const intro=window.PutsOnboarding;
 if(intro?.active){
  intro.prepareAudio=key=>avsPlayer.prepareIntroMedia(key,stations,(station,exhausted)=>{
   intro.station=station;
   intro.exhausted=exhausted;
   if(document.documentElement.dataset.intro==='choose')renderRadios();
  });
  const hints=new AbortController();
  const sample=$('sample-audio'),radioGroup=$('radio-options');
  function addHint(group,list,label){
   const button=document.createElement('button');
   button.type='button';
   button.className='intro-reveal';
   button.setAttribute('aria-controls',list.id);
   button.dataset.hintLabel=label;
   button.dataset.i18nIgnore='';
   button.append(document.createElement('span'));
   list.after(button);
   const options={signal:hints.signal};
   function reveal(event){
    if(!group.hasAttribute('data-peek'))return;
    event.preventDefault();
    group.removeAttribute('data-peek');
    if(group===radioGroup)renderRadios();
    placeSource();
    if(event.type==='click'&&!event.detail)list.querySelector('button:not(.intro-sample):not([aria-current])')?.focus();
   }
   button.addEventListener('click',reveal,options);
   group.querySelector('summary').addEventListener('click',reveal,options);
   group.addEventListener('wheel',event=>{
    if(!event.ctrlKey&&event.deltaY)reveal(event);
   },{...options,passive:false});
   let startY;
   group.addEventListener('touchstart',event=>{startY=event.touches[0].clientY;},options);
   group.addEventListener('touchmove',event=>{
    if(event.touches.length===1&&Math.abs(event.touches[0].clientY-startY)>8)reveal(event);
   },{...options,passive:false});
   return button;
  }
  const songHint=addHint(sample,sampleList,'Mostrar mais músicas');
  const radioHint=addHint(radioGroup,$('radio-stations'),'Mostrar mais rádios');
  document.addEventListener('puts-intro-finished',()=>{
   hints.abort();
   songHint.remove();
   radioHint.remove();
  },{once:true});
  intro.openSources=()=>{
   const radio=$('radio-options');
   for(const hint of [songHint,radioHint])hint.setAttribute('aria-label',PutsI18n.t(hint.dataset.hintLabel));
   sample.dataset.peek=radio.dataset.peek='';
   const next=sampleRows.find(row=>!row.button.classList.contains('intro-sample')&&row.track!==avsPlayer.currentTrack);
   songHint.firstChild.textContent=next?.track.name||'';
   sampleList.scrollTop=0;
   radio.removeAttribute('name');
   sourcePanel(true,trackPicker);
   $('sample-audio').open=radio.open=true;
   renderRadios();
   placeSource();
  };
  intro.resetSources=()=>{
   const radio=$('radio-options');
   delete sample.dataset.peek;
   delete radio.dataset.peek;
   radio.open=sample.open=false;
   radio.setAttribute('name','audio-source');
   renderRadios();
  };
 }
 const radioGenres={
  rock:['Rock e indie', /\b(rock|indie|alternative|metal|punk|grunge)\b/],
  pop:['Pop e hits', /\b(pop|hits|top 40|oldies|schlager|80s|90s)\b/],
  electronic:['Eletrônica', /\b(electronic|electronica|eletronica|electro|dance|edm|house|techno|trance|ambient|chillout|downtempo|drum and bass)\b/],
  jazz:['Jazz e blues', /\b(jazz|blues|swing)\b/],
  soul:['Soul e funk', /\b(soul|funk|disco|rnb|r b|rhythm and blues)\b/],
  hiphop:['Hip-hop e rap', /\b(hip hop|hiphop|rap|trap)\b/],
  classical:['Música clássica', /\b(classical|classica|klassik|opera|orchestral|baroque)\b/],
  world:['Música regional e do mundo', /\b(world|folk|traditional|reggae|latin|latina|salsa|bachata|reggaeton|samba|bossa nova|mpb|forro|sertanejo|country|afrobeats)\b/],
  eclectic:['Eclética', /\b(eclectic|variety|freeform|eclectica)\b/]
 };
 const stationButtons = new Map();
 const discoveries = [];
 const radioGenre=$('radio-genre'),radioRegion=$('radio-country'),radioList=$('radio-stations'),radioMore=$('radio-more');
 const radioFeed=$('radio-feed'),radioPageSize=50;
 let radioLimit=radioPageSize,lastRadioTop=0,waitingForPage=false,introExpanded=false;
 let radioCatalogue=[];
 let discoveryRequest;
 let directory,directoryImport;
 function webAddress(value){
  try{
   const url=new URL(value);
   return url.protocol==='https:'&&!url.username&&!url.password?url:null;
  }catch{return null;}
 }
 function normalize(name){
  return name.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu,'')
   .replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim().replace(/\bantenn?a\s*1\b/g,'antena 1');
 }
 function searchKey(name){
  return normalize(name).replace(/(\d) (?=\d)/g,'$1-').replaceAll(' ','');
 }
 function matchesName(name,term){
  if(!term)return true;
  const label=searchKey(name);
  const start=label.indexOf(term);
  // A frequency or station number must not match a longer number (Antena 1 vs 100).
  return start>=0&&(!/\d$/.test(term)||!/^\d/.test(label.slice(start+term.length)));
 }

 const radioSearch=$('radio-search'),radioGroup=$('radio-options');
 const countryCodes=new Set(),iprdCountries=new Set();
 const selectedValues=select=>new Set([...select.selectedOptions].map(o=>o.value).filter(Boolean));
 let chosenCountries=new Set(),chosenGenres=new Set(),regionInitialized=false;
 function defaultRadioRegion(){
  if(regionInitialized)return;
  regionInitialized=true;
  // Only use an explicit region. A language on its own does not identify a country.
  try{
   const region=new Intl.Locale(navigator.language).region;
   if(/^[A-Z]{2}$/.test(region)){
    countryCodes.add(region);
    chosenCountries.add(region);
   }
  }catch{}
 }
 const cachedLists=new Map();
 const indexes=[{load:'countries'},{load:'publicCountries',public:true}];
 let searchTerm='',loading=false,partial=false;
 function matchesRadioFilters(station){
  return (!chosenGenres.size||station.genres?.some(genre=>chosenGenres.has(genre)))
   &&(!chosenCountries.size||chosenCountries.has(radioCountryKey(station)))
   &&(matchesName(station.name,searchTerm)||station.aliases?.some(name=>matchesName(name,searchTerm)));
 }
 function discoverStations(){
  const current=avsPlayer.currentStation;
  const eligible=station=>station.url!==current?.url&&matchesRadioFilters(station);
  const familiar=new Set([...stations,...favorites.values(),...discoveries].map(station=>station.url));
  const pool=radioCatalogue.filter(station=>!familiar.has(station.url)&&eligible(station));
  if(!pool.length)pool.push(...availableRadios().filter(eligible));
  const choices=[];
  while(pool.length&&choices.length<7)choices.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  return choices;
 }
 function radioCountryKey(station){
  return /^[A-Z]{2}$/.test(station.countryCode||'')?station.countryCode:(station.country||'');
 }
 let regionNames,regionLanguage;
 function radioCountry(station){
  if(/^[A-Z]{2}$/.test(station.countryCode||'')&&Intl.DisplayNames){
   if(regionLanguage!==document.documentElement.lang){
    regionLanguage=document.documentElement.lang;
    regionNames=new Intl.DisplayNames(regionLanguage,{type:'region'});
   }
   return regionNames.of(station.countryCode);
  }
  return window.PutsI18n?.t(station.country||'')??station.country??'';
 }

 new MutationObserver(placeSource).observe($('radio-status'),{childList:true,characterData:true,subtree:true});
 const favoriteKey='putsputs-radio-favorites-v1';
 const favorites=new Map();
 try{
  const saved=localStorage.getItem(favoriteKey);
  const entries=saved===null?[{
   name:'Sunset Chillout Lounge',countryCode:'US',genres:['electronic'],
   site:'https://sunsetchilloutlounge.com/',
   logo:'https://sunsetchilloutlounge.com/wp-content/uploads/2023/04/sunrise_sunset_captions_puns_quotes_instagram-7-300x225.jpg',
   url:'https://listen.radioking.com/radio/571682/stream/631712'
  },picks.find(item=>item.countryCode==='BR'&&item.name==='Antena 1')]:JSON.parse(saved);
  for(const entry of entries){
   if(!webAddress(entry?.url)||typeof entry.name!=='string'||!entry.name.trim())continue;
   const station=picks.find(item=>item.url===entry.url)??{...entry,site:webAddress(entry.site)?.href};
   favorites.set(station.url,station);
  }
 }catch{}
 const star=$('radio-star');
 star.onclick=()=>{
  const station=avsPlayer.currentStation;
  if(!station)return;
  if(favorites.has(station.url))favorites.delete(station.url);
  else favorites.set(station.url,station);
  showRadioCredit(station);
  try{
   localStorage.setItem(favoriteKey,JSON.stringify([...favorites.values()]));
   window.putsMetrics?.radioFavorite(favorites.has(station.url));
  }
  catch{message('Não foi possível salvar os favoritos.','error');}
 };
 function availableRadios(){
  const unique=new Map();
  for(const station of [...favorites.values(),...picks,...discoveries,...radioCatalogue]){
   if(!unique.has(station.url))unique.set(station.url,station);
  }
  return [...unique.values()];
 }
 function setRadioOptions(select,allLabel,options,collator){
  const selected=select===radioRegion?chosenCountries:chosenGenres;
  const sorted=[...options].sort((a,b)=>collator.compare(a[1],b[1]));
  const rows=[new Option(PutsI18n.t(allLabel),'',false,!selected.size)];
  for(const [key,label] of sorted)rows.push(new Option(label,key,false,selected.has(key)));
  select.replaceChildren(...rows);
  window.PutsChoices?.sync(select);
 }
 // Share the in-flight decode, then retain only the two small bitmaps.
 // Drawing a cross-origin canvas is allowed without reading its pixels.
 const stationArt=new Map();
 async function loadStationArt(url){
  const image=new Image();
  image.referrerPolicy='no-referrer';
  image.decoding='async';
  image.fetchPriority='low';
  image.src=url;
  await image.decode();
  const backdrop=document.createElement('canvas'),badge=document.createElement('canvas');
  backdrop.width=16;
  backdrop.height=8;
  const context=backdrop.getContext('2d');
  context.imageSmoothingQuality='high';
  if('filter' in context)context.filter='blur(1.8px) saturate(190%)';
  else backdrop.style.filter='blur(12px) saturate(190%)';
  context.drawImage(image,-2,-4,20,16);
  badge.width=badge.height=96;
  const ink=badge.getContext('2d');
  const scale=badge.width/Math.max(image.naturalWidth,image.naturalHeight);
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
  ink.imageSmoothingQuality='high';
  ink.drawImage(image,(badge.width-width)/2,(badge.height-height)/2,width,height);
  return {badge,backdrop};
 }
 function getStationArt(url){
  let art=stationArt.get(url);
  if(art)stationArt.delete(url);
  else art=loadStationArt(url).catch(()=>{
   if(stationArt.get(url)===art)stationArt.delete(url);
   return null;
  });
  stationArt.set(url,art);
  if(stationArt.size>96)stationArt.delete(stationArt.keys().next().value);
  return art;
 }
 function copyStationArt(source,className){
  const layer=source.cloneNode();
  layer.className=className;
  layer.setAttribute('aria-hidden','true');
  layer.getContext('2d').drawImage(source,0,0);
  return layer;
 }
 async function paintStationLogo(button){
  const url=button.dataset.logo;
  if(!url)return;
  const art=await getStationArt(url);
  if(!button.isConnected||button.dataset.logo!==url||button.querySelector('.radio-backdrop'))return;
  if(!art){button.dataset.logoFailed='';return;}
  button.prepend(copyStationArt(art.backdrop,'radio-backdrop'),copyStationArt(art.badge,'radio-badge'));
  if(button.matches(':hover'))prepareRadioSpin(button);
 }
 // Reuse the tiny blurred bitmap. Only a hovered station needs a rotating layer.
 function prepareRadioSpin(button){
  if(motionPreference.matches||stageMotion.checked||!matchMedia('(hover:hover)').matches||
     button.querySelector('.radio-spin'))return;
  const backdrop=button.querySelector('.radio-backdrop');
  if(!backdrop)return;
  const spin=copyStationArt(backdrop,'radio-spin');
  spin.onanimationcancel=()=>spin.remove();
  spin.ontransitionend=()=>{
   if(!button.matches(':hover'))spin.remove();
  };
  backdrop.after(spin);
 }
 const logoObserver=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting||!target.isConnected)continue;
   logoObserver.unobserve(target);
   paintStationLogo(target);
  }
 },{rootMargin:'60px 0px'});
 function queueStationLogo(button,logo){
  if(button.dataset.logo===logo)return;
  logoObserver?.unobserve(button);
  button.querySelectorAll('.radio-backdrop,.radio-spin,.radio-badge').forEach(layer=>layer.remove());
  delete button.dataset.logoFailed;
  const url=logo&&webAddress(logo);
  if(!url){delete button.dataset.logo;return;}
  button.dataset.logo=url.href;
  if(logoObserver)logoObserver.observe(button);
  else paintStationLogo(button);
 }
 // Reveal each new row once, when it reaches the scrollable panel.
 let radioEntrance;
 function queueRadioEntrance(button){
  if(reduceSampleMotion.matches||!window.IntersectionObserver)return;
  radioEntrance??=new IntersectionObserver(entries=>{
   let order=0;
   for(const {target,isIntersecting} of entries){
    if(!isIntersecting||!target.isConnected)continue;
    radioEntrance.unobserve(target);
    if(target.matches(':focus-visible')||reduceSampleMotion.matches){
     target.classList.remove('radio-waiting');
     continue;
    }
    target.style.setProperty('--radio-delay',Math.min(order++,8)*24+'ms');
    target.classList.replace('radio-waiting','radio-enter');
    target.addEventListener('animationend',event=>{
     if(event.animationName==='radio-arrive')target.classList.remove('radio-enter');
    },{once:true});
   }
  },{root:radioFeed,rootMargin:'0px 0px 24px'});
  button.classList.add('radio-waiting');
  radioEntrance.observe(button);
 }
 function renderRadios(updateFilters=false){
  if(!radioGroup.open||$('source-panel').hidden)return;
  const entries=availableRadios();
  if(updateFilters){
   const collator=new Intl.Collator(document.documentElement.lang,{sensitivity:'base',numeric:true});
   const genres=new Map(Object.entries(radioGenres).map(([key,[label]])=>[key,PutsI18n.t(label)]));
   const countries=new Map();
   for(const entry of entries){
    const country=radioCountryKey(entry);
    if(country&&!countries.has(country))countries.set(country,radioCountry(entry));
   }
   const regions=Intl.DisplayNames&&new Intl.DisplayNames(document.documentElement.lang,{type:'region'});
   for(const code of countryCodes)countries.set(code,regions?.of(code)||code);
   setRadioOptions(radioGenre,'Todos os estilos',genres,collator);
   setRadioOptions(radioRegion,'Todos os países',countries,collator);
  }
  const matches=entries.filter(matchesRadioFilters);
  const choosing=document.documentElement.dataset.intro==='choose';
  const compact=choosing&&$('radio-options').hasAttribute('data-peek');
  if(choosing&&intro.station)matches.sort((a,b)=>Number(b.url===intro.station.url)-Number(a.url===intro.station.url));
  const visible=compact?(intro.station?[intro.station]:[]):matches.slice(0,choosing&&!introExpanded?8:radioLimit);
  if(compact){
   const hint=$('radio-options').querySelector('.intro-reveal');
   const next=matches.find(entry=>entry.url!==intro.station?.url);
   hint.firstChild.textContent=next?.name||'';
   hint.hidden=!next;
  }
  if(choosing&&!compact&&!intro.station)$('radio-status').textContent='';
  if(compact&&!intro.station)$('radio-status').textContent=PutsI18n.t(intro.exhausted?'Esta rádio está indisponível. Tente outra estação.':'Sintonizando…');
  if(compact&&intro.station&&!avsPlayer.pendingStation)$('radio-status').textContent='';
  const urls=new Set(visible.map(entry=>entry.url));
  for(const [url,button] of stationButtons){
   if(urls.has(url))continue;
   if(button===document.activeElement)($('radio-genre-trigger')||radioGenre).focus({preventScroll:true});
   radioEntrance?.unobserve(button);
   logoObserver?.unobserve(button);
   button.parentElement.remove();
   stationButtons.delete(url);
  }
  let previous=null;
  for(const [index,entry] of visible.entries()){
   const existing=stationButtons.get(entry.url);
   const button=existing||makeStationButton(entry);
   queueStationLogo(button,entry.logo);
   if(!existing&&!choosing&&index>=8)queueRadioEntrance(button);
   const genres=(entry.genres||[]).filter(key=>Object.hasOwn(radioGenres,key)).map(key=>PutsI18n.t(radioGenres[key][0]));
   const country=radioCountry(entry);
   const details=chosenCountries.size===1?(entry.credit||genres.join(' · ')||country):[country,...genres].filter(Boolean).join(' · ');
   const detail=button.lastElementChild;
   if(detail.textContent!==details)detail.textContent=details;
   detail.hidden=!details;
   button.title=[entry.name,entry.credit,country,...genres].filter(Boolean).join(' · ');
   const next=previous?previous.nextElementSibling:radioList.firstElementChild;
   const item=button.parentElement;
   if(next!==item)radioList.insertBefore(item,next);
   previous=item;
   button.classList.toggle('pinned',favorites.has(entry.url));
   setRadioState(button,'aria-busy',entry.url===avsPlayer.pendingStation?.url);
   setRadioState(button,'aria-current',entry.url===avsPlayer.currentStation?.url);
  }
  syncRadioTrack();
  const morePages=hasRadioPages();
  $('radio-empty').hidden=loading||partial||morePages||matches.length>0;
  $('radio-content').setAttribute('aria-busy',String(loading));
  $('radio-count').textContent=loading?PutsI18n.t('Buscando rádios…'):matches.length.toLocaleString(document.documentElement.lang)+(morePages?'+':'');
  $('radio-partial').hidden=loading||!(partial||indexes.some(index=>index.failed));
  radioMore.hidden=choosing?matches.length<=visible.length:matches.length<=radioLimit&&!morePages;
  radioMore.disabled=loading&&matches.length<radioLimit+radioPageSize;
  setRadioState(radioMore,'aria-busy',radioMore.disabled);
  $('radio-random').disabled=!matches.some(entry=>entry.url!==avsPlayer.currentStation?.url);
  placeSource();
  updateRadioEdges();
 }
 function setRadioState(button,attribute,active){
  if(active)button.setAttribute(attribute,'true');
  else button.removeAttribute(attribute);
 }
 const radioTrack=$('radio-track');
 let logoUrl,trackStream,stopTrack,trackLabel,trackButton;
 function syncRadioTrack(){
  const button=stationButtons.get(trackStream);
  if(trackButton!==button){
   trackButton?.removeAttribute('data-no-track');
   trackButton?.removeAttribute('aria-describedby');
   trackButton=button;
   if(button)button.after(radioTrack);
   else radioList.after(radioTrack);
  }
  // A pending request has no label yet. Only a completed, empty result gets the hint.
  button?.toggleAttribute('data-no-track',trackLabel==='');
  const label=button?trackLabel||'':'';
  if(radioTrack.textContent===label)return;
  const reveal=label&&radioTrack.hidden&&document.activeElement===button;
  radioTrack.textContent=radioTrack.title=label;
  radioTrack.hidden=!label;
  if(label)button.setAttribute('aria-describedby',radioTrack.id);
  else button?.removeAttribute('aria-describedby');
  placeSource();
  if(reveal)button.parentElement.scrollIntoView({block:'nearest'});
  updateRadioEdges();
 }
 function displayTrack(label){
  trackLabel=label;
  syncRadioTrack();
 }
 function updateRadioMedia(station){
  const visible=station&&radioGroup.open&&!$('source-panel').hidden&&!document.hidden&&
   document.documentElement.dataset.intro!=='choose';
  const pick=visible&&picks.find(item=>item.url===station.url);
  const logo=visible?webAddress(pick?.logo||station.logo)?.href:undefined;
  if(logo!==logoUrl){
   logoUrl=logo;
   const badge=$('radio-logo');
   badge.querySelector('canvas')?.remove();
   if(logo)getStationArt(logo).then(art=>{
    if(!art||logoUrl!==logo||badge.querySelector('canvas'))return;
    const icon=copyStationArt(art.badge,'radio-current-logo');
    icon.dataset.logo=logo;
    badge.append(icon);
   });
  }
  const stream=visible&&directory&&!avsPlayer.isPaused&&!avsPlayer.pendingStation?station.url:null;
  if(stream===trackStream)return;
  stopTrack?.();
  trackStream=stream;
  displayTrack(null);
  stopTrack=stream?directory.watchTrack(stream,displayTrack):null;
 }
 function showRadioCredit(station,updateFilters=false){
  $('radio-random-label').textContent=PutsI18n.t('Me leva pra algum lugar');
  if(station&&!picks.some(entry=>entry.url===station.url)&&!favorites.has(station.url)&&
    !discoveries.some(entry=>entry.url===station.url)){
   discoveries.push(station);
   if(discoveries.length>2)discoveries.shift();
   updateFilters=true;
  }
  renderRadios(updateFilters);
  const saved=favorites.has(station?.url);
  star.textContent=saved?'★':'☆';
  star.setAttribute('aria-pressed',String(saved));
  star.title=PutsI18n.t(saved?'Remover dos favoritos':'Favoritar rádio');
  star.setAttribute('aria-label',star.title);
  $('radio-now').hidden=!station;
  updateRadioMedia(station);
  if(station){
   $('radio-now-label').textContent=PutsI18n.t(avsPlayer.isPaused?'Pausado':'Tocando agora');
   if(station.site)$('radio-site').href=station.site;
   else $('radio-site').removeAttribute('href');
   $('radio-site').textContent=station.name;
   const details=[station.credit,radioCountry(station)].filter(Boolean);
   $('radio-details').textContent=details.join(' · ');
  }
  placeSource();
 }
 document.addEventListener('puts-radio-station',({detail:station})=>showRadioCredit(station));
 document.addEventListener('puts-language-change',()=>showRadioCredit(avsPlayer.currentStation,true));
 async function tune(selection){
  const selected=await avsPlayer.selectRadio(selection);
  if(!selected||avsPlayer.currentStation!==selected)return;
  if(selected.id)directory?.report(selected.id);
  document.dispatchEvent(new Event('puts-audio-selected'));
 }
 async function tuneRandom(){
  const button=$('radio-random'), request=discoveryRequest=Symbol();
  button.setAttribute('aria-busy','true');
  try{
   await tune(discoverStations);
  }finally{
   if(discoveryRequest===request)button.removeAttribute('aria-busy');
  }
 }
 function makeStationButton(station){
  const button=document.createElement('button');
  button.type='button';
  button.className='audio-choice radio-station';
  const item=document.createElement('div');
  item.className='radio-entry';
  item.append(button);
  const name=document.createElement('span');
  name.className='radio-name';
  name.textContent=station.name;
  button.append(name,document.createElement('small'));
  button.dataset.i18nIgnore='';
  // Scrolling new cards underneath a stationary pointer must not start audio.
  let hovering=false;
  button.addEventListener('pointerenter',event=>{
   if(event.pointerType==='mouse')prepareRadioSpin(button);
  });
  button.addEventListener('pointermove',event=>{
   if(event.pointerType!=='mouse'||hovering)return;
   hovering=true;
   avsPlayer.previewRadio(station,button);
  });
  button.addEventListener('pointerleave',event=>{
   if(event.pointerType==='mouse'&&hovering){hovering=false;avsPlayer.stopSample();}
  });
  button.addEventListener('focus',()=>avsPlayer.previewRadio(station,button));
  button.addEventListener('blur',()=>avsPlayer.stopSample());
  button.onclick=()=>tune(station);
  stationButtons.set(station.url,button);
  return button;
 }
 let activeList,activeSearch,searchTimer,extraResults=[],searchNext=[],searchName;
 function updateCatalogue(){
  const {lists}=activeList;
  if(!activeList.entries){
   const sources=lists.map(list=>[...list.popular,...list.publicList,...list.pages]);
   // Interleave countries so one large directory cannot fill the whole first page.
   const mixed=[];
   for(let i=0;sources.some(rows=>i<rows.length);i++){
    for(const rows of sources)if(rows[i])mixed.push(rows[i]);
   }
   activeList.rows=mixed;
   activeList.entries=directory.merge(picks,mixed,radioGenres);
  }
  radioCatalogue=extraResults.length?directory.merge(picks,[...activeList.rows,...extraResults],radioGenres):activeList.entries;
  const previousSize=countryCodes.size;
  for(const row of radioCatalogue)countryCodes.add(row.countryCode);
  loading=lists.some(list=>list.requests>0)||!!activeSearch;
  partial=!!(lists.some(list=>list.failed||list.pageFailed)||activeList.searchFailed);
  for(const station of favorites.values()){
   if(station.genres?.length&&station.logo)continue;
   const metadata=radioCatalogue.find(row=>row.url===station.url||(row.id&&row.id===station.id));
   if(metadata){
    station.logo||=metadata.logo;
    station.genres=metadata.genres;
    station.countryCode=metadata.countryCode;
   }
  }
  updateRadioMedia(avsPlayer.currentStation);
  renderRadios(countryCodes.size!==previousSize);
  if(waitingForPage&&!loading)checkRadioEnd();
 }
 function hasRadioPages(){
  return searchTerm.length>=3?searchNext.length>0:activeList?.lists.some(list=>list.next!=null);
 }
 function cancelSearch(){
  clearTimeout(searchTimer);
  activeSearch?.abort();
  activeSearch=null;
 }
 async function fetchRadioMatches(request,pages){
  const results=await Promise.allSettled(pages.map(({country,offset})=>
   directory.search(country,searchName,request.signal,offset)));
  if(activeSearch!==request)return;
  searchNext=[];
  activeList.searchFailed=false;
  for(const [index,result] of results.entries()){
   const {country}=pages[index];
   if(result.status==='rejected'){
    activeList.searchFailed=true;
    searchNext.push(pages[index]);
   }else{
    extraResults.push(...result.value.rows);
    if(result.value.next!=null)searchNext.push({country,offset:result.value.next});
   }
  }
  activeSearch=null;
  updateCatalogue();
 }
 function searchRadios(){
  cancelSearch();
  extraResults=[];
  searchNext=[];
  searchName=radioSearch.value.trim().replace(/\bantenn?a\s*1\b/ig,'Antena 1');
  searchTerm=searchKey(searchName);
  resetRadioFeed();
  if(!activeList)return renderRadios();
  activeList.searchFailed=false;
  if(searchTerm.length>=3){
   const request=activeSearch=new AbortController();
   searchTimer=setTimeout(()=>fetchRadioMatches(request,activeList.lists.map(({country})=>({country,offset:0}))),400);
  }
  updateCatalogue();
 }
 async function requestList(list,key,promise){
  list.requests++;
  try{
   const result=await promise;
   if(key==='publicList')list.publicList=result;
   else{
    list[key].push(...result.rows);
    list.next=result.next;
    list.pageFailed=false;
   }
  }catch{
   if(key==='pages')list.pageFailed=true;
   else list.failed=true;
  }
  finally{
   list.requests--;
   if(activeList?.lists.includes(list)){
    activeList.entries=null;
    updateCatalogue();
   }
  }
 }
 function addPlaylist(list,country){
  if(!iprdCountries.has(country)||list.iprd)return;
  list.iprd=true;
  requestList(list,'publicList',directory.playlist(country));
 }
 function selectCountry(){
  chosenCountries=selectedValues(radioRegion);
  if(!directory)return renderRadios();
  const countries=chosenCountries.size?[...chosenCountries]:[''];
  const lists=countries.map(country=>{
   let list=cachedLists.get(country);
   if(!list||list.failed){
    list={country,popular:[],publicList:[],pages:[],requests:0};
    requestList(list,'popular',directory.search(country,''));
   }
   cachedLists.delete(country);
   cachedLists.set(country,list);
   addPlaylist(list,country);
   return list;
  });
  while(cachedLists.size>Math.max(8,lists.length))cachedLists.delete(cachedLists.keys().next().value);
  activeList={lists};
  searchRadios();
 }
 function loadDirectories(){
  for(const index of indexes){
   if(index.started)continue;
   index.started=true;
   index.failed=false;
   directory[index.load]().then(codes=>{
    for(const code of codes){
     countryCodes.add(code);
     if(index.public)iprdCountries.add(code);
    }
    if(index.public)for(const list of activeList.lists)addPlaylist(list,list.country);
    loading=activeList.lists.some(list=>list.requests>0)||!!activeSearch;
    renderRadios(true);
   },()=>{
    index.started=false;
    index.failed=true;
    renderRadios();
   });
  }
 }
 async function openRadios(){
  updateRadioMedia(avsPlayer.currentStation);
  if(!radioGroup.open||$('source-panel').hidden){
   waitingForPage=false;
   if(activeSearch){cancelSearch();activeList.searchInterrupted=true;}
   return;
  }
  if(document.documentElement.dataset.intro!=='choose')defaultRadioRegion();
  $('radio-choices').hidden=false;
  $('radio-skeleton').hidden=true;
  showRadioCredit(avsPlayer.currentStation,true);
  if(document.documentElement.dataset.intro==='choose')return;
  if(!directory){
   loading=true;
   renderRadios();
   if(directoryImport)return;
   const url=new URL(radioGroup.dataset.radioSrc,document.baseURI);
   try{
    directoryImport=import(url.href);
    const module=await directoryImport;
    directory=module.default({webAddress,normalize,pageSize:radioPageSize});
    updateRadioMedia(avsPlayer.currentStation);
   }catch{
    directoryImport=null;
    loading=false;
    partial=true;
    renderRadios();
    return;
   }
   if(!radioGroup.open||$('source-panel').hidden)return;
  }
  if(!activeList||activeList.lists.some(list=>list.failed)||activeList.searchFailed)selectCountry();
  else if(activeList.searchInterrupted){
   activeList.searchInterrupted=false;
   searchRadios();
  }
  loadDirectories();
 }
 function updateRadioEdges(){
  radioFeed.classList.toggle('has-above',radioFeed.scrollTop>4);
  radioFeed.classList.toggle('has-below',radioFeed.scrollHeight-radioFeed.scrollTop-radioFeed.clientHeight>4);
 }
 function resetRadioFeed(){
  radioLimit=radioPageSize;
  waitingForPage=false;
  lastRadioTop=radioFeed.scrollTop=0;
 }
 function checkRadioEnd(){
  waitingForPage=false;
  if(!radioGroup.open||$('source-panel').hidden||document.documentElement.dataset.intro==='choose'||
     radioMore.hidden||radioMore.matches(':focus-visible')||activeList?.lists.some(list=>list.pageFailed)||activeList?.searchFailed)return;
  if(radioFeed.scrollHeight-radioFeed.scrollTop-radioFeed.clientHeight>160)return;
  if(radioMore.disabled){waitingForPage=true;return;}
  appendRadios();
 }
 async function appendRadios(event){
  const firstNew=radioList.childElementCount;
  const list=activeList,term=searchTerm,genres=chosenGenres;
  const keyboard=event?.detail===0;
  if(document.documentElement.dataset.intro==='choose')introExpanded=true;
  waitingForPage=false;
  radioLimit=firstNew+radioPageSize;
  renderRadios();
  if(hasRadioPages()&&!loading&&radioList.childElementCount<radioLimit){
   loading=true;
   renderRadios();
   if(searchTerm.length>=3)await fetchRadioMatches(activeSearch=new AbortController(),searchNext);
   else{
    const pending=list.lists.filter(source=>source.next!=null);
    await Promise.all(pending.map(source=>requestList(source,'pages',directory.search(source.country,'',undefined,source.next))));
   }
   if(activeList!==list||term!==searchTerm||genres!==chosenGenres||!radioGroup.open||$('source-panel').hidden)return;
  }
  // Only keyboard activation moves focus. Scrolling never tunes a station.
  if(keyboard&&(document.activeElement===radioMore||document.activeElement===body))
   radioList.children[firstNew]?.querySelector('button').focus({preventScroll:true});
 }
 function loadRadios(){
  for(const select of [radioGenre,radioRegion])window.PutsChoices?.multi(select);
  $('radio-random').onclick=tuneRandom;
  radioGroup.addEventListener('toggle',openRadios);
  document.addEventListener('visibilitychange',()=>updateRadioMedia(avsPlayer.currentStation));
  document.addEventListener('puts-source-panel',event=>{
   if(!event.detail.open)openRadios();
  });
  radioSearch.oninput=searchRadios;
  radioRegion.onchange=selectCountry;
  radioGenre.onchange=()=>{
   chosenGenres=selectedValues(radioGenre);
   resetRadioFeed();
   renderRadios();
  };
  radioMore.onclick=appendRadios;
  new ResizeObserver(updateRadioEdges).observe(radioFeed);
  radioFeed.addEventListener('scroll',()=>{
   updateRadioEdges();
   const top=radioFeed.scrollTop;
   if(top>lastRadioTop)checkRadioEnd();
   else waitingForPage=false;
   lastRadioTop=top;
  },{passive:true});
 }
 document.addEventListener('DOMContentLoaded',loadRadios,{once:true});
 const sampleRows=[],openingTrack=window.PutsOnboarding?.track;
 const reduceSampleMotion=matchMedia('(prefers-reduced-motion: reduce)');
 reduceSampleMotion.addEventListener('change',()=>{
  if(!reduceSampleMotion.matches)return;
  radioEntrance?.disconnect();
  for(const button of stationButtons.values())button.classList.remove('radio-waiting','radio-enter');
 });
 const spectrumEdges=Array.from({length:21},(_,i)=>35*Math.pow(14000/35,i/20));
 for(const [key,track] of Object.entries(window.PutsTracks||{}).sort(([a],[b])=>Number(b===openingTrack)-Number(a===openingTrack))){
  if(track.score)continue; // Original scores follow the visual in their own source.
  const button=document.createElement('button');button.className='audio-choice audio-sample';
  button.dataset.sampleKey=key;
  const name=document.createElement('strong'),detail=document.createElement('small');
  const credits=document.createElement('bdi');
  name.textContent=track.name;
  trackInfo(credits,[track.genre,track.author,track.license],' · ');
  detail.append(credits);
  button.append(name,detail);
  const spectrum=document.createElement('span');
  spectrum.className='sample-spectrum';
  spectrum.setAttribute('aria-hidden','true');
  for(let bin=0;bin<20;bin++){
   const bar=document.createElement('span');
   spectrum.append(bar);
  }
  button.append(spectrum);
  sampleRows.push({key,track,button,bars:[...spectrum.children]});
  let marquee;
  button.addEventListener('pointerenter',event=>{
   if(event.pointerType!=='mouse')return;
   avsPlayer.previewSample(key,button);
   const overflow=credits.offsetWidth-detail.clientWidth;
   if(overflow<=1||reduceSampleMotion.matches)return;
   const direction=getComputedStyle(detail).direction==='rtl'?1:-1;
   marquee=credits.animate([
    {transform:'translateX(0)',offset:0},
    {transform:'translateX(0)',offset:.12},
    {transform:'translateX('+direction*overflow+'px)',offset:.88},
    {transform:'translateX('+direction*overflow+'px)',offset:1}
   ],{duration:1400+overflow*32,iterations:Infinity,direction:'alternate'});
   detail.classList.add('is-scrolling');
  });
  button.addEventListener('pointerleave',()=>{
   marquee?.cancel();
   detail.classList.remove('is-scrolling');
   avsPlayer.stopSample();
  });
  button.addEventListener('focus',()=>avsPlayer.previewSample(key,button));
  button.addEventListener('blur',()=>avsPlayer.stopSample());
  button.onclick=async()=>{
   avsPlayer.stopSample();
   button.disabled=true;
   try{
    await avsPlayer.selectExample(key);
    if(avsPlayer.currentTrack!==track||!avsPlayer.isPlaying)return;
    sourcePanel(false);
    document.dispatchEvent(new Event('puts-audio-selected'));
   }finally{button.disabled=false;}
  };
  sampleList.append(button);
 }
 setInterval(()=>{
  if($('source-panel').hidden||!$('sample-audio').open||document.hidden)return;
  avsPlayer.refreshSampleSpectrum();
  for(const {key,track,button,bars} of sampleRows){
   const selected=track===avsPlayer.currentTrack;
   if(selected!==button.hasAttribute('aria-current')){
    if(selected)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
   }
   const active=!reduceSampleMotion.matches&&(Boolean(button.dataset.samplePlaying)||
    (selected&&avsPlayer.isPlaying&&!trackPicker.dataset.samplePlaying));
   button.toggleAttribute('data-spectrum-visible',active);
   if(active)bars.forEach((bar,i)=>bar.style.setProperty('--bin-level',avsPlayer.sampleEnergy(key,spectrumEdges[i],spectrumEdges[i+1])));
  }
 },50);
 aboutDialog.querySelector('[data-faq-milkdrop]').onclick=()=>{
  aboutDialog.close();
  $('preset-search').value='';
  $('preset-category').value='local';
  $('library-toggle').click();
  $('panel-explore').scrollTop=0;
  $('milkdrop-import').focus({preventScroll:true});
  $('milkdrop-import').click();
 };
 const touchLibrary=matchMedia('(pointer:coarse)');
 const groupByStyle=$('group-by-style'),groupByStyleKey='putsputs-group-by-style';
 try{groupByStyle.ariaPressed=String(localStorage.getItem(groupByStyleKey)!=='false');}catch{}
 groupByStyle.onclick=()=>{
  groupByStyle.ariaPressed=String(groupByStyle.ariaPressed!=='true');
  try{localStorage.setItem(groupByStyleKey,groupByStyle.ariaPressed);}catch{}
  renderLibrary();
  $('panel-explore').scrollTop=0;
 };
 document.addEventListener('avs-preview-choices',()=>{
  if(groupByStyle.ariaPressed==='false'||$('preset-search').value)renderLibrary();
 });
 function focusSearch(){
  if(!$('library-dialog').open)return;
  if(!touchLibrary.matches)$('preset-search').focus({preventScroll:true});
  else if(document.activeElement===document.body)$('library-close').focus({preventScroll:true});
 }
 $('library-toggle').onclick=()=>{
  // Let touch users browse without raising the keyboard.
  $('preset-search').autofocus=!touchLibrary.matches;
  $('library-close').autofocus=touchLibrary.matches;
  window.AvsPreviews?.loadChoices();
  renderLibrary(true);
  $('library-dialog').showModal();
 };
 $('session-toggle').onclick=()=>{
  const panel=$('session-options');
  panel.hidden=!panel.hidden;
  $('session-toggle').setAttribute('aria-expanded',String(!panel.hidden));
  focusSearch();
 };
 const reprisePreset='file:presets/reprise.js';
 $('library-reprise').onclick=()=>{
  if($('preset').value!==reprisePreset){
   // Match a recent visual selected from outside the current collection.
   if(!library.allows(reprisePreset))changeMode('all');
   library.load(reprisePreset,{selectionKind:'manual',randomizeLook:false});
  }
  $('library-dialog').close('selected');
 };
 $('library-close').onclick=()=>$('library-dialog').close();
 $('library-dialog').addEventListener('close',()=>{
  if($('library-dialog').open)return;
  $('preset-cards').replaceChildren();
  window.AvsPreviews?.refresh();
 });
 $('library-dialog').addEventListener('click',event=>{if(event.target===$('library-dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
 const variantMode=$('variant-mode'),variantModeKey='putsputs-variant-mode';
 function setVariantMode(enabled){
  variantMode.ariaPressed=String(enabled);
  const prev=$('deck-prev'),next=$('deck-next');
  prev.ariaLabel=enabled?'Variante ou visual anterior':'Visual anterior';
  next.ariaLabel=enabled?'Próxima variante ou visual':'Próximo visual';
  prev.title=enabled?prev.ariaLabel:'Visual anterior · ←';
  next.title=enabled?next.ariaLabel:'Próximo visual · →';
 }
 try{setVariantMode(localStorage.getItem(variantModeKey)==='true');}catch{}
 variantMode.onclick=()=>{
  setVariantMode(variantMode.ariaPressed!=='true');
  try{localStorage.setItem(variantModeKey,variantMode.ariaPressed);}catch{}
 };
 const stageStar=$('stage-star'),library=window.presetLibrary;
 const translateAction=key=>window.PutsI18n?.t(key)??key;
 const turnPageButton=$('turn-ink-page');
 turnPageButton.onclick=()=>turnInkPage();
 const syncTurnPage=()=>{turnPageButton.hidden=!canTurnInkPage();};
 for(const event of ['avs-preset-loaded','avs-preset-presented','avs-preset-model-change','avs-preset-draft']){
  document.addEventListener(event,syncTurnPage);
 }
 syncTurnPage();
 // Keep the same quick choices on small screens. Only the auxiliary
 // actions move into the overflow menu.
 const more=$('deck-more'),actions=$('deck-actions');
 function closeMore(){
  actions.hidden=true;
  more.setAttribute('aria-expanded','false');
 }
 function placeQuickReset(){
  if(!compactDeck.matches)$('share-current').after($('preset-reset'));
  // Loading a customized visual must not shift the familiar next arrow on arrival.
  else if(visualHeading.hasAttribute('data-after-intro'))actions.prepend($('preset-reset'));
  else $('advanced-flag').parentElement.before($('preset-reset'));
 }
 function setupCompactDeck(){
  const deck=visualHeading.closest('.preset-deck');
  const extras=['stage-star','share-current','visual-credit','record-visual','preset-random','shuffle-mode','shuffle-interval','pin-ui','hide-ui','full'];
  const positions=new Map();
  function layout(){
   closeMore();
   PresetSettings.closeChoices();
   deck.toggleAttribute('data-compact',compactDeck.matches);
   if(compactDeck.matches){
    $('library-toggle').setAttribute('aria-describedby','visual-title');
    for(const id of extras){
     const item=$(id),anchor=document.createComment(id);
     item.before(anchor);
     positions.set(item,anchor);
     actions.append(item);
    }
   }else{
    $('library-toggle').removeAttribute('aria-describedby');
    for(const [item,anchor] of positions)anchor.replaceWith(item);
    positions.clear();
   }
   placeQuickReset();
  }
  more.onclick=()=>{
   if(!actions.hidden){closeMore();return;}
   actions.hidden=false;
   more.setAttribute('aria-expanded','true');
   if(more.matches(':focus-visible'))actions.querySelector('button:not([hidden]):enabled')?.focus();
  };
  document.addEventListener('pointerdown',event=>{
   if(!actions.hidden&&!actions.contains(event.target)&&!more.contains(event.target))closeMore();
  });
  document.addEventListener('keydown',event=>{
   if(!compactDeck.matches||event.key!=='Escape'||$('quick-editor').matches(':popover-open')||
      picker.querySelector('.model-summary[aria-expanded=true]')||document.querySelector('dialog[open]')||
      !settingsPanel.hidden||!$('source-panel').hidden)return;
   if(!actions.hidden){closeMore();more.focus();}
   else if(settingsLevel===1)leaveStudio(0);
   else return;
   event.stopImmediatePropagation();
   event.preventDefault();
  },true);
  for(const id of ['record-visual','full'])$(id).addEventListener('click',event=>{
   if(actions.hidden)return;
   closeMore();
   if(!event.detail)more.focus({preventScroll:true});
  });
  document.addEventListener('avs-preset-loaded',closeMore);
  $('hide-ui').addEventListener('click',closeMore);
  compactDeck.addEventListener('change',layout);
  layout();
 }
 setupCompactDeck();
 let activeVisual=null;
 const lastVisual=recentPresets[0];
 function syncStageStar(){
  const saved=favoritePresets.has(activeVisual);
  stageStar.disabled=!activeVisual;
  stageStar.textContent=saved?'★':'☆';
  stageStar.setAttribute('aria-pressed',String(saved));
  stageStar.title=translateAction(saved?'Remover dos favoritos':'Favoritar visual');
  stageStar.setAttribute('aria-label',stageStar.title);
 }
 function toggleFavorite(value){
  if(favoritePresets.has(value))favoritePresets.delete(value);
  else favoritePresets.add(value);
  if(savePresetList(favoritesKey,favoritePresets)){
   window.putsMetrics?.favorite(value,favoritePresets.has(value));
  }
  syncStageStar();
 }
 stageStar.onclick=()=>{if(activeVisual){toggleFavorite(activeVisual);renderLibrary();}};
 document.addEventListener('avs-preset-draft',()=>{activeVisual=null;syncStageStar();});
 document.addEventListener('puts-language-change',syncStageStar);
 syncStageStar();
 $('resume-visual').onclick=()=>{
  library.load(lastVisual,{selectionKind:'manual'});
  $('library-dialog').close('selected');
 };
 const partyButton=$('party'),partyDialog=$('party-dialog');
 let partySession=null;
 function partyChoices(){
  return library.entries().filter(entry=>entry.enabled&&!entry.preparing&&
   (!$('party-stars').checked||favoritePresets.has(entry.value))).map(entry=>entry.value);
 }
 function checkParty(){
  const choices=partyChoices();
  $('party-motion').hidden=false;
  $('party-tip').hidden=choices.length>=2;
  $('party-start').disabled=choices.length<2;
 }
 function syncParty(){
  const label=translateAction(partySession?'Encerrar festa':'Modo festa');
  $('party-label').textContent=label;
  partyButton.title=label+' · '+PutsI18n.t('Luzes piscantes e movimento rápido');
  partyButton.setAttribute('aria-describedby','party-motion');
  partyButton.setAttribute('aria-label',label);
  partyButton.setAttribute('aria-pressed',String(!!partySession));
  partyButton.setAttribute('aria-haspopup',partySession?'false':'dialog');
  body.classList.toggle('party-active',!!partySession);
 }
 const browserFullscreen=matchMedia('(display-mode: fullscreen)');
 let screenLock=null,requestingLock=false,retryLock;
 function needsScreen(){
  return !document.hidden&&(partySession||browserFullscreen.matches||$('full').getAttribute('aria-pressed')==='true');
 }
 async function keepAwake(){
  clearTimeout(retryLock);
  if(!needsScreen()){
   const previous=screenLock;
   screenLock=null;
   previous?.release().catch(()=>{});
   return;
  }
  if(requestingLock||screenLock||!navigator.wakeLock)return;
  requestingLock=true;
  try{
   const lock=await navigator.wakeLock.request('screen');
   if(!needsScreen()){lock.release().catch(()=>{});return;}
   if(lock.released){retryLock=setTimeout(keepAwake,10000);return;}
   screenLock=lock;
   lock.addEventListener('release',()=>{
    if(screenLock!==lock)return;
    screenLock=null;
    if(needsScreen())retryLock=setTimeout(keepAwake,5000);
   },{once:true});
  }catch{
   if(needsScreen())retryLock=setTimeout(keepAwake,30000);
  }finally{requestingLock=false;}
 }
 function endParty(){
  const session=partySession;
  if(!session)return;
  partySession=null;
  syncParty();
  keepAwake();
  if(library.shuffling)library.hold();
  if(session.entered&&$('full').getAttribute('aria-pressed')==='true')$('full').click();
  if(session.settingsLevel&&settingsLevel===0)setSettingsLevel(session.settingsLevel);
 }
 partyButton.onclick=()=>{
  if(partySession){endParty();return;}
  checkParty();
  partyDialog.showModal();
 };
 $('party-stars').onchange=checkParty;
 $('party-start').onclick=()=>{
  const values=partyChoices();
  if(values.length<2){checkParty();return;}
  partyDialog.close();
  partySession={entered:$('full').getAttribute('aria-pressed')!=='true',settingsLevel};
  syncParty();
  if(partySession.settingsLevel>=2)setSettingsLevel(0);
  if(partySession.entered)$('full').click();
  keepAwake();
  library.startSequence($('party-stars').checked?values:null);
 };
 browserFullscreen.addEventListener('change',keepAwake);
 document.addEventListener('visibilitychange',keepAwake);
 keepAwake();
 document.addEventListener('puts-language-change',syncParty);
 document.addEventListener('avs-sequence-changed',()=>{if(!library.shuffling)endParty();});
 new MutationObserver(()=>{
  if($('full').getAttribute('aria-pressed')==='false')endParty();
  keepAwake();
 }).observe($('full'),{attributes:true,attributeFilter:['aria-pressed']});
 const sequenceToggle=$('shuffle-mode'),durationPicker=$('shuffle-interval');
 sequenceToggle.onclick=()=>window.presetLibrary.toggleSequence();
 $('preset-random').onclick=()=>window.presetLibrary.random();
 function sequence(){
  const random=window.presetLibrary.shuffling;
  const label=random?'Troca automática: ligada':'Troca automática: desligada';
  sequenceToggle.dataset.sequence=random?'random':'fixed';
  sequenceToggle.setAttribute('aria-label',label);
  sequenceToggle.title=label;
  sequenceToggle.setAttribute('aria-expanded',String(random));
  $('sequence-icon').setAttribute('href',random?'#i-shuffle':'#i-cycle-off');
  durationPicker.hidden=!random;
  $('sequence-state').textContent=label;
 }
 document.addEventListener('avs-sequence-changed',sequence);
 sequence();
 // The guide and button hints use the same bindings as the keyboard.
 function setupShortcuts(){
  const guide=$('shortcut-guide'),tab=aboutDialog.querySelector('[data-about-tab=shortcuts]');
  const status=$('shortcut-status'),speed=$('visual-speed'),light=$('stage-lighting');
  const modifier=/Mac|iPhone|iPad|iPod/.test(navigator.platform)?'⌘':'Ctrl';
  let timer,previousLight='normal';
  function flash(text){
   status.textContent=text;
   clearTimeout(timer);
   timer=setTimeout(()=>status.textContent='',1300);
  }
  function adjustSpeed(direction){
   ControlStudio.setStageControl(speed,+speed.value+direction*Number(speed.step));
   flash(Number(speed.value).toLocaleString(PutsI18n.language,{minimumFractionDigits:2})+'×');
  }
  function night(){
   if(light.value!=='night')previousLight=light.value;
   ControlStudio.setStageControl(light,light.value==='night'?previousLight:'night');
   flash(translateAction('Iluminação do palco')+' · '+light.selectedOptions[0].textContent);
  }
  function choose(button){
   ControlStudio.chooseVariant(button);
   const label=button.getAttribute('aria-label');
   flash(button.matches('.effect-switch')?label+' · '+translateAction(button.ariaPressed==='true'?'Ligado':'Desligado'):label);
  }
  function adjacentVariant(direction,wrap=false){
   const variants=PresetSettings.variantButtons();
   if(variants.length<2)return;
   const current=variants.findIndex(button=>button.ariaPressed==='true');
   const next=current+direction;
   return variants[wrap?(next+variants.length)%variants.length:next];
  }
  function stepVariant(direction){
   const button=adjacentVariant(direction,true);
   if(button)choose(button);
  }
  $('variant-prev').onclick=()=>stepVariant(-1);
  $('variant-next').onclick=()=>stepVariant(1);
  function stepVisual(direction){
   if(window.PutsOnboarding?.stepVisual?.(direction))return;
   const enabled=variantMode.ariaPressed==='true';
   // During compilation or after a failed load, skip the pending visual
   // without changing the variant of the scene still on screen.
   if(enabled&&drawCode?.analyticsPreset===$('preset').value){
    const button=adjacentVariant(direction);
    if(button)return choose(button);
   }
   library.step(direction,enabled);
  }
  for(const prefix of ['deck','preset']){
   $(prefix+'-prev').onclick=()=>stepVisual(-1);
   $(prefix+'-next').onclick=()=>stepVisual(1);
  }
  function showGuide(){
   brandButton.click();
   tab.click();
   guide.parentElement.focus({preventScroll:true});
  }
  // An array of keys denotes paired actions. Modifiers belong to one key combination.
  const groups=[
   ['Visual',[
    [['ArrowLeft','ArrowRight'],'Trocar visual',['deck-prev','deck-next']],
    [['ArrowUp','ArrowDown'],'Trocar variante'],
    ['J','Próximo visual aleatório','preset-random'],
    ['Space','Pausar ou retomar a música e a animação',()=>avsPlayer.toggle({smooth:true})],
    ['Shift+Space','Pausar ou retomar a troca automática','shuffle-mode'],
    [['-','+'],'Diminuir ou aumentar a velocidade',adjustSpeed],
    ['N','Modo noturno',night],
    ['R','Restaurar padrão',()=>{ControlStudio.resetLook(false);flash(translateAction('Visual restaurado'));}],
    ['C','Limpar traços nos visuais de desenho',()=>{
     if(canTurnInkPage())turnPageButton.click();
     else if(clearDrawing())flash(translateAction('Traços apagados'));
    }],
    ['Shift+F','Favoritar ou desfavoritar o visual','stage-star']
   ]],
   ['Palco',[
    ['K','Configurações','settings-toggle'],
    ['L','Abrir a biblioteca de visuais','library-toggle'],
    ['O','Escolher a fonte de áudio',()=>sourceTriggers.find(el=>el.getClientRects().length)?.click()],
    ['M','Silenciar ou ligar o som','music-mute'],
    ['F','Tela cheia','full'],
    ['I','Fixar ou soltar os controles','pin-ui'],
    ['H','Esconder controles','hide-ui'],
    ['?','Atalhos de teclado',showGuide],
    ['Escape','Fechar painéis ou sair da tela cheia']
   ]],
   ['Configurações avançadas',[
    ['Shift+R','Variar','studio-vary'],
    [modifier+'+Z','Desfazer'],
    [modifier+'+Shift+Z','Refazer']
   ]]
  ];
  const actions=new Map();
  for(const [,rows] of groups)for(const [keys,,target] of rows){
   if(!target)continue;
   for(const [i,key] of [keys].flat().entries()){
    const action=Array.isArray(target)?target[i]:target;
    if(typeof action==='string'){
     $(action).setAttribute('aria-keyshortcuts',key);
     actions.set(key,()=>$(action).click());
    }else actions.set(key,Array.isArray(keys)?()=>action(i?1:-1):action);
   }
  }
  for(const el of sourceTriggers)el.setAttribute('aria-keyshortcuts','O');
  brandButton.setAttribute('aria-keyshortcuts','?');
  light.setAttribute('aria-keyshortcuts','N');
  speed.setAttribute('aria-keyshortcuts','- +');
  const names={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'Espaço',Escape:'Esc'};
  function renderGuide(){
   guide.replaceChildren();
   function section(title,rows,effects=false){
    const heading=document.createElement('h4'),list=document.createElement('dl');
    heading.textContent=title;
    list.className='shortcut-list'+(effects?' shortcut-effects':'');
    const reprise=$('preset').value==='file:presets/reprise.js';
    for(const [keys,label] of rows){
     if(reprise&&keys==='I')continue;
     const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
     dt.dir='ltr';
     for(const key of [keys].flat()){
      if(effects&&dt.childElementCount)dt.append(' / ');
      const cap=document.createElement('kbd');
      cap.textContent=key.split('+').map(k=>translateAction(names[k]||k)).join('+');
      dt.append(cap);
     }
     const browse=label==='Trocar visual'&&variantMode.ariaPressed==='true';
     dd.textContent=translateAction(browse?'Percorrer variantes antes de trocar de visual':
      keys==='C'&&canTurnInkPage()?'Virar a folha':label);
     row.append(dt,dd);list.append(row);
    }
    guide.append(heading,list);
   }
   const effects=[...picker.querySelectorAll('.effect-switch[aria-keyshortcuts]')];
   const visual=$('preset').value;
   if(/^file:presets\/(handdrawn-garden|kaleido-pintura|sound-wave-field|aurum-vivo|shader-aperture-run)\.js$/.test(visual)){
    const note=document.createElement('p');
    note.textContent=translateAction($('preset-description').textContent);
    guide.append(note);
   }
   if(effects.length){
    const rows=effects.map(b=>[b.getAttribute('aria-keyshortcuts').split(' '),b.getAttribute('aria-label')]);
    section(translateAction('Efeitos')+' · '+translateAction($('visual-title').textContent),rows,true);
   }
   const styles=[...$('quick-variation').children].map(b=>[b.getAttribute('aria-keyshortcuts'),b.getAttribute('aria-label')]);
   for(const [title,rows] of groups){
    section(translateAction(title),rows);
    if(title==='Visual'&&styles.length)section(translateAction('Estilo'),styles);
   }
  }
  tab.addEventListener('click',renderGuide);
  const refresh=()=>{if(aboutDialog.open&&!guide.parentElement.hidden)queueMicrotask(renderGuide);};
  brandButton.addEventListener('click',refresh);
  for(const event of ['puts-language-change','avs-preset-presented','avs-preset-model-change'])document.addEventListener(event,refresh);

  // Remember how the button received focus. Chrome changes :focus-visible
  // on keydown, even if the user only clicked a toolbar button with the mouse.
  let pointerButton;
  document.addEventListener('focusin',({target})=>{
   pointerButton=target.matches('button:not(:focus-visible)')?target:null;
  });
  document.addEventListener('keydown',event=>{
   const {target}=event;
   const arrow=event.key==='>'?'ArrowRight':event.key==='<'?'ArrowLeft':null;
   const code=arrow||event.code;
   if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||
      target.closest('input:not([type=range]),textarea,select,[contenteditable],.ace_editor,.cs-resize')||
      document.querySelector('dialog[open]')||!$('source-panel').hidden)return;
   const step={ArrowLeft:-1,ArrowRight:1}[code],variant={ArrowUp:-1,ArrowDown:1}[code];
   if(window.PutsOnboarding?.active&&!(document.documentElement.dataset.intro==='visual'&&step))return;
   const modal=settingsPanel.getAttribute('aria-modal')==='true';
   if(modal&&!settingsPanel.contains(target))return;
   if((step||variant||code==='Space')&&target.closest('input,[role=slider]'))return;
   if((step&&target.closest('#control-studio'))||(variant&&target.closest('#music-mute')))return;
   if(code==='Space'&&(target.closest('a,summary,#control-studio,#advanced-flag,#quick-editor,#quick-slots,#quick-light')||
      (target.closest('button')&&target!==pointerButton)))return;
   const visual=$('preset').value;
   if(visual==='file:presets/reprise.js'&&target.closest('.reprise-access')&&(step||variant||code==='Escape'))return;
   if(target.matches('#stage canvas')){
    if(visual==='file:presets/shader-aperture-run.js'&&(step||variant||(code==='KeyF'&&!event.shiftKey)))return;
    if((visual==='file:presets/shader-tunnel.js'||visual==='file:visual.js'||visual==='file:presets/reprise.js')&&(step||variant))return;
   }
   let key=code;
   if(event.key==='?'||(event.shiftKey&&code==='Slash'))key='?';
   else if(event.key==='+'||event.key==='='||code==='NumpadAdd'||(!event.key&&code==='Equal'))key='+';
   else if(event.key==='-'||code==='NumpadSubtract'||(!event.key&&code==='Minus'))key='-';
   else if(/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code))key=(event.shiftKey?'Shift+':'')+code.slice(-1);
   else if(code==='Space'&&event.shiftKey)key='Shift+Space';
   else if(event.shiftKey&&!arrow)return;
   if((key==='Shift+R'&&settingsPanel.hidden)||(key==='H'&&!settingsPanel.hidden&&!body.dataset.repriseControls))return;
   if(body.dataset.repriseControls==='hidden'&&['H','K','O'].includes(key))return;
   let action=actions.get(key);
   if(modal&&action&&!['R','Shift+R','N','C','+','-','K'].includes(key))return;
   if(variant){
    const button=adjacentVariant(variant,true);
    if(!button)return;
    action=()=>choose(button);
   }else if(!action&&/^([A-Z0-9]|Shift\+\d)$/.test(key)){
    const group=key.startsWith('Shift+')?$('quick-variation'):picker;
    const button=group.querySelector('button[aria-keyshortcuts~="'+key+'"]');
    if(button)action=()=>choose(button);
   }
   if(!action)return;
   event.preventDefault();
   // R also resumes Aurum's tour or restores the interactive 3D camera.
   if(key!=='R'||!['file:presets/aurum-vivo.js','file:visual.js'].includes(visual))event.stopImmediatePropagation();
   if(ControlStudio.busy||(event.repeat&&key!=='+'&&key!=='-'))return;
   action();
  },true);
 }
 setupShortcuts();
 const archivePageSize=24;
 let archiveCatalog=[],archivePage=0,archiveSource='',catalogRequest;
 const archiveStatus=$('milkdrop-archive-status');
 function loadArchiveCatalog(){
  if(!window.presetLibrary.development||catalogRequest)return;
  archiveStatus.hidden=false;
  archiveStatus.textContent='Carregando acervo do projectM…';
  catalogRequest=MilkDrop.archiveCatalog().then(({entries,source})=>{
   archiveCatalog=entries;archiveSource=source;
   archiveStatus.hidden=true;
   renderLibrary();
  }).catch(error=>{
   archiveStatus.textContent='Não foi possível abrir o acervo: '+error.message;
   catalogRequest=null;
  });
 }
 function showMilkDrop(){
  $('preset-search').value='';$('preset-category').value='milkdrop';archivePage=0;renderLibrary();
 }
 const milkdropLink=new URLSearchParams(location.search).get('milkdrop');
 if(milkdropLink==='1'||(milkdropLink==='classicos'&&!window.PresetLinks?.initialPreset)){
  const show=()=>{
   showMilkDrop();
   if(milkdropLink==='1')loadArchiveCatalog();
   if(!$('library-dialog').open)$('library-toggle').click();
  };
  if(window.PutsOnboarding?.active)document.addEventListener('puts-intro-finished',show,{once:true});
  else queueMicrotask(show);
 }
 $('milkdrop-archive-prev').onclick=()=>{archivePage--;renderLibrary();};
 $('milkdrop-archive-next').onclick=()=>{archivePage++;renderLibrary();};
 const modeWarning=$('mode-warning');
 const mix=$('relaxation-list');
 for(const [key,sound] of Object.entries(window.PutsAmbiences)){
  const button=document.createElement('button');
  button.type='button';
  button.dataset.sound=key;
  button.title=sound.name;
  button.setAttribute('aria-label',sound.name);
  button.setAttribute('aria-pressed','false');
  button.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+sound.icon+'"/></svg>';
  button.onclick=async()=>{
   if(!await avsPlayer.toggleSound(key))return;
   if(window.PutsOnboarding?.active)sourcePanel(false);
   document.dispatchEvent(new Event('puts-audio-selected'));
   if(window.presetLibrary.mode==='zen')PresetSettings.enableCalm();
  };
  mix.append(button);
 }
 document.addEventListener('puts-mix-changed',()=>{
  for(const button of mix.children)button.setAttribute('aria-pressed',avsPlayer.hasSound(button.dataset.sound));
 });
 const stormShortcut=$('storm-visual');
 const stormPreset='file:presets/shader-storm.js';
 function syncStormShortcut(){
  stormShortcut.hidden=!avsPlayer.hasSound('storm')||$('preset').value===stormPreset;
  if(!$('source-panel').hidden)placeSource();
 }
 document.addEventListener('puts-mix-changed',syncStormShortcut);
 document.addEventListener('avs-preset-loaded',syncStormShortcut);
 stormShortcut.onclick=()=>{
  sourcePanel(false);
  function selectStorm(){
   window.presetLibrary.hold();
   $('visual-speed').value='1';
   $('visual-brightness').value='1';
   $('render-quality').value='auto';
   $('preset-seed').value='1337';
   $('visual-speed').oninput();
   $('visual-brightness').oninput();
   window.presetLibrary.load(stormPreset,{selectionKind:'manual',requestedModel:16|32|64});
  }
  if(window.presetLibrary.allows(stormPreset))selectStorm();
  else confirmMode('Mudar para All?', 'Este visual está fora do Zen Mode. Pode ter movimentos frenéticos e cores piscantes que causam desconforto visual.',
   'Mudar para All',()=>{changeMode('all');selectStorm();});
 };
 const zenShortcut=$('relaxation-zen');
 zenShortcut.onclick=()=>{
  const next=library.mode==='zen'?'all':'zen';
  requestMode(next,()=>changeMode(next),true);
 };
 function syncZenShortcut(){
  zenShortcut.setAttribute('aria-pressed',String(window.presetLibrary.mode==='zen'));
 }
 document.addEventListener('avs-library-changed',syncZenShortcut);
 syncZenShortcut();
 function confirmMode(title,message,accept,onAccept,cancel='Cancelar'){
  const back=modeWarning.querySelector('[value=cancel]');
  back.hidden=!cancel;
  back.textContent=cancel?translateAction(cancel):'';
  modeWarning.toggleAttribute('data-still',stageMotion.checked||motionPreference.matches);
  $('mode-title').textContent=translateAction(title);
  $('mode-message').textContent=translateAction(message);
  $('mode-accept').textContent=translateAction(accept);
  modeWarning.returnValue='';
  modeWarning.onclose=()=>{if(modeWarning.returnValue==='ok')onAccept();};
  modeWarning.showModal();
 }
 // Automatic onboarding starts in Zen without consuming the first manual explanation.
 const zenNoticeKey='putsputs-zen-notice-v1';
 let zenNotice;
 try{zenNotice=localStorage.getItem(zenNoticeKey);}catch{}
 function requestMode(next,apply,zenButton=next==='zen'){
  const entering=next==='zen',inZen=library.mode==='zen';
  if(zenNotice==='seen'||(!zenButton&&(!inZen||zenNotice==='left')))return apply();
  const acknowledge=()=>{
   // Choosing All or Bright first must not consume the Zen button's introduction.
   zenNotice=zenButton?'seen':'left';
   try{localStorage.setItem(zenNoticeKey,zenNotice);}catch{}
   apply();
  };
  if(entering){
   confirmMode('Modo Zen','O Zen seleciona visuais com movimentos suaves. Mesmo assim, algumas luzes podem piscar no ritmo da música.',
    inZen?'Entendi':'Ativar o Zen',acknowledge,inZen?null:'Cancelar');
  }else{
   confirmMode('Sair do Zen?','O Zen prioriza movimentos suaves, mas algumas luzes ainda podem piscar. Ao sair, os flashes podem ser mais rápidos e intensos.',
    next==='intense'?'Ver Brilhantes':'Mudar para All',acknowledge,'Ficar no Zen');
  }
 }
 const modeIcons={all:'library',zen:'moon',intense:'sun'};
 const intensityIcon=key=>'<svg class="icon mode-icon" data-intensity="'+key+'" aria-hidden="true"><use href="#i-'+modeIcons[key]+'"/></svg>';
 const modes=[
  ['all','All','Todos os visuais','kaleido-silk'],
  ['zen','Zen','Movimentos suaves','terrain-history'],
  ['intense','Brilhantes','Cores e movimentos intensos','shader-laser'],
 ];
 function changeMode(mode){
  if(mode==='zen'&&mix.querySelector('[aria-pressed=true]'))PresetSettings.enableCalm();
  if(mode!==window.presetLibrary.mode)window.presetLibrary.setMode(mode);
 }
 for(const [key,label,description,slug] of modes){
  const button=document.createElement('button');
  button.dataset.mode=key;
  button.innerHTML='<img alt="" src="assets/previews/presets_'+slug+'.webp"><b>'+intensityIcon(key)+label+'</b><small>'+description+'</small>';
  button.onclick=()=>requestMode(key,()=>{
   const update=()=>{changeMode(key);focusSearch()};
   if(!stageMotion.checked&&key!==library.mode&&document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.startViewTransition(update);
   }else update();
  });
  $('mode-options').append(button);
 }
 // Count only manual choices that actually reach the stage. A cancelled
 // compile, a linked preset or a shuffle should never interrupt playback.
 function setupDiscovery(sharedPreset){
  const key='putsputs-discovery-v1';
  let progress={},storedMode;
  try{
   storedMode=localStorage.getItem('avs-library-mode-v1');
   progress=JSON.parse(localStorage.getItem(key))||{};
  }catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(progress));}catch{}};
  const explored=()=>{
   if(progress.explored)return;
   progress.explored=true;
   save();
  };
  if(settingsLevel||variantMode.ariaPressed==='true')explored();
  document.addEventListener('click',event=>{
   if(!progress.explored&&event.target.closest('#settings-toggle,#variant-mode,.preset-card[data-variant] .preview-pick,#quick-model button,#quick-variation button,#quick-colors button,#control-studio'))explored();
  },true);
  if(progress.count==null){
   // Keep standalone links, Lab sessions and existing mode choices intact.
   const params=new URLSearchParams(location.search);
   if(!intro.active&&(sharedPreset||params.has('lab')||params.has('milkdrop')))return;
   if(!storedMode)changeMode('zen');
   progress.count=0;
   progress.answered=library.mode!=='zen';
   save();
  }
  let pending;
  document.addEventListener('avs-preset-loaded',({detail})=>{
   pending=!intro.active&&detail.origin==='manual'?detail.value:null;
  });
  document.addEventListener('avs-preset-presented',({detail})=>{
   if(!pending||pending!==detail.value||intro.active)return;
   pending=null;
   if(progress.answered&&progress.explored)return;
   progress.count++;
   if(!progress.answered&&progress.count>=10){
    progress.answered=true;
    if(library.mode==='zen'){
     confirmMode('Ativar o MilkDrop?', 'Ao sair do Zen, você libera o MilkDrop e outros visuais com flashes rápidos e mudanças bruscas de brilho.',
      'Sim, ver MilkDrop',()=>{
       changeMode('all');
       const milk=library.entries().filter(entry=>entry.milkdrop);
       const first=milk.find(entry=>entry.enabled)??milk[0];
       if(!first)return;
       if(!first.enabled)library.setEnabled(first.value,true);
       library.load(first.value,{selectionKind:'auto',randomizeLook:false});
      },'Ficar no Zen');
    }
   }else if(progress.count>=20&&!progress.explored&&!body.classList.contains('chrome-manual')){
    progress.explored=true;
    showSettingsHint();
   }
   save();
  });
 }
 function showSettingsHint(){
  const hint=document.createElement('div');
  hint.id='settings-discovery';
  hint.setAttribute('role','status');
  hint.innerHTML='<span></span><button type="button">×</button><svg viewBox="0 0 42 40" aria-hidden="true"><path d="M6 2Q32 10 22 36M13 22L22 36L36 26"/></svg>';
  hint.querySelector('span').textContent=translateAction('Aqui você escolhe variantes e cores. Mais um toque abre todos os ajustes.');
  hint.querySelector('button').ariaLabel=translateAction('Fechar');
  visualScreen.append(hint);
  settingsToggle.setAttribute('aria-describedby',hint.id);
  const place=()=>{
   const r=settingsToggle.getBoundingClientRect(),x=r.left+r.width/2;
   const left=Math.max(10,Math.min(x-hint.offsetWidth/2,innerWidth-hint.offsetWidth-10));
   hint.style.left=left+'px';
   hint.style.bottom=innerHeight-r.top+42+'px';
   hint.style.setProperty('--tip',x-left+'px');
  };
  const observer=new ResizeObserver(place);
  observer.observe(hint);
  observer.observe(settingsToggle);
  window.addEventListener('resize',place);
  const timer=setTimeout(dismiss,10000);
  function dismiss(){
   clearTimeout(timer);
   observer.disconnect();
   window.removeEventListener('resize',place);
   document.removeEventListener('click',dismiss,true);
   document.removeEventListener('keydown',dismiss);
   settingsToggle.removeAttribute('aria-describedby');
   hint.remove();
  }
  document.addEventListener('click',dismiss,true);
  document.addEventListener('keydown',dismiss);
  place();
 }
 // Gallery strings also form the search index. Never translate a user title,
 // an artist's MilkDrop title or the name of an archive folder.
 const authoredEntry=entry=>entry.milkdrop||entry.value.startsWith('local:')||entry.value.startsWith('lab-');
 const galleryKind=kind=>translateAction(kind==='Espaço'?'Espaço sideral':kind);
 const displayName=entry=>authoredEntry(entry)?title(entry.name):translateAction(title(entry.name));
 function displayDescription(entry){
  if(entry.archive||entry.value.startsWith('local:'))return entry.text;
  if(/^((MilkDrop clássico|Fractais MilkDrop|Geometria das ondas) · )/.test(entry.text)){
   return entry.text.split(' · ').map((part,index)=>index===1?part:translateAction(part)).join(' · ');
  }
  return translateAction(entry.text);
 }
 function searchText(value){
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 }
 function confirmImportedVisual(value){
  confirmMode('Mudar para All?', 'Este visual está fora do Zen Mode. Pode ter movimentos frenéticos e cores piscantes que causam desconforto visual.',
   'Mudar para All',()=>{
    changeMode('all');
    library.load(value,{selectionKind:'manual'});
    $('library-dialog').close('selected');
   });
 }
 const releaseKey=value=>library.isPublished(value)?'prod':'dev';
 const releaseIcons={
  prod:'<path d="M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6Z"/><path d="m8 12 3 3 5-6"/>',
  dev:'<path d="M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8"/>'
 };
 const releaseIcon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+releaseIcons[key]+'</svg>';
 let releaseFilter='all';
 const releaseMatches=value=>releaseFilter==='all'||library.isPublished(value)===(releaseFilter==='prod');
 if(library.development){
  const group=document.createElement('div');
  group.id='release-filter';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Filtrar por publicação');
  group.setAttribute('data-i18n-skip','');
  for(const [key,label] of [['all','Todos'],['prod','Prod'],['dev','Não prod']]){
   const button=document.createElement('button');
   button.type='button';
   button.dataset.release=key;
   button.setAttribute('aria-controls','preset-cards');
   button.setAttribute('aria-pressed',String(key===releaseFilter));
   button.innerHTML=(key==='all'?'':releaseIcon(key))+label+' <small></small>';
   button.onclick=()=>{
    releaseFilter=key;
    for(const option of group.children)option.setAttribute('aria-pressed',String(option===button));
    archivePage=0;
    renderLibrary();
    $('preset-cards').scrollTop=0;
   };
   group.append(button);
  }
  $('mode-options').after(group);
 }
 function releaseBadge(value){
  const badge=document.createElement('span');
  badge.className='preset-release';
  badge.setAttribute('data-i18n-skip','');
  const key=releaseKey(value);
  badge.dataset.release=key;
  badge.innerHTML=releaseIcon(key)+key.toUpperCase();
  return badge;
 }
 function renderLibrary(opening=false){
  if(opening!==true&&!$('library-dialog').open)return;
  const {mode,allows}=window.presetLibrary;
  for(const button of $('mode-options').children)button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  const ranked=[];
  // Saved MilkDrop files stay discoverable in Zen. Ask before playing one.
  const grouped=groupByStyle.ariaPressed==='true';
  const available=library.entries({expandMandalas:true}).filter(entry=>!entry.archive&&
   (!entry.blocked||(entry.milkdrop&&entry.value.startsWith('local:'))));
  const models=available.filter(e=>library.mandalas.has(e.value));
  const representative=models.find(e=>e.enabled)??models[0];
  const eligible=grouped?available.filter(e=>!library.mandalas.has(e.value)||e===representative):available;
  if(library.development){
   const prod=eligible.filter(entry=>library.isPublished(entry.value)).length;
   const counts={all:eligible.length,prod,dev:eligible.length-prod};
   for(const button of $('release-filter').children)button.querySelector('small').textContent=counts[button.dataset.release];
  }
  const entries=available.filter(entry=>releaseMatches(entry.value));
  $('resume-visual').hidden=lastVisual===$('preset').value||!entries.some(entry=>entry.value===lastVisual&&!entry.blocked);
  const collection=$('preset-category');
  // A collection cannot widen the current session. Avoid empty intersections.
  collection.querySelector('[value=calm]').hidden=mode==='intense';
  collection.querySelector('[value=intense]').hidden=mode==='zen';
  if(collection.selectedOptions[0]?.hidden){
   collection.value='all';
   window.PutsChoices?.sync(collection);
  }
  const query=searchText($('preset-search').value.trim()),filter=collection.value;
  if(grouped){
   // Prefer a model name over a match inside another model's variant list.
   const priority=new Map(models.map(entry=>{
    const label=library.mandalas.get(entry.value);
    const named=query&&searchText(label+' '+translateAction(label)).includes(query);
    return [entry.value,(named?8:0)+(entry.value===activeVisual?4:0)+(entry.value.endsWith('/kaleido-liquid.js')?2:0)+(entry.enabled?1:0)];
   }));
   entries.sort((a,b)=>(priority.get(b.value)??0)-(priority.get(a.value)??0));
  }
  if(filter==='recent')entries.sort((first,second)=>recentPresets.indexOf(first.value)-recentPresets.indexOf(second.value));
  $('library-dialog').dataset.category=filter;
  const catalog=new Map(library.entries({expandMandalas:true}).map(entry=>[entry.value,entry]));
  if(archiveCatalog.length)for(const item of archiveCatalog)catalog.set(item.value,item);
  const trail=document.createDocumentFragment();
  for(const value of recentPresets){
   const item=catalog.get(value);
   if(!item||!releaseMatches(value))continue;
   const chip=document.createElement('button');
   chip.type='button';
   chip.toggleAttribute('data-i18n-skip',!!authoredEntry(item));
   chip.textContent=galleryLabel(item).label;
   chip.setAttribute('aria-current',String(value===activeVisual));
   chip.onclick=()=>{
    if(item.blocked&&item.milkdrop&&value.startsWith('local:'))return confirmImportedVisual(value);
    const play=()=>{
     if(item.blocked)changeMode('all');
     if(item.archive)library.loadArchive(item);
     else library.load(value,{selectionKind:'manual'});
     $('library-dialog').close('selected');
    };
    if(item.blocked)requestMode('all',play);
    else play();
   };
   trail.append(chip);
  }
  $('visual-trail').replaceChildren(trail);
  $('preset-count').textContent=entries.length;$('enabled-count').textContent=eligible.filter(e=>e.enabled).length+' de '+eligible.length+' na sessão';
  const archiveVisible=releaseFilter!=='prod'&&mode!=='zen'&&filter==='milkdrop'&&archiveCatalog.length>0;
  $('milkdrop-archive-pages').hidden=!archiveVisible;
  if(archiveVisible){
   const matches=query?archiveCatalog.filter(entry=>searchText(entry.name+' '+entry.text).includes(query)):archiveCatalog;
   const last=Math.max(0,Math.ceil(matches.length/archivePageSize)-1);
   archivePage=Math.max(0,Math.min(archivePage,last));
   const first=archivePage*archivePageSize,end=Math.min(first+archivePageSize,matches.length);
   $('milkdrop-archive-count').textContent=archiveSource+' · '+(matches.length?(first+1)+'–'+end+' / '+matches.length:'0');
   $('milkdrop-archive-prev').disabled=archivePage===0;$('milkdrop-archive-next').disabled=archivePage===last;
   entries.push(...matches.slice(first,end));
  }
  let mandalaShown=false;
  const fragment=document.createDocumentFragment();
  for(const entry of entries){
   const family=category(entry);
   const inCollection=filter==='favorites'?favoritePresets.has(entry.value)
    :filter==='recent'?recentPresets.includes(entry.value)
    :filter==='local'?entry.value.startsWith('local:')
    :filter==='calm'?allows(entry.value,'zen')
    :filter==='intense'?library.isIntense(entry.value)
    :filter==='all'||family===filter;
   if(!inCollection)continue;
   const {label:caption,kind}=galleryLabel(entry);
   const matches=!query||entry.archive||searchText([library.development?':'+releaseKey(entry.value)+':':'',caption,kind,entry.name,entry.value==='file:presets/reprise.js'?'Reprise':'',entry.text,authoredEntry(entry)?caption:translateAction(caption),displayName(entry),displayDescription(entry),galleryKind(kind),translateAction(categories[family])].join(' ')).includes(query);
   // A search for the board should open it, even with variants grouped.
   const boardSearch=entry.value==='file:presets/vfd.js'&&['fenolite','led','leds'].includes(query);
   let variants=grouped&&matches&&!boardSearch?[]:window.AvsPreviews?.variantsFor(entry.value)??[];
   if(boardSearch){
    variants=variants.filter(v=>v.context==='Fenolite');
    if(grouped)variants=variants.slice(0,1);
   }else if(!matches){
    variants=variants.filter(v=>searchText([v.context,v.label,translateAction(v.context),translateAction(v.label)].join(' ')).includes(query));
    if(!variants.length)continue;
   }
   if(grouped&&library.mandalas.has(entry.value)){
    if(mandalaShown)continue;
    mandalaShown=true;
    addCard({...entry,enabled:representative.enabled},family,query?caption:'Mandala',kind,[]);
    continue;
   }
   const stars=[];
   if((grouped&&!boardSearch)||!variants.length)addCard(entry,family,caption,kind,stars);
   else for(const variant of variants)addCard(entry,family,caption,kind,stars,variant);
  }
  function addCard(entry,family,caption,kind,stars,variant){
   const card=document.createElement('article');card.className='preset-card';card.dataset.preset=entry.value;card.dataset.enabled=String(entry.enabled);
   if(variant)card.dataset.variant=variant.model;
   const pick=document.createElement('button');pick.className='preview-pick';pick.setAttribute('aria-description',displayDescription(entry));
   const art=document.createElement('div');art.className='preset-art';art.style.setProperty('--art-color',palette[family]);art.setAttribute('aria-hidden','true');
   const selectVariant=window.AvsPreviews?.register(art,entry,card,variant);
   const name=document.createElement('span');name.className='preset-card-name';
   const captionText=document.createElement('span');
   if(authoredEntry(entry))captionText.setAttribute('data-i18n-skip','');
   const baseName=captionText.hasAttribute('data-i18n-skip')?caption:translateAction(caption);
   const context=variant?.context?translateAction(variant.context)+' · ':'';
   const suffix=variant?' · '+context+translateAction(variant.label):'';
   captionText.textContent=baseName+suffix;
   const bright=library.isIntense(entry.value),intensity=translateAction(bright?'Brilhantes':'Zen');
   if(mode==='all')name.innerHTML=intensityIcon(bright?'intense':'zen');
   name.append(captionText);
   pick.title=galleryKind(kind)+' · '+displayName(entry)+suffix+' · '+intensity;
   const labelText=captionText.textContent+' · '+galleryKind(kind)+' · '+intensity;
   pick.setAttribute('aria-label',PutsI18n.t('Ver {name}',{name:labelText}));
   const tag=document.createElement('span');tag.className='preset-card-tag';tag.textContent=categories[family];pick.append(art,name,tag);
   if(library.development)pick.append(releaseBadge(entry.value));
   const choose=event=>{
    if(entry.blocked)return confirmImportedVisual(entry.value);
    if(entry.archive)window.presetLibrary.loadArchive(entry);
    else {
     const exact=(variant||event.detail)&&selectVariant?.();
     window.presetLibrary.load(entry.value,{selectionKind:'manual',randomizeLook:exact?false:undefined});
    }
    $('library-dialog').close('selected');
   };
   pick.onclick=choose;
   const label=document.createElement('label');label.className='preset-enable';const check=document.createElement('input');check.type='checkbox';check.checked=entry.enabled;label.title=PutsI18n.t('Incluir {name} na sessão',{name:displayName(entry)});
   check.setAttribute('aria-label',label.title);
   check.onchange=()=>{
    const keys=grouped&&library.mandalas.has(entry.value)?library.mandalas.keys():[entry.value];
    for(const key of keys)library.setEnabled(key,check.checked);
   };label.append(check);
   card.append(pick);
   if(!entry.archive){
    const star=document.createElement('button');
    star.type='button';
    star.className='preset-favorite';
    const syncFavorite=()=>{
     const saved=favoritePresets.has(entry.value);
     star.textContent=saved?'★':'☆';
     star.setAttribute('aria-pressed',String(saved));
     const action=saved?'Remover dos favoritos':'Favoritar visual';
     star.setAttribute('aria-label',(window.PutsI18n?.t(action)||action)+' · '+displayName(entry));
     star.title=window.PutsI18n?.t(action)||action;
    };
    stars.push(syncFavorite);
    syncFavorite();
    star.onclick=()=>{
     toggleFavorite(entry.value);
     for(const sync of stars)sync();
     if(filter==='favorites'){
      const index=Array.prototype.indexOf.call(card.parentElement.children,card);
      renderLibrary();
      const remaining=$('preset-cards').children;
      const adjacent=remaining[Math.min(index,remaining.length-1)];
      if(adjacent)adjacent.querySelector('.preset-favorite').focus({preventScroll:true});
      else focusSearch();
     }
    };
    card.append(star,label);
   }
   ranked.push({card,name:baseName});
   const id=entry.value+(variant?'--'+variant.model:'');
   card.style.viewTransitionName='visual-'+id.replace(/[^a-z0-9-]/gi,c=>'_'+c.codePointAt(0)+'_');
  }
  const byName=new Intl.Collator(document.documentElement.lang,{sensitivity:'base',numeric:true});
  if(filter!=='recent')ranked.sort((a,b)=>byName.compare(a.name,b.name));
  const choices=ranked.map(({card})=>card.querySelector('.preview-pick')).filter(button=>!button.disabled);
  $('random-result').disabled=!choices.length;
  $('random-result').onclick=()=>{
   const alternatives=choices.filter(button=>!button.hasAttribute('aria-current'));
   const pool=alternatives.length?alternatives:choices;
   pool[Math.floor(Math.random()*pool.length)]?.click();
  };
  fragment.append(...ranked.map(item=>item.card));
  $('preset-cards').replaceChildren(fragment);$('library-empty').hidden=ranked.length>0;
  syncLibrarySelection($('preset').value);
  window.AvsPreviews?.refresh();
 }
 // Extract a stable accent from each bundled preview without reading the live canvas.
 const accents=new Map();
 let accentPreset;
 function setPresetAccent(value){
  if(value===accentPreset)return;
  accentPreset=value;
  body.style.removeProperty('--preset-accent');
  if(!value.startsWith('file:'))return;
  if(!accents.has(value)){
   accents.set(value,new Promise(resolve=>{
    const image=new Image();
    image.onerror=()=>resolve(null);
    image.onload=()=>{
     const canvas=document.createElement('canvas');
     canvas.width=48;canvas.height=27;
     const context=canvas.getContext('2d');
     context.drawImage(image,0,0,48,27);
     const pixels=context.getImageData(0,0,48,27).data;
     const bins=Array.from({length:12},()=>({weight:0,r:0,g:0,b:0}));
     for(let i=0;i<pixels.length;i+=4){
      const [r,g,b]=pixels.subarray(i,i+3);
      const max=Math.max(r,g,b),min=Math.min(r,g,b),chroma=max-min;
      if(chroma<18||max<46||!pixels[i+3])continue;
      const hue=max===r?(g-b)/chroma:max===g?2+(b-r)/chroma:4+(r-g)/chroma;
      const bin=bins[(Math.round(hue*2)+12)%12];
      const weight=chroma*max;
      bin.weight+=weight;bin.r+=r*weight;bin.g+=g*weight;bin.b+=b*weight;
     }
     const {weight,r,g,b}=bins.reduce((best,bin)=>bin.weight>best.weight?bin:best);
     resolve(weight?'rgb('+[r,g,b].map(channel=>Math.round(channel/weight)).join(' ')+')':null);
    };
    image.src='./assets/previews/'+value.slice(5).replaceAll('/','_').replace(/\.(?:js|frag)$/,'')+'.webp';
   }));
  }
  accents.get(value).then(color=>{
   if(color&&value===accentPreset)body.style.setProperty('--preset-accent',color);
  });
 }
 function updateSelected(){
  const selected=window.presetLibrary.entries({includeMerged:true}).find(e=>e.value===$('preset').value);
  if(!selected)return;
  setPresetAccent(selected.value);
  const heading=$('visual-title');
  heading.toggleAttribute('data-i18n-skip',!!authoredEntry(selected));
  heading.textContent=selected.originalName||title(selected.name);
  if(library.development){
   heading.parentElement.querySelector('.preset-release')?.remove();
   heading.after(releaseBadge(selected.value));
  }
  heading.toggleAttribute('data-full-name',!!selected.milkdrop);
  if($('library-dialog').open)syncLibrarySelection(selected.value);
 }
 function syncLibrarySelection(value){
  $('library-reprise').setAttribute('aria-current',String(value===reprisePreset));
  const model=groupByStyle.ariaPressed==='false'?PresetSettings.galleryVariant:null;
  for(const card of $('preset-cards').children){
   const sameMandala=groupByStyle.ariaPressed==='true'&&library.mandalas.has(value)&&library.mandalas.has(card.dataset.preset);
   const current=sameMandala||card.dataset.preset===value&&(!card.dataset.variant||card.dataset.variant===String(model));
   if(card.dataset.active===String(current))continue;
   card.dataset.active=String(current);
   const pick=card.querySelector('.preview-pick');
   if(current)pick.setAttribute('aria-current','true');
   else pick.removeAttribute('aria-current');
  }
 }
 for(const [id,event] of [['preset-search','input'],['preset-category','change']])
  $(id).addEventListener(event,()=>{
   archivePage=0;renderLibrary();
   $('panel-explore').scrollTop=0;
   if(id==='preset-category'){
    const milkdrop=$('preset-category').value==='milkdrop';
    focusSearch();
    if(milkdrop)loadArchiveCatalog();
   }
  });
 $('presets-enable-all').onclick=()=>window.presetLibrary.setAllEnabled(true);$('presets-disable-all').onclick=()=>window.presetLibrary.setAllEnabled(false);
 document.addEventListener('avs-library-changed',renderLibrary);
 document.addEventListener('puts-language-change',()=>{renderLibrary();updateSelected();});
 document.addEventListener('avs-preset-loaded',event=>{
  const {value}=event.detail;
  activeVisual=value;
  syncStageStar();
  $('resume-visual').hidden=!lastVisual||lastVisual===value||!library.entries({expandMandalas:true}).some(entry=>entry.value===lastVisual&&!entry.blocked);
  dirty=false;clearTimeout(draftTimer);updateSelected();
  if(intro.active&&value!==intro.homeVisual)return;
  recentPresets=[value,...recentPresets.filter(previous=>previous!==value)];
  savePresetList(recentsKey,recentPresets);
  if($('library-dialog').open&&$('preset-category').value==='recent')renderLibrary();
  try{localStorage.setItem('avs-last-preset',value);}catch{}
 });
 document.addEventListener('avs-preset-draft',()=>{$('visual-title').removeAttribute('data-i18n-skip');$('visual-title').textContent='Novo preset';setPresetAccent('');stashDraft();});
 $('visual-speed').oninput=()=>$('motion-value').textContent=Number($('visual-speed').value).toFixed(2)+'×';
 $('visual-brightness').oninput=()=>{const value=+$('visual-brightness').value;PresetSettings.refreshFilter();$('brightness-value').textContent=Math.round(value*100)+'%';};
 $('gain').addEventListener('input',()=>$('gain-value').textContent=Number($('gain').value).toFixed(1)+'×');$('smooth').addEventListener('input',()=>$('smooth-value').textContent=Math.round(+$('smooth').value*100)+'%');
 const updateLog=()=>$('log-control').hidden=$('amplitude-scale').value!=='log';$('amplitude-scale').addEventListener('change',updateLog);updateLog();
 function stashDraft(){try{localStorage.setItem('avs-draft-v1',JSON.stringify({code:codeEditor.getValue(),name:$('local-preset-name').value,seed:$('preset-seed').value}));$('draft-state').textContent='Rascunho guardado neste navegador';}catch{$('draft-state').textContent='Sem espaço para guardar rascunho. Exporte seu código.';}}
 document.addEventListener('avs-editor-user-edit',()=>{dirty=true;clearTimeout(draftTimer);draftTimer=setTimeout(stashDraft,350);});
 window.addEventListener('pagehide',()=>{if(dirty)stashDraft();});
 let fps;
 const fpsReadout=$('fps-pill');
 const notice=$('quality-indicator'),noticeSetting=$('quality-notices'),noticeCopy=$('quality-state');
 const noticeKey='putsputs-quality-notices';
 try{noticeSetting.checked=localStorage.getItem(noticeKey)!=='off';}catch{}
 let dismissNotice,explained=false;
 function collapseNotice(){
  clearTimeout(dismissNotice);
  notice.setAttribute('aria-expanded','false');
 }
 function expandNotice(){
  const light=notice.hasAttribute('data-simplified');
  if(light)explained=true;
  clearTimeout(dismissNotice);
  notice.setAttribute('aria-expanded','true');
  dismissNotice=setTimeout(collapseNotice,light?12000:5000);
 }
 notice.onclick=()=>{
  if(notice.getAttribute('aria-expanded')==='true')collapseNotice();
  else expandNotice();
 };
 notice.onblur=collapseNotice;
 notice.onkeydown=event=>{
  if(event.key==='Escape'){collapseNotice();notice.blur();event.stopPropagation();}
 };
 const reasons={resolution:'Resolução',effects:'Efeitos reduzidos',bloom:'Brilho suavizado',cadence:'Limite de quadros'};
 function updateNotice(){
  const visible=renderQuality.notice(performance.now())&&noticeSetting.checked&&!intro.active&&!intro.notice;
  if(!visible){
   if(!notice.hidden){
    notice.hidden=true;
    collapseNotice();
    $('quality-announcement').textContent='';
   }
   return;
  }
  const reason=renderQuality.reduction;
  // Keep the explanation steady during the three-second recovery check.
  if(!reason)return;
  const light=renderQuality.simplified;
  const level=reason==='cadence'?a.presentationLimit+' FPS':
   reason==='resolution'&&!a.internalResolutionCut?Math.round(a.shaderScale*100)+'%':'Q'+a.shaderTier;
  const detail=PutsI18n.t(reasons[reason])+' · '+level;
  const copy=light?detail:PutsI18n.t('Qualidade reduzida para manter a fluidez')+' · '+detail;
  if(noticeCopy.textContent!==copy)noticeCopy.textContent=copy;
  notice.toggleAttribute('data-simplified',light);
  notice.toggleAttribute('data-still',stageMotion.checked||motionPreference.matches);
  if(notice.hidden)notice.hidden=false;
  // Explain once per page. Later reductions still offer the same details
  // on demand without interrupting a set or taking keyboard focus.
  if(light&&!explained&&!document.hidden&&!a.qualitySuspended&&!window.avsPlayer?.visualPaused&&
     !document.querySelector('dialog[open]')&&$('source-panel').hidden){
   expandNotice();
   $('quality-announcement').textContent=notice.querySelector('strong').textContent+' '+$('quality-advice').textContent;
  }
 }
 noticeSetting.onchange=()=>{
  try{localStorage.setItem(noticeKey,noticeSetting.checked?'on':'off');}catch{}
  updateNotice();
 };
 document.addEventListener('visibilitychange',updateNotice);
 setInterval(()=>{
  if(!document.hidden)updateNotice();
  if(!document.hidden&&!settingsPanel.hidden&&Number.isFinite(a.fps)){
   const current=Math.max(0,a.workerFps??a.fps);
   fps??=current;
   fps+=(current-fps)*.25;
   const readings=[Math.round(fps)+' FPS'];
   const reduced=!!renderQuality.reduction;
   const status=readings[0]+' · '+PutsI18n.t(reduced?'Efeitos reduzidos':'Sem redução automática')+(reduced?' · Q'+a.shaderTier:'');
   if($('live-quality').textContent!==status)$('live-quality').textContent=status;
   if(Number.isFinite(a.renderFrameMs))readings.push('CPU '+a.renderFrameMs.toFixed(2)+' ms');
   if(Number.isFinite(a.workerCpuMs))readings.push('Worker '+a.workerCpuMs.toFixed(2)+' ms');
   if(Number.isFinite(a.analysisCpuMs))readings.push('DSP '+a.analysisCpuMs.toFixed(2)+' ms');
   if(Number.isFinite(a.gpuFrameMs))readings.push('GPU '+a.gpuFrameMs.toFixed(2)+' ms');
   if(Number.isFinite(a.audioToImageMs))readings.push(PutsI18n.t('Análise → imagem')+' '+a.audioToImageMs.toFixed(1)+' ms');
   const scale=renderMode.nativeShader?a.shaderScale:a.pixelDensity;
   if(Number.isFinite(scale))readings.push(Math.round(scale*100)+'% · Q'+a.shaderTier);
   const reading=readings.join(' · ');
   if(fpsReadout.textContent!==reading)fpsReadout.textContent=reading;
  }else fps=undefined;
  const hideError = !$('error').textContent.trim();
  if ($('visual-error').hidden !== hideError) $('visual-error').hidden = hideError;
 },400);
 let initial;try{initial=localStorage.getItem('avs-palco-mode');}catch{}
 const requestedControls=new URLSearchParams(location.search).get('controls');
 if(intro.active)setSettingsLevel(0);
 else if(requestedControls==='quick')setSettingsLevel(1);
 else if(initial==='controls'||requestedControls==='1')setSettingsLevel(2);
 else setSettingsLevel(['play','2','3'].includes(initial)?2:initial==='1'?1:0);
 updateSelected();
 const sharedPreset=window.PresetLinks.initialPreset;
 if(sharedPreset){
  window.PresetLinks.restoreSettings();
  $('visual-speed').oninput();$('visual-brightness').oninput();
 }
 setupDiscovery(sharedPreset);
 intro.homeVisual=sharedPreset||intro.chooseHomeVisual(library.entries(),favoritePresets);
 const firstVisual=intro.active?intro.openingVisual:intro.homeVisual;
 const linked=firstVisual===sharedPreset;
 library.load(firstVisual,{selectionKind:linked?'link':'initial',requestedModel:linked?window.PresetLinks.initialModel:undefined});
 sequence();
})();

(() => {
 const example=document.getElementById('device-example');
 if(window.captureBrowser.limited||window.captureGuide.blockedReason()){
  const label=()=>{example.textContent=window.captureGuide.blockedReason('mic')?'MP3':'MP3 · '+window.PutsI18n.t('Microfone');};
  document.addEventListener('puts-language-change',label);
  return;
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0;
 setInterval(()=>{
   if(document.hidden||motion.matches||document.getElementById('reduce-stage-motion').checked||document.getElementById('source-panel').hidden)return;
   example.textContent=['Spotify','YouTube','MP3',window.PutsI18n.t('Microfone')][++index%4];
   example.animate([{transform:'translateY(5px)',opacity:0},{transform:'none',opacity:1}],{duration:280});
 },2400);
})();
