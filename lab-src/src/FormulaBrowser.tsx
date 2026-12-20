import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronRight, Code2, Search, X } from 'lucide-react';
import { entryFor, reference, type Entry } from './reference';
import { tabs, type Address } from './preset';
import { curvePath, showHelp } from './formulaHelp';

const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const entries=reference.map(item=>({
  item, text:normalize([item.name,item.syntax,item.description,item.group,item.family].join(' ')),
}));
const filters=['EEL','GLSL','Variáveis','Guias'] as const;
function category(item:Entry) {
  return item.family ? item.group==='GLSL'?'GLSL':'EEL' : item.group==='Guias'?'Guias':'Variáveis';
}

type Tip={target:HTMLElement;item:Entry};
function Tooltip({tip,close}:{tip:Tip;close:()=>void}) {
  const ref=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const box=ref.current!;
    showHelp(box,tip.item);
    const r=tip.target.getBoundingClientRect();
    const left=r.left-box.offsetWidth-8;
    const top=left>8?r.top+(r.height-box.offsetHeight)/2:r.top-box.offsetHeight-6;
    box.style.left=Math.max(8,left>8?left:Math.min(r.left,innerWidth-box.offsetWidth-8))+'px';
    box.style.top=Math.max(8,Math.min(innerHeight-box.offsetHeight-8,top<8?r.bottom+6:top))+'px';
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};
    window.addEventListener('scroll',close,true);
    window.addEventListener('resize',close);
    window.addEventListener('keydown',escape);
    return ()=>{
      window.removeEventListener('scroll',close,true);
      window.removeEventListener('resize',close);
      window.removeEventListener('keydown',escape);
    };
  },[tip,close]);
  return createPortal(<div role="tooltip" ref={ref}/>,document.body);
}

function useHelp() {
  const [tip,setTip]=useState<Tip>();
  const close=useCallback(()=>setTip(undefined),[]);
  function hover(item:Entry) {
    return {
      'aria-description':item.description,
      onMouseEnter:(e:React.MouseEvent<HTMLElement>)=>setTip({item,target:e.currentTarget}),
      onMouseLeave:close,
      onFocus:(e:React.FocusEvent<HTMLElement>)=>{if(e.currentTarget.matches(':focus-visible'))setTip({item,target:e.currentTarget});},
      onBlur:close,
    };
  }
  return {hover,close,tooltip:tip&&<Tooltip tip={tip} close={close}/>};
}

export function FormulaCode({code,address,onSelect}:{code:string;address:Address;onSelect:(entry:Entry)=>void}){
  const {hover,close,tooltip}=useHelp();
  return <>{tooltip}{code.split(/([a-zA-Z_]\w*)/g).map((token,i)=>{
    const item=i%2?entryFor(token,address):undefined;
    return item?<button key={i} {...hover(item)} onClick={()=>{close();onSelect(item);}}>{token}</button>:token;
  })}</>;
}

type Props={
  selected?:Entry; onSelect:(entry?:Entry)=>void; shader:boolean;
  onExample:(entry:Entry)=>void; children:ReactNode;
};
export default function FormulaBrowser({selected,onSelect,shader,onExample,children}:Props) {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState<typeof filters[number]>();
  const current=filter ?? (shader?'GLSL':'EEL');
  const {hover,close,tooltip}=useHelp();
  const content=useRef<HTMLDivElement>(null);
  const savedScroll=useRef(0);
  const query=normalize(search.trim());
  useLayoutEffect(()=>{savedScroll.current=0;},[query,current]);
  useLayoutEffect(()=>{
    close();
    content.current!.parentElement!.scrollTop=selected?0:savedScroll.current;
  },[selected,query,current,close]);
  const results=query?entries.filter(row=>query.split(/\s+/).every(word=>row.text.includes(word)))
    .map(row=>row.item).sort((a,b)=>Number(b.name.toLowerCase()===query)-Number(a.name.toLowerCase()===query))
    :reference.filter(item=>category(item)===current);
  const groups=new Map<string,Entry[]>();
  for(const item of results){
    const key=query?'Resultados':item.family ?? item.group;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key)!.push(item);
  }

  return <div className="formula-browser" ref={content}>
    {tooltip}
    <div className="catalog-tools">
      <label className="search"><Search size={15}/><input aria-label="Buscar documentação" placeholder="Buscar na referência…" value={search}
        onChange={e=>{setSearch(e.target.value);onSelect();}}/>
        {search&&<button aria-label="Limpar busca" onClick={()=>{setSearch('');onSelect();}}><X size={14}/></button>}
      </label>
      {selected?<button className="catalog-back" onClick={()=>onSelect()}><ArrowLeft size={13}/>{query?'Resultados da busca':'Voltar ao catálogo'}</button>
        :<div className="doc-categories">{filters.map(name=><button key={name} aria-pressed={!query&&current===name}
          onClick={()=>{setFilter(name);setSearch('');}}>{name}</button>)}</div>}
    </div>
    {selected?<article className="doc-detail">
      <span className="tag">{selected.group}{selected.family?' · '+selected.family:''}</span>
      <h3 {...hover(selected)}>{selected.name}</h3>
      <p>{selected.description}</p>
      <div className="doc-data"><span>Sintaxe</span><code {...hover(selected)}>{selected.syntax}</code>
        <span>{selected.family?'Onde usar':'Contexto'}</span><b>{selected.family ? selected.group==='GLSL'?'Warp e Composite':'Equações EEL' : tabs.find(t=>t[0]===selected.address.tab)?.[1]}</b>
        <span>{selected.call?'Chamada':'Valores típicos'}</span><b>{selected.call??selected.typical}</b></div>
      {selected.example&&<><div className="example-label">EXEMPLO</div><pre><FormulaCode code={selected.example} address={selected.address} onSelect={onSelect}/></pre>
        <button className="control doc-load" onClick={()=>onExample(selected)}><Code2 size={15}/> {selected.group==='GLSL'?'Substituir shader pelo exemplo':'Carregar no editor'} <ChevronRight size={14}/></button></>}
      {children}
    </article>:<>
      <div className="catalog-count">{results.length} {query?'resultados':current==='EEL'||current==='GLSL'?'funções · '+current:current.toLowerCase()}</div>
      {!results.length&&<p>Tente “seno”, “graves” ou “zoom”.</p>}
      {[...groups].map(([name,list])=><section key={name} className="results">
        {!query&&<h4>{name}</h4>}
        {list.map(item=>{
          const curve=!query&&item.family&&curvePath(item);
          return <button key={item.group+item.name} {...hover(item)} onClick={()=>{
            savedScroll.current=content.current!.parentElement!.scrollTop;
            onSelect(item);
          }}>
            <code>{!query&&item.family?item.syntax:item.name}</code>
            {query?<small>{item.group}</small>:curve?<svg viewBox="-2 0 84 32" aria-hidden="true"><path d={curve}/></svg>:<span/>}
            <ChevronRight size={13}/>
          </button>;
        })}
      </section>)}
    </>}
  </div>;
}
