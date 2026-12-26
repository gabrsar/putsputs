import { t } from './i18n';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Braces, Copy, GripVertical, Plus, Power, Trash2, Waves, RotateCw, ZoomIn, MoveHorizontal, AudioLines, Orbit, type LucideIcon } from 'lucide-react';
import { appendBlock, blockLine, curves, equation, readBlocks, recipe, sources, targets, type Block, type Stage } from './blocks';
import type { ExperimentPhase } from './codeControls';
import { FormulaCode } from './FormulaBrowser';
import type { Entry } from './reference';

type Starter=[LucideIcon,string,string,string,string];
const starters:Record<Stage,Starter[]>={
  frame:[
    [ZoomIn,'Zoom nos graves','zoom','bass - 1','direct'],
    [RotateCw,'Giro suave','rot','time','sin'],
    [Waves,'Distorção','warp','mid','direct'],
    [MoveHorizontal,'Balanço','dx','time','cos'],
    [AudioLines,'Onda sonora','wave_a','1','direct'],
    [Orbit,'Rastro','decay','time','sin'],
  ],
  pixel:[
    [Orbit,'Anéis','zoom','rad * 8 - time','sin'],
    [RotateCw,'Redemoinho','rot','rad','direct'],
    [Waves,'Ondulação','dy','ang * 6 + time','sin'],
    [MoveHorizontal,'Reflexos','dx','rad * 8 - time','abs(sin)'],
  ],
};
type Props={
  stage:Stage; code:string; onStage:(stage:Stage)=>void; onCode:()=>void;
  onEntry:(entry:Entry)=>void;
  onChange:(code:string)=>void; onExperiment:(code:string,phase:ExperimentPhase)=>void;
};

export default function BlockEditor({stage,code,onStage,onChange,onExperiment,onCode,onEntry}:Props) {
  const {blocks,lines,comment,manual}=readBlocks(code,stage);
  const [drag,setDrag]=useState<number>();
  const [over,setOver]=useState<number>();
  const end=useRef<HTMLDivElement>(null);
  const options=targets[stage];
  function add(block:Block){
    onChange(appendBlock(code,block));
    requestAnimationFrame(()=>end.current?.scrollIntoView({block:'nearest'}));
  }
  function update(index:number,patch:Partial<Block>,slide=false){
    const item=blocks[index];
    const line=lines[item.line];
    lines[item.line]=line.replace(line.trim(),blockLine({...item,...patch}));
    const text=lines.join('\n');
    onChange(text);
    if(slide)onExperiment(text,'change');
  }
  function reorder(from:number,to:number) {
    if(from===to)return;
    const ordered=blocks.map(b=>lines[b.line].trim());
    ordered.splice(to,0,...ordered.splice(from,1));
    blocks.forEach((b,i)=>{lines[b.line]=lines[b.line].replace(lines[b.line].trim(),ordered[i]);});
    onChange(lines.join('\n'));
  }
  return <div className="block-editor">
    <div className="block-nav">
      <div className="editor-mode">
        <button aria-pressed={stage==='frame'} onClick={()=>onStage('frame')}>{t('Por quadro')}</button>
        <button aria-pressed={stage==='pixel'} onClick={()=>onStage('pixel')}>{t('Na malha')}</button>
      </div>
      <button onClick={onCode}><Braces size={14}/> {t('Ver código')}</button>
    </div>
    <div className="block-scroll">
      <h3>{t('Adicionar efeito')}</h3>
      <div className="block-palette">
        {starters[stage].map(([Icon,label,target,source,curve])=>
          <button key={target} disabled={comment} onClick={()=>add(recipe(stage,target,source,curve))}>
            <Icon size={16}/>{t(label)}<Plus size={13}/>
          </button>)}
      </div>
      {comment&&<p>{t('Feche o comentário aberto no código para inserir blocos.')}</p>}
      {manual.length>0&&<p>{t(manual.length===1?'Linha':'Linhas')} <bdi>{manual.join(', ')}</bdi> · {t('As fórmulas personalizadas foram preservadas. Use “Ver código” para editá-las.')}</p>}
      <h3>{t('Sequência')} <span>{blocks.length}</span></h3>
      {!blocks.length&&<p className="block-empty">{t('Escolha um efeito acima e ajuste a intensidade. Os blocos rodam de cima para baixo, depois do código existente.')}</p>}
      {blocks.map((block,i)=>{
        const {amount,target,source,curve,rate,enabled,mode}=block;
        const limit=mode==='set'?Math.max(1,options[target].amount*3):Number((options[target].amount*3).toPrecision(4));
        const slider=(name:string,key:'amount'|'rate',value:number,max:number,step:number)=>
          <label className="block-slider">{name}
            <input type="range" aria-label={name} min={Math.min(value,key==='rate'?0:-max)} max={Math.max(value,max)} step={step} value={value}
              onChange={e=>update(i,{[key]:e.target.valueAsNumber},true)}
              onPointerUp={()=>onExperiment(code,'commit')} onPointerCancel={()=>onExperiment(code,'commit')}
              onKeyUp={()=>onExperiment(code,'commit')} onBlur={()=>onExperiment(code,'commit')}/>
            <output>{value}</output>
          </label>;
        return <section className="effect" key={i} aria-label={t('Bloco {n}',{n:i+1})} data-active={enabled} data-over={over===i}
          onDragOver={e=>{if(drag!==undefined){e.preventDefault();setOver(i);}}}
          onDrop={e=>{e.preventDefault();if(drag!==undefined)reorder(drag,i);setDrag(undefined);setOver(undefined);}}>
          <header>
            <span className="block-grip" draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',String(i));setDrag(i);}} onDragEnd={()=>{setDrag(undefined);setOver(undefined);}}><GripVertical size={15}/>{String(i+1).padStart(2,'0')}</span>
            <button title={t('Ativar bloco')} aria-pressed={enabled} onClick={()=>update(i,{enabled:!enabled})}><Power size={14}/></button>
            <select aria-label={t('Parâmetro')} value={target} onChange={e=>update(i,{target:e.target.value,amount:options[e.target.value].amount})}>
              {Object.entries(options).map(([key,targetOption])=><option key={key} value={key}>{t(targetOption.label)}</option>)}
            </select>
            <button title={t('Mover para cima')} disabled={!i} onClick={()=>reorder(i,i-1)}><ArrowUp size={14}/></button>
            <button title={t('Mover para baixo')} disabled={i===blocks.length-1} onClick={()=>reorder(i,i+1)}><ArrowDown size={14}/></button>
            <button title={t('Duplicar bloco')} disabled={comment} onClick={()=>add(block)}><Copy size={13}/></button>
            <button title={t('Remover bloco')} onClick={()=>{lines.splice(block.line,1);onChange(lines.join('\n'));}}><Trash2 size={14}/></button>
          </header>
          <div className="block-fields">
            <label>{t('Sinal')}<select value={source} onChange={e=>update(i,{source:e.target.value})}>
              {Object.entries(sources[stage]).map(([key,name])=><option key={key} value={key}>{t(name)}</option>)}
            </select></label>
            <label>{t('Curva')}<select value={curve} onChange={e=>update(i,{curve:e.target.value})}>
              {Object.entries(curves).map(([key,name])=><option key={key} value={key}>{t(name)}</option>)}
            </select></label>
            <label>{t('Operação')}<select value={mode} onChange={e=>update(i,{mode:e.target.value as Block['mode']})}>
              <option value="add">{t('Somar')}</option><option value="multiply">{t('Multiplicar')}</option><option value="set">{t('Definir')}</option>
            </select></label>
          </div>
          {slider(t('Intensidade'),'amount',amount,limit,mode==='set' ? .001 : limit/300)}
          {source!=='1'&&slider(t(source==='time'?'Velocidade':'Ganho'),'rate',rate,10,.05)}
          <code><FormulaCode code={equation(block)} address={{tab:stage}} onSelect={onEntry}/></code>
        </section>;
      })}
      <div ref={end}/>
    </div>
  </div>;
}
