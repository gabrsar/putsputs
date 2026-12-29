// The inspector is another view of the live preset, never a second renderer.
globalThis.ControlStudio=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),root=$('control-studio');
 const {clamp,create:scaleFor}=ControlScale;
 const tr=(text,values)=>window.PutsI18n?.t(text,values)??text;
 // The toolbar survives language changes. Give the DOM translator its source
 // strings. Rebuilt fields need their localized labels immediately for search.
 let buildingToolbar=true;
 const caption=text=>buildingToolbar?text:tr(text);
 const unitLabel=unit=>unit?unit.replace(/\S.*$/,label=>tr(label)):'';
 const unitValue=(value,unit)=>fmt(value)+unitLabel(unit);
 const store=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true;}catch{return false;}};
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const node=(tag,cls='',text='')=>{
  const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=caption(text);return el;
 };
 const hint=(el,title,tip)=>{
  el.setAttribute('aria-label',caption(title));
  if(tip)el.dataset.choiceHint=tip;
  return el;
 };
 const button=(title,tip,fn,cls='')=>{
  const b=hint(node('button',cls,title),title,tip);
  b.type='button';b.onclick=fn;return b;
 };
 const pressed=(el,value)=>el.setAttribute('aria-pressed',String(!!value));
 const glyphs={
  undo:'M9 5 3 11l6 6M3 11h11q6 0 6 7',redo:'m15 5 6 6-6 6m6-6H10q-6 0-6 7',
  global:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20',
  basic:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M18 6 6 18',reset:'M3 4v6h6M4 9a9 9 0 1 1 1 9',
  mode:'M12 3 22 20H2Z M2 14 10 11 22 12 M10 11 22 16',
  palette:'M12 2C10 6 4 11 4 15a8 8 0 0 0 16 0c0-4-6-9-8-13ZM8 15q0 3 3 4',
  band:'M3 19V9m4 10V4m5 15V8m5 11V3m4 16v-7',
  response:'M2 13h5l3-9 4 16 3-10 2 3h3',
  normal:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  night:'M21 15A9 9 0 0 1 9 3 9 9 0 1 0 21 15ZM17 3v6M14 6h6',
  dark:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0v18M16 5v14m3-11v8',
  input:'M3 12h13m-5-5 5 5-5 5M16 3h5v18h-5',
  sound:'M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4',
  shader:'M12 2 22 8v9l-10 5-10-5V8Zm0 10 10-4M2 8l10 4v10',
  motion:'M21 12a9 9 0 1 1-9-9m0 0 4 3m-4-3 4-2M9 16l3-8 3 4 5-4',
  color:'M12 2A10 10 0 0 0 12 22q3 0 2-3t3-4q5 0 5-4A10 10 0 0 0 12 2ZM7 10h.5m3-4h.5m5 2h.5M7 15h.5',
  filter:'M3 5h5m4 0h9M3 12h11m4 0h3M3 19h3m4 0h11M8 3v4m10 3v4M6 17v4',
  vary:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm2 4h.7m4 4h.7m4 4h.7',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8-1',
  save:'M12 5v14M5 12h14',compare:'M12 3v18M8 6H3v12h5m8-12h5v12h-5',
  pencil:'m4 16 12-12 4 4L8 20l-5 1zM14 6l4 4'
 };
 function icon(key){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  p.setAttribute('d',glyphs[key]);svg.append(p);return svg;
 }
 function action(key,title,tip,fn,caption=false){
  const b=button(title,tip,fn,'cs-action');
  if(!caption)b.replaceChildren();
  b.prepend(icon(key));return b;
 }
 const toolbar=node('div','cs-toolbar'),bar=node('div','cs-header'),nav=node('nav','cs-navigation'),body=node('div','cs-body'),footer=node('div','cs-footer');
 const versions=node('div','cs-versions'),note=node('span','cs-note');
 note.setAttribute('role','status');
 const back=action('undo','Desfazer','Volta um gesto inteiro, incluindo as duas dimensões de um ponto.',()=>travel(undo,redo));
 const next=action('redo','Refazer','Recupera o último gesto desfeito.',()=>travel(redo,undo));
 back.setAttribute('aria-keyshortcuts','Control+Z Meta+Z');
 next.setAttribute('aria-keyshortcuts','Control+Shift+Z Meta+Shift+Z');
 const closePanel=()=>root.dispatchEvent(new Event('close-studio'));
 const close=action('close','Fechar ajustes','Deixa o palco inteiro visível.',closePanel);
 close.id='studio-close';close.dataset.closePanel='';
 const quickReset=$('preset-reset');
 function resetLook(fromStage){
  if(!look||comparing)return;
  change(()=>{
   api.reset(fromStage);
   if(look.milkdrop)look.values.milkAdjustments={};
   if(fromStage)for(const [id,value] of Object.entries(entryMotion)){
    if($(id).value!==value)dispatch($(id),value);
   }
  });
  announce('Visual restaurado');
 }
 function resetGlobal(){
  if(!look||comparing)return;
  isolate(false);
  change(()=>{
   api.resetStage();
   for(const id of [...inputIds,'render-quality']){
    const el=$(id);
    const value=el.options?([...el.options].find(option=>option.defaultSelected)||el.options[0]).value:el.defaultValue;
    if(el.value!==value)dispatch(el,value);
   }
   $('reduce-stage-motion').dispatchEvent(new Event('reset-motion'));
   bands().forEach((b,i)=>writeBand(i,b.defaultLow,b.defaultHigh,1,true));
   bandIndex=2;
  });
  announce('Ajustes globais restaurados');
 }
 const globalReset=action('reset','Restaurar ajustes globais','Restaura modo, cor e som para todos os visuais. Você pode desfazer.',resetGlobal);
 const reset=action('reset','Restaurar este visual','Restaura apenas a variante e os ajustes deste visual. Você pode desfazer.',()=>resetLook(false));
 globalReset.id='studio-reset-global';
 reset.id='studio-reset';
 for(const b of [globalReset,reset])b.append(node('span','','Restaurar'));
 quickReset.onclick=()=>{
  const focus=quickReset===document.activeElement;
  PresetSettings.closeChoices(true);
  resetLook(true);
  if(focus)$('settings-toggle').focus({preventScroll:true});
 };
 reset.setAttribute('aria-keyshortcuts','R');
 const intro=node('div','cs-intro'),heading=node('div','cs-heading');
 const title=node('h2','','Configurações avançadas');
 title.id='cs-title';
 title.prepend(icon('filter'));
 const basic=action('basic','Modo simples','Volta às variantes e cores sem perder seus ajustes.',null,true);
 basic.id='studio-basic';
 basic.setAttribute('aria-controls','quick-look model-picker quick-slots');
 heading.append(title,close);
 const welcome=node('section','cs-welcome');
 const welcomeActions=node('div','cs-welcome-actions');
 const welcomeKey='putsputs-controls-intro';
 let welcomeSeen=false;
 welcome.id='cs-welcome';
 welcome.setAttribute('aria-labelledby',title.id);
 const explore=button('Quero fuçar!','Mantém o painel aberto para você explorar os ajustes.',()=>{
  welcome.hidden=true;
  (nav.querySelector('[aria-pressed=true]')||close).focus({preventScroll:true});
 });
 explore.setAttribute('aria-describedby','cs-welcome-copy');
 const welcomeCopy=node('p','','Este painel é opcional, pra quem gosta de fuçar em cada detalhe. Se só quiser curtir, pode fechar.');
 welcomeCopy.id='cs-welcome-copy';
 welcomeActions.append(explore,button('Fechar','Fecha o painel e deixa o palco livre.',closePanel));
 welcome.append(welcomeCopy,welcomeActions);
 intro.append(heading,welcome);
 welcome.hidden=true;
 const vary=action('vary','Variar','Sorteia os valores desbloqueados desta aba. Desfaça para voltar.',randomize,true);
 vary.id='studio-vary';
 const varyKey=node('kbd','','⇧ R');varyKey.setAttribute('aria-hidden','true');vary.append(varyKey);
 bar.append(back,next,vary);
 toolbar.append(basic,bar);
 const saveVersion=action('save','Salvar','Guarda este visual e os ajustes globais no navegador.',saveSnapshot,true);
 const compare=action('compare','Comparar','Segure para comparar com a versão selecionada. Solte para voltar.',null,true);
 compare.classList.add('cs-compare');
 const versionBar=node('div','cs-line');
 const compact=matchMedia('(max-height:550px), (max-width:759px) and (max-height:800px)');
 let folded=compact.matches;
 const shelf=button('Versões','Mostra as miniaturas salvas para este visual. Escolha uma para restaurar seus ajustes.',()=>{
  folded=!folded;showShelf();
 },'cs-shelf');
 versions.id='cs-versions';shelf.setAttribute('aria-controls',versions.id);
 function showShelf(){
  versions.hidden=folded||!saved.length;
  shelf.disabled=!saved.length;
  shelf.setAttribute('aria-expanded',String(!versions.hidden));
  shelf.textContent=tr('Versões')+(saved.length?' · '+saved.length:'');
  if(!versions.hidden)versions.children[selected]?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 compact.addEventListener('change',()=>{folded=compact.matches;showShelf();});
 versionBar.append(shelf,note,compare,saveVersion);
 footer.append(versionBar,versions);
 root.append(intro,toolbar,nav,body,footer);
 function installResize(){
  const grip=node('div','cs-resize'),sheet=matchMedia('(max-width:759px)');
  grip.setAttribute('role','separator');grip.tabIndex=0;
  grip.setAttribute('aria-controls',root.id);
  hint(grip,'Redimensionar painel','Arraste a borda ou use as setas. Clique duas vezes para voltar ao tamanho inicial.');
  root.append(grip);
  const key=()=>sheet.matches?'putsputs-panel-height':'putsputs-panel-width';
  const reversed=()=>!sheet.matches&&getComputedStyle(root).direction==='rtl';
  const size=()=>sheet.matches?root.parentElement.offsetHeight:root.parentElement.offsetWidth;
  let preferred=read(key(),null),drag=null;
  function layout(){
   const phone=sheet.matches;
   const max=phone?Math.round(innerHeight*.9):Math.min(1150,innerWidth-414);
   const min=Math.min(max,phone?Math.min(380,Math.round(innerHeight*.6)):342);
   const value=Number.isFinite(preferred)?clamp(preferred,min,max):null;
   const style=document.body.style;
   style.setProperty(phone?'--inspector-height':'--inspector-width',value?value+'px':'');
   grip.setAttribute('aria-orientation',phone?'horizontal':'vertical');
   grip.setAttribute('aria-valuemin',min);grip.setAttribute('aria-valuemax',max);
   const actual=value??size();
   grip.setAttribute('aria-valuenow',actual);
   document.body.toggleAttribute('data-narrow-stage',!phone&&innerWidth-actual<665);
  }
  function resize(value){
   preferred=value;
   layout();
  }
  const saveSize=()=>store(key(),preferred===null?null:size());
  const point=e=>sheet.matches?-e.clientY:reversed()?-e.clientX:e.clientX;
  grip.onpointerdown=e=>{
   if(e.button||!e.isPrimary)return;
   e.preventDefault();
   drag={start:point(e),size:size()};
   grip.setPointerCapture(e.pointerId);
  };
  grip.onpointermove=e=>{
   if(drag&&grip.hasPointerCapture(e.pointerId))resize(drag.size+point(e)-drag.start);
  };
  grip.onlostpointercapture=()=>{drag=null;saveSize();};
  grip.ondblclick=()=>{resize(null);saveSize();};
  grip.onkeydown=e=>{
   const direction=sheet.matches?{ArrowUp:1,ArrowDown:-1}:{ArrowRight:1,ArrowLeft:-1};
   if(!direction[e.key]&&!['Home','End','Enter'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='Enter')resize(null);
   else if(e.key==='Home'||e.key==='End')resize(Number(grip.getAttribute(e.key==='Home'?'aria-valuemin':'aria-valuemax')));
   else resize(size()+(reversed()?-1:1)*direction[e.key]*(e.shiftKey?80:24));
   saveSize();
  };
  sheet.addEventListener('change',()=>{preferred=read(key(),null);layout();});
  window.addEventListener('resize',()=>{if(!root.hidden)layout();});
  return layout;
 }
 const resizePanel=installResize();
 buildingToolbar=false;

 let look,api,slug,open=false,tab,undo=[],redo=[],updaters=[],randoms=[],locked=new Set(),saved=[],selected=-1;
 let comparing=null,gesture=null,signal=null,engine=null,bandIndex=2,solo=null,lastPaint=0,plot=null,watchMilk=null;
 const globalPanels=['mode','palette','sound'],localPanels=['shader','motion','color','filter'];
 const panels=[...globalPanels,...localPanels];
 let scrolls={},soundView='band',testSignal=false;
 const locationKey=()=>tab==='sound'?tab+soundView:tab;
 const search=node('input','cs-search');
 search.type='search';search.autocomplete='off';
 const foldText=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function filterFields(reset=false){
  const query=foldText(search.value.trim());
  const items=body.querySelectorAll('[data-param],.cs-group[data-group],.cs-color-card,[data-axes]');
  // Keep the selector that reveals a matching field reachable in the results.
  const parents=new Set();
  if(query&&look){
   const selected={...look.values,model:look.options.value};
   for(const f of look.fields){
    const labels=[titleFor(f),f.colorGroup,f.folder,f.section,...(f.options||[])].filter(Boolean);
    if(!foldText([f.name,...labels,...labels.map(label=>tr(label))].join(' ')).includes(query))continue;
    const rule=PutsPerformance.conditionFor(slug,f.name);
    if(!rule||PutsPerformance.visible(slug,f.name,selected))continue;
    for(const key of Object.keys(rule))parents.add(['mask','model','models','without','exceptModel','requires'].includes(key)?'':key);
   }
  }
  let count=0;
  for(const el of items){
   const text=el.dataset.searchText??=foldText([el.dataset.param,el.dataset.group,el.dataset.axes,el.closest('[data-color]')?.dataset.color,
    ...Array.from(el.querySelectorAll('[data-param]'),b=>b.dataset.param),
    el.closest('[data-section]')?.dataset.section,el.closest('[data-section]')?.querySelector('summary strong')?.textContent,
    el.closest('[data-color]')?.querySelector('strong')?.textContent,el.querySelector('strong,h3')?.textContent,
    ...Array.from(el.querySelectorAll('[data-option]'),b=>b.textContent)].join(' '));
   const hit=!query||text.includes(query)||parents.has(el.dataset.group??el.dataset.param);
   el.classList.toggle('cs-no-match',!hit);
   if(hit&&!el.hidden)count++;
  }
  for(const el of body.children){
   if(el.matches('[data-param],.cs-group[data-group],.cs-color-card,[data-axes]'))continue;
   const match=el.querySelector('[data-param]:not(.cs-no-match),[data-group]:not(.cs-no-match),[data-color]:not(.cs-no-match),[data-axes]:not(.cs-no-match)');
   el.classList.toggle('cs-no-match',!!query&&!match);
   if(query&&match&&el.tagName==='DETAILS')el.open=true;
   const total=el.querySelector('summary .cs-count');
   if(total&&el.querySelector('[data-param]'))total.textContent=el.querySelectorAll('[data-param]:not([hidden]):not(.cs-no-match)').length;
  }
  body.classList.toggle('cs-searching',!!query);
  body.dataset.empty=query&&!count?tr('Nenhum ajuste encontrado'):'';
  vary.disabled=!randoms.some(canVary);
  if(reset)body.scrollTop=0;
 }
 search.oninput=()=>{if(showingChanges){showingChanges=false;quick.schedule();build();search.focus();}filterFields(true);};
 search.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();search.value='';filterFields(true);}};
 function navigate(key,view=soundView){
  showingChanges=false;quick.schedule();
  search.value='';
  finish();scrolls[locationKey()]=body.scrollTop;
  if(key!=='sound')testSignal=false;
  tab=key;soundView=view;store(scopeKey()+':tab',tab);
  build(true);
 }
 const inputIds=['visual-brightness','visual-speed','gain','smooth','amplitude-scale','amplitude-curve','band-layout','band-ceiling'];
 const globalIds=['stage-palette','stage-tint','stage-lighting','stage-tempo',...inputIds,'reduce-stage-motion','render-quality'];
 const bands=()=>Object.values(engine?.groups||{});
 const scopeKey=()=> 'puts-controls-v1:'+look.key;
 const controlsValue=el=>el.type==='checkbox'?el.checked:el.value;
 function dispatch(el,value,commit=true){
  if(el.type==='checkbox')el.checked=!!value;
  else el.value=value;
  el.dispatchEvent(new Event('input',{bubbles:true}));
  if(commit)el.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function snapshot(){
  return {...api.capture(),milk:{...look.values.milkAdjustments},globals:Object.fromEntries(globalIds.map(id=>[id,controlsValue($(id))])),
   followSystemMotion:$('reduce-stage-motion').hasAttribute('data-follow-system'),
   bands:bands().map(b=>[b.low,b.high,b.gain,b.enabled]),bandIndex};
 }
 // Only export the settings of the current look, never the saved library or history.
 function feedbackSettings(){
  if(!api)return;
  const {model,values,journey,milk,globals,bands,stage}=snapshot();
  const controls={...globals,'render-quality':$('render-quality').value,fft:$('fft').value};
  const {style,levels,ditherPattern,ditherCount}=stage;
  return {model,parameters:values,journey,milk,controls,bands,stage:{style,levels,ditherPattern,ditherCount}};
 }
 function apply(data,persist=true){
  if(!data)return;
  api.restore(data,persist);
  if(look.milkdrop){
   const values=look.values.milkAdjustments??={};
   for(const k of Object.keys(values))delete values[k];
   Object.assign(values,MilkDrop.normalizeControls(data.milk));
  }
  for(const [id,value] of Object.entries(data.globals)){
   if(!globalIds.includes(id))continue;
   if(persist&&id==='reduce-stage-motion'&&data.followSystemMotion!=null){
    if(data.followSystemMotion)$(id).dispatchEvent(new Event('reset-motion'));
    else dispatch($(id),value);
    continue;
   }
   if(controlsValue($(id))===value)continue;
   dispatch($(id),value,persist||id==='band-layout'||id==='band-ceiling');
  }
  bandIndex=data.bandIndex??0;
  data.bands?.forEach((row,i)=>{if(bands()[i])writeBand(i,...row);});
  if(persist){persistMilk();syncReset();}
 }
 function begin(){
  if(!gesture&&!comparing)gesture=snapshot();
 }
 function finish(redraw=false){
  if(!gesture)return;
  const before=gesture;gesture=null;
  if(JSON.stringify(before)!==JSON.stringify(snapshot())){
   undo.push(before);if(undo.length>100)undo.shift();
   if(before.globals['stage-tempo']!==$('stage-tempo').value)$('stage-tempo').dispatchEvent(new Event('change',{bubbles:true}));
   redo=[];api.persist();persistMilk();
   // A slider can reveal another control in this tab. Rebuild on release,
   // never while dragging or typing in the input.
   if(slug==='shader-saturn'&&(tab==='filter'||tab==='shader'))redraw||=!!before.values.iceDust!==!!look.values.iceDust;
   if(slug==='analog-rhythm'&&(tab==='motion'||tab==='shader'))redraw||=!!before.values.activity!==!!look.values.activity;
   const when=globalThis.PutsPerformance?.profileFor(look.key)?.when;
   if(when)redraw||=Object.values(when).some(rule=>Object.keys(rule).some(k=>before.values[k]!==look.fieldValue(k)));
  }
  syncReset();
  redraw?build():sync();
 }
 function cancel(){
  if(!gesture)return;
  const prior=gesture;gesture=null;apply(prior);build();
 }
 function change(fn,redraw=true){if(comparing)return;begin();fn();finish(redraw);}
 function chooseVariant(button){
  if(!open||!look){button.click();return;}
  if(!gesture)change(()=>button.click());
 }
 function setStageControl(el,value){
  if(open&&look)change(()=>dispatch(el,value),false);
  else dispatch(el,value);
 }
 function travel(from,to){
  if(!from.length||comparing)return;
  to.push(snapshot());apply(from.pop());build();
 }
 function shortcuts(e){
  if(!open||!look||e.defaultPrevented||e.isComposing||e.target.closest('.ace_editor,dialog,#source-panel'))return;
  if(e.key==='Escape'&&root.contains(e.target)&&e.target.matches('input[type=text]')){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.target.matches('.cs-input'))cancel();
   else e.target.value=e.target.defaultValue;
   e.target.blur();return;
  }
  if(e.target.closest('input:not([type=range]),textarea,select,[contenteditable]'))return;
  if(e.key==='Escape'&&gesture){e.preventDefault();e.stopImmediatePropagation();cancel();return;}
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='z'){
   e.preventDefault();e.stopImmediatePropagation();e.shiftKey?travel(redo,undo):travel(undo,redo);
  }
 }
 document.addEventListener('keydown',shortcuts,true);
 root.addEventListener('keydown',e=>{
  if(!e.target.matches('button,summary')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^Arrow|^Digit/.test(e.code))e.stopPropagation();
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  const group=e.target.closest('.cs-nav,.cs-grid,.cs-picks,.cs-segments');
  if(!group)return;
  e.preventDefault();
  const items=[...group.querySelectorAll('button:enabled')];
  const delta=(e.key==='ArrowRight'?1:-1)*(getComputedStyle(group).direction==='rtl'?-1:1);
  const next=items[(items.indexOf(e.target)+delta+items.length)%items.length];
  next?.focus();if(group.matches('.cs-nav,.cs-segments'))next?.click();
 });
 function announce(text){note.textContent=tr(text);clearTimeout(announce.timer);announce.timer=setTimeout(()=>note.textContent='',2200);}
 function saveSnapshot(){
  if(!look||comparing)return;
  const item={name:'V'+String(saved.length+1).padStart(2,'0'),data:snapshot()};
  const key=scopeKey(),list=saved;
  saved.push(item);
  if(!store(key,saved)){saved.pop();announce('Sem espaço');return;}
  selected=saved.length-1;drawVersions();
  const caption=saveVersion.lastChild;
  caption.textContent=tr('Salva');clearTimeout(saveSnapshot.timer);
  saveSnapshot.timer=setTimeout(()=>caption.textContent=tr('Salvar'),1400);
  // Direct WebGL canvases must be copied during the presentation frame.
  pendingShot={item,key,list};
 }
 let pendingShot=null;
 function afterFrame(source){
  if(!pendingShot||!source?.width)return;
  const {item,key,list}=pendingShot;pendingShot=null;
  try{
   const c=node('canvas');c.width=144;c.height=82;
   const factor=Math.max(c.width/source.width,c.height/source.height);
   c.getContext('2d').drawImage(source,(144-source.width*factor)/2,(82-source.height*factor)/2,source.width*factor,source.height*factor);
   item.thumb=c.toDataURL('image/webp',.72);
   if(!store(key,list))delete item.thumb;
   if(list===saved)drawVersions();
  }catch{ /* A protected source can still have a settings snapshot. */ }
 }
 function drawVersions(){
  versions.replaceChildren();
  saved.forEach((v,i)=>{
   const cell=node('div','cs-shot');
   const b=button('','Restaura esta versão, incluindo os ajustes globais. Desfazer recupera o estado anterior.',()=>{
    change(()=>{apply(v.data);selected=i;});drawVersions();
   });
   b.dataset.i18nIgnore='';
   b.textContent=v.name;b.setAttribute('aria-label',v.name);
   if(v.thumb?.startsWith('data:image/webp;base64,')){
    const img=node('img');img.src=v.thumb;img.alt='';b.prepend(img);
   }
   pressed(b,i===selected);cell.append(b);
   const rename=action('pencil','Renomear','Escolha um nome para esta versão.',()=>{
    const field=node('input');field.type='text';field.defaultValue=v.name;field.maxLength=32;
    field.setAttribute('aria-label',tr('Nome da versão'));
    field.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')field.blur();if(e.key==='Escape'){field.value=v.name;field.blur();}};
    field.onblur=()=>{const old=v.name;v.name=field.value.trim()||old;if(!store(scopeKey(),saved))v.name=old;drawVersions();};
    cell.replaceChildren(field);field.focus();field.select();
   });
   cell.append(rename);versions.append(cell);
  });
  compare.disabled=!saved.length;
  hint(compare,'Comparar',saved.length?tr('Segure para ver {name}. Solte para voltar aos seus ajustes.',{name:saved[selected].name}):'Salve a primeira versão para poder comparar.');
  showShelf();
 }
 function preview(on){
  if(on&&saved[selected]&&!comparing&&!gesture){
   comparing=snapshot();apply(saved[selected].data,false);pressed(compare,true);
   shelf.textContent=saved[selected].name;
  }
  if(!on&&comparing){const prior=comparing;comparing=null;apply(prior,false);pressed(compare,false);showShelf();}
 }
 function hold(b,fn){
  b.onpointerdown=e=>{
   if(e.button||!e.isPrimary)return;
   if(root.contains(document.activeElement)&&document.activeElement.matches('input'))document.activeElement.blur();
   b.setPointerCapture(e.pointerId);fn(true);
  };
  b.onlostpointercapture=b.onpointerup=b.onblur=()=>fn(false);
  b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fn(true);}};
  b.onkeyup=e=>{if(e.key===' '||e.key==='Enter')fn(false);};
 }
 hold(compare,preview);
 let releaseCue;
 window.addEventListener('blur',()=>{releaseCue?.();preview(false);isolate(false);});
 function persistMilk(){if(look.milkdrop)store(scopeKey()+':milk',look.values.milkAdjustments||{});}
 let entryMotion;
 function syncReset(){
  if(!look||comparing)return;
  const dirty=api.modified()||Object.keys(look.values.milkAdjustments??{}).length||
   Object.entries(entryMotion).some(([id,value])=>$(id).value!==value);
  quickReset.hidden=!dirty;
  quick.schedule();
 }
 for(const id of ['visual-speed','visual-brightness','stage-lighting','stage-palette','stage-tint','stage-tempo']){
  $(id).addEventListener('change',()=>queueMicrotask(syncReset));
 }
 function attach(nextLook){
  releaseCue?.();
  preview(false);isolate(false);gesture=null;pendingShot=null;testSignal=false;
  search.value='';
  look=nextLook;api=look.controls;slug=api.slug;
  entryMotion={'visual-speed':$('visual-speed').value,'visual-brightness':$('visual-brightness').value};
  if(look.milkdrop)look.values.milkAdjustments=MilkDrop.normalizeControls(read(scopeKey()+':milk',{}));
  showingChanges=false;milkReady=false;quick.attach(look);
  syncReset();
  undo=[];redo=[];locked=new Set();scrolls={};soundView='band';tab=read(scopeKey()+':tab','shader');
  if(!panels.includes(tab))tab='shader';
  saved=read(scopeKey(),[]);selected=saved.length-1;
  if(open){drawVersions();build(true);}
 }
 function show(value,changes=false){
  showingChanges=false;quick.close();quick.schedule();
  if(!value)releaseCue?.();
  if(value)resizePanel();
  if(!value){welcome.hidden=true;document.body.removeAttribute('data-narrow-stage');}
  else if(!open){
   welcome.hidden=changes||welcomeSeen||read(welcomeKey,false);
   if(!welcome.hidden){
    welcomeSeen=true;
    store(welcomeKey,true);
   }
  }
  open=value;
  if(!open){testSignal=false;preview(false);isolate(false);finish();scrolls[locationKey()]=body.scrollTop;plot=null;motionMeters=[];clearTimeout(watchMilk);body.replaceChildren();return;}
  if(look){drawVersions();build(true);}
 }
 function sync(){
  if(!open)return;
  back.disabled=!undo.length;next.disabled=!redo.length;
  for(const update of updaters)update();
  vary.disabled=!randoms.some(canVary);
 }
 function canVary(r){return !r.box.closest('.cs-no-match')&&!r.box.hidden&&!locked.has(r.name)&&!r.box.closest('details:not([open])');}
 function randomize(){
  change(()=>{
   for(const entry of randoms)if(canVary(entry))entry.apply();
  });
 }
 function section(title,tip){
  const wrap=node('section','cs-group');
  if(title){const heading=node('h3','',title);if(tip)hint(heading,title,tip);wrap.append(heading);}
  body.append(wrap);return wrap;
 }
 function choices(title,items,current,write,tip,cls=''){
  const wrap=section(title,tip),grid=node('div','cs-grid '+cls);
  if(!cls&&(items.length===4||items.some(i=>i.label.split(/\s+/).some(s=>s.length>12))))grid.classList.add('cs-wide');
  for(const item of items){
   const {label,value}=item;
   const b=button(label,item.tip||tip||label,()=>change(()=>write(value)));
   if(item.source){
    api.bindEffectPreview(item.source,b);
    b.dataset.choiceKey=item.source.dataset.choiceKey||item.source.parentElement?.dataset.choiceKey||'';
   }
   const keys=item.keys??item.source?.getAttribute('aria-keyshortcuts');
   if(keys)b.setAttribute('aria-keyshortcuts',keys);
   b.dataset.option=String(value);
   if(item.image){const img=node('img');img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>img.remove();img.src=item.image;b.prepend(img);}
   if(item.color){const swatch=node('span','cs-swatch');swatch.style.background=item.color;b.prepend(swatch);}
   const symbol=item.icon||(!item.image&&!item.color&&api.modelIcon(label));
   if(symbol){
    if(item.source?.parentElement?.hasAttribute('data-icon-only')){
     grid.classList.add('cs-icons');
     b.textContent='';
    }
    b.prepend(symbol.cloneNode(true));
   }
   b.disabled=!!item.disabled;grid.append(b);
   updaters.push(()=>pressed(b,item.isOn?item.isOn():current()===value));
  }
  // A horizontal sweep makes a single undo entry. Pointer capture keeps
  // the gesture alive across gaps. Native clicks remain available to keys.
  if(items.length>1&&!items.some(item=>item.source?.parentElement?.hasAttribute('data-multiple'))){
   let pointer,last;
   function pick(e){
    const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('button[data-option]');
    if(!b||b.parentNode!==grid||b.disabled||b===last)return;
    const item=items[Array.prototype.indexOf.call(grid.children,b)];
    last=b;
    if(item.isOn?item.isOn():current()===item.value)return;
    write(item.value);sync();
   }
   grid.classList.add('cs-sweep');
   grid.onpointerdown=e=>{
    if(e.button||pointer!=null||comparing||!e.target.closest('button:enabled'))return;
    e.preventDefault();pointer=e.pointerId;last=null;grid.setPointerCapture(pointer);
    begin();pick(e);
   };
   grid.onpointermove=e=>{if(e.pointerId===pointer&&gesture)pick(e);};
   grid.onpointercancel=e=>{if(pointer===e.pointerId){pointer=null;cancel();}};
   grid.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;finish(true);}};
  }
  wrap.append(grid);return wrap;
 }
 function selectControl(title,el,tip,extras=()=>({})){
  const items=[...el.options].filter(o=>!o.disabled&&o.value!=='').map(o=>({label:o.text,value:o.value,...extras(o.value)}));
  if(items.length)choices(title,items,()=>el.value,v=>dispatch(el,v),tip).dataset.group=el.id;
 }
 function dragSurface(canvas,move){
  let pointer;
  canvas.onpointerdown=e=>{
   if(e.button||pointer!=null)return;
   pointer=e.pointerId;canvas.setPointerCapture(pointer);begin();update(e,true);
  };
  function update(e,initial){
   if(!gesture)return;
   const r=canvas.getBoundingClientRect();
   move(clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height),initial);sync();
  }
  canvas.onpointermove=e=>{if(e.pointerId===pointer)update(e,false);};
  canvas.onlostpointercapture=()=>{pointer=null;finish();};
  canvas.onpointercancel=()=>{pointer=null;cancel();};
 }
 const fmt=v=>{
  const value=String(+v.toPrecision(9));
  return ['pt-BR','es'].includes(window.PutsI18n?.language??'pt-BR')?value.replace('.',','):value;
 };
 // Favor familiar cutoffs around the selected band, including its original edge.
 function frequencyPicks(min,max,center){
  const cutoffs=[20,30,40,50,60,80,100,120,160,200,250,320,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000,20000];
  return [center,...cutoffs.filter(v=>v>=min&&v<=max&&v!==center)
   .sort((a,b)=>Math.abs(Math.log(a/center))-Math.abs(Math.log(b/center))).slice(0,4)];
 }
 const axisEditors=new WeakMap();
 // Reuse the two numeric editors, including their active equation modes and
 // scales. Editing X alone never changes Y. The pad writes both in one gesture.
 function mountAxisPads(){
  const boxes=new Map([...body.querySelectorAll('[data-param]')].map(b=>[b.dataset.param,b]));
  for(const [key,box] of boxes){
   const second=SceneControls.partner(key);
   if(!second)continue;
   const other=boxes.get(second),x=axisEditors.get(box),y=axisEditors.get(other);
   if(!x||!y)continue;
   const title=tr(x.label)+' · '+tr(y.label);
   const row=node('div','cs-axes'),caption=node('strong','',title);
   row.dataset.axes=key+' '+second+' '+title;
   const pad=hint(node('div','cs-xy-pad'),title,'Arraste para ajustar os dois eixos. Edite cada número para precisão.');
   const point=node('i');pad.append(point);row.append(caption,pad);box.before(row);
   dragSurface(pad,(u,v)=>{x.set(u);y.set(1-v);});
   updaters.push(()=>{
    row.hidden=box.hidden||other.hidden;
    point.style.left=x.position()*100+'%';point.style.top=(1-y.position())*100+'%';
   });
  }
 }
 function numeric(f,get,write,tip,group=body){
  const {name,label,step,min,max}=f,unit=unitLabel(f.unit);
  const rotary=f.rotary;
  f=globalThis.SceneControls?.range(slug,f)??f;
  let scale=scaleFor(f);
  const display=v=>f.computed?.()?fmt(+v.toFixed(4)):fmt(v);
  const box=node('div','cs-number'),head=node('div','cs-line');
  if(!f.child){
   box.dataset.param=name;
   axisEditors.set(box,{label,position:()=>scale.position(get()),set:u=>write(scale.value(u))});
  }
  const title=hint(node('strong','',label),label,tip);
  const text=hint(node('input','cs-input'),label,tip);text.type='text';text.inputMode='decimal';text.autocomplete='off';
  const entry=node('label','cs-value');entry.append(text,node('span','',unit),icon('pencil'));
  const osc=!f.child&&look.modulator?.accepts(name)?look.modulator:null;
  const initial=()=>f.defaultForSelection?.()??(look.fields.some(field=>field.name===name)?look.fieldDefaults()[name]??f.value:f.value);
  const reset=action('reset',tr('Restaurar {label}',{label:tr(label)}),'',()=>change(()=>{
   write(scale.normalize(initial()));
   if(osc)osc.set(name,osc.defaults()[name]);
  },false));
  const lock=action('unlock',tr('Bloquear {label}',{label:tr(label)}),'Protege este valor ao usar Variar.',()=>{
   if(locked.has(name))locked.delete(name);else locked.add(name);
   sync();
  });
  const zone=node('span','cs-zone');zone.setAttribute('aria-live','polite');
  head.append(title,zone);
  if(!f.child)head.append(lock);
  head.append(reset,entry);
  const track=node('div','cs-track'),rail=hint(node('input'),label,tip);
  if(name==='visual-speed')rail.setAttribute('aria-keyshortcuts','- +');
  Object.assign(rail,{type:'range',min:0,max:10000,step:1,dir:'ltr'});
  const rule=node('div','cs-ticks');rule.classList.toggle('cs-signed',min<0&&scale.open);
  rule.classList.toggle('cs-bounded',!scale.open);
  track.append(rule,rail);
  if(rotary){
   box.classList.add('cs-rotary');
   track.classList.add('cs-dial');
   track.append(node('span','cs-needle'));
  }
  const picks=node('div','cs-picks');
  let suggestions=[],limits;
  function updateScale(){
   const bounds=f.limits?.(),key=bounds?[...bounds,initial()].join('/'):'fixed';
   if(limits===key)return;
   limits=key;
   if(bounds){
    const [min,max]=bounds;
    const value=clamp(initial(),min,max);
    scale=scaleFor({...f,min,max,value,rail:undefined,suggested:undefined,suggestions:frequencyPicks(min,max,value)});
   }
   picks.replaceChildren();
   for(const mark of track.querySelectorAll('i'))mark.remove();
   suggestions=(f.child?[]:scale.picks).map(v=>{
    const b=button(fmt(v)+unit,tip,()=>change(()=>write(v),false));
    b.dir='ltr';picks.append(b);
    const mark=node('i');mark.style.left=scale.position(v)*100+'%';track.append(mark);
    return [b,v];
   });
   const recommended=f.suggested??f.yolo??f;
   const [lo,hi]=bounds??[recommended.min,recommended.max];
   if(f.suggested&&!f.rotary){
    rule.style.background='linear-gradient(90deg,#ffbb74 0%,#77e3d5 '+(scale.position(lo)*100)+'%,var(--cs-accent) '+(scale.position(lo)*100)+'% '+(scale.position(hi)*100)+'%,#77e3d5 '+(scale.position(hi)*100)+'%,#ffbb74 100%)';
   }
   const range=tr(scale.open?'Faixa sugerida de {min} a {max}.':'De {min} a {max}.',{min:fmt(lo)+unit,max:fmt(hi)+unit});
   const limit=f.yolo?tr('Limites de {min} a {max}.',{min:fmt(min)+unit,max:fmt(max)+unit}):'';
   rail.dataset.choiceHint=[tr(tip),range,tr(f.reason),limit,tr('Segure Shift para ajuste fino.')].filter(Boolean).join(' ');
   text.dataset.choiceHint=rail.dataset.choiceHint;
  }
  function update(){
   const v=get();if(!Number.isFinite(v))return;
   updateScale();scale.include?.(v);
   if(document.activeElement!==text)text.value=display(v);
   text.style.width=clamp(text.value.length+1,4,11)+'ch';
   rail.value=Math.round(scale.position(v)*10000);
   rule.style.setProperty('--pos',rail.value/100+'%');
   if(rotary)track.style.setProperty('--angle',v+'deg');
   rail.setAttribute('aria-valuetext',display(v)+unit);
   const z=scale.zone(v),message=z===2?'YOLO':z===1?tr('Aceitável'):'';
   if(message!==zone.textContent)zone.textContent=message;
   box.dataset.zone=z;reset.disabled=v===scale.normalize(initial())&&(!osc||osc.matchesField(name));
   if(!name.startsWith('milk:'))reset.dataset.choiceHint=tr('Volta a {value} sem alterar os demais controles.',{value:fmt(scale.normalize(initial()))+unit});
   const held=locked.has(name);
   if(lock.getAttribute('aria-pressed')!==String(held)){pressed(lock,held);lock.replaceChildren(icon(held?'lock':'unlock'));}
   for(const [b,pick] of suggestions)pressed(b,Math.abs(pick-v)<1e-8);
  }
  updaters.push(update);
  if(!f.child)randoms.push({name,box,apply:()=>{
   const recommended=f.suggested;
   let value=recommended?scale.normalize(+(recommended.min+Math.random()*(recommended.max-recommended.min)).toPrecision(5)):
    scale.value((min<0?.15:.1)+Math.random()*.65);
   const other=name==='spin'?'charge':name==='charge'?'spin':null;
   if(other&&slug==='relativistic-odyssey'&&locked.has(other))value=api.limitPartner(look.fieldValue(other),value);
   write(value);
  }});
  function send(v){const safe=scale.normalize(v);if(safe==null)return;begin();write(safe);sync();}
  const parse=()=>text.value.trim()?Number(text.value.trim().replace(',','.')):NaN;
  text.onfocus=()=>text.select();
  text.oninput=()=>{
   const v=parse(),safe=scale.normalize(v);
   text.setAttribute('aria-invalid',String(safe==null));
   if(safe!=null)send(safe);
  };
  text.onblur=()=>{
   const v=parse(),safe=scale.normalize(v);
   text.removeAttribute('aria-invalid');
   if(safe==null&&text.isConnected){
    text.value=display(get());announce('Valor inválido');cancel();return;
   }
   if(gesture&&v!==safe)announce(tr('Aplicado {value}',{value:fmt(safe)+unit})+(f.reason?' · '+tr(f.reason):''));
   finish();text.value=display(get());
  };
  text.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='Escape'){cancel();text.blur();}
   if(e.key==='Enter')text.blur();
   if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();send(+(get()+(e.key==='ArrowUp'?step:-step)*(e.shiftKey&&!(f.integer??(step===1))?.1:1)).toPrecision(11));text.value=fmt(get());}
  };
  let pointer,start,origin,edge=0,repeat;
  function edgeDrag(dir){
   if(dir===edge)return;
   clearTimeout(repeat);edge=dir;
   if(!edge)return;
   const advance=()=>{
    if(pointer==null||!gesture||!rail.isConnected||!edge)return;
    const v=scale.expand?.(edge);
    if(v==null)return;
    send(v);repeat=setTimeout(advance,90);
   };
   repeat=setTimeout(advance,400);
  }
  function slide(e){
   const r=rail.getBoundingClientRect(),x=(e.clientX-r.left-6)/(r.width-12);
   if(rotary){
    const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    if(Math.hypot(dx,dy)<4)return;
    const angle=Math.atan2(dx,-dy)*180/Math.PI;
    const tick=e.shiftKey?1:step;
    const degrees=min===0&&angle<0?angle+360:angle;
    return send(Math.round(degrees/tick)*tick);
   }
   let pos=e.shiftKey?start+(x-origin)*.1:x;
   edgeDrag(pos>=1&&f.openMax?1:pos<=0&&f.openMin?-1:0);
   if(!e.shiftKey&&pos>0&&pos<1){
    const snap=scale.picks.find(p=>Math.abs(scale.position(p)-pos)<.007);
    if(snap!=null)return send(snap);
   }
   send(scale.value(pos,e.shiftKey));
  }
  rail.onpointerdown=e=>{
   if(e.button||pointer!=null||comparing)return;
   e.preventDefault();rail.focus({preventScroll:true});
   pointer=e.pointerId;rail.setPointerCapture(pointer);
   const r=rail.getBoundingClientRect();origin=(e.clientX-r.left-6)/(r.width-12);
   start=scale.position(get());
   begin();
   if(rotary||Math.abs(origin-start)>.008||origin<=0||origin>=1)slide(e);
  };
  rail.onpointermove=e=>{if(pointer===e.pointerId&&gesture)slide(e);};
  rail.onpointercancel=()=>{pointer=null;edgeDrag(0);if(gesture)cancel();else update();};
  rail.onlostpointercapture=()=>{pointer=null;edgeDrag(0);finish();};
  rail.oninput=()=>{if(pointer==null)send(scale.value(+rail.value/10000));else update();};
  rail.onchange=()=>{if(pointer==null)finish();};
  rail.onkeydown=e=>{
   if(!e.key.startsWith('Arrow'))return;
   e.preventDefault();e.stopPropagation();
   let next=get()+(/Up|Right/.test(e.key)?step:-step)*(e.shiftKey&&!(f.integer??(step===1))?.1:1);
   if(rotary&&(next>max||next<min))next+=next<min?360:-360;
   send(+next.toPrecision(10));finish();
  };
  box.append(head,track);
  if(!f.child)box.append(picks);
  if(osc)motionControl(f,box);
  group.append(box);
  return box;
 }
 // Show the authored base on the slider, and the current sample beside
 // the waveform. Build the extra controls only when they are needed.
 let motionMeters=[],meterTime=0;
 function motionControl(f,box){
  const osc=look.modulator,{name,label}=f;
  const row=node('div','cs-motion-row'),select=hint(node('select','cs-motion-mode'),tr('Movimento de {label}',{label:tr(label)}),
   'O controle principal define a base. Escolha uma onda ou use iTime para avançar continuamente.');
  for(const [value,caption] of Object.entries({fixed:'Fixo',...PresetDetails.motionModes})){
   const option=node('option','',caption);option.value=value;select.append(option);
  }
  const live=node('span','cs-motion-live'),panel=node('div','cs-motion-panel');
  const help=node('small');
  const source=node('label');source.append(node('span','','Movimento'),select);
  row.append(source,live);box.append(row,panel);
  const get=()=>osc.read()[name];
  const range=(f.suggested??f).max-(f.suggested??f).min;
  const amplitude=f.rotary?45:f.step===1?Math.max(1,Math.round(range/8)):
   +Math.min(range/4,Math.max(f.step,Math.abs(f.factoryValue??f.value)/2)).toPrecision(3);
  const base={amplitude,period:4,phase:0};
  let previous,built=false;
  select.onchange=()=>change(()=>{
   const mode=select.value;
   const next=previous??(mode==='iTime'?{...base,amplitude:1,period:1}:base);
   osc.set(name,mode==='fixed'?null:{...next,mode});
  },false);
  function buildMotion(){
   built=true;
   const extent=Math.max(range/2,amplitude*2);
   const inputs=[
    {key:'amplitude',label:'Amplitude',unit:f.unit,min:-1e7,max:1e7,step:Math.min(.01,f.step),yolo:{min:-extent,max:extent}},
    {key:'period',label:'Período',unit:' s',min:.05,max:100000,step:.01,yolo:{min:.05,max:12}},
    {key:'phase',label:'Fase',unit:'°',min:-180,max:180,step:1,rotary:true}
   ];
   for(const item of inputs){
    const key=item.key;
    const field={...item,name:name+'-'+key,child:true,section:f.section||'motion',bounded:true,value:base[key]};
    const child=numeric(field,()=>get()?.[key]??base[key],v=>{
     if(get())osc.set(name,{...get(),[key]:v});
    },tr(item.label)+' · '+tr(label),panel);
    child.dataset.motion=key;
   }
   panel.append(help);
   motionMeters.push(()=>{
    if(panel.hidden||box.closest('details:not([open])'))return;
    const text='→ '+unitValue(+osc.value(name).toFixed(5),f.unit);
    if(live.textContent!==text)live.textContent=text;
   });
  }
  updaters.push(()=>{
   const m=get();
   select.value=m?.mode??'fixed';
   panel.hidden=live.hidden=!m;
   row.classList.toggle('is-active',!!m);
   if(!m)return;
   previous=m;
   if(!built)buildMotion();
   live.textContent='→ '+unitValue(+osc.value(name).toFixed(5),f.unit);
   const grid=name==='terrainRate'||name==='terrainBands';
   help.textContent=tr(m.mode==='iTime'?'iTime soma a amplitude à base a cada período, sem repetir.':'O valor oscila em torno da base. O período define a duração de uma volta.')+(grid?' '+tr('A grade do terreno é atualizada a até 10 Hz.'):'');
  });
 }
 const shortNames={cintilancia:'Cintilação',dobra:'Dobra',orbita:'Órbita',iridescencia:'Iridescência',foco:'Foco',desfoque:'Desfoque',torcao:'Torção',Memoria:'Memória',escala:'Escala',tensao:'Tensão',Ampliacao:'Ampliação',Sintonia:'Sintonia',Duracao:'Duração do plano'};
 const fieldName=f=>f.name.replace(/^uniform:/,'');
 const titleFor=f=>shortNames[fieldName(f)]||(f.label===fieldName(f)?f.label.replace(/([a-z])([A-Z])/g,'$1 $2'):f.label).replace(/^./,x=>x.toUpperCase());
 const description=f=>f.simulationHint||f.hint||window.PutsFieldHint?.(slug,fieldName(f))||tr('Parâmetro do autor')+' · '+fieldName(f);
 const saturn=()=>slug==='shader-saturn';
 function category(name){
  const key=name.replace(/^uniform:/,'');
  if(slug==='relativistic-odyssey'){
   if(['vignette','astigmatism','opticalFilter','glass','integration','history','ring','projectionLevel'].includes(key))return 'filter';
   if(['shake','echo','plasmaResponse','syncEcho','diskMusic'].includes(key))return 'sound';
   if(['flightPath','shotDuration','cinematic','planets','ship','fov','hudLight','hudMode','gForce','alertPulse','dilation','waves','mountains','oceanDistance'].includes(key))return 'motion';
   if(['heat','transparency','illumination','adaptation','jetLight'].includes(key))return 'color';
   if(key==='diskPalette')return 'color';
   if(['visor','cockpit'].includes(key))return 'motion';
  }
  if(saturn()){
   if(/^(iceDust|iceFog|density|fragments|rockDetail|cameraShield)$/.test(key))return 'filter';
   if(/^(lensZoom|craftCamera|visor|headlight|units|vehicle|ship|saturnRaw|saturnNotes|warp|targets|flightStyle|motion)$/.test(key))return 'motion';
   if(/^(lighting|aurora|hue|light|saturation)$/.test(key))return 'color';
   if(key==='reactivity')return 'sound';
   return 'shader';
  }
  if(key==='reactivity')return 'sound';
  if(/^(light|hue|saturation|prisma|iridescencia|colorDrift|tubeColor|palette|cor|colors|paleta|tint|matiz|lighting)$/i.test(key))return 'color';
  if(/^(foco|desfoque|bloom|focus|focalPlane|focusDistance|tubeFocus|tubeFocusDistance|tubeAperture|tubeMesh|tubeInkSpread|mesh|inkSpread|blur|grain|glow|exposure|trail|retention|tubeFX|tubeRim|tubeGain|tubeBoost|tubeSDR|tubeBacklight|tubeHDR|quality|resolution|adaptive|supersample|samples|lighting)$/i.test(key))return 'filter';
  if(/^(motion|still|duration|Duracao|speed|delay|transition|flight|holdEnd|fallDuration|shotDuration|camera|tubeCamera|analogInspect|tubeInspect|tubeShot|tubeRoute|tubeMagnify|tubeZoom|pan|panRange|activity|pace|stitchSpeed|drift|growth|mutation|propagation)$/i.test(key))return 'motion';
  return 'shader';
 }
 // Keep the full visual together on Shader, with the usual filtered
 // shortcuts on the other tabs. Remember expansions during undo and reset.
 const sectionsOpen=new Map();
 let updateSections;
 function sectionActions(){
  const actions=node('div','cs-section-actions');
  function toggleAll(open){
   for(const group of body.querySelectorAll('.cs-visual-section')){
    group.open=open;
    sectionsOpen.set(slug+'/'+tab+'/'+group.dataset.section,open);
   }
   sync();
  }
  const expand=button('Expandir tudo','Abre todos os grupos desta aba.',()=>toggleAll(true));
  const collapse=button('Recolher tudo','Fecha todos os grupos desta aba.',()=>toggleAll(false));
  actions.append(expand,collapse);body.append(actions);
  function update(){
   expand.disabled=!body.querySelector('.cs-visual-section:not([open])');
   collapse.disabled=!body.querySelector('.cs-visual-section[open]');
  }
  updaters.push(update);
  return update;
 }

 function visualSection(title,expanded=title!=='Padrões'){
  const key=slug+'/'+tab+'/'+title;
  const wrap=node('details','cs-visual-section');
  wrap.dataset.section=title;
  wrap.open=sectionsOpen.get(key)??expanded;
  const label=node('summary'),marker=node('i'),caption=node('strong','',title);
  const count=node('span','cs-count');
  label.append(marker,caption,count);
  const content=node('div','cs-section-fields');
  wrap.append(label,content);body.append(wrap);
  wrap.ontoggle=()=>{
   if(!wrap.isConnected)return;
   sectionsOpen.set(key,wrap.open);
   updateSections?.();
   vary.disabled=!randoms.some(canVary);
  };
  return {content,count};
 }
 function asasControls(fields){
  // Common speed and grade controls are part of the same visual reference.
  const order=['Asas','Tempo','Óptica das asas','Terreno','Névoa','Ondas','Vértices e malha','Dissolução e glitter','Cintilância','Cor e luz'];
  for(const title of order){
   const entries=fields.filter(field=>field.section===title);
   if(!entries.length)continue;
   const group=visualSection(title);
   group.count.textContent=entries.length;
   for(const field of entries)simpleField(field,group.content);
  }
 }
 const localProject=location.origin==='http://localhost:7777';
 const referenceUrl='/__putsputs__/asas-defaults';
 let references=null,referenceBusy=false;
 function setProjectReference(values){
  globalThis.PutsAsasDefaults=values;
  PresetDetails.setAsasDefaults(values);
  for(const field of look.fields)if(field.section)look.defaults[field.name]=field.value;
  syncReset();
 }
 function asasReferences(){
  const {content,count}=visualSection('Padrões');
  const fields=look.fields.filter(f=>f.section);
  const current=()=>{
   const values=Object.fromEntries(fields.map(f=>[f.name,look.fieldValue(f.name)]));
   const mods=look.modulator.read();
   if(Object.keys(mods).length)values.modulations=mods;
   return values;
  };
  const factory=Object.fromEntries(fields.map(f=>[f.name,f.factoryValue]));
  const matches=values=>!!values&&look.modulator.matches(values.modulations)&&fields.every(f=>look.fieldValue(f.name)===(values[f.name]??f.factoryValue));
  const status=node('small','cs-profile-status');
  status.setAttribute('role','status');
  const options=node('div','cs-profile-grid');
  const restore=(label,tip,values)=>{
   const b=button(label,tip,()=>change(()=>api.applyReference({...factory,...values()}),false));
   b.dataset.profile=label;
   options.append(b);
   updaters.push(()=>{
    b.disabled=!values()||referenceBusy;
    pressed(b,matches(values()));
   });
  };
  const factoryLabel=window.PutsI18n?.language==='pt-BR'?'Fábrica':'Configuração de fábrica';
  restore(factoryLabel,'Carrega os valores originais. Não altera as referências salvas.',()=>factory);
  if(localProject)restore('Gabriel','Carrega a última referência salva neste projeto.',()=>references?.gabriel);
  restore('PutsPuts','Carrega os valores definidos para a próxima publicação.',()=>globalThis.PutsAsasDefaults??factory);
  content.append(options,status);
  function summary(){
   count.textContent=globalThis.PutsAsasDefaults?'PutsPuts':tr(factoryLabel);
  }
  summary();
  if(!localProject)return;
  const actions=node('div','cs-profile-actions');
  const save=button('Salvar Gabriel','Guarda os ajustes deste visual no projeto local. A versão anterior fica em backup.',()=>request('save'));
  const promote=button('Usar Gabriel como padrão','Grava a referência Gabriel como padrão do projeto. O site só muda na próxima publicação.',()=>request('promote'));
  const original=button('Restaurar fábrica no projeto','Volta ao padrão original no projeto, mantendo a referência Gabriel.',()=>request('factory'));
  actions.append(save,promote,original);content.append(actions);
  const help=node('small','','Salvar guarda os ajustes deste visual no computador. Mudar o padrão prepara a próxima publicação do PutsPuts.');
  content.append(help);
  updaters.push(()=>{
   save.disabled=referenceBusy||!references||matches(references.gabriel);
   promote.disabled=referenceBusy||!references?.gabriel||!matches(references.gabriel)||matches(references.putsputs);
   original.disabled=referenceBusy||!references?.putsputs;
   original.hidden=!references?.putsputs;
  });
  async function request(action){
   if(referenceBusy)return;
   referenceBusy=true;sync();
   status.textContent=tr(action?'Salvando…':'Carregando…');
   try{
    const options=action?{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({action,revision:references.revision,values:action==='save'?current():undefined})}:{};
    const response=await fetch(referenceUrl,{...options,cache:'no-store'});
    if(response.status===409){
     references=null;
     throw Error('Outra janela alterou os padrões. Recarregue a referência antes de salvar.');
    }
    if(!response.ok)throw Error('Não foi possível acessar os padrões do projeto.');
    references=await response.json();
    if(slug!=='asas-de-luz'){
     globalThis.PutsAsasDefaults=references.putsputs;
     PresetDetails.setAsasDefaults(references.putsputs);
     return;
    }
    setProjectReference(references.putsputs);
    summary();
    status.textContent=tr(action==='save'?'Gabriel salvo no projeto local.':action==='promote'?'Gabriel definido como padrão do PutsPuts.':action==='factory'?'Padrão de fábrica restaurado no projeto.':references.gabriel?'Referência Gabriel disponível.':'Gabriel ainda não foi salvo.');
    if(action)announce(status.textContent);
   }catch(error){
    status.textContent=tr(error.message);
    status.append(button('Recarregar','Busca as referências sem alterar o visual.',()=>request()));
   }finally{
    referenceBusy=false;
    if(slug==='asas-de-luz')sync();
   }
  }
  if(!references&&!referenceBusy)request();
  else if(references)status.textContent=tr(references.gabriel?'Referência Gabriel disponível.':'Gabriel ainda não foi salvo.');
 }

 function navigation(){
  const names={mode:'Modo',palette:'Cor',sound:'Som',shader:look.milkdrop?'MilkDrop':'Shader',motion:'Animação',color:'Luz',filter:'Filtros'};
  const tips={
   mode:'Aplique um estilo e ajuste a velocidade de todos os visuais.',
   palette:'Escolha como o visual usa as cores.',
   sound:'Escolha quais frequências e batidas alimentam os visuais. O áudio ouvido permanece igual.',
   shader:'Escolha a variante e combine os efeitos deste visual.',
   motion:'Ajuste o movimento e a câmera deste visual.',
   color:'Ajuste a luz, a saturação e os tons deste visual antes da cor global.',
   filter:'Ajuste o acabamento da imagem e a qualidade da renderização.'
  };
  if(saturn()){
   Object.assign(names,{shader:'Viagem',motion:'Câmera',color:'Luz',filter:'Gelo'});
   Object.assign(tips,{shader:'Troque de viagem e aproxime a câmera dos anéis.',motion:'Posicione a câmera e escolha o que aparece no visor.',color:'Ilumine os anéis e a aurora.',filter:'Controle a densidade do gelo e a visibilidade entre os fragmentos.'});
  }
  if(slug==='fabrica'){
   names.shader='Fábrica';
   tips.shader='Ajuste a atividade da fábrica e o ciclo de luz.';
  }
  const name=saturn()?tr('Saturno'):$('preset').selectedOptions?.[0]?.textContent?.split(' · ').at(-1)||slug;
  for(const [scope,label,keys,restore] of [['global',tr('Global'),globalPanels,globalReset],['shader',name,localPanels,reset]]){
   const section=node('section','cs-scope'),head=node('div','cs-scope-head'),title=node('h3');
   section.dataset.scope=scope;
   title.id='cs-'+scope+'-title';
   title.append(icon(scope),label);
   head.append(title,restore);
   const row=node('div','cs-nav');
   row.setAttribute('role','group');row.setAttribute('aria-labelledby',title.id);
   for(const key of keys){
    const b=button(names[key],tips[key],()=>navigate(key));
    b.dataset.tab=key;pressed(b,key===tab);b.prepend(icon(key));row.append(b);
   }
   section.append(head,row);nav.append(section);
  }
 }
 function optionRows(selectedValues){
  const groups=$('model-picker').querySelectorAll('.model-options');
  for(const group of groups){
   const host=group.closest('.look-row');
   if(host?.hidden&&!host.hasAttribute('data-saturn-detail'))continue;
   const key=group.dataset.field||'',title=group.getAttribute('aria-label');
   if(key&&!PresetDetails.visible(slug,key,selectedValues))continue;
   if(saturn()&&((key==='route'&&![0,5].includes(look.values.saturnTrip))||(key==='cassiniScene'&&look.values.saturnTrip!==2)))continue;
   const field=look.fields.find(f=>f.name===key);
   const rows=[];
   for(const [i,source] of [...group.children].entries()){
    if(source.hidden||tab!=='shader'&&category(source.dataset.field||key)!==tab)continue;
    const label=source.getAttribute('aria-label')||source.textContent;
    const f=source.dataset.field?look.fields.find(f=>f.name===source.dataset.field):field;
    const opal=slug==='shader-opal'&&[
     'Aproxime a câmera para acompanhar as facetas do cristal de perto.',
     'Desenhe anéis ao fundo. Cada trecho acende com uma frequência da música.',
     'Dobre a imagem no centro para criar dois cristais simétricos.',
     'Aqueça os reflexos e o fundo com tons de mel e cobre.'
    ][i];
    const tip=opal||source.dataset.choiceHint||(f?description(f):group.hasAttribute('data-multiple')?
     'Combine este efeito com os demais. Toque novamente para removê-lo.':'Substitui a escolha atual deste grupo e preserva os outros efeitos.');
    const trip=key==='saturnTrip'?['chase','calm','amaze','cassini'][i]:null;
    const travelTip=trip&&{
     chase:'Persiga outro caça entre os blocos de gelo. A música controla o ritmo da perseguição.',
     calm:'Voe devagar entre os fragmentos de gelo, com luz natural e sem disparos.',
     amaze:'Mergulhe nos anéis e descubra as luas, as ondulações do gelo e a aurora.',
     cassini:'Veja os anéis de perfil e as luas de perto em uma série de órbitas e rasantes.'
    }[trip];
    const image=trip?'assets/controls/saturn-trip-'+trip+'.webp':key==='route'?'assets/controls/saturn-'+i+'.webp':source.dataset.previewImage;
    rows.push({value:i,label,tip:travelTip||tip,image,source,icon:!image?source.querySelector('svg'):null,isOn:()=>source.getAttribute('aria-pressed')==='true'});
   }
   if(!rows.length)continue;
   const block=choices(title,rows,null,i=>rows.find(r=>r.value===i).source.click(),null,key==='saturnTrip'?'cs-gallery cs-saturn-trips':key==='route'||rows.some(r=>r.image)?'cs-gallery':'');
   block.dataset.group=key||group.dataset.choiceKey||'';
   if(key==='saturnTrip')block.append(node('small','cs-trip-tip',rows.find(r=>r.isOn())?.tip));
  }
 }
 // One shared hue/saturation surface per linear RGB triplet. Preserve peak
 // intensity (including HDR). The three numbers remain independently editable.
 function mountColorCards(){
  const boxes=new Map([...body.querySelectorAll('[data-param]')].map(b=>[b.dataset.param,b]));
  const colors=new Map();
  for(const f of look.fields){
   if(!f.colorGroup||!f.channel||!boxes.has(f.name))continue;
   if(!colors.has(f.colorGroup))colors.set(f.colorGroup,{});
   colors.get(f.colorGroup)[f.channel.toLowerCase()]=f;
  }
  for(const [label,channels] of colors){
   const fields=[channels.r,channels.g,channels.b];
   if(!fields.every(Boolean))continue;
   const card=node('section','cs-color-card'),head=node('div','cs-line');
   card.dataset.color=label;
   const chip=node('span','cs-swatch');
   head.append(chip,node('strong','',label));
   const plane=hint(node('div','cs-spectrum-color'),label,'Arraste para escolher a cor. Desça para reduzir a saturação.');
   const point=node('i');plane.append(point);
   const rgb=()=>fields.map(f=>look.fieldValue(f.name));
   const write=values=>fields.forEach((f,i)=>api.set(f,values[i]));
   head.append(action('reset',tr('Restaurar {label}',{label:tr(label)}),'',()=>change(()=>write(fields.map(f=>look.defaults[f.name]??f.value)),false)));
   card.append(head,plane);
   boxes.get(fields[0].name).before(card);
   for(const f of fields){
    const box=boxes.get(f.name);
    box.querySelector('strong').textContent=f.channel.toUpperCase();
    card.append(box);
   }
   let intensity,hue=0;
   dragSurface(plane,(x,y,initial)=>{
    if(initial)intensity=Math.max(...rgb())||1;
    hue=x;
    const vals=[5,3,1].map(offset=>{
     const k=(x*6+offset)%6;
     return +(intensity*(1-(1-y)*clamp(Math.min(k,4-k)))).toPrecision(8);
    });
    write(vals);
   });
   updaters.push(()=>{
    const values=rgb(),[r,g,b]=values,hi=Math.max(...values),d=hi-Math.min(...values);
    if(d)hue=(((r===hi?(g-b)/d:g===hi?2+(b-r)/d:4+(r-g)/d)/6)%1+1)%1;
    chip.style.background='rgb('+values.map(c=>Math.round(255*clamp(c))).join(' ')+')';
    point.style.left=hue*100+'%';point.style.top=(hi?1-d/hi:1)*100+'%';
   });
  }
 }
 function simpleField(f,group=body){
  const label=titleFor(f),tip=description(f);
  const get=()=>look.fieldValue(f.name),write=v=>api.set(f,v);
  if(f.options){
   const options=f.options.map((label,i)=>({label,value:i+f.min}));
   if(f.name==='tubeInfo'){
    const readout=v=>PresetDetails.vfdReadout(look.options.value,v);
    choices(label,options.filter(({value})=>readout(value)===value),()=>readout(get()),write,tip).dataset.group=f.name;
   }else if(f.name==='tubeFocus'||f.name==='focalPlane'){
    const labels=PresetDetails.focusLabels(slug,{...look.values,model:look.options.value,shot:look.fieldValue('shot')});
    const targets=options.filter(({value})=>labels[value]!==null)
     .map(option=>({...option,label:labels[option.value]??option.label}));
    choices(label,targets,()=>labels[get()]===null?1:get(),write,tip).dataset.group=f.name;
   }else choices(label,options,get,write,tip).dataset.group=f.name;
  }else if(f.name==='adaptive'){
   const disabled=look.fieldValue('quality')===4||look.fieldValue('supersample')>0;
   choices(label,[{label:'Desligada',value:0},{label:'Ligada',value:1,disabled}],()=>disabled?0:get(),write,disabled?'Desative o supersampling e saia de Cinematic para usar resolução dinâmica.':tip).dataset.group=f.name;
  }else{
   const unit=f.unit??(globalThis.PutsPerformance?.rotary(f)?'°':f.name==='ringSpeed'?' m/s':f.name==='hue'?'°':/\(ms\)/.test(label)?' ms':/\(s\)|Duração/.test(label)?' s':/^(lensZoom|motion|light|reactivity|saturation|iceFog|iceDust|uniform:cintilancia|uniform:orbita)$/.test(f.name)?'×':'');
   if(f.name==='uniform:Sintonia'){
    choices('Sintonia',[{label:'Capturar pico',value:0},{label:'Fixar',value:1}],()=>Number(get()>0),v=>write(v?440:0),tip);
    if(!get())return;
    numeric({...f,label,min:1,value:440,log:true,bounded:true,unit:' Hz',suggestions:[60,220,440,1000]},get,write,tip);
   }else numeric({...f,rotary:globalThis.PutsPerformance?.rotary(f)??f.rotary,suggestions:f.suggestions??(['uniform:orbita','uniform:cintilancia'].includes(f.name)?[0,.5,1,1.5]:undefined),label:label.replace(/ \((?:m?s|m\/s)\)$/,''),unit},get,write,tip,group);
  }
 }
 function stageField(id,label,tip,unit='×',factor=1){
  const input=$(id);
  numeric({name:id==='gain'?'input-gain':id,label,min:+input.min*factor,max:+input.max*factor,step:+input.step*factor,value:+input.defaultValue*factor,bounded:true,unit},
   ()=>+input.value*factor,v=>dispatch(input,v/factor,false),tip);
 }
 function switchControl(id,title,tip){
  const input=$(id);
  const b=button(title,tip,()=>change(()=>dispatch(input,!input.checked)),'cs-toggle');
  pressed(b,input.checked);b.dataset.group=id;body.append(b);
 }
 function colors(){
  const options=$('stage-palette'),tint=$('stage-tint');
  const swatches={dynamic:'linear-gradient(125deg,#17436e 28%,#3484a6 28% 56%,#88c6c4 56% 80%,#e29956 80%)',original:'linear-gradient(125deg,#e991ff,#99edfd,#ffffaa)',sepia:'linear-gradient(125deg,#331e1a,#ffd089)',gray:'linear-gradient(125deg,#222,#fff)',dither:'repeating-conic-gradient(#fff 0 25%,#111 0 50%) 0 0 / 5px 5px',night:'linear-gradient(125deg,#121333,#6375bb)',custom:tint.value};
  selectControl('Paleta do palco',options,'Escolha como o visual usa as cores.',v=>({color:look.modes.colors.get(v)?.gradient??swatches[v],tip:look.modes.colors.get(v)?.label??{
   dynamic:'O visual combina tons próximos e cores de contraste por objeto, camada ou traço.',
   original:'Mostra as cores do shader sem aplicar uma tinta ao palco.',gray:'Converte as cores em tons de cinza, preservando as transições suaves.',
   dither:'Escolha um padrão e uma paleta de 2, 3 ou 4 cores (CMYK).',
   sepia:'Troca os tons frios por uma escala de marrons e dourados.',night:'Reduz as áreas muito claras, inclusive o fundo de cenas em papel.',
   custom:'Use uma única cor e deixe a luz da cena desenhar os detalhes.'
  }[v]}));
  if(options.value==='dither')body.append(StageDither.createPicker());
  if(options.value==='custom'){
   const b=button('Escolher cor','Arraste sobre o plano de cor para tingir a imagem.',()=>{
    begin();
    $('stage-color-picker').addEventListener('close',()=>finish(true),{once:true});
    api.openColor(b);
   });
   b.style.borderColor=tint.value;body.append(b);
  }
  selectControl('Iluminação do palco',$('stage-lighting'),'Escurece o palco sem alterar a paleta do preset.',v=>({icon:icon(v),keys:v==='night'?'N':null,
   tip:{normal:'Deixa passar toda a luz da cena.',night:'Reduz o brilho para 34% e mantém as cores.',dark:'Deixa o palco com 10% do brilho para ambientes muito escuros.'}[v]}));
  stageField('visual-brightness','Brilho do palco','Clareia o resultado final. Os pontos mais claros podem perder detalhes.','%',100);
 }
 function modes(){
  const tips=['Usa o ritmo e as cores naturais de cada visual.','Desacelera movimentos e suaviza a resposta às batidas.','Realça as cores e acentua os movimentos nas batidas.','Reduz a luz e desacelera o palco para ambientes escuros.','Faz os tons girarem continuamente pelo espectro de cores.'];
  choices('Estilo',look.variations.map(({label},value)=>({label,value,tip:tips[value]??label,source:$('quick-variation').children[value],icon:$('quick-variation').children[value]?.querySelector('svg')})).filter(item=>!look.variations[item.value].hidden),
   ()=>look.visibleStyle,v=>api.applyVariation(v),'Aplica uma combinação de cor, movimento e resposta à música a todos os visuais.');
  if(look.variations[look.visibleStyle]?.level){
   const level=$('style-level').querySelector('input');
   numeric({name:'intensity',label:'Intensidade do estilo',unit:'%',min:0,max:100,step:1,value:100,bounded:true},()=>+level.value,v=>dispatch(level,v,false),'Em 0% você vê o original. Em 100% o estilo aparece por inteiro.');
  }
  stageField('visual-speed','Velocidade geral','Acelera ou desacelera todos os visuais durante esta sessão. A música mantém o andamento original.');
  stageField('stage-tempo','Câmera lenta','Em 0,5×, os movimentos levam o dobro do tempo. Esse ajuste fica salvo ao reabrir o palco.');
  switchControl('reduce-stage-motion','Reduzir movimento','Suaviza a câmera e limita os movimentos rápidos em visuais compatíveis.');
 }
 function journey(){
  const trip=look.values.journey;if(!trip)return;
  for(const id of ['journey-pace','journey-character','journey-action','journey-stay']){
   const el=$(id);if(el&&!el.disabled&&!el.parentElement.hidden)selectControl(el.parentElement.firstChild.textContent,el,'Escolha a duração das cenas ou o ritmo dos passos do viajante.');
  }
  if(trip.travel!=='custom')return;
  const seq=$('preset-parameters').querySelector('.journey-stops');
  if(!seq)return;
  const wrap=section('Sequência personalizada');
  for(const li of seq.children){
   const line=node('div','cs-line');line.append(node('strong','',li.querySelector('span').textContent));
   for(const b of li.querySelectorAll('button')){
    const step=button(b.textContent,b.title,()=>change(()=>b.click()));step.disabled=b.disabled;line.append(step);
   }
   wrap.append(line);
  }
  seq.parentElement.querySelector('select').id='journey-route';
  selectControl('Adicionar à rota',seq.parentElement.querySelector('select'),'Acrescenta uma paisagem ao final do percurso.');
 }
 function pad(circle){
  const pair=circle?['spin','charge']:['uniform:dobra','uniform:orbita'];
  const fields=pair.map(k=>look.fields.find(f=>f.name===k));
  if(!fields.every(Boolean))return;
  const [x,y]=fields;
  const c=hint(node('canvas','cs-pad'),circle?'Rotação e carga':'Dobra e órbita',circle?'O ponto divide o limite físico entre rotação e carga.':'Mova de lado para torcer as faces e para cima para aumentar a órbita.');
  c.width=660;c.height=260;body.append(c);
  function paint(){
   const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,330,130);
   g.fillStyle='#ffffff26';
   for(let i=5;i<330;i+=14)for(let j=4;j<130;j+=14)g.fillRect(i,j,1.3,1.3);
   const u=look.fieldValue(x.name),v=look.fieldValue(y.name);
   const px=clamp(circle?165+u*109:10+310*(u-x.min)/(x.max-x.min),7,323);
   const py=clamp(circle?120-v*109:120-110*v/y.max,7,123);
   if(circle){
    g.beginPath();g.arc(165,120,109,Math.PI,2*Math.PI);g.closePath();g.fillStyle='#897cff29';g.fill();g.strokeStyle='#b6a6ff';g.stroke();
   }else{
    for(let i=0;i<11;i++){
     g.beginPath();for(let j=0;j<=6;j++){const a=j*Math.PI/3+i*u,r=56-4*i;g.lineTo(px+r*Math.cos(a),py+r*.83*Math.sin(a));}
     g.strokeStyle='hsl('+(265-8*i)+' 85% 74%)';g.stroke();
    }
   }
   g.fillStyle='#cfd3ee';g.font='11px system-ui';g.fillText('↑ '+tr(titleFor(y)),9,16);
   g.textAlign='right';g.fillText(tr(circle?'Rotação':titleFor(x))+' →',320,circle?16:119);g.textAlign='left';
   g.fillStyle='#8dffec';g.beginPath();g.arc(px,py,6,0,Math.PI*2);g.fill();
  }
  dragSurface(c,(u,v)=>{
   if(circle){
    const a=330*u-165,b=Math.max(0,120-130*v),r=Math.max(109,Math.hypot(a,b));
    api.set(x,Math.round(a/r*100)/100);api.set(y,Math.round(b/r*100)/100);
   }else{
    api.set(x,+ (x.min+(x.max-x.min)*clamp((330*u-10)/310)).toFixed(2));
    api.set(y,+(y.max*clamp((120-130*v)/110)).toFixed(2));
   }
  });updaters.push(paint);
 }
 // Mount a field only once in the current tab. Move existing widgets with
 // their handlers intact and reuse the same editing API across all tabs.
 const milkCues=new WeakMap();
 function performanceSection(){
  const profile=globalThis.PutsPerformance?.selection(look);
  if(!profile)return;
  const boxes=new Map([...body.querySelectorAll('[data-param]')].map(box=>[box.dataset.param,box]));
  const values={...look.values,model:look.options.value};
  const fields=new Map(look.fields.map(f=>[f.name,f]));
  const chosen=[];
  for(const name of profile.lead){
   const f=fields.get(name);
   let box=boxes.get(name);
   if(!box&&f&&!f.options&&!f.factory&&name!=='reactivity'){
    if(!PresetDetails.visible(slug,name,values))continue;
    if(slug==='relativistic-odyssey'&&!PresetDetails.odysseyVisible(name,values))continue;
    const quick=api.controls.find(c=>c.field===f);
    if(quick?.input.parentElement.hidden||!quick&&!f.detail&&slug!=='relativistic-odyssey')continue;
    simpleField(slug==='relativistic-odyssey'&&!quick?{...f,bounded:true}:f);
    box=body.lastElementChild;
    if(box?.dataset.param!==name)continue;
   }
   if(box&&!chosen.includes(box))chosen.push(box);
  }
  if(chosen.length){
   const wings=slug==='asas-de-luz'?body.querySelector('[data-section="Asas"] .cs-section-fields'):null;
   const group=wings?{content:wings}:visualSection('Ao vivo',true);
   const wrap=group.content.parentNode;
   if(!wings)body.prepend(wrap);
   const header=document.createDocumentFragment();
   if(profile.tip)header.append(node('small','cs-gesture',profile.tip));
   const pads=node('div','cs-pads');
   for(const control of chosen){
    const target=milkCues.get(control);
    const lead=target?.field??fields.get(control.dataset.param);
    if(!target&&!look.modulator?.canHold(lead?.name))continue;
    const label=tr(titleFor(lead)),action=profile.accent?.[lead.name];
    const osc=target??look.modulator;
    const value=Number.isFinite(action)?unitValue(action,lead.unit):
     action?.delta!=null?(action.delta>0?'+':'')+fmt(action.delta):action?.invert?tr('Inverter o giro'):'';
    const instruction=tr('Segure')+(value?' · '+value:'');
    const cue=button('', 'Solte para voltar ao valor anterior sem gravar o gesto.',()=>{},'cs-cue');
    cue.setAttribute('aria-label',tr('Segure')+' · '+label+(value?' · '+value:''));
    cue.append(node('span','',label),node('b','',instruction));
    cue.dataset.cue=lead.name;
    const release=()=>{
     if(releaseCue!==release)return;
     osc.hold();releaseCue=null;pressed(cue,false);
    };
    updaters.push(()=>{
     cue.hidden=control.hidden;
     if(cue.hidden)release();
    });
    pressed(cue,false);
    hold(cue,on=>{
     if(!on)return release();
     if(gesture||comparing||releaseCue||!cue.isConnected||cue.hidden)return;
     const move=target&&action!==undefined?action:PutsPerformance.accent(lead,osc.value(lead.name),look.key);
     osc.hold(lead.name,move);
     releaseCue=release;pressed(cue,true);
    });
    cue.onpointercancel=release;
    wrap.addEventListener('toggle',()=>{if(!wrap.open)release();});
    pads.append(cue);
   }
   if(pads.childElementCount)header.append(pads);
   group.content.prepend(header);
   if(wings)return;
   group.content.append(...chosen);
   updaters.push(()=>{
    const n=chosen.filter(box=>!box.hidden).length;
    wrap.hidden=!n;group.count.textContent=chosen.filter(b=>!b.hidden&&!b.classList.contains('cs-no-match')).length;
   });
  }
  if(!look.milkdrop)return;
  const buckets=new Map();
  for(const [name,box] of boxes){
   if(!name.startsWith('milk:')||chosen.includes(box))continue;
   const key=name.slice(5);
   const title=key.startsWith('wave_')?'Onda':key.startsWith('echo_')?'Eco':
    /^(dx|dy|sx|sy|cx|cy)$/.test(key)?'Posição e escala':key.startsWith('warp')?'Distorção':'Rastro e luz';
   if(!buckets.has(title))buckets.set(title,[]);
   buckets.get(title).push(box);
  }
  for(const [title,items] of buckets){
   const {content,count}=visualSection(title,true);
   content.append(...items);
   updaters.push(()=>{
    const n=items.filter(box=>!box.hidden).length;
    content.parentNode.hidden=!n;count.textContent=items.filter(b=>!b.hidden&&!b.classList.contains('cs-no-match')).length;
   });
  }
 }
 function milkControls(){
  const info=MilkDrop.liveControls.get(look.values);
  if(!info?.frame){watchMilk=setTimeout(()=>{if(open&&tab==='shader')build();},400);return;}
  const edits=look.values.milkAdjustments;
  watchMilk=setTimeout(function refreshFrame(){
   if(!open||tab!=='shader')return;
   if(!gesture&&!comparing){
    if(MilkDrop.liveControls.get(look.values)!==info){build();return;}
    sync();
   }
   watchMilk=setTimeout(refreshFrame,250);
  },250);
  const visible=key=>PresetDetails.milkVisible(slug,key,edits);
  const metadata=[
   ['decay','Persistência',0,.99,.001,'Cada quadro guarda uma fração da luz anterior. Acima de 1 o rastro pode saturar.',[.5,.9,.966,.99]],
   ['zoom','Zoom',.9,1.1,.001,'Expande ou contrai o desenho que volta a cada quadro.',[.95,1,1.01,1.05]],
   ['rot','Rotação',-.2,.2,.001,'Gira o rastro a cada quadro. Cruze zero para inverter o giro.'],
   ['warp','Distorção',0,2,.01,'Ondula as coordenadas do quadro anterior.'],
   ...MilkDrop.controlRanges.map(({key,label,suggested,step,hint})=>[key,label,suggested.min,suggested.max,step,hint]),
   ['echo_zoom','Zoom do eco',.5,2,.01,'Amplia a cópia sobreposta à imagem atual.'],
   ['echo_alpha','Opacidade do eco',0,1,.01,'Mistura a cópia espelhada com a imagem atual.'],
   ['wave_a','Opacidade da onda',0,1,.01,'Em zero o traço padrão desaparece.'],
   ['wave_scale','Escala da onda',0,3,.01,'Aumenta a excursão do traço que acompanha o som.'],
   ['wave_smoothing','Suavização da onda',0,1,.01,'Arredonda as oscilações do traço de áudio.'],
   ['gammaadj','Luz de saída',0,3,.01,'Intensifica a imagem na composição padrão.']
  ];
  const heading=section('MilkDrop');
  const infoText='Use Somar para acompanhar a fórmula ou Fixar para assumir o controle.';
  heading.append(node('small','',infoText));
  const clear=button('Usar equações originais','Retira os valores fixados sem editar as fórmulas do preset.',()=>change(()=>{look.values.milkAdjustments={};}));
  heading.append(clear);
  updaters.push(()=>{clear.disabled=!Object.keys(edits).length;});
  for(const [key,label,min,max,step,tip,suggestions] of metadata){
   if(!Number.isFinite(info.frame[key]))continue;
   if(key==='decay'&&info.customWarp&&!/\bdecay\b/.test(info.warpSource||''))continue;
   if((key.startsWith('echo_')||key==='gammaadj')&&info.customComp)continue;
   const delta='offset:'+key,factor='factor:'+key,multiply=edits[factor]!=null;
   const relative=multiply||edits[delta]!=null,editKey=multiply?factor:relative?delta:key;
   const computed=()=>info.computed[key]??info.frame[key];
   const get=()=>edits[editKey]??(relative?(multiply?1:0):info.frame[key]);
   const write=v=>{edits[editKey]=v;};
   const span=+((max-min)/2).toPrecision(6);
   const field={name:'milk:'+key,bounded:true,computed:()=>edits[key]==null&&!relative,label,...MilkDrop.domain(key,min,max),step,value:info.base[key]??get(),suggestions};
   if(relative)Object.assign(field,{min:-2*span,max:2*span,value:0,suggested:{min:-span,max:span},
    openMin:true,openMax:true,suggestions:undefined,reason:''});
   if(multiply)Object.assign(field,{min:-4,max:6,step:.01,value:1,unit:'×',suggested:{min:0,max:2}});
   const box=numeric(field,get,write,multiply?tr('Multiplica o resultado da fórmula a cada quadro.'):relative?tr('Soma este valor ao resultado da fórmula a cada quadro.'):tip);
   milkCues.set(box,{
    field:{name:'milk:'+key,label,min,max,step},
    value:()=>info.frame[key],
    hold:(name,action)=>{info.cue=name?{key,action}:null;}
   });
   const reset=box.querySelectorAll('button')[1];
   hint(reset,'Voltar à fórmula','A equação volta a definir este valor a cada quadro.');
   const release=()=>{delete edits[key];delete edits[delta];delete edits[factor];};
   reset.onclick=()=>change(release,relative);
   const mode=hint(node('select','cs-motion-mode cs-formula-mode'),tr(label)+' · '+tr('Fórmula'),
    'Soma este valor ao resultado da fórmula a cada quadro.');
   for(const [id,text] of [['auto','Fórmula'],['delta','Somar'],['factor','Multiplicar'],['fixed','Fixar']]){
    const option=node('option','',text);option.value=id;mode.append(option);
   }
   mode.onchange=()=>change(()=>{
    const raw=computed(),current=info.frame[key];
    release();
    if(mode.value==='delta')edits[delta]=Number.isFinite(current-raw)?current-raw:0;
    if(mode.value==='factor')edits[factor]=Number.isFinite(current/raw)?current/raw:1;
    if(mode.value==='fixed')edits[key]=ControlScale.constrain(MilkDrop.domain(key,min,max),current);
   });
   const status=hint(node('small','cs-formula'),label,'A base é o ponto de partida. A fórmula calcula o valor de cada quadro. Edite o número para fixar o resultado.');
   const row=node('div','cs-motion-row cs-equation');
   row.append(mode,status);box.append(row);
   if(key==='decay'){
    const trail=hint(node('div','cs-trail'),'Rastro','Cada ponto representa mais cinco quadros de luz acumulada, antes dos filtros.');
    for(let i=0;i<22;i++)trail.append(node('i'));
    box.append(trail);
    updaters.push(()=>{for(const [i,dot] of [...trail.children].entries())dot.style.opacity=clamp(get())**(i*5);});
   }
   updaters.push(()=>{
    box.hidden=!visible(key);
    mode.value=multiply?'factor':relative?'delta':edits[key]!=null?'fixed':'auto';
    reset.disabled=edits[key]==null&&!relative;box.classList.toggle('cs-override',!reset.disabled);
    const raw=reset.disabled?info.frame[key]:info.computed[key];
    const base=Number.isFinite(info.base[key])?tr('Base')+' '+fmt(info.base[key])+' · ':'';
    const computed=Number.isFinite(raw)?fmt(+raw.toPrecision(4)):'…';
    const line=relative?tr('Fórmula')+' '+computed+' → '+fmt(+info.frame[key].toPrecision(4)):
     base+tr('Fórmula')+' '+computed+(reset.disabled?'':' · '+tr('Fixado'));
    if(status.textContent!==line)status.textContent=line;
   });
  }
  if(!info.customComp&&Number.isFinite(info.frame.echo_orient)){
   const mirror=choices('Espelho do eco',['Direto','Horizontal','Vertical','Ambos'].map((label,value)=>({label,value})),()=>edits.echo_orient??info.frame.echo_orient,v=>edits.echo_orient=v,'Inverte a cópia visível quando a opacidade do eco está acima de zero.');
   mirror.dataset.group='milk:echo_orient';updaters.push(()=>{mirror.hidden=!visible('echo_zoom');});
  }
  if(['wave_r','wave_g','wave_b'].every(k=>Number.isFinite(info.frame[k]))){
   const field=hint(node('input'),'Cor da onda','Escolha a cor do traço de áudio padrão. A onda precisa estar visível.');
   field.type='color';
   const keys=['wave_r','wave_g','wave_b'];
   field.value='#'+keys.map(k=>Math.round(255*clamp(edits[k]??info.frame[k])).toString(16).padStart(2,'0')).join('');
   field.oninput=()=>{begin();keys.forEach((k,i)=>edits[k]=parseInt(field.value.slice(1+i*2,3+i*2),16)/255);};
   const colors=section('Cor da onda');colors.dataset.group='milk:wave';
   field.onchange=()=>finish();colors.append(field);
   updaters.push(()=>{colors.hidden=!visible('wave_a')||!(edits.wave_a??info.frame.wave_a);});
  }
 }
 // AudioGroups owns the measurements. The inspector edits its real bands.
 function writeBand(i,low,high,gain,enabled){
  const b=bands()[i];if(!b)return;
  Object.assign(b,{low,high,gain,enabled,label:low+'–'+high+' Hz'});
  const row=b.meter.parentElement,inputs=row.querySelectorAll('input');
  inputs[0].checked=enabled;inputs[1].value=low;inputs[2].value=high;inputs[3].value=gain;
  row.querySelector('label').lastChild.textContent=' '+b.label;
 }
 function isolate(on){
  if(on&&!solo){
   const list=bands();solo=list.map(b=>[b,b.enabled]);list.forEach((b,i)=>b.enabled=i===bandIndex);
  }else if(!on&&solo){for(const [b,enabled] of solo)b.enabled=enabled;solo=null;}
 }
 function spectrum(data,groups){
  signal=data;
  if(groups!==engine){engine=groups;quick.schedule();}
  if(look?.milkdrop&&MilkDrop.liveControls.get(look.values)?.frame&&!milkReady){milkReady=true;quick.schedule();}
  if(!open)return;
  if(motionMeters.length&&performance.now()-meterTime>60){meterTime=performance.now();for(const paint of motionMeters)paint();}
  if(plot&&performance.now()-lastPaint>45){lastPaint=performance.now();plot();}
  if(solo){
   const band=bands()[bandIndex];
   if(band){
    data.spectrum.fill(0,0,Math.ceil(band.low/data.binHz));
    data.spectrum.fill(0,Math.floor(band.high/data.binHz)+1);
   }
  }
 }
 function audio(){
  if(!bands().length){watchMilk=setTimeout(()=>{if(open&&tab==='sound')build();},250);return;}
  bandIndex=Math.min(bandIndex,bands().length-1);
  const wrap=section(),line=node('div','cs-line cs-band');
  const segments=node('div','cs-segments');
  for(const [view,title,help] of [
   ['band','Faixa','Arraste as bordas no espectro para escolher quais frequências entram na banda.'],
   ['response','Reação','Escolha a intensidade com que os visuais respondem às batidas.'],
   ['input','Entrada','Ajuste ganho, suavização e agrupamento das frequências para todos os visuais.']
  ]){
   const b=button(title,help,()=>navigate('sound',view));
   b.prepend(icon(view));b.dataset.sound=view;pressed(b,soundView===view);segments.append(b);
  }
  wrap.classList.add('cs-spectrum');
  wrap.append(segments,node('small','cs-explain',{
   band:'Graves à esquerda, agudos à direita. Arraste as bordas para recortar uma faixa e suba o ponto para dar mais peso a ela. Só a imagem muda.',
   response:'A resposta transforma a energia da música em movimento e luz. Aumente para destacar batidas fracas. O volume continua igual.',
   input:'O palco mede a força do som em várias faixas de frequência. Ajuste o ganho se as barras mal se mexem ou a suavização se elas pulam demais.'
  }[soundView]));
  const band=()=>bands()[bandIndex];
  const soloBtn=button('Isolar faixa','Segure para ver esta região sozinha nos visuais que usam as bandas ou o espectro. O áudio ouvido permanece igual.',null);
  hold(soloBtn,on=>{isolate(on);pressed(soloBtn,on);});
  const previous=button('‹','Selecione a região vizinha mais grave.',()=>select(bandIndex-1));
  const following=button('›','Selecione a região vizinha mais aguda.',()=>select(bandIndex+1));
  const label=node('strong');
  function select(i){bandIndex=clamp(i,0,bands().length-1);sync();}
  previous.setAttribute('aria-label',tr('Banda anterior'));
  following.setAttribute('aria-label',tr('Próxima banda'));
  line.append(previous,label,following,soloBtn);
  const resolution=node('small');
  const c=hint(node('canvas','cs-pad cs-audio'),'Espectro','Selecione uma banda. Arraste o ponto para mudar a faixa e o ganho. As barras verticais ajustam as bordas.');
  const info=node('div','cs-line cs-analysis');
  const test=button('Simular batida','Use um pulso silencioso para testar o visual. A fonte de áudio continua conectada. Toque de novo ou saia de Som para voltar.',()=>{
   testSignal=!testSignal;sync();
  },'cs-test');
  updaters.push(()=>{
   const title=tr(testSignal?'Parar teste':'Simular batida');
   test.textContent=title;test.setAttribute('aria-label',title);pressed(test,testSignal);
  });
  info.append(resolution,test);
  c.width=660;c.height=300;wrap.append(c,line,info);
  const hz=x=>Math.round(20*1000**clamp(x)),pos=v=>Math.log(v/20)/Math.log(1000);
  const g=c.getContext('2d');
  plot=()=>{
   const b=band();if(!b||!signal)return;
   const width=signal.detailBinHz||signal.binHz;
   const bins=Math.max(0,Math.min(Math.ceil(b.high/width),Math.floor(signal.sampleRate/(2*width)))-Math.max(1,Math.ceil(b.low/width)));
   const message=bins?tr(bins===1?'{count} ponto · {width} Hz por ponto':'{count} pontos · {width} Hz por ponto',
    {count:bins,width:fmt(+width.toFixed(1))}):tr('Sem pontos. Amplie a faixa.');
   if(resolution.textContent!==message)resolution.textContent=message;
   g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,330,150);
   const x=pos(b.low)*330,y=pos(b.high)*330,top=118-24*b.gain;
   for(let i=0;i<100;i++){
    const v=signal.spectrum[Math.round(hz(i/100)/signal.binHz)]||0;
    g.fillStyle='hsl('+(165+1.55*i)+' 84% 74%)';g.fillRect(i*3.3,126,2.1,-Math.min(115,1+v*105));
   }
   g.fillStyle='#83ffe231';g.fillRect(x,7,y-x,119);
   g.fillStyle='#91ffeb';
   for(const at of [x,y]){g.fillRect(at,7,1,119);g.fillRect(at-2,60,5,18);}
   g.strokeStyle='#111322';g.lineWidth=2;g.beginPath();g.arc((x+y)/2,top,6,0,Math.PI*2);g.fill();g.stroke();
   g.fillStyle='#c2c7dd';g.font='11px monospace';
   for(const v of [20,60,200,1000,5000,20000])g.fillText(v>=1000?v/1000+'k':v,clamp(pos(v)*330-8,4,306),143);
  };
  updaters.push(()=>{
   const {low,high}=band(),center=Math.sqrt(low*high);
   const range=low+'–'+high+' Hz';
   const region=center<60?'Subgraves':center<250?'Graves':center<2000?'Médios':center<6000?'Médios agudos':'Agudos';
   const help=center<250?'Experimente esta faixa para destacar o peso do bumbo e do baixo.':center<2000?'Aqui aparecem muitos detalhes de vozes e guitarras.':'É aqui que costuma aparecer o brilho de pratos e consoantes.';
   if(label.dataset.range!==range){
    label.dataset.range=range;
    label.replaceChildren(node('small','',region),range);
   }
   hint(label,tr(region)+' · '+range,tr(help)+' '+tr('Segure “{action}” para ver a reação só a essa região.',{action:tr('Isolar faixa')}));
   previous.disabled=bandIndex===0;
   following.disabled=bandIndex===bands().length-1;
   plot();
  });
  let part,start,lo,hi,gain;
  dragSurface(c,(x,y,initial)=>{
   if(initial){
    const b=band(),l=pos(b.low),r=pos(b.high);
    part=Math.abs(x-(l+r)/2)<.035&&Math.abs(y*150-(118-24*b.gain))<15?'center':
     Math.abs(y*150-69)<30&&Math.min(Math.abs(x-l),Math.abs(x-r))<.035?(x<(l+r)/2?'low':'high'):'center';
    if(part==='center'&&(x<l||x>r)){
     const list=bands();let nearest=0;
     const distance=b=>Math.max(0,pos(b.low)-x,x-pos(b.high));
     list.forEach((v,i)=>{if(distance(v)<distance(list[nearest]))nearest=i;});
     bandIndex=nearest;
    }
    start=[x,y];lo=pos(band().low);hi=pos(band().high);gain=band().gain;return;
   }
   const b=band(),d=clamp(x-start[0],-lo,1-hi);
   if(part==='low')writeBand(bandIndex,Math.min(hz(x),b.high-1),b.high,b.gain,b.enabled);
   else if(part==='high')writeBand(bandIndex,b.low,Math.max(b.low+1,hz(x)),b.gain,b.enabled);
   else writeBand(bandIndex,Math.min(19999,hz(lo+d)),Math.min(20000,Math.max(hz(lo+d)+1,hz(hi+d))),+clamp(gain+(start[1]-y)*6.25,.25,4).toFixed(2),b.enabled);
  });
  if(soundView==='response')return;
  if(soundView==='input'){audioInput();return;}
  const on=button('Faixa ativa','Desative para retirar esta banda do agrupamento, sem silenciar a música.',()=>change(()=>{const b=band();writeBand(bandIndex,b.low,b.high,b.gain,!b.enabled);},false),'cs-toggle');
  on.classList.add('cs-enable');on.dataset.group='band-enabled';wrap.append(on);
  updaters.push(()=>{pressed(on,band().enabled);on.textContent=tr(band().enabled?'Faixa ativa':'Faixa desativada');on.setAttribute('aria-label',on.textContent);});
  for(const key of ['low','high','gain']){
   const gain=key==='gain',low=key==='low';
   numeric({name:'band-'+key,label:gain?'Sensibilidade da banda':low?'Início da faixa':'Fim da faixa',unit:gain?'×':' Hz',step:gain?.05:1,
    min:gain?.25:20,max:gain?4:20000,value:gain?1:low?band().defaultLow:band().defaultHigh,defaultForSelection:()=>gain?1:low?band().defaultLow:band().defaultHigh,bounded:true,log:!gain,
    limits:gain?null:()=>low?[20,Math.max(20,band().high-1)]:[Math.min(20000,band().low+1),20000],
    suggestions:gain?[.5,1,2,4]:undefined},()=>band()[key],v=>{
     const b=band();writeBand(bandIndex,low?Math.min(v,b.high-1):b.low,key==='high'?Math.max(v,b.low+1):b.high,gain?v:b.gain,b.enabled);
    },gain?'Amplifica esta região nos visuais que usam bandas agrupadas.':low?'Suba o início para excluir sons graves desta banda.':'Suba o fim para incluir sons mais agudos nesta banda.');
  }
 }
 function audioInput(){
  stageField('gain','Ganho global','Aumenta a reação do visual sem alterar o volume de reprodução.');
  stageField('smooth','Suavização','Prolonga a resposta aos ataques. Diminua para distinguir batidas rápidas.','%',100);
  selectControl('Curva de amplitude',$('amplitude-scale'),'A raiz e o log destacam sons fracos. Linear mantém a proporção da entrada.');
  if($('amplitude-scale').value==='log')stageField('amplitude-curve','Compressão log','Reduz a diferença visual entre sons fortes e fracos.');
  selectControl('Agrupamento',$('band-layout'),'Redistribui as frequências e reinicia as bandas. Desfazer recupera a seleção anterior.');
  selectControl('Corte dos agudos',$('band-ceiling'),'Define o limite da última banda de análise.');
 }
 // External choices (shortcuts, quick deck and live preset changes) share
 // the same state. Merge a burst of updates and never replace a live drag.
 let revision=0;
 function externalChange(){
  if(!open||!look||gesture||comparing)return;
  const current=++revision;
  queueMicrotask(()=>{if(current===revision&&!gesture&&!comparing)build();});
 }
 for(const id of ['model-picker','quick-variation','quick-colors'])$(id).addEventListener('click',externalChange);
 document.addEventListener('avs-preset-model-change',externalChange);
 function build(resetScroll=false){
  releaseCue?.();
  revision++;
  if(!open||!look)return;
  // Rebuilding a clicked effect puts a new button under a stationary pointer.
  api.resumeOnMove();
  clearTimeout(watchMilk);isolate(false);plot=null;
  const scroll=resetScroll?(scrolls[locationKey()]||0):body.scrollTop;
  const focused=document.activeElement;
  const navFocus=nav.contains(focused),bodyFocus=body.contains(focused)&&focused.matches('button:focus-visible');
  const focusLabel=bodyFocus&&focused.getAttribute('aria-label');
  const expanded=resetScroll?undefined:body.querySelector('.cs-saturn-details')?.open;
  updaters=[];randoms=[];motionMeters=[];updateSections=null;
  body.replaceChildren();nav.replaceChildren();
  if(showingChanges){
   search.value='';navigation();vary.disabled=true;renderChanges();
   back.disabled=!undo.length;next.disabled=!redo.length;
   return;
  }
  navigation();
  if(tab==='mode')modes();
  if(tab==='sound')audio();
  if(tab==='shader'&&slug==='shader-opal')pad(false);
  if(tab==='shader'&&slug==='relativistic-odyssey'){
   pad(true);
   for(const key of ['spin','charge']){
    const field=look.fields.find(f=>f.name===key);
    if(field&&!api.controls.some(c=>c.field===field))simpleField(field);
   }
  }
  if(tab==='palette')colors();
  if(tab==='filter'&&saturn()&&![1,3].includes(look.values.saturnTrip)&&!(look.values.route===1&&look.values.saturnTrip===0)){
   body.append(button('Ir aos anéis ↗','Veja o efeito da poeira e da névoa entre os blocos de gelo.',()=>change(()=>{
    $('model-picker').querySelector('[data-field="saturnTrip"].model-options')?.children[1]?.click();
   })));
  }
  const showFields=localPanels.includes(tab)||tab==='sound'&&soundView==='response';
  if(showFields){
   const selectedValues={...look.values,model:look.options.value};
   optionRows(selectedValues);
   const localSound=tab==='sound'&&(slug==='relativistic-odyssey'||look.fields.some(f=>f.detail&&f.group==='sound'));
   if(localSound)section('Reação deste visual');
   if(slug==='asas-de-luz'){
    if(tab==='shader'||look.fields.some(f=>f.section&&f.group===tab))updateSections=sectionActions();
    if(tab==='shader')asasReferences();
    asasControls(look.fields.filter(f=>f.section&&(tab==='shader'||f.group===tab)));
   }
   // Use the same look, history and persistence without adding a second set
   // of controls to the quick deck.
   const groups=new Map();
   for(const field of look.fields){
    if(!field.detail||slug==='asas-de-luz'&&field.section||tab!=='shader'&&field.group!==tab)continue;
    if(slug==='shader-storm'&&['flockTravel','wingRate'].includes(field.name)&&!(selectedValues.model&256))continue;
    if(!PresetDetails.visible(slug,field.name,selectedValues))continue;
    if(slug==='retro-scope'&&field.name.startsWith('radar')&&!(selectedValues.model&16))continue;
    if(field.name==='liquidTrail'&&!(selectedValues.model&2))continue;
    if(field.name==='orbitalLineWidth'&&typeof Wireframe!=='undefined'&&!Wireframe.hasLines(selectedValues.model))continue;
    if(slug==='retro-scope'&&field.name==='scopeGain'&&(selectedValues.model&16))continue;
    const title=field.section??field.folder;
    if(title){
     if(!groups.has(title))groups.set(title,visualSection(title,true));
     const group=groups.get(title);
     simpleField(field,group.content);
     group.count.textContent=group.content.childElementCount;
    }else simpleField(field);
   }
   if(slug==='relativistic-odyssey'){
    for(const field of look.fields){
     if(['spin','charge','cockpit','visor','vignette','diskMusic','diskPalette'].includes(field.name)||
       api.controls.some(c=>c.field===field)||field.detail||tab!=='shader'&&category(field.name)!==tab)continue;
     if(!PresetDetails.odysseyVisible(field.name,look.values))continue;
     const toggle=field.name==='syncEcho'||field.name==='jets';
     simpleField({...field,bounded:true,options:toggle?['Não','Sim']:field.options});
    }
   }
  }
  if(tab==='shader'&&look.values.journey)journey();
  if(tab==='shader'&&look.milkdrop)milkControls();
  const controls=showFields&&api.controls.filter(({input,field})=>!input.parentElement.hidden&&(tab==='shader'||category(field.name)===tab));
  for(const {field} of controls||[]){
   if(field.section)continue;
   if(tab==='sound'&&field.name==='reactivity'&&(slug==='relativistic-odyssey'||look.fields.some(f=>f.detail&&f.group==='sound')))section('Reação global');
   simpleField(field);
  }
  if(tab==='motion'&&!body.childElementCount){
   body.append(node('small','','Este visual acompanha o sinal em tempo real.'),
    button('Resposta à música','Ajuste a resposta ao sinal de áudio.',()=>navigate('sound','response')));
  }
  if(saturn()&&tab==='motion'){
   const lens=body.querySelector('[data-param="lensZoom"]');
   if(lens)body.prepend(lens);
  }
  if(tab==='filter'){
   selectControl('Renderização',$('render-quality'),'Mais resolução exige mais da GPU. Trocar a qualidade reinicia o visual e mantém a música.');
   switchControl('quality-notices','Mostrar aviso de qualidade reduzida','Ocultar o aviso mantém a adaptação de qualidade ativa.');
  }
  if(tab==='shader'){
   for(const b of document.querySelectorAll('#preset-parameters .text-button,#preset-filters .text-button')){
    if(b.closest('.journey-stops'))continue;
    body.append(button(b.textContent,'Retorna à configuração de partida deste visual.',()=>change(()=>b.click())));
   }
  }
  if(saturn()&&tab==='shader'){
   const trips=body.querySelector('[data-group="saturnTrip"]');
   if(trips){
    const detail=node('details','cs-saturn-details'),content=node('div','cs-saturn-options');
    detail.open=expanded??true;detail.ontoggle=()=>{if(detail.isConnected)sync();};
    const trip=look.values.saturnTrip;
    const caption=trip===2?'Planos de Cassini e controles de voo':[0,5].includes(trip)?'Rotas e controles de voo':'Velocidade e controles de voo';
    detail.append(hint(node('summary','',caption),caption,'Escolha o trajeto e como a nave responde à música.'),content);
    content.append(...[...body.children].filter(child=>child!==trips));
    const lens=look.fields.find(f=>f.name==='lensZoom');
    if(lens)simpleField(lens);
    body.append(detail);
   }
  }
  if(tab==='shader')performanceSection();
  if(tab==='shader'){
   mountColorCards();mountAxisPads();
   search.placeholder=tr('Buscar ajuste');search.setAttribute('aria-label',search.placeholder);
   nav.querySelector('[data-scope=shader] .cs-scope-head').insertBefore(search,reset);
  }
  sync();filterFields();body.scrollTop=scroll;
  if(navFocus)(focused.isConnected?focused:nav.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
  if(bodyFocus)[...body.querySelectorAll('button')].find(el=>el.ariaLabel===focusLabel)?.focus({preventScroll:true});
 }
 document.addEventListener('puts-language-change',()=>{
  clearTimeout(saveSnapshot.timer);
  saveVersion.lastChild.textContent='Salvar';
  note.textContent='';
  if(open&&look)drawVersions();
  build();
 });
 const changesButton=action('filter','Mostrar alterações','',()=>showingChanges?navigate(tab):showChanges());
 changesButton.id='studio-changes';changesButton.hidden=true;heading.insertBefore(changesButton,close);
 let showingChanges=false,milkReady=false;
 const quick=createQuickDeck({begin,finish,cancel,change,dispatch,tr,fmt,icon,bands,busy:()=>!!(gesture||comparing||solo),
  openEditor:key=>$('advanced-flag').dispatchEvent(new CustomEvent('open-advanced',{detail:key})),
  updateList(count){
   changesButton.hidden=!count&&!showingChanges;
   changesButton.title=tr(showingChanges?'Voltar aos ajustes':'Mostrar alterações');
   changesButton.setAttribute('aria-label',changesButton.title);
   changesButton.setAttribute('aria-expanded',String(showingChanges));
   changesButton.replaceChildren(icon(showingChanges?'basic':'filter'),document.createTextNode(String(count)));
   if(showingChanges&&open)renderChanges();
  }
 });
 function renderChanges(){
  const list=node('section','cs-differences'),head=node('h3','',tr(quick.count?'Ajustes avançados ativos':'Sem ajustes avançados ativos'));
  head.tabIndex=-1;list.append(head);
  const items=node('div','cs-difference-items');quick.list(items,Infinity,goToChange);
  list.append(items,button('Voltar aos ajustes','',()=>navigate(tab)));
  if(body.querySelector('.cs-differences')?.isEqualNode(list))return;
  body.replaceChildren(list);body.scrollTop=0;
 }
 function showChanges(key){
  welcome.hidden=true;search.value='';quick.sync();
  if(key){goToChange({key,tab:'shader'});return;}
  showingChanges=true;build(true);quick.sync();
  body.querySelector('.cs-differences h3')?.focus({preventScroll:true});
 }
 function goToChange({key,tab:target,view,index}){
  if(index!=null)bandIndex=index;
  const id=CSS.escape(key);
  const find=()=>body.querySelector('[data-param="'+id+'"],[data-group="'+id+'"],[data-choice-key="'+id+'"]');
  const destination=target==='shader'?category(key):target;
  navigate(destination,view);
  if(destination!==target&&!find()?.getClientRects().length)navigate(target,view);
  const el=find();
  if(!el)return;
  for(let p=el.parentElement;p&&p!==root;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
  const control=el.matches('button')?el:el.querySelector('.cs-input')||el.querySelector('[aria-pressed=true]')||el.querySelector('input,button');
  control?.focus({preventScroll:true});el.scrollIntoView({block:'center'});
 }
 return {show,attach,showChanges,closeQuick:quick.close,feedbackSettings,syncReset,resetLook,chooseVariant,setStageControl,spectrum,afterFrame,get busy(){return !!(gesture||comparing||releaseCue);},get testSignal(){return testSignal;},get pendingShot(){return !!pendingShot;}};
})();
