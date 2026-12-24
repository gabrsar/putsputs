(() => {
 const $=id=>document.getElementById(id),body=document.body;
 const sampleCredits=$('sample-credits');
 if(sampleCredits)for(const track of Object.values(window.PutsTracks||{})){const row=document.createElement('li'),link=document.createElement(track.source?'a':'span');
  if(track.source){link.href=track.source;link.target='_blank';link.rel='noopener noreferrer';}
  link.textContent=track.author?track.name+' — '+track.author:track.name;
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
 const cards=new Map();
 function readPresetList(key){
  try{
   const values=JSON.parse(localStorage.getItem(key));
   return Array.isArray(values)?values.filter(value=>typeof value==='string'):[];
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
 const settingsLabels=['Configurações ocultas','Cores, variantes e filtros','Editar visual'];
 const picker=$('model-picker'),filters=$('quick-filters');
 visualScreen.append(filters);
 let syncCompact=()=>{};
 let settingsLevel=0;
 const stageMotion=$('reduce-stage-motion');
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 const motionKey='putsputs-stage-motion';
 let motionOverride=null;
 try{motionOverride=localStorage.getItem(motionKey);}catch{}
 function syncMotion(){
  stageMotion.checked=motionOverride===null?motionPreference.matches:motionOverride==='reduced';
 }
 stageMotion.onchange=()=>{
  motionOverride=stageMotion.checked?'reduced':'full';
  try{localStorage.setItem(motionKey,motionOverride);}catch{}
  syncMotion();
 };
 motionPreference.addEventListener('change',syncMotion);
 syncMotion();
 const compactSettings=matchMedia('(max-width: 759px)');
 const compactDeck=matchMedia('(max-width:420px), (max-height:500px) and (max-width:1000px)');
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
 document.addEventListener('puts-intro-finished',updateSettingsAccessibility);
 const title=name=>name.replace(/^★\s*/,'').replace(/ · visual\.js$/,'');
 const galleryNames={
  'see-sound':'Primeira escuta','spectral-stereo':'Trama estéreo','spectral-weave-lateral':'Blocos laterais',
  'spectral-wow':'Picos de tinta','guitar-resonance':'Violão','handdrawn-garden':'Sismógrafo',
  'infinity-ribbon':'Fita infinita','couch-jacquard':'Trama 70','embroidery-hoop':'Bordado','dog-friendly':'Ruby',
  vfd:'VFD','sound-wave-field':'Interferência',
  'moire-fluid':'Moiré fluido','fire-pilot':'Braseiro','shader-arrays':'Íris de vidro','shader-laser':'Difração',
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
  }else if(entry.archive||entry.milkdrop){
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
 function setSettingsLevel(level){
  const studio=level===2;
  settingsLevel=level;
  PresetSettings.closeChoices();
  if(filters.matches(':popover-open'))filters.hidePopover();
  PresetSettings.showIntensity(studio);
  body.dataset.mode=studio?'play':'discover';
  settingsPanel.hidden=$('control-studio').hidden=!studio;
  visualHeading.dataset.settingsLevel=settingsToggle.dataset.settingsLevel=String(level);
  settingsToggle.setAttribute('aria-expanded',String(level>0));
  settingsToggle.title=translateAction(settingsLabels[level]);
  settingsToggle.setAttribute('aria-label',settingsToggle.title);
  $('settings-icon').setAttribute('href',settingsIcons[level]);
  ControlStudio.show(studio);
  syncCompact();
  updateSettingsAccessibility();
  try{localStorage.setItem('avs-palco-mode',String(level));}catch{}
  window.dispatchEvent(new Event('resize'));
 }
 function leaveStudio(level){
  setSettingsLevel(level);
  settingsToggle.focus({preventScroll:true});
 }
 $('control-studio').addEventListener('close-studio',()=>leaveStudio(0));
 $('studio-basic').onclick=()=>leaveStudio(1);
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
  if(panel.hidden)return;
  if(!sourceAnchor.getClientRects().length){sourcePanel(false);return;}
  const r=sourceAnchor.getBoundingClientRect(),gap=12,edge=12;
  const width=Math.min(440,innerWidth-edge*2);
  const anchorGroup=sourceAnchor.closest('.header-controls,.fullscreen-audio');
  const groupRect=anchorGroup?.getClientRects().length?anchorGroup.getBoundingClientRect():r;
  const left=getComputedStyle(sourceAnchor).direction==='rtl'?groupRect.left:groupRect.right-width;
  panel.style.width=width+'px';
  panel.style.left=Math.max(edge,Math.min(left,innerWidth-width-edge))+'px';
  panel.style.right='auto';
  const introGuide=document.documentElement.dataset.intro==='source'&&$('intro-guide');
  if(introGuide){
   const top=Math.max(groupRect.bottom+gap,introGuide.getBoundingClientRect().bottom+34);
   panel.style.left=(innerWidth-width)/2+'px';
   panel.style.top=top+'px';
   panel.style.maxHeight=Math.max(0,innerHeight-top-52)+'px';
   return;
  }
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
  const panel=$('source-panel');
  const host=document.fullscreenElement===visualScreen?visualScreen:$('studio-main');
  if(panel.parentElement!==host)host.prepend(panel);
  measureChrome();
  placeSource();
 });
 document.addEventListener('puts-language-change',()=>requestAnimationFrame(placeSource));
 const brandButton=$('about-toggle');
 const reduceBrandMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let brandPointer,brandFrame=0;
 function updateBrandProximity(){
  brandFrame=0;
  if(!brandPointer||reduceBrandMotion.matches||header.inert){
   brandButton.removeAttribute('data-near');
   brandButton.style.removeProperty('--brand-proximity');
   return;
  }
  const {clientX,clientY}=brandPointer;
  const {left,right,top,bottom}=brandButton.getBoundingClientRect();
  const dx=Math.max(left-clientX,clientX-right,0);
  const dy=Math.max(top-clientY,clientY-bottom,0);
  const proximity=Math.max(0,1-Math.hypot(dx,dy)/128);
  const intensity=proximity*proximity*(3-2*proximity);
  brandButton.style.setProperty('--brand-proximity',intensity);
  brandButton.toggleAttribute('data-near',intensity>0);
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
  $('feedback-form').href='https://docs.google.com/forms/d/e/'+id+'/viewform?hl='+language;
 }
 syncFeedback();
 document.addEventListener('puts-language-change',syncFeedback);
 const aboutDialog=$('about-dialog');
 const donationLabels=aboutDialog.querySelectorAll('[data-donation-label]');
 let donationIndex=Math.floor(Math.random()*donationLabels.length);
 brandButton.onclick=()=>{
  sourcePanel(false);
  donationLabels.forEach((label,index)=>label.hidden=index!==donationIndex);
  donationIndex=(donationIndex+1)%donationLabels.length;
  aboutDialog.showModal();
 };
 $('about-close').onclick=()=>aboutDialog.close();
 aboutDialog.addEventListener('click',e=>{if(e.target!==aboutDialog)return;const r=aboutDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)aboutDialog.close();});
 document.querySelectorAll('[data-about-tab]').forEach(button=>button.onclick=()=>{document.querySelectorAll('[data-about-tab]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));document.querySelectorAll('[data-about-panel]').forEach(panel=>panel.hidden=panel.dataset.aboutPanel!==button.dataset.aboutTab);document.querySelector('.about-body').scrollTop=0;});
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if(!$('source-panel').hidden){
   sourcePanel(false);
   event.stopImmediatePropagation();
   return;
  }
  if(filters.matches(':popover-open')||picker.querySelector('.model-summary[aria-expanded=true]'))return;
  if(!$('play-panel').hidden){
   setSettingsLevel(0);
   settingsToggle.focus();
   event.stopImmediatePropagation();
  }
 },true);
 document.addEventListener('pointerdown',e=>{
  if(!$('source-panel').hidden&&!e.target.closest('#source-panel,#track-picker,#fullscreen-track-picker,#intro-panel,#mode-warning'))sourcePanel(false);
 });
 const stations = [
  {name:'Radio Paradise', countryCode:'US', genres:['eclectic','rock'], credit:'Main Mix', site:'https://radioparadise.com/', url:'https://stream.radioparadise.com/mp3-128'},
  {name:'FIP', countryCode:'FR', genres:['eclectic','jazz'], credit:'Radio France', site:'https://www.radiofrance.fr/fip', url:'https://icecast.radiofrance.fr/fip-midfi.mp3?id=openapi'},
  {name:'NTS 1', catalogueName:'NTS Radio 1', countryCode:'GB', genres:['eclectic','electronic'], credit:'Londres', site:'https://www.nts.live/', url:'https://streams.radiomast.io/nts1'},
  {name:'KEXP', countryCode:'US', genres:['rock'], credit:'Seattle', site:'https://www.kexp.org/listen/', url:'https://kexp.streamguys1.com/kexp160.aac'},
  {name:'Antena 3', catalogueName:'RTP Antena 3', countryCode:'PT', genres:['rock','eclectic'], credit:'RTP', site:'https://antena3.rtp.pt/', url:'https://radiocast.rtp.pt/antena380a.mp3'},
  {name:'DLF Nova', catalogueName:'Deutschlandfunk Nova', countryCode:'DE', genres:['pop','eclectic'], credit:'Deutschlandfunk Nova', site:'https://www.deutschlandfunknova.de/', url:'https://st03.sslstream.dlf.de/dlf/03/128/mp3/stream.mp3'}
 ];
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
 const radioPageSize=8;
 let radioLimit=radioPageSize;
 let radioCatalogue=[];
 let discoveryRequest;
 const radioBrowser = 'https://de1.api.radio-browser.info';
 const stationName = name => name.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu,'').replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim();
 function webAddress(value){
  try{
   const url=new URL(value);
   return url.protocol==='https:' && !url.username && !url.password ? url : null;
  }catch{return null;}
 }
 function streamKey(url){return url.hostname+url.pathname.replace(/\/$/,'');}
 async function loadRadioCatalogue(){
  const search=new URLSearchParams({codec:'MP3',is_https:'true',hidebroken:'true',order:'clickcount',reverse:'true',limit:'150'});
  const response=await fetch(radioBrowser+'/json/stations/search?'+search,{signal:AbortSignal.timeout(7000)});
  if(!response.ok)throw Error('Radio Browser unavailable');
  const results=await response.json();
  if(!Array.isArray(results)||!results.length)throw Error('Radio Browser returned no stations');
  const names=stations.flatMap(entry=>[entry.name,entry.catalogueName].filter(Boolean).map(stationName));
  const seen=new Set(stations.map(entry=>streamKey(new URL(entry.url))));
  const pool=[];
  for(const entry of results){
   const name=entry?.name?.trim(),url=webAddress(entry?.url_resolved);
   if(!name||!url||Number(entry.hls))continue;
   const key=streamKey(url),label=stationName(name);
   if(!label||seen.has(key)||names.some(visible=>label===visible||label.startsWith(visible+' ')))continue;
   const site=webAddress(entry.homepage);
   if([url,site].some(address=>address?.hostname.match(/(^|\.)somafm\.com$/i)))continue;
   seen.add(key);
   const tags=stationName(entry.tags||'');
   const genres=Object.keys(radioGenres).filter(key=>radioGenres[key][1].test(tags));
   pool.push({name,url:url.href,site:site?.href,country:entry.country,countryCode:entry.countrycode,id:entry.stationuuid,genres});
  }
  return pool;
 }
 function matchesRadioFilters(station){
  return (!radioGenre.value||station.genres?.includes(radioGenre.value))
   &&(!radioRegion.value||radioCountryKey(station)===radioRegion.value);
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
 function radioCountry(station){
  if(/^[A-Z]{2}$/.test(station.countryCode||'')&&Intl.DisplayNames)
   return new Intl.DisplayNames(document.documentElement.lang,{type:'region'}).of(station.countryCode);
  return window.PutsI18n?.t(station.country||'')??station.country??'';
 }

 new MutationObserver(placeSource).observe($('radio-status'),{childList:true,characterData:true,subtree:true});
 const favoriteKey='putsputs-radio-favorites-v1';
 const favorites=new Map();
 try{
  for(const entry of JSON.parse(localStorage.getItem(favoriteKey)||'[]')){
   if(!webAddress(entry?.url)||typeof entry.name!=='string'||!entry.name.trim())continue;
   const station=stations.find(item=>item.url===entry.url)??{...entry,site:webAddress(entry.site)?.href};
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
  catch{$('radio-status').textContent=PutsI18n.t('Não foi possível salvar os favoritos.');}
 };
 function availableRadios(){
  const unique=new Map();
  for(const station of [...favorites.values(),...stations,...discoveries,...radioCatalogue]){
   if(!unique.has(station.url))unique.set(station.url,station);
  }
  return [...unique.values()];
 }
 function setRadioOptions(select,allLabel,options,collator){
  const value=select.value;
  const sorted=[...options].sort((a,b)=>collator.compare(a[1],b[1]));
  select.replaceChildren(new Option(PutsI18n.t(allLabel),''));
  for(const [key,label] of sorted)select.add(new Option(label,key));
  select.value=options.has(value)?value:'';
 }
 function renderRadios(updateFilters=false){
  const entries=availableRadios();
  const collator=new Intl.Collator(document.documentElement.lang,{sensitivity:'base',numeric:true});
  if(updateFilters){
   const genres=new Map(),countries=new Map();
   for(const entry of entries){
    for(const genre of entry.genres||[]){
     if(Object.hasOwn(radioGenres,genre))genres.set(genre,PutsI18n.t(radioGenres[genre][0]));
    }
    const country=radioCountryKey(entry);
    if(country)countries.set(country,radioCountry(entry));
   }
   setRadioOptions(radioGenre,'Todos os estilos',genres,collator);
   setRadioOptions(radioRegion,'Todos os países',countries,collator);
  }
  const matches=entries.filter(matchesRadioFilters);
  if(radioGenre.value||radioRegion.value){
   matches.sort((a,b)=>Number(favorites.has(b.url))-Number(favorites.has(a.url))||collator.compare(a.name,b.name));
  }
  const choosing=document.documentElement.dataset.intro==='choose';
  const compact=choosing&&$('radio-options').hasAttribute('data-peek');
  if(choosing&&intro.station)matches.sort((a,b)=>Number(b.url===intro.station.url)-Number(a.url===intro.station.url));
  const visible=compact?(intro.station?[intro.station]:[]):matches.slice(0,radioLimit);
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
   if(button===document.activeElement)radioGenre.focus({preventScroll:true});
   button.remove();
   stationButtons.delete(url);
  }
  let previous=null;
  for(const entry of visible){
   const button=stationButtons.get(entry.url)||makeStationButton(entry);
   const details=[radioCountry(entry),...(entry.genres||[]).filter(key=>Object.hasOwn(radioGenres,key))
    .map(key=>PutsI18n.t(radioGenres[key][0]))].filter(Boolean).join(' · ');
   const detail=button.lastElementChild;
   if(detail.textContent!==details)detail.textContent=details;
   detail.hidden=!details;
   button.title=[entry.name,details].filter(Boolean).join(' · ');
   const next=previous?previous.nextElementSibling:radioList.firstElementChild;
   if(next!==button)radioList.insertBefore(button,next);
   previous=button;
   button.classList.toggle('pinned',favorites.has(entry.url));
   setRadioState(button,'aria-busy',entry.url===avsPlayer.pendingStation?.url);
   setRadioState(button,'aria-current',entry.url===avsPlayer.currentStation?.url);
  }
  $('radio-empty').hidden=matches.length>0;
  radioMore.hidden=matches.length<=radioLimit;
  $('radio-random').disabled=!matches.some(entry=>entry.url!==avsPlayer.currentStation?.url);
  placeSource();
 }
 function setRadioState(button,attribute,active){
  if(active)button.setAttribute(attribute,'true');
  else button.removeAttribute(attribute);
 }
 function showRadioCredit(station,updateFilters=false){
  $('radio-random-label').textContent=PutsI18n.t('Me leva pra algum lugar');
  if(station&&!stations.some(entry=>entry.url===station.url)&&!favorites.has(station.url)&&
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
  if(station){
   $('radio-now-label').textContent=PutsI18n.t(avsPlayer.isPaused?'Pausado':'Tocando agora');
   if(station.site)$('radio-site').href=station.site;
   else $('radio-site').removeAttribute('href');
   $('radio-site').textContent=station.name;
   const details=[station.credit,radioCountry(station)].filter(Boolean);
   $('radio-details').textContent=details.length?' · '+details.join(' · '):'';
  }
  placeSource();
 }
 document.addEventListener('puts-radio-station',({detail:station})=>showRadioCredit(station));
 document.addEventListener('puts-language-change',()=>showRadioCredit(avsPlayer.currentStation,true));
 async function tune(selection){
  const selected=await avsPlayer.selectRadio(selection);
  if(!selected||avsPlayer.currentStation!==selected)return;
  if(selected.id){
   fetch(radioBrowser+'/json/url/'+encodeURIComponent(selected.id),{signal:AbortSignal.timeout(4000)}).catch(()=>{});
  }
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
  const name=document.createElement('span');
  name.className='radio-name';
  name.textContent=station.name;
  button.append(name,document.createElement('small'));
  button.dataset.i18nIgnore='';
  button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')avsPlayer.previewRadio(station,button);});
  button.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')avsPlayer.stopSample();});
  button.addEventListener('focus',()=>avsPlayer.previewRadio(station,button));
  button.addEventListener('blur',()=>avsPlayer.stopSample());
  button.onclick=()=>tune(station);
  stationButtons.set(station.url,button);
  return button;
 }
 async function loadRadios(){
  const section=$('radio-content');
  const random=$('radio-random');
  random.onclick=tuneRandom;
  for(const filter of [radioGenre,radioRegion])filter.onchange=()=>{
   radioLimit=radioPageSize;
   renderRadios();
  };
  radioMore.onclick=()=>{
   const firstNew=radioList.childElementCount;
   radioLimit+=radioPageSize;
   renderRadios();
   if(document.activeElement===radioMore||radioMore.hidden)radioList.children[firstNew]?.focus({preventScroll:true});
  };
  $('radio-choices').hidden=false;
  $('radio-skeleton').hidden=true;
  showRadioCredit(avsPlayer.currentStation,true);
  radioCatalogue=await loadRadioCatalogue().catch(()=>[]);
  const byId=new Map(radioCatalogue.filter(entry=>entry.id).map(entry=>[entry.id,entry]));
  const byUrl=new Map(radioCatalogue.map(entry=>[entry.url,entry]));
  for(const station of favorites.values()){
   if(station.genres?.length)continue;
   const metadata=byId.get(station.id)||byUrl.get(station.url);
   if(metadata){
    station.genres=metadata.genres;
    station.countryCode=metadata.countryCode||station.countryCode;
   }
  }
  section.removeAttribute('aria-busy');
  renderRadios(true);
 }
 document.addEventListener('DOMContentLoaded',loadRadios,{once:true});
 const sampleRows=[],openingTrack=window.PutsOnboarding?.track;
 const reduceSampleMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const spectrumEdges=Array.from({length:21},(_,i)=>35*Math.pow(14000/35,i/20));
 for(const [key,track] of Object.entries(window.PutsTracks||{}).sort(([a],[b])=>Number(b===openingTrack)-Number(a===openingTrack))){
  const button=document.createElement('button');button.className='audio-choice audio-sample';
  button.dataset.sampleKey=key;
  const name=document.createElement('strong'),detail=document.createElement('small');
  const credits=document.createElement('bdi');
  name.textContent=track.name;
  credits.textContent=[track.genre,track.author,track.license].filter(Boolean).join(' · ');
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
 const touchLibrary=matchMedia('(pointer:coarse)');
 function focusSearch(){
  if(!$('library-dialog').open)return;
  if(!touchLibrary.matches)$('preset-search').focus({preventScroll:true});
  else if(document.activeElement===document.body)$('library-close').focus({preventScroll:true});
 }
 $('library-toggle').onclick=()=>{
  // Let touch users browse without raising the keyboard.
  $('preset-search').autofocus=!touchLibrary.matches;
  $('library-close').autofocus=touchLibrary.matches;
  renderLibrary(true);
  $('library-dialog').showModal();
 };
 $('session-toggle').onclick=()=>{
  const panel=$('session-options');
  panel.hidden=!panel.hidden;
  $('session-toggle').setAttribute('aria-expanded',String(!panel.hidden));
  focusSearch();
 };
 $('library-close').onclick=()=>$('library-dialog').close();
 $('library-dialog').addEventListener('close',()=>{
  if($('library-dialog').open)return;
  cards.clear();
  $('preset-cards').replaceChildren();
  window.AvsPreviews?.refresh();
 });
 $('library-dialog').addEventListener('click',event=>{if(event.target===$('library-dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
 function stepVisual(step){
  if(!window.PutsOnboarding?.stepVisual?.(step))window.presetLibrary.step(step);
 }
 $('deck-prev').onclick=()=>stepVisual(-1);
 $('deck-next').onclick=()=>stepVisual(1);
 const stageStar=$('stage-star'),library=window.presetLibrary;
 const translateAction=key=>window.PutsI18n?.t(key)??key;
 // The compact deck uses the original controls, including preview and persistence.
 function setupCompactDeck(){
  const media=compactDeck;
  const deck=visualHeading.closest('.preset-deck');
  const actions=$('deck-actions'),menu=$('segment-menu'),current=$('segment-current');
  const more=$('deck-more'),list=$('segment-list');
  const extras=['stage-star','share-current','visual-credit','preset-random','shuffle-mode','shuffle-interval','pin-ui','full','share-status'];
  const positions=new Map();
  const groups=()=>[...picker.querySelectorAll('.look-row:not([hidden])>.model-options'),$('quick-variation'),$('quick-colors')]
   .filter(group=>group.childElementCount);
  const key=()=>'putsputs-segment:'+$('preset').value;
  const label=el=>el.getAttribute('aria-label')||el.textContent;
  const selected=group=>group.querySelector('[aria-pressed=true]');
  let group,mode='home',remembered;
  function refresh(){
   if(!media.matches)return;
   const available=groups();
   const next=available.find(item=>item.id===remembered)||available[0];
   if(group!==next)group?.removeAttribute('data-deck-open');
   group=next;
   if(!group)return;
   const multiple=group.hasAttribute('data-multiple');
   const value=multiple?String(group.querySelectorAll('[aria-pressed=true]').length):label(selected(group)||group.firstElementChild);
   current.firstElementChild.textContent=label(group);
   current.lastElementChild.textContent=value;
   current.setAttribute('aria-controls',group.id);
   $('segment-prev').hidden=$('segment-next').hidden=multiple||group.childElementCount<2;
   if(mode==='choices')group.dataset.deckOpen='';
  }
  function show(next,focus){
   mode=next;
   const anchor=next==='home'||next==='more'?more:$('segment-close');
   if(settingsToggle.parentElement!==anchor.parentElement)anchor.before(settingsToggle);
   deck.dataset.compact=next;
   actions.hidden=next!=='more';
   menu.hidden=next!=='groups';
   more.setAttribute('aria-expanded',String(!actions.hidden));
   list.setAttribute('aria-expanded',String(!menu.hidden));
   current.setAttribute('aria-expanded',String(next==='choices'));
   visualHeading.querySelector('[data-deck-open]')?.removeAttribute('data-deck-open');
   refresh();
   if(next==='groups'){
    menu.replaceChildren(...groups().map(item=>{
     const button=document.createElement('button');
     button.type='button';
     button.textContent=label(item);
     button.setAttribute('aria-pressed',String(item===group));
     button.onclick=()=>{
      remembered=item.id;
      try{localStorage.setItem(key(),remembered);}catch{}
      show(item.hasAttribute('data-multiple')?'choices':'edit',current);
     };
     return button;
    }));
    const filter=document.createElement('button');
    filter.textContent=translateAction('Filtros');
    filter.setAttribute('popovertarget',filters.id);
    menu.append(filter);
    menu.scrollTop=0;
   }
   if(next==='choices')visualHeading.scrollTop=0;
   if(document.activeElement?.matches(':focus-visible')){
    if(next==='more')focus=actions.querySelector('button:not([hidden]):enabled');
    if(next==='groups')focus=menu.querySelector('[aria-pressed=true]');
    if(next==='choices')focus=selected(group)||group.firstElementChild;
   }
   focus?.focus({preventScroll:true});
   if(focus&&focus!==current&&(next==='choices'||next==='groups'))focus.scrollIntoView({block:'nearest'});
  }
  function loadSegment(){
   remembered=null;
   try{remembered=localStorage.getItem(key());}catch{}
   if(media.matches){
    if(settingsLevel===1)show('edit');
    else show('home');
   }
  }
  function layout(){
   if(media.matches){
    $('library-toggle').setAttribute('aria-labelledby','compact-title');
    for(const id of extras){
     const item=$(id),anchor=document.createComment(id);
     item.before(anchor);
     positions.set(item,anchor);
     actions.append(item);
    }
    loadSegment();
   }else{
    $('library-toggle').removeAttribute('aria-labelledby');
    for(const [item,anchor] of positions)anchor.replaceWith(item);
    positions.clear();
    actions.hidden=menu.hidden=true;
    visualHeading.querySelector('[data-deck-open]')?.removeAttribute('data-deck-open');
    more.before(settingsToggle);
    delete deck.dataset.compact;
   }
  }
  function step(direction){
   const buttons=[...group.children],i=buttons.indexOf(selected(group));
   buttons[(i+direction+buttons.length)%buttons.length].click();
  }
  more.onclick=()=>show(mode==='more'?'home':'more',more);
  list.onclick=()=>show(mode==='groups'?'edit':'groups',list);
  current.onclick=()=>show(mode==='choices'?'edit':'choices',current);
  $('segment-prev').onclick=()=>step(-1);
  $('segment-next').onclick=()=>step(1);
  $('segment-close').onclick=()=>{
   setSettingsLevel(0);
   settingsToggle.focus();
  };
  visualHeading.addEventListener('click',event=>{
   if(!media.matches||mode!=='choices'||!event.target.closest('button')||!group?.contains(event.target)||group.hasAttribute('data-multiple'))return;
   if(group===$('quick-variation')&&!$('style-level').hidden)return;
   if(event.target.closest('[aria-haspopup=dialog]'))return;
   show('edit',current);
  });
  document.addEventListener('pointerdown',event=>{
   if(!media.matches||filters.contains(event.target))return;
   if(mode==='more'&&!actions.contains(event.target)&&!more.contains(event.target))show('home');
   if((mode==='groups'||mode==='choices')&&!deck.contains(event.target))show('edit');
  });
  document.addEventListener('keydown',event=>{
   if(!media.matches||mode==='home'||filters.matches(':popover-open')||event.key!=='Escape'||document.querySelector('dialog[open]')||!settingsPanel.hidden||!$('source-panel').hidden)return;
   if(mode==='more')show('home',more);
   else if(mode==='edit')$('segment-close').click();
   else show('edit',mode==='groups'?list:current);
   event.stopImmediatePropagation();
   event.preventDefault();
  },true);
  const syncTitle=()=>{
   $('compact-title').textContent=$('visual-title').textContent;
  };
  new MutationObserver(syncTitle).observe($('visual-title'),{childList:true,subtree:true,characterData:true});
  syncTitle();
  const observer=new MutationObserver(()=>{if(media.matches&&mode!=='home'&&mode!=='more')refresh();});
  for(const target of [picker,$('quick-look')])observer.observe(target,{subtree:true,childList:true,attributeFilter:['aria-pressed','hidden','aria-label']});
  document.addEventListener('avs-preset-loaded',loadSegment);
  media.addEventListener('change',layout);
  layout();
  syncCompact=loadSegment;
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
 async function keepAwake(){
  const session=partySession;
  if(!session||session.pending||session.lock||document.hidden||!navigator.wakeLock)return;
  session.pending=true;
  try{
   const lock=await navigator.wakeLock.request('screen');
   if(partySession!==session){await lock.release();return;}
   session.lock=lock;
   lock.addEventListener('release',()=>{session.lock=null;},{once:true});
  }catch{}finally{session.pending=false;}
 }
 function endParty(){
  const session=partySession;
  if(!session)return;
  partySession=null;
  syncParty();
  session.lock?.release().catch(()=>{});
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
 document.addEventListener('visibilitychange',keepAwake);
 document.addEventListener('puts-language-change',syncParty);
 document.addEventListener('avs-sequence-changed',()=>{if(!library.shuffling)endParty();});
 new MutationObserver(()=>{
  if($('full').getAttribute('aria-pressed')==='false')endParty();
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
    ['Space','Pausar ou retomar a troca automática','shuffle-mode'],
    [['-','+'],'Diminuir ou aumentar a velocidade',adjustSpeed],
    ['N','Modo noturno',night],
    ['R','Restaurar padrão',()=>{$('studio-reset').click();flash(translateAction('Visual restaurado'));}],
    ['C','Limpar traços nos visuais de desenho',()=>{if(clearDrawing())flash(translateAction('Traços apagados'));}],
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
    for(const [keys,label] of rows){
     const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
     dt.dir='ltr';
     for(const key of [keys].flat()){
      if(effects&&dt.childElementCount)dt.append(' / ');
      const cap=document.createElement('kbd');
      cap.textContent=translateAction(names[key]||key);
      dt.append(cap);
     }
     dd.textContent=translateAction(label);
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

  document.addEventListener('keydown',event=>{
   const {target,code}=event;
   if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||
      target.closest('input:not([type=range]),textarea,select,[contenteditable],.ace_editor,.cs-resize')||
      document.querySelector('dialog[open]')||!$('source-panel').hidden)return;
   const step={ArrowLeft:-1,ArrowRight:1}[code],variant={ArrowUp:-1,ArrowDown:1}[code];
   if(window.PutsOnboarding?.active&&!(document.documentElement.dataset.intro==='visual'&&step))return;
   const modal=settingsPanel.getAttribute('aria-modal')==='true';
   if(modal&&!settingsPanel.contains(target))return;
   if((step||variant||code==='Space')&&target.closest('input,[role=slider]'))return;
   if((step&&target.closest('#control-studio'))||(variant&&target.closest('#music-mute')))return;
   if(code==='Space'&&target.closest('button,a,summary,#control-studio'))return;
   const visual=$('preset').value;
   if(target.matches('#stage canvas')){
    if(visual==='file:presets/shader-aperture-run.js'&&(step||variant||(code==='KeyF'&&!event.shiftKey)))return;
    if((visual==='file:presets/shader-tunnel.js'||visual==='file:visual.js')&&(step||variant))return;
   }
   let key=code;
   if(event.key==='?'||(event.shiftKey&&code==='Slash'))key='?';
   else if(event.key==='+'||event.key==='='||code==='NumpadAdd'||(!event.key&&code==='Equal'))key='+';
   else if(event.key==='-'||code==='NumpadSubtract'||(!event.key&&code==='Minus'))key='-';
   else if(/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code))key=(event.shiftKey?'Shift+':'')+code.slice(-1);
   else if(event.shiftKey)return;
   if((key==='Shift+R'&&settingsPanel.hidden)||(key==='H'&&!settingsPanel.hidden))return;
   let action=actions.get(key);
   if(modal&&action&&!['R','Shift+R','N','C','+','-','K'].includes(key))return;
   if(variant){
    const variants=[...$('quick-model').querySelectorAll('.variant-choice')];
    if(variants.length<2)return;
    const current=variants.findIndex(button=>button.ariaPressed==='true');
    action=()=>choose(variants[(current+variant+variants.length)%variants.length]);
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
  if(catalogRequest)return;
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
 zenShortcut.onclick=()=>changeMode(window.presetLibrary.mode==='zen'?'all':'zen');
 function syncZenShortcut(){
  zenShortcut.setAttribute('aria-pressed',String(window.presetLibrary.mode==='zen'));
 }
 document.addEventListener('avs-library-changed',syncZenShortcut);
 syncZenShortcut();
 function confirmMode(title,message,accept,onAccept){
  $('mode-title').textContent=title;
  $('mode-message').textContent=message;
  $('mode-accept').textContent=accept;
  modeWarning.returnValue='';
  modeWarning.onclose=()=>{if(modeWarning.returnValue==='ok')onAccept();};
  modeWarning.showModal();
 }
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
  button.innerHTML='<img alt="" src="assets/previews/presets_'+slug+'.webp"><b>'+label+'</b><small>'+description+'</small>';
  button.onclick=()=>{
   const update=()=>{changeMode(key);focusSearch()};
   if(!stageMotion.checked&&key!==library.mode&&document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.startViewTransition(update);
   }else update();
  };
  $('mode-options').append(button);
 }
 function searchText(value){
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 }
 function renderLibrary(opening=false){
  if(opening!==true&&!$('library-dialog').open)return;
  const {mode,allows}=window.presetLibrary;
  for(const button of $('mode-options').children)button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  const ranked=[];
  const entries=window.presetLibrary.entries().filter(entry=>!entry.archive&&!entry.blocked);
  $('resume-visual').hidden=lastVisual===$('preset').value||!entries.some(entry=>entry.value===lastVisual);
  const query=searchText($('preset-search').value.trim()),filter=$('preset-category').value;
  if(filter==='recent')entries.sort((first,second)=>recentPresets.indexOf(first.value)-recentPresets.indexOf(second.value));
  $('library-dialog').dataset.category=filter;
  const catalog=new Map(library.entries().map(entry=>[entry.value,entry]));
  if(archiveCatalog.length)for(const item of archiveCatalog)catalog.set(item.value,item);
  const trail=document.createDocumentFragment();
  for(const value of recentPresets){
   const item=catalog.get(value);
   if(!item)continue;
   const chip=document.createElement('button');
   chip.type='button';
   chip.textContent=galleryLabel(item).label;
   chip.setAttribute('aria-current',String(value===activeVisual));
   chip.onclick=()=>{
    if(item.blocked)changeMode('all');
    if(item.archive)library.loadArchive(item);
    else library.load(value,{selectionKind:'manual'});
    $('library-dialog').close('selected');
   };
   trail.append(chip);
  }
  $('visual-trail').replaceChildren(trail);
  $('preset-count').textContent=entries.length;$('enabled-count').textContent=entries.filter(e=>e.enabled).length+' de '+entries.length+' na sessão';
  const archiveVisible=mode!=='zen'&&filter==='milkdrop'&&archiveCatalog.length>0;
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
  const fragment=document.createDocumentFragment();cards.clear();let count=0;
  for(const entry of entries){
   const family=category(entry);
   const inCollection=filter==='favorites'?favoritePresets.has(entry.value)
    :filter==='recent'?recentPresets.includes(entry.value)
    :filter==='calm'?allows(entry.value,'zen')
    :filter==='intense'?library.isIntense(entry.value)
    :filter==='all'||family===filter;
   if(!inCollection)continue;
   const {label:caption,kind}=galleryLabel(entry);
   if(query&&!entry.archive&&!searchText(caption+' '+kind+' '+entry.name+' '+entry.text+' '+(window.PutsI18n?.t(title(entry.name))||'')+' '+(window.PutsI18n?.t(entry.text)||'')).includes(query))continue;
   const card=document.createElement('article');card.className='preset-card';card.dataset.active=String(entry.value===$('preset').value);card.dataset.enabled=String(entry.enabled);
   const pick=document.createElement('button');pick.className='preview-pick';pick.setAttribute('aria-description',entry.text);
   const art=document.createElement('div');art.className='preset-art';art.style.setProperty('--art-color',palette[family]);art.setAttribute('aria-hidden','true');
   const selectVariant=window.AvsPreviews?.register(art,entry,card);
   const name=document.createElement('span');name.className='preset-card-name';
   const captionText=document.createElement('span');
   if(entry.milkdrop||entry.value.startsWith('local:')||entry.value.startsWith('lab-'))captionText.setAttribute('data-i18n-skip','');
   captionText.textContent=caption;
   name.append(captionText);
   pick.title=kind+' · '+title(entry.name);
   pick.setAttribute('aria-label','Ver '+caption+' · '+kind);
   const tag=document.createElement('span');tag.className='preset-card-tag';tag.textContent=categories[family];pick.append(art,name,tag);
   const choose=event=>{
    if(entry.archive)window.presetLibrary.loadArchive(entry);
    else {
     const exact=event.detail&&selectVariant?.();
     window.presetLibrary.load(entry.value,{selectionKind:'manual',randomizeLook:exact?false:undefined});
    }
    $('library-dialog').close('selected');
   };
   pick.onclick=choose;
   if(card.dataset.active==='true')pick.setAttribute('aria-current','true');
   const label=document.createElement('label');label.className='preset-enable';const check=document.createElement('input');check.type='checkbox';check.checked=entry.enabled;check.setAttribute('aria-label','Incluir '+entry.name+' na sessão');check.onchange=()=>window.presetLibrary.setEnabled(entry.value,check.checked);label.title='Incluir '+entry.name+' na sessão';label.append(check);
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
     star.setAttribute('aria-label',(window.PutsI18n?.t(action)||action)+' · '+title(entry.name));
     star.title=window.PutsI18n?.t(action)||action;
    };
    syncFavorite();
    star.onclick=()=>{
     toggleFavorite(entry.value);
     syncFavorite();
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
   ranked.push({card,name:captionText.hasAttribute('data-i18n-skip')?caption:window.PutsI18n?.t(caption)||caption});
   card.style.viewTransitionName='visual-'+entry.value.replace(/[^a-z0-9-]/gi,c=>'_'+c.codePointAt(0)+'_');
   cards.set(entry.value,card);count++;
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
  $('preset-cards').replaceChildren(fragment);$('library-empty').hidden=count>0;window.AvsPreviews?.refresh();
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
  heading.toggleAttribute('data-i18n-skip',!!selected.milkdrop||selected.value.startsWith('local:'));
  heading.textContent=selected.originalName||title(selected.name);
  heading.toggleAttribute('data-full-name',!!selected.milkdrop);
  if(!$('library-dialog').open)return;
  for(const [value,card]of cards){
   const current=value===selected.value;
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
  $('resume-visual').hidden=!lastVisual||lastVisual===value||!library.entries().some(entry=>entry.value===lastVisual&&!entry.blocked);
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
 setInterval(()=>{
  if(!document.hidden&&!settingsPanel.hidden&&Number.isFinite(a.fps)){
   const current=Math.max(0,a.workerFps??a.fps);
   fps??=current;
   fps+=(current-fps)*.25;
   const readings=[Math.round(fps)+' FPS'];
   const reduced=a.qualityReason!=='manual'&&(a.shaderTier<3||a.compactBloom||a.temporalBloom||a.presentationLimit>0||a.renderScale<.999);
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
  $('visual-error').hidden=!$('error').textContent.trim();
 },400);
 let initial;try{initial=localStorage.getItem('avs-palco-mode');}catch{}
 const requestedControls=new URLSearchParams(location.search).get('controls');
 if(requestedControls==='quick')setSettingsLevel(1);
 else if(initial==='controls'||requestedControls==='1')setSettingsLevel(2);
 else setSettingsLevel(['play','2','3'].includes(initial)?2:initial==='1'?1:0);
 updateSelected();
 const sharedPreset=window.PresetLinks.initialPreset;
 if(sharedPreset){
  window.PresetLinks.restoreSettings();
  $('visual-speed').oninput();$('visual-brightness').oninput();
 }
 intro.homeVisual=sharedPreset||intro.chooseHomeVisual(library.entries(),favoritePresets);
 library.load(intro.homeVisual,{selectionKind:sharedPreset?'link':'initial',requestedModel:window.PresetLinks.initialModel});
 sequence();
})();

(() => {
 const example=document.getElementById('device-example');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0;
 setInterval(()=>{
   if(document.hidden||motion.matches||document.getElementById('reduce-stage-motion').checked||document.getElementById('source-panel').hidden)return;
   example.textContent=['Spotify','YouTube','MP3',window.PutsI18n.t('Microfone')][++index%4];
   example.animate([{transform:'translateY(5px)',opacity:0},{transform:'none',opacity:1}],{duration:280});
 },2400);
})();
