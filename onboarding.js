(() => {
const root=document.documentElement,params=window.PutsLinkCode?.read().searchParams??new URLSearchParams(location.search),cookie='putsputs-intro-v1';
const seen=document.cookie.split(';').some(p=>p.trim()===cookie+'=done');
const labId=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const labVisit=labId.test(params.get('lab')||'')||labId.test((params.get('preset')||'').replace(/^lab-/,''))&&params.get('preset')?.startsWith('lab-');
// Shared journeys open directly even on a first visit.
const sharedTrack=Object.hasOwn(window.PutsTracks||{},params.get('track'));
const sharedJourney=(params.has('preset')&&['1','quick'].includes(params.get('controls')))||params.get('preset')==='reprise'||params.get('preset')==='aurum-vivo'||params.get('preset')==='travessia'||params.get('preset')==='shader-saturn'||
 (params.get('preset')==='vfd'&&(params.has('vfd-model')||params.has('vfd-camera')))||
 (params.get('preset')==='relativistic-odyssey'&&/^(?:[0-9]|1[0-5])$/.test(params.get('odyssey-model')));
const localPreview=location.origin==='http://localhost:7777'&&params.get('audio')!=='auto';
const api=window.PutsOnboarding={
 track:'pulso-v11',offset:0,firstVisit:!seen,localPreview,
 openingVisual:'file:presets/asas-de-luz.js',
 active:params.get('intro')==='1'||(!localPreview&&!seen&&!labVisit&&!sharedJourney&&!sharedTrack)
};
const terrain='file:presets/terrain-history.js',vfd='file:presets/vfd.js';
api.homeVisual=terrain;
api.chooseHomeVisual=(entries,favorites)=>{
 const available=new Set(entries.filter(entry=>entry.enabled).map(entry=>entry.value));
 const favorite=[...favorites].reverse().find(value=>available.has(value));
 if(favorite)return favorite;
 const defaults=[terrain,vfd].filter(value=>available.has(value));
 return defaults[Math.floor(Math.random()*defaults.length)]??terrain;
};
api.proximity=(button,event,r=button.getBoundingClientRect())=>{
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
 document.addEventListener('puts-language-change',update);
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
const t=(source,values)=>PutsI18n.t(source,values);
const alternate='neon-128';
const touch=matchMedia('(pointer: coarse)').matches;
const panel=document.createElement('section');
panel.id='intro-panel';
panel.setAttribute('data-i18n-ignore','');
panel.innerHTML=`
 <div id="intro-veil" aria-hidden="true"></div>
 <div id="intro-welcome">
  <div id="intro-motes" aria-hidden="true"></div>
  <span class="intro-mark" dir="ltr" aria-hidden="true">puts<b>puts</b></span>
  <button type="button" id="intro-sound" hidden><svg class="icon" aria-hidden="true"><use href="#i-sound"/></svg><span></span></button>
  <span id="intro-question"></span>
  <canvas id="intro-sparks" aria-hidden="true" hidden></canvas>
  <button id="intro-start" hidden>
   <svg id="intro-hint" aria-hidden="true" viewBox="0 0 92 76">
    <path d="M5 69Q61 73 77 6M54 20Q68 14 77 6L87 31"/>
   </svg>
   <small><svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M1 1.6Q1 0 2.5.9L11 6Q12.5 7 11 8L2.5 13.1Q1 14 1 12.4Z" fill="currentColor"/></svg><span class="intro-label"></span></small>
  </button>
 </div>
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
  <img id="intro-big-screen" width="768" height="432" decoding="async" fetchpriority="low" alt="">
  <span id="intro-done"></span>
  <span id="intro-mobile-note"></span>
  <button id="intro-more">${t('Como o som vira imagem?')}</button>
 </div>
 <button id="intro-skip" hidden>${t('Pular')}</button>`;
document.body.append(panel);
const start=$('intro-start'),guide=$('intro-guide'),done=$('intro-done'),more=$('intro-more');
const bigScreen=$('intro-big-screen');
bigScreen.onerror=()=>{bigScreen.hidden=true;};
const song=document.querySelector('[data-sample-key="'+alternate+'"]');
song.classList.add('intro-sample');
const arrow=$('intro-arrow'),shade=$('intro-shade');
const arrowLine=arrow.querySelector('.intro-arrow-line'),arrowTip=arrow.querySelector('.intro-arrow-tip');
let stage='welcome',targets=[];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Each note shares a grid row with its source, including when the lists expand.
const sourcePanel=$('source-panel'),sourceLayout=document.createElement('div');
sourceLayout.id='intro-sources';
const sourceNotes=[
 ['sample-audio','Toca uma dessas faixas','M6 8 C44 6 57 36 93 44 S139 49 156 56',22],
 ['radio-options','Sintoniza uma rádio','M6 61 C63 25 96 75 156 56',-18],
 ['personal-options','Ou põe o seu som','M6 102 C63 106 73 56 156 56',0]
];
function mountSourceNotes(){
 sourcePanel.before(sourceLayout);
 sourceLayout.append(sourcePanel);
 $('radio-options').after($('personal-options'));
 sourceNotes.forEach(([id,label,line,angle],index)=>{
  const group=$(id),note=document.createElement('div');
  note.className='intro-note';
  note.id='intro-note-'+id;
  note.style.setProperty('--delay',(120+index*1170)+'ms');
  note.innerHTML=`<span></span>
   <svg viewBox="0 0 164 112" aria-hidden="true">
    <path d="${line}" pathLength="1"/>
    <path d="M-17-12 Q-10-8 0 0 Q-11 5-19 10" transform="translate(156 56) rotate(${angle})" pathLength="1"/>
   </svg>
   <svg viewBox="0 0 54 34" aria-hidden="true">
    <path d="M3 4 Q40 2 45 29" pathLength="1"/>
    <path d="M34 23 Q40 25 45 29 L51 18" pathLength="1"/>
   </svg>`;
  note.setAttribute('data-i18n-ignore','');
  note.firstElementChild.textContent=t(label);
  group.before(note);
  group.querySelector('.audio-section-heading').setAttribute('aria-describedby',note.id);
 });
}
function unmountSourceNotes(){
 for(const [id] of sourceNotes){
  $('intro-note-'+id).remove();
  $(id).querySelector('.audio-section-heading').removeAttribute('aria-describedby');
 }
 $('radio-options').before($('personal-options'));
 sourceLayout.replaceWith(sourcePanel);
}
const welcome=$('intro-welcome'),cta=start.querySelector('small'),label=cta.querySelector('.intro-label');
// Draw only around the invitation. A shared clock accelerates the whole
// field on approach, keeping each spark on its current curved path.
const sparks=$('intro-sparks'),ink=sparks.getContext('2d');
let sparkTime=0,halfWidth=0,halfHeight=0;
const sizeSparks=new ResizeObserver(()=>{
 const scale=Math.min(touch?1.25:2,devicePixelRatio);
 halfWidth=cta.offsetWidth/2;
 halfHeight=cta.offsetHeight/2;
 // Leave room for the longer label so expansion doesn't reset the canvas every frame.
 const w=Math.max(2*halfWidth,360)+360,h=2*halfHeight+148;
 if(sparks.width===Math.round(w*scale)&&sparks.height===Math.round(h*scale))return;
 sparks.width=Math.round(w*scale);sparks.height=Math.round(h*scale);
 sparks.style.width=w+'px';sparks.style.height=h+'px';
 ink.setTransform(scale,0,0,scale,sparks.width/2,sparks.height/2);
});
sizeSparks.observe(cta);
function attract(dt,heat){
 if(!halfWidth||reducedMotion.matches)return;
 sparkTime+=dt*(.38+.68*heat);
 ink.clearRect(-halfWidth-180,-halfHeight-74,2*halfWidth+360,2*halfHeight+148);
 ink.lineCap='round';
 const pulse=.5+.5*Math.sin(sparkTime*8);
 for(let i=0;i<(touch?48:96);i++){
  const t=(i*.618034+sparkTime*(.72+(i%9)*.068))%1;
  const a=i*2.39996+(i%2?1:-1)*(.86*t+.2*t*t);
  const x=Math.cos(a),y=Math.sin(a);
  const pull=1-t*t,reach=.58+(i%13)*.035;
  const px=x*(halfWidth-5+pull*174*reach),py=y*(halfHeight+pull*72*reach);
  const tail=t*(2+heat*9);
  ink.globalAlpha=Math.min(1,t*4,(1-t)*7)*(.42+.36*heat+.18*pulse);
  ink.strokeStyle=i%7===0?'#e4d3ff':i%3===0?'#70dbff':'#a1ffe2';
  ink.lineWidth=(1+i%4*.42)*(.85+.45*heat);
  ink.beginPath();ink.moveTo(px,py);ink.lineTo(px+x*tail,py+y*tail*.48);ink.stroke();
 }
}
// Small composited lights can travel beyond the button without repainting
// a second full-screen canvas. Stagger their launches and return paths.
const field=$('intro-motes'),hoverDevice=matchMedia('(any-hover: hover)');
const motes=[];
let flightTime=0,roamTime=0;
function drift(dt,origin,follow){
 if(!origin||reducedMotion.matches||!hoverDevice.matches)return;
 const cx=origin.left+origin.width/2,cy=origin.top+origin.height/2;
 flightTime+=dt;
 // Let the whole group settle at the button before the next launch.
 roamTime=follow?-.55:roamTime+dt;
 for(let i=0;i<14;i++){
  if(!motes[i]){
   const node=document.createElement('i');
   field.append(node);
   motes.push({node,x:cx,y:cy});
  }
  const m=motes[i],phase=i*2.39996,side=i%2?1:-1;
  const angle=phase+flightTime*side*(1.4+.23*(i%5));
  // Travel in loose arcs, with a pause at home between excursions.
  const cycle=(roamTime-i*.31)%(5.2+i%4*.49);
  const roam=cycle>0&&cycle<4?Math.sin(Math.PI*cycle/4)**2:0;
  const radius=20+(i*31)%76;
  const x=cx+roam*side*Math.min(420,innerWidth*.39)*(.68+.27*Math.sin(angle*.54))
            +follow*((pointer?.clientX??cx)-cx+Math.cos(angle)*radius);
  const y=cy-roam*cy*(.48+.32*Math.cos(phase)+.09*Math.sin(angle))
            +follow*((pointer?.clientY??cy)-cy+Math.sin(angle)*radius*.78);
  const chase=1-Math.exp(-dt/(.08+.026*(i%8)));
  const dx=(x-m.x)*chase,dy=(y-m.y)*chase;
  m.x+=dx;m.y+=dy;
  const stretch=1+Math.min(2.6,Math.hypot(dx,dy)/Math.max(.001,dt)/650);
  const size=.58+.14*(i%4);
  m.node.style.transform='translate3d('+m.x+'px,'+m.y+'px,0) rotate('+Math.atan2(dy,dx)+'rad) scale('+size*stretch+','+size+')';
  m.node.style.opacity=Math.min(1,Math.hypot(m.x-cx,m.y-cy)/90)*(.52+.25*follow+.17*Math.sin(angle));
 }
}
const revealSeconds=.75;
const previewLevel=.18,sound=$('intro-sound');
let bed,bedOutput;
function prepareBed(){
 bed=api.bed=new Audio(window.PutsTracks[api.track].file);
 bed.loop=true;
 bedOutput=avsPlayer.prepareIntroBed(bed,previewLevel);
}
async function playBed(gesture){
 const current=bed;
 if(!current||start.disabled)return;
 try{
  if(gesture){
   bedOutput??=avsPlayer.prepareIntroBed(current,previewLevel);
   if(current.paused||!current.currentTime)current.currentTime=api.openingMedia.currentTime%duration;
   await bedOutput?.play();
  }else if(bedOutput){
   if(bedOutput.input.context.state==='suspended')sound.hidden=false;
   await current.play();
  }
 }catch{
  // Autoplay may be denied independently for the media and the AudioContext.
 }
 if(current!==bed)return;
 sound.hidden=!!bedOutput?.playing;
}
prepareBed();
playBed(false);
api.intensity=0;
const veil=$('intro-veil');
const restSpeed=.4,hoverSpeed=.8;
let pointer,soundPointer,approachAmount=0,welcomeSpeed=restSpeed,visualOffset=0;
const pointerOnPage=matchMedia('(any-hover: hover)').matches&&root.matches(':hover');
let excitation=pointerOnPage ? .08 : 0,frame,lastTime=performance.now();
function approach(event){
 if(event.pointerType==='touch')return;
 pointer={clientX:event.clientX,clientY:event.clientY,moved:event.type==='pointermove'?performance.now():-Infinity};
}
function away(){pointer=null;excitation=0;}
function energize(now){
 const delta=Math.max(0,now-lastTime);

 lastTime=now;
 const origin=start.hidden?null:cta.getBoundingClientRect();
 const linear=pointer&&origin?api.proximity(cta,pointer,origin):0;
 const nearness=linear*(2-linear);
 const smoothing=1-Math.exp(-delta/(nearness>approachAmount?85:180));
 const exploring=pointer&&now-pointer.moved<1000?pointer:null;
 if(pointer)excitation=nearness===1?1:Math.min(.8,.08+1.08*nearness);
 const target=previewLevel+.12*excitation;
 if(bedOutput){
  if(exploring!==soundPointer){
   soundPointer=exploring;
   bedOutput.place(exploring?2*exploring.clientX/innerWidth-1:0,exploring?1-2*exploring.clientY/innerHeight:0);
  }
  const gain=bedOutput.level.gain;
  gain.value+=(target-gain.value)*smoothing;
 }
 const proximity=reducedMotion.matches?0:nearness;
 if(proximity!==approachAmount){
  const remaining=proximity-approachAmount;
  approachAmount=Math.abs(remaining)<.002?proximity:approachAmount+remaining*smoothing;
  veil.style.setProperty('--approach',approachAmount);
  // Preserve the current frame when changing speed. Only future time runs faster.
  const nextSpeed=restSpeed+(hoverSpeed-restSpeed)*approachAmount;
  visualOffset+=(welcomeSpeed-nextSpeed)*api.openingMedia.currentTime;
  welcomeSpeed=nextSpeed;
 }
 const visualTarget=reducedMotion.matches?0:excitation;
 const current=api.intensity;
 const difference=visualTarget-current;
 const intensity=Math.abs(difference)<.002?visualTarget:current+difference*smoothing;
 if(intensity!==current){
  api.intensity=intensity;
  cta.style.setProperty('--heat',intensity);
 }
 const dt=Math.min(.06,delta/1000);
 drift(dt,origin,exploring?1:0);
 attract(dt,intensity);
 frame=requestAnimationFrame(energize);
}
window.addEventListener('pointermove',approach);
document.documentElement.addEventListener('pointerenter',approach);
document.documentElement.addEventListener('pointerleave',away);
window.addEventListener('blur',away);
frame=requestAnimationFrame(energize);
function releaseBed(){
 cancelAnimationFrame(frame);
 sizeSparks.disconnect();
 window.removeEventListener('pointermove',approach);
 document.documentElement.removeEventListener('pointerenter',approach);
 document.documentElement.removeEventListener('pointerleave',away);
 window.removeEventListener('blur',away);
 const current=bed;
 bedOutput?.detach();
 bedOutput=null;
 sound.hidden=true;
 bed=api.bed=null;
 delete api.intensity;
 return current;
}
// Let the sparks finish rebuilding the analyzer before the guide appears.
const beatSeconds=60/126;
api.openingRate=2;
api.openingDuration=50*beatSeconds/api.openingRate;
// Follow the quiet bed or, when autoplay is blocked, the player's silent
// analysis. Carry the same clock across the gesture and the audio loop.
const duration=window.PutsTracks[api.track].duration;
const welcomeAt=performance.now();
let lastPosition=0,elapsed=0,connectingAt,revealPosition;
function revealProgress(position){
 return revealPosition==null?0:Math.min(1,Math.max(0,(position-revealPosition)/revealSeconds));
}
api.openingMedia={
 get currentTime(){
  let position=api.demoMedia?.currentTime??connectingAt;
  if(position==null){
   if(bed&&!bed.paused&&bed.currentTime>0)position=bed.currentTime;
   else if(api.analysis)position=avsPlayer.playbackTime;
   else position=(performance.now()-welcomeAt)/1000%duration;
  }
  if(lastPosition>duration-1&&position<1)elapsed+=duration;
  lastPosition=position;
  return elapsed+position;
 },
 get visualSpeed(){
  const u=revealProgress(this.currentTime);
  return welcomeSpeed+(1-welcomeSpeed)*u*u*(3-2*u);
 },
 get visualTime(){
  const position=this.currentTime;
  if(revealPosition==null||position<=revealPosition)return visualOffset+welcomeSpeed*position;
  // Integrate smoothstep velocity so even a long wait never skips a frame at Start.
  const u=revealProgress(position);
  const lag=revealPosition+revealSeconds*(u-u**3+.5*u**4);
  return visualOffset+position-(1-welcomeSpeed)*lag;
 },
 get analysisOffset(){
  // Once at full speed, sample the beat at the original song position.
  return revealPosition==null?0:(1-welcomeSpeed)*(revealPosition+revealSeconds*.5)-visualOffset;
 }
};
let demoFrame;
function stopDemo(nextVisual){
 cancelAnimationFrame(demoFrame);
 if(!nextVisual)presetLibrary.prepareCue(null);
 delete api.openingMedia;
 delete api.demoMedia;
 delete api.analysis;
 delete api.demoFade;
}
function playDemo(){
 const media=avsPlayer.sequenceTrack;
 if(!media||avsPlayer.currentTrack!==window.PutsTracks[api.track])return beginVisual();
 // One renderer keeps the same vertices from the first line to the last spark.
 api.demoMedia=media;
 const guideAt=(Math.floor(api.openingMedia.visualTime/api.openingDuration)+1)*api.openingDuration;
 function tick(){
  if(!api.active||avsPlayer.sequenceTrack!==media){
   stopDemo();
   return beginVisual();
  }
  if(stage!=='listening')return;
  if(api.openingMedia.visualTime>=guideAt)return beginVisual();
  demoFrame=requestAnimationFrame(tick);
 }
 tick();
}
const titles={visual:'Troca de visual com as setas',music:'Escolhe a música aqui'};
let retry=false,attempts=0;
function renderIntro(){
 if(stage==='done'){
  bigScreen.alt=t('No sofá, dois amigos conversam e uma amiga olha para as ondas de luz do PutsPuts na TV à frente.');
  done.textContent=t('Agora é só curtir.');
  $('intro-mobile-note').textContent=t('Isso é só um gostinho. O PutsPuts brilha mesmo no computador, em tela grande ou num projetor.');
  more.textContent=t('Como o som vira imagem?');
  return;
 }
 const headline=PutsI18n.introHeadline(),emphasis=document.createElement('strong');
 emphasis.textContent=headline.emphasis;
 $('intro-question').replaceChildren(headline.before,emphasis,headline.after);
 const hint=touch?'Sim… é só tocar aqui.':'Sim… é só clicar aqui.';
 const action=t(retry?'Tentar de novo':attempts===2?hint:'Começar');
 label.textContent=action;
 start.setAttribute('aria-label',headline.label+' '+action);
 sound.querySelector('span').textContent=t('Ligar som');
 $('intro-skip').textContent=t('Pular');
 guide.querySelector('h2').textContent=t(titles[stage]||'');
 if(stage==='choose')for(const [id,label] of sourceNotes){
  const note=$('intro-note-'+id);
  if(note)note.firstElementChild.textContent=t(label);
 }
 if(targets.length)point();
}
renderIntro();
document.addEventListener('puts-language-change',renderIntro);

function animateReply(){
 const em=parseFloat(getComputedStyle(label).fontSize);
 const previous=label.textContent,from=label.getBoundingClientRect().width/em;
 renderIntro();
 const action=label.textContent,to=label.getBoundingClientRect().width/em;
 const reply=document.createElement('span'),outgoing=document.createElement('span');
 reply.className='intro-reply';
 outgoing.className='intro-outgoing';
 outgoing.setAttribute('aria-hidden','true');
 // Keep joined scripts intact and keep the old text out of the accessible name.
 const letters=/^(ar|hi)$/.test(root.lang)?previous.match(/\S+\s*/gu):[...previous];
 letters.forEach((letter,i)=>{
  const glyph=document.createElement('span');
  glyph.dataset.letter=letter;
  glyph.style.animationDelay=i*120/Math.max(1,letters.length-1)+'ms';
  outgoing.append(glyph);
 });
 reply.append(outgoing);
 const words=[];
 for(const part of action.match(/[^\s…]+…?|\s+/gu)){
  if(!part.trim()){reply.append(part);continue;}
  const word=document.createElement('span');
  word.textContent=part;
  reply.append(word);
  words.push(word);
 }
 label.replaceChildren(reply);
 const lead=words[0],direction=root.dir==='rtl'?-1:1;
 words.at(-1).style.transformOrigin=direction===1?'left':'right';
 const leadWidth=lead.offsetWidth/em,hold=Math.max(from,leadWidth*1.2);
 const shift=direction*(hold-leadWidth)/2;
 // Give the ellipsis a beat before opening space for the rest of the sentence.
 reply.animate([
  {width:from+'em'},
  {width:hold+'em',offset:.3},
  {width:hold+'em',offset:.54,easing:'cubic-bezier(.22,.18,.12,1.08)'},
  {width:to+'em'}
 ],{duration:960});
 lead.animate([
  {opacity:0,transform:'translate('+shift+'em,.75em) scale(.65) rotate(8deg)'},
  {opacity:1,transform:'translate('+shift+'em,-.12em) scale(1.23) rotate(-6deg)',offset:.23},
  {transform:'translateX('+shift+'em) scale(1.1) rotate(-3deg)',offset:.4},
  {transform:'translateX('+shift+'em) scale(1.1) rotate(-3deg)',offset:.56},
  {transform:'none'}
 ],{delay:192,duration:525,fill:'backwards'});
 words.slice(1).forEach((word,i)=>{
  const last=word===words.at(-1);
  const bounce=word.animate([
   {opacity:0,transform:'translateY(.72em) scale(.7)'},
   {opacity:1,transform:last?'translateY(-.18em) rotate(-6deg) scale(1.15)':'translateY(-.12em) scale(1.06)',offset:.46},
   {transform:'translateY(.05em) scale(1.02,.94)',offset:.73},
   {transform:'none'}
  ],{delay:620+i*78,duration:last?360:235,fill:'backwards'});
  if(last)bounce.onfinish=()=>reply.replaceWith(action);
 });
}
function hintStart(){
 if(stage!=='welcome'||start.hidden||start.disabled||attempts===2)return;
 attempts++;
 if(attempts===1)start.classList.add('show-hint');
 else if(reducedMotion.matches||retry)renderIntro();
 else animateReply();
}
welcome.addEventListener('click',event=>{
 if(start.contains(event.target))return;
 if(!bedOutput?.playing)playBed(true);
 if(start.hidden)return;
 start.focus({preventScroll:true});
 if(sound.contains(event.target))return;
 hintStart();
});
// Trackpad inertia belongs to the same scroll gesture.
let lastWheel=-Infinity;
welcome.addEventListener('wheel',event=>{
 if(event.ctrlKey||(!event.deltaY&&!event.deltaX))return;
 if(event.timeStamp-lastWheel>350)hintStart();
 lastWheel=event.timeStamp;
},{passive:true});
let touchOrigin;
welcome.addEventListener('touchstart',event=>{
 touchOrigin=event.touches.length===1?event.touches[0]:null;
},{passive:true});
welcome.addEventListener('touchmove',event=>{
 if(!touchOrigin)return;
 const touch=event.touches[0];
 if(Math.hypot(touch.clientX-touchOrigin.clientX,touch.clientY-touchOrigin.clientY)<16)return;
 touchOrigin=null;
 hintStart();
},{passive:true});
welcome.addEventListener('keydown',event=>{
 if(!event.repeat&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(event.key))hintStart();
});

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
 const reach=touch?Math.min(88,Math.max(56,innerHeight*.1)):88;
 const gap=Math.max(10,Math.min(reach,(down?y:innerHeight-y)-guide.offsetHeight-10));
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
const minimumPreviewMs=2500;
let guideReadyAt,listeningTimer,leaving=false;
function beginVisual(event){
 if(stage!=='listening'||!api.active||listeningTimer!=null)return;
 if(event?.type==='mousemove'&&!event.movementX&&!event.movementY)return;
 if(event?.repeat)return;
 // Keep the first gesture without letting pointer drift rush the opening.
 const remaining=guideReadyAt-performance.now();
 if(remaining>0)listeningTimer=setTimeout(()=>show('visual'),remaining);
 else show('visual');
}
function guideProximity(event){
 if(!targets.length||reducedMotion.matches||event.pointerType==='touch')return;
 const heat=Math.max(...targets.map(el=>api.proximity(el,event)));
 guide.style.setProperty('--heat',heat);
}
window.addEventListener('pointermove',guideProximity);
function stopListening(){
 clearTimeout(listeningTimer);
 listeningTimer=undefined;
 window.removeEventListener('mousemove',beginVisual);
 window.removeEventListener('pointerdown',beginVisual,true);
 window.removeEventListener('keydown',beginVisual);
}
async function advanceTo(step){
 if(leaving)return;
 leaving=true;
 if(!reducedMotion.matches){
  const frames=[{opacity:1,scale:'1'},{opacity:0,scale:'.84',filter:'blur(9px)',offset:.75},{opacity:0}];
  await Promise.all([guide,arrow].map(el=>el.animate(frames,{duration:480,easing:'linear'}).finished));
 }
 leaving=false;
 if(api.active)show(step);
}
function show(step){
 if(step!=='done')window.putsMetrics?.event('tutorial_step',step);
 const previous=stage;
 stopListening();
 stage=root.dataset.intro=step;
 observer.disconnect();
 for(const el of targets)el.classList.remove('intro-highlight');
 targets=[];
 shade.getAnimations().forEach(animation=>animation.cancel());
 if(step==='done'&&!$('source-panel').hidden)$('source-close').click();
 welcome.hidden=step!=='listening';
 if(previous==='choose'&&step!=='choose'){
  unmountSourceNotes();
  api.resetSources();
 }
 done.hidden=more.hidden=step!=='done';
 guide.hidden=shade.hidden=step==='listening'||step==='choose';
 $('intro-skip').hidden=step==='listening'||step==='done';
 guide.removeAttribute('style');
 guide.querySelector('h2').hidden=step==='done';
 guide.querySelector('h2').textContent=t(titles[step]||'');
 if(step==='listening'){
  guideReadyAt=performance.now()+minimumPreviewMs;
  welcome.inert=true;
  const duration=reducedMotion.matches?0:390;
  const fade=welcome.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out',fill:'forwards'});
  fade.onfinish=()=>{welcome.hidden=true;};
  window.addEventListener('keydown',beginVisual);
  window.addEventListener('mousemove',beginVisual);
  window.addEventListener('pointerdown',beginVisual,true);
 }
 if(step==='visual'){
  presetLibrary.prepareCue(nextZen);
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
   const title=guide.querySelector('h2');
   title.animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],
    {delay:100,duration:680,easing:'cubic-bezier(.32,0,.2,1)',fill:'backwards'});
   // Round caps can paint dots even when the dash is fully offset.
   const ink=[{strokeDashoffset:1,opacity:0},{opacity:1,offset:.1},{strokeDashoffset:0,opacity:1}];
   arrowLine.animate(ink,{delay:870,duration:510,fill:'backwards',easing:'cubic-bezier(.3,.05,.35,1)'});
   arrowTip.firstElementChild.animate([{opacity:0},{opacity:1}],{delay:1380,duration:260,easing:'ease-out',fill:'backwards'});
  }
 }
 if(previous==='listening'&&step==='visual'&&!reducedMotion.matches){
  shade.animate([{opacity:0},{opacity:1}],{duration:630,easing:'ease-in-out'});
 }
 if(step==='choose'){
  // Fetch only on small touchscreens, while the listener picks the music.
  if(touch&&Math.min(innerWidth,innerHeight)<=900&&!bigScreen.src)bigScreen.src='assets/intro-big-screen.webp';
  presetLibrary.prepareCue(finalVisual);
  if(previous!=='choose')mountSourceNotes();
  sourceLayout.scrollTop=0;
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
let selectedAudio=false,keyboardChoice=false;
sourceLayout.addEventListener('keydown',()=>{keyboardChoice=true;},true);
sourceLayout.addEventListener('pointerdown',()=>{keyboardChoice=false;},true);
// Shared audio feeds the analyser directly, without a playing media element.
function audioReady(){
 return avsPlayer.isPlaying||(mode==='live'&&stream?.active)||(mode==='remote'&&window.remoteAudio?.connected);
}
function audioSelected(){
 if(stage!=='choose'||selectedAudio||!api.active||!audioReady())return;
 selectedAudio=true;
 avsPlayer.releaseIntroMedia();
 if(!$('source-panel').hidden)$('source-close').click();
 $('intro-skip').hidden=true;
 api.demoFade=.8;
 returnHome();
 listeningTimer=setTimeout(()=>{
  if(!api.active)return;
  selectedAudio=false;
  if(audioReady())finish();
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
 cancelWelcomeWait();
 const restoreScene=skipped&&(stage!=='welcome'||$('preset').value!==finalVisual||finalVisual===api.openingVisual);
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
  renderIntro();
  const hidden=reducedMotion.matches?{opacity:0}:{opacity:0,filter:'blur(8px)',scale:'.96'};
  const visible={opacity:1,filter:'blur(0px)',scale:'1'};
  const notice=guide.animate([
   {...hidden,easing:'ease-out'},{...visible,offset:.035},
   {...visible,offset:.965,easing:'ease-in-out'},hidden
  ],{duration:10000,fill:'both'});
  const dismiss=event=>{if(!guide.contains(event.target))notice.finish()};
  document.addEventListener('click',dismiss,true);
  api.notice=notice;
  // The final button lives after the main app in tab order. Give keyboard
  // users a chance to activate it before the ten-second invitation fades.
  more.onfocus=()=>{
   if(!more.matches(':focus-visible'))return;
   more.getAnimations().find(a=>a.animationName==="tutorial-text-enter")?.finish();
   notice.currentTime=Math.max(350,Math.min(9650,notice.currentTime));
   notice.pause();
  };
  more.onblur=()=>{if(notice.playState==='paused')notice.play();};
  if(keyboardChoice)more.focus({preventScroll:true});
  notice.onfinish=()=>{
   document.removeEventListener('click',dismiss,true);
   document.removeEventListener('puts-language-change',renderIntro);
   panel.remove();
   delete api.notice;
  };
 }
 if(skipped)document.removeEventListener('puts-language-change',renderIntro);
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
 const clickedAt=performance.now();
 const reveal=veil.animate([{opacity:1},{opacity:0}],{duration:revealSeconds*1000,easing:'ease-in-out',fill:'forwards'});
 reveal.startTime=clickedAt;
 try{
  api.prepareAudio(alternate);
  revealPosition=api.openingMedia.currentTime;
  connectingAt=revealPosition%duration;
  if(!bed)prepareBed();
  const current=releaseBed();
  // A playing bed is already in sync. Only the silent preview needs a seek.
  await avsPlayer.selectExample(api.track,current.paused?connectingAt:0,false,1,revealSeconds,current);
  if(!api.active)return;
  if(avsPlayer.isPlaying){
   api.activated=true;
   reveal.finished.then(()=>veil.remove());
   show('listening');
   playDemo();
   return;
  }
 }finally{
  connectingAt=undefined;
  start.disabled=false;
  if(stage==='welcome'){
   revealPosition=undefined;
   reveal.cancel();
   avsPlayer.releaseIntroMedia();
   retry=true;
   renderIntro();
  }
 }
};
// The deck buttons and keyboard shortcuts share this hook in studio-ui.
const previousZen='file:presets/zen-pond-garden.frag',nextZen='file:presets/zen-harmonics.frag';
api.stepVisual=step=>{
 if(!api.active||stage!=='visual')return false;
 if(!leaving){
  const next=step<0?previousZen:nextZen;
  stopDemo(next);
  // Both directions stay within low-contrast visuals during onboarding.
  api.demoFade=2.5*beatSeconds;
  presetLibrary.load(next,{selectionKind:'manual',randomizeLook:false});
  advanceTo('music');
 }
 return true;
};
guide.hidden=shade.hidden=true;
arrow.style.display='none';
const welcomeEvents=new AbortController();
const startReadyAt=performance.now()+1500;
let welcomeTimer=setTimeout(revealWelcome,6000),cueTimer,interacted=false,directInput=false;
function nearMiddle(){
 return !reducedMotion.matches&&pointer&&hoverDevice.matches&&Math.abs(pointer.clientX/innerWidth-.5)<.15;
}
function cueCorner(){
 if(!start.hidden||!hoverDevice.matches||reducedMotion.matches)return;
 const right=(pointer?.clientX??0)<innerWidth/2;
 const x=innerWidth*(right ? .87 : .13),y=innerHeight*((pointer?.clientY??0)<innerHeight/2 ? .81 : .19);
 for(let i=0;i<16;i++){
  const dot=document.createElement('i'),angle=i*2.4;
  field.append(dot);
  const dx=Math.cos(angle)*(28+i*2),dy=Math.sin(angle)*(20+i);
  dot.animate([
   {opacity:0,transform:'translate('+x+'px,'+y+'px) scale(.3)'},
   {opacity:.95,offset:.24},
   {opacity:0,transform:'translate('+(x+dx)+'px,'+(y+dy)+'px) scale(1.3)'}
  ],{duration:1400+i*25,delay:i*48,easing:'ease-out',fill:'both'}).onfinish=()=>dot.remove();
 }
 if(nearMiddle())cueTimer=setTimeout(cueCorner,5000);
}
function cancelWelcomeWait(){
 clearTimeout(welcomeTimer);
 clearTimeout(cueTimer);
 welcomeEvents.abort();
}
function onWelcomeInput(event){
 if(event.pointerType==='mouse')approach(event);
 interacted=true;
 if(event.type==='keydown'||event.type==='touchstart'||event.pointerType==='touch')directInput=true;
 clearTimeout(cueTimer);
 if(nearMiddle()&&!directInput)cueTimer=setTimeout(cueCorner,3000);
 revealWelcome();
}
function revealWelcome(){
 clearTimeout(welcomeTimer);
 if(stage!=='welcome'||!api.active)return;
 $('intro-skip').hidden=false;
 const remaining=startReadyAt-performance.now();
 if(remaining>0){
  welcomeTimer=setTimeout(revealWelcome,Math.ceil(remaining));
  return;
 }
 if(!directInput&&nearMiddle())return;
 cancelWelcomeWait();
 // Choose a side once so the button stays put as the mouse approaches.
 if(pointer&&hoverDevice.matches){
  welcome.style.setProperty('--start-x',pointer.clientX<innerWidth/2?'75%':'25%');
 }
 start.hidden=sparks.hidden=false;
 if(!interacted&&document.activeElement===document.body)start.focus({preventScroll:true});
}
cueTimer=setTimeout(cueCorner,3000);
for(const type of ['pointermove','pointerdown','touchstart','wheel','keydown','click']){
 window.addEventListener(type,onWelcomeInput,{capture:true,passive:true,signal:welcomeEvents.signal});
}
});
})();
