(() => {
const root=document.documentElement,params=new URLSearchParams(location.search),cookie='putsputs-intro-v1';
const seen=document.cookie.split(';').some(p=>p.trim()===cookie+'=done');
const api=window.PutsOnboarding={firstVisit:!seen,active:params.get('intro')==='1'||!seen};
if(api.active)root.dataset.intro='welcome';
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id);
const sequence=['see-sound','vfd-pixel-matrix','spectral-weave','visual','terrain-history','kaleido-petals','polar-rose','avs-roto-feedback','psychedelic-liquid'];
let position=0,stage=0,musicGlow,vizTimer,visited=0;
const musicList=document.createElement('div');musicList.id='intro-music-list';musicList.hidden=true;document.body.append(musicList);
for(const [key,track] of Object.entries(window.PutsTracks)){if(track.file?.startsWith('https:'))continue;const button=document.createElement('button');button.textContent=track.name;button.onclick=async()=>{await avsPlayer.selectExample(key,0);if(avsPlayer.isPlaying){musicList.hidden=true;clearTimeout(musicGlow);scheduleVisuals();}};musicList.append(button);}
$('track-picker').addEventListener('click',event=>{if(!api.active)return;event.stopImmediatePropagation();clearTimeout(musicGlow);$('track-picker').classList.remove('intro-highlight');musicList.hidden=!musicList.hidden;},true);
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#intro-music-list,#track-picker'))musicList.hidden=true;});
const panel=document.createElement('section');panel.id='intro-panel';panel.innerHTML='<button id="intro-start"><strong>Como isso soa?</strong><small>Toque para ouvir</small></button>';
const skip=document.createElement('button');skip.id='intro-skip';skip.textContent='Pular apresentação';
const replay=document.createElement('button');replay.id='intro-replay';replay.className='icon-button';replay.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0 .1 4M20 4v6h-6" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';replay.title='Rever apresentação';replay.setAttribute('aria-label','Rever apresentação');document.querySelector('.header-about').prepend(replay);
replay.onclick=()=>{const u=new URL(location.href);u.searchParams.set('intro','1');u.searchParams.set('preset','see-sound');history.replaceState(null,'',u);location.reload();};
document.body.append(panel,skip);
const hidden=new Set();
function render(){
root.dataset.intro=['welcome','music','visual','library'][stage];panel.hidden=stage>0;
for(const el of document.querySelectorAll('.intro-highlight'))el.classList.remove('intro-highlight');
for(const el of hidden){el.classList.remove('intro-pending');el.inert=false;}hidden.clear();
const allowed=stage===0?[]:stage===1?['#track-picker','#music-mute']:stage===2?['#track-picker','#music-mute','#deck-prev','#deck-next','#visual-title']:['#track-picker','#music-mute','#deck-prev','#deck-next','#visual-title','#library-toggle'];
for(const el of document.querySelectorAll('.app-header > *,.music-player > *,.visual-controls > *,.visual-tools > *,.viewer-top,.side-panel,.status-line,.skip-link,#visual-title')){
if(el.matches('.music-player'))continue;
if(!allowed.some(selector=>el.matches(selector))){el.classList.add('intro-pending');el.inert=true;hidden.add(el);}
}
for(const el of document.querySelectorAll('#source-panel .source-options > :not(#examples-tab),#source-panel .hint')){el.classList.add('intro-pending');el.inert=true;hidden.add(el);}
for(const selector of stage===1?[]:stage===2?['#deck-prev','#deck-next']:stage===3?['#library-toggle']:[])document.querySelector(selector).classList.add('intro-highlight');
window.dispatchEvent(new Event('resize'));
}
function finish(){clearTimeout(musicGlow);clearTimeout(vizTimer);musicList.hidden=true;api.active=false;const u=new URL(location.href);u.searchParams.delete('intro');history.replaceState(null,'',u);delete root.dataset.intro;panel.hidden=skip.hidden=true;for(const el of hidden){el.classList.remove('intro-pending');el.inert=false;}document.cookie=cookie+'=done; Max-Age=31536000; Path=/; SameSite=Lax';document.dispatchEvent(new Event('puts-intro-finished'));}
skip.onclick=finish;
$('intro-start').onclick=async()=>{const button=$('intro-start');button.disabled=true;try{await avsPlayer.selectExample('see-sound',0);if(avsPlayer.isPlaying){stage=1;render();musicGlow=setTimeout(()=>{if(stage===1)$('track-picker').classList.add('intro-highlight');},3000);}}finally{button.disabled=false;}};
$('example-track').addEventListener('change',()=>{if(api.active&&stage===1){$('source-close').click();scheduleVisuals();}});
function scheduleVisuals(){clearTimeout(vizTimer);vizTimer=setTimeout(()=>{if(api.active&&stage===1){stage=2;render();}},3000);}
function revealLibrary(){if(!api.active||stage<2)return;stage=3;render();$('library-toggle').classList.add('intro-sprout');}
api.stepVisual=direction=>{if(!api.active||stage<2)return false;position=Math.max(0,Math.min(8,position+direction));const key=sequence[position];presetLibrary.load(key==='visual'?'file:visual.js':'file:presets/'+key+'.js');visited++;if(visited>=2)revealLibrary();return true;};
$('library-toggle').addEventListener('click',()=>{if(api.active&&stage===3)finish();});
if(api.active){presetLibrary.hold();document.querySelector('[data-mode-switch="discover"]').click();render();setTimeout(()=>panel.classList.add('intro-invited'),1500);}else panel.hidden=skip.hidden=true;
PutsI18n.apply(panel);PutsI18n.apply(skip);PutsI18n.apply(replay);
});
})();
