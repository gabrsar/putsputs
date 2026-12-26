// Independent of look.fields. A token is a lead for review, never proof that a
// literal represents a separate parameter or that a uniform changes an image.
const fs=require('node:fs');
const shared=new Set(['hue','light','motion','saturation','reactivity']);
const adapters={
 'shader-fire':['fire-pilot.js'],'wireframe-orbital':['wireframe.js'],
 vfd:['vfd-core.js','vfd-output.js','vfd-glass.js','vfd-plates.js','vfd-optics.js'],
 'science-chladni':['chladni.js','chladni-3d.js'],'motion-study-02':['shader-studio.js']
};
const pipeline=['shader-studio.js','shader-host.js','shader-finish.js','shader-preview-worker.js',
 'stage-worker.js','geometry-worker.js','ink-sheet.js','ink-sketches.js','milkdrop.js','app.js'];
const lineTokens=/\b(?:0x[\da-f]+|\d+\.?\d*(?:e[+-]?\d+)?)(?!\w)|(?<![\w.])\.\d+(?:e[+-]?\d+)?(?!\w)|\b(?:true|false)\b/gi;
function scan(file,source){
 const candidates=[],declarations=[],lines=source.split('\n'),uses=new Map();
 const clean=source.replace(/\/\*[\s\S]*?\*\//g,s=>s.replace(/[^\n]/g,' ')).split('\n');
 for(const [i,line] of clean.entries()){
  // Packed JS variants can contain a whole commented shader on one line.
  const code=line.includes('\\n')?line.replace(/\/\/.*?(?=\\n|$)/g,s=>' '.repeat(s.length)):line.replace(/\/\/.*/,'');
  const match=code.match(/\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(float|int|bool|vec[234])\s+(\w+)\s*;/);
  if(match&&file.endsWith('.frag')&&(!/^i[A-Z]/.test(match[2])||line.includes('@slider'))){
   declarations.push({name:'uniform:'+match[2],type:match[1],line:i+1,slider:line.includes('@slider')});
  }
  for(const token of code.matchAll(/[a-zA-Z_$][\w$]*/g)){
   const name=token[0].replace(/^puts_/,'');
   if(!uses.has(name))uses.set(name,[]);
   const list=uses.get(name);
   if(list.at(-1)!==i+1)list.push(i+1);
  }
  if(/^\s*#(?:version|line|extension)\b/.test(code))continue;
  for(const m of code.matchAll(lineTokens)){
   const value=m[0];
   // Skip simple identities, array indices, channel selectors and loop counters.
   // Signed offsets, flags, colors, gains and table values stay reviewable.
   if(/^([01](?:\.0*)?|\.0+)$/.test(value)&&!/[+-]\s*$/.test(code.slice(0,m.index))&&
    !/vec[234]\(|(?:[A-Za-z_]\w*|"\w+")\s*[:=]\s*$/.test(code.slice(0,m.index)))continue;
   if(/\[\s*$/.test(code.slice(0,m.index))&&/^\s*\]/.test(code.slice(m.index+value.length)))continue;
   candidates.push([i+1,m.index+1,value]);
  }
 }
 return {file,candidates,declarations,uses,lines};
}
function link(row,files){
 const names=new Set(row.fields.map(f=>f.name)),missing=[],unused=[];
 for(const doc of files)for(const dec of doc.declarations){
  if(!names.has(dec.name))missing.push({...dec,file:doc.file});
 }
 for(const f of row.fields){
  const uniform=f.name.startsWith('uniform:'),token=f.name.replace(/^uniform:/,'');
  f.scope=shared.has(f.name)?'stage':'preset';
  if(f.scope==='stage')continue;
  f.references=[];
  for(const doc of files){
   const decl=doc.declarations.find(x=>x.name===f.name);
   if(decl)f.declaration=doc.file+':'+decl.line;
   const matches=(doc.uses.get(token)??[]).filter(i=>i!==decl?.line);
   if(matches.length)f.references.push({file:doc.file,lines:matches});
  }
  if(!f.references.length&&(f.detail||uniform))unused.push(f.name);
 }
 return {files:files.map(f=>f.file),missing,unused};
}
function analyze(rows){
 const cache=new Map();
 function load(file){
  if(!cache.has(file))cache.set(file,scan(file,fs.readFileSync(file,'utf8')));
  return cache.get(file);
 }
 for(const row of rows){
  if(!row.fields)continue;
  const primary=row.id==='fabrica'?'presets/travessia.js':row.key.replace(/^file:/,'');
  const files=[primary,...(adapters[row.id]??[]),...row.milk?['milkdrop.js']:[]];
  row.sources=link(row,files.map(load));
  for(const name of row.sources.unused)row.issues.push('Sem referência de leitura '+name);
  for(const dec of row.sources.missing)row.issues.push('Uniform sem campo '+dec.name);
 }
 pipeline.forEach(load);
 const files=Object.fromEntries([...cache].map(([file,x])=>[file,{candidates:x.candidates,declarations:x.declarations}]));
 return {schema:'candidates = [linha, coluna, literal]. Triagem lexical pendente de revisão semântica.',pipeline,files,
  candidates:[...cache.values()].reduce((n,f)=>n+f.candidates.length,0)};
}
// Multisets avoid reporting all subsequent lines when a shader gains a
// declaration. A second occurrence of an existing constant is still new.
function additions(previous,current){
 const result=[];
 for(const [file,doc] of Object.entries(current.files)){
  const before=new Map();
  for(const [,,literal] of previous.files[file]?.candidates??[])before.set(literal,(before.get(literal)??0)+1);
  for(const [line,column,literal] of doc.candidates){
   const count=before.get(literal)??0;
   if(count)before.set(literal,count-1);
   else result.push({file,line,column,literal});
  }
 }
 return result;
}
module.exports={scan,link,analyze,additions};
