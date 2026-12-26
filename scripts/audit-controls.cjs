// ./dev.sh && node scripts/audit-controls.cjs [path/to/report.json]
// Read the effective catalog in an empty Chrome profile. Never save a look.
const fs=require('node:fs');
const path=require('node:path');
const {analyze,additions}=require('./parameter-sources.cjs');
const {chromium}=require('../lab-src/node_modules/playwright');
process.chdir(path.join(__dirname,'..'));
const source=file=>fs.readFileSync(file,'utf8');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1')});
  await page.goto(url+'?preset=asas-de-luz&controls=1');
  await page.waitForFunction(()=>document.querySelector('[data-section="Asas"]'));
  const rows=await page.evaluate(async helpers=>{
   sketch.noLoop();$('watch-script').checked=false;
   const visible=new Set(presetLibrary.entries().map(e=>e.value)),rows=[];
   for(const entry of presetLibrary.entries({includeMerged:true})){
    const key=entry.value,id=PutsPerformance.slugOf(key),issues=[],review=[];
    const row={key,id,name:entry.name,visible:visible.has(key),issues,review};
    rows.push(row);
    try{
     const code=await presetLibrary.getCode(key),glsl=ShaderStudio.isShader(code),milk=MilkDrop.isPreset(code);
     row.engine=milk?'MilkDrop':glsl?'GLSL':'JS';
     const sliders=glsl?ShaderStudio.parameters(code):[];
     const look=PresetSettings.bind(key,{sliders});
     look.milkdrop=milk;
     const profile=PutsPerformance.profileFor(key);
     const {lead}=PutsPerformance.selection(look);
     row.lead=lead;row.curated=!!profile;
     if(!profile)issues.push('Revisão individual pendente');
     if(profile&&(!profile.tip||profile.tip.length!==6||profile.tip.some(t=>typeof t!=='string'||!t.trim())))issues.push('Dica incompleta');
     if(!lead.length||new Set(lead).size!==lead.length)issues.push('Destaques ausentes ou repetidos');
     const keys=new Set(),helper=helpers[id]??'';
     row.accents=profile?.accent;
     if(profile)for(const name of lead){
      const action=profile.accent?.[name];
      if(action===undefined)review.push('Gesto automático '+name);
      else if(name.startsWith('milk:')&&!Number.isFinite(action)&&
       !(Number.isFinite(action?.delta)&&action.delta!==0)&&
       !(name==='milk:rot'&&Number.isFinite(action?.invert)&&action.invert>0))issues.push('Gesto inválido '+name);
     }
     row.fields=look.fields.map(f=>{
      const {name,label,min,max,value,step,options,unit,group}=f;
      if(keys.has(name))issues.push('Chave repetida '+name);
      keys.add(name);
      if(!label||f.detail&&!f.hint)issues.push('Texto ausente '+name);
      if(![min,max,value,step].every(Number.isFinite)||min>=max||step<=0||value<min||value>max)issues.push('Faixa inválida '+name);
      const ui=SceneControls.range(id,f);
      const range=f.suggested??f;
      const {suggested,openMin,openMax,rail,reason,colorGroup,channel,integer,log}=ui;
      if(suggested){
       const scale=ControlScale.create(ui);
       if(!(suggested.max>suggested.min))issues.push('Sugestão vazia '+name);
       for(const [side,v,open] of [['min',suggested.min-step,openMin],['max',suggested.max+step,openMax]]){
        const probe=scale.normalize(v);
        if(open&&!(side==='min'?probe<suggested.min:probe>suggested.max))issues.push('Sugestão bloqueada '+name+' '+side);
       }
      }
      const valid=v=>Number.isFinite(v)&&v>=range.min&&v<=range.max;
      if(f.suggestions?.some(v=>!Number.isFinite(v)||v<min||v>max))issues.push('Sugestão inválida '+name);
      if(profile?.accent?.[name]!==undefined&&!valid(profile.accent[name]))issues.push('Acento fora da faixa '+name);
      const uniform=name.startsWith('uniform:');
      if(f.detail||uniform){
       const token=uniform?name.slice(8):name;
       const uses=(code+'\n'+(milk?helpers.milk:helper)).split(token).length-1;
       if(uses<(uniform?2:1))review.push('Confirmar consumidor de '+name);
      }
      return {name,label,group,unit,value,min,max,step,options,help:f.hint||window.PutsFieldHint?.(id,name.replace(/^uniform:/,'')),
       animate:!!look.modulator?.accepts(name),rotary:!!PutsPerformance.rotary(f),detail:!!f.detail,
       suggested,openMin,openMax,rail,reason,integer,log,colorGroup,channel,section:f.section??f.folder,
       axisPartner:SceneControls.partner(name)??undefined,
       component:options||f.labels||f.effectSwitch?'opções':colorGroup?'cor + RGB':PutsPerformance.rotary(f)?'dial':'trilho',
       when:PutsPerformance.conditionFor(id,name),suggestions:f.suggestions,accent:profile?.accent?.[name],visible:PresetDetails.visible(id,name,{...look.values,model:look.options.value})};
     });
     if(milk){
      row.milk={};
      for(const k of ['decay','zoom','rot','warp','echo_zoom','echo_alpha','echo_orient','wave_a','wave_scale','wave_smoothing','gammaadj',...MilkDrop.controlRanges.map(f=>f.key)]){
       keys.add('milk:'+k);
       const visible=(edits)=>PresetDetails.milkVisible(id,k==='echo_orient'?'echo_zoom':k,edits);
       // Direct edits stay visible for restoration, even when a field has
       // no consumer. Test its prerequisites without overriding the field.
       const enabled={wave_a:1,echo_alpha:.5,warp:1,rot:.02,zoom:1.02};
       delete enabled[k];
       row.milk[k]=visible({})?'active':visible(enabled)?'conditional':'excluded';
      }
     }
     for(const k of [...lead,...Object.keys(profile?.controls??{}),...Object.keys(profile?.accent??{})])if(!keys.has(k))issues.push('Chave desconhecida '+k);
     for(const [k,condition] of Object.entries(profile?.when??{})){
      for(const name of [k,...Object.keys(condition)])if(!keys.has(name)&&name!=='model')issues.push('Dependência desconhecida '+name);
     }
     row.model=look.options.value;
     row.labels=look.models;
     row.variants=PresetSettings.cardVariants(key,true).map(v=>v.model);
     row.sliders=sliders.filter(s=>s.labels).map(s=>[s.name,s.labels]);
    }catch(error){issues.push(String(error))}
   }
   return rows;
  },Object.fromEntries(Object.entries({'shader-fire':'fire-pilot.js','wireframe-orbital':'wireframe.js','vfd':'vfd-core.js','motion-study-02':'shader-studio.js','science-chladni':'chladni.js',milk:'milkdrop.js'}).map(([id,file])=>[id,source(file)])));
  const library=source('preset-library.js'),links=source('preset-links.js');
  const retired=library.slice(library.indexOf('const retiredPresets='),library.indexOf('const hiddenPresets='));
  const unlisted=fs.readdirSync('presets').filter(name=>/\.(js|frag)$/.test(name)&&!rows.some(r=>r.key==='file:presets/'+name)).map(name=>{
   const slug=name.replace(/\.(js|frag)$/,'');
   const status=retired.includes('presets/'+name)?'retired':links.includes("'"+slug+"'")?'redirect':name==='lab-catalog.js'||name.startsWith('foundry-')||name==='tide-mesh.js'?'module':'unlisted';
   return {name,status};
  });
  const sources=analyze(rows);
  const failures=rows.filter(r=>r.issues.length);
  const totals={candidates:sources.candidates,presets:rows.length,curated:rows.filter(r=>r.curated).length,fields:rows.reduce((sum,r)=>sum+(r.fields?.length||0),0),
   issues:failures.length,review:rows.filter(r=>r.review.length).length,unlisted:unlisted.length};
  const output=process.argv.slice(2).find(v=>!v.startsWith('--'));
  const baseline=process.argv.slice(2).find(v=>v.startsWith('--since='))?.slice(8);
  if(baseline){
   const snapshot=JSON.parse(source(baseline));
   sources.newCandidates=additions(snapshot.sources??snapshot,sources);
   totals.newCandidates=sources.newCandidates.length;
   if(totals.newCandidates){
    for(const item of sources.newCandidates.slice(0,12))console.error(item.file+':'+item.line+':'+item.column,'Revisar coeficiente',item.literal);
    process.exitCode=1;
   }
  }
  if(process.argv.includes('--strict-source')&&sources.candidates)process.exitCode=1;
  if(output)fs.writeFileSync(output,JSON.stringify({totals,errors,rows,unlisted,sources})+'\n');
  console.log(totals);
  for(const {id,issues} of failures)console.error(id,issues.join(', '));
  for(const error of errors)console.error(error);
  if(errors.length||failures.length)process.exitCode=1;
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
