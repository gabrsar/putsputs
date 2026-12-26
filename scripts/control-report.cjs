// Merge independent evidence. Missing measurements always remain pending.
// node scripts/control-report.cjs <batch directory> <old DJ matrix> <output directory>
const fs=require('node:fs'),path=require('node:path');
const [batch,historyPath,output]=process.argv.slice(2);
if(!batch||!historyPath||!output)throw Error('Expected batch, old DJ matrix and output directory');
const read=file=>fs.readFileSync(file,'utf8'),json=file=>JSON.parse(read(file));
const get=name=>json(path.join(batch,name+'.json'));
function lines(name){
 const file=path.join(batch,name+'.jsonl');
 return fs.existsSync(file)?read(file).trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)):[];
}
const index=(rows,key='id')=>new Map(rows.map(r=>[r[key],r]));
const audit=get('current-full'),base=get('base'),historical=json(historyPath);
const old=index(base.rows),history=index(historical.rows);
const panels=index([...lines('panel'),...lines('panelFinal'),...lines('clubpanel')],'slug');
const conditional=index(lines('branching'),'slug');
const variants=index(lines('variants'),'slug');
const diffs=get('diffs');
const batches=['effects','milk','original','conditional','extra','wings','vorts','rings','scenes','focus',
 'shared','filters','activated','legacy','retry','specific','late','alternate','printed','club'];
const data=new Map(batches.map(name=>[name,index(lines(name),'slug')]));
const failures=[];
const lookup=(id,name)=>{
 const tests=[];
 for(const [suite,rows] of data){
  const r=rows.get(id);
  if(!r||r.error||r.errors?.length||!Array.isArray(r.tests?.[name]))continue;
  const [pixels,delta]=r.tests[name],ref=r.repeat;
  const signal=!!ref&&(delta>ref[1]||delta===0&&ref[0]===0&&pixels>0);
  tests.push({suite,pixels,delta,reference:ref,signal});
 }
 return tests;
};
const n=(rows,pred)=>rows.filter(pred).length;
const add=(rows,fn)=>rows.reduce((sum,row)=>sum+fn(row),0);
const report=[],all=audit.rows;
let matches=0,partial=0,unresolved=0;
for(const r of all){
 const before=index(old.get(r.id).fields,'name'),h=history.get(r.id),ui=panels.get(r.id),v=variants.get(r.id);
 const extra=conditional.get(r.id);
 if(extra?.fail?.length||extra?.errors?.length)failures.push(r.id);
 if(!ui||ui.fail?.length||ui.errors?.length||ui.error)failures.push(r.id);
 r.url='http://localhost:7777/?preset='+r.id+'&controls=1';
 r.aliases=h?.aliases??[];
 r.visualTest=v?{framesLit:v.tests,duplicates:v.duplicates,errors:v.errors}:null;
 r.original=fs.existsSync(path.join(batch,'review',r.id+'.png'))&&fs.existsSync(path.join(batch,'before',r.id+'.png'))?
  {mean:diffs[r.id]?.[0]??0,peak:diffs[r.id]?.[1]??0}:null;
 const keys=new Set(r.fields.map(f=>f.name));
 r.milkEvidence={};
 for(const [key,state] of Object.entries(r.milk??{})){
  const name='milk:'+key;
  if(state!=='excluded')keys.add(name);
  r.milkEvidence[key]={state,ui:ui?.tests?.[name],tests:lookup(r.id,name)};
 }
 r.proposals=h.proposal.campos.map(c=>{
  const parts=String(c.chave).split(/\s*[,;+\/|]\s*/g);
  const linked=parts.map(part=>[part,'uniform:'+part,'milk:'+part].find(k=>keys.has(k)));
  if(linked.every(Boolean))matches++;else if(linked.some(Boolean))partial++;else unresolved++;
  return {key:c.chave,decision:c.decisao,widget:c.componente,range:c.faixa,linked,missing:parts.filter((_,i)=>!linked[i])};
 });
 for(const f of r.fields){
  const previous=before.get(f.name);
  f.added=!previous;
  // The three switches arrived independently in the same local checkout.
  f.concurrent=f.added&&r.id==='shader-club-fog'&&['laserVertical','laserHorizontal','laserSpin'].includes(f.name);
  f.rangeChanged=!!previous&&(JSON.stringify(f.suggested)!==JSON.stringify(previous.suggested)||f.min!==previous.min||f.max!==previous.max);
  f.interface=ui?.tests?.[f.name]??ui?.stageTests?.[f.name]??ui?.nativeTests?.[f.name]??'pendente';
  f.conditionalTest=extra?.tests?.[f.name];
  f.tabs=Object.keys(ui?.tabs??{}).filter(t=>ui.tabs[t].includes(f.name));
  f.tests=lookup(r.id,f.name);
  f.signal=f.tests.some(t=>t.signal);
  f.status=f.signal?'diferença medida, confirmar significado':'efeito pendente';
 }
 const added=r.fields.filter(f=>f.added&&!f.concurrent);
 r.counts={before:before.size,after:r.fields.length,stage:n(r.fields,f=>f.scope==='stage'),added:added.length,
  rangeChanged:n(r.fields,f=>f.rangeChanged),ui:n(added,f=>f.interface==='ok'||f.conditionalTest==='ok'),signal:n(added,f=>f.signal),
  pending:n(added,f=>!f.signal),variants:Object.keys(v?.tests??{}).length};
 const c=r.counts;
 report.push('| ['+r.name.replaceAll('|',' / ')+']('+r.url+') | '+[r.engine,c.before,c.after,c.added,c.rangeChanged,c.ui,c.signal,c.pending,c.variants].join(' | ')+' |');
}
const count=k=>add(all,r=>r.counts[k]);
const totals={...audit.totals,previous:count('before'),added:count('added'),stage:count('stage'),changedRanges:count('rangeChanged'),
 addedInterface:count('ui'),addedSignal:count('signal'),addedPending:count('pending'),variants:count('variants'),
 originalIdentical:n(all,r=>r.original?.peak===0),originalMeasured:n(all,r=>r.original),originalPeak:Math.max(...all.map(r=>r.original?.peak??0)),
 panelsFailed:failures,affected:n(all,r=>r.counts.added>0),proposals:{matches,partial,unresolved}};
totals.concurrent=add(all,r=>n(r.fields,f=>f.concurrent));
totals.numeric=add(all,r=>n(r.fields,f=>!f.options));
totals.recommended=add(all,r=>n(r.fields,f=>!!f.suggested));
totals.branchTests=add(all,r=>n(r.fields,f=>f.conditionalTest==='ok'));
totals.colorGroups=add(all,r=>new Set(r.fields.map(f=>f.colorGroup).filter(Boolean)).size);
const t=totals;
const gestures=lines('movement');
const files={
 'matriz.json':JSON.stringify({...audit,totals,gestures,sources:'fontes.json',rows:all},null,1),
 'fontes.json':JSON.stringify(audit.sources),
 'pendentes.json':JSON.stringify(all.map(r=>({id:r.id,url:r.url,addedWithoutSignal:r.fields.filter(f=>f.added&&!f.concurrent&&!f.signal).map(f=>f.name),
 missingFromProposal:r.proposals.filter(c=>c.missing.length).map(c=>c.key)})),null,1)
};
const note=[
 '# Parâmetros dos visuais do PutsPuts','',
 '**Cobertura parcial.** '+t.affected+' visuais receberam controles. A auditoria compara chaves por visual. Um controle compartilhado pode aparecer em muitos visuais.',
 '',
 'A rodada dos painéis DJ criou '+historical.totals.leads+' gestos. Os campos foram de '+add(historical.rows,r=>r.previous.fields.length)+' a '+historical.totals.fields+'. A revisão atual partiu de uma cópia local com '+t.previous+' campos. Essa diferença de versão importa na comparação.',
 '',
 'O catálogo agora contém '+t.fields+' ocorrências de campos, incluindo '+t.stage+' compartilhadas pelo palco. Foram acrescentadas '+t.added+' e alteradas '+t.changedRanges+' faixas ou sugestões de campos anteriores. Também apareceram '+t.concurrent+' chaves de outro trabalho local em Club Fog. Foram mantidas e excluídas das contagens de acréscimos desta revisão. Os controles gerais de equação do MilkDrop ficam em milkEvidence, separados dos totais.',
 '',
 'Dos novos campos, '+t.addedInterface+' foram exercitados pelo editor numérico, incluindo testes com pré-requisitos ativos. Foram feitos '+t.branchTests+' testes de campos condicionais no painel. '+t.addedSignal+' produziram diferença na imagem superior à variação de referência. '+t.addedPending+' continuam sem essa evidência. Os grupos podem se sobrepor. A diferença de pixels sozinha não demonstra o significado de cada ajuste.',
 '',
 'A varredura leu '+Object.keys(audit.sources.files).length+' arquivos e sinalizou '+t.candidates+' ocorrências para triagem. O número inclui repetições, estados, constantes de cálculo e limites. É uma lista de trabalho, sem estimativa de quantos parâmetros independentes faltam. Os controles têm referências textuais de origem quando identificadas. A análise não resolve todos os aliases, dependências, passes, programas embutidos ou recursos gerados em execução.',
 '',
 'Nas fichas antigas, '+matches+' propostas têm todas as chaves localizadas, '+partial+' têm parte das chaves e '+unresolved+' precisam de correspondência manual. Termos como “paleta” podem representar vários controles. O cruzamento por nome não decide equivalência artística.',
 '',
 '## Como conferir','',
 '- [Matriz por visual e campo](matriz.json) com referência, faixa, sugestão, componente, condições, comparação de propostas, ensaios e diferenças. O campo tests contém lote, pixels, diferença média e referência.',
 '- [Candidatos nas fontes](fontes.json) com arquivo e triplas de linha, coluna e literal. As posições referem-se à cópia de trabalho no momento da coleta.',
 '- [Pendências por visual](pendentes.json) com novos controles sem sinal e propostas que ainda exigem revisão.',
 '- O teste de gesto em Asas usou uma pressão em 2 → 40 → 160 → 96 e um desfazer para 40. As somas de brilho antes de soltar estão em gestures. Aurora incluiu altura 2 no uniform após recarregar, cor independente e frequência negativa. Em Opala foram testados o sinal da velocidade, persistência ao religar e os dois eixos do halo.',
 '- Em '+t.originalMeasured+' comparações de três quadros com a mesma semente, '+t.originalIdentical+' coincidiram bit a bit. A maior diferença foi '+t.originalPeak+' nível em 255 por canal. A amostra não representa toda a animação. O teste 4K foi pontual.',
 '- A tabela conta edições na interface e sinais de imagem somente entre os campos novos. “Faixas” conta alterações de metadados nas chaves que já existiam. A última coluna inclui modelos e opções GLSL renderizados, sem cobrir todas as combinações.',
 '',
 '## Catálogo','',
 '| Visual | Motor | Antes | Hoje | Novos | Faixas | UI | Sinal | Sem sinal | Variantes |',
 '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|',...report,''
];
files['COBERTURA.md']=note.join('\n');
fs.mkdirSync(output,{recursive:true});
for(const [name,text] of Object.entries(files))fs.writeFileSync(path.join(output,name),text+'\n');
console.log(t);
if(failures.length||t.issues||audit.errors.length)process.exitCode=1;
