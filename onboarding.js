(() => {
const root=document.documentElement,params=new URLSearchParams(location.search),cookie='putsputs-intro-v1';
const seen=document.cookie.split(';').some(p=>p.trim()===cookie+'=done');
const api=window.PutsOnboarding={firstVisit:!seen,active:params.get('intro')==='1'||!seen};
if(api.active)root.dataset.intro='welcome';
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id);
const sequence=['see-sound','vfd-pixel-matrix','spectral-weave','visual','terrain-history','kaleido-petals','polar-rose','avs-roto-feedback','psychedelic-liquid'];
let position=0,stage=0,revealTimer;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function invite(target){
for(const el of document.querySelectorAll('.intro-highlight'))el.classList.remove('intro-highlight');
if(target)target.classList.add('intro-highlight');
}
function revealAfter(next,delay){
clearTimeout(revealTimer);
revealTimer=setTimeout(()=>{
 if(!api.active)return;
 stage=next;render();
},delay);
}
function acknowledge(target){
 if(!target||reducedMotion.matches)return;
 target.animate([{scale:'1'},{scale:'.91',offset:.35},{scale:'1'}],{duration:180,easing:'ease-out'});
}
$('track-picker').addEventListener('click',()=>{
 if(!api.active)return;
 if(stage!==6)invite(null);
 acknowledge($('track-picker'));
});
document.addEventListener('puts-source-panel',({detail:{open}})=>{
 if(!api.active||stage!==6)return;
 if(open)finish(false);
});
for(const id of ['system','mic','file','folder']){
 $(id).addEventListener('click',()=>{if(api.active&&stage===6)finish(false);});
}
document.addEventListener('puts-audio-selected',()=>{if(!api.active)return;if(stage===2)scheduleVisuals();else if(stage===6)invite($('track-picker'));});
const panel=document.createElement('section');panel.id='intro-panel';panel.innerHTML='<button id="intro-start"><strong>Como isso soa?</strong><small>Toque para ouvir</small></button>';
const skip=document.createElement('button');skip.id='intro-skip';skip.textContent='Pular apresentação';
const replay=document.createElement('button');replay.id='intro-replay';replay.className='icon-button';replay.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0 .1 4M20 4v6h-6" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';replay.title='Rever apresentação';replay.setAttribute('aria-label','Rever apresentação');document.querySelector('.header-about').prepend(replay);
replay.onclick=()=>{const u=new URL(location.href);u.searchParams.set('intro','1');u.searchParams.set('preset','see-sound');history.replaceState(null,'',u);location.reload();};
document.body.append(panel,skip);
const hidden=new Set();
function render(){
root.dataset.intro=['welcome','listening','music','visual','visual','library','source'][stage];panel.hidden=stage>0;
for(const el of document.querySelectorAll('.intro-highlight'))el.classList.remove('intro-highlight');
for(const el of hidden){el.classList.remove('intro-pending');el.inert=false;}hidden.clear();
const allowed=[];
if(stage>=1)allowed.push('#music-mute');
if(stage>=2)allowed.push('#track-picker');
if(stage>=3)allowed.push('#deck-next','#visual-title');
if(stage>=4)allowed.push('#deck-prev');
if(stage>=5)allowed.push('#library-toggle');
for(const el of document.querySelectorAll('.app-header > *,.music-player > *,.visual-controls > *,.visual-tools > *,.viewer-top,.side-panel,.status-line,.skip-link,#visual-title')){
if(el.matches('.music-player'))continue;
if(!allowed.some(selector=>el.matches(selector))){el.classList.add('intro-pending');el.inert=true;hidden.add(el);}
}
if(stage<6){
 const group=$('personal-audio');
 group.classList.add('intro-pending');group.inert=true;hidden.add(group);
}
invite(stage===2||stage===6?$('track-picker'):stage===3?$('deck-next'):stage===4?$('deck-prev'):stage===5?$('library-toggle'):null);
window.dispatchEvent(new Event('resize'));
}
function finish(closeSource=true){api.active=false;invite(null);clearTimeout(revealTimer);if(closeSource)$('source-close').click();const u=new URL(location.href);u.searchParams.delete('intro');history.replaceState(null,'',u);delete root.dataset.intro;panel.hidden=skip.hidden=true;for(const el of hidden){el.classList.remove('intro-pending');el.inert=false;}document.cookie=cookie+'=done; Max-Age=31536000; Path=/; SameSite=Lax';document.dispatchEvent(new Event('puts-intro-finished'));}
skip.onclick=()=>finish();
$('intro-start').onclick=async()=>{const button=$('intro-start');button.disabled=true;try{await avsPlayer.selectExample('see-sound',0);if(api.active&&avsPlayer.isPlaying){stage=1;render();revealAfter(2,5000);}}finally{button.disabled=false;}};
function scheduleVisuals(){if(api.active&&stage===2)revealAfter(3,3000);}
api.stepVisual=direction=>{if(!api.active||stage<3)return false;position=Math.max(0,Math.min(8,position+direction));const key=sequence[position];presetLibrary.load(key==='visual'?'file:visual.js':'file:presets/'+key+'.js');acknowledge($(direction>0?'deck-next':'deck-prev'));if($(direction>0?'deck-next':'deck-prev').classList.contains('intro-highlight'))invite(null);if(stage===3&&direction>0)revealAfter(4,1000);else if(stage===4&&direction<0)revealAfter(5,3000);return true;};
$('library-dialog').addEventListener('close',()=>{
 if(api.active&&stage===5){invite(null);revealAfter(6,3000);}
});
$('library-toggle').addEventListener('click',()=>{if(api.active&&stage===5){clearTimeout(revealTimer);invite(null);}});
if(api.active){presetLibrary.hold();document.querySelector('[data-mode-switch="discover"]').click();render();setTimeout(()=>panel.classList.add('intro-invited'),1500);}else panel.hidden=skip.hidden=true;
PutsI18n.apply(panel);PutsI18n.apply(skip);PutsI18n.apply(replay);
});
})();
