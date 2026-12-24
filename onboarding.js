(() => {
const root=document.documentElement,params=new URLSearchParams(location.search),cookie='putsputs-intro-v1';
const seen=document.cookie.split(';').some(p=>p.trim()===cookie+'=done');
const labId=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const labVisit=labId.test(params.get('lab')||'')||labId.test((params.get('preset')||'').replace(/^lab-/,''))&&params.get('preset')?.startsWith('lab-');
// Shared journeys open directly even on a first visit.
const sharedJourney=(params.has('preset')&&['1','quick'].includes(params.get('controls')))||params.get('preset')==='aurum-vivo'||params.get('preset')==='travessia'||params.get('preset')==='shader-saturn'||
 (params.get('preset')==='relativistic-odyssey'&&/^(?:[0-9]|1[0-5])$/.test(params.get('odyssey-model')));
const api=window.PutsOnboarding={track:'pulso-v11',offset:0,firstVisit:!seen,active:params.get('intro')==='1'||(!seen&&!labVisit&&!sharedJourney)};
const terrain='file:presets/terrain-history.js',vfd='file:presets/vfd.js';
api.homeVisual=terrain;
api.chooseHomeVisual=(entries,favorites)=>{
 const available=new Set(entries.filter(entry=>entry.enabled).map(entry=>entry.value));
 const favorite=[...favorites].reverse().find(value=>available.has(value));
 if(favorite)return favorite;
 const defaults=[terrain,vfd].filter(value=>available.has(value));
 return defaults[Math.floor(Math.random()*defaults.length)]??terrain;
};
api.proximity=(button,event)=>{
 const r=button.getBoundingClientRect();
 const distance=Math.hypot(Math.max(r.left-event.clientX,0,event.clientX-r.right),
                           Math.max(r.top-event.clientY,0,event.clientY-r.bottom));
 return Math.max(0,1-distance/Math.min(240,innerWidth*.36));
};
if(api.active)root.dataset.intro='welcome';
// Illustrate the spectrum and switch between visual styles while visible.
function animateSound(canvas){
 const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const colors=['#81ffe0','#c09aff','#ffb962'],tau=Math.PI*2;
 const names=['Mandala','Ondas','Terreno','Partículas','Anéis'];
 const story=canvas.closest('.sound-story'),label=story.querySelector('.sound-style-name');
 const next=story.querySelector('.sound-style-next'),period=5200,fade=850;
 let frame,visible=false,base=0,epoch=performance.now(),lastLabel='';
 function visual(style,t,[bass,mid,high],opacity){
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.beginPath();ctx.rect(670,0,330,300);ctx.clip();
  ctx.translate(833,150);
  ctx.lineWidth=2.5;ctx.lineJoin='round';
  const line=(color,points,close=false)=>{
   ctx.strokeStyle=color;ctx.beginPath();
   points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
   if(close)ctx.closePath();
   ctx.stroke();
  };
  if(style===0){
   for(let k=0;k<6;k++){
    const points=[];
    for(let j=0;j<=180;j++){
     const a=t*.25+tau*j/180;
     const r=36+bass*26+k*8+mid*(8+k*3)*Math.sin(a*8+k*.3);
     points.push([r*Math.cos(a),r*Math.sin(a)]);
    }
    line(colors[k%2],points,true);
   }
   ctx.fillStyle=colors[2];
   for(let j=0;j<32;j++){
    const a=tau*j/32+t*.15,r=115+high*8;
    ctx.beginPath();ctx.arc(r*Math.cos(a),r*Math.sin(a),1+high*3,0,tau);ctx.fill();
   }
  }else if(style===1){
   for(let k=-4;k<=4;k++){
    const points=[];
    for(let x=-142;x<=142;x+=3){
     const wave=Math.sin(x*(.025+mid*.016)+t*2+k*.35);
     points.push([x,k*13+wave*(14+bass*30)+high*5*Math.sin(x*.13-t*3)]);
    }
    line(colors[(k+6)%3],points);
   }
  }else if(style===2){
   const project=(x,z)=>{
    const scale=1/(1+z*.12);
    const h=(Math.sin(x*.21+t*1.5+z*.65)*mid+Math.cos(x*.12-z*.5+t)*bass)*22;
    return [x*10*scale,80-z*15-h*scale];
   };
   for(let z=0;z<12;z++){
    const points=[];
    for(let x=-14;x<=14;x++)points.push(project(x,z));
    line(colors[z%2],points);
   }
   for(let x=-14;x<=14;x+=2){
    const points=[];
    for(let z=0;z<12;z++)points.push(project(x,z));
    line(colors[2],points);
   }
  }else if(style===3){
   for(let j=0;j<100;j++){
    const a=j*2.39996+t*(.25+mid*.12);
    const r=Math.sqrt(j/100)*(90+bass*32)+Math.sin(j*.7+t*2)*high*8;
    ctx.fillStyle=colors[j%3];
    ctx.beginPath();ctx.arc(r*Math.cos(a),r*Math.sin(a),1.5+(j%4)*high,0,tau);ctx.fill();
   }
  }else{
   for(let k=0;k<9;k++){
    const r=12+k*(11+bass*2),points=[];
    for(let j=0;j<=100;j++){
     const a=tau*j/100,twist=a+t*.4+k*.13;
     const x=r*Math.cos(a),y=r*(.62+mid*.2)*Math.sin(a);
     points.push([x*Math.cos(twist*.1)-y*Math.sin(twist*.1),x*Math.sin(twist*.1)+y*Math.cos(twist*.1)]);
    }
    line(colors[k%3],points,true);
   }
  }
  ctx.restore();
 }
 function draw(ms){
  const t=motion.matches ? .22 : ms/1000;
  const [bass,mid,high]=[1,1.5,3].map((speed,i)=>.15+.85*(.5+.5*Math.cos(tau*(t*speed-i*.34)))**3);
  const levels=[bass,mid,high];
  ctx.clearRect(0,0,1000,300);
  ctx.lineWidth=4;
  ctx.lineJoin='round';
  ctx.strokeStyle=colors[0];
  ctx.beginPath();
  for(let x=0;x<=266;x++){
   const phase=tau*(x/266-t*.25);
   ctx.lineTo(34+x,150+56*bass*Math.sin(2*phase)+32*mid*Math.sin(7*phase)+18*high*Math.sin(19*phase));
  }
  ctx.stroke();
  for(const x of [333,667]){
   ctx.strokeStyle='#9faac8';
   ctx.beginPath();ctx.moveTo(x-9,138);ctx.lineTo(x+3,150);ctx.lineTo(x-9,162);ctx.stroke();
  }
  levels.forEach((level,i)=>{
   ctx.fillStyle=colors[i];
   for(let j=-3;j<=3;j++){
    const height=6+level*190*Math.exp(-j*j*.32);
    ctx.fillRect(495+12*(i*7+j-7),246-height,9,height);
   }
  });
  const elapsed=motion.matches?0:Math.max(0,ms-epoch);
  const index=(base+Math.floor(elapsed/period))%names.length;
  const blend=Math.max(0,(elapsed%period-(period-fade))/fade);
  visual(index,t,levels,1-blend);
  if(blend)visual((index+1)%names.length,t,levels,blend);
  const labelKey=names[index]+'|'+PutsI18n.language;
  if(labelKey!==lastLabel){
   label.textContent=PutsI18n.t(names[index]);
   lastLabel=labelKey;
  }
  if(visible&&!motion.matches)frame=requestAnimationFrame(draw);
 }
 function update(){
  cancelAnimationFrame(frame);
  if(visible)draw(performance.now());
 }
 next.addEventListener('click',()=>{
  const elapsed=motion.matches?0:Math.max(0,performance.now()-epoch);
  base=(base+Math.floor(elapsed/period)+1)%names.length;
  epoch=performance.now();
  update();
 });
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  update();
  if(!canvas.isConnected){
   observer.disconnect();
   motion.removeEventListener('change',update);
  }
 });
 motion.addEventListener('change',update);
 observer.observe(canvas);
}
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id);
$('intro-replay').onclick=()=>{
 const u=new URL(location.href);
 u.searchParams.set('intro','1');
 history.replaceState(null,'',u);
 location.reload();
};
animateSound(document.querySelector('.sound-story canvas'));
if(!api.active)return;
presetLibrary.hold();
document.querySelector('#play-panel:not([hidden]) [data-close-panel]')?.click();
const t=(source,values)=>PutsI18n.t(source,values);
const alternate='neon-128';
const panel=document.createElement('section');
panel.id='intro-panel';
panel.setAttribute('data-i18n-ignore','');
panel.innerHTML=`
 <button id="intro-start">
  <span id="intro-question"></span>
  <strong><span></span>
   <span class="intro-spectrum" aria-hidden="true"></span>
  </strong><span class="intro-end"></span>
  <small>▶　${t('Toque para ouvir')}</small>
 </button>
 <div id="intro-shade"></div>
 <svg id="intro-arrow" aria-hidden="true">
  <defs>
   <linearGradient id="intro-arrow-gradient" x2="0" y2="1">
    <stop stop-color="#e5fff4"/><stop offset=".42" stop-color="#a2ffe0"/><stop offset="1" stop-color="#53f7da"/>
   </linearGradient>
  </defs>
  <path class="intro-arrow-line" pathLength="1"/>
  <g class="intro-arrow-tip"><path d="M-16-12 Q-9-8 0 0 Q-10 5-19 10" pathLength="1"/></g>
 </svg>
 <div id="intro-guide" aria-live="polite">
  <h2></h2>
  <span id="intro-done"></span>
  <button id="intro-more">${t('Wow, me conta mais')}</button>
 </div>
 <button id="intro-skip">${t('Pular')}</button>`;
document.body.append(panel);
const start=$('intro-start'),guide=$('intro-guide'),done=$('intro-done'),more=$('intro-more');
const song=document.querySelector('[data-sample-key="'+alternate+'"]');
song.classList.add('intro-sample');
const arrow=$('intro-arrow'),shade=$('intro-shade');
const arrowLine=arrow.querySelector('.intro-arrow-line'),arrowTip=arrow.querySelector('.intro-arrow-tip');
let stage='welcome',targets=[];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const cta=start.querySelector('small');
let bed=api.bed=new Audio(window.PutsTracks[api.track].file);
bed.loop=true;
bed.volume=.01;
// Some mobile browsers ignore element volume. Never autoplay at full level.
if(bed.volume<=.011)bed.play().catch(()=>{});
api.intensity=0;
const pointerOnPage=matchMedia('(any-hover: hover)').matches&&root.matches(':hover');
let excitation=pointerOnPage ? .08 : 0,frame,lastTime=performance.now();
function approach(event){
 if(event.pointerType==='touch')return;
 const proximity=api.proximity(cta,event);
 const hovering=event.target instanceof Element&&cta.contains(event.target);
 // The distance to the CTA is one third of the approach range at 2/3 proximity.
 excitation=hovering?1:Math.min(.8,.08+1.08*proximity);
}
function away(){excitation=0;}
function energize(now){
 const smoothing=1-Math.exp(-Math.max(0,now-lastTime)/180);
 lastTime=now;
 const target=.01+.14*excitation;
 if(!bed.paused)bed.volume+=(target-bed.volume)*smoothing;
 const visualTarget=reducedMotion.matches?0:excitation;
 const current=api.intensity;
 const difference=visualTarget-current;
 const intensity=Math.abs(difference)<.002?visualTarget:current+difference*smoothing;
 if(intensity!==current){
  api.intensity=intensity;
  cta.style.backgroundColor='color-mix(in srgb, var(--mint), #ff8265 '+(100*intensity)+'%)';
  cta.style.boxShadow='0 0 '+(35*intensity)+'px rgba(255,74,44,'+(.76*intensity)+')';
  cta.style.transform='scale('+(1+.055*intensity)+')';
  start.style.setProperty('--heat',intensity);
  spectrum.style.opacity=Math.max(0,(intensity-.09)/.91);
 }
 frame=requestAnimationFrame(energize);
}
window.addEventListener('pointermove',approach);
document.documentElement.addEventListener('pointerenter',approach);
document.documentElement.addEventListener('pointerleave',away);
window.addEventListener('blur',away);
frame=requestAnimationFrame(energize);
function releaseBed(){
 cancelAnimationFrame(frame);
 window.removeEventListener('pointermove',approach);
 document.documentElement.removeEventListener('pointerenter',approach);
 document.documentElement.removeEventListener('pointerleave',away);
 window.removeEventListener('blur',away);
 const current=bed;
 bed=api.bed=null;
 delete api.intensity;
 delete api.beat;
 return current;
}
const beatSeconds=60/126;
// Pulso at 126 BPM. Centre each dissolve on the accented beat.
// The stereo pair leads into the 27-band display, then two depth studies
// before Cauldron catches the fill and the bass-only passage at beat 32.
const demo=[
 [0,'vfd',2.5,'stereo'],
 [6,'vfd',3,'observatory'],
 [12,'terrain-history',3.5],
 [20,'wireframe-peaks',3.5],
 [28,'milkdrop-cauldron-painterly-2',4],
].map(([beat,slug,beats,plate])=>{
 const fade=reducedMotion.matches ? .35 : beats*beatSeconds*1.18;
 return {plate,at:Math.max(0,beat*beatSeconds-fade/2),fade,value:'file:presets/'+slug+'.js'};
});
presetLibrary.prepareCue(demo[0].value);
// Let the welcome screen cycle through scenes until the visitor starts the tutorial.
const preview=[
 'wireframe-peaks.js','shader-phosphor-current.frag','shader-electric-estuary.frag',
 'science-chladni.frag','zen-harmonics.frag','shader-laser.js','shader-space-planes.frag',
 'science-duet.frag','see-sound.js','shader-chromatic-tide.frag','shader-space-ring.frag',
 'shader-space-grid.frag','terrain-history.js'
].map(file=>'file:presets/'+file).filter(value=>value!==api.homeVisual);
preview.push(api.homeVisual);
let previewIndex=0;
const previewTimer=setInterval(()=>{
 if(stage!=='welcome'||start.disabled||document.hidden||reducedMotion.matches||$('reduce-stage-motion').checked)return;
 api.demoFade=.8;
 presetLibrary.load(preview[previewIndex],{selectionKind:'auto'});
 previewIndex=(previewIndex+1)%preview.length;
 presetLibrary.prepareCue(preview[previewIndex]);
},5*beatSeconds*1000);
let demoFrame;
function stopDemo(){
 clearInterval(previewTimer);
 cancelAnimationFrame(demoFrame);
 presetLibrary.prepareCue(null);
 delete api.demoFade;
 delete api.plate;
}
function playDemo(){
 const media=avsPlayer.sequenceTrack;
 if(!media||avsPlayer.currentTrack!==window.PutsTracks[api.track])return beginVisual();
 let next=0;
 function tick(){
  if(!api.active||avsPlayer.sequenceTrack!==media){
   stopDemo();
   return beginVisual();
  }
  // Follow the transport through buffering and skip stale cues on tab resume.
  const time=media.currentTime;
  if(next===demo.length){
   // Give Cauldron eight beats, through the bass-only passage.
   if(stage!=='listening')return;
   if(time>=36*beatSeconds&&!window.visualTransition?.active)return beginVisual();
  }else if(time>=demo[next].at){
   while(next+1<demo.length&&time>=demo[next+1].at)next++;
   const cue=demo[next++];
   api.demoFade=cue.fade;
   api.plate=cue.plate;
   presetLibrary.load(cue.value,{selectionKind:'auto'});
   if(next<demo.length)presetLibrary.prepareCue(demo[next].value);
  }
  demoFrame=requestAnimationFrame(tick);
 }
 tick();
}
const verb=start.querySelector('strong');
const spectrum=verb.querySelector('.intro-spectrum');
const bars=Array.from({length:64},(_,i)=>{
 const bar=document.createElement('i');
 const band=Math.abs(i-31.5)-.5;
 const from=Math.round(3*Math.pow(500,band/32));
 const to=Math.round(3*Math.pow(500,(band+1)/32));
 spectrum.append(bar);
 return {bar,from,to:Math.max(from+1,to),level:0};
});
let lastBeat=-1,lastSpectrum=-1;
api.previewBeat=(seconds,rms,bins)=>{
 if(stage!=='welcome'||reducedMotion.matches)return;
 if(Math.abs(seconds-lastSpectrum)>=1/30){
  lastSpectrum=seconds;
  for(const band of bars){
   let peak=0;
   for(let k=band.from;k<band.to;k++)peak=Math.max(peak,bins[k]);
   const target=Math.max(0,(peak-48)/207);
   band.level=Math.max(target,band.level*.82);
   band.bar.style.transform='scaleY('+(.025+band.level*1.18)+')';
  }
 }
 const beat=Math.floor(seconds/beatSeconds);
 if(beat===lastBeat)return;
 lastBeat=beat;
 if(rms<.008)return;
 const strength=Math.min(1,rms*4);
 const heat=api.intensity||0;
 api.beat=strength;
 const pulse=heat*strength;
 if(pulse>.1)verb.animate([{transform:'none'},{transform:'scale('+(1+.045*pulse)+','+(1-.025*pulse)+') skewX('+(-2*pulse)+'deg)',offset:.18},{transform:'none'}],{duration:390,easing:'ease-out'});
 cta.animate([{scale:'1'},{scale:String(1+(.008+.055*heat)*strength),offset:.15},{scale:'1'}],{duration:390,easing:'ease-out'});
};
const question=PutsI18n.introQuestion(2);
const display=value=>['pt-BR','en','es'].includes(PutsI18n.language)?value.toLocaleUpperCase(PutsI18n.language):value;
$('intro-question').textContent=display(question.before);
verb.firstElementChild.textContent=display(question.verb);
start.querySelector('.intro-end').textContent=display(question.after);
start.setAttribute('aria-label',question.label+' '+t('Toque para ouvir'));
verb.classList.add('answer');

function point(){
 if(!targets.length){
  shade.style.removeProperty('clip-path');
  return;
 }
 const rects=targets.map(el=>el.getBoundingClientRect());
 const l=Math.max(0,Math.min(...rects.map(r=>r.left))-5);
 const r=Math.min(innerWidth,Math.max(...rects.map(r=>r.right))+5);
 const top=Math.max(0,Math.min(...rects.map(r=>r.top))-5);
 const bottom=Math.min(innerHeight,Math.max(...rects.map(r=>r.bottom))+5);
 shade.style.clipPath=`polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${l}px ${top}px,${r}px ${top}px,${r}px ${bottom}px,${l}px ${bottom}px,${l}px ${top}px)`;
 const x=(l+r)/2;
 const center=Math.max(guide.offsetWidth/2+8,Math.min(innerWidth-guide.offsetWidth/2-8,x));
 guide.style.left=center+'px';
 const down=top>innerHeight-bottom,sign=down?1:-1;
 const y=down?top-6:bottom+6;
 const gap=Math.max(10,Math.min(88,(down?y:innerHeight-y)-guide.offsetHeight-10));
 const guideTop=down?y-gap-guide.offsetHeight:y+gap;
 guide.style.top=guideTop+'px';
 shade.style.setProperty('--guide-center',center+'px '+(guideTop+guide.offsetHeight/2)+'px');
 arrow.style.transformOrigin=center+'px '+(y-sign*gap)+'px';
 drawArrow(center,y-sign*(gap-4),x,y,sign);
}

function drawArrow(fromX,fromY,toX,toY,direction){
 const rise=Math.abs(toY-fromY);
 const bend=(toX>innerWidth/2?-1:1)*Math.min(43,rise*.64);
 const tipControlX=toX+bend*.28,tipControlY=toY-direction*rise*.37;
 const angle=Math.atan2(toY-tipControlY,toX-tipControlX)*180/Math.PI;
 arrowLine.setAttribute('d',`M${fromX} ${fromY} C${fromX+bend*.08} ${fromY+direction*rise*.25} ${toX+bend} ${fromY+direction*rise*.26} ${toX+bend*.78} ${fromY+direction*rise*.56} S${tipControlX} ${tipControlY} ${toX} ${toY}`);
 arrowTip.setAttribute('transform',`translate(${toX} ${toY}) rotate(${angle})`);
 arrow.style.setProperty('--arrow-nudge',direction*4+'px');
}
const observer=new ResizeObserver(point);
let listeningTimer,leaving=false;
function beginVisual(event){
 if(event?.type==='mousemove'&&!event.movementX&&!event.movementY)return;
 if(event?.repeat)return;
 if(stage==='listening'&&api.active)show('visual');
}
function guideProximity(event){
 if(!targets.length||reducedMotion.matches||event.pointerType==='touch')return;
 const heat=Math.max(...targets.map(el=>api.proximity(el,event)));
 guide.style.setProperty('--heat',heat);
}
window.addEventListener('pointermove',guideProximity);
function stopListening(){
 clearTimeout(listeningTimer);
 window.removeEventListener('mousemove',beginVisual);
 window.removeEventListener('pointerdown',beginVisual,true);
 window.removeEventListener('keydown',beginVisual);
}
async function advanceTo(step){
 if(leaving)return;
 leaving=true;
 if(!reducedMotion.matches){
  const frames=[{opacity:1,scale:'1'},{opacity:0,scale:'.84',filter:'blur(9px)'}];
  await Promise.all([guide,arrow].map(el=>el.animate(frames,{duration:360,easing:'ease-in'}).finished));
 }
 leaving=false;
 if(api.active)show(step);
}
function show(step){
 if(step!=='done')window.putsMetrics?.event('tutorial_step',step);
 const previous=stage;
 stopListening();
 delete api.previewBeat;
 stage=root.dataset.intro=step;
 observer.disconnect();
 for(const el of targets)el.classList.remove('intro-highlight');
 targets=[];
 shade.getAnimations().forEach(animation=>animation.cancel());
 if(step==='done'&&!$('source-panel').hidden)$('source-close').click();
 start.hidden=step!=='listening';
 if(previous==='choose'&&step!=='choose')api.resetSources();
 done.hidden=more.hidden=step!=='done';
 guide.hidden=shade.hidden=step==='listening'||step==='choose';
 $('intro-skip').hidden=step==='listening'||step==='done';
 guide.removeAttribute('style');
 const titles={
  visual:t('Use as setas para trocar de visual'),
  music:t('Troque a música aqui'),
 };
 guide.querySelector('h2').hidden=step==='done';
 guide.querySelector('h2').textContent=titles[step]||'';
 if(step==='listening'){
  start.inert=true;
  const duration=reducedMotion.matches?0:350;
  const fade=start.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out',fill:'forwards'});
  fade.onfinish=()=>{start.hidden=true;};
  window.addEventListener('keydown',beginVisual);
  window.addEventListener('mousemove',beginVisual);
  window.addEventListener('pointerdown',beginVisual,true);
 }
 if(step==='visual'){
  targets=[$('deck-prev'),$('deck-next')];
 }
 if(step==='music'){
  targets=[$('track-picker')];
 }
 arrow.style.display=targets.length?'block':'none';
 for(const el of targets){el.classList.add('intro-highlight');observer.observe(el);}
 point();
 if(targets.length){
  observer.observe(guide);
  if(!reducedMotion.matches){
   for(const part of [arrowLine,arrowTip.firstElementChild]){
    part.getAnimations().forEach(animation=>animation.cancel());
   }
   const ink=[{strokeDashoffset:1},{strokeDashoffset:0}];
   arrowLine.animate(ink,{duration:510,easing:'cubic-bezier(.3,.05,.35,1)'});
   arrowTip.firstElementChild.animate(ink,{delay:340,duration:270,easing:'ease-out',fill:'backwards'});
  }
 }
 if(previous==='listening'&&step==='visual'&&!reducedMotion.matches){
  shade.animate([{opacity:0},{opacity:1}],{duration:650,easing:'ease-in-out'});
 }
 if(step==='choose'){
  presetLibrary.prepareCue(finalVisual);
  api.openSources();
  song.focus({preventScroll:true});
 }
 targets[0]?.focus({preventScroll:true});
}
$('track-picker').addEventListener('click',event=>{
 if(!api.active||stage!=='music')return;
 event.stopImmediatePropagation();
 advanceTo('choose');
},true);
const finalVisual=api.homeVisual;
function returnHome(){
 presetLibrary.load(finalVisual,{selectionKind:'auto',requestedModel:window.PresetLinks.initialModel});
}
let selectedAudio=false;
function audioSelected(){
 if(stage!=='choose'||selectedAudio||!api.active||!avsPlayer.isPlaying)return;
 selectedAudio=true;
 avsPlayer.releaseIntroMedia();
 if(!$('source-panel').hidden)$('source-close').click();
 $('intro-skip').hidden=true;
 api.demoFade=.8;
 returnHome();
 listeningTimer=setTimeout(()=>{
  if(!api.active)return;
  selectedAudio=false;
  if(avsPlayer.isPlaying)finish();
  else {api.prepareAudio(alternate);show('choose');}
 },1000);
}
function sourceChanged(event){
 if(!event.detail.open&&stage==='choose')queueMicrotask(()=>{
  if(api.active&&stage==='choose'&&!selectedAudio)show('music');
 });
}
document.addEventListener('puts-audio-selected',audioSelected);
document.addEventListener('puts-source-panel',sourceChanged);
function finish(skipped=false){
 const restoreScene=skipped&&(stage!=='welcome'||$('preset').value!==finalVisual);
 avsPlayer.releaseIntroMedia();
 document.removeEventListener('puts-audio-selected',audioSelected);
 document.removeEventListener('puts-source-panel',sourceChanged);
 song.classList.remove('intro-sample');
 stopDemo();
 if(skipped===true)window.putsMetrics?.event('tutorial_skip',stage);
 else window.putsMetrics?.event('tutorial_complete','done');
 if(bed)releaseBed().pause();
 if(stage!=='done')show('done');
 api.activated=false;
 api.active=false;
 if(skipped){
  panel.remove();
  if(restoreScene)returnHome();
 }else{
  shade.hidden=true;
  panel.replaceChildren(guide);
  done.textContent=t('É isso!');
  const hidden=reducedMotion.matches?{opacity:0}:{opacity:0,filter:'blur(8px)',scale:'.96'};
  const visible={opacity:1,filter:'blur(0px)',scale:'1'};
  const notice=guide.animate([
   {...hidden,easing:'ease-out'},{...visible,offset:.035},
   {...visible,offset:.965,easing:'ease-in-out'},hidden
  ],{duration:10000,fill:'both'});
  const dismiss=event=>{if(!guide.contains(event.target))notice.finish()};
  document.addEventListener('click',dismiss,true);
  api.notice=notice;
  notice.onfinish=()=>{document.removeEventListener("click",dismiss,true);panel.remove();delete api.notice;};
 }
 window.removeEventListener('resize',point);
 window.removeEventListener('pointermove',guideProximity);
 delete root.dataset.intro;
 const u=new URL(location.href);
 u.searchParams.delete('intro');
 history.replaceState(null,'',u);
 document.cookie=cookie+'=done; Max-Age=31536000; Path=/; SameSite=Lax';
 document.dispatchEvent(new Event('puts-intro-finished'));
}
window.addEventListener('resize',point);
panel.addEventListener('pointerdown',e=>e.stopPropagation());
$('intro-skip').onclick=()=>finish(true);
more.onclick=()=>{
 api.notice?.finish();
 panel.remove();
 $('about-toggle').click();
 document.querySelector('[data-about-tab="sound"]').click();
};
start.onclick=async()=>{
 start.disabled=true;
 try{
  api.prepareAudio(alternate);
  const current=bed?releaseBed():null;
  // The quiet hover preview may have been playing for several bars.
  if(current)current.currentTime=api.offset;
  // Fade the quiet preview into Pulso without losing its first kick.
  await avsPlayer.selectExample(api.track,api.offset,false,1,.012,current);
  if(!api.active)return;
  if(avsPlayer.isPlaying){
   clearInterval(previewTimer);
   api.activated=true;
   show('listening');
   playDemo();
   return;
  }
 }finally{
  start.disabled=false;
  if(stage==='welcome'){avsPlayer.releaseIntroMedia();start.querySelector('small').textContent=t('Toque para tentar de novo');}
 }
};
// The deck buttons and keyboard shortcuts share this hook in studio-ui.
api.stepVisual=step=>{
 if(!api.active||stage!=='visual')return false;
 if(!leaving){
  stopDemo();
  // Both directions stay within low-contrast visuals during onboarding.
  api.demoFade=3.5*beatSeconds;
  presetLibrary.load(step<0?'file:presets/see-sound.js':'file:presets/zen-harmonics.frag',{selectionKind:'manual'});
  advanceTo('music');
 }
 return true;
};
guide.hidden=shade.hidden=true;
arrow.style.display='none';
start.focus({preventScroll:true});
});
})();
