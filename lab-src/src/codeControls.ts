import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { controlTokens, renderNumber, sliderDomain, type ControlToken } from './controlTokens';
import type { Address } from './preset';

export type ExperimentPhase = 'change' | 'commit';
let dismissActive: (()=>void)|undefined;

function element<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  return node;
}

export function installCodeControls(editor:monaco.editor.IStandaloneCodeEditor,options:{
  address:()=>Address; enabled:()=>boolean; experiment:(text:string,phase:ExperimentPhase)=>void;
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
      cached={model,version,tokens:controlTokens(model.getValue(),options.address())};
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
    const maxLeft=Math.max(8,window.innerWidth-root.offsetWidth-8);
    root.style.left=`${Math.max(8,Math.min(maxLeft,rect.left+position.left-8))}px`;
    root.style.top=`${lineTop+position.height+root.offsetHeight+3>window.innerHeight
      ? Math.max(4,lineTop-root.offsetHeight-2)
      : lineTop+position.height+2}px`;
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
    const title=element('div');
    title.className='code-control-heading';
    const label=element('span',token.kind==='number'?(token.assignment??'Valor'):'Função');
    const restore=element('button','Restaurar');
    restore.type='button';
    title.append(label,restore);
    root.append(title);
    root.setAttribute('aria-label',token.kind==='number'?'Editar valor no código':'Trocar função no código');

    if(token.kind==='function') {
      const select=element('select');
      select.dataset.primary='';
      select.setAttribute('aria-label','Substituir função');
      for(const choice of token.choices) {
        const option=element('option',choice.signature);
        option.value=choice.name;
        option.title=choice.description;
        select.append(option);
      }
      // EEL identifiers are case-insensitive, while GLSL function names are not.
      const originalName=token.choices.some(choice=>choice.name===token.text)?token.text:token.text.toLowerCase();
      select.value=originalName;
      select.addEventListener('change',()=>replace(select.value,true));
      restore.addEventListener('click',()=>{
        replace(token.text,true);
        select.value=originalName;
      });
      root.append(select);
    } else {
      const domain=sliderDomain(token);
      const row=element('div');
      row.className='code-control-value';
      const slider=element('input');
      slider.type='range';
      slider.dataset.primary='';
      slider.setAttribute('aria-label','Ajustar valor no código');
      slider.min=String(domain.min);
      slider.max=String(domain.max);
      slider.step=String(domain.step);
      slider.value=String(token.value);
      const field=element('input');
      field.type='number';
      field.step='any';
      field.setAttribute('aria-label','Valor exato');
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
        mod.setAttribute('aria-label','Modular valor');
        mod.append(element('option','Modular valor…'));
        for(const [signal,name] of [['sin(time)','Pulso senoidal'],['bass - 1','Graves'],['mid - 1','Médios'],['treb - 1','Agudos']]) {
          const option=element('option',name);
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
        if(token) show(model,token);
      },130);
    }),
    editor.onMouseLeave(closeSoon),
    editor.onDidChangeModel(close),
    editor.onDidChangeModelContent(()=>{if(active&&!editing)close();}),
    editor.onDidScrollChange(anchor),
    editor.onDidLayoutChange(anchor),
    editor.addAction({
      id:'milk-code-control',label:'Ajustar valor ou função',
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
    close,
    dispose() {
      close();
      subscriptions.forEach(subscription=>subscription.dispose());

    },
  };
}
