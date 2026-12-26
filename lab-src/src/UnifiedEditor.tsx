import { t, sectionLabel } from './i18n';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import Editor, { format } from './Editor';
import { addressKey, layerSlots, parseBase, partLabels, shapeParts, tabs, waveParts, type Address, type Diagnostic, type Pages } from './preset';
import type { ExperimentPhase } from './codeControls';
import type { Entry } from './reference';
import type { Telemetry } from './telemetry';

type Location = { address: Address; sequence: number };

function Disclosure({ label, section, open, errors, onToggle, children }: {
  label: string; section: string; open:boolean; errors:number; onToggle:()=>void; children:ReactNode;
}) {
  const [visited,setVisited] = useState(open);
  useEffect(()=>{if(open)setVisited(true);},[open]);
  return <section className="code-section" data-section={section}>
    <h3><button className="code-section-toggle" type="button" aria-expanded={open} onClick={onToggle}>
      <ChevronRight size={15} className="section-chevron"/>
      <span>{label}</span>
      {errors>0&&<small className="section-errors" title={t('Erros')+' · '+errors}>{errors}</small>}
    </button></h3>
    {(open||visited)&&<div className="code-section-body" hidden={!open}>{children}</div>}
  </section>;
}

type Props = {
  id:string; pages:Pages; errors:Diagnostic[]; formatSignal:number; target:Location|null; undoSignals:Record<string,number>;
  controls:boolean; onExperiment:(page:string,text:string,phase:ExperimentPhase)=>void;
  onAudition:(page:string,text:string|null)=>void;
  expressionValues:boolean; variables:Telemetry['variables'];
  onPage:(page:string,value:string)=>void; onPages:(pages:Pages)=>void; onEntry:(entry:Entry)=>void;
  onApply:()=>void; onCursor:(line:number,column:number,address:Address)=>void;
};

export default function UnifiedEditor(props: Props) {
  const { id, pages, errors, target } = props;
  const scroll = useRef<HTMLDivElement>(null);
  const [folds,setFolds] = useState<Record<string,boolean>>({});
  const lastFormat = useRef(props.formatSignal);
  const [jump,setJump] = useState<Location|null>(null);

  const isOpen = (section:string, defaultOpen:boolean) => folds[section] ?? defaultOpen;
  const toggle = (section:string, open:boolean) => setFolds(previous=>({...previous,[section]:!open}));
  const count = (section:string) => errors.filter(error=>error.page===section||error.page.startsWith(section+'/')).length;

  useEffect(()=>{
    if (!target) return;
    const section = addressKey(target.address);
    const [tab,slot] = section.split('/');
    setFolds(previous=>({...previous,[tab]:true,...(slot!==undefined?{[tab+'/'+slot]:true,[section]:true}:{})}));
    setJump(target);
  },[target]);

  useEffect(()=>{
    if (!jump) return;
    const section = addressKey(jump.address);
    const heading = Array.from(scroll.current?.querySelectorAll<HTMLElement>('[data-section]') ?? [])
      .find(element=>element.dataset.section===section);
    if (heading && scroll.current) {
      scroll.current.scrollTop += heading.getBoundingClientRect().top - scroll.current.getBoundingClientRect().top;
    }
  },[jump]);

  useEffect(()=>{
    if (lastFormat.current===props.formatSignal) return;
    lastFormat.current=props.formatSignal;
    const formatted = Object.fromEntries(Object.entries(pages).map(([page,code])=>[page,format(code,page==='warp'||page==='comp')]));
    props.onPages(formatted);
  },[props.formatSignal]);

  function block(address:Address,label:string) {
    const key=addressKey(address);
    return <Editor id={id+'-page'} address={address} value={pages[key]??''} errors={errors} undoSignal={props.undoSignals[key]??0}
      expressionValues={props.expressionValues} variables={props.variables} onAudition={text=>props.onAudition(key,text)}
      controls={props.controls} onExperiment={(text,phase)=>props.onExperiment(key,text,phase)} inlineLabel={label} onChange={value=>props.onPage(key,value)} onEntry={props.onEntry}
      onApply={props.onApply} onCursor={(line,column)=>props.onCursor(line,column,address)}/>;
  }

  function hasContent(tab:'shapes'|'waves',slot:number) {
    const prefix=`${tab}/${slot}/`;
    const { values, errors:baseErrors } = parseBase(pages[prefix+'base']??'',tab);
    return baseErrors.length>0 || Object.entries(values).some(([key,value])=>key!=='enabled'||value!==0)
      || Object.entries(pages).some(([key,value])=>key.startsWith(prefix)&&key!==prefix+'base'&&value.trim());
  }

  return <div className="unified-editor">
    <div className="unified-toolbar">
      <button type="button" onClick={()=>setFolds(Object.fromEntries(tabs.map(([tab])=>[tab,true])))}>{t('Expandir seções')}</button>
      <button type="button" onClick={()=>{setFolds(Object.fromEntries(tabs.map(([tab])=>[tab,false])));if(scroll.current)scroll.current.scrollTop=0;}}>{t('Recolher tudo')}</button>
    </div>
    <div className="unified-scroll" ref={scroll} aria-label={t('Código do preset em página única')}>
      {tabs.map(([tab,source])=>{
        const label=sectionLabel(source);
        const custom = tab==='shapes'||tab==='waves';
        const open = isOpen(tab,custom?layerSlots.some(slot=>hasContent(tab,slot)):true);
        return <Disclosure key={tab} label={label} section={tab} open={open} errors={count(tab)} onToggle={()=>toggle(tab,open)}>
          {custom ? layerSlots.map(slot=>{
            const key=`${tab}/${slot}`;
            const slotLabel=t('Camada {n}',{n:slot+1});
            const slotOpen=isOpen(key,Boolean(hasContent(tab,slot)));
            return <Disclosure key={slot} section={key} label={slotLabel} open={slotOpen} errors={count(key)} onToggle={()=>toggle(key,slotOpen)}>
              {(tab==='waves'?waveParts:shapeParts).map(part=>{
                const address={tab,slot,part};
                const page=addressKey(address);
                const partOpen=isOpen(page,part==='base'||Boolean(pages[page]?.trim()));
                return <Disclosure key={part} section={page} label={sectionLabel(partLabels[part])} open={partOpen} errors={count(page)} onToggle={()=>toggle(page,partOpen)}>
                  {block(address,`${label} · ${slotLabel} · ${sectionLabel(partLabels[part])}`)}
                </Disclosure>;
              })}
            </Disclosure>;
          }) : block({tab},label)}
        </Disclosure>;
      })}
    </div>
  </div>;
}
