import { t } from './i18n';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { controlTokens, renderNumber, signalChoices, sliderDomain, type ControlToken } from './controlTokens';
import type { Address } from './preset';
import { entryFor } from './reference';
import { showHelp } from './formulaHelp';

export type ExperimentPhase = 'change' | 'commit';
let dismissActive: (()=>void)|undefined;

function labeled<K extends keyof HTMLElementTagNameMap>(tag:K,key:string) {
  const node=element(tag,t(key));
  node.dataset.label=key;
  return node;
}
function ariaLabel(node:HTMLElement,key:string) {
  node.dataset.aria=key;
  node.setAttribute('aria-label',t(key));
}

function element<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  return node;
}

export function installCodeControls(editor:monaco.editor.IStandaloneCodeEditor,options:{
  address:()=>Address; enabled:()=>boolean; experiment:(text:string,phase:ExperimentPhase)=>void;
  audition:(text:string|null)=>void;
}) {
  const root=element('div');
  root.className='code-control-popover';
  root.setAttribute('role','group');
  const decorations=editor.createDecorationsCollection();
  let active: {model:monaco.editor.ITextModel;token:ControlToken;end:number;dirty:boolean}|undefined;
  let cached:{model:monaco.editor.ITextModel;version:number;tokens:ControlToken[]}|undefined;
  let opening=0,closing=0;
  let editing=false,dragging=false;
  let pointerInside=false;
  let pendingOffset=-1;
  let auditioning=false;
  function stopPreview() {
    if(!auditioning) return;
    auditioning=false;
    options.audition(null);
  }

  function finish() {
    if(!active?.dirty) return;
    active.dirty=false;
    editor.pushUndoStop();
    if(editor.getModel()===active.model) options.experiment(active.model.getValue(),'commit');
  }

  function close() {
    window.clearTimeout(opening);
    window.clearTimeout(closing);
    pendingOffset=-1;
    stopPreview();
    finish();
    active=undefined;
    dragging=false;
    pointerInside=false;
    if(dismissActive===close) dismissActive=undefined;
    decorations.clear();
    root.remove();
    window.removeEventListener('pointerup',pointerUp);
    window.removeEventListener('pointercancel',pointerUp);
    window.removeEventListener('pointerdown',outside,true);
    window.removeEventListener('scroll',scroll,true);
    window.removeEventListener('resize',anchor);
  }

  function closeSoon() {
    window.clearTimeout(opening);
    pendingOffset=-1;
    window.clearTimeout(closing);
    closing=window.setTimeout(()=>{
      if(!pointerInside&&!root.contains(document.activeElement)&&!dragging) close();
    },180);
  }

  function tokenAt(model:monaco.editor.ITextModel,offset:number) {
    const version=model.getVersionId();
    if(cached?.model!==model || cached.version!==version) {
      cached={model,version,tokens:controlTokens(model.getValue(),options.address(),true)};
    }
    const tokens=cached.tokens;
    let low=0,high=tokens.length;
    while(low<high) {
      const mid=(low+high)>>>1;
      if(tokens[mid].end<offset) low=mid+1; else high=mid;
    }
    const token=tokens[low];
    return token && token.start<=offset ? token : undefined;
  }

  function anchor() {
    const dom=editor.getDomNode();
    if(!dom||!active) return;
    const {model,token}=active;
    const start=model.getPositionAt(token.start);
    const rect=dom.getBoundingClientRect();
    const position=editor.getScrolledVisiblePosition(start);
    if(!position || rect.width===0 || position.top<0 || position.top>=rect.height) {close();return;}
    const lineTop=rect.top+position.top;
    if(lineTop<0||lineTop>=window.innerHeight) {close();return;}
    const panel=(dom.closest('.editor-panel')??dom).getBoundingClientRect();
    const left=Math.max(4,panel.left+6);
    const right=Math.min(window.innerWidth-4,panel.right-6);
    const top=Math.max(4,panel.top+4);
    const bottom=Math.min(window.innerHeight-4,panel.bottom-4);
    const below=lineTop+position.height+2;
    const spaceBelow=bottom-below;
    const spaceAbove=lineTop-top-2;
    if(right<=left||Math.max(spaceBelow,spaceAbove)<=0){close();return;}
    root.style.maxWidth=`${right-left}px`;
    root.style.maxHeight='';
    const above=root.offsetHeight>spaceBelow&&spaceAbove>spaceBelow;
    root.style.maxHeight=`${above?spaceAbove:spaceBelow}px`;
    root.style.left=`${Math.max(left,Math.min(right-root.offsetWidth,rect.left+position.left-8))}px`;
    root.style.top=`${above?lineTop-root.offsetHeight-2:below}px`;
  }

  function mark() {
    if(!active) return;
    const {model,token,end}=active;
    const start=model.getPositionAt(token.start);
    const finish=model.getPositionAt(end);
    decorations.set([{range:monaco.Range.fromPositions(start,finish),options:{
      inlineClassName:'code-control-token',stickiness:monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
    }}]);
  }

  function replace(text:string,immediate=false) {
    if(!active || editor.getModel()!==active.model) return;
    const {token,model,end}=active;
    const before=model.getPositionAt(token.start);
    const after=model.getPositionAt(end);
    const range=monaco.Range.fromPositions(before,after);
    if(model.getValueInRange(range)===text) return;
    if(!active.dirty) editor.pushUndoStop();
    editing=true;
    try {
      if(!editor.executeEdits('milk-control',[{range,text,forceMoveMarkers:true}])) return;
      active.end=token.start+text.length;
      active.dirty=true;
      mark();
      anchor();
    } finally {editing=false;}
    if(immediate) finish(); else options.experiment(model.getValue(),'change');
  }

  function show(model:monaco.editor.ITextModel,token:ControlToken,focus=false) {
    if(editor.getModel()!==model||!options.enabled()) return;
    if(active?.model===model&&active.token.start===token.start) {
      if(focus) root.querySelector<HTMLElement>('[data-primary]')?.focus();
      return;
    }
    close();
    dismissActive?.();
    dismissActive=close;
    active={model,token,end:token.end,dirty:false};
    root.replaceChildren();
    root.classList.toggle('formula-picker',token.kind==='function');
    const title=element('div');
    title.className='code-control-heading';
    const label=token.kind==='variable'?element('span',token.text):
      token.kind==='number'&&token.assignment?element('span',token.assignment):labeled('span',token.kind==='number'?'Valor':'Função');
    const restore=labeled('button','Restaurar');
    restore.type='button';
    title.append(label,restore);
    root.append(title);
    ariaLabel(root,token.kind==='number'?'Editar valor no código':token.kind==='variable'?'Editar variável no código':'Trocar função no código');

    if(token.kind==='function') {
      const grid=element('div');
      grid.className='formula-choices';
      grid.setAttribute('role','group');
      ariaLabel(grid,'Substituir função');
      const hint=labeled('p','Passe o mouse para testar. Clique para escolher.');
      hint.className='formula-picker-hint';
      const help=element('div');
      let current=token.text;
      function describe(name:string) {
        const item=entryFor(name,options.address());
        if(item) {help.dataset.help=item.name; showHelp(help,item);}
      }
      function markChoice(name:string) {
        for(const button of grid.querySelectorAll('button')){
          button.setAttribute('aria-pressed',String(button.dataset.name===current.toLowerCase()));
          button.classList.toggle('trying',name===button.dataset.name&&name!==current.toLowerCase());
        }
      }
      function preview(name:string) {
        if(!active||active.model!==model) return;
        markChoice(name);
        describe(name);
        if(name===current.toLowerCase()) {stopPreview();return;}
        const source=model.getValue();
        auditioning=true;
        options.audition(source.slice(0,token.start)+name+source.slice(active.end));
      }
      const choices=[...token.choices].sort((a,b)=>Number(b.name===current.toLowerCase())-Number(a.name===current.toLowerCase()));
      choices.forEach(choice=>{
        const button=element('button',choice.name);
        button.type='button';
        button.dataset.name=choice.name;
        if(choice.name===current.toLowerCase()) button.dataset.primary='';
        button.setAttribute('aria-label',choice.signature);
        button.addEventListener('pointerenter',()=>preview(choice.name));
        button.addEventListener('focus',()=>{if(button.matches(':focus-visible')) preview(choice.name);});
        button.addEventListener('click',()=>{
          stopPreview();
          current=choice.name;
          replace(current,true);
          markChoice(current);
          describe(current);
        });
        grid.append(button);
      });
      function leaveChoices() {
        stopPreview();
        markChoice(current.toLowerCase());
        describe(current);
      }
      grid.addEventListener('pointerleave',leaveChoices);
      grid.addEventListener('focusout',event=>{if(!grid.contains(event.relatedTarget as Node)) leaveChoices();});
      leaveChoices();
      restore.addEventListener('click',()=>{
        current=token.text;
        replace(token.text,true);
        leaveChoices();
      });
      root.append(hint,grid,help);
    } else if(token.kind==='number') {
      const domain=sliderDomain(token);
      const row=element('div');
      row.className='code-control-value';
      const slider=element('input');
      slider.type='range';
      slider.dataset.primary='';
      ariaLabel(slider,'Ajustar valor no código');
      slider.min=String(domain.min);
      slider.max=String(domain.max);
      slider.step=String(domain.step);
      slider.value=String(token.value);
      const field=element('input');
      field.type='number';
      field.step='any';
      ariaLabel(field,'Valor exato');
      field.value=String(token.value);
      let value=token.value;

      const literal=token;
      function setValue(next:number,immediate:boolean) {
        if(!Number.isFinite(next)) return;
        if(literal.integer) next=Math.max(/^[uU]$/.test(literal.suffix)?0:-2147483648,Math.min(/^[uU]$/.test(literal.suffix)?4294967295:2147483647,Math.round(next)));
        const code=renderNumber(literal,next);
        // Separate a negative literal from a preceding binary minus to avoid producing "--" in GLSL.
        const position=model.getPositionAt(token.start);
        const previous=position.column>1?model.getLineContent(position.lineNumber)[position.column-2]:'';
        replace(next<0&&previous==='-'?' '+code:code,immediate);
        value=next;
        slider.min=String(Math.min(domain.min,next));
        slider.max=String(Math.max(domain.max,next));
        slider.value=String(next);
        field.value=String(next);
      }

      slider.addEventListener('pointerdown',()=>{dragging=true;});
      slider.addEventListener('input',()=>setValue(slider.valueAsNumber,false));
      slider.addEventListener('change',()=>{if(!dragging)finish();});
      field.addEventListener('change',()=>{
        if(Number.isFinite(field.valueAsNumber)) setValue(field.valueAsNumber,true);
        else field.value=String(value);
      });
      field.addEventListener('keydown',event=>{
        if(event.key==='Enter') {event.preventDefault();field.blur();slider.focus();}
      });
      restore.addEventListener('click',()=>{
        if(!active) return;
        replace(token.text,true);
        value=token.value;
        slider.min=String(domain.min);
        slider.max=String(domain.max);
        slider.value=String(value);
        field.value=String(value);
      });
      row.append(slider,field);
      root.append(row);

      if(token.modulatable) {
        const mod=element('select');
        ariaLabel(mod,'Modular valor');
        mod.append(labeled('option','Modular valor'));
        for(const [signal,name] of [['sin(time)','Pulso senoidal'],['bass - 1','Graves'],['mid - 1','Médios'],['treb - 1','Agudos']]) {
          const option=labeled('option',name);
          option.value=signal;
          mod.append(option);
        }
        mod.addEventListener('change',()=>{
          if(mod.selectedIndex===0) return;
          const depth=Number(Math.max(Math.abs(value)*.15,.01).toPrecision(3));
          replace(`(${renderNumber(token,value)} + ${renderNumber(token,depth)} * (${mod.value}))`,true);
          close();
          editor.focus();
        });
        root.append(mod);
      }
    } else {
      const entry=entryFor(token.text,options.address());
      if(entry) {
        const help=element('div');
        help.dataset.help=entry.name;
        showHelp(help,entry);
        root.append(help);
      }
      restore.addEventListener('click',()=>replace(token.text,true));
    }

    if(token.kind!=='function'&&!(token.kind==='number'&&token.shader&&token.integer)) {
      const choices=signalChoices(options.address()).filter(name=>name!==token.text);
      if(choices.length) {
        const select=element('select');
        if(token.kind==='variable') select.dataset.primary='';
        ariaLabel(select,'Substituir por variável');
        const placeholder=labeled('option','Trocar por variável…');
        placeholder.value='';
        select.append(placeholder);
        for(const name of choices) {
          const option=element('option',name);
          option.value=name;
          select.append(option);
        }
        select.addEventListener('change',()=>{
          if(!select.value) return;
          const negative=token.kind==='number'&&token.value<0;
          replace(negative?'(-'+select.value+')':select.value,true);
          select.value='';
        });
        root.append(select);
      }
    }

    window.addEventListener('pointerup',pointerUp);
    window.addEventListener('pointercancel',pointerUp);
    window.addEventListener('pointerdown',outside,true);
    window.addEventListener('scroll',scroll,true);
    window.addEventListener('resize',anchor);
    document.body.append(root);
    mark();
    anchor();
    if(focus) root.querySelector<HTMLElement>('[data-primary]')?.focus({preventScroll:true});
  }

  root.addEventListener('pointerenter',()=>{pointerInside=true;window.clearTimeout(closing);});
  root.addEventListener('pointerleave',()=>{pointerInside=false;closeSoon();});
  root.addEventListener('focusout',closeSoon);
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();editor.focus();}
  });

  function pointerUp() {
    if(!dragging) return;
    dragging=false;
    finish();
    closeSoon();
  }
  function outside(event:PointerEvent) {
    if(active&&!root.contains(event.target as Node)) close();
  }
  function scroll(event:Event) {
    if(active&&(!event.target||!root.contains(event.target as Node))) anchor();
  }
  // Monaco can emit a leave while redrawing tokens after a slider edit.
  // Only leaving the actual editor should cancel the next pending hover.
  const host=editor.getDomNode();
  host?.addEventListener('pointerleave',closeSoon);
  const subscriptions=[
    editor.onMouseMove(event=>{
      const target=event.target;
      if(!options.enabled()) {if(active) close();return;}
      if(dragging||pointerInside||root.contains(document.activeElement)) return;
      if(target.type!==monaco.editor.MouseTargetType.CONTENT_TEXT||!target.position) {closeSoon();return;}
      const model=editor.getModel();
      if(!model) return;
      const offset=model.getOffsetAt(target.position);
      if(active?.model===model&&offset>=active.token.start&&offset<=active.end) {
        window.clearTimeout(closing);
        return;
      }
      if(pendingOffset===offset) return;
      closeSoon();
      pendingOffset=offset;
      opening=window.setTimeout(()=>{
        pendingOffset=-1;
        const token=tokenAt(model,offset);
        if(token&&token.kind!=='variable') show(model,token);
      },130);
    }),
    editor.onDidChangeModel(close),
    editor.onDidChangeModelContent(()=>{if(active&&!editing)close();}),
    editor.onDidScrollChange(anchor),
    editor.onDidLayoutChange(anchor),
    editor.addAction({
      id:'milk-code-control',get label(){return t('Ajustar valor ou função');},
      keybindings:[monaco.KeyMod.Alt|monaco.KeyCode.Enter],
      contextMenuGroupId:'navigation',
      run:()=>{
        const model=editor.getModel(),position=editor.getPosition();
        if(!model||!position) return;
        const token=tokenAt(model,model.getOffsetAt(position));
        if(token) show(model,token,true);
      },
    }),
  ];
  return {
    close,tokenAt,
    translateLabels() {
      if(!active)return;
      ariaLabel(root,root.dataset.aria!);
      root.querySelectorAll<HTMLElement>('[data-label]').forEach(node=>node.textContent=t(node.dataset.label!));
      root.querySelectorAll<HTMLElement>('[data-aria]').forEach(node=>ariaLabel(node,node.dataset.aria!));
      root.querySelectorAll<HTMLElement>('[data-help]').forEach(node=>{
        const item=entryFor(node.dataset.help!,options.address());
        if(item)showHelp(node,item);
      });
      anchor();
    },
    openAt(position:monaco.IPosition) {
      const model=editor.getModel();
      if(!model||!options.enabled()) return;
      const token=tokenAt(model,model.getOffsetAt(position));
      if(token) show(model,token);
    },
    dispose() {
      close();
      host?.removeEventListener('pointerleave',closeSoon);
      subscriptions.forEach(subscription=>subscription.dispose());

    },
  };
}
