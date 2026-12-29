// Preserve native values, labels, form events and programmatic changes, including
// dynamically created controls in the visualizer and MilkDrop Lab.
(()=>{
 const labels={
  pt:['Buscar','Limpar','Pronto','Nenhum resultado'],
  en:['Search','Clear','Done','No results'],
  es:['Buscar','Limpiar','Listo','Sin resultados'],
  ar:['بحث','مسح','تم','لا توجد نتائج'],
  zh:['搜索','清除','完成','没有结果'],
  hi:['खोजें','साफ़ करें','हो गया','कोई नतीजा नहीं']
 };
 const words=()=>labels[document.documentElement.lang.split('-')[0]]||labels.en;
 const paths={
  down:'m6 9 6 6 6-6',close:'M6 6l12 12M6 18 18 6',tick:'m4 12 5 5L20 6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  music:'M9 17V6l11-3v11M9 10l11-3M9 17a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0Zm11-3a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0Z',
  rock:'m14 8 5-5 2 2-5 5m-3-1a4 4 0 0 0-5 2c-.6 1.5-3 .4-5 3-2 3 3 9 7 7 3-1 2-4 4-5 2-1 3-3 1-5m-4 3a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0ZM6 16l2 2',
  pop:'m12 2 3 6.5 7 .9-5.2 5 1.3 7-6.1-3.5-6.1 3.5 1.3-7-5.2-5 7-.9Z',
  electronic:'M2 12h4l2-8 4 16 4-16 2 8h4',
  jazz:'M6 4h4l2 12a5 5 0 0 0 10-1l-1-6m-6 1 7-2m-5 2 .6 5a.8.8 0 0 1-1.6.2L14 5Q13 1 8 1L5 2M10 9l-2 .3m3 3-2 .3',
  soul:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 12a6 6 0 0 1 6-6m6 6a6 6 0 0 1-6 6',
  hiphop:'M15 13a5.5 5.5 0 1 0-4-4L3 18l3 3 9-8ZM12 5l7 7M3 21l1-1',
  classical:'M2 5h20v14H2zM7 5v8H5V5m8 0v8h-2V5m8 0v8h-2V5M6 13v6m6-6v6m6-6v6',
  world:'M3 8q9-7 18 0v8q-9 7-18 0zM3 8q9 6 18 0M4 9l4 9 4-7 4 7 4-9M5 2l7 5m7-5-4 4',
  eclectic:'M3 5h3q3 0 6 7t6 7h3m-3-3 3 3-3 3M3 19h3q2 0 4-4m4-6q2-4 4-4h3m-3-3 3 3-3 3',
  favorites:'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z',
  recent:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM12 6v6l4 2',
  all:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  leaf:'M20 3C9 4 2 6 5 17c11 4 14-3 15-14ZM3 21 14 10',
  intense:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  geometry:'M12 2 2 8v9l10 5 10-5V8L12 2ZM2 8l10 5 10-5M12 13v9',
  science:'M8 2h8m-6 0v7l-7 11q0 2 2 2h14q2 0 2-2L14 9V2M7 14h10',
  local:'M2 6h8l2 2h10v12H2z',classic:'M2 4h20v13H2zM7 21h10m-5-4v4',
  night:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  circle:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z'
 };
 const categories={organic:'leaf',calm:'night',worlds:'globe',lounge:'night',milkdrop:'electronic'};
 const el=(tag,cls,text)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!=null)node.textContent=text;
  return node;
 };
 function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('class','pp-icon');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name]||paths.circle);
  svg.append(path);
  return svg;
 }
 const languageRegions={'pt-BR':'BR',en:'US',es:'ES','zh-CN':'CN',hi:'IN',ar:'SA'};
 document.addEventListener('puts-language-change',({detail})=>{
  const select=document.getElementById('language-select');
  if(select)document.getElementById('language-flag').replaceChildren(symbol(select,detail.language));
 });
 function symbol(select,value){
  if(select.id==='language-select')value=languageRegions[value];
  if(select.id==='radio-country'||select.id==='language-select'){
   if(!/^[A-Z]{2}$/.test(value))return icon('globe');
   const flag=el('span','pp-flag',String.fromCodePoint(...[...value].map(c=>127397+c.charCodeAt(0))));
   flag.setAttribute('aria-hidden','true');
   return flag;
  }
  if(select.id==='radio-genre')return icon(value||'music');
  if(select.id==='preset-category')return icon(categories[value]||value);
  if(select.id==='shuffle-interval')return icon(value==='song'?'music':value==='dynamic'?'electronic':'recent');
 }
 const triggers=new WeakMap();
 let current;
 function sync(select){
  const trigger=triggers.get(select);
  if(!trigger)return;
  const choices=[...select.selectedOptions].filter(o=>o.value);
  const first=choices[0]||select.options[0];
  if(!first)return;
  const box=trigger.parentElement,clear=box.querySelector('.pp-clear');
  trigger.replaceChildren(symbol(select,first.value),el('span','pp-label',first.label));
  if(choices.length>1){
   const pair=el('span','pp-pair');
   pair.append(symbol(select,choices[1].value));
   if(choices.length>2)pair.append(el('span','pp-count','+'+(choices.length-2)));
   trigger.append(pair,el('span','pp-count','+'+(choices.length-1)));
  }
  trigger.append(icon('down'));
  const caption=box.previousElementSibling.textContent;
  const summary=choices.map(o=>o.label).join(', ')||first.label;
  trigger.title=summary;
  trigger.setAttribute('aria-label',caption+' · '+summary);
  clear.hidden=!choices.length;
  clear.setAttribute('aria-label',words()[1]+' · '+caption);
  if(current?.select===select)current.refresh();
 }
 function commit(select){
  select.dispatchEvent(new Event('input',{bubbles:true}));
  select.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function multi(select){
  const box=el('div','pp-multi');
  box.dataset.i18nIgnore='';
  const trigger=el('button','pp-trigger'),clear=el('button','pp-clear');
  trigger.type=clear.type='button';
  trigger.id=select.id+'-trigger';
  trigger.setAttribute('aria-haspopup','listbox');
  trigger.setAttribute('aria-expanded','false');
  clear.append(icon('close'));
  select.before(box);
  box.append(select,trigger,clear);
  select.tabIndex=-1;
  select.setAttribute('aria-hidden','true');
  select.multiple=true;
  trigger.onclick=()=>open(select,trigger);
  clear.onclick=()=>{
   select.value='';
   commit(select);
   trigger.focus({preventScroll:true});
  };
  triggers.set(select,trigger);
  select.addEventListener('change',()=>sync(select));
  sync(select);
 }
 const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
 function close(restore=true){
  if(!current)return;
  const {panel,anchor,events,controls}=current;
  current=null;
  events.abort();
  panel.remove();
  anchor.setAttribute('aria-expanded','false');
  if(controls)anchor.setAttribute('aria-controls',controls);
  else anchor.removeAttribute('aria-controls');
  delete document.body.dataset.choicesOpen;
  if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});
 }
 function open(select,anchor=select,typed=''){
  if(anchor===current?.anchor){close();return;}
  close(false);
  if(select.disabled||!select.options.length)return;
  const [find,reset,done,none]=words();
  const multiple=select.multiple;
  const events=new AbortController(),listen={signal:events.signal};
  const panel=el('div','pp-panel'),list=el('div','pp-list');
  panel.id='pp-picker';
  panel.dataset.i18nIgnore='';
  panel.popover='manual';
  list.id='pp-list';
  list.tabIndex=-1;
  list.setAttribute('role','listbox');
  list.setAttribute('aria-label',anchor.getAttribute('aria-label')||select.labels?.[0]?.firstChild?.textContent?.trim()||find);
  if(multiple)list.setAttribute('aria-multiselectable','true');
  let input,clear,active,options=[],signature='',prefix='',lastKey=0;
  const searchable=select.options.length>=9||select.id==='radio-country';
  const pinned=new Set([...select.selectedOptions].map(o=>o.value));
  if(searchable){
   const field=el('div','pp-search');
   input=el('input');
   input.type='search';input.placeholder=find;input.autocomplete='off';input.value=typed;
   input.setAttribute('aria-label',find);
   input.setAttribute('role','combobox');
   input.setAttribute('aria-expanded','true');
   input.setAttribute('aria-controls',list.id);
   input.setAttribute('aria-autocomplete','list');
   input.oninput=()=>draw(true);
   field.append(icon('search'),input);
   panel.append(field);
  }
  panel.append(list);
  if(multiple){
   const bar=el('div','pp-foot'),finish=el('button','pp-done',done);
   clear=el('button','pp-reset',reset);
   finish.type=clear.type='button';
   finish.onclick=()=>close();
   clear.onclick=()=>{select.value='';if(input)input.value='';commit(select);draw(true);};
   bar.append(clear,finish);panel.append(bar);
  }
  const host=anchor.closest('dialog,[popover],#source-panel,#play-panel,.code-control-popover,#deck-actions')||document.fullscreenElement||document.body;
  host.append(panel);
  let aboveAnchor;
  function place(){
   if(!anchor.getClientRects().length){close(false);return;}
   const rect=anchor.getBoundingClientRect(),view=window.visualViewport;
   const x=view?.offsetLeft||0,y=view?.offsetTop||0,w=view?.width||innerWidth,h=view?.height||innerHeight;
   const rtl=getComputedStyle(anchor).direction==='rtl';
   const width=Math.min(w-20,Math.max(rect.width,multiple?308:searchable?282:202));
   const below=y+h-rect.bottom-16,above=rect.top-y-16;
   if(aboveAnchor==null||Math.min(above,below)<140)aboveAnchor=above>below&&below<Math.min(350,panel.scrollHeight);
   const up=aboveAnchor;
   const room=Math.min(h-20,402,Math.max(170,up?above:below));
   panel.style.width=width+'px';
   panel.style.maxHeight=room+'px';
   const alignEnd=select.id==='language-select'?!rtl:multiple?(select.id==='radio-country')!==rtl:rtl;
   panel.style.left=Math.max(x+10,Math.min(x+w-10-width,alignEnd?rect.right-width:rect.left))+'px';
   panel.style.top=Math.max(y+10,Math.min(y+h-10-panel.offsetHeight,up?rect.top-panel.offsetHeight-6:rect.bottom+6))+'px';
   panel.style.transformOrigin=up?'bottom':'top';
  }
  function highlight(row,reveal=false){
   active?.classList.remove('pp-active');
   active=row;
   const owner=document.activeElement===list?list:input||list;
   if(!row){owner.removeAttribute('aria-activedescendant');return;}
   row.classList.add('pp-active');
   owner.setAttribute('aria-activedescendant',row.id);
   if(reveal){
    const top=row.offsetTop-list.offsetTop;
    if(top<list.scrollTop)list.scrollTop=top;
    else if(top+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=top+row.offsetHeight-list.clientHeight;
   }
  }
  function choose(row){
   const option=select.options[row?.dataset.index];
   if(!option||option.disabled||option.parentElement.disabled)return;
   if(!multiple){
    close();
    if(select.selectedIndex!==option.index){select.selectedIndex=option.index;commit(select);}
    return;
   }
   if(!option.value)select.value='';
   else{
    select.options[0].selected=false;
    option.selected=!option.selected;
    if(!select.selectedOptions.length)select.value='';
   }
   commit(select);
   if(current?.panel!==panel)return;
   if(document.activeElement===input)input.select();
   else list.focus({preventScroll:true});
  }
  function draw(resetScroll=false){
   const query=fold(input?.value||''),fragment=document.createDocumentFragment();
   const position=list.scrollTop;
   let group;
   options=[];
   const rows=[...select.options];
   if(select.id==='radio-country'&&/^[a-z]{2}$/.test(query)){
    const code=query.toUpperCase();
    rows.sort((a,b)=>Number(b.value===code)-Number(a.value===code));
   }else if(multiple&&!query){
    const rank=o=>!o.value?0:pinned.has(o.value)?1:2;
    rows.sort((a,b)=>rank(a)-rank(b));
   }
   for(const option of rows){
    const parent=option.parentElement;
    if(option.hidden||parent.hidden)continue;
    if(query&&!fold(option.label+' '+(select.id==='radio-country'?option.value:'')).includes(query))continue;
    if(parent.tagName==='OPTGROUP'&&group!==parent){
     group=parent;fragment.append(el('div','pp-group',parent.label));
    }
    const row=el('div','pp-option');
    row.id='pp-option-'+option.index;
    row.dataset.index=option.index;
    row.setAttribute('role','option');
    row.setAttribute('aria-selected',String(option.selected));
    if(option.disabled||parent.disabled)row.setAttribute('aria-disabled','true');
    else options.push(row);
    const glyph=symbol(select,option.value);
    if(glyph)row.append(glyph);
    const label=el('span','pp-text',option.label);label.dir='auto';
    if(option.lang)label.lang=option.lang;
    row.append(label);
    if(select.id==='radio-country'&&option.value)row.append(el('span','pp-iso',option.value));
    const check=el('span','pp-check');check.append(icon('tick'));row.append(check);
    fragment.append(row);
   }
   if(!fragment.childNodes.length)fragment.append(el('div','pp-empty',none));
   list.replaceChildren(fragment);
   list.scrollTop=resetScroll?0:position;
   highlight(query?options[0]:options.find(row=>row.getAttribute('aria-selected')==='true')||options[0]);
   if(panel.matches(':popover-open'))place();
  }
  function refresh(){
   const next=JSON.stringify([...select.options].map(o=>[o.value,o.label,o.disabled]));
   if(next!==signature){signature=next;draw();}
   else for(const row of options)row.setAttribute('aria-selected',String(select.options[row.dataset.index].selected));
   if(clear)clear.disabled=!select.value;
  }
  function key(event){
   const k=event.key;
   if(event.isComposing)return;
   if(k==='Tab'&&!multiple){
    // Resume normal tab order at the originating control.
    close();
    return;
   }
   if(k==='Tab')return;
   event.stopPropagation();
   if(k==='Escape'){event.preventDefault();close();return;}
   if(event.target.closest('button'))return;
   if(input&&event.target===list&&k.length===1&&k!==' '&&!event.metaKey&&!event.ctrlKey){
    event.preventDefault();
    input.focus({preventScroll:true});
    input.value+=k;
    draw(true);
    return;
   }
   if(k==='Enter'||k===' '&&event.target!==input){
    event.preventDefault();choose(active);return;
   }
   let index=options.indexOf(active);
   if(k==='ArrowDown'||k==='ArrowUp')index+=k==='ArrowDown'?1:-1;
   else if(k==='Home'&&event.target!==input)index=0;
   else if(k==='End'&&event.target!==input)index=options.length-1;
   else if(!input&&k.length===1&&!event.altKey&&!event.ctrlKey&&!event.metaKey){
    const now=performance.now();
    prefix=(now-lastKey<650?prefix:'')+fold(k);lastKey=now;
    index=options.findIndex(node=>fold(node.querySelector('.pp-text').textContent).startsWith(prefix));
    if(index<0)return;
   }else return;
   event.preventDefault();
   highlight(options[Math.max(0,Math.min(index,options.length-1))],true);
  }
  current={anchor,panel,select,events,refresh,key,controls:anchor.getAttribute('aria-controls')};
  anchor.setAttribute('aria-controls',list.id);
  anchor.setAttribute('aria-expanded','true');
  document.body.dataset.choicesOpen='';
  refresh();
  list.onpointermove=e=>{
   const row=e.target.closest('[role=option]:not([aria-disabled])');
   if(e.pointerType==='mouse'&&row&&active!==row)highlight(row);
  };
  list.onmousedown=e=>e.preventDefault();
  list.onclick=e=>choose(e.target.closest('[role=option]'));
  panel.showPopover();
  panel.addEventListener('toggle',e=>{
   if(e.newState==='closed'&&current?.panel===panel)close(false);
  },listen);
  const watch=new ResizeObserver(()=>{if(!anchor.getClientRects().length)close(false);});
  watch.observe(anchor);
  events.signal.addEventListener('abort',()=>watch.disconnect(),{once:true});
  place();
  const target=input&&(!matchMedia('(pointer:coarse)').matches||typed)?input:list;
  target.focus({preventScroll:true});
  if(active)highlight(active,!multiple);
  window.addEventListener('resize',place,listen);
  window.visualViewport?.addEventListener('resize',place,listen);
  document.addEventListener('scroll',e=>{if(!panel.contains(e.target))place();},{capture:true,...listen});
  document.addEventListener('focusin',e=>{if(!panel.contains(e.target)&&e.target!==anchor)close(false);},listen);
  host.addEventListener('close',()=>close(false),listen);
  document.addEventListener('fullscreenchange',()=>close(false),listen);
 }
 if(!HTMLElement.prototype.showPopover)return;
 window.PutsChoices={sync,multi};
 function candidate(target){
  const select=target.closest?.('select:not([hidden]):not([multiple]):enabled');
  return select&&select.size<=1&&select.options.length?select:null;
 }
 window.addEventListener('pointerdown',event=>{
  if(current&&!current.panel.contains(event.target)&&!current.anchor.contains(event.target))close(false);
 },true);
 window.addEventListener('mousedown',event=>{
  if(event.button===0&&candidate(event.target))event.preventDefault();
 },true);
 window.addEventListener('click',event=>{
  const select=candidate(event.target);
  if(select){event.preventDefault();open(select);}
 },true);
 window.addEventListener('keydown',event=>{
  if(current&&!current.panel.isConnected)close(false);
  if(current){current.key(event);return;}
  const select=candidate(event.target);
  if(!select||event.metaKey||event.ctrlKey||event.isComposing)return;
  if(['Enter',' ','ArrowDown','ArrowUp','F4'].includes(event.key)||event.key.length===1&&select.options.length>=9){
   event.preventDefault();event.stopPropagation();
   open(select,select,event.key.length===1&&event.key!==' '?event.key:'');
  }
 },true);
 document.addEventListener('puts-language-change',()=>close(false));
})();
