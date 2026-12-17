(() => {
const root=document.documentElement,params=new URLSearchParams(location.search),cookie='putsputs-intro-v1';
const seen=document.cookie.split(';').some(p=>p.trim()===cookie+'=done');
const api=window.PutsOnboarding={track:"visual-huricane",offset:0,firstVisit:!seen,active:params.get('intro')==='1'||!seen};
api.proximity=(button,event)=>{
 const r=button.getBoundingClientRect();
 const distance=Math.hypot(Math.max(r.left-event.clientX,0,event.clientX-r.right),
                           Math.max(r.top-event.clientY,0,event.clientY-r.bottom));
 return Math.max(0,1-distance/Math.min(240,innerWidth*.36));
};
if(api.active)root.dataset.intro='welcome';
// A three-tone illustration. Only draw while the explanation is visible.
function animateSound(canvas){
 const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const colors=['#81ffe0','#c09aff','#ffb962'],tau=Math.PI*2;
 let frame,visible=false;
 function draw(ms){
  const t=ms/1000;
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
  ctx.save();
  ctx.translate(833,150);
  ctx.rotate(t*.32);
  const radius=48+bass*40;
  ctx.shadowBlur=12;
  for(let k=0;k<6;k++){
   ctx.beginPath();
   ctx.strokeStyle=ctx.shadowColor=colors[k?1:0];
   ctx.globalAlpha=k ? .48 : 1;
   for(let j=0;j<=240;j++){
    const angle=tau*j/240,r=radius+k*3+mid*k*4*Math.sin(angle*8+k*.38);
    ctx.lineTo(r*Math.cos(angle),r*Math.sin(angle));
   }
   ctx.stroke();
  }
  ctx.globalAlpha=high;
  ctx.fillStyle=ctx.shadowColor=colors[2];
  for(let j=0;j<32;j++){
   ctx.rotate(tau/32);
   ctx.beginPath();ctx.arc(125,0,2+high*4,0,tau);ctx.fill();
  }
  ctx.restore();
  if(visible&&!motion.matches)frame=requestAnimationFrame(draw);
 }
 function update(){
  cancelAnimationFrame(frame);
  if(visible)draw(motion.matches?220:performance.now());
 }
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
document.querySelector('#settings-toggle[aria-expanded="true"]')?.click();
const t=(source,values)=>PutsI18n.t(source,values);
const panel=document.createElement('section');
panel.id='intro-panel';
panel.setAttribute('data-i18n-ignore','');
panel.innerHTML=`
 <button id="intro-start">
  <span id="intro-question"></span>
  <strong><span></span>
   <span class="intro-spectrum" aria-hidden="true"></span>
  </strong><span class="intro-end"><span></span><svg class="intro-check" aria-hidden="true" viewBox="0 0 44 44"><path pathLength="1" d="M6 23 17 34 38 10"/></svg></span>
  <small>▶　${t('Toque para ouvir')}</small>
 </button>
 <button id="intro-advance" hidden aria-label="${t('Começar tutorial')}"></button>
 <div id="intro-shade"></div>
 <svg id="intro-arrow" aria-hidden="true"><path pathLength="1"/></svg>
 <div id="intro-guide" aria-live="polite">
  <h2></h2><div id="intro-demo"></div>
  <button id="intro-more"></button> <button id="intro-next"></button>
 </div>
 <button id="intro-skip">${t('Pular')}</button>`;
document.body.append(panel);
const start=$('intro-start'),guide=$('intro-guide'),more=$('intro-more'),next=$('intro-next');
const arrow=$('intro-arrow'),shade=$('intro-shade'),menu=$('source-panel');
let stage='welcome',timer,actions=0,targets=[],word=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const cta=start.querySelector('small');
let bed=api.bed=new Audio(window.PutsTracks[api.track].file);
bed.loop=true;
bed.volume=.01;
// Some mobile browsers ignore element volume. Never autoplay at full level.
if(bed.volume<=.011)bed.play().catch(()=>{});
api.intensity=0;
let proximity=0,approached=false,frame,lastTime=performance.now();
function approach(event){
 if(event.pointerType==='touch')return;
 proximity=api.proximity(cta,event);
 if(proximity>.25)approached=true;
}
function away(){proximity=0;}
function energize(now){
 const smoothing=1-Math.exp(-Math.max(0,now-lastTime)/180);
 lastTime=now;
 const base=.01+.04*Math.min(1,bed.currentTime/3);
 const floor=approached ? .01+(base-.01)*Math.min(1,proximity*4) : base;
 const target=floor+.10*proximity;
 if(!bed.paused)bed.volume+=(target-bed.volume)*smoothing;
 const intensity=(api.intensity||0)+((reducedMotion.matches?0:proximity)-(api.intensity||0))*smoothing;
 if(Math.abs(intensity-api.intensity)>.0001){
  api.intensity=intensity;
  cta.style.backgroundColor='color-mix(in srgb, var(--mint), #ff8265 '+(100*intensity)+'%)';
  cta.style.boxShadow='0 0 '+(35*intensity)+'px rgba(255,74,44,'+(.76*intensity)+')';
  cta.style.transform='scale('+(1+.055*intensity)+')';
  for(const animation of start.getAnimations({subtree:true})){
   if(animation.animationName==='ripple')animation.updatePlaybackRate(.45+1.65*intensity);
  }
 }
 frame=requestAnimationFrame(energize);
}
window.addEventListener('pointermove',approach);
document.documentElement.addEventListener('pointerleave',away);
window.addEventListener('blur',away);
for(const animation of start.getAnimations({subtree:true})){
 if(animation.animationName==='ripple')animation.updatePlaybackRate(.45);
}
frame=requestAnimationFrame(energize);
function releaseBed(){
 cancelAnimationFrame(frame);
 window.removeEventListener('pointermove',approach);
 document.documentElement.removeEventListener('pointerleave',away);
 window.removeEventListener('blur',away);
 const current=bed;
 bed=api.bed=null;
 delete api.intensity;
 delete api.beat;
 return current;
}
const beatSeconds=60/126;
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
 if(word===2&&Math.abs(seconds-lastSpectrum)>=1/30){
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
 cta.animate([{scale:'1'},{scale:String(1+(.008+.055*heat)*strength),offset:.15},{scale:'1'}],{duration:390,easing:'ease-out'});
};
function setWord(index){
 word=index;
 const question=PutsI18n.introQuestion(word);
 const display=value=>['pt-BR','en','es'].includes(PutsI18n.language)?value.toLocaleUpperCase(PutsI18n.language):value;
 $('intro-question').textContent=display(question.before);
 verb.firstElementChild.textContent=display(question.verb);
 start.querySelector('.intro-end > span').textContent=display(question.after);
 start.setAttribute('aria-label',question.label+' '+t('Toque para ouvir'));
 verb.classList.toggle('bass',word===1);
 verb.classList.toggle('answer',word===2);
 if(word===2){
  if(!reducedMotion.matches){
   api.beat=1.6;
   verb.animate([{clipPath:'inset(0 50%)'},{clipPath:'inset(0 -150%)'}],{duration:520,easing:'ease-out'});
  }
 }else{
  start.querySelector('.intro-check path').animate([{strokeDashoffset:1},{strokeDashoffset:0}],
   {delay:950,duration:340,fill:'both',easing:'ease-out'});
 }
}
setWord(reducedMotion.matches?2:0);
const cycle=reducedMotion.matches?null:setInterval(()=>{
 setWord(word+1);
 if(word===2)clearInterval(cycle);
},5*beatSeconds*1000);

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
 const down=top>innerHeight-bottom,sign=down?1:-1;
 const x=(l+r)/2,y=down?top-6:bottom+6;
 const center=Math.max(guide.offsetWidth/2+8,Math.min(innerWidth-guide.offsetWidth/2-8,x));
 const gap=Math.max(10,Math.min(88,(down?y:innerHeight-y)-guide.offsetHeight-10));
 guide.style.left=center+'px';
 guide.style.top=(down?y-gap-guide.offsetHeight:y+gap)+'px';
 const bend=x>innerWidth/2?-32:32;
 arrow.firstElementChild.setAttribute('d',`M${center} ${y-sign*(gap-4)} Q${x+bend} ${y-sign*gap*.45} ${x} ${y} l${bend*.48} ${-sign*4} M${x} ${y} l${-bend*.08} ${-sign*15}`);
}
const observer=new ResizeObserver(point);
const advance=$('intro-advance');
function locatePulse(event){
 if(event.pointerType==='touch'||!event.detail&&event.type==='click')return;
 advance.style.setProperty('--pulse-x',event.clientX+'px');
 advance.style.setProperty('--pulse-y',event.clientY+'px');
}
advance.onpointermove=locatePulse;
advance.onclick=()=>{if(stage==='listening')show('visual');};
function show(step){
 const previous=stage;
 clearTimeout(timer);
 clearInterval(cycle);
 delete api.previewBeat;
 stage=root.dataset.intro=step;
 observer.disconnect();
 for(const el of targets)el.classList.remove('intro-highlight');
 targets=[];
 shade.getAnimations().forEach(animation=>animation.cancel());
 if(!menu.hidden)$('source-close').click();
 start.hidden=step!=='listening';
 advance.hidden=step!=='listening';
 guide.hidden=shade.hidden=step==='listening';
 more.hidden=true;
 $('intro-skip').hidden=['done','about'].includes(step);
 guide.removeAttribute('style');
 const demo=$('intro-demo');
 demo.replaceChildren();
 next.textContent=t('Próximo');
 const titles={
  visual:t('Use as setas para trocar de visual'),
  music:t('Toque no nome da faixa'),
  source:t('Experimente com seu som'),
  done:t('Agora é com você'),
  about:t('Como o som vira imagem')
 };
 guide.querySelector('h2').textContent=titles[step]||'';
 if(step==='listening'){

  start.inert=true;
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?150:900;
  const fade=start.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out',fill:'forwards'});
  fade.onfinish=()=>{start.hidden=true;};
  timer=setTimeout(()=>advance.classList.add('invite-click'),15000);
 }
 if(step==='visual'){
  targets=[$('deck-prev'),$('deck-next')];
  timer=setTimeout(()=>show('music'),7500);
 }
 if(step==='music'){
  targets=[$('track-picker')];
  timer=setTimeout(()=>show('source'),8000);
 }
 if(step==='source'){
  $('track-picker').click();
  targets=[$('personal-audio')];
  timer=setTimeout(()=>show('done'),8500);
 }
 if(step==='done'){
  demo.textContent=t('Abra Visuais para escolher o modo. Zen tem movimentos suaves. Party traz luzes piscantes e movimento rápido. All reúne todos os visuais.');
  more.hidden=false;
  more.textContent=t('Como funciona');
  next.textContent=t('Começar');
 }
 if(step==='about'){
  demo.append(document.querySelector('.sound-story').cloneNode(true));
  animateSound(demo.querySelector('canvas'));
  next.textContent=t('Entendi');
 }
 arrow.style.display=targets.length?'block':'none';
 for(const el of targets){el.classList.add('intro-highlight');observer.observe(el);}
 point();
 if(targets.length)observer.observe(guide);
 if(previous==='listening'&&step==='visual'&&!reducedMotion.matches){
  shade.animate([
   {backdropFilter:'blur(0px)',opacity:0},
   {backdropFilter:getComputedStyle(shade).backdropFilter,opacity:1}
  ],{duration:650,easing:'ease-in-out'});
 }
 if(!guide.hidden&&document.activeElement===document.body)next.focus({preventScroll:true});
}
function finish(){
 if(bed)releaseBed().pause();
 show('done');
 api.active=false;
 panel.remove();
 window.removeEventListener('resize',point);
 delete root.dataset.intro;
 const u=new URL(location.href);
 u.searchParams.delete('intro');
 history.replaceState(null,'',u);
 document.cookie=cookie+'=done; Max-Age=31536000; Path=/; SameSite=Lax';
 document.dispatchEvent(new Event('puts-intro-finished'));
}
window.addEventListener('resize',point);
panel.addEventListener('pointerdown',e=>e.stopPropagation());
$('intro-skip').onclick=finish;
function fadeOutTutorial(){
 if(guide.inert)return;
 guide.inert=true;
 const duration=reducedMotion.matches?140:750;
 const options={duration,easing:'ease-in-out',fill:'forwards'};
 guide.animate([{opacity:1},{opacity:0}],{...options,duration:duration*.65});
 const reveal=shade.animate([
  {backdropFilter:getComputedStyle(shade).backdropFilter,opacity:1},
  {backdropFilter:'blur(0px)',opacity:0}
 ],options);
 reveal.finished.then(finish,finish);
}
next.onclick=()=>{
 if(stage==='done'||stage==='about')fadeOutTutorial();
 else show({visual:'music',music:'source',source:'done'}[stage]);
};
more.onclick=()=>show('about');
start.onclick=async event=>{
 locatePulse(event);
 start.disabled=true;
 try{
  const current=bed?releaseBed():null;
  await avsPlayer.selectExample(api.track,api.offset,false,1,2.5,current);
  if(!api.active)return;
  if(avsPlayer.isPlaying){
   api.activated=true;
   show('listening');
   return;
  }
 }finally{
  start.disabled=false;
  if(stage==='welcome')start.querySelector('small').textContent=t('Toque para tentar de novo');
 }
};
for(const id of ['deck-prev','deck-next'])$(id).addEventListener('click',()=>{
 if(stage!=='visual')return;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  shade.animate([{opacity:0},{opacity:0,offset:.75},{opacity:1}],{duration:1750});
 }
 if(++actions>=2){
  clearTimeout(timer);
  timer=setTimeout(()=>show('music'),1800);
 }
});
document.addEventListener('puts-source-panel',e=>{
 if(!api.active)return;
 if(stage==='music'){
  clearTimeout(timer);
  panel.hidden=e.detail.open;
  if(!panel.hidden)timer=setTimeout(()=>show('source'),1200);
 }else if(stage==='source'&&!e.detail.open){
  queueMicrotask(()=>{if(stage==='source'&&menu.hidden)show('done');});
 }
});
$('system').addEventListener('click',()=>{
 if(api.active&&['music','source'].includes(stage)){
  panel.hidden=false;
  show('done');
 }
},true);
for(const id of ['mic','local-files-toggle'])$(id).addEventListener('click',()=>{
 if(!api.active)return;
 clearTimeout(timer);
 panel.hidden=true;
},true);
document.addEventListener('puts-source-panel',e=>{
 if(api.active&&!e.detail.open&&stage==='source')panel.hidden=false;
});
guide.hidden=shade.hidden=true;
arrow.style.display='none';
start.focus({preventScroll:true});
});
})();
