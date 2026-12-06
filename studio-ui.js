(() => {
 const $=id=>document.getElementById(id),body=document.body;
 const sampleCredits=$('sample-credits');if(sampleCredits)for(const track of Object.values(window.PutsTracks||{})){const row=document.createElement('li'),link=document.createElement('a');link.href=track.source;link.textContent=track.name+' — '+track.author;const license=document.createElement('small');if(track.licenseUrl){const terms=document.createElement('a');terms.href=track.licenseUrl;terms.textContent=track.license;license.append(terms);}else license.textContent=track.license;row.append(link,license);sampleCredits.append(row);}
 const categories={organic:'Orgânico',geometry:'Geometria',worlds:'Mundos',lounge:'Lounge',science:'Ciência',classic:'AVS',local:'Seus presets'};
 const palette={organic:'#ba8bc9',geometry:'#84b4ad',worlds:'#b6c880',lounge:'#cc906c',science:'#8fa3cf',classic:'#ac9ac5',local:'#a3be83'};
 let favorites=new Set(),cards=new Map(),dirty=false,draftTimer;
 try{favorites=new Set(JSON.parse(localStorage.getItem('avs-favorites-v1')||'[]'));}catch{}
 const icon=name=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
 function category(entry){if(entry.value.startsWith('local:'))return 'local';if(/avs-/i.test(entry.value))return 'classic';if(/fractal|lorenz|lissajous/i.test(entry.value))return 'science';if(/wine|negroni|waiting-room/i.test(entry.value))return 'lounge';if(/hyperdrive|terrain|matrix|doom|visual.js/i.test(entry.value))return 'worlds';if(/aurora|mycelium|psychedelic|polar|permanent/i.test(entry.value))return 'organic';return 'geometry';}
 const header=document.querySelector('.app-header');new ResizeObserver(()=>body.style.setProperty('--header-bottom',header.getBoundingClientRect().bottom+'px')).observe(header);
 const title=name=>name.replace(/^★\s*/,'').replace(/ · visual\.js$/,'');
 function setMode(value){
  const next=['discover','play'].includes(value)?value:'discover';
  body.dataset.mode=next;$('play-panel').hidden=next!=='play';
  $('settings-toggle').setAttribute('aria-expanded',String(next==='play'));
  try{localStorage.setItem('avs-palco-mode',next);}catch{}window.dispatchEvent(new Event('resize'));
 }
 $('settings-toggle').onclick=()=>setMode($('play-panel').hidden?'play':'discover');
 document.querySelectorAll('[data-close-panel]').forEach(b=>b.onclick=()=>{setMode('discover');$('settings-toggle').focus();});
 const trackPicker=$('track-picker'),fullscreenTrackPicker=$('fullscreen-track-picker');
 const sourceTriggers=[trackPicker,fullscreenTrackPicker];
 let sourceAnchor=trackPicker;
 function placeSource(){
  const panel=$('source-panel');
  if(panel.hidden)return;
  if(!sourceAnchor.getClientRects().length){sourcePanel(false);return;}
  const r=sourceAnchor.getBoundingClientRect(),gap=8,edge=8;
  const width=Math.min(380,innerWidth-edge*2);
  const alignRight=sourceAnchor===fullscreenTrackPicker&&getComputedStyle(sourceAnchor).direction==='ltr';
  const left=alignRight?r.right-width:r.left;
  panel.style.width=width+'px';
  panel.style.left=Math.max(edge,Math.min(left,innerWidth-width-edge))+'px';
  panel.style.right='auto';
  const bottom=sourceAnchor===fullscreenTrackPicker
   ? $('fullscreen-audio').getBoundingClientRect().bottom
   : Math.max(r.bottom,header.getBoundingClientRect().bottom);
  const below=innerHeight-bottom-gap-edge,above=r.top-gap-edge;
  const down=below>=Math.min(panel.scrollHeight,260)||below>=above;
  panel.style.maxHeight=Math.max(100,down?below:above)+'px';
  panel.style.top=(down?bottom+gap:Math.max(edge,r.top-gap-panel.offsetHeight))+'px';
 }
 function panelReset(){$('source-panel').scrollTop=0;}
 function sourcePanel(open,anchor){
  if(anchor)sourceAnchor=anchor;
  const panel=$('source-panel');
  if(!open&&panel.contains(document.activeElement)){
   sourceTriggers.find(trigger=>trigger.getClientRects().length)?.focus();
  }
  panel.hidden=!open;
  for(const trigger of sourceTriggers)trigger.setAttribute('aria-expanded',String(open&&trigger===sourceAnchor));
  if(open){panelReset();placeSource();}
  document.dispatchEvent(new CustomEvent('puts-source-panel',{detail:{open}}));
 }
 for(const trigger of sourceTriggers)trigger.onclick=()=>{
  const open=$('source-panel').hidden||sourceAnchor!==trigger;
  sourcePanel(open,trigger);
  if(open&&trigger===fullscreenTrackPicker)$('source-close').focus({preventScroll:true});
 };
 $('source-close').onclick=()=>sourcePanel(false);
 window.addEventListener('resize',placeSource);
 document.addEventListener('fullscreenchange',placeSource);
 document.addEventListener('puts-language-change',()=>requestAnimationFrame(placeSource));
 $('about-toggle').onclick=()=>{sourcePanel(false);$('about-dialog').showModal();};$('about-close').onclick=()=>$('about-dialog').close();
 $('about-dialog').addEventListener('click',e=>{if(e.target!==$('about-dialog'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();});
 document.querySelectorAll('[data-about-tab]').forEach(button=>button.onclick=()=>{document.querySelectorAll('[data-about-tab]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));document.querySelectorAll('[data-about-panel]').forEach(panel=>panel.hidden=panel.dataset.aboutPanel!==button.dataset.aboutTab);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')sourcePanel(false);});
 document.addEventListener('pointerdown',e=>{if(!$('source-panel').hidden&&!e.target.closest('#source-panel,#track-picker,#fullscreen-track-picker'))sourcePanel(false);});
 $('local-files-toggle').onclick=()=>{const options=$('local-file-options');options.hidden=!options.hidden;$('local-files-toggle').setAttribute('aria-expanded',String(!options.hidden));placeSource();};
 const sampleRows=[];
 const spectrumEdges=Array.from({length:21},(_,i)=>35*Math.pow(14000/35,i/20));
 for(const [key,track] of Object.entries(window.PutsTracks||{}).sort(([a],[b])=>(a==='beethoven-five'?-1:b==='beethoven-five'?1:0))){
  const button=document.createElement('button');button.className='audio-choice audio-sample';
  button.dataset.sampleKey=key;
  const name=document.createElement('strong'),detail=document.createElement('small');name.textContent=track.name;detail.textContent=[track.genre,track.author,track.license].filter(Boolean).join(' · ');button.append(name,detail);
  const spectrum=document.createElement('span');
  spectrum.className='sample-spectrum';
  spectrum.setAttribute('aria-hidden','true');
  for(let bin=0;bin<20;bin++){
   const bar=document.createElement('span');
   spectrum.append(bar);
  }
  button.append(spectrum);
  sampleRows.push({key,track,button,bars:[...spectrum.children]});
  button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')avsPlayer.previewSample(key,button);});
  button.addEventListener('pointerleave',()=>avsPlayer.stopSample());
  button.addEventListener('focus',()=>avsPlayer.previewSample(key,button));
  button.addEventListener('blur',()=>avsPlayer.stopSample());
  button.onclick=async()=>{avsPlayer.stopSample();button.disabled=true;try{await avsPlayer.selectExample(key,0);if(avsPlayer.isPlaying){sourcePanel(false);document.dispatchEvent(new Event('puts-audio-selected'));}}finally{button.disabled=false;}};
  $('sample-track-list').append(button);
 }
 setInterval(()=>{
  if($('source-panel').hidden||document.hidden)return;
  avsPlayer.refreshSampleSpectrum();
  for(const {key,track,button,bars} of sampleRows){
   const active=Boolean(button.dataset.samplePlaying)||track===avsPlayer.currentTrack;
   button.toggleAttribute('data-spectrum-visible',active);
   if(active)bars.forEach((bar,i)=>bar.style.setProperty('--bin-level',avsPlayer.sampleEnergy(key,spectrumEdges[i],spectrumEdges[i+1])));
  }
 },50);
 $('library-toggle').onclick=()=>{$('library-dialog').showModal();};
 $('library-close').onclick=()=>$('library-dialog').close();
 $('library-dialog').addEventListener('click',event=>{if(event.target===$('library-dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
 $('deck-prev').onclick=()=>{if(!window.PutsOnboarding?.stepVisual?.(-1))$('preset-prev').click();};$('deck-next').onclick=()=>{if(!window.PutsOnboarding?.stepVisual?.(1))$('preset-next').click();};
 $('preset-hold').onclick=()=>{if(window.presetLibrary.shuffling)window.presetLibrary.hold();else $('shuffle-presets').click();};
 function sequence(){const running=window.presetLibrary.shuffling;const label=running?'Pausar troca de visuais':'Retomar troca de visuais';$('preset-hold-icon').setAttribute('href',running?'#i-cycle':'#i-cycle-off');$('preset-hold').setAttribute('aria-label',label);$('preset-hold').title=label;$('preset-hold').setAttribute('aria-pressed',String(!running));$('sequence-state').textContent=running?'Troca automática':'Visual fixado';}
 document.addEventListener('avs-sequence-changed',sequence);
 // Capture before preset-specific listeners: app shortcuts never reach the camera or scripts.
 document.addEventListener('keydown',event=>{
  if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.target.closest('input,textarea,select,[contenteditable],.ace_editor')||$('library-dialog').open||$('capture-guide').open||$('about-dialog').open||!$('source-panel').hidden)return;
  // Left/right navigate visuals even while a button keeps keyboard focus.
  // Space still activates the focused control instead of toggling the sequence.
  if(event.code==='Space'&&event.target.closest('button,a,summary'))return;
  const target={ArrowLeft:'deck-prev',ArrowRight:'deck-next',KeyF:'full',Space:'preset-hold'}[event.code];
  if(target){event.preventDefault();event.stopImmediatePropagation();$(target).click();}
 },true);
 function favorite(value){if(!value)return;if(favorites.has(value))favorites.delete(value);else favorites.add(value);try{localStorage.setItem('avs-favorites-v1',JSON.stringify([...favorites]));}catch{}renderLibrary();updateSelected();}
 $('favorite-preset').onclick=()=>favorite($('preset').value);
 function renderLibrary(){
  const entries=window.presetLibrary.entries(),query=$('preset-search').value.toLocaleLowerCase(),filter=$('preset-category').value;
  $('preset-count').textContent=entries.length;$('enabled-count').textContent=entries.filter(e=>e.enabled).length+' de '+entries.length+' na sessão';
  const fragment=document.createDocumentFragment();cards.clear();let count=0;
  for(const entry of entries){
   const family=category(entry);if(filter==='favorites'&&!favorites.has(entry.value))continue;if(!['all','favorites'].includes(filter)&&family!==filter)continue;if(query&&!((entry.name+' '+entry.text+' '+(window.PutsI18n?.t(title(entry.name))||'')+' '+(window.PutsI18n?.t(entry.text)||'')).toLocaleLowerCase().includes(query)))continue;
   const card=document.createElement('article');card.className='preset-card';card.dataset.active=String(entry.value===$('preset').value);card.dataset.enabled=String(entry.enabled);
   const pick=document.createElement('button');pick.className='preview-pick';pick.setAttribute('aria-label','Ver '+entry.name);pick.setAttribute('aria-description',entry.text);
   const art=document.createElement('div');art.className='preset-art';art.style.setProperty('--art-color',palette[family]);art.setAttribute('aria-hidden','true');window.AvsPreviews?.register(art,entry,card);
   const name=document.createElement('span');name.className='preset-card-name';if(entry.value.startsWith('local:'))name.setAttribute('data-i18n-skip','');name.textContent=title(entry.name);
   const tag=document.createElement('span');tag.className='preset-card-tag';tag.textContent=categories[family];pick.append(art,name,tag);
   pick.onclick=()=>{window.presetLibrary.load(entry.value);$('library-dialog').close();};
   const label=document.createElement('label');label.className='preset-enable';const check=document.createElement('input');check.type='checkbox';check.checked=entry.enabled;check.setAttribute('aria-label','Incluir '+entry.name+' na sessão');check.onchange=()=>window.presetLibrary.setEnabled(entry.value,check.checked);label.title='Incluir '+entry.name+' na sessão';label.append(check);
   const heart=document.createElement('button');heart.className='preset-favorite';heart.innerHTML=icon('heart');heart.setAttribute('aria-label','Favoritar '+entry.name);heart.setAttribute('aria-pressed',String(favorites.has(entry.value)));heart.onclick=()=>favorite(entry.value);
   card.append(pick,label,heart);fragment.append(card);cards.set(entry.value,card);count++;
  }
  $('preset-cards').replaceChildren(fragment);$('library-empty').hidden=count>0;window.AvsPreviews?.refresh();
 }
 function updateSelected(){
  const selected=window.presetLibrary.entries().find(e=>e.value===$('preset').value);$('favorite-preset').disabled=!selected;
  $('favorite-preset').setAttribute('aria-pressed',String(favorites.has($('preset').value)));
  if(!selected)return;$('visual-title').toggleAttribute('data-i18n-skip',selected.value.startsWith('local:'));$('visual-title').textContent=title(selected.name);
  for(const [value,card]of cards)card.dataset.active=String(value===selected.value);
 }
 $('preset-search').oninput=renderLibrary;$('preset-category').onchange=renderLibrary;
 $('presets-enable-all').onclick=()=>window.presetLibrary.setAllEnabled(true);$('presets-disable-all').onclick=()=>window.presetLibrary.setAllEnabled(false);
 document.addEventListener('avs-library-changed',renderLibrary);
 document.addEventListener('puts-language-change',()=>{renderLibrary();updateSelected();});
 document.addEventListener('avs-preset-loaded',event=>{dirty=false;clearTimeout(draftTimer);updateSelected();try{localStorage.setItem('avs-last-preset',event.detail.value);}catch{}});
 document.addEventListener('avs-preset-draft',()=>{$('visual-title').removeAttribute('data-i18n-skip');$('visual-title').textContent='Novo preset';$('favorite-preset').disabled=true;stashDraft();});
 $('vary-visual').onclick=()=>$('new-seed').click();
 $('visual-speed').oninput=()=>$('motion-value').textContent=Number($('visual-speed').value).toFixed(2)+'×';
 $('visual-brightness').oninput=()=>{const value=+$('visual-brightness').value;body.style.setProperty('--visual-brightness',value);$('brightness-value').textContent=Math.round(value*100)+'%';};
 $('reset-look').onclick=()=>{$('visual-speed').value='1';$('visual-brightness').value='1';$('visual-speed').oninput();$('visual-brightness').oninput();};
 $('gain').addEventListener('input',()=>$('gain-value').textContent=Number($('gain').value).toFixed(1)+'×');$('smooth').addEventListener('input',()=>$('smooth-value').textContent=Math.round(+$('smooth').value*100)+'%');
 const updateLog=()=>$('log-control').hidden=$('amplitude-scale').value!=='log';$('amplitude-scale').addEventListener('change',updateLog);updateLog();
 function stashDraft(){try{localStorage.setItem('avs-draft-v1',JSON.stringify({code:codeEditor.getValue(),name:$('local-preset-name').value,seed:$('preset-seed').value}));$('draft-state').textContent='Rascunho guardado neste navegador';}catch{$('draft-state').textContent='Sem espaço para guardar rascunho. Exporte seu código.';}}
 document.addEventListener('avs-editor-user-edit',()=>{dirty=true;clearTimeout(draftTimer);draftTimer=setTimeout(stashDraft,350);});
 window.addEventListener('pagehide',()=>{if(dirty)stashDraft();});
 let fps=60;setInterval(()=>{fps+=(Math.max(0,a.fps||0)-fps)*.25;$('fps-pill').textContent=Math.round(fps)+' FPS'+(Number.isFinite(a.renderFrameMs)?' · CPU '+a.renderFrameMs.toFixed(2)+' ms':'')+(Number.isFinite(a.gpuFrameMs)?' · GPU '+a.gpuFrameMs.toFixed(2)+' ms':'');$('visual-error').hidden=!$('error').textContent.trim();},400);
 let initial='discover';try{initial=localStorage.getItem('avs-palco-mode')||'discover';}catch{}
 setMode(initial);renderLibrary();updateSelected();
 const sharedPreset=window.PresetLinks.initialPreset;
 if(sharedPreset?.startsWith('file:presets/shader-'))$('fps-pill').classList.remove('studio-only');
 if(sharedPreset){
  window.PresetLinks.restoreSettings();
  $('visual-speed').oninput();$('visual-brightness').oninput();
 }
 let remembered='file:presets/terrain-history.js';
 // The home page always starts with the main Terreno Musical visual.
 window.presetLibrary.load(window.PutsOnboarding?.active?'file:presets/see-sound.js':sharedPreset||remembered);
 sequence();
// Cut a clear window in the veil; the real canvas fills the viewport behind the UI.
 let maskFrame;function placeWindow(){cancelAnimationFrame(maskFrame);maskFrame=requestAnimationFrame(()=>{const rect=document.querySelector('.stage-shell').getBoundingClientRect(),style=document.documentElement.style;for(const [key,value]of Object.entries({left:rect.left,top:rect.top,width:rect.width,height:rect.height}))style.setProperty('--window-'+key,value+'px');});}
 const windowObserver=new ResizeObserver(placeWindow);for(const el of [document.querySelector('.stage-shell'),document.querySelector('.app-header'),document.querySelector('.music-player')])windowObserver.observe(el);
 window.addEventListener('resize',placeWindow);document.addEventListener('fullscreenchange',placeWindow);document.addEventListener('puts-language-change',placeWindow);placeWindow();
})();
