// Keep the versioned URLs in index.html. Only this allowlist can load scripts.
// Source detection also works for pasted code, local presets and the editor.
window.PresetDependencies=(()=>{
 const urls=new Map(),pending=new Map(),ready=new Set();
 for(const tag of document.querySelectorAll('[data-preset-src]')){
  const url=tag.dataset.presetSrc;
  urls.set(url.split('?')[0],url);
 }
 function files(code){
  const names=[];
  if(/\bPutsAtelier\b/.test(code))names.push('atelier-studio.js','atelier-material.js','atelier-museum.js');
  if(/\bPutsVoos\b/.test(code))names.push('voos-3d.js');
  if(/\bRepriseFormat\b/.test(code))names.push('reprise-format.js');
  if(/\bRepriseAudio\b/.test(code))names.push('reprise-audio.js');
  if(/\bRepriseRoute\b/.test(code))names.push('reprise-route.js');
  if(/\bRepriseProfile\b/.test(code))names.push('reprise-profile.js');
  if(/\bRepriseInterface\b/.test(code))names.push('reprise-interface.js');
  if(/\bRepriseGuide\b/.test(code))names.push('reprise-guide.js');
  if(/\bPutsFenolite\b/.test(code))names.push('fenolite-circuit.js','fenolite.js');
  if(/\bAnteseSource\b/.test(code))names.push('antese-analysis.js','antese-source.js','antese-xls.js');
  if(/\bHudInstruments\b/.test(code))names.push('hud-instruments.js');
  if(/\bPutsPista\b/.test(code))names.push('pista.js');
  if(/\bPutsVFD\b(?!\.(?:clamp|signals|opticalGLSL)\b)/.test(code))names.push('vfd-glass.js','vfd-plates.js','vfd-optics.js','vfd-output.js');
  else if(/\bavs(?:ScopeTrace|Vfd\w+)\b/.test(code))names.push('vfd-glass.js');
  if(/\bWireframe\s*\./.test(code))names.push('wireframe.js');
  if(/\bavsNestedKaleido\b/.test(code))names.push('kaleido-folds.js');
  if(/\bdrawMoGraph\b/.test(code))names.push('mograph.js');
  if(/\b(?:iInkSheet|iInkTrace|createInk\w+)\b/.test(code))names.push('ink-sketches.js','ink-sheet.js');
  if(/\biSandBed\b/.test(code))names.push('chladni.js','chladni-3d.js');
  return names;
 }
 function script(name){
  if(pending.has(name))return pending.get(name);
  const task=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.async=false;
   tag.src=urls.get(name);
   tag.onload=()=>{ready.add(name);resolve();};
   tag.onerror=()=>{tag.remove();pending.delete(name);reject(Error('Falha ao carregar '+name));};
   document.head.append(tag);
  });
  pending.set(name,task);
  return task;
 }
 function load(code){
  const missing=files(code).filter(name=>!ready.has(name));
  if(missing.length)return Promise.all(missing.map(script));
 }
 return {files,load};
})();
