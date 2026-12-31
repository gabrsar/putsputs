// Version A is a portable snapshot. Keep all IDs append-only, independent of
// catalog ordering, language and which presets are published on this host.
(() => {
 const list=s=>s.trim().split(/\s+/);
 const presets=list(`
  analog-rhythm antese arrays asas-de-luz audio-only aurora aurum-vivo avs-bass-spin avs-dot-plane
  avs-roto-feedback avs-scope-star black-box cais-de-uma-lasca cloud-creatures color-additive cosmic-pop
  couch-jacquard couch-velvet-waves crossfire dog-friendly embroidery-hoop fabrica fft-playground fractal-julia
  frente-de-choque frequencia-materia guitar-resonance handdrawn-garden hyperdrive infinity-ribbon kaleido-glass
  kaleido-liquid kaleido-pintura kaleido-silk mandelbrot-dive milkdrop-acid-wiring milkdrop-alien-fish-pond
  milkdrop-alien-web-bouncer milkdrop-area-51 milkdrop-artificial-poles milkdrop-atom-smasher
  milkdrop-blue-light-condition milkdrop-bouncing-balls-double-mindblob-neon milkdrop-cauldron-painterly-2
  milkdrop-charisma milkdrop-enterstate milkdrop-fractaldrop-triple-mix milkdrop-ghost-city milkdrop-glass-eddy
  milkdrop-glowsticks-v2-05-and-proton-lights milkdrop-harmonic-lissajous-attractor
  milkdrop-hurricane-nightmare-posterize-mix milkdrop-infinity-2010-update milkdrop-infused-with-the-spiral
  milkdrop-jelly-showoff-parade milkdrop-leonardo-da-vincis-balloon milkdrop-lissajous-equilibrio
  milkdrop-magellans-nebula milkdrop-mandala-chasers milkdrop-mandelbox-explorer milkdrop-mig-304
  milkdrop-neon-mindblob-grafitti milkdrop-oozing-resistance milkdrop-sawtooth-grin-roam
  milkdrop-smashing-fractals-acid-etching milkdrop-sunflower-passion-enlightment-mix
  milkdrop-swing-out-on-the-spiral milkdrop-the-neverending-explosion-of-red-liquid-fire milkdrop-tokamak-witchery
  milkdrop-witchcraft-reloaded mograph moire-fluid motion-studies motion-study-01 motion-study-02 motion-study-03
  motion-study-05 motion-study-06 motion-study-07 motion-study-08 motion-study-09 motion-study-11 motion-study-13
  motion-study-14 motion-study-15 motion-study-16 motion-study-17 motion-study-18 motion-study-20 motion-study-22
  motion-study-23 motion-study-25 motion-study-26 motion-study-27 negroni-amber organic-mycelium osc-afterimage
  overload perlin-current permanent-points pipes pista-avesso pista-dizima pista-febre pista-limiar pista-nadir
  pista-paralaxe pista-polifase pista-pressagio pista-quorum polar-loom polar-rose prism-tunnel psychedelic-liquid
  psychedelic-tunnel quinta-fundicao reator relativistic-odyssey reprise retro-scope retro-spectrum retro-vortex
  science-chladni science-cochlea science-cochlea-3d science-duet scope-bench scope-phase see-sound
  shader-aperture-run shader-arrays shader-bulb-atlas shader-chromatic-tide shader-club-fog shader-electric-estuary
  shader-fire shader-laser shader-luminous-corridor shader-menger shader-nebula-drift shader-nebula-family
  shader-neon-district shader-octogram shader-opal shader-phosphor-current shader-ruin-flight shader-saturn
  shader-space-grid shader-space-planes shader-space-ring shader-storm shader-tunnel shader-warp-stars
  sound-wave-field spectral-stereo spectral-weave spectral-wow terrain-history travessia vfd visual wine-velvet
  wireframe-orbital wireframe-peaks zen-harmonics zen-line-atlas zen-pond-garden zen-string-spiral
  voos-chase voos-road voos-dragon voos-spark
  atelier bortle-2
 `);
 const fields=list(`
  visual-speed visual-brightness render-quality preset-seed stage-style stage-palette stage-lighting stage-tempo
  variant track stage-intensity stage-tint laser-model pipes-model osc-model antese-model antese-palette antese-comic
  reator-model pista-model points-model weave-model nebula-model drift-model vfd-model sand-camera sand-stage
  led-light vfd-camera vfd-route odyssey-model odyssey-cabin odyssey-hud dive-model harmonics-model zen-model
  line-model bridge-model fire-model study mog-model array-model fractal-model
  world travel stay journey-route traveler pace character action
  factory-density factory-attacks factory-bots factory-pollution factory-cycle factory-events
  dither-pattern dither-count dither-ditherDark dither-ditherLight dither-triDark dither-triMid dither-triLight
  dither-inkK dither-inkM dither-inkC dither-inkY
  reprise-tab reprise-view reprise-ride reprise-pin reprise-legend reprise-controls reprise-exit reprise-help
  reprise-term reprise-anchor reprise-speaker reprise-bin reprise-age reprise-floor reprise-band reprise-zoom reprise-solo
  reprise-monitor reprise-channel reprise-scale reprise-stat reprise-window reprise-tone reprise-lens reprise-io
  reprise-eq-band reprise-eq reprise-echo reprise-lowpass reprise-muffle reprise-phone reprise-bypass reprise-protect
  reprise-room reprise-rate reprise-bits
  adjust-palette adjust-comic uniform-Placa uniform-Escuta uniform-Palco uniform-Camera uniform-Arranjo
  saturn-speed saturn-trip saturn-scene saturn-route saturn-drive saturn-camera-shield saturn-music saturn-notes
  saturn-raw saturn-headlight saturn-hud saturn-camera
  voos-model
 `);
 const words=list(`
  auto original normal dynamic custom gray sepia night dark dither performance balanced detail ultra
  on off full intro pista espectro ritmo estereo bpm qualidade estudio estatisticas shown tutorial
  pulso-v11 visual-huricane neon-128 neon-baile-128 fosforo-ignicao sem-chao contramao mau-contato
  ferrugem-eletrica primeiro-contato o-ultimo-degrau grieg-mountain-king see-sound beethoven-five vivaldi-spring
  chopin-nocturne cipher heroic-age cool-rock bossa-antigua itty-bitty-8-bit easy-jam local-forecast the-descent
  funkorama night-of-the-owl cinematic fixed macro solo ensemble lab music bruma jade neon bruma,jade,neon
  male female alien walk jog hold infinite rithym single
  observatory pixel-matrix stereo deck cathedral reactor horizon iso orbital aquarium magnetic tunnel terrain fine
  prototype tower studio nocturne bank canopy fan duplex silver mirror five receiver amber tuner surround prism wide
  crimson azure scope trilogy fenolite fenolite-macro fenolite-cobre fenolite-estereo
  bayer dots lines diagonal cross noise drift rain grain
  bosque forja dunas frente orbita fabrica salina abissal dobras shuffle slow run sprint neutral
  contemplate despair pull push carry think fear escape recover tired stumble relief second
 `);
 const defaults=[
  {'visual-speed':'1','visual-brightness':'1','render-quality':'auto','preset-seed':'1337'},
  {'stage-style':'0','stage-palette':'original','stage-lighting':'normal','stage-tempo':'1'},
  {variant:'0'},
  {world:'bruma',travel:'auto',stay:'music','journey-route':'bruma,jade,neon'},
  {traveler:'1',pace:'music',character:'male',action:'auto'},
  {'factory-density':'1','factory-attacks':'1','factory-bots':'1','factory-pollution':'1','factory-cycle':'1','factory-events':'1'}
 ];
 const variantFromModel=128;
 const prefixes=['adjust-','uniform-','reprise-','factory-','dither-','crystal-'];
 const limit=8192;
 // Detect typos and truncated codes before applying any of the settings.
 function checksum(bytes){
  let crc=0;
  for(const byte of bytes){
   crc^=byte;
   for(let i=0;i<8;i++)crc=(crc<<1^(crc&128?7:0))&255;
  }
  return crc;
 }
 const base64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 function compact(original){
  const url=new URL(original),params=url.searchParams,preset=params.get('preset');
  if(!preset||params.has('p')||url.search.length>limit)return original;
  const bytes=[];
  function number(n){
   while(n>=128){bytes.push(128+n%128);n=Math.floor(n/128);}
   bytes.push(n);
  }
  function text(s){
   const data=new TextEncoder().encode(s);
   number(data.length);bytes.push(...data);
  }
  // Small integers and common words fit in a single tag. Encode exact
  // hundredths only when the spelling also round-trips (e.g. 0.8 vs 0.80).
  function value(s){
   if(/^(0|[1-9]\d{0,9})$/.test(s)){
    if(+s>=60)number(60);
    number(+s);
   }else if(/^#[0-9a-f]{6}$/.test(s)){
    number(61);bytes.push(...s.slice(1).match(/../g).map(pair=>parseInt(pair,16)));
   }else if(/^\d{1,4}\.\d{1,2}$/.test(s)&&String(Math.round(+s*100)/100)===s){
    number(63);number(Math.round(+s*100));
   }else{
    const i=words.indexOf(s);
    if(i>=0)number(64+i);
    else{number(62);text(s);}
   }
  }
  // A group bit restores the exact defaults even on a device with saved edits.
  let flags=0;
  for(const [i,group] of defaults.entries()){
   if(!Object.keys(group).every(key=>params.has(key)))continue;
   flags|=1<<i;
   for(const [key,val] of Object.entries(group))if(params.get(key)===val)params.delete(key);
  }
  // Some presets also expose the same model as a generic variant.
  const models=fields.filter(key=>key.endsWith('-model')&&params.has(key));
  if(models.length===1&&params.get(models[0])===params.get('variant')){
   flags|=variantFromModel;params.delete('variant');
  }
  bytes.push(flags);
  const id=presets.indexOf(preset)+1;
  number(id);if(!id)text(preset);
  params.delete('preset');
  // Sort only the encoded fields. External query parameters and anchors stay visible.
  for(const key of [...new Set(params.keys())].sort()){
   const field=fields.indexOf(key),prefix=prefixes.findIndex(p=>key.startsWith(p));
   if(field<0&&prefix<0)continue;
   if(field>=0)number(field+1);
   else{number(0);number(prefix);text(key.slice(prefixes[prefix].length));}
   value(params.get(key));params.delete(key);
  }
  bytes.push(checksum(bytes));
  if(bytes.length>limit)return original;
  params.set('p','A'+base64(bytes));
  return url.href.length<original.href.length?url:original;
 }
 function decode(code){
  if(!/^A[A-Za-z0-9_-]+$/.test(code)||code.length>limit)return;
  const raw=code.slice(1),bytes=Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  if(base64(bytes)!==raw||checksum(bytes)!==0)return;
  bytes.pop();
  let pos=0;
  function byte(){
   if(pos>=bytes.length)throw Error('Incomplete code');
   return bytes[pos++];
  }
  function number(){
   let n=0;
   for(let factor=1;factor<=2**28;factor*=128){
    const b=byte();n+=(b&127)*factor;
    if(b<128)return n;
   }
   throw Error('Invalid integer');
  }
  function text(){
   const length=number(),start=pos;
   pos+=length;
   if(pos>bytes.length)throw Error('Incomplete string');
   return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(bytes.slice(start,pos)));
  }
  function value(){
   const n=number();
   if(n<60)return String(n);
   if(n===60)return String(number());
   if(n===61)return '#'+[byte(),byte(),byte()].map(v=>v.toString(16).padStart(2,'0')).join('');
   if(n===62)return text();
   if(n===63)return String(number()/100);
   return words[n-64];
  }
  const flags=byte(),id=number(),preset=id?presets[id-1]:text();
  if(!preset||(flags&~variantFromModel)>=2**defaults.length)return;
  const params=new URLSearchParams({preset});
  for(const [i,group] of defaults.entries())if(flags&(1<<i)){
   for(const [key,val] of Object.entries(group))params.set(key,val);
  }
  while(pos<bytes.length){
   const field=number();
   let key=fields[field-1];
   if(!field){
    const prefix=prefixes[number()];
    if(!prefix)return;
    key=prefix+text();
   }
   const val=value();
   if(!key||val===undefined)return;
   params.set(key,val);
  }
  if(flags&variantFromModel){
   const model=fields.find(key=>key.endsWith('-model')&&params.has(key));
   if(!model)return;
   params.set('variant',params.get(model));
  }
  return params;
 }
 function read(href=location.href){
  const url=new URL(href),params=url.searchParams,code=params.get('p');
  if(!code)return url;
  let state;
  try{state=decode(code);}catch{return url;}
  if(!state)return url;
  params.delete('p');
  for(const [key,val] of state)if(!params.has(key))params.set(key,val);
  return url;
 }
 window.PutsLinkCode={read,compact};
})();
