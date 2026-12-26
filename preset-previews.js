// Gallery browsing only decodes images. No preset source, p5, GL or timers.
(()=>{
 const dialog=document.getElementById('library-dialog');
 const targets=new Map(),snapshots=new Map();
 let choices,loading,captureKey,captureTimer;
 // Imported visuals have no build-time assets. Copy a single presented frame
 // once the selected scene has settled, without running it in the library.
 document.addEventListener('avs-preset-loaded',({detail:{value}})=>{
  clearTimeout(captureTimer);captureKey=null;
  if(!value.startsWith('file:'))captureTimer=setTimeout(()=>{captureKey=value;},2000);
 });
 function capture(value,source){
  if(value!==captureKey||!source?.width||window.visualTransition?.active)return;
  captureKey=null;
  try{
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=144;
   canvas.getContext('2d').drawImage(source,0,0,256,144);
   canvas.toBlob(blob=>{
    if(!blob)return;
    if(snapshots.has(value))URL.revokeObjectURL(snapshots.get(value));
    snapshots.delete(value);snapshots.set(value,URL.createObjectURL(blob));
    if(snapshots.size>24){
     const oldest=snapshots.keys().next().value;
     URL.revokeObjectURL(snapshots.get(oldest));snapshots.delete(oldest);
    }
   },'image/webp',.76);
  }catch{} // A cross-origin canvas can be displayed without being readable.
 }
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function url(value,model){
  if(!value.startsWith('file:'))return snapshots.get(value);
  const name=value.slice(5).replaceAll('/','_').replace(/\.(?:js|frag)$/,'');
  return './assets/previews/'+(model==null?name:'variants/'+name+'--'+model)+'.webp';
 }
 function show(target,model){
  const {el,entry}=target;
  if(!target.visible||!dialog.open)return;
  const src=url(entry.value,model);
  if(!src||target.src===src)return;
  const img=target.img??=document.createElement('img');
  img.alt='';img.decoding='async';img.draggable=false;
  img.onload=()=>el.classList.add('has-preview');
  img.onerror=()=>{
   if(model!=null){show(target);return;}
   img.remove();el.classList.remove('has-preview');
  };
  target.src=src;img.src=src;
  if(!img.isConnected)el.prepend(img);
 }
 const observer=new IntersectionObserver(entries=>{
  for(const item of entries){
   const target=targets.get(item.target);
   if(!target)continue;
   target.visible=item.isIntersecting;
   if(target.visible)show(target,target.variant?.model);
  }
 },{root:dialog,rootMargin:'100px'});
 function loadChoices(){
  if(choices||loading)return;
  loading=fetch('./assets/previews/choices.json').then(r=>r.ok?r.json():null)
   .then(data=>{
    choices=data;
    if(choices)document.dispatchEvent(new Event('avs-preview-choices'));
   }).catch(()=>{}).finally(()=>{loading=null;});
 }
 function variantsFor(key){
  if(!key.startsWith('file:'))return [];
  const variants=PresetSettings.cardVariants(key,true,{includeEffects:false});
  for(const [name,min,max,labels] of choices?.[key]??[]){
   for(let id=min;id<=max;id++)variants.push({
    model:'u-'+name+'-'+id,label:labels?.[id-min]??name+' '+(id-min+1),uniform:name,
    select:()=>PresetSettings.chooseUniform(key,name,id)
   });
  }
  for(const variant of variants){
   if(variant.uniform&&variants.some(other=>other!==variant&&other.label===variant.label)){
    variant.context=({Ceu:'Céu',Agua:'Água',Optica:'Óptica'})[variant.uniform]??variant.uniform;
   }
  }
  return variants;
 }
 function register(el,entry,card,fixed){
  if(!entry.value.startsWith('file:')&&!snapshots.has(entry.value))return;
  const target={el,entry,variant:fixed};
  targets.set(el,target);observer.observe(el);
  function select(){
   if(!target.variant)return false;
   target.variant.select();
   return true;
  }
  if(fixed)return select;
  let variants;
  function scrub(event){
   if(event.pointerType!=='mouse'||reducedMotion.matches||document.getElementById('reduce-stage-motion')?.checked)return;
   if(!choices&&loading&&entry.value.endsWith('.frag'))return;
   variants??=variantsFor(entry.value);
   if(variants.length<2)return;
   const {left,width}=el.getBoundingClientRect();
   if(!width)return;
   const index=Math.max(0,Math.min(variants.length-1,Math.floor((event.clientX-left)/width*variants.length)));
   if(target.variant===variants[index])return;
   target.variant=variants[index];
   el.style.setProperty('--slice',100/variants.length+'%');
   el.style.setProperty('--offset',100*index/variants.length+'%');
   show(target,target.variant.model);
  }
  card.addEventListener('pointermove',scrub);
  card.addEventListener('pointerenter',scrub);
  card.addEventListener('pointerleave',()=>{
   if(!target.variant)return;
   target.variant=undefined;
   el.style.removeProperty('--slice');el.style.removeProperty('--offset');
   show(target);
  });
  return select;
 }
 function refresh(){
  for(const el of targets.keys())if(!el.isConnected){observer.unobserve(el);targets.delete(el);}
 }
 window.AvsPreviews={loadChoices,variantsFor,register,refresh,url,capture,get pendingShot(){return !!captureKey;}};
})();
