// A small view of the same controls used by ControlStudio. No separate saved state.
globalThis.createQuickDeck=({begin,finish,cancel,change,dispatch,tr,fmt,icon,openEditor,bands,busy,updateList})=>{
 const $=id=>document.getElementById(id);
 const slots=$('quick-slots'),picker=$('model-picker'),popup=$('quick-editor');
 const light=$('quick-light'),lighting=$('stage-lighting');
 const flag=$('advanced-flag'),tip=$('advanced-preview');
 const labelOf=el=>el.getAttribute('aria-label')||el.textContent;
 const node=(tag,text,cls)=>{
  const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;
 };
 const button=(name,fn)=>{
  const b=node('button');b.type='button';b.setAttribute('aria-label',name);b.onclick=fn;return b;
 };
 const milkFields={
  zoom:['Zoom',.06,.001],rot:['Rotação',.08,.001],warp:['Distorção',1,.01],
  wave_scale:['Escala da onda',1,.01],decay:['Persistência',.06,.001]
 };
 let look,api,slug,positions,keys,sources,groups,fields,rows=[],anchor,dragging=false,timer,refreshPending=false;
 const visible=el=>el&&!el.hidden&&!el.closest('.look-row[hidden]:not([data-saturn-detail])');
 const active=el=>el.getAttribute('aria-pressed')==='true';
 const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
 const describe=(f,v)=>sources?.has(f.name)&&f.min===0&&f.max===1?tr(v?'Ativado':'Desativado'):f.options?.[v-f.min]!=null?tr(f.options[v-f.min]):fmt(v)+(f.unit?tr(f.unit):f.name==='hue'?'°':['saturation','reactivity','light','motion','uniform:cintilancia','iceDust','iceFog','lensZoom'].includes(f.name)?'×':'');
 const lightingName=()=>tr(lighting.selectedOptions[0].text);
 function syncLighting(){
  light.replaceChildren(icon(lighting.value),node('span',lightingName()));
  light.title=tr('Iluminação do palco')+' · '+lightingName();
  light.setAttribute('aria-label',light.title);
  pressed(light,lighting.value!=='normal');
 }
 light.onclick=()=>change(()=>dispatch(lighting,lighting.options[(lighting.selectedIndex+1)%lighting.length].value),false);
 function close(restore=false){
  if(dragging){dragging=false;finish();}
  if(anchor)api.clearPreview();
  if(popup.matches(':popover-open'))popup.hidePopover();
  anchor?.setAttribute('aria-expanded','false');
  if(restore&&anchor?.isConnected)anchor.focus({preventScroll:true});
  anchor=null;
 }
 function position(el,target){
  const box=target.getBoundingClientRect(),scale=el.getBoundingClientRect().width/el.offsetWidth||1;
  const w=el.offsetWidth*scale,h=el.offsetHeight*scale;
  el.style.left=Math.max(8,Math.min(innerWidth-w-8,box.left+(box.width-w)/2))/scale+'px';
  const top=box.top>h+10?box.top-h-7:Math.min(innerHeight-8-h,box.bottom+7);
  el.style.top=Math.max(8,top)/scale+'px';
 }
 function edit(b,title,render){
  if(anchor===b){close(true);return;}
  close();anchor=b;
  b.setAttribute('aria-expanded','true');
  popup.replaceChildren(node('strong',title));popup.setAttribute('aria-label',title);
  render();
  popup.showPopover();position(popup,b);
  (popup.querySelector('[aria-pressed=true]')||popup.querySelector('input,button'))?.focus({preventScroll:true});
 }
 document.addEventListener('pointerdown',e=>{
  if(anchor&&!anchor.contains(e.target)&&!popup.contains(e.target))close();
 },true);
 document.addEventListener('focusin',e=>{
  if(anchor&&!anchor.contains(e.target)&&!popup.contains(e.target))close();
 });
 popup.addEventListener('toggle',e=>{if(e.newState==='closed'&&!popup.matches(':popover-open'))close();});
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(anchor){
   e.preventDefault();e.stopImmediatePropagation();
   if(dragging){dragging=false;cancel();}
   close(true);
  }else if(!tip.hidden){hideTip();e.preventDefault();e.stopImmediatePropagation();}
 },true);
 popup.addEventListener('keydown',e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.stopPropagation();
  if(e.target.tagName!=='BUTTON')return;
  e.preventDefault();
  const list=[...popup.querySelectorAll('button')],step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
  list[(list.indexOf(e.target)+step+list.length)%list.length].focus();
 });
 function options(b,title,items){
  edit(b,title,()=>{
   const grid=node('div',null,'quick-grid');
   for(const item of items){
    const choice=button(item.label,()=>{
     close(true);
     if(item.external)item.pick();
     else change(item.pick,false);
    });
    pressed(choice,item.selected);
    const art=item.source?.querySelector('svg,img');
    if(art)choice.append(art.cloneNode(true));
    choice.append(node('span',item.label));
    if(item.source)api.bindEffectPreview(item.source,choice);
    grid.append(choice);
   }
   popup.append(grid);
  });
 }
 function slider(b,f,value,reset,write){
  edit(b,tr(f.label),()=>{
   const input=node('input'),output=node('output');
   input.id='quick-range';input.type='range';input.dir='ltr';
   input.min=Math.min(f.suggested?.min??f.min,value,reset);
   input.max=Math.max(f.suggested?.max??f.max,value,reset);
   input.step=f.step;input.value=value;
   input.setAttribute('aria-label',tr(f.label));
   const display=v=>{output.textContent=describe(f,v);input.setAttribute('aria-valuetext',output.textContent);};
   const restore=button(tr('Restaurar {label}',{label:tr(f.label)}),()=>{
    change(()=>write(reset),false);input.value=reset;display(reset);
   });
   restore.append(icon('reset'));restore.title=restore.getAttribute('aria-label');
   input.oninput=()=>{
    if(!dragging){begin();dragging=true;}
    write(input.valueAsNumber);display(input.valueAsNumber);
   };
   input.onchange=()=>{if(dragging){dragging=false;finish();}};
   input.onpointercancel=()=>{if(dragging){dragging=false;cancel();close(true);}};
   display(value);
   const row=node('div',null,'quick-track');row.append(input,output,restore);popup.append(row);
  });
 }
 function attach(next){
  close();hideTip();look=next;api=look.controls;slug=PutsPerformance.slugOf(look.key);
  fields=new Map(look.fields.map(f=>[f.name,f]));
  groups=new Map([...picker.querySelectorAll('.model-options')].filter(g=>g.children.length&&g.dataset.choiceKey).map(g=>[g.dataset.choiceKey,g]));
  sources=new Map(api.choices.filter(c=>c.toggles).map(c=>[c.button.dataset.choiceKey,c.button]));
  const custom=()=>[...groups.keys(),...sources.keys(),...PutsPerformance.selection(look).lead.filter(k=>fields.has(k))].slice(0,4).join(' ');
  const spec=Object.hasOwn(QuickProfiles,slug)?QuickProfiles[slug]:custom();
  positions=spec.split(' ').filter(Boolean).map(s=>s.split('/'));
  keys=new Set(positions.flat());
  // Keep the original visual selector (thumbnails, shortcuts and gestures).
  // Other groups stay mounted as the studio's command sources.
  for(const g of picker.querySelectorAll('.model-options')){
   const row=g.closest('.look-row'),key=g.dataset.choiceKey;
   const primary=keys.has(key)&&g.id==='quick-model'&&!g.hasAttribute('data-multiple');
   const subtype=slug==='vfd'&&key?.startsWith('model:')&&keys.has(key);
   row.toggleAttribute('data-basic-row',primary||subtype);
   row.toggleAttribute('data-minimal',keys.has(key)||[...g.children].some(b=>keys.has(b.dataset.choiceKey)));
   for(const b of g.children)b.toggleAttribute('data-secondary',g.hasAttribute('data-multiple')&&!keys.has(b.dataset.choiceKey));
  }
  slots.replaceChildren();sync();
 }
 function milkAllowed(k){
  const info=MilkDrop.liveControls.get(look.values);
  if(info?.frame&&(!Number.isFinite(info.frame[k])||k==='decay'&&info.customWarp&&!/\bdecay\b/.test(info.warpSource||'')||
    (k.startsWith('echo_')||k==='gammaadj')&&info.customComp))return false;
  const edits={...look.values.milkAdjustments};
  for(const prefix of ['','offset:','factor:'])delete edits[prefix+k];
  return PresetDetails.milkVisible(slug,k==='echo_orient'?'echo_zoom':k,edits);
 }
 function applicable(f,values){
  const name=f.name,model=values.model;
  if(!PresetDetails.visible(slug,name,values))return false;
  if(slug==='relativistic-odyssey'&&!PresetDetails.odysseyVisible(name,values))return false;
  if(slug==='retro-scope'&&(name==='scopeGain'&&(model&16)||name.startsWith('radar')&&!(model&16)))return false;
  if(slug==='shader-storm'){
   if(['flockTravel','wingRate'].includes(name)&&!(model&256))return false;
   if(['rain','rainLevel'].includes(name)&&!(model&16))return false;
   if(name==='flash'&&(!(model&64)||$('reduce-stage-motion').checked))return false;
   if(name==='sensitivity'&&!(model&96))return false;
  }
  if(name==='liquidTrail'&&!(model&2))return false;
  if(name==='orbitalLineWidth'&&typeof Wireframe!=='undefined'&&!Wireframe.hasLines(model))return false;
  return true;
 }
 function control(key,values,defaults){
  const group=groups.get(key),source=sources.get(key),f=fields.get(key);
  if(f&&!applicable(f,values))return;
  if(source){
   if(!visible(source))return;
   return {label:labelOf(source),on:active(source),source,run:()=>change(()=>source.click(),false)};
  }
  if(group){
   if(!visible(group)||group.closest('[data-basic-row]'))return;
   const items=[...group.children].filter(x=>!x.hidden).map(x=>({label:labelOf(x),source:x,selected:active(x),pick:()=>x.click(),external:key==='mandala'}));
   if(items.length<2)return;
   const label=labelOf(group);
   return {label,value:items.find(i=>i.selected)?.label,run:b=>options(b,label,items)};
  }
  if(key==='resetDrawing')return {label:tr('Reiniciar desenho'),run:()=>$('preset-filters').querySelector('.text-button').click()};
  if(key==='pace'){
   const el=$('journey-pace');if(!el||el.disabled)return;
   const label=tr('Ritmo do viajante');
   return {label,value:el.selectedOptions[0].text,run:b=>options(b,label,[...el.options].map(o=>({label:o.text,selected:o.selected,pick:()=>dispatch(el,o.value)})))};
  }
  if(key.startsWith('milk:')){
   const k=key.slice(5);
   const m=look.values.milkAdjustments;
   if(!m||!milkFields[k]||!milkAllowed(k))return;
   const [label,max,step]=milkFields[k],delta='offset:'+k;
   if(m[k]!=null||m['factor:'+k]!=null)return {label:tr(label),value:tr('Ajuste avançado'),run:()=>openEditor(key)};
   const v=m[delta]??0;
   return {label:tr(label),value:v?(v>0?'+':'')+fmt(v):tr('Fórmula'),run:b=>slider(b,{label,min:-max,max,step},v,0,n=>{
    if(n)m[delta]=n;else delete m[delta];
   })};
  }
  if(!f||!Number.isFinite(values[key]))return;
  const v=values[key],label=tr(f.label),value=describe(f,v);
  if(f.options)return {label,value,run:b=>options(b,label,f.options.map((l,i)=>({label:tr(l),selected:v===i+f.min,pick:()=>api.set(f,i+f.min)})))};
  return {label,value,run:b=>slider(b,f,v,defaults[key]??f.value,n=>api.set(f,n))};
 }
 function paintSlots(values,defaults){
  const children=[];
  for(const [index,position] of positions.entries()){
   const wrap=node('div',null,'quick-pair');wrap.dataset.slot=index+1;
   for(const key of position){
    const spec=control(key,values,defaults);if(!spec)continue;
    const {label,value,source,on,run}=spec;
    let b=slots.querySelector('[data-quick="'+CSS.escape(key)+'"]');
    if(!b){
     b=button(label);b.dataset.quick=key;
     if(source){
      api.bindEffectPreview(source,b);
      const art=source.querySelector('svg');if(art)b.append(art.cloneNode(true));
      if(source.ariaKeyShortcuts)b.ariaKeyShortcuts=source.ariaKeyShortcuts;
     }
     b.append(node('span'),node('small'));
    }
    b.onclick=()=>run(b);
    const title=value?label+' · '+value:label;
    if(b.title!==title){
     b.title=title;b.setAttribute('aria-label',title);
     b.querySelector('span').textContent=label;b.querySelector('small').textContent=value??'';
    }
    if(on!==undefined)pressed(b,on);
    if(value!=null){b.setAttribute('aria-controls',popup.id);b.setAttribute('aria-expanded',String(b===anchor));}
    children.push([index,b,wrap]);
   }
  }
  // Avoid detaching a pressed or focused button during a gesture.
  if(children.map(c=>c[1].dataset.quick).join(' ')!==slots.dataset.order||!slots.children.length){
   const focused=document.activeElement;
   for(const [,b,wrap] of children)wrap.append(b);
   slots.replaceChildren(...new Set(children.map(c=>c[2])));
   slots.dataset.order=children.map(c=>c[1].dataset.quick).join(' ');
   if(slots.contains(focused))focused.focus({preventScroll:true});
   if(anchor&&!anchor.isConnected)close();
  }
  slots.hidden=!children.length;
  queueFit();
 }
 // Keep the normal profile stable for the change indicator. Only the visible
 // shortcuts depend on space, including font, zoom and contextual row changes.
 const heading=slots.closest('.visual-heading'),header=document.querySelector('.app-header');
 let fitting;
 function queueFit(){
  if(fitting)return;
  fitting=requestAnimationFrame(()=>{
   fitting=0;
   if(slots.hidden||heading.dataset.settingsLevel!=='1'||picker.hasAttribute('data-expanded'))return;
   const pairs=[...slots.children];
   for(const p of pairs)p.hidden=false;
   const top=Math.max(0,header.getBoundingClientRect().bottom);
   while(pairs.length){
    const r=heading.getBoundingClientRect(),s=slots.getBoundingClientRect();
    if((!r.width||r.top>=top-1&&heading.scrollHeight<=heading.clientHeight+2)&&s.top>=top-1&&s.bottom<=innerHeight+1&&slots.scrollWidth<=slots.clientWidth+2)break;
    pairs.pop().hidden=true;
   }
   if(anchor&&!anchor.offsetWidth)close();
   if(anchor)position(popup,anchor);
  });
 }
 const sizeObserver=new ResizeObserver(queueFit);
 for(const el of [header,heading,picker,slots])sizeObserver.observe(el);

 const globals={
  'visual-brightness':['Brilho do palco','palette'],'visual-speed':['Velocidade geral','mode'],
  'stage-tempo':['Câmera lenta','mode'],gain:['Ganho global','sound'],smooth:['Suavização','sound'],
  'amplitude-scale':['Curva de amplitude','sound'],'amplitude-curve':['Compressão log','sound'],
  'band-layout':['Agrupamento','sound'],'band-ceiling':['Corte dos agudos','sound'],
  'render-quality':['Renderização','filter']
 };
 function differences(values,base){
  const result=[];
  const add=(key,label,from,to,global=false,tab='shader',view,index)=>{
   result.push({key,label:tr(label),from,to,global,tab,view,index});
  };
  for(const [id,[title,tab]] of Object.entries(globals)){
   if(id==='amplitude-curve'&&$('amplitude-scale').value!=='log')continue;
   const el=$(id),option=el.options&&([...el.options].find(o=>o.defaultSelected)||el.options[0]);
   const def=option?.value??el.defaultValue;
   if(el.value===def)continue;
   const format=v=>['smooth','visual-brightness'].includes(id)?fmt(+v*100)+'%':fmt(+v)+(id==='amplitude-curve'?'':'×');
   add(id==='gain'?'input-gain':id,title,option?option.text:format(def),option?el.selectedOptions[0].text:format(el.value),true,tab,'input');
  }
  const motion=$('reduce-stage-motion');
  if(!motion.hasAttribute('data-follow-system'))add(motion.id,'Reduzir movimento',tr('Padrão do sistema'),tr(motion.checked?'Ativado':'Desativado'),true,'mode');
  const bool=v=>tr(v?'Ativado':'Desativado');
  for(const [i,b] of bands().entries()){
   for(const [key,title,def,v] of [['band-low','Início da faixa',b.defaultLow,b.low],['band-high','Fim da faixa',b.defaultHigh,b.high],
    ['band-gain','Sensibilidade da banda',1,b.gain],['band-enabled','Faixa ativa',true,b.enabled]]){
    if(def===v)continue;
    const format=n=>typeof n==='boolean'?bool(n):fmt(n)+(key==='band-gain'?'×':' Hz');
    add(key,tr(title)+' · '+(i+1),format(def),format(v),true,'sound','band',i);
   }
  }
  const osc=look.modulator;
  const mod=m=>m?tr(PresetDetails.motionModes[m.mode]??m.mode)+' · '+fmt(m.amplitude)+' / '+fmt(m.period)+' s / '+fmt(m.phase)+'°':tr('Fixo');
  for(const f of look.fields){
   const k=f.name;
   if(!applicable(f,values))continue;
   const global=api.sharedFields.has(k)&&!look.variations[look.selectedStyle].local;
   const changed=!keys.has(k)&&Number.isFinite(values[k])&&Number.isFinite(base[k])&&Math.abs(values[k]-base[k])>1e-9;
   const modded=osc?.accepts(k)&&!osc.matchesField(k);
   if(!changed&&!modded)continue;
   const display=(v,m)=>[changed?describe(f,v):'',modded?mod(m):''].filter(Boolean).join(' · ');
   add(k,f.label,display(base[k],osc?.defaults()[k]),display(values[k],osc?.read()[k]),global,global?'sound':'shader','response');
  }
  const reference=look.randomized?look.initialModelValue:look.defaultModel;
  const {enabled,selected,value}=look.options;
  for(const c of api.choices){
   if(c.field||c.family||!visible(c.button)||typeof c.id!=='number')continue;
   const group=c.button.parentElement;
   if(c.toggles){
    const k=c.button.dataset.choiceKey;
    if(keys.has(k)||!enabled||enabled(value,c.id)===enabled(reference,c.id))continue;
    add(k,labelOf(c.button),bool(enabled(reference,c.id)),bool(enabled(value,c.id)));
   }else if(c.id===selected(value,c.ids)&&!keys.has(group.dataset.choiceKey)){
    const original=selected(reference,c.ids);
    if(original===c.id)continue;
    const source=group.children[c.ids.indexOf(original)];
    if(source)add(group.dataset.choiceKey,labelOf(group),labelOf(source),labelOf(c.button));
   }
  }
  if(values.journey){
   for(const k of ['character','action','stay','journey-route']){
    const v=values.journey[k],d=api.journeyDefaults[k];
    if(v==null||v===d)continue;
    if(k==='journey-route'){
     if(values.journey.travel==='custom')add(k,'Sequência personalizada',d,v);
     continue;
    }
    const el=$('journey-'+k);
    if(!el||el.disabled||el.parentElement.hidden)continue;
    add(el.id,el.parentElement.firstChild.textContent,[...el.options].find(o=>o.value===d)?.text??d,el.selectedOptions[0].text);
   }
  }
  if(look.milkdrop){
   const edits=look.values.milkAdjustments,colors=['wave_r','wave_g','wave_b'];
   const names={echo_alpha:'Opacidade do eco',echo_zoom:'Zoom do eco',echo_orient:'Espelho do eco',wave_a:'Opacidade da onda',wave_smoothing:'Suavização da onda',gammaadj:'Luz de saída'};
   for(const [raw,v] of Object.entries(edits)){
    const k=raw.split(':').at(-1),key='milk:'+k;
    if(colors.includes(k)||!milkAllowed(k)||raw.startsWith('offset:')&&keys.has(key))continue;
    const label=milkFields[k]?.[0]||names[k]||MilkDrop.controlRanges.find(f=>f.key===k)?.label||k;
    const mode=raw.startsWith('factor:')?'Multiplicar':raw.startsWith('offset:')?'Somar':'Fixar';
    add(key,label,tr('Fórmula'),tr(mode)+' '+fmt(v));
   }
   if(colors.some(k=>edits[k]!=null)&&milkAllowed('wave_a')&&edits.wave_a!==0){
    add('milk:wave','Cor da onda',tr('Fórmula'),colors.map(k=>edits[k]!=null?fmt(edits[k]):'–').join(' / '));
   }
  }
  return result.sort((a,b)=>Number(b.global)-Number(a.global));
 }
 function list(host,limit,go){
  host.replaceChildren();let scope;
  for(const item of rows.slice(0,limit)){
   if(scope!==item.global){
    scope=item.global;
    host.append(node('strong',scope?tr('Global'):$('visual-title').textContent||tr('Ajustes do visual')));
   }
   const text=item.from+' → '+item.to;
   const line=go?button(item.label+' · '+text,()=>go(item)):node('div');
   line.append(node('span',item.label),node('bdi',text));
   host.append(line);
  }
  if(rows.length>limit)host.append(node('small',tr('Mais {count} ajustes',{count:rows.length-limit})));
 }
 function hideTip(){clearTimeout(timer);if(tip.matches(":popover-open"))tip.hidePopover();tip.hidden=true;}
 function showTip(){
  if(!rows.length||flag.hidden)return;
  clearTimeout(timer);list(tip,4);tip.hidden=false;if(!tip.matches(":popover-open"))tip.showPopover();position(tip,flag);
 }
 function delayHide(){clearTimeout(timer);timer=setTimeout(hideTip,160);}
 flag.onpointerenter=e=>{if(e.pointerType==='mouse')showTip();};
 flag.onfocus=showTip;flag.onblur=flag.onpointerleave=delayHide;
 tip.onpointerenter=()=>clearTimeout(timer);tip.onpointerleave=delayHide;
 flag.onclick=()=>{hideTip();openEditor();};
 function sync(){
  if(!look||busy()||look.previewingStyle)return;
  const snapshot=api.capture(),values={...look.values,...snapshot.values,model:snapshot.model},base=look.fieldDefaults();
  syncLighting();paintSlots(values,base);
  rows=slug==='reprise'?[]:differences(values,base);
  flag.hidden=!rows.length||$('settings-toggle').dataset.settingsLevel==='2';
  const count=rows.length===1?tr('1 ajuste avançado ativo'):tr('{count} ajustes avançados ativos',{count:rows.length});
  flag.setAttribute('aria-label',count+'. '+tr('Abrir configurações avançadas'));
  if(flag.hidden)hideTip();else if(!tip.hidden)showTip();
  updateList(rows.length);
 }
 function schedule(){
  if(refreshPending)return;
  refreshPending=true;queueMicrotask(()=>{refreshPending=false;sync();});
 }
 for(const e of ['avs-look-change','avs-preset-model-change','puts-language-change','avs-preset-presented'])document.addEventListener(e,schedule);
 for(const id of [...Object.keys(globals),'reduce-stage-motion','stage-lighting'])$(id).addEventListener('change',schedule);
 window.addEventListener('resize',()=>{queueFit();if(!tip.hidden)position(tip,flag);});
 return {attach,close,sync,schedule,list,get count(){return rows.length;}};
};

