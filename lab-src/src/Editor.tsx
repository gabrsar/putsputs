import { getLocale, t, diagnostic } from './i18n';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CodeMute, mutedSource } from './codeMute';
import { Volume2, VolumeX } from 'lucide-react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import 'monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js';
import 'monaco-editor/esm/vs/editor/contrib/hover/browser/hoverContribution.js';
import 'monaco-editor/esm/vs/editor/contrib/find/browser/findController.js';
import 'monaco-editor/esm/vs/editor/contrib/format/browser/formatActions.js';
import Worker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import { addressKey, baseValueRange, inheritedBaseParameters, isBaseAddress, parseBase, neutralBaseValue, applyNeutralBaseParameters, type Address, type Diagnostic } from './preset';
import BaseParameters, { type ParameterRow } from './BaseParameters';
import { installCodeControls, type ExperimentPhase } from './codeControls';
import { entryFor, localEntry, reference, type Entry } from './reference';
import { installExpressionOverlay } from './expressionOverlay';
import type { Telemetry } from './telemetry';

self.MonacoEnvironment = { getWorker: () => new Worker() };
const number = /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
const language = (address: Address) => address.tab === 'warp' || address.tab === 'comp' ? 'milk-glsl' : 'milk-eel';
const modelAddresses = new WeakMap<monaco.editor.ITextModel, Address>();
const widgetModels = new WeakMap<monaco.editor.ITextModel,ReturnType<typeof installCodeControls>>();
const completionNames = [...new Set(reference.map(item => item.name))].filter(name => /^\w+$/.test(name));

for (const id of ['milk-eel', 'milk-glsl']) {
  monaco.languages.register({ id });
  monaco.languages.setLanguageConfiguration(id, {
    comments: { lineComment: '//', blockComment: ['/*', '*/'] },
    brackets: [['(', ')'], ['{', '}'], ['[', ']']],
    autoClosingPairs: [{open:'(',close:')'}, {open:'{',close:'}'}, {open:'[',close:']'}],
  });
  monaco.languages.setMonarchTokensProvider(id, {
    ignoreCase: id === 'milk-eel',
    functions:reference.filter(item=>item.family && (item.group==='GLSL')===(id==='milk-glsl')).map(item=>item.name),
    keywords: id === 'milk-glsl' ? ['shader_body','const','uniform','in','out','for','while','if','else','break','continue','return','true','false','discard'] : [],
    types: ['float','int','bool','vec2','vec3','vec4','mat2','mat3','mat4','sampler2D','void','uniform'],
    tokenizer: {
      root: [
        [/\/\/.*$/, 'comment'], [/\/\*/, 'comment', '@comment'],
        [/^\s*#.*$/, 'keyword'], [number, 'number'],
        [/[a-zA-Z_]\w*/, { cases: { '@keywords':'keyword', '@types':'type', '@functions':'function', '@default':'variable' } }],
        [/[=+*%\/!<>-]+/, 'operator'], [/[(){}\[\],;]/, 'delimiter'],
      ],
      comment: [[/\*\//, 'comment', '@pop'], [/./, 'comment']],
    },
  });
  monaco.languages.registerCompletionItemProvider(id, {
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);
      const context = modelAddresses.get(model);
      if (!context) return { suggestions: [] };
      return { suggestions: completionNames.flatMap(name => {
        const item = entryFor(name, context);
        if (!item) return [];
        if (id === 'milk-glsl' && !['GLSL','Áudio','Escopo e persistência'].includes(item.group)) return [];
        const fun = !!item.family;
        if (fun && isBaseAddress(context)) return [];
        return [{ label: name, kind: fun ? monaco.languages.CompletionItemKind.Function : monaco.languages.CompletionItemKind.Variable,
          detail: localEntry(item).syntax, documentation: [localEntry(item).description,item.call].filter(Boolean).join('\n'), range,
          insertText: fun ? name + '(${1})' : name,
          insertTextRules: fun ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined }];
      }) };
    },
  });
  monaco.languages.registerHoverProvider(id, {
    provideHover(model, position) {
      const word = model.getWordAtPosition(position);
      const context = modelAddresses.get(model);
      const original = word && context && entryFor(word.word, context);
      const item = original && localEntry(original);
      if (!item || !word) return null;
      // Hide the native tooltip only if this exact call has an interactive replacement.
      if (item.family && widgetModels.get(model)?.tokenAt(model,model.getOffsetAt(position))?.kind==='function') return null;
      return { range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn),
        contents: [{ value: '\x60' + item.syntax + '\x60 · ' + item.group }, { value: item.description }, { value: item.call?'\x60'+item.call+'\x60':item.typical }] };
    },
  });
  monaco.languages.registerDocumentFormattingEditProvider(id, {
    provideDocumentFormattingEdits(model) {
      return [{ range: model.getFullModelRange(), text: format(model.getValue(), id === 'milk-glsl') }];
    },
  });
}

export function format(code: string, glsl: boolean) {
  let depth = 0;
  let inComment = false;
  return code.split('\n').map(line => {
    const trimmed = line.trim();
    if (!trimmed) return '';
    const protectedText = inComment;
    let syntax = '';
    for (let i = 0; i < trimmed.length; i++) {
      const pair = trimmed.slice(i, i + 2);
      if (inComment) {
        if (pair === '*/') { inComment = false; i++; }
      } else if (pair === '/*') { inComment = true; i++; }
      else if (pair === '//') break;
      else syntax += trimmed[i];
    }
    const start = glsl && !protectedText ? Math.max(0, depth - Number(syntax.startsWith('}'))) : depth;
    if (glsl && !syntax.startsWith('#')) depth = Math.max(0, depth + (syntax.match(/{/g)?.length ?? 0) - (syntax.match(/}/g)?.length ?? 0));
    const result = glsl || protectedText || trimmed.includes('/*') || trimmed.includes('//')
      ? trimmed : trimmed.replace(/\s*(\+=|-=|\*=|\/=|(?<![=<>!+*\/-])=(?!=))\s*/g, ' $1 ').replace(/,\s*/g, ', ');
    return (trimmed.startsWith('#') ? '' : '  '.repeat(start)) + result;
  }).join('\n').trimEnd() + (code.trim() ? '\n' : '');
}

monaco.editor.defineTheme('milk-lab', {
  base: 'vs-dark', inherit: true,
  rules: [
    { token: 'comment', foreground: '778275', fontStyle: 'italic' },
    { token: 'number', foreground: 'E6BD82' }, { token:'variable', foreground:'DCE2D9' },
    { token:'function', foreground:'C4EE83' }, { token:'type',foreground:'A5CF82' },
    { token:'keyword',foreground:'9ed7c5' }, { token:'operator',foreground:'A5ACA4' }, { token:'delimiter',foreground:'A5ACA4' },
  ],
  colors: {
    'editor.background':'#171a17', 'editor.foreground':'#dce2d9',
    'editorLineNumber.foreground':'#626a61','editorLineNumber.activeForeground':'#b7c0b4',
    'editor.lineHighlightBackground':'#20241e','editor.selectionBackground':'#455534',
    'editorCursor.foreground':'#c5f56f', 'editorWidget.background':'#222720',
    'editorWidget.border':'#3a4336', 'editorGutter.background':'#171a17',
  },
});

type Props = { id:string; address:Address; value:string; errors:Diagnostic[]; formatSignal?:number; undoSignal?:number;
  inlineLabel?:string; controls:boolean; onExperiment:(text:string,phase:ExperimentPhase)=>void;
  expressionValues:boolean; variables:Telemetry['variables'];
  onAudition:(text:string|null)=>void;
  onChange:(value:string)=>void; onEntry:(entry:Entry)=>void; onApply:()=>void; onCursor:(line:number,col:number)=>void };
export default function Editor(props: Props) {
  const locale=getLocale();
  const mute=useContext(CodeMute);
  const muteRef=useRef(mute);
  muteRef.current=mute;
  const [hoverLine,setHoverLine]=useState(0);
  const [selectionLine,setSelectionLine]=useState(0);
  const [mutedLine,setMutedLine]=useState(0);
  const [buttonTop,setButtonTop]=useState<number|null>(null);
  const buttonLine=mute?.active?mutedLine:selectionLine||hoverLine;
  const toggleLine=useRef<(line?:number)=>void>(()=>{});
  const div = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const controlRef = useRef<ReturnType<typeof installCodeControls>|null>(null);
  const expressionRef=useRef<ReturnType<typeof installExpressionOverlay>|null>(null);
  const models = useRef(new Map<string, monaco.editor.ITextModel>());
  const views = useRef(new Map<string, monaco.editor.ICodeEditorViewState>());
  const latest = useRef(props);
  latest.current = props;
  const inline = props.inlineLabel !== undefined;
  const [height,setHeight] = useState(() => Math.max(53, props.value.split('\n').length * 25 + 16));

  useEffect(() => {
    const instance = monaco.editor.create(div.current!, {
      model: null, theme:'milk-lab', automaticLayout:true, minimap:{enabled:false}, fontSize:13,
      fontFamily:'JetBrains Mono Variable, monospace', lineHeight:25, padding:inline ? {top:8,bottom:8} : {top:16,bottom:16},
      scrollBeyondLastLine:false, lineNumbersMinChars:3, glyphMargin:true, tabSize:2,
      renderLineHighlight:'all', guides:{indentation:false}, folding:false, wordWrap:'on',
      ariaLabel:latest.current.inlineLabel ?? t('Editor de preset'), bracketPairColorization:{enabled:false},
      scrollbar:{verticalScrollbarSize:8,horizontalScrollbarSize:8,alwaysConsumeMouseWheel:!inline},
    });
    editor.current = instance;
    function toggleMute(hovered?:number){
      const model=instance.getModel(), selection=instance.getSelection();
      if(!model||!selection) return;
      const line=hovered||selection.startLineNumber;
      const range=hovered||selection.isEmpty()?new monaco.Range(line,1,line,model.getLineMaxColumn(line)):selection;
      const address=latest.current.address;
      const text=mutedSource(model.getValue(),model.getOffsetAt(range.getStartPosition()),
        model.getOffsetAt(range.getEndPosition()),address);
      muteRef.current?.toggle(text===undefined?undefined:{page:addressKey(address),text,mark:()=>{
        const marks=instance.createDecorationsCollection([{range,options:{inlineClassName:'muted-code'}}]);
        setMutedLine(line);
        return ()=>{marks.clear();setMutedLine(0);};
      }});
    }
    toggleLine.current=toggleMute;
    const host=div.current!;
    function trackLine(event:PointerEvent){
      if(event.buttons) return;
      const line=instance.getTargetAtClientPoint(event.clientX,event.clientY)?.position?.lineNumber;
      setHoverLine(line&&instance.getModel()?.getLineContent(line).trim()?line:0);
    }
    host.addEventListener('pointermove',trackLine);
    instance.onDidChangeCursorSelection(({selection})=>{
      setSelectionLine(selection.isEmpty()?0:selection.startLineNumber);
    });
    instance.onDidScrollChange(event=>{if(event.scrollTopChanged)setHoverLine(0);});
    const activate=()=>{if(mute) mute.target.current=toggleMute;};
    if(!inline) activate();
    instance.onDidFocusEditorText(activate);
    instance.onDidChangeModel(()=>{
      setHoverLine(0);
      setSelectionLine(0);
      muteRef.current?.cancel();
    });
    instance.addAction({id:'mute-code',get label(){return t('Desativar ou reativar trecho');},
      keybindings:[monaco.KeyMod.Alt|monaco.KeyCode.KeyM],run:()=>toggleMute()});
    const widgets = installCodeControls(instance,{
      address:()=>latest.current.address,
      enabled:()=>latest.current.controls,
      experiment:(text,phase)=>latest.current.onExperiment(text,phase),
      audition:text=>latest.current.onAudition(text),
    });
    controlRef.current=widgets;
    const expression=installExpressionOverlay(instance,props.variables,()=>latest.current.expressionValues&&latest.current.address.tab==='frame');
    expressionRef.current=expression;
    if (inline) instance.onDidContentSizeChange(event => {
      if (event.contentHeightChanged) setHeight(Math.max(53, Math.min(event.contentHeight, 1500)));
    });
    instance.addAction({ id:'apply-milk', get label(){return t('Aplicar preset');}, keybindings:[monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter], run:()=>latest.current.onApply() });
    instance.onDidChangeModelContent(() => {
      const text = instance.getValue();
      if (text !== latest.current.value) latest.current.onChange(text);
    });
    instance.onDidChangeCursorPosition(e => latest.current.onCursor(e.position.lineNumber,e.position.column));
    instance.onMouseUp(e => {
      const position = e.target.position;
      const word = position && instance.getModel()?.getWordAtPosition(position)?.word;
      const entry = word && entryFor(word, latest.current.address);
      if (!position||e.target.type!==monaco.editor.MouseTargetType.CONTENT_TEXT||!e.event.leftButton||!instance.getSelection()?.isEmpty()) return;
      if (entry) latest.current.onEntry(entry);
      widgets.openAt(position);
    });
    const map = models.current;
    return () => {
      if(mute?.target.current===toggleMute) mute.target.current=null;
      host.removeEventListener('pointermove',trackLine);
      muteRef.current?.cancel();
      expression.dispose(); widgets.dispose(); instance.dispose(); map.forEach(model=>model.dispose()); map.clear();
    };
  }, []);

  useEffect(()=>{
    const instance=editor.current;
    if(!instance||!buttonLine){setButtonTop(null);return;}
    function place(){
      const pos=instance!.getScrolledVisiblePosition({lineNumber:buttonLine,column:1});
      setButtonTop(pos&&pos.top>=0&&pos.top+pos.height<=instance!.getLayoutInfo().height?pos.top+2:null);
    }
    place();
    const listeners=[instance.onDidScrollChange(place),instance.onDidLayoutChange(place)];
    return ()=>listeners.forEach(listener=>listener.dispose());
  },[buttonLine]);

  const key = props.id + '/' + addressKey(props.address);
  useEffect(()=>{expressionRef.current?.refresh();},[props.expressionValues,key,locale]);
  useEffect(() => {
    const instance = editor.current;
    if (!instance) return;
    const current = instance.getModel();
    if (current) {
      const view = instance.saveViewState();
      if (view) views.current.set(current.uri.path, view);
    }
    let model = models.current.get(key);
    if (!model) {
      model = monaco.editor.createModel(props.value, language(props.address), monaco.Uri.parse('inmemory://lab/' + key));
      modelAddresses.set(model, props.address);
      models.current.set(key, model);
    }
    instance.setModel(model);
    const view = views.current.get(model.uri.path);
    if (view) instance.restoreViewState(view);
  }, [key]);

  useEffect(()=>{
    const model=editor.current?.getModel();
    if(model) {
      if(props.controls && controlRef.current) widgetModels.set(model,controlRef.current);
      else widgetModels.delete(model);
    }
    if(!props.controls) controlRef.current?.close();
  },[key,props.controls]);

  useEffect(() => {
    const model = editor.current?.getModel();
    if (model && model.getValue() !== props.value) {
      model.pushEditOperations([], [{ range:model.getFullModelRange(),text:props.value }], () => null);
    }
  }, [key, props.value]);

  useEffect(() => {
    const model = editor.current?.getModel();
    if (!model) return;
    const currentPage = addressKey(props.address);
    monaco.editor.setModelMarkers(model, 'milkdrop', props.errors.filter(e => e.page === currentPage).map(e => {
      const line = Math.min(e.line, model.getLineCount());
      return { severity:monaco.MarkerSeverity.Error, message:diagnostic(e.message),
        startLineNumber:line, startColumn:Math.min(e.column,model.getLineMaxColumn(line)),
        endLineNumber:line,endColumn:model.getLineMaxColumn(line) };
    }));
  }, [key, props.errors, locale]);

  useEffect(()=>{
    editor.current?.updateOptions({ariaLabel:props.inlineLabel??t('Editor de preset')});
    controlRef.current?.translateLabels();
  },[locale,props.inlineLabel]);

  const lastFormat = useRef(props.formatSignal);
  const lastUndo = useRef({key,signal:props.undoSignal});
  useEffect(()=>{
    const previous=lastUndo.current;
    lastUndo.current={key,signal:props.undoSignal};
    if(previous.key!==key||previous.signal===props.undoSignal||props.undoSignal===undefined) return;
    controlRef.current?.close();
    editor.current?.trigger('toolbar','undo',null);
  },[key,props.undoSignal]);
  useEffect(() => {
    if (lastFormat.current === props.formatSignal) return;
    lastFormat.current = props.formatSignal;
    const model = editor.current?.getModel();
    if (model) editor.current?.executeEdits('format', [{range:model.getFullModelRange(),text:format(model.getValue(),language(props.address)==='milk-glsl')}]);
  }, [props.formatSignal]);

  const base=isBaseAddress(props.address);
  const rows=useMemo(()=>{
    if(!base) return [];
    const explicit=Object.entries(parseBase(props.value,props.address.tab).values)
      .filter(([name])=>name!=='red_blue')
      .map(([name,value])=>({name,value,inherited:false}));
    return [...explicit,...inheritedBaseParameters(props.value,props.address).map(([name,value])=>({name,value,inherited:true}))];
  },[key,props.value,base]);
  const selectParameter=useCallback(({name,value,inherited}:ParameterRow)=>{
    const instance=editor.current;
    const model=instance?.getModel();
    if(!instance||!model) return;

    if(!inherited) {
      const range=baseValueRange(model.getValue(),name);
      if(!range) return;
      const start=model.getPositionAt(range.start), end=model.getPositionAt(range.end);
      instance.setSelection(new monaco.Selection(start.lineNumber,start.column,end.lineNumber,end.column));
      instance.revealLineInCenterIfOutsideViewport(start.lineNumber);
      instance.focus();
      return;
    }
    if(!inheritedBaseParameters(model.getValue(),latest.current.address).some(([key])=>key===name)) return;

    const line=model.getLineCount();
    const column=model.getLineMaxColumn(line);
    const newline=column>1;
    const prefix=`${name} = `;
    const literal=String(value);
    instance.pushUndoStop();
    if(!instance.executeEdits('inherit-parameter',[{
      range:new monaco.Range(line,column,line,column),
      text:`${newline?'\n':''}${prefix}${literal};`,
    }])) return;
    instance.pushUndoStop();
    const targetLine=newline?line+1:line;
    const start=prefix.length+1;
    instance.setSelection(new monaco.Selection(targetLine,start,targetLine,start+literal.length));
    instance.revealLineInCenterIfOutsideViewport(targetLine);
    instance.focus();
  },[]);

  const neutralizeParameters=useCallback(()=>{
    const instance=editor.current;
    const model=instance?.getModel();
    if(!instance||!model) return;
    const source=model.getValue();
    const text=applyNeutralBaseParameters(source,latest.current.address);
    if(text===source) return;
    instance.pushUndoStop();
    instance.executeEdits('neutral-base-parameters',[{range:model.getFullModelRange(),text}]);
    instance.pushUndoStop();
    instance.focus();
  },[]);

  const action=mutedLine?t('Reativar trecho'):selectionLine?t('Desativar seleção'):t('Desativar linha {n}',{n:buttonLine});
  return <div className={'editor-code-block'+(inline?' editor-code-inline':'')} onPointerLeave={()=>setHoverLine(0)}>
    <div dir="ltr" className={inline?'monaco-host monaco-inline':'monaco-host'} style={inline?{height:Math.min(height,1500)}:undefined} ref={div}/>
    {!!buttonLine&&buttonTop!==null&&<button type="button" className="line-mute" style={{top:buttonTop}}
      title={action} aria-label={action} aria-pressed={!!mutedLine}
      onMouseDown={event=>event.preventDefault()} onClick={()=>{
        editor.current?.focus();
        toggleLine.current(selectionLine?undefined:buttonLine);
      }}>{mutedLine?<Volume2 size={15}/>:<VolumeX size={15}/>}</button>}
    {base&&<BaseParameters key={key} rows={rows} onSelect={selectParameter} hasOverrides={rows.some(row=>row.value!==neutralBaseValue(props.address.tab,row.name))} onNeutral={neutralizeParameters}/>}
  </div>;
}
