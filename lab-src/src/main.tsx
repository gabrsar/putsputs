import { diagnostic, errorKey, getLocale, localizeDocument, sectionLabel, subscribeLanguage, t, projectName } from './i18n';
import React, { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, AudioLines, BookOpen, Braces, Check, ChevronDown, Clock3, Code2, Copy,
  Download, Ellipsis, Eraser, FileAudio, FileCode2, FilePlus2, FolderOpen, GraduationCap, Grid3X3, History, Maximize,
  Mic, Minimize, PanelLeft, PanelRight, Pause, Play, RotateCcw, Search, Settings2, Sparkles, Trash2,
  TriangleAlert, Undo2, Upload, Volume2, VolumeX, X, PencilLine, Radio, ScanLine, SlidersHorizontal,
} from 'lucide-react';
import { LabEngine, engineVersion, meshHeight, meshWidth, type AudioMode } from './engine';
import type { ExperimentPhase } from './codeControls';
import { AudioBands, AudioScopes } from './AudioScopes';
import { useLocalAutosave } from './useLocalAutosave';
import { createTelemetry, type Telemetry } from './telemetry';
import { fromJson, fromMilk, toMilk } from './formats';
import { localLessons } from './lessons';
import {
  addressKey, baseDefaults, changeBase, checkpoint, emptyPreset, newProject, orbitPreset, parseBase, presetPages, presetSource, readPages,
  tabs, type Address, type Diagnostic, type Pages, type Project,
} from './preset';
import BlockEditor from './BlockEditor';
import FormulaBrowser, { InlineText } from './FormulaBrowser';
import { reference, type Entry } from './reference';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './style.css';

import { CodeMute } from './codeMute';
const Editor = lazy(() => import('./Editor'));
const UnifiedEditor = lazy(() => import('./UnifiedEditor'));
const storageKey = 'milkdrop-lab-v1';
type Store = { projects: Project[]; active: string };
const initialAddress:Address = {tab:'frame'};
function loadStore(): Store {
  try {
    const found = JSON.parse(localStorage.getItem(storageKey) || 'null') as Store | null;
    if (found?.projects.some(p=>p.id===found.active && p.pages && Array.isArray(p.history))) return found;
  } catch { /* Start with the built-in preset if storage is unavailable. */ }
  const project = newProject('Órbita fosforescente', orbitPreset(t));
  return {projects:[project],active:project.id};
}
const iconSize = 16;
function IconButton({label, children, onClick, active, disabled}: {label:string;children:React.ReactNode;onClick:()=>void;active?:boolean;disabled?:boolean}) {
  return <button type="button" className={'icon-button' + (active?' active':'')} title={label} aria-label={label} aria-pressed={active} onClick={onClick} disabled={disabled}>{children}</button>;
}
const useMac = /mac/i.test(navigator.platform);
const hotkey = useMac ? '⌘ ↵' : 'Ctrl ↵';
const fmt = (value: number | undefined, digits = 2) => value !== undefined && Number.isFinite(value) ? value.toFixed(digits) : '—';

function Resolution({ feed }: { feed: Telemetry['metrics'] }) {
  const size = useSyncExternalStore(feed.subscribe, () => {
    const { width, height } = feed.get();
    return `${width || '—'} × ${height || '—'}`;
  });
  return <span>{size}</span>;
}

function FrameRate({ feed }: { feed: Telemetry['metrics'] }) {
  const fps = useSyncExternalStore(feed.subscribe, () => feed.get().fps);
  return <span className="fps">{fps || '—'} FPS</span>;
}

function LiveValue({ feed, name, onInspect }: {
  feed: Telemetry['variables']; name: string; onInspect: () => void;
}) {
  const value = useSyncExternalStore(feed.subscribe, () => fmt(feed.get()[name], 3));
  if (value === '—') return null;
  return <button className="doc-live" onClick={onInspect}><Radio size={14}/><span>{t('Valor ao vivo')}</span><code>{value}</code></button>;
}

function VariableWatch({ feed, watch, onOpen, onRemove, onAdd }: {
  feed: Telemetry['variables']; watch: string[];
  onOpen: (name: string) => void; onRemove: (name: string) => void; onAdd: (name: string) => void;
}) {
  const values = useSyncExternalStore(feed.subscribe, feed.get);
  return <div className="inspect-section"><h3>{t('Variáveis em tempo real')}</h3>
    <div className="watch-list">{watch.map(key => <div key={key}>
      <button onClick={() => onOpen(key)}><code>{key}</code></button>
      <code>{fmt(values[key], 3)}</code>
      <IconButton label={t('Remover {key}',{key})} onClick={() => onRemove(key)}><X size={12}/></IconButton>
    </div>)}</div>
    <label className="search"><Search size={14}/><select aria-label={t('Adicionar variável')} value="" onChange={e => {
      if (e.target.value) onAdd(e.target.value);
    }}><option value="">{t('Adicionar variável')}…</option>{Object.keys(values).filter(key => !watch.includes(key)).sort().map(key => <option key={key}>{key}</option>)}</select></label>
    <p>{t('Variáveis globais de cada quadro. Vértices, pontos e fragmentos são processados em lote.')}</p>
  </div>;
}

function App() {
  const locale=useSyncExternalStore(subscribeLanguage,getLocale);
  React.useLayoutEffect(localizeDocument,[locale]);
  const [store,setStore] = useState(loadStore);
  const project = store.projects.find(item=>item.id===store.active)!;
  const activeRef = useRef(project); activeRef.current = project;
  const engine = useRef<LabEngine|null>(null);
  const frameCanvas = useRef<HTMLCanvasElement>(null);
  const meshCanvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const [address,setAddress] = useState<Address>(initialAddress);
  const [editorMode,setEditorMode] = useState<'tabs'|'page'|'blocks'>(()=>{
    try {
      const mode=localStorage.getItem(storageKey+'/editor');
      return mode==='page'||mode==='blocks'?mode:'tabs';
    }
    catch { return 'tabs'; }
  });
  useEffect(()=>{
    try { localStorage.setItem(storageKey+'/editor',editorMode); }
    catch { /* The selected mode still works for the current session. */ }
  },[editorMode]);
  const [pageTarget,setPageTarget] = useState<{address:Address;sequence:number}|null>(null);
  const [formatSignal,setFormatSignal] = useState(0);
  const [undoSignals,setUndoSignals]=useState<Record<string,number>>({});
  const [expressionValues,setExpressionValues]=useState(false);
  const blockUndo=useRef(new Map<string,string[]>());
  const blockGesture=useRef(false);
  const [cursor,setCursor] = useState([1,1]);
  const [errors,setErrors] = useState<Diagnostic[]>([]);
  const [status,setStatus] = useState<'starting'|'pending'|'active'|'error'>('starting');
  const [engineError,setEngineError] = useState('');
  const [renderedId,setRenderedId] = useState('');
  const [notice,setNotice] = useState('');
  const [publishing,setPublishing] = useState(false);
  const [preparedId,setPreparedId] = useState('');
  const saveStatus = useLocalAutosave(storageKey,store);
  const [live,setLive] = useState(true);
  const liveRef=useRef(live); liveRef.current=live;
  const [codeControls,setCodeControls] = useState(true);
  const experimentQueue=useRef<{
    timer:number; running:boolean; updatedAt:number;
    next?:{id:string;page:string;text:string;phase:ExperimentPhase};
  }>({timer:0,running:false,updatedAt:-Infinity});
  const [paused,setPaused] = useState(false);
  const [speed,setSpeed] = useState(1);
  const [mesh,setMesh] = useState(false);
  const [scopes,setScopes]=useState(false);
  const showMesh = useRef(mesh); showMesh.current = mesh;
  const [telemetry] = useState(createTelemetry);
  const [mode,setMode] = useState<AudioMode>('synth');
  const [audioName,setAudioName] = useState('');
  const [muted,setMuted] = useState(false);
  const [panels,setPanels] = useState({ editor:true, preview:true, reference:true });
  const [maximize,setMaximize] = useState(false);
  const [widths,setWidths] = useState({editor:34,reference:23});
  const [docTab,setDocTab] = useState<'reference'|'inspect'>('reference');
  const [selected,setSelected] = useState<Entry>();
  const [watch,setWatch] = useState(['time','frame','zoom','rot','decay','q1','q2','q3']);
  const [menu,setMenu] = useState<'presets'|'layout'|'export'|'editor'|null>(null);
  const [modal,setModal] = useState<'lessons'|'history'|'rename'|'delete'|null>(null);
  const [name,setName] = useState('');
  const [lessonIndex,setLessonIndex] = useState(0);
  const [solution,setSolution] = useState(false);
  const compileRequest = useRef(0);
  const appliedSource = useRef<{ id:string; pages:Pages; version:1|2 }|null>(null);
  const booted = useRef(false);
  const audition=useRef<{timer:number;revision:number;running:boolean;original?:NonNullable<LabEngine['applied']>}>({
    timer:0,revision:0,running:false,
  });
  const muteTarget=useRef<(()=>void)|null>(null);
  const clearMute=useRef<(()=>void)|null>(null);
  const [codeMuted,setCodeMuted]=useState(false);
  const stopAudition=useCallback(()=>{
    if(clearMute.current){
      clearMute.current();
      clearMute.current=null;
      setCodeMuted(false);
    }
    const state=audition.current;
    window.clearTimeout(state.timer);
    const revision=++state.revision;
    const original=state.original;
    if(original) void engine.current?.apply(original).finally(()=>{
      if(state.revision===revision) state.original=undefined;
    });
  },[]);

  const cancelMute=()=>{if(clearMute.current) stopAudition();};
  useEffect(()=>{cancelMute();},[project.pages,project.id,editorMode]);
  const previewFormula=(page:string,text:string|null,muting=false)=>{
    if(clearMute.current&&!muting) return;
    if(text===null){stopAudition();return;}
    const renderer=engine.current;
    if(!renderer?.applied||!booted.current){cancelMute();return;}
    function failed(){
      if(muting) setNotice('Não foi possível desativar esse trecho. Selecione uma expressão completa.');
      stopAudition();
    }
    const draft=activeRef.current;
    const state=audition.current;
    const revision=++state.revision;
    window.clearTimeout(state.timer);
    async function auditionCandidate(){
      if(!renderer||state.revision!==revision||activeRef.current.pages!==draft.pages) return;
      if(state.running){
        state.timer=window.setTimeout(auditionCandidate,35);
        return;
      }
      const result=readPages({...draft.pages,[page]:text!},draft.version);
      if(result.errors.length){failed();return;}
      state.original??=renderer.applied;
      state.running=true;
      try{
        const errors=await renderer.apply(result.preset);
        if(errors.length&&state.revision===revision) failed();
      }finally{state.running=false;}
    }
    state.timer=window.setTimeout(auditionCandidate,75);
  };

  const apply = useCallback(async (draft = activeRef.current, record = true) => {
    const renderer = engine.current;
    if (!renderer) return;
    stopAudition();
    const request = ++compileRequest.current;
    setStatus('pending');
    const result = readPages(draft.pages,draft.version);
    const found = result.errors.length ? result.errors : await renderer.apply(result.preset);
    if (!found.length) setRenderedId(draft.id);
    if (request !== compileRequest.current || draft.id !== activeRef.current.id) return;
    setErrors(found);
    setStatus(found.length ? 'error' : 'active');
    if (!found.length) {
      appliedSource.current = { id:draft.id,pages:draft.pages,version:draft.version };
      if (record) setStore(previous=>({...previous,projects:previous.projects.map(p=>p.id===draft.id?checkpoint(p,draft.pages,draft.version):p)}));
    }
  },[stopAudition]);

  useEffect(() => {
    const canvas = frameCanvas.current!;
    let renderer: LabEngine;
    try {
      renderer = new LabEngine(canvas);
      engine.current = renderer;
    } catch {
      setEngineError('WebGL2 ou Web Audio indisponível. Abra o Lab em um navegador com aceleração gráfica.');
      return;
    }
    const onResize = () => {
      const width = screen.current?.clientWidth ?? 0, height=screen.current?.clientHeight ?? 0;
      if (width > 1 && height > 1) renderer.setSize(width,height);
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(screen.current!);
    onResize();
    const draft = activeRef.current;
    const previous = draft.history[0];
    async function boot() {
      if (previous) {
        const recovered = readPages(previous.pages,previous.version);
        if (!recovered.errors.length && !(await renderer.apply(recovered.preset)).length) setRenderedId(draft.id);
      }
      booted.current = true;
      await apply(activeRef.current);
    }
    void boot();
    let raf=0, nextScope=0, nextLevels=0, nextMetrics=0, nextVariables=0;
    let lastAudio: ReturnType<LabEngine['readAudio']>;
    function animate(now:number) {
      try {
        renderer.draw(now);
        if (showMesh.current && meshCanvas.current) {
          const overlay=meshCanvas.current;
          if (overlay.width!==canvas.width || overlay.height!==canvas.height) { overlay.width=canvas.width;overlay.height=canvas.height; }
          renderer.drawMesh(overlay);
        }
        // Paint the scopes at up to 30 Hz and keep telemetry out of the editor's React tree.
        if (telemetry.audio.observed && now >= nextScope) {
          nextScope = now + (1000 / 30) - ((now - nextScope) % (1000 / 30));
          const audio = renderer.readAudio();
          if (audio && (!renderer.paused || audio.spectrum !== lastAudio?.spectrum)) {
            telemetry.audio.publish(audio);
            lastAudio = audio;
          }
        }
        if (now >= nextLevels) {
          nextLevels = now + 65;
          const levels = renderer.readBands();
          if (!levels.every((value, index) => Object.is(value, telemetry.levels.get()[index]))) {
            telemetry.levels.publish(levels);
          }
        }
        if (now >= nextMetrics) {
          nextMetrics = now + 250;
          const metrics = renderer.readMetrics();
          const previous = telemetry.metrics.get();
          if (metrics.fps !== previous.fps || metrics.width !== previous.width || metrics.height !== previous.height) {
            telemetry.metrics.publish(metrics);
          }
        }
        if (telemetry.variables.observed && now >= nextVariables) {
          nextVariables = now + 125;
          telemetry.variables.publish(renderer.readVariables());
        }
        raf=requestAnimationFrame(animate);
      } catch (e) {
        setEngineError(errorKey(e,'Falha ao renderizar.'));
      }
    }
    raf=requestAnimationFrame(animate);
    return ()=>{cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();engine.current=null;booted.current=false;};
  },[apply,telemetry]);

  useEffect(()=>{
    const alreadyApplied=()=>appliedSource.current?.id===project.id && appliedSource.current.pages===project.pages && appliedSource.current.version===project.version;
    if (!booted.current || !live || codeMuted || alreadyApplied()) return;
    const timer=window.setTimeout(()=>{if(!alreadyApplied())void apply(project);},480);
    return ()=>window.clearTimeout(timer);
  },[project.id,project.pages,project.version,live,apply,codeMuted]);

  useEffect(()=>{
    function shortcut(e:KeyboardEvent) {
      if ((e.metaKey||e.ctrlKey) && e.key==='Enter' && !e.defaultPrevented && !(e.target instanceof Element && e.target.closest('.monaco-editor'))) {
        e.preventDefault(); void apply();
      }
      if(e.key==='Escape') {setModal(null);setMenu(null);setMaximize(false);}
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[apply]);

  const updateProject = (id:string,fn:(p:Project)=>Project) => setStore(previous=>({...previous,projects:previous.projects.map(p=>p.id===id?fn(p):p)}));
  const setPage = (page:string,value:string) => {
    updateProject(project.id,p=>({...p,pages:{...p.pages,[page]:value}}));
    if (status!=='error') setStatus('pending');
  };
  const previewExperiment = (page:string,text:string,phase:ExperimentPhase) => {
    if(!liveRef.current) return;
    const queue=experimentQueue.current;
    queue.next={id:project.id,page,text,phase};
    if(queue.running) return;
    window.clearTimeout(queue.timer);
    function schedule() {
      if(!queue.next) return;
      const delay=queue.next.phase==='commit'?0:Math.max(0,180-(performance.now()-queue.updatedAt));
      queue.timer=window.setTimeout(async()=>{
        const next=queue.next;
        queue.next=undefined;
        const draft=activeRef.current;
        if(!next||!liveRef.current||draft.id!==next.id||draft.pages[next.page]!==next.text) return;
        queue.updatedAt=performance.now();
        queue.running=true;
        try { await apply(draft,next.phase==='commit'); }
        finally {queue.running=false;schedule();}
      },delay);
    }
    schedule();
  };
  useEffect(()=>()=>{
    const queue=experimentQueue.current;
    window.clearTimeout(queue.timer);
    queue.next=undefined;
  },[]);

  const setAllPages = (pages:Pages) => {
    updateProject(project.id,p=>({...p,pages}));
    if (status!=='error') setStatus('pending');
  };
  const goTo = (a:Address) => {
    if(editorMode==='blocks')setEditorMode('tabs');
    setAddress(a);
    if (editorMode==='page') setPageTarget(previous=>({address:a,sequence:(previous?.sequence??0)+1}));
    setPanels(p=>({...p,editor:true}));
    setMaximize(false);
  };
  const openDoc = (entry:Entry) => {setSelected(entry);setDocTab('reference');setPanels(p=>({...p,reference:true}));};
  const chooseProject = (item:Project, add=false, target=initialAddress) => {
    activeRef.current=item;
    setStore(previous=>({active:item.id,projects:add?[...previous.projects,item]:previous.projects}));
    if(editorMode==='blocks'&&target.tab!=='pixel'&&target.tab!=='frame')setEditorMode('tabs');
    setAddress(target);setPageTarget(null);setMenu(null);setErrors([]);
    void apply(item);
  };
  const togglePanel = (key:keyof typeof panels) => {
    setMaximize(false);
    setPanels(p=>!p[key] || Object.values(p).filter(Boolean).length>1 ? {...p,[key]:!p[key]} : p);
  };
  const onResizePanel = (which:'editor'|'reference',e:React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const bounds=workspace.current!.getBoundingClientRect();
    const target=e.currentTarget;
    const start=e.clientX;
    const startWidth=widths[which];
    const other=which==='editor'?'reference':'editor';
    const move=(event:PointerEvent)=>{
      const shift=(event.clientX-start)/bounds.width*100*(which==='editor'?1:-1)*(locale==='ar'?-1:1);
      const limit=panels[other]?Math.min(68,77-widths[other]):77;
      setWidths(w=>({...w,[which]:Math.max(17,Math.min(limit,startWidth+shift))}));
    };
    const end=()=>{target.removeEventListener('pointermove',move);target.removeEventListener('pointerup',end);target.removeEventListener('pointercancel',end);};
    target.addEventListener('pointermove',move);target.addEventListener('pointerup',end);target.addEventListener('pointercancel',end);
  };
  const selectAudio = async (target:AudioMode,file?:File)=>{
    if (target==='file' && !file) {audioInput.current?.click();return;}
    try {
      if(await engine.current?.changeAudio(target,file)) {setMode(target);setAudioName(file?.name??'');engine.current?.setMuted(muted);setNotice('');}
    } catch (e) {setNotice(errorKey(e,target!=='mic'?'Não foi possível abrir o áudio. Tente outro arquivo.':
      e instanceof DOMException && e.name==='NotAllowedError'?'Permita o acesso ao microfone nas configurações do navegador e tente de novo.':
        'Não foi possível usar o microfone. Verifique a conexão e tente de novo.'));}
  };
  const importPreset = async (file:File)=>{
    try {
      if (file.size>6_000_000) throw new Error('O arquivo excede 6 MB.');
      const milk = file.name.toLowerCase().endsWith('.milk');
      const bytes = await file.arrayBuffer();
      const utf8 = new TextDecoder().decode(bytes);
      const data = milk && utf8.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(bytes) : utf8;
      const preset = milk ? await fromMilk(data) : fromJson(data);
      chooseProject(newProject(file.name.replace(/\.(milk|json)$/i,''),preset),true);
      setNotice('');
    } catch(e){setNotice(errorKey(e,'Não foi possível importar o arquivo. Confira o formato do preset.'));}
  };
  const downloadPreset = (content:string,extension:string,mime:string) => {
    const url=URL.createObjectURL(new Blob([content],{type:mime}));
    const a=document.createElement('a');
    a.href=url;
    a.download=project.name.replace(/[\\/:*?"<>|]/g,'_')+'.'+extension;
    a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const exportPreset=(extension:'json'|'milk')=>{
    setMenu(null);
    try {
      const result=readPages(project.pages,project.version);
      if(result.errors.length) throw new Error(result.errors[0].message);
      const content=extension==='json'?JSON.stringify(result.preset,null,2):toMilk(result.preset);
      downloadPreset(content,extension,extension==='json'?'application/json':'text/plain');
    } catch(e){setNotice(errorKey(e,'Não foi possível exportar o preset.'));}
  };
  const preparePublication = async () => {
    setMenu(null);
    setPublishing(true);
    try {
      const result=readPages(project.pages,project.version);
      if(result.errors.length) throw new Error('Corrija os erros do preset antes de preparar a publicação.');
      await apply(project);
      if(appliedSource.current?.id!==project.id || appliedSource.current.pages!==project.pages) {
        throw new Error('O preset precisa compilar antes de entrar no catálogo.');
      }
      const response=await fetch('/__lab__/publish',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:project.id,name:project.name.trim().slice(0,100),preset:result.preset}),
      });
      if(!response.ok)throw new Error('Falha ao gravar no catálogo local do PutsPuts.');
      setPreparedId(project.id);
      setNotice('Preset preparado no catálogo local do PutsPuts.');
    } catch(error) {
      setNotice(errorKey(error,'Falha ao preparar o preset.'));
    } finally {
      setPublishing(false);
    }
  };
  const copySource = async (markdown = false) => {
    try {
      const source=presetSource(project.pages);
      let fenceLength=3;
      if(markdown) {
        for(const match of source.matchAll(/`+/g)) fenceLength=Math.max(fenceLength,match[0].length+1);
      }
      const fence='`'.repeat(fenceLength);
      await navigator.clipboard.writeText(markdown?`${fence}\n${source}${fence}\n`:source);
      setNotice(markdown?'Código copiado como Markdown.':'Código completo copiado.');
    } catch {
      setNotice('Área de transferência indisponível. Use o botão Salvar código como texto.');
    }
  };
  const saveSource = () => downloadPreset(presetSource(project.pages),'txt','text/plain;charset=utf-8');
  const example = (entry:Entry)=>{
    if (!entry.example) return;
    const target=entry.group==='GLSL' && address.tab==='warp' && entry.name!=='hue_shader' ? {tab:'warp'} as Address : entry.address;
    const page=addressKey(target);
    updateProject(project.id,p=>{
      const pages={...p.pages};
      if (target.tab==='shapes'||target.tab==='waves') {
        const base=addressKey({...target,part:'base'});
        pages[base]=changeBase(pages[base]??'','enabled',1);
      }
      if (target.tab==='base'||target.part==='base') {
        const [key,value]=entry.example!.replace(';','').split('=');
        pages[page]=changeBase(pages[page]??'',key.trim(),Number(value));
      } else if (target.tab==='warp'||target.tab==='comp') pages[page]=entry.example!;
      else pages[page]=(pages[page]?.trimEnd()?pages[page].trimEnd()+'\n\n':'')+entry.example!+'\n';
      return {...p,pages};
    });
    if(status!=='error')setStatus('pending');
    goTo(target);
    setNotice('Exemplo carregado no editor.');
  };
  const currentPage=addressKey(address);
  const blockStage=address.tab==='pixel'?'pixel':'frame';
  const blockKey=project.id+'/'+blockStage;
  const undoEdit=()=>{
    if(editorMode==='blocks') {
      const text=blockUndo.current.get(blockKey)?.pop();
      if(text!==undefined) setPage(blockStage,text);
      blockGesture.current=false;
      return;
    }
    setUndoSignals(previous=>({...previous,[currentPage]:(previous[currentPage]??0)+1}));
  };
  const custom=address.tab==='shapes'||address.tab==='waves';
  const shaderTab=address.tab==='warp'||address.tab==='comp';
  const baseValues=parseBase(project.pages.base??'','base').values;
  const lessons=React.useMemo(()=>localLessons(locale),[locale]);
  const lesson=lessons[lessonIndex];
  const showEditor=panels.editor&&!maximize;
  const showPreview=panels.preview||maximize;
  const showReference=panels.reference&&!maximize;

  const saveLabel=t(saveStatus==='saved'?'Salvo localmente':saveStatus==='pending'?'Salvamento pendente':'Falha ao salvar');
  const statusLabel=t(engineError?'Renderizador indisponível':status==='error'?'Último preset válido':status==='active'?'Renderizando':status==='starting'?'Inicializando':'Alterações pendentes');

  return <div className="app">
    <header className="topbar">
      <a className="brand" href="./" aria-label="MilkDrop Lab"><span className="logo"><AudioLines size={23}/></span><span>MilkDrop <strong>Lab</strong></span></a>
      <div className="top-divider"/>
      <div className="preset-picker">
        <button className="control preset-link" onClick={()=>setMenu(menu==='presets'?null:'presets')} aria-expanded={menu==='presets'}><FolderOpen size={15}/><span dir="auto">{project.name}</span><ChevronDown size={14}/></button>
        {menu==='presets'&&<div className="popover preset-menu">
          <div className="menu-title">{t('Presets locais')}</div>
          {store.projects.map(p=><button key={p.id} onClick={()=>chooseProject(p)}>{p.id===project.id?<Check size={15}/>:<Braces size={15}/>} <bdi>{p.name}</bdi></button>)}
          <hr/>
          <button onClick={()=>chooseProject(newProject(t('Novo preset')),true)}><FilePlus2 size={15}/> {t('Novo preset')}</button>
          <button onClick={()=>chooseProject({...project,id:crypto.randomUUID(),name:projectName('{nome} — cópia',project.name),history:[]},true)}><Copy size={15}/> {t('Duplicar')}</button>
          <button onClick={()=>{setMenu(null);setName(project.name);setModal('rename');}}><PencilLine size={15}/> {t('Renomear')}</button>
          <button onClick={()=>{setMenu(null);setModal('delete');}}><Trash2 size={15}/> {t('Excluir')}</button>
        </div>}
      </div>
      <span className={'save-note '+saveStatus+(saveStatus==='error'?' warning':'')} title={saveLabel}>
        {saveStatus==='saved'?<Check size={14}/>:saveStatus==='pending'?<Clock3 size={14}/>:<TriangleAlert size={14}/>} <span>{saveLabel}</span>
      </span>
      <div className="top-actions">
        <a className="control secondary putsputs" aria-label="PutsPuts" dir="ltr" href={preparedId===project.id?`/?from=lab&preset=lab-${encodeURIComponent(project.id)}`:project.history.length?`/?from=lab&lab=${encodeURIComponent(project.id)}`:'/?from=lab'}>puts<b>puts</b></a>
        <button className="control secondary" aria-label={t('Importar')} onClick={()=>{setMenu(null);importInput.current?.click();}}><Upload size={15}/><span>{t('Importar')}</span></button>
        <div className="anchored"><button className="control secondary" aria-label={t('Exportar')} onClick={()=>setMenu(menu==='export'?null:'export')}><Download size={15}/><span>{t('Exportar')}</span><ChevronDown size={13}/></button>
          {menu==='export'&&<div className="popover right"><button onClick={()=>exportPreset('json')}>Butterchurn JSON</button><button onClick={()=>exportPreset('milk')}>MilkDrop .milk</button>
            {location.hostname==='localhost'&&location.port==='7777'&&<button disabled={publishing} onClick={()=>void preparePublication()}><Upload size={14}/> {t('Preparar publicação')}</button>}
          </div>}</div>
        <span className="top-divider"/>
        <div className="anchored"><IconButton label={t('Painéis')} onClick={()=>setMenu(menu==='layout'?null:'layout')} active={menu==='layout'}><Settings2 size={18}/></IconButton>
          {menu==='layout'&&<div className="popover right">{([['editor','Editor'],['preview','Prévia'],['reference','Referência']] as const).map(([key,label])=><button key={key} aria-pressed={panels[key]} onClick={()=>togglePanel(key)}>{panels[key]?<Check size={14}/>:<span className="check-space"/>} {t(label)}</button>)}
            <hr/>
            <button onClick={()=>{setMenu(null);setSolution(false);setModal('lessons');}}><GraduationCap size={15}/> {t('Exercícios')}</button>
            <button onClick={()=>{setMenu(null);setModal('history');}}><History size={15}/> {t('Histórico')}</button>
          </div>}</div>
      </div>
    </header>
    <div className="main-layout">

      <main className="workspace" ref={workspace}
        style={{gridTemplateColumns:[showEditor?(showPreview||showReference?`${widths.editor}%`:'minmax(0,1fr)'):null,showPreview?'minmax(0,1fr)':null,showReference?(showEditor||showPreview?`${widths.reference}%`:'minmax(0,1fr)'):null].filter(Boolean).join(' ')}}>
        <section className="panel editor-panel" aria-label={t('Editor')} hidden={!showEditor}>
          <div className="pane-heading"><h2><Code2 size={16}/> {t('Editor')}</h2><div className="inline-actions">
            <div className="editor-mode" role="group" aria-label={t('Modo do editor')}>
              <button type="button" aria-pressed={editorMode==='tabs'} onClick={()=>setEditorMode('tabs')}>{t('Abas')}</button>
              <button type="button" aria-pressed={editorMode==='page'} onClick={()=>{if(editorMode!=='page')setPageTarget(null);setEditorMode('page');}}>{t('Página única')}</button>
              <button type="button" aria-pressed={editorMode==='blocks'} onClick={()=>{setAddress({tab:blockStage});setEditorMode('blocks');}}>{t('Blocos')}</button>
            </div>
            <IconButton label={t('Ocultar editor')} onClick={()=>togglePanel('editor')}><PanelLeft size={15}/></IconButton>
          </div></div>
          <div className="editor-actions">
            <div className="inline-actions edit-workflow">
            <button className="control undo-edit" type="button" title={editorMode==='blocks'?t('Desfazer edição de bloco'):t('Desfazer')+(useMac?' (⌘ Z)':' (Ctrl Z)')} onClick={undoEdit}><Undo2 size={16}/> {t('Desfazer')}</button>
            <button type="button" role="switch" aria-checked={live} className="live-toggle" onClick={()=>setLive(!live)}><span className={'switch'+(live?' on':'')}/>{t(live?'Ao vivo':'Manual')}</button>
            {editorMode!=='blocks'&&<button type="button" className="control expression-toggle" aria-pressed={codeMuted}
              title={t('Desativar ou reativar a seleção ou a linha na prévia')+' (Alt+M)'} onMouseDown={e=>e.preventDefault()}
              onClick={()=>{
                if(codeMuted) cancelMute();
                else if(muteTarget.current) muteTarget.current();
                else setNotice('Clique em uma linha de código para desativá-la.');
              }}>{t(codeMuted?'Reativar':'Desativar')}</button>}
            {(editorMode==='page'||(editorMode==='tabs'&&address.tab==='frame'))&&<button className="control expression-toggle" type="button" aria-label={t('Valores')} aria-pressed={expressionValues}
              title={t('Passe o cursor sobre uma expressão por quadro para ver os valores.')}
              onMouseDown={e=>e.preventDefault()} onClick={()=>setExpressionValues(value=>!value)}><Activity size={14}/><span>{t('Valores')}</span></button>}
            </div>
            <div className="inline-actions editor-buttons">
              <div className="anchored">
                <IconButton label={t('Ações do código')} active={menu==='editor'} onClick={()=>setMenu(menu==='editor'?null:'editor')}><Ellipsis size={17}/></IconButton>
                {menu==='editor'&&<div className="popover right editor-menu">
                  <button onClick={()=>{setMenu(null);void copySource();}}><Copy size={15}/> {t('Copiar todo o código')}</button>
                  <button onClick={()=>{setMenu(null);void copySource(true);}}><FileCode2 size={15}/> {t('Copiar como Markdown')}</button>
                  <button onClick={()=>{setMenu(null);saveSource();}}><Download size={15}/> {t('Salvar código como texto')}</button>
                  {editorMode!=='blocks'&&<>
                    <hr/>
                    <button aria-pressed={codeControls} onClick={()=>setCodeControls(!codeControls)}><SlidersHorizontal size={15}/> {t('Controles no código')} {codeControls&&<Check size={13}/>}</button>
                    <button onClick={()=>{setMenu(null);setFormatSignal(x=>x+1);}}><Braces size={15}/> {t('Formatar código')}</button>
                  </>}
                </div>}
              </div>
              <button className="control primary apply" aria-label={t('Aplicar preset')} onClick={()=>void apply()}><Play size={13} fill="currentColor"/> {t('Aplicar')} <kbd>{hotkey}</kbd></button></div>
          </div>
          {editorMode==='tabs'&&<>
          <div className="code-tabs" role="tablist" aria-label={t('Blocos do preset')}>
            {tabs.map(([tab,label,short])=><button key={tab} role="tab" aria-label={sectionLabel(label)} title={sectionLabel(label)} aria-selected={address.tab===tab} className={address.tab===tab?'selected':''}
              onClick={()=>goTo(tab==='shapes'||tab==='waves'?{tab,slot:0,part:'base'}:{tab})}><span>{short}</span>{errors.some(e=>e.page.split('/')[0]===tab)&&<i/>}</button>)}
          </div>
          {custom&&<div className="layer-toolbar">
            <label>{t('Camada')} <select aria-label={t('Camada')} value={address.slot} onChange={e=>goTo({...address,slot:Number(e.target.value)})}>{[0,1,2,3].map(i=><option value={i} key={i}>{i+1}</option>)}</select></label>
            <label>{t('Bloco')} <select aria-label={t('Bloco da camada')} value={address.part} onChange={e=>goTo({...address,part:e.target.value as Address['part']})}>
              <option value="base">{t('Base')}</option><option value="init">{t('Inicialização')}</option><option value="frame">{t('Por quadro')}</option>{address.tab==='waves'&&<option value="point">{t('Por ponto')}</option>}
            </select></label>
          </div>}

          </>}
          <CodeMute.Provider value={{active:codeMuted,target:muteTarget,cancel:cancelMute,toggle:candidate=>{
            if(clearMute.current){stopAudition();return;}
            if(!candidate){setNotice('Selecione uma expressão ou uma linha com código.');return;}
            setNotice('');
            clearMute.current=candidate.mark();
            setCodeMuted(true);
            previewFormula(candidate.page,candidate.text,true);
          }}}>
          <Suspense fallback={<div className="loading-editor">{t('Carregando Monaco…')}</div>}>
            {editorMode==='blocks' ? <BlockEditor key={project.id+blockStage} stage={blockStage} code={project.pages[blockStage]??''}
              onStage={tab=>setAddress({tab})} onCode={()=>goTo({tab:blockStage})} onEntry={openDoc}
              onChange={text=>{
                if(!blockGesture.current){
                  const history=blockUndo.current.get(blockKey)??[];
                  history.push(project.pages[blockStage]??'');
                  blockUndo.current.set(blockKey,history.slice(-50));
                }
                setPage(blockStage,text);
              }} onExperiment={(text,phase)=>{
                blockGesture.current=phase==='change';
                previewExperiment(blockStage,text,phase);
              }}/>
            : editorMode==='page' ? <UnifiedEditor key={project.id} id={project.id} pages={project.pages} errors={errors} formatSignal={formatSignal}
              target={pageTarget} undoSignals={undoSignals} controls={codeControls} expressionValues={expressionValues} variables={telemetry.variables}
              onExperiment={previewExperiment} onAudition={previewFormula} onPage={setPage} onPages={setAllPages} onEntry={openDoc} onApply={()=>void apply()}
              onCursor={(line,col,section)=>{
                setCursor([line,col]);
                setAddress(previous=>addressKey(previous)===addressKey(section)?previous:section);
              }}/>
              : <Editor id={project.id} address={address} value={project.pages[currentPage]??''} errors={errors} formatSignal={formatSignal} undoSignal={undoSignals[currentPage]??0} controls={codeControls} onExperiment={(text,phase)=>previewExperiment(currentPage,text,phase)}
              expressionValues={expressionValues} variables={telemetry.variables} onAudition={text=>previewFormula(currentPage,text)}
              onChange={value=>setPage(currentPage,value)} onEntry={openDoc} onApply={()=>void apply()} onCursor={(line,col)=>setCursor([line,col])}/>}
          </Suspense>
          </CodeMute.Provider>
          {errors.length>0&&<div className="error-list" role="alert">{errors.map((error,i)=><button key={i} onClick={()=>{
            const [tab,slot,part]=error.page.split('/');goTo({tab:tab as Address['tab'],...(slot===undefined?{}:{slot:Number(slot),part:part as Address['part']})});
          }}><TriangleAlert size={14}/><span><bdi dir="ltr">{error.page} · L{error.line}</bdi> · {diagnostic(error.message)}</span></button>)}</div>}
          <div className="editor-status">{editorMode==='blocks'?<span>{blockStage==='frame'?'per_frame':'per_pixel'}</span>:<><span>{t('Lin. {line}, col. {col}',{line:cursor[0],col:cursor[1]})}</span><span>UTF-8</span></>}<span>{shaderTab?'GLSL ES 3.00':`EEL ${project.version}`}</span></div>
          {showEditor&&(showPreview||showReference)&&<div role="separator" aria-label={t('Redimensionar editor')} aria-orientation="vertical" className="gutter after" onPointerDown={e=>onResizePanel('editor',e)}/>}
        </section>

        <section className="panel preview-panel" hidden={!showPreview} aria-label={t('Prévia')}>
          <div className="pane-heading"><h2><ScanLine size={16}/> {t('Prévia')}</h2><div className="inline-actions"><span className="gpu-tag">WEBGL2</span><IconButton label={t(maximize?'Restaurar painéis':'Maximizar prévia')} onClick={()=>setMaximize(!maximize)}>{maximize?<Minimize size={16}/>:<Maximize size={16}/>}</IconButton></div></div>
          <div className="preview-content">
            <div className="display" ref={screen}>
              <canvas ref={frameCanvas} className="frame-canvas" aria-label={t('Visualização Butterchurn')}/>
              <canvas ref={meshCanvas} className="mesh-canvas" hidden={!mesh}/>
              <div className="preview-corners" aria-hidden="true"><i/><i/><i/><i/></div>
              <div className="screen-top"><span className={'screen-status '+(paused?'is-paused':'')}><i/>{t(paused?'Pausado':'Prévia')}</span><span>{mesh?t('Malha {size}',{size:meshWidth+' × '+meshHeight}):t('Realimentação')}</span></div>
              <div className="screen-bottom"><div><strong dir="auto">{store.projects.find(p=>p.id===renderedId)?.name ?? (renderedId ? t('Último preset válido') : project.name)}</strong><small>Butterchurn</small></div><Resolution feed={telemetry.metrics}/></div>
              {engineError&&<div className="preview-error" role="alert">{diagnostic(engineError)}</div>}
            </div>
            <div className="transport">
              <div className="inline-actions">
                <button className="transport-play" aria-label={t(paused?'Continuar':'Pausar')} title={t(paused?'Continuar':'Pausar')} onClick={()=>{if(engine.current)engine.current.paused=!paused;setPaused(!paused);}}>{paused?<Play size={15} fill="currentColor"/>:<Pause size={15} fill="currentColor"/>}</button>
                <IconButton label={t('Reiniciar tempo e variáveis')} onClick={()=>{const e=engine.current;if(e?.applied) void e.apply(e.applied,true).then(found=>{if(found.length)setNotice(found[0].message);});}}><RotateCcw size={iconSize}/></IconButton>
                <IconButton label={t('Limpar realimentação')} onClick={()=>engine.current?.clearFeedback()}><Eraser size={iconSize}/></IconButton>
                <IconButton label={t('Alternar malha por pixel')} active={mesh} onClick={()=>setMesh(!mesh)}><Grid3X3 size={iconSize}/></IconButton>
              </div>
              <div className="transport-right"><label className="speed"><select aria-label={t('Velocidade')} value={speed} onChange={e=>{const value=Number(e.target.value);setSpeed(value);if(engine.current)engine.current.speed=value;}}>{[.25,.5,1,1.5,2,4].map(n=><option key={n} value={n}>{n.toLocaleString(locale)}×</option>)}</select></label><FrameRate feed={telemetry.metrics}/></div>
            </div>
            <section className="audio" aria-label={t('Análise de áudio')}>
              <div className="audio-heading"><h2><AudioLines size={14}/> {t('Áudio')}</h2>
                <IconButton label={t('Gráficos de áudio')} active={scopes} onClick={()=>setScopes(!scopes)}><Activity size={15}/></IconButton><label className="source-select">{mode==='mic'?<Mic size={14}/>:mode==='file'?<FileAudio size={14}/>:mode==='manual'?<Settings2 size={14}/>:<Activity size={14}/>}
                <select aria-label={t('Fonte de áudio')} value={mode} onChange={e=>void selectAudio(e.target.value as AudioMode)}><option value="synth">{t('Sintético')}</option><option value="file">{t('Arquivo local')}</option><option value="mic">{t('Microfone')}</option><option value="manual">{t('Simulação manual')}</option></select></label>
                {mode==='file'&&<><IconButton label={t('Trocar arquivo de áudio')} onClick={()=>audioInput.current?.click()}><FolderOpen size={15}/></IconButton><IconButton label={t(muted?'Ativar som':'Silenciar som')} onClick={()=>{engine.current?.setMuted(!muted);setMuted(!muted);}}>{muted?<VolumeX size={15}/>:<Volume2 size={15}/>}</IconButton></>}
              </div>
              {audioName&&<p className="audio-file" dir="auto" title={audioName}>{audioName}</p>}
              {showPreview&&scopes&&<AudioScopes feed={telemetry.audio}/>}
              <AudioBands feed={telemetry.levels} manualMode={mode==='manual'}
                onManual={values=>{if(engine.current)engine.current.manual=values;}}
                onBand={band=>{openDoc(reference.find(item=>item.name===band)!);setMaximize(false);}}/>
            </section>
          </div>
        </section>

        <aside className="panel reference-panel" hidden={!showReference} aria-label={t('Referência e inspeção')}>
          {(showEditor||showPreview)&&<div role="separator" aria-label={t('Redimensionar referência')} aria-orientation="vertical" className="gutter before" onPointerDown={e=>onResizePanel('reference',e)}/>}
          <div className="ref-tabs"><button className={docTab==='reference'?'selected':''} onClick={()=>setDocTab('reference')}>{t('Documentação')}</button><button className={docTab==='inspect'?'selected':''} onClick={()=>setDocTab('inspect')}>{t('Inspecionar')}</button><IconButton label={t('Ocultar referência')} onClick={()=>togglePanel('reference')}><PanelRight size={15}/></IconButton></div>
          <div className="reference-content">
          {docTab==='reference'?<>
            <FormulaBrowser selected={selected} onSelect={setSelected} shader={shaderTab} onExample={example}>
              {showReference&&selected&&<LiveValue feed={telemetry.variables} name={selected.name} onInspect={()=>{setWatch(previous=>[...new Set([...previous,selected.name])]);setDocTab('inspect');}}/>}
            </FormulaBrowser>
          </>:<>
            {showReference&&<VariableWatch feed={telemetry.variables} watch={watch}
              onOpen={name=>{const found=reference.find(item=>item.name===name);if(found)openDoc(found);}}
              onRemove={name=>setWatch(w=>w.filter(key=>key!==name))}
              onAdd={name=>setWatch(w=>[...w,name])}/>}
            <div className="inspect-section"><h3>{t('Parâmetros base')}</h3>{([
              ['decay',0,1,.001],['zoom',.8,1.2,.001],['rot',-.2,.2,.001],['warp',0,2,.001],['dx',-.1,.1,.001],['dy',-.1,.1,.001],['wave_a',0,1,.01],['echo_alpha',0,1,.01],['gammaadj',.1,3,.01],
            ] as const).map(([key,min,max,step])=><label className="slider-row" key={key}><span><code>{key}</code><code>{fmt(baseValues[key]??baseDefaults[key],3)}</code></span><input aria-label={key} type="range" min={min} max={max} step={step} value={baseValues[key]??baseDefaults[key]} onChange={e=>setPage('base',changeBase(project.pages.base??'',key,Number(e.target.value)))}/></label>)}
              <p>{t('Equações por quadro podem substituir estes valores.')}</p>
            </div>
          </>}
          </div>

        </aside>
      </main>
    </div>
    <footer className="footer"><span className={status==='error'||engineError?'warning':''}><i/> {statusLabel}</span><span className="footer-engine">Butterchurn {engineVersion} <b>·</b> MilkDrop Lab</span><button onClick={()=>{openDoc(reference[reference.length-1]);setMaximize(false);}}><BookOpen size={13}/> {t('Compatibilidade')}</button></footer>
    {notice&&<div className="notice" role="status"><span>{diagnostic(notice)}</span><IconButton label={t('Fechar aviso')} onClick={()=>setNotice('')}><X size={15}/></IconButton></div>}
    <input ref={importInput} type="file" accept=".milk,.json" hidden onChange={e=>{const file=e.target.files?.[0];if(file)void importPreset(file);e.target.value='';}}/>
    <input ref={audioInput} type="file" accept="audio/*" hidden onChange={e=>{const file=e.target.files?.[0];if(file)void selectAudio('file',file);e.target.value='';}}/>

    {modal&&<div className="backdrop" onClick={()=>setModal(null)}>
      <section className={'dialog '+(modal==='lessons'?'lesson-dialog':'')} role="dialog" aria-modal="true" aria-label={t(modal==='lessons'?'Trilha de exercícios':modal==='history'?'Histórico de versões':modal==='rename'?'Renomear preset':'Excluir preset')} onClick={e=>e.stopPropagation()}>
        <header><h2>{modal==='lessons'?<><GraduationCap size={20}/> {t('Trilha de exercícios')}</>:modal==='history'?<><History size={19}/> {t('Histórico de versões')}</>:t(modal==='rename'?'Renomear preset':'Excluir preset')}</h2><IconButton label={t('Fechar')} onClick={()=>setModal(null)}><X size={18}/></IconButton></header>
        {modal==='lessons'&&<div className="lesson-layout">
          <nav aria-label={t('Aulas')}>{lessons.map((l,i)=><button key={i} className={i===lessonIndex?'selected':''} onClick={()=>{setLessonIndex(i);setSolution(false);}}><span>{String(i+1).padStart(2,'0')}</span>{l.title}</button>)}</nav>
          <article><span className="tag">{t('Exercício {n} de {total}',{n:lessonIndex+1,total:lessons.length})}</span><h3>{lesson.title}</h3><p><InlineText text={lesson.theory}/></p><h4>{t('Resultado esperado')}</h4><p><InlineText text={lesson.goal}/></p>
            <button className="control primary" onClick={()=>{chooseProject(newProject(lesson.title,lesson.start()),true,lesson.address);setModal(null);setMaximize(false);setPanels(p=>({...p,editor:true,preview:true}));}}><Play size={14}/> {t('Carregar preset inicial')}</button>
            <details open={solution} onToggle={e=>setSolution(e.currentTarget.open)}><summary>{t('Solução')}</summary>
              <pre>{presetPages(lesson.solve(lesson.start()))[addressKey(lesson.address)]||t('A solução usa os blocos do preset carregado.')}</pre>
              <button className="control secondary" onClick={()=>{chooseProject(newProject(projectName('{nome} — solução',lesson.title),lesson.solve(lesson.start())),true,lesson.address);setModal(null);setMaximize(false);setPanels(p=>({...p,editor:true,preview:true}));}}><Sparkles size={14}/> {t('Carregar solução')}</button>
            </details>
          </article>
        </div>}
        {modal==='history'&&<div className="dialog-body">
          <p>{t('Até 30 versões compiladas de “{nome}”.',{nome:project.name})}</p>
          {!project.history.length&&<p>{t('Nenhuma versão aplicada.')}</p>}
          {project.history.map((revision,i)=><div className="revision" key={i}><span><History size={15}/> {new Date(revision.at).toLocaleString(locale)}</span><button className="control secondary" onClick={()=>{const restored={...project,pages:revision.pages,version:revision.version};updateProject(project.id,()=>restored);void apply(restored);setModal(null);}}>{t('Restaurar')}</button></div>)}
        </div>}
        {modal==='rename'&&<form className="dialog-body" onSubmit={e=>{e.preventDefault();if(name.trim())updateProject(project.id,p=>({...p,name:name.trim()}));setModal(null);}}>
          <label>{t('Nome do preset')}<input dir="auto" autoFocus required value={name} onChange={e=>setName(e.target.value)}/></label><button className="control primary" type="submit">{t('Salvar nome')}</button>
        </form>}
        {modal==='delete'&&<div className="dialog-body"><p>{t('Excluir “{nome}” e seu histórico local?',{nome:project.name})}</p><div className="inline-actions"><button className="control secondary" onClick={()=>setModal(null)}>{t('Cancelar')}</button><button className="control danger" onClick={()=>{
          const rest=store.projects.filter(p=>p.id!==project.id);const next=rest[0]??newProject(t('Novo preset'),emptyPreset());activeRef.current=next;
          setStore({active:next.id,projects:rest.length?rest:[next]});setModal(null);setAddress(initialAddress);setPageTarget(null);void apply(next);
        }}>{t('Excluir preset')}</button></div></div>}
      </section>
    </div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
