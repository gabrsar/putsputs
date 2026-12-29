// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// ANTESE · an atlas of the sound behind the glass
/* global p, a, s, AnteseSource */
const {min,max,abs,cos,sin,atan2,round,floor,log10,log2,exp,sqrt,PI}=Math,TAU=2*PI;
const opt=a.presetParams??{},model=Number(opt.model??0),seconds=opt.historySec??16,cutoff=opt.cutoffDb??-35;
const calm=!!a.reducedMotion,step=max(0,min(.1,a.analysisDt??a.dt??0));
const clamp=(n,l=0,h=1)=>max(l,min(h,n)),mix=(x,y,t)=>x+(y-x)*t;
const db=P=>P>0?10*log10(P):-Infinity;
// Canvas text bypasses the DOM translator. Keep raw keys in snapshots and
// localize only at draw time, including when an inspection is paused.
const i18n=globalThis.PutsI18n,lang=i18n?.language??'pt-BR',rtl=lang==='ar';
const tr=(key,values)=>i18n?.t(key,values)??key?.replace(/\{(\w+)\}/g,(token,name)=>values?.[name]??token);
if(s.anteseNumbers?.lang!==lang){
 const format=[0,1,2,3].map(d=>new Intl.NumberFormat(lang,{useGrouping:false,minimumFractionDigits:d,maximumFractionDigits:d}));
 s.anteseNumbers={lang,format,grouped:new Intl.NumberFormat(lang)};
}
const {format,grouped}=s.anteseNumbers;
const fmt=(n,d=1)=>Number.isFinite(n)?format[d].format(n<=0&&n>-.5*10**-d?0:n).replace(/[\u061c\u200e\u200f]/g,'').replace('-','−'):n===-Infinity?'−∞':'—';
const indexText=n=>n<10?fmt(0,0)+fmt(n,0):fmt(n,0);
const binText=j=>j===0?'< '+fmt(-90,0):j===31?'≥ '+fmt(0,0):'['+fmt(3*j-93,0)+', '+fmt(3*j-90,0)+')';
const dbScale=()=>['≤ '+fmt(-90,0),fmt(-60,0),fmt(-30,0),'≥ '+fmt(0,0)];
// Never turn a real minority into a printed zero (or its complement into 100%).
const percent=q=>q>0&&q<.001?'< '+fmt(.1)+'%':q<1&&q>.999?'> '+fmt(99.9)+'%':fmt(q*100)+'%';
const hz=f=>f>=1000?fmt(f/1000,f%1000===0?0:2)+'k':fmt(f,0);
const palette=clamp(Math.trunc(Number(opt.palette)||0),0,5),paper=palette!==0,mono=palette===3;
const comic=!!opt.comic,office=palette===5,inkId=palette;
const legacyFace='"MS Sans Serif", "Microsoft Sans Serif", Arial, sans-serif';
const comicFace='"Comic Sans MS", "Antese Comic", system-ui, sans-serif';
if(s.anteseInk?.id!==inkId){
 // Foreground, inverse foreground, editorial accents, annotation, rule, field, ground.
 const inks=[
  ['#fff6df','#f0fff8','#ff5947','#ffbf66','#6dffcc','#9aafac','#6a8b87','#233d3d','#040a0c','#96bbfe','#b18fbc'],
  ['#332f28','#25231f','#a33525','#825611','#176353','#504c44','#605c54','#d6cfc0','#fcf8ee','#354f79','#714b67'],
  ['#f6efdf','#fffdf1','#ffa58e','#edc277','#92cec2','#c0bcb2','#aca99f','#42484b','#202428','#97b9dc','#d3acd0'],
  ['#171717','#000000','#272727','#454545','#111111','#434343','#606060','#d2d2d2','#ffffff','#585858','#696969'],
  ['#192e3e','#142734','#914325','#6c4282','#075d69','#425363','#536675','#ccd5d9','#fcfdfc','#294f83','#724b70'],
  ['#000000','#ffffff','#ad0028','#800040','#000080','#1b1b1b','#424242','#b3b3b3','#ffffff','#00665c','#7b267b']
 ];
 const stops=[
  [[9,22,25],[12,71,82],[16,153,134],[91,240,176],[247,255,211]],
  [[245,240,226],[205,218,192],[141,177,149],[68,126,105],[19,65,59]],
  [[37,43,46],[58,87,94],[104,144,145],[177,194,174],[250,237,197]],
  [[247,247,247],[197,197,197],[145,145,145],[83,83,83],[17,17,17]],
  [[241,246,248],[200,222,227],[127,181,193],[61,123,146],[14,53,78]],
  [[243,244,255],[200,207,241],[135,148,214],[65,78,182],[0,0,112]]
 ];
 s.anteseInk={id:inkId,inks:inks[inkId],stops:stops[inkId]};
}
const {inks,stops:colorStops}=s.anteseInk;
const [iv,white,red,amber,mint,dim,steel,grid,black,blue,violet]=inks;
const surface=paper?black:'#071113',trackFill=office?'#e2e2e2':paper?grid:'#0b2326';
const port=p.width/p.height<.93,unit=min(p.width/820,p.height/900),W=p.width/unit,H=p.height/unit;
// On the interactive stage keep the inspection targets clear of the player
// controls, including when a touch brings the controls back from idle.
const stage=!!(a.presentWebGL&&p.canvas?.hasAttribute?.('data-avs-bound'));
const miniature=stage&&!!p.canvas.closest('[inert]')&&p.height<=360;
const pad=port?W*.059:W*.054;
// Use the actual two rows of the player, including its CSS zoom and local
// transport. Reserve the same space while it fades, so tap targets stay put.
let insetTop=0,insetBottom=0;
if(stage){
 const ui=s.anteseControls??={header:document.querySelector('.app-header'),deck:document.querySelector('.preset-deck'),
  heading:document.querySelector('.visual-heading'),look:document.getElementById('quick-look'),
  sound:document.getElementById('fullscreen-audio'),screen:document.getElementById('visual-screen')};
 const rect=p.canvas.getBoundingClientRect(),ratio=H/max(1,rect.height);
 const full=!!document.fullscreenElement||ui.screen?.classList.contains('immersive');
 const head=(full?ui.sound:ui.header)?.getBoundingClientRect();
 const edge=ui.deck?.getBoundingClientRect();
 if(!miniature&&head?.height)insetTop=clamp((head.bottom-rect.top)*ratio,0,H*.27);
 if(edge?.height){
  let boundary=edge.top;
  if(ui.heading?.dataset.settingsLevel==='1'){
   const options=ui.look?.getBoundingClientRect();
   if(options?.height)boundary=min(boundary,options.top);
  }
  if(ui.heading?.dataset.settingsLevel==='2'){
   const title=ui.heading.getBoundingClientRect();
   if(title.height)boundary=min(boundary,title.top);
  }
  insetBottom=clamp((rect.bottom-boundary)*ratio,0,H*.31);
 }
}
const short=stage&&!port&&p.height<=500;
const tight=port&&(H-insetTop-insetBottom)<1050;
const top=port?max(74,H*.055,insetTop+78):max(85,insetTop+(short?33:29));
const foot=H-max(port?max(62,H*.05):57,insetBottom+(port?62:short?37:39));
const bar=port?W-pad:W*mix(.635,.692,clamp((W/H-1)/.55)),auxX=port?pad:bar+W*.044,auxW=W-pad-auxX;
const auxY=port?foot-clamp((foot-top)*.32,tight?217:248,452):top+(short?(office?100:80):105),auxH=foot-auxY-(port?45:73);
const plotTop=top+(port?tight?108:150:short?(office?110:91):124);
const plot={x:pad+62,y:plotTop,w:bar-pad-89,h:max(100,(port?auxY-(tight?125:135):foot-(short?118:122))-plotTop)};
const X=plot.x,Y=plot.y,B=plot.w,D=plot.h,R=X+B,F=Y+D,CX=X+B*.5,CY=Y+D*.5;
const px=clamp(1/unit,1,port?1.52:1.59),font=(port?21:p.height<=500?19.5:17)*px,small=font*.90;
const titles=['','Antese','Persistência','Varredura','Pontos','Predomínio','Carta estelar','Voltas','Recorrência','Estatísticas da sessão','Balanço de potência','Relatório 95','Grade de pulsos','Cromagrama','Sustentação','FFT aberta'];
const subjects=['','Distribuição de níveis por frequência','Distribuição de níveis por frequência','Nível por banda no tempo','Picos espectrais no tempo','Bin de maior potência por janela','Centroide e nível do sinal','Nível por ciclo','Similaridade espectral','Estatísticas da sessão','Participação na potência','Energia por faixa','Pulsos estimados e nível do sinal','Potência por classe de altura','Atividade acima do limiar por banda','Espectro de potência por bin e componentes senoidais'];
const questions=["",
 "Onde o som se concentra em cada registro?",
 "O timbre se mantém ou alterna entre níveis?",
 "Quando cada registro entra ou sai da mix?",
 "Quais parciais se movem juntas?",
 "Qual registro lidera mais vezes?",
 "O som fica mais brilhante ao crescer?",
 "Os acentos voltam no mesmo ponto?",
 "Quando volta uma textura parecida?",
 "Tempo e dinâmica",
 "O grave ganha espaço na virada?",
 "Como se divide a energia do trecho?",
 "Onde alinhar a entrada da próxima faixa?",
 "Quais classes de altura se repetem?",
 "É um som longo ou vários ataques curtos?",
 "Como cada frequência compõe a onda?"];
const comments=["",
 "Cada raio é uma banda. A distância ao centro indica o nível e a cor mostra a frequência de ocorrência.",
 "Compare as colunas. Dois grupos separados sugerem alternância de dinâmica naquela banda.",
 "Uma linha horizontal indica energia persistente. Uma marca vertical pode indicar um ataque.",
 "Picos que seguem juntos podem ser harmônicos. Um pico isolado não identifica uma nota.",
 "Cada janela ativa tem um voto. Um pico vencedor pode ser um harmônico.",
 "Compare janelas no mesmo nível. Um centroide mais alto indica mais peso nos agudos.",
 "Compare os picos das curvas. As voltas não definem o início do compasso.",
 "Diagonais paralelas sugerem repetição do perfil espectral, mesmo em níveis diferentes.",
 "Toque ou passe o mouse sobre uma medida para ver o método.",
 "Compare a parcela de graves com a curva de nível antes de mexer no baixo.",
 "O trecho mais intenso pesa mais no total. Compare com o balanço ao longo do tempo.",
 "As linhas seguem o pulso estimado. Um ataque pode cair entre pulsos.",
 "As oitavas são agrupadas por semitom. Harmônicos também contam. Não há identificação de acordes.",
 "Uma barra longa indica continuidade na banda, não a duração exata de uma nota.",
 "O bin selecionado mostra uma componente do sinal com janela Hann. Um tom pode ocupar vários bins."];
if(!s.antese){
 const sheet=document.createElement('canvas');
 const input=new AnteseSource(seconds);
 s.antese={sheet,input,lens:optics(),scene:model||1,model,age:0,round:0,queue:[2,3],bandHz:750,autoBand:true,clock:0};
 s.needsPausedRedraw=params=>{
  const state=s.antese;
  state.inspect=globalThis.avsInputs?.takePausedInput?.();
  // The menu may advance while the ordinary animation loop is asleep.
  const choice=typeof PresetSettings!=='undefined'?PresetSettings.model:params?.model;
  const now=performance.now();
  const stale=state.confirmUntil&&now>=state.confirmUntil||state.notice&&now>=state.notice;
  if(stale){if(now>=state.confirmUntil)state.confirmUntil=0;if(now>=state.notice)state.notice=0;}
  return !!stale||!!state.inspect||state.fontChanged||state.lang!==(globalThis.PutsI18n?.language??'pt-BR')||
   (choice!=null&&state.model!==Number(choice))||
   state.comic!==!!params?.comic||state.palette!==Number(params?.palette??0)||state.cutoff!==params?.cutoffDb&&params?.cutoffDb!=null||
   state.settings!==s.anteseControls?.heading?.dataset.settingsLevel;
 };
 s.dispose=()=>{
  input.stop();s.antese?.lens?.dispose();sheet.width=sheet.height=0;
  s.antese=s.anteseControls=s.anteseNumbers=s.needsPausedRedraw=s.handlesStageTap=null;
 };
}
const v=s.antese,live=v.input.tick(a,seconds);
// The typeface may resolve after the first frame, even during player pause.
v.fontChanged=false;
if(comic&&!v.comicRequested&&document.fonts?.load){
 v.comicRequested=true;
 Promise.allSettled([400,700].map(weight=>document.fonts.load(weight+' 16px "Antese Comic"')))
  .then(()=>{if(s.antese===v&&v.comic){v.glyphs?.clear();v.fontChanged=true;}});
}
v.settings=s.anteseControls?.heading?.dataset.settingsLevel;
const input=a.pausedRedraw?v.inspect:a,mouse=input?.mouse??{};
v.inspect=null;
v.lang=lang;v.cutoff=cutoff;
if(!v.held&&!calm)v.exposureTime=(v.exposureTime||0)+min(.2,a.dt??step);
if(v.epoch!==v.input.epoch){
 v.epoch=v.input.epoch;v.held=v.turn=v.selectedPair=v.rec=v.strip=v.stats=null;v.age=0;
 v.actions=[];v.hover=v.drag=v.cyclePoint=v.mark=null;v.focus=null;v.readClass=null;v.playhead=null;v.pairLag=v.pairCheck=v.cursor=null;
 // A new source invalidates observations, not a listener's chosen frequency.
 if(v.automatic!==false){v.autoBand=true;v.bandHz=750;}
 if(!model&&!v.locked){v.scene=1;v.round=0;v.queue=[2,3];}
}
function snapshot(){
 return {frames:live.frames.slice(),edges:live.edges,counts:live.counts.map(row=>row.slice()),sampleRate:live.sampleRate,
  powers:live.powers?.slice(),components:live.components?.slice(),attackLog:v.input.attackLog?.slice()??[],beats:v.input.beats.slice(),beatLog:v.input.beatLog?.slice()??[],beatLinks:v.input.beatLinks?.slice(),beatTotal:v.input.beatTotal,
  chromaFloorHz:live.chromaFloorHz,hasPhase:v.input.phase!=null,seconds:live.seconds,label:v.input.label,missing:live.missing,latestCenterSample:live.latestCenterSample};
}
const testKey=k=>(!stage||document.activeElement===p.canvas)&&input?.keyboard?.pressed(k);
const mx=mouse.nx*W,my=mouse.ny*H;
function freeze(){v.held=v.held?null:snapshot();}
if(v.model!==model||testKey('Escape')){v.sessionOpen=false;v.confirmUntil=0;v.info=false;}
const sessionView=model===9||v.sessionOpen;
if(!sessionView&&testKey('KeyU'))v.info=!v.info;
if(!sessionView&&testKey('KeyP')&&(v.held||live.frames.length))freeze();
if(!sessionView&&testKey('KeyY')&&!model)v.locked=!v.locked;
// Hit-test against exactly the projection that was on screen on pointerdown.
const hit=(items,x,y)=>items.find(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h);
const bounded=(z,x,y)=>[clamp(x,z.x,z.x+z.w),clamp(y,z.y,z.y+z.h)];
if(mouse.clicked){
 const x=(mouse.pressNX??mouse.nx)*W,y=(mouse.pressNY??mouse.ny)*H;
 const target=hit(v.actions,x,y);
 v.drag=target?.inspect?{id:target.id,x,y}:null;
 target?.fn(x,y,false);
}
if(v.drag&&(mouse.pressed||mouse.released)){
 const x=mouse.released&&!mouse.pressed?(mouse.releaseNX??mouse.nx)*W:mx;
 const y=mouse.released&&!mouse.pressed?(mouse.releaseNY??mouse.ny)*H:my;
 if(Math.hypot(x-v.drag.x,y-v.drag.y)>.8){
  const z=v.actions.find(z=>z.id===v.drag.id);
  if(z)z.fn(...bounded(z,x,y),true);
  v.drag.x=x;v.drag.y=y;
 }
}
if(!mouse.pressed||v.info)v.drag=null;
if(mouse.moved||mouse.clicked)v.pointing=true;
if(stage&&!v.held&&!v.drag&&s.anteseControls.screen?.classList.contains('ui-idle'))v.pointing=false;
if(!mouse.inside&&!mouse.pressed||mouse.pointerType==='touch'&&!mouse.pressed||v.info)v.pointing=false;
const hoverTarget=v.drag?v.actions.find(z=>z.id===v.drag.id):v.pointing?hit(v.actions,mx,my):null;
v.hover=hoverTarget?.inspect?.(...bounded(hoverTarget,mx,my))??null;
const foldSeconds=1.65;
function change(next){
 if(next===v.scene)return;
 const fold=(v.scene===1&&next===2)||(v.scene===2&&next===1);
 // Animate only the projection. Every cell, trace and readout shares the
 // current audio window. A quick reversal starts at the same curvature.
 const back=v.turn?clamp(foldSeconds-(v.clock-v.turn.start),0,foldSeconds):0;
 v.turn=fold&&!calm&&!a.pausedRedraw&&live.frames.length?{start:v.clock-back,from:v.scene}:null;
 v.hover=v.drag=v.mark=v.cyclePoint=null;v.scene=next;v.age=0;v.focus=null;v.locked=false;v.rec=null;v.pairLag=v.pairCheck=v.cursor=null;v.selectedPair=null;v.strip=null;v.geometry=null;
}
if(v.model!==model){
 v.model=model;v.queue=[2,3];v.round=0;v.age=0;v.locked=false;change(model||1);
}
if(!a.pausedRedraw&&(!v.held||v.turn))v.clock+=step;
const newest=live.frames.at(-1);
if(!v.held&&!v.turn&&!sessionView&&!a.pausedRedraw&&newest&&newest.center!==(v.playhead??-1)&&
   newest.center===(live.latestCenterSample??newest.center)&&newest.total>1e-9){
 // Count audible PCM time after landing. Holds, stalls and the fold itself
 // must not use up the reader's time with the new projection.
 if(v.playhead!=null)v.age+=clamp((newest.center-v.playhead)/live.sampleRate,0,.15);
 const r=a.rhythm??{},dwell=v.scene===7?16:v.scene===8?11:v.scene<=3?8:7;
 if(!model&&a.presentWebGL&&!v.locked&&!sessionView&&!v.info&&!v.drag&&v.age>dwell&&
    (r.onset>.12||r.phaseConfidence>.42&&r.beatPulse>.3||v.age>dwell+2.5)){
  if(!v.queue.length){
   v.round++;
   v.queue=v.round===1?[4,15,13,5,6,12,7,8,14,10]:[1,2,3,4,15,13,5,6,12,7,8,14,10];
   if(v.round%3===0)v.queue.push(11);
  }
  if(v.queue[0]===4&&newest.centroid>2000&&v.queue.includes(6)){
   v.queue.splice(v.queue.indexOf(6),1);v.queue.unshift(6);
  }
  // Do not cut to an empty peak or vote plate. Manual access stays intact.
  if(v.queue[0]===4&&!live.frames.some(f=>f.peaks.length))v.queue.shift();
  if(v.queue[0]===5&&!live.frames.some(f=>f.peak&&db(f.total)>=cutoff))v.queue.shift();
  if(v.queue[0]===12&&!(v.input.beatLog.at(-1)>=newest.t-seconds))v.queue.shift();
  if(v.queue.length)change(v.queue.shift());
 }
}
v.playhead=newest?.center;
if(v.turn&&(v.clock-v.turn.start>=foldSeconds||calm))v.turn=null;
const view=v.held??live,frames=view.frames,N=frames.length,last=frames.at(-1);
const e=view.edges??[],K=max(0,e.length-1),fs=view.sampleRate||48000,hop=512/fs;
// Keep neighbouring FFT hops distinguishable, including high-rate PCM.
const frameTime=t=>fmt(t,hop<.01?3:2);
const center=view.latestCenterSample??last?.center??0,now=center/fs;
const current=!!last&&last.center===center;
const span=view.seconds??seconds,origin=now+hop-span,duration=N*hop,range=N?now-frames[0].t+hop:0;
const missed=view.missing??max(0,round(range/hop)-N),scene=v.scene;
const mapHz=f=>Math.log(f/e[0])/Math.log(e[K]/e[0]),fromHz=u=>e[0]*(e[K]/e[0])**u;
function bandOf(f){let i=0;while(i<K-1&&f>=e[i+1])i++;return i;}
function select(b){if(K){b=clamp(b,0,K-1);v.readClass=null;v.bandHz=sqrt(e[b]*e[b+1]);v.automatic=v.autoBand=false;}}
if(v.autoBand&&N>=48&&last.total>1e-9){
 // Use a fixed half-second sample, independent of redraw and packet sizes.
 // Reward variety, with enough power and peak support to prefer an actual
 // partial over a fluctuating sidelobe. This only chooses the initial cursor.
 const start=frames.findIndex(f=>f.total>1e-9),size=48;
 if(start>=0&&N>=start+size){
  let score=-Infinity;
  const bins=new Uint8Array(32);
  for(let i=0;i<K;i++){
   let entropy=0,sum=0,wins=0;bins.fill(0);
   for(let j=start;j<start+size;j++){
    const f=frames[j];sum+=f.power[i];bins[AnteseAnalysis.levelClass(f.db[i])]++;
    if(f.peak>=e[i]&&(f.peak<e[i+1]||i===K-1))wins++;
   }
   for(const n of bins)if(n)entropy-=n/size*log2(n/size);
   const q=entropy-3.5*bins[0]/size-.24*abs(log2(e[i]/750))+.035*max(-90,db(sum/size))+.6*sqrt(wins/size);
   if(q>score){v.bandHz=sqrt(e[i]*e[i+1]);score=q;}
  }
  v.autoBand=false;
 }
}
const actions=[];
function action(id,x,y,w,h,fn,inspect){actions.push({id,x,y,w,h,fn,inspect});}
const direction=Number(!!testKey('BracketRight'))-Number(!!testKey('BracketLeft'));
const delta=Number(!!testKey('Period'))-Number(!!testKey('Comma'));
if(!sessionView&&N&&(direction||delta)){
 v.pointing=false;v.hover=null;
 if(scene===15&&direction){
  const step=fs/4096;
  v.bandHz=clamp(round(v.bandHz/step)+direction,Math.ceil(20/step),floor(e[K]/step))*step;v.automatic=v.autoBand=false;
 }
 else if(scene===13)v.pitch=clamp((v.pitch??v.leadingPitch??0)+(direction||delta),0,11);
 else if(direction)select(bandOf(v.bandHz)+direction);
 else if(scene<=3){
  const counts=view.counts[bandOf(v.bandHz)];
  v.readClass=clamp((v.readClass??counts.indexOf(max(...counts)))+delta,0,31);
 }
}
const band=v.hover?.b??bandOf(v.bandHz),selectedClass=v.hover?.j??v.readClass;
const pitchNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const registers=['Subgraves','Graves','Médios graves','Médios','Médios agudos','Presença','Brilho e ar'];
function groupRange(i){
 const bounds=AnteseAnalysis.registers;
 return fmt(bounds[i],0)+'–'+fmt(bounds[i+1],0)+' Hz';
}
function registerName(f){return tr(registers[AnteseAnalysis.register(f)]);}
function region(b){return registerName(sqrt(e[b]*e[b+1]));}
const railLabel=K?fmt(e[band],1)+' – '+fmt(e[band+1],1)+' Hz':'—';
const ribbon=port?auxY-63:foot-60;
const g=v.sheet.getContext('2d',{alpha:false});
const density=clamp(a.directWebGL?(a.shaderScale??1):(p.drawingContext?.canvas.width/p.width||1),.65,2);
// Render the legacy desktop at its own integer zoom. Advance the PCM,
// phase, gestures and transition clock on every host tick, including skips.
const zoom=max(1,round(sqrt(p.width*p.height/(1024*768))));
const factor=office?1/zoom:min(density,3840/max(p.width,p.height)),width=round(p.width*factor),height=round(p.height*factor);
if(office&&stage&&a.directWebGL&&!a.pausedRedraw){
 const t=performance.now(),interval=1000/30;
 if(t<v.nextPaint&&v.sheet.width===width&&v.sheet.height===height)return;
 v.nextPaint=v.nextPaint>t-interval?v.nextPaint+interval:t+interval;
}else v.nextPaint=0;
if(v.sheet.width!==width||v.sheet.height!==height){v.sheet.width=width;v.sheet.height=height;}
g.setTransform(width/W,0,0,height/H,0,0);
function block(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
function line(x,y,x1,y1,col=grid,weight=1){
 g.strokeStyle=col;g.lineWidth=weight;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
}
function arc(x,y,r,col,w=1,l=0,h=TAU){
 g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(x,y,max(.01,r),l,h);g.stroke();
}
function dot(x,y,r,col){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=col;g.fill();}
// Canvas has no portable monochrome font switch. Rasterize shaped runs
// at the final pixel size, snap the baseline and keep only one bit of coverage.
// The small cache is shared by scales, labels and the readout on every plate.
function type95(text,x,y,size,col,align,mw,weight,face){
 const sx=width/W,sy=height/H,px=max(height>=515&&width>=820?11:9,round(size*sy)),limit=round(mw*sx);
 const font=(weight>=600?'bold ':'')+px+'px '+face;
 const cache=v.glyphs??=new Map(),key=[text,font,g.direction,col,limit].join('\n');
 let mask=cache.get(key);
 if(!mask){
  const scratch=v.scratch??=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  scratch.font=font;scratch.direction=g.direction;
  const span=Math.max(1,Math.ceil(Math.min(limit,scratch.measureText(text).width)));
  const margin=Math.ceil(px*.25),w=span+2*margin,h=px*2;
  if(scratch.canvas.width<w)scratch.canvas.width=Math.max(1024,w);
  if(scratch.canvas.height<h)scratch.canvas.height=h;
  scratch.clearRect(0,0,w,h);
  scratch.font=font;scratch.direction=g.direction;scratch.textBaseline='middle';scratch.textAlign='left';
  scratch.fillStyle=col;scratch.fillText(text,margin,px,span);
  const pixels=scratch.getImageData(0,0,w,h),data=pixels.data;
  const threshold=px<11?70:px<13?89:115;
  for(let i=3;i<data.length;i+=4)data[i]=data[i]>=threshold?255:0;
  mask=document.createElement('canvas');mask.width=w;mask.height=h;
  mask.getContext('2d').putImageData(pixels,0,0);
  mask.advance=span;
  if(cache.size>=320)cache.delete(cache.keys().next().value);
 }else cache.delete(key);
 cache.set(key,mask);
 const offset=align==='right'?mask.advance:align==='center'?mask.advance/2:0;
 g.save();g.resetTransform();
 g.drawImage(mask,round(x*sx-offset)-(mask.width-mask.advance)/2,round(y*sy)-px);
 g.restore();
}
function tag(txt,x,y,size=font,col=dim,alignment='left',maxWidth=Infinity,bold=500,face='monospace'){
 // Use native shaping for connected scripts, but keep signs, units and
 // frequency axes in physical order even on an RTL page.
 const arabic=rtl&&/[\u0621-\u064a\u0670-\u06d3]/u.test(txt);
 g.direction=arabic?'rtl':'ltr';
 if(arabic){
  // Keep a mixed measurement such as “≥ −75 dB” or “1.25 / 16 s”
  // together. An RTL run alone can reverse the operands and the inequality.
  txt=txt.replace(/[^\u0621-\u065f\u0670-\u06d3·]+/gu,run=>/[A-Za-z\p{Number}]/u.test(run)
   ?run.replace(/[^ /].*[^ /]|[^ /]/u,'\u2066$&\u2069'):run);
 }
 if(comic)face=comicFace;
 else if(arabic||lang==='hi'||lang==='zh-CN')face='system-ui, sans-serif';
 else if(office)face=legacyFace;
 if(office)return type95(txt,x,y,size,col,alignment,maxWidth,bold,face);
 g.textAlign=alignment;g.textBaseline='middle';g.font=bold+' '+size+'px '+face;g.fillStyle=col;
 if(Number.isFinite(maxWidth))g.fillText(txt,x,y,max(1,maxWidth));else g.fillText(txt,x,y);
}
function caption(txt,x,y,size=font,col=iv,align='left',mw=Infinity){tag(txt,x,y,size,col,align,mw,600,'Space, sans-serif');}
function plus(x,y,col){line(x-5,y,x+5,y,col,1.5);line(x,y-5,x,y+5,col,1.5);}
function stroke(path,color,weight=1){g.strokeStyle=color;g.lineWidth=weight;g.stroke(path);}
function mapColor(k){
 const colors=colorStops;
 const t=clamp(k)*3.99999,i=floor(t);
 return 'rgb('+colors[i].map((n,j)=>round(mix(n,colors[i+1][j],t-i))).join(',')+')';
}
v.palette=palette;v.comic=comic;
if(v.inkId!==inkId){
 v.inkId=inkId;v.ramp=Array.from({length:256},(_,i)=>mapColor(i/255));
 const rgb=v.ramp.map(color=>color.match(/\d+/g).map(Number));
 v.colors=new Uint32Array(Uint8ClampedArray.from(rgb.flatMap(channels=>[...channels,255])).buffer);
 if(v.strip?.canvas)v.strip=null;
 if(v.rec){
  const {pixels,levels,tile,image}=v.rec;
  for(let i=0;i<pixels.length;i++)if(pixels[i])pixels[i]=v.colors[levels[i]];
  tile.getContext('2d').putImageData(image,0,0);
 }
}
const tint=t=>v.ramp[round(255*clamp(t))],level=d=>tint((d+90)/90);
const prob=u=>Math.log1p(500*u)/Math.log1p(500);
function keybar(title,labels,colors,positions=null,classes=[]){
 const x=pad,w=bar-pad,y=ribbon;
 const lw=min(w*(port?.42:.46),Math.max(140,title.length*small*.64));
 tag(title,x,y,small,dim,'left',lw-10);
 const a=x+lw+8,width=w-lw-15,items=80;
 if(office)bevel95(a-3,y-10,width+6,19,true,null);
 for(let i=0;i<items;i++)block(a+width*i/items,y-7,width/items-(office?0:.7),13,colors(i/(items-1)));
 for(const j of classes){
  const tx=a+width*(j-.5)/30;
  line(tx,y-21,tx,y-9,amber,2.5);dot(tx,y-21,3,amber);
 }
 labels.forEach((label,i)=>{
  // On narrow worksheets the unit at both ends is enough. Keep every tick
  // at its calibrated position, even when labels would otherwise touch.
  const last=labels.length-1;
  const text=office&&port&&i>0&&i<last?label.replace(/%$/,''):label;
  tag(text,a+width*(positions?.[i]??i/last),y+21,small,iv,i===0?'left':i===last?'right':'center');
 });
}
function tickFreq(){return [20,50,100,250,500,1000,2000,5000,10000,20000].filter(f=>f<=e[K]&&(!port||f!==50&&f!==500&&f!==5000));}
function axes(xlabel,ylabel,xTicks,yTicks){
 if(office)block(X,Y,B,D,'#dedede');
 for(const [t,l] of yTicks){
  const y=F-D*t;line(X,y,R,y);tag(l,X-12,y,small,dim,'right',62);
 }
 for(const [t,l] of xTicks){
  const x=X+B*t;line(x,Y,x,F);tag(l,x,F+24,small,dim,'center',75);
 }
 line(X,F,R,F,steel);line(X,Y,X,F,steel);
 tag(ylabel,X,Y-25,small,iv,'left',B*.60);
 tag(xlabel,R,Y-25,small,dim,'right',B*.395);
}
const timeTicks=()=>Array.from({length:5},(_,i)=>[i/4,fmt((i/4-1)*span,0)]);
const freqTicks=()=>tickFreq().map(f=>[mapHz(f),hz(f)]);
// A workbook window surrounds the same plots. Draw recessed fields and
// raised controls on the pixel grid, independent of the measurement scale.
const chrome95='#c0c0c0',navy95='#000080',ink95='#000000',light95='#ffffff';
function bevel95(x,y,w,h,inset=false,fill=chrome95){
 const sx=width/W,sy=height/H;
 const x0=round(x*sx),y0=round(y*sy),x1=round((x+w)*sx),y1=round((y+h)*sy);
 const edge=max(1,round(sx*1.35));
 g.save();g.resetTransform();
 let l=x0,t=y0,r=x1,b=y1;
 const border=(lit,shade)=>{
  block(l,t,r-l,edge,lit);block(l,t+edge,edge,b-t-edge,lit);
  block(l+edge,b-edge,r-l-edge,edge,shade);block(r-edge,t+edge,edge,b-t-edge*2,shade);
  l+=edge;t+=edge;r-=edge;b-=edge;
 };
 if(inset){border('#808080',light95);border(ink95,'#dfdfdf');}
 else{border('#dfdfdf',ink95);border(light95,'#808080');}
 if(fill)block(l,t,r-l,b-t,fill);
 g.restore();
}
function command95(id,x,y,w,h,label,pressed,fn){
 bevel95(x,y,w,h,pressed,pressed?'#dfdfdf':chrome95);
 tag(label,x+w/2+(pressed?1:0),y+h/2+(pressed?1:0),min(small*1.04,h*.65),ink95,'center',w-16,600);
 action(id,x,y,w,h,fn);
}
function workbook95(plate,status,warning,summary){
 const l=pad-24,r=W-pad+24,w=r-l;
 const head=port?top-65:top-33,end=foot+(port?45:29);
 const paneY=Y-(port?55:short?49:51),paneEnd=port?auxY-20:foot-21;
 const hh=min(port?57:44,(paneY-head-13)*.51);
 const h=paneY-head-hh-13,fields=head+hh+6;
 // Title bar, original three-series document glyph and measurement status.
 bevel95(l-7,head-7,w+14,end-head+14);
 block(l,head,w,hh,navy95);
 const u=hh/20,iy=head+3*u,ix=l+5*u;
 block(ix+u,iy+u,14*u,14*u,ink95);block(ix,iy,14*u,14*u,light95);
 block(ix+u,iy+12*u,12*u,u,ink95);
 for(const [i,height,color] of [[0,6,navy95],[1,10,'#990033'],[2,8,'#ffcc00']]){
  block(ix+(2+4*i)*u,iy+(12-height)*u,3*u,height*u,color);
 }
 const sourceW=min(w*.35,max(146,status.length*small*.69+22));
 const text=tr(titles[plate]),brand=tr('Antese');
 const name=plate===1?text:brand+'  –  '+text;
 tag(name,ix+19*u,head+hh/2,min(hh*.66,font*1.5),light95,'left',w-29*u-sourceW,700);
 tag(status,r-7*u,head+hh/2,min(hh*.53,small),warning?'#ffff66':light95,'right',sourceW,600);
 // Sheet number, question in the formula field and the live Rhythm lock.
 const numW=port?72:66,fxW=port?54:46,modeW=min(w*.2,max(114,small*7.2));
 bevel95(l,fields,numW,h,true,light95);
 tag(indexText(plate),l+numW/2,fields+h/2,min(h*.64,font),iv,'center',numW-8,700);
 tag('ƒx',l+numW+fxW/2,fields+h/2,min(h*.77,font*1.22),iv,'center',fxW-6,700);
 const qx=l+numW+fxW,qw=w-numW-fxW-modeW-7;
 bevel95(qx,fields,qw,h,true,light95);
 tag(tr(questions[plate]),rtl?qx+qw-11:qx+11,fields+h/2,min(h*.62,font*1.05),iv,rtl?'right':'left',qw-22);
 if(!model)command95('lock',r-modeW,fields,modeW,h,tr(v.locked?'Fixado':'Rhythm'),!!v.locked,()=>v.locked=!v.locked);
 else{
  bevel95(r-modeW,fields,modeW,h,true,'#dfdfdf');
  tag(tr('Fixo'),r-modeW*.5,fields+h/2,min(h*.6,small),dim,'center',modeW-12,600);
 }
 // Two chart objects on a common worksheet. The plot geometry and all hit
 // areas stay in chart coordinates, even while the flower is unfolding.
 const split=(bar+auxX)/2;
 bevel95(l,paneY,(port?r:split-5)-l,paneEnd-paneY,true,light95);
 if(port)bevel95(l,auxY-12,w,foot-auxY-37,true,light95);
 else bevel95(split+5,paneY,r-split-5,paneEnd-paneY,true,light95);
 const controlsW=port?w*.51:min(370,w*.31),bw=(controlsW-5)/2,bt=port?foot-5:foot-14,bh=port?46:39;
 const textW=w-controlsW-7,stamp='t = '+fmt(now,2)+' s',timeW=port?w*.235:textW*.226;
 const stat=(x,y,w,h,label,col=iv)=>{
  bevel95(x,y,w,h,true,'#d4d4d4');
  tag(label,x+w/2,y+h/2,min(h*.68,small),col,'center',w-14);
 };
 if(port){
  stat(l,foot-44,w-timeW-5,35,summary,missed?red:iv);
  stat(r-timeW,foot-44,timeW,35,stamp,v.held?red:iv);
  sessionLink(l,bt,textW,bh);
 }else{
  stat(l,bt,textW*.48-5,bh,summary,missed?red:iv);
  sessionLink(l+textW*.48,bt,textW*.52-timeW-5,bh);
  stat(l+textW-timeW,bt,timeW,bh,stamp,v.held?red:iv);
 }
 if(!miniature){
  if(N)command95('hold',r-controlsW,bt,bw,bh,tr(v.held?'P  RETOMAR':'P  CONGELAR'),!!v.held,freeze);
  command95('info',r-bw,bt,bw,bh,tr('U  MÉTODO'),!!v.info,()=>v.info=!v.info);
 }
}
function sessionLink(x,y,w,h){
 const open=()=>{v.sessionOpen=true;v.info=false;v.confirmUntil=0;v.hover=null;};
 const label=tr('Σ  ESTATÍSTICAS');
 if(office)command95('session',x,y,w,h,label,false,open);
 else{
  tag(label,x+w/2,y+h/2,small,mint,'center',w-6,600);
  action('session',x,y-12,w,h+24,open);
 }
}
function sessionRows(d){
 return [
  ['Tempo analisado',d.seconds,'s',2,'Soma das durações de PCM válido, inclusive silêncio.'],
  ['Amplitude máxima',d.peak,'',3,'Maior módulo de uma amostra, em qualquer canal. 1 = escala plena.'],
  ['Pico digital',d.peakDb,'dBFS',1,'Amplitude máxima em dBFS. Não estima picos entre amostras.'],
  ['Nível RMS',d.rmsDb,'dB re 1',1,'Média quadrática no tempo e entre canais, em dB relativos a 1 RMS.'],
  ['Fator de crista',d.crest,'dB',1,'Razão entre o pico digital e o nível RMS da sessão.'],
  ['Picos de nível',d.events,'',0,'Conta ao atingir −6 dBFS. Rearma abaixo de −12 dBFS. Usa o maior módulo entre canais.'],
  ['Tempo em escala plena',d.fullScale,'s',3,'Tempo com pelo menos um canal em módulo ≥ 1. Não comprova distorção.'],
  ['Janelas FFT',d.windows,'',0,'Janelas mono válidas de 4096 amostras, passo de 512. Estéreo usa (L + R) / 2.'],
  ['Picos espectrais',d.peaks,'',0,'Soma dos picos por janela, piso −75 dB e destaque ≥ 9 dB. Um tom sustentado pode contar várias vezes.'],
  ['Centroide espectral',d.centroid,'Hz',0,'Frequência média ponderada pela energia e pelo tempo, entre 20 Hz e o menor de 20 kHz e Nyquist.'],
  ['Pulsos observados',d.pulses,'',0,'Viradas de fase com confiança suficiente no ritmo estimado. Pode haver pulsos não detectados.'],
  ['Tempo estéreo',d.stereo,'s',2,'Duração com dois canais disponíveis.'],
  ['Tempo estéreo classificado',d.classified,'s',2,'Blocos completos de 50 ms. Intervalos incompletos são descartados a cada interrupção.'],
  ['Predomínio L',d.left,'%',1,'Fração do tempo classificado com L mais de 1 dB acima de R em RMS.'],
  ['Equilíbrio',d.equal,'%',1,'Fração com diferença de até 1 dB, inclusive silêncio nos dois canais.'],
  ['Predomínio R',d.right,'%',1,'Fração do tempo classificado com R mais de 1 dB acima de L em RMS.'],
  ['Energia L',d.energyL,'%',1,'Parcela da energia estéreo integrada. Sem valor se ambos os canais forem silenciosos.'],
  ['Energia R',d.energyR,'%',1,'Parcela da energia estéreo integrada. Sem valor se ambos os canais forem silenciosos.'],
  ['Pico L',d.peakL,'',3,'Maior módulo de amostra do canal durante o tempo estéreo.'],
  ['Pico R',d.peakR,'',3,'Maior módulo de amostra do canal durante o tempo estéreo.'],
  ['Ataques estimados',d.attacks,'',0,'Fluxo espectral mono positivo. Hann de 1024, passo 256, limiar adaptativo e intervalo mínimo de 60 ms.'],
  ['Ataques por segundo',d.attackRate,'s⁻¹',1,'Contagem de ataques dividida pelo tempo analisado, inclusive silêncio.']
 ];
}
function exportReport(){
 const data=v.input.session.read();
 const rows=[['Medida','Valor','Unidade','Como interpretar'].map(key=>tr(key))];
 for(const [key,value,unit,,note] of sessionRows(data)){
  rows.push([tr(key),value===-Infinity?'−∞':value,unit,tr(note)]);
 }
 registers.forEach((label,i)=>{
  const name=tr(label)+'  '+groupRange(i);
  rows.push([name,data.groups[i],'%',tr('Fração da energia espectral mono da sessão por grupo. Limites em Hz, até Nyquist.')]);
  rows.push([name,data.byGroup[i],tr('Ataques'),tr('Grupo com maior aumento espectral no ataque. Cada ataque conta uma vez.')]);
 });
 rows.push([tr('Antese'),null,null,tr('Desde a abertura ou o último reset. Pausas e lacunas não contam. Repetições contam de novo.')]);
 const url=URL.createObjectURL(new Blob([window.anteseXls(rows)],{type:'application/vnd.ms-excel'}));
 const link=document.createElement('a');link.download='Antese-'+new Date().toISOString().replace(/[:.]/g,'-')+'.xls';
 link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function sessionReport(){
 const d=v.input.session?.read()??{},rows=sessionRows(d);
 const x=pad,y=top-(port?56:29),w=W-2*pad,bottom=foot+(port?42:26);
 const titleH=port?59:46,buttons=port?64:47;
 const base=bottom-buttons,info=base-(port?116:79);
 const start=y+titleH+(port?119:57),h=info-start-10;
 const now=performance.now(),pending=v.confirmUntil>now;
 const close=()=>{v.sessionOpen=false;v.confirmUntil=0;v.hover=null;};
 const decide=()=>{
  if(v.confirmUntil>performance.now()){
   v.input.resetSession();v.confirmUntil=0;v.notice=performance.now()+1800;v.metric=null;
  }else v.confirmUntil=performance.now()+5000;
 };
 const button=(id,l,t,w,h,label,down,fn)=>{
  if(office)command95(id,l,t,w,h,label,down,fn);
  else{
   block(l,t,w,h,down?mint:trackFill);
   tag(label,l+w/2,t+h/2,small,down?black:iv,'center',w-14,600);
   action(id,l,t,w,h,fn);
  }
 };
 if(office){
  bevel95(x-14,y-12,w+28,bottom-y+24);
  block(x,y,w,titleH,navy95);
 }else line(x,y+titleH,x+w,y+titleH,mint,2);
 caption('Σ   '+tr('Estatísticas da sessão'),x+14,y+titleH/2,font*1.35,office?light95:iv,'left',w*.65);
 tag(fmt(d.seconds,2)+' s',x+w-14,y+titleH/2,font*1.12,office?light95:mint,'right',w*.30,700);
 const scope=tr('Desde a abertura ou o último reset. Pausas e lacunas não contam. Repetições contam de novo.');
 const mode=v.held?'Medição em curso mesmo com o gráfico congelado.':signalStatus().flag||v.input.label;
 if(port){
  const words=lang==='zh-CN'?[...scope]:scope.split(/(?<=\s)/);
  const half=round(words.length/2);
  for(const [i,text] of [words.slice(0,half),words.slice(half)].entries())
   tag(text.join('').trim(),x+6,y+titleH+23+i*33,small,dim,'left',w-12);
 }else tag(scope,x+6,y+titleH+26,small,dim,'left',w*.705);
 tag(tr(mode),x+w-6,y+titleH+(port?91:26),small,mint,'right',port?w-12:w*.27,600);
 const buttonGap=8,num=v.sessionOpen?4:3,wb=(w-(num-1)*buttonGap)/num;
 const at=i=>x+i*(wb+buttonGap);
 button('groups',at(0),base,wb,buttons,tr(v.groups?'Tempo e dinâmica':'Grupos de frequência'),!!v.groups,()=>{
  v.groups=!v.groups;v.metric=null;v.hover=null;v.confirmUntil=0;
 });
 button('reset',at(1),base,wb,buttons,tr(pending?'Confirmar reset':'Zerar'),pending,decide);
 button('export',at(2),base,wb,buttons,tr('Exportar .xls'),false,()=>{v.confirmUntil=0;exportReport();});
 if(v.sessionOpen)button('close-session',at(3),base,wb,buttons,tr('Fechar'),false,close);
 const focus=v.hover?.metric??v.metric;
 const row=(i,l,t,b,rh)=>{
  const [key,n,u,places]=rows[i],hi=i===focus;
  const precise=n>0&&n<10**(-places)?'< '+fmt(10**(-places),places):fmt(n,places);
  const value=n==null?'—':(u==='%'?percent(n/100):places===0&&!u?grouped.format(n):precise+(u?' '+u:''));
  if(hi)block(l,t,b,rh,office?navy95:mint);
  else{
   if(u==='%'&&n!=null)block(l,t,b*.57*(n/100),rh,office?'#d6d6f4':trackFill);
   line(l,t+rh,l+b,t+rh,grid);
   if(office)line(l+b*.57,t,l+b*.57,t+rh,grid);
  }
  const sz=min(font,rh*.71),fg=hi?(office?light95:black):iv;
  tag(tr(key),l+12,t+rh*.5,sz,fg,'left',b*.57-22);
  tag(value,l+b-12,t+rh*.5,sz,hi?fg:n==null?steel:mint,'right',b*.43-22,600);
  action('metric'+i,l,t,b,rh,()=>v.metric=v.metric===i?null:i,()=>({metric:i}));
 };
 const panel=(label,l,t,b,h)=>{
  if(office)bevel95(l-4,t-4,b+8,h+8,true,light95);
  block(l,t,b,h,office?light95:surface);
  const hh=min(port?48:36,h*.13);
  block(l,t,b,hh,office?'#d4d4d4':trackFill);
  tag(tr(label),l+12,t+hh/2,min(hh*.74,font),iv,'left',b-24,700);
  return hh;
 };
 let note;
 if(v.groups){
  const head=panel('Qual região da mix concentra mais ataques?',x,start,w,h);
  const rh=(h-head)/8,tw=w*.32,cw=(w-tw)/2;
  const center=start+head+rh*.5;
  for(const [dx,size,key] of [[0,tw,'Frequência'],[tw,cw,'Energia'],[tw+cw,cw,'Ataques estimados']]){
   tag(tr(key)+(dx===tw?'  /  %':''),x+dx+10,center,min(rh*.56,font),iv,'left',size-20,600);
  }
  const limit=max(1,...(d.byGroup??[]));
  registers.forEach((label,i)=>{
   const t=start+head+(i+1)*rh,cy=t+rh/2;
   const hi=i===focus;
   line(x,t,x+w,t,grid);
   if(hi)block(x,t,tw,rh,office?navy95:mint);
   const fg=hi?(office?light95:black):iv;
   tag(tr(label),x+10,cy-rh*.17,min(rh*.41,font),fg,'left',tw-16,600);
   tag(groupRange(i),x+10,cy+rh*.21,min(rh*.36,small),hi?fg:dim,'left',tw-16);
   for(let j=0;j<2;j++){
    const n=j?d.byGroup?.[i]:d.groups?.[i],l=x+tw+j*cw;
    line(l,t,l,t+rh,grid);
    const b=cw*(port?.48:.58);
    block(l+9,cy-rh*.16,b,rh*.32,trackFill);
    if(n!=null)block(l+9,cy-rh*.16,b*n/(j?limit:100),rh*.32,j?red:mint);
    tag(n==null?'—':j?grouped.format(n):percent(n/100),l+cw-8,cy,min(font,rh*.58),iv,'right',cw-b-24);
   }
   action('register'+i,x,t,w,rh,()=>v.metric=v.metric===i?null:i,()=>({metric:i}));
  });
  note=tr('Fração da energia espectral mono da sessão por grupo. Limites em Hz, até Nyquist.')+' '+tr('Grupo com maior aumento espectral no ataque. Cada ataque conta uma vez.');
 }else{
  const a=[0,1,2,3,4,5,6],spectral=[20,21,10,8,9,7],b=[11,12,13,14,15,16,17,18,19];
  const wide=short&&W/H>1.65,gap=port?18:25,ww=port?w:wide?(w-2*gap)/3:(w-gap)*.5;
  const table=(label,ids,l,t,h)=>{
   const hh=panel(label,l,t,ww,h),rh=(h-hh)/ids.length;
   ids.forEach((i,j)=>row(i,l,t+hh+j*rh,ww,rh));
  };
  const ha=port?(h-gap)*.58:h;
  table('Tempo e dinâmica',wide?a:a.concat(spectral),x,start,ha);
  if(wide)table('Espectro e ritmo',spectral,x+ww+gap,start,h);
  table('Imagem estéreo',b,port?x:x+(ww+gap)*(wide?2:1),port?start+ha+gap:start,port?h-ha-gap:h);
  note=tr(rows[focus]?.[4]??'Toque ou passe o mouse sobre uma medida para ver o método.');
 }
 if(v.notice>now)note=tr('Contagem reiniciada');
 if(office)bevel95(x,info+5,w,base-info-12,true,'#ffffe1');
 const room=w-36,sz=min(small,(base-info-20)/2.45);
 g.font='500 '+sz+'px '+(comic?comicFace:office?legacyFace:'monospace');
 const tokens=lang==='zh-CN'?[...note]:note.split(/(?<=\s)/);
 let first='',second='';
 for(const token of tokens){
  if(second||g.measureText(first+token).width>room)second+=token;
  else first+=token;
 }
 const sy=(base+info)/2;
 const label=(text,y)=>tag(text,rtl?x+w-17:x+17,y,sz,iv,rtl?'right':'left',room);
 label(first.trim(),sy-(second?sz*.65:0));
 if(second)label(second.trim(),sy+sz*.65);
}
function signalStatus(){
 const stateLabel=!current?(missed?'LACUNA · PCM':''):!last.fullPower?'SILÊNCIO · PCM':!last.total?'FORA DA BANDA':last.total<1e-9?'TOTAL < −90 dB':'';
 const source=view.label??v.input.label;
 const flag=source==='CAPTURA PAUSADA'||source==='PCM PAUSADO'||source==='AGUARDANDO PCM'?'':stateLabel;
 return {flag,source};
}
function header(){
 const hi=port?font*1.43:36;
 const plate=v.turn&&v.clock-v.turn.start<foldSeconds*.5?v.turn.from:scene;
 const name=tr(titles[plate]).toLocaleUpperCase(lang),num=indexText(plate);
 const tx=W-pad,sy=port?top-44:top-8;
 const {flag,source}=signalStatus();
 const txt=fmt(duration,2)+' / '+fmt(span,0)+' s   ·   '+tr('{n} janelas',{n:fmt(N,0)})+
  (missed?'   ·   '+tr('{n} ausentes',{n:fmt(missed,0)}):'');
 if(office)return workbook95(plate,tr(flag||source),!!flag,txt);
 const numberX=pad;
 const shift=numberX+(port?107:93);
 tag(num+'  /',numberX,top,hi*.72,red);
 caption(name,shift,top,hi,iv,'left',bar-shift-8);
 tag(tr(questions[plate]),shift,top+hi*.92,font,dim,'left',bar-shift-15);
 tag(tr(flag||source),tx,sy,small,flag?amber:mint,'right',port?W*.46:auxW);
 const mode=tr('Antese').toLocaleUpperCase(lang)+'  /  '+tr(model?'Fixo':v.locked?'Fixado':'Rhythm').toLocaleUpperCase(lang);
 if(!port)tag(mode,tx,sy+30,small,dim,'right',auxW);
 else tag(mode,pad,sy,small,dim,'left',W*.44);
 if(!model)action('lock',port?pad:auxX,port?sy-22:sy+4,port?W*.43:auxW,52,()=>v.locked=!v.locked);
 line(pad,top+hi*1.58,W-pad,top+hi*1.58,grid);
 block(pad,top+hi*1.58-1,51,3,red);
 tag(txt,pad,port?foot-30:foot,small,missed?amber:dim,'left',port?W-2*pad-206:W*.34);
 if(miniature)return;
 const freezeText=tr(v.held?'P  RETOMAR':'P  CONGELAR');
 const dx=W-pad,link=port?180:min(196,W*.168),bt=port?foot+14:foot;
 if(N)tag(freezeText,dx-link,bt,small,v.held?amber:iv,'right',link);
 tag(tr('U  MÉTODO'),dx,bt,small,v.info?mint:dim,'right',link-20);
 action('info',dx-link+5,bt-35,link,70,()=>v.info=!v.info);
 if(N)action('hold',dx-link*2-5,bt-35,link+8,70,freeze);
 sessionLink(port?pad:W*.407,bt-19,port?W-2*pad-2*link-30:W*.195,38);
 tag('t = '+fmt(now,2)+' s',dx,port?foot-30:foot+29,small,v.held||v.turn?amber:dim,'right',port?197:link);
}
function method(){
 const x=pad,y=office?Y-(port?55:short?49:51):top+(port?font*1.43:36)*1.58,w=W-pad*2,h=foot-y-(port?52:24);
 if(office)bevel95(x-24,y,w+48,h,true,'#ffffed');
 else{block(x,y,w,h,surface);line(x,y,x+w,y,mint,2);}
 const heading=tr('ANÁLISE  /  {source}',{source:tr(view.label??v.input.label)});
 const guide=[
  '', 'Linhas  /  seleção     Pontos  /  nível atual','Linhas  /  seleção     Pontos  /  nível atual',
  'Cada coluna usa a potência média antes de converter para dB','Cada pixel guarda o pico mais forte no intervalo',
  'Um voto por janela ativa  ·  vence o bin de maior potência',
  'Centroide em Hz  ·  média das frequências ponderada pela potência',
  'Raio em dB  ·  os traços distinguem voltas anteriores',
  'Cosseno entre perfis de potência  ·  blocos completos de 100 ms',
  'Tempo e dinâmica',
  'Participação por coluna  ·  soma da banda dividida pela soma total',
  'Energia relativa  ·  potência acumulada em todas as janelas válidas',
  'Só contamos cruzamentos observados com fase confiável. A contagem pode cair pela metade ou dobrar.',
  'A cor mostra a parcela da potência analisada em cada coluna.',
  'As durações somam saltos de janelas válidas. Lacunas interrompem a sequência.',
  'Senoides de pico unitário por dois períodos. A fase parte do início da janela.'
 ];
 const hasBand=scene<=4||scene===7||scene===14;
 const lines=N?[
  heading, tr(subjects[scene]),tr(comments[scene]),
  tr('Mono digital antes do ganho visual  ·  {rate} Hz',{rate:fmt(fs,0)}),
  tr('Hann periódica  ·  {samples} amostras  ·  salto {hop}',{samples:grouped.format(4096),hop:fmt(512,0)}),
  tr('Passo de frequência {hz} Hz  ·  janela {ms} ms',{hz:fmt(fs/4096,3),ms:fmt(4096000/fs,2)}),
  scene===15?tr('Frequência central')+'   fₖ = k × fₛ / N   ·   '+fmt(e[0],0)+'–'+fmt(e[K],0)+' Hz':
   tr('Bandas de {lo} a {hi} Hz  ·  soma de potências por centro de bin',{lo:fmt(e[0],0),hi:fmt(e[K],0)}),
  scene===15?tr('Potência por bin em dB re 1². A fase só é definida com amplitude acima de zero.'):
   tr('Nível por banda em dB re 1 RMS  ·  10 log₁₀ da potência digital'),
  tr('Centros de {start} a {end} s  ·  {missed} janelas ausentes',{start:frameTime(frames[0].t),end:frameTime(last.t),missed:fmt(missed,0)}),
  tr('Silêncio é PCM válido  ·  janelas com lacunas ficam de fora'),
  tr(guide[scene]),
  scene===12&&tr('Fluxo espectral mono positivo. Hann de 1024, passo 256, limiar adaptativo e intervalo mínimo de 60 ms.'),
  scene===12&&tr('BPM pela mediana dos intervalos consecutivos. A variação é o desvio absoluto mediano.'),
  scene===13&&chromaRange(),
  scene===13&&tr('A escala de cor segue a raiz quadrada da proporção. Sem potência, a coluna fica vazia.'),
  scene===14&&tr('A cor indica a proporção das janelas válidas que atingiram o limiar em cada coluna.'),
  scene===15&&tr('A nota indica o centro do bin em temperamento igual, com Lá4 = 440 Hz. Um pico pode ser um harmônico.'),
  scene===15&&tr('Maior potência por pixel. A ampliação separa os bins.'),
  scene===15&&tr('Amplitude de pico da componente com janela, sem correção de ganho.'),
  scene===15&&tr('Toque ou arraste no espectro. Use [ e ] para percorrer os bins.'),
  scene===14&&tr('Limiar')+'  ≥ '+fmt(cutoff,0)+' dB',
  tr(port?'Toque ou arraste para escolher uma classe':'Passe para explorar · clique para fixar · arraste para ajustar'),
  (scene<=3||scene===13)&&tr('As teclas , e . mudam a classe selecionada.'),
  scene<=3&&tr('Classes de 3 dB  ·  extremos < −90 e ≥ 0 incluídos'),
  (scene===4||scene===7)&&tr('Picos ≥ −75 dB por bin  ·  proeminência mínima de 9 dB'),
  scene<=2&&tr('Ocupação por janela válida  ·  janelas sobrepostas'),
  scene===3&&tr('Pontos  /  até dois máximos locais das classes internas da banda'),
  scene===4&&tr('Proeminência  /  vales em até 3 bins de cada lado'),
  (scene===4||scene===10)&&tr('Toque no tempo para ler uma janela  ·  repita para liberar'),
  scene===5&&tr('Limiar total  {db} dB',{db:fmt(cutoff,0)})+'  ·  '+tr('Empate → menor Hz'),
  scene===8&&tr('Toque na matriz para comparar dois instantes'),
  scene===10&&tr('Energia relativa  ·  potência acumulada em todas as janelas válidas'),
  tr(hasBand?'[  ]  banda anterior / seguinte     P  congelar     U  fechar':'P  congelar     U  fechar'),
  !model?tr('Y  fixar ou soltar a cena de Rhythm'):hasBand&&scene!==7&&tr('Toque numa banda para inspecionar.')
 ].filter(Boolean):[heading,tr('Aguardando uma janela completa de PCM mono.'),tr('U  fechar')];
 // Solve the line breaks at the actual type size. A short landscape
 // display has room for two columns without shrinking every inscription.
 const two=w>h*2.5&&lines.length>7,cols=two?2:1,cw=w/cols,room=cw-44;
 const mid=Math.ceil(lines.length/2),columns=two?[lines.slice(0,mid),lines.slice(mid)]:[lines];
 if(two)line(x+cw,y+22,x+cw,y+h-22,grid);
 const face=comic?comicFace:rtl||lang==='hi'||lang==='zh-CN'?'system-ui, sans-serif':office?legacyFace:'monospace';
 let size=font*1.13,rows,units;
 for(let pass=0;pass<8;pass++){
  g.font='500 '+size+'px '+face;
  rows=columns.map(column=>column.map(text=>{
   if(g.measureText(text).width<=room*1.13)return [text];
   const parts=text.split(/\s+·\s+|\s{4,}/);
   if(parts.length>1)return parts;
   const words=text.split(' ');
   let at=1;
   for(let j=1;j<words.length;j++)if(words.slice(0,j).join(' ').length<=text.length*.55)at=j;
   return words.length>1?[words.slice(0,at).join(' '),words.slice(at).join(' ')]:[text];
  }));
  units=max(...rows.map(column=>column.reduce((n,row)=>n+row.length+.16,0)));
  if(size*units*1.31<=h-32||pass===7)break;
  size*=.93;
 }
 const gap=min(size*1.8,(h-32)/units);
 rows.forEach((column,c)=>{
  let cy=y+16+gap/2;
  const tx=rtl?x+w-c*cw-22:x+c*cw+22;
  column.forEach((row,j)=>{
   const i=c*mid+j;
   for(const t of row){
    tag(t,tx,cy,min(size,gap*.76),i===0?mint:i>10?amber:iv,rtl?'right':'left',room);
    cy+=gap;
   }
   cy+=gap*.16;
  });
 });
 actions.unshift({id:'close',x,y,w,h,fn:()=>v.info=false});
}

// The main pane and its inspection rail share an address in frequency, even
// as the plate unfolds. No display smoothing is fed into a measurement.
function rail(title,primary,annotation,accent=mint){
 const x=auxX,y=auxY,w=auxW,h=auxH;
 const wide=port,fw=wide?w*.46:w,compact=port&&h<=211;
 if(office){
  const topY=port?y-4:y-22;
  bevel95(x-10,topY,fw+20,port?34:y+31-topY);
  tag(title,x+1,(topY+y+31)/2,small,iv,'left',fw-1,700);
  if(port)line(x+w*.48,y,x+w*.48,y+h-8,grid);
  else line(x,y+131,x+w,y+131,grid);
 }else{
  if(!port)line(x-33,y-7,x-33,y+h,grid);else line(x,y-12,x+w,y-12,grid);
  tag(title,x,y+13,small,red,'left',fw);
 }
 const large=port?font*(office&&compact?1.53:1.8):44;
 caption(primary,x,y+(compact?49:64),min(large,fw/(max(1,primary.length)*.45)),accent,'left',fw);
 tag(annotation,x,y+(compact?83:108),small,dim,'left',fw);
 return wide?{x:x+w*.5,y:y+9,w:w*.5,h:h-16}:{x,y:y+155,w,h:h-155};
}
// Only mark populated local maxima. End bins are unbounded, so they have
// no meaningful centre on the continuous level key.
function levelModes(){
 const c=view.counts[band],modes=[];
 for(let j=1;j<=30;j++)if(c[j]>c[j-1]&&c[j]>=c[j+1])modes.push(j);
 return modes.sort((i,j)=>c[j]-c[i]).slice(0,2);
}
function bandName(b){return region(b)+'  ·  '+fmt(e[b])+' – '+fmt(e[b+1])+' Hz';}
function classTip(b,j){
 const count=view.counts[b][j];
 return {b,j,head:bandName(b)+'   ·   '+binText(j)+' dB',
  value:percent(count/N)+'   ·   '+tr('{n} janelas',{n:fmt(count,0)})};
}
function frameAt(x,w=B){
 const t=center-floor(clamp(1-(x-X)/w)*span/hop)*512;
 const i=N-1-(last.center-t)/512;
 return frames[i]?.center===t?frames[i]:missed?frames.find(f=>f.center===t):null;
}
function tooltip(){
 // Re-read against the live plot for the actual values and labels, even
 // when the pointer is stationary or the language changes on pause.
 const z=v.drag?actions.find(z=>z.id===v.drag.id):hit(actions,mx,my);
 const tip=z?.inspect?.(...bounded(z,mx,my));
 if(!tip)return;
 if(tip.locator){
  const [x,y]=tip.locator;
  g.save();g.setLineDash([5,6]);
  line(x,Y,x,F,black,3.4);line(x,Y,x,F,iv,1.25);
  g.restore();
  arc(x,y,6.4,black,4.2);arc(x,y,6.4,iv,1.8);
 }
 const w=min(bar-pad,port?W*.84:small*33),step=small*1.38;
 const lines=[],note=tip.note??tr(comments[scene]);
 g.font='500 '+small+'px '+(comic?comicFace:'system-ui, sans-serif');
 let run='';
 for(const token of lang==='zh-CN'?[...note]:note.split(/(?<=\s)/)){
  if(run&&g.measureText(run+token).width>w-38){lines.push(run.trim());run='';}
  run+=token;
 }
 if(run)lines.push(run.trim());
 const hint=v.drag?tr('Arraste para ajustar'):tr('Clique para fixar')+'  ·  '+tr('Arraste para ajustar');
 const h=step*(3+lines.length)+42;
 const x=clamp(mx+w+34>bar?mx-w-24:mx+24,pad,bar-w);
 const y=clamp(my-h-32<top+48?my+34:my-h-32,top,foot-h-15);
 if(office){
  block(x+5,y+5,w,h,'#00000077');block(x,y,w,h,'#ffffdf');
  g.lineWidth=1.4;g.strokeStyle=ink95;g.strokeRect(x,y,w,h);
 }else{
  block(x,y,w,h,surface);g.lineWidth=1.4;g.strokeStyle=steel;g.strokeRect(x,y,w,h);
  block(x,y,4,h,mint);
 }
 const tx=rtl?x+w-16:x+18,align=rtl?'right':'left';
 tag(tip.head,tx,y+step,small,iv,align,w-36,600);
 tag(tip.value,tx,y+step*2,font,mint,align,w-36,600);
 line(x+17,y+step*2+18,x+w-17,y+step*2+18,grid);
 lines.forEach((l,i)=>tag(l,tx,y+step*(3+i)+14,small,dim,align,w-36,500,'system-ui, sans-serif'));
 tag(hint,tx,y+h-19,small*.9,amber,align,w-36,500,'system-ui, sans-serif');
}
function histogramSide(){
 if(v.stats?.last!==last||v.stats.first!==frames[0]||v.stats.band!==band||v.stats.cutoff!==cutoff){
  // Only sort the occupied class(es) containing the median ranks.
  const ranks=[floor((N-1)/2),floor(N/2)];
  const buckets=ranks.map(rank=>{
   let j=0;
   while(rank>=view.counts[band][j])rank-=view.counts[band][j++];
   return {j,rank};
  });
  let above=0;
  const low=[],high=buckets[0].j===buckets[1].j?low:[];
  for(const f of frames){
   const value=f.db[band],j=AnteseAnalysis.levelClass(value);
   if(value>=cutoff)above++;
   if(j===buckets[0].j)low.push(value);
   else if(j===buckets[1].j)high.push(value);
  }
  low.sort((a,b)=>a-b);if(high!==low)high.sort((a,b)=>a-b);
  v.stats={first:frames[0],last,band,cutoff,over:above/N,median:(low[buckets[0].rank]+high[buckets[1].rank])/2};
 }
 const {over,median}=v.stats;
 const {x,y,w,h}=rail(region(band)+'  ·  '+tr('BANDA {n}',{n:indexText(band+1)}),railLabel,tr('MEDIANA  {db} dB',{db:fmt(median)}),iv);
 const picked=selectedClass??view.counts[band].indexOf(max(...view.counts[band]));
 const pickedText=binText(picked);
 const cap=1;
 const lx=x+57,hh=h-(port?58:102),ty=y+15,ww=w-63;
 tag(tr('0%   JANELAS'),lx,ty-12,small,dim,'left',ww*.65);
 tag(fmt(100*cap,0)+'%',lx+ww,ty-12,small,iv,'right',ww*.34);
 const tyOf=j=>ty+hh*(1-j/32);
 for(let j=0;j<=31;j++){
  const m=tyOf(j+.5),ph=hh/32;
  block(lx,m-ph*.38,ww,ph*.76,trackFill);
  block(lx,m-ph*.38,ww*view.counts[band][j]/N/cap,ph*.76,tint(prob(view.counts[band][j]/N)));
 }
 for(const j of [1,11,21,31])tag(fmt((j-31)*3,0),lx-10,tyOf(j),small,dim,'right');
 const classAt=y=>clamp(floor(32*(1-(y-ty)/hh)),0,31);
 action('level',lx,ty,ww,hh,(_,y,drag)=>{
  const j=classAt(y);
  v.readClass=!drag&&v.readClass===j?null:j;
 },(_,y)=>classTip(bandOf(v.bandHz),classAt(y)));
 if(scene===3)for(const j of levelModes())dot(lx+ww+1,tyOf(j+.5),3.6,amber);
 if(selectedClass!=null){
  const cy=tyOf(selectedClass+.5);
  g.strokeStyle=amber;g.lineWidth=1.4;g.strokeRect(lx,cy-hh/64,ww,hh/32);
 }
 const d=current?last.db[band]:NaN,yy=tyOf(clamp(31+d/3,.5,31.5));
 if(current){line(lx-3,yy,lx+ww,yy,iv,1.5);dot(lx-3,yy,3,iv);}
 const th=tyOf(31+cutoff/3);
 line(lx,th,lx+ww,th,red,1.4);
 line(x,ty+hh+24,x+17,ty+hh+24,red,2);
 tag('≥ '+fmt(cutoff,0)+' dB   '+percent(over),x+25,ty+hh+24,small,red,'left',w-25);
 if(!port)tag(pickedText+' dB  ·  '+percent(view.counts[band][picked]/N),x,ty+hh+56,small,mint,'left',w);
 const tx=port?auxX:x,my=port?auxY+(auxH>211?155:117):y+h-6;
 if(current)arc(tx+6,my,5,iv,1.8);
 tag(tr('AGORA  {db} dB',{db:fmt(d)}),tx+23,my,small,iv,'left',(port?auxW*.47:w)-23);
 if(port)tag(pickedText+' dB  ·  '+percent(view.counts[band][picked]/N),tx,my+(auxH>211?38:34),small,mint,'left',auxW*.47);
}
function persistence(){
 const k=v.turn?clamp((v.clock-v.turn.start)/foldSeconds):1,blend=k*k*(3-2*k);
 const open=scene===2?blend:1-blend;
 const curl=max(.00001,1-open),angle=5*PI/6*curl;
 const base=.66-.05*open,depth=.68+open*(B<D?1.53:1.11);
 const bottom=base*(1-cos(angle))/curl+abs(cos(angle))*depth*.5;
 const outer=(base/curl+depth*.5)*sin(min(PI*.5,angle));
 const sx=B/(2*outer),sy=D/(bottom+depth*.5),sc=min(sx,sy);
 const dx=mix(sc,sx,open*open),dy=mix(sc,sy,open*open);
 const at=(u,j)=>{
  const t=angle*(2*u-1),r=(j/32-.5)*depth;
  return [CX+dx*(base/curl+r)*sin(t),CY+dy*(base*(1-cos(t))/curl-r*cos(t)-(bottom-depth*.5)/2)];
 };
 const sig=[B,D,X,Y,fs,open].join('/');
 if(v.geometry?.sig!==sig){
  const paths=[];
  for(let b=0;b<K;b++){
   const u=mapHz(e[b]),z=mapHz(e[b+1]),a=u+min(.0011,(z-u)*.07),end=z-(a-u);
   const count=max(1,Math.ceil((z-u)*42*curl));
   for(let j=0;j<32;j++){
    const path=new Path2D();
    for(let l=0;l<=count;l++)path.lineTo(...at(mix(a,end,l/count),j+.079));
    for(let l=count;l>=0;l--)path.lineTo(...at(mix(a,end,l/count),j+.921));
    path.closePath();paths.push(path);
   }
  }
  v.geometry={sig,paths};
 }
 // On a wide plate a side loupe follows the selected deposit without
 // translating the frequency scale. The overview and legend stay in frame.
 const cache=v.geometry.paths;
 for(let i=0;i<K;i++)for(let j=0;j<32;j++){
  g.fillStyle=tint(prob(view.counts[i][j]/N));g.fill(cache[i*32+j]);
 }
 for(let i=0;i<=100;i++){
  const t=i/100;
  line(...at(t,32.25),...at(t,i%5?32.7:33.12),i%5?grid:steel,i%5?1.2:1.7);
 }
 for(const f of tickFreq()){
  const t=mapHz(f),[x,y]=at(t,32),theta=(2*t-1)*angle;
  // Keep the top ticks clear of the recessed worksheet edge on small screens.
  const labelRadius=mix(31,office?(port?34:short?26:31):port?51:39,open);
  tag(hz(f),x+sin(theta)*labelRadius,y-labelRadius*cos(theta),small,iv,'center');
 }
 const narrow=D<350&&open<.2;
 for(const j of [1,11,21,31]){
  const ring=new Path2D();
  for(let i=0;i<=96;i++)ring.lineTo(...at(i/96,j));
  stroke(ring,paper?steel+'78':'#aecfc74f',.92);
  const [x,y]=at(0,j),m=clamp(open*6);
  const lx=mix(CX,x-31*cos(angle),m),ly=y+m*30*sin(angle);
  const digits=fmt(3*j-93,0);
  if(open<.13){
   const ext=digits.length*small*.32+6;
   if(lx-x>ext+3){line(x,y,lx-ext,y,steel);line(lx+ext,y,2*CX-x,y,steel);}
  }
  if(!narrow||j===1||j===31)tag(digits,lx,ly,small,iv,'center');
 }
 for(let b=0;b<K;b++){
  const lo=mapHz(e[b]),hi=mapHz(e[b+1]),j=clamp(31+last.db[b]/3,.43,31.57);
  const pt=at((lo+hi)/2,j);
  if(current&&last.db[b]>=-90){
   const path=new Path2D(),div=max(2,Math.ceil((hi-lo)*50));
   for(let h=0;h<=div;h++)path.lineTo(...at(mix(lo,hi,.1+.8*h/div),j));
   stroke(path,paper?iv+'c0':'#fff9d6b0',1.3);dot(...pt,2.55,iv);
   if(b===band)arc(...pt,7.5,iv,1.5);
  }
 }
 const lo=mapHz(e[band]),hi=mapHz(e[band+1]);
 for(const u of [lo,hi])line(...at(u,0),...at(u,32.55),red,1.9);
 dot(...at((lo+hi)/2,33),3.6,red);
 if(open<.18&&!narrow){
  const middle=CY+dy*(base/curl-(bottom-depth*.5)/2);
  caption('Hz',CX,middle-14,font,iv,'center');
  tag('dB',CX,middle+14,small,dim,'center');
 }
 // Leave the ends of the moving arc clear as the outer scale sweeps past.
 g.save();g.globalAlpha=clamp(1-min(open,1-open)*11);
 tag(tr('NÍVEL  /  dB'),pad,F+20,small,dim,'left',B*.23);
 tag(D>B*.66||port?'Hz':tr('FREQUÊNCIA  /  Hz'),bar,F+20,small,dim,'right',B*.23);
 g.restore();
 // Invert the same radius and curvature used by at(), including mid-fold.
 const address=(x,y)=>{
  const u=(x-CX)/dx,z=base/curl-(bottom-depth*.5)/2-(y-CY)/dy,t=atan2(u,z);
  const b=bandOf(fromHz(clamp(.5+.5*t/angle)));
  const j=floor(32*((Math.hypot(u,z)-base/curl)/depth+.5));
  return {b,j:clamp(j,0,31),inside:abs(t)<=angle&&j>=0&&j<32};
 };
 if(selectedClass!=null)stroke(cache[band*32+selectedClass],amber,2.5);
 action('band',X-15,Y-20,B+30,D+40,(x,y,drag)=>{
  const {b,j,inside}=address(x,y);select(b);if(inside||drag)v.readClass=j;
 },(x,y)=>{
  const {b,j,inside}=address(x,y);return inside||v.drag?classTip(b,j):null;
 });
 if(!port&&open<.04&&B>D*1.52&&D>=310){
  const cx=mapHz(v.bandHz)<.5?R:X;
  const sign=cx===R?-1:1;
  const cw=min(153,(B-D)*.30),lh=cw*1.42;
  const tx=cx+(sign<0?-cw+14:-24),ty=CY-lh*.5;
  const mode=selectedClass??view.counts[band].indexOf(max(...view.counts[band]));
  const low=clamp(mode-3,0,25),high=low+7;
  const focus=at((lo+hi)/2,mode+.5);
  const mag=calm?1:.5-.5*cos(TAU*clamp((v.age%11-1)/7));
  const inset=clamp((B-D-322)/44)*(1-open/.04);
  if(inset>0){
   g.save();g.globalAlpha=inset;
   const mh=lh/7,glass=g.createLinearGradient(tx,ty,tx+cw,ty+lh);
   glass.addColorStop(0,paper?grid:'#1b3535');glass.addColorStop(.32,paper?black:'#0b191e');glass.addColorStop(1,paper?black:'#071014');
   block(tx,ty,cw,lh,glass);
   for(let i=0;i<7;i++){
    const j=low+i,pct=view.counts[band][j]/N,py=ty+mh*(6.5-i);
    const xx=tx+cw*.055,ww=cw*.41;
    block(xx,py-mh*.39,ww,mh*.78,tint(prob(pct)));
    line(xx,py-mh*.39,xx+ww,py-mh*.39,paper?steel+'40':'#baefdf40',1.1);
    tag(percent(pct).slice(0,-1),tx+cw*.96,py,small,iv,'right',cw*.45);
   }
   // A grazing highlight moves across the electrode gaps only.
   for(let j=0;j<7;j++){
    const yy=ty+mh*j;
    line(tx+5,yy,tx+cw*.46,yy,paper?grid:'rgba(135,219,197,'+(.10+.3*mag)+')');
   }
   tag(tr('CORTE  /  %'),tx,ty-36,small,mint,'left',cw);
   tag((high===32?binText(31):fmt((high-31)*3,0))+' dB',tx,ty-8,small*.85,steel,'left',cw);
   tag((low===0?binText(0):fmt((low-31)*3,0))+' dB',tx,ty+lh+16,small*.85,steel,'left',cw);
   const ym=ty+mh*(6.5-mode+low);
   line(tx,ym,tx+cw*.05,ym,red,2);
   arc(...focus,6,red,1.6);
   g.restore();
  }
 }
 const stops=[0,.01,.05,.2,1];
 keybar(tr('JANELAS POR CLASSE DE 3 dB'),stops.map((t,i)=>fmt(t*100,0)+(i===0||i===4?'%':'')),tint,stops.map(prob));
 histogramSide();
 // A detail shot travels along one measured radius. Both optical layers
 // use the same frozen point of interest while the live data keeps moving.
 if(scene===1&&!v.hover&&!v.drag&&v.readClass==null&&!calm&&!v.turn&&!model&&!port&&!miniature&&auxH>=390&&last.total>1e-10){
  const age=v.age%12;
  if(age>=2.2&&age<6.8){
   const u=(age-2.2)/4.6,travel=sin(PI*u)**2;
   // Lock the macro to one class throughout the shot. Only its count changes.
   if(!v.focus||v.focus.band!==band||v.focus.take!==floor(v.age/12)){
    const counts=view.counts[band];
    v.focus={band,take:floor(v.age/12),j:counts.indexOf(max(...counts))};
   }
   const mode=selectedClass??v.focus.j,[sx,sy]=at((lo+hi)/2,mode+.5);
   const x=auxX,y=auxY+142,w=auxW,h=auxH-226;
   const magnification=1.6+travel*2.2;
   const dw=w/magnification,dh=h/magnification;
   const xa=clamp(sx-dw*.5,0,W-dw),ya=clamp(sy-dh*.5,0,H-dh);
   const close=clamp(min(u,1-u)*7);
   g.save();
   const cy=y+h*.5;
   g.beginPath();g.rect(x,cy-h*close*.5,w,h*close);g.clip();
   block(x,y,w,h,black);
   g.drawImage(v.sheet,xa*width/W,ya*height/H,dw*width/W,dh*height/H,x,y,w,h);
   // Wire grid is separated from the emitting plane by a small parallax.
   if(!paper)for(let yy=y+u*8;yy<y+h;yy+=8)line(x,yy,x+w,yy,'#0206094a',.8);
   if(!paper)for(let xx=x+u*5;xx<x+w;xx+=6)line(xx,y,xx,y+h,'#bbcfc810',.6);
   block(x,y,w,33,paper?black:'#031010f8');
   tag(tr('DETALHE  ×{zoom}',{zoom:fmt(magnification)}),x+10,y+17,small,iv,'left',w-20);
   block(x,y+h-34,w,34,paper?black:'#031010f8');
   const label=binText(mode);
   tag(label+' dB    '+percent(view.counts[band][mode]/N),x+10,y+h-17,small,mint,'left',w-18);
   g.restore();
   g.save();g.globalAlpha=close;g.strokeStyle=red;g.lineWidth=1.3;
   g.strokeRect(xa,ya,dw,dh);g.strokeRect(x,cy-h*close*.5,w,h*close);g.restore();
  }
 }
}
// Anchor reduction to the sample lattice, not to the moving right edge.
// Reuse finished columns. Only a newly written/expired group changes color.
function timeline(w){
 const pixels=max(1,floor(w*width/W)),slots=span/hop;
 const group=Math.ceil(slots/pixels),n=Math.ceil(slots/group)+1;
 const slot=floor(center/512),end=floor(slot/group),first=end-n+1;
 const cw=w*group/slots,left=X+w-(slot+1-first*group)*cw/group;
 const rows=scene===13?12:scene===3||scene===14?K:scene===4?max(1,round(D*height/H)):0;
 const id=[scene,fs,group,n,rows,scene===14?cutoff:0].join('/');
 if(v.strip?.id!==id){
  const canvas=rows?document.createElement('canvas'):null;
  if(canvas){canvas.width=n;canvas.height=rows;}
  v.strip={id,n,group,canvas,bins:Array.from({length:n},()=>({})),levels:new Uint8Array(rows)};
 }
 const cache=v.strip,ctx=cache.canvas?.getContext('2d');
 const index=k=>(k%n+n)%n;
 const step=512*group;
 if(cache.center!==center||cache.last!==last||cache.first!==frames[0]){
  let i=0;
  for(let k=first;k<=end;k++){
   const col=index(k),bin=cache.bins[col],from=i;
   while(i<N&&frames[i].center<(k+1)*step)i++;
   const count=i-from;
   if(bin.k===k&&bin.count===count&&(!count||bin.first===frames[from]&&bin.last===frames[i-1]))continue;
   bin.k=k;bin.count=count;bin.first=count?frames[from]:null;bin.last=count?frames[i-1]:null;
   if(!count){ctx?.clearRect(col,0,1,rows);continue;}
   if(scene===4){
    // Keep the strongest observed peak in every output row. Canvas
    // minification of a hop-wide texture can discard entire attacks.
    const levels=cache.levels;levels.fill(0);
    const radius=rows>550?1:0;
    for(let j=from;j<i;j++)for(const [freq,d] of frames[j].peaks){
     const row=clamp(floor((1-mapHz(freq))*rows),0,rows-1);
     const value=round(255*clamp((d+90)/90));
     for(let y=max(0,row-radius);y<=min(rows-1,row+radius);y++)levels[y]=max(levels[y],value);
    }
    ctx.clearRect(col,0,1,rows);
    for(let y=0;y<rows;y++)if(levels[y]){
     ctx.fillStyle=v.ramp[levels[y]];ctx.fillRect(col,y,1,1);
    }
   }else{
    const sums=bin.sums??=new Float64Array(rows||3);sums.fill(0);
    for(let j=from;j<i;j++){
     const f=frames[j];
     if(scene===14){
      for(let b=0;b<K;b++)if(f.db[b]>=cutoff)sums[b]++;
     }else{
      const power=scene===13?f.chroma:rows?f.power:f.parts;
      for(let b=0;b<sums.length;b++)sums[b]+=power[b];
     }
    }
    if(scene===13){
     bin.total=sums.reduce((a,b)=>a+b,0);
     if(!bin.total){ctx.clearRect(col,0,1,rows);continue;}
    }
    for(let b=0;b<rows;b++){
     ctx.fillStyle=scene===13?tint(sqrt(sums[b]/bin.total)):scene===14?tint(sums[b]/count):level(db(sums[b]/count));
     ctx.fillRect(col,b,1,1);
    }
   }
  }
  cache.last=last;cache.first=frames[0];cache.center=center;
 }
 const offset=index(first);
 // Same physical pixel boundaries for adjacent intervals, including the
 // seam of the ring. Keep missing centers blank even in a partial group.
 const snap=x=>round(x*width/W)*W/width;
 const xAt=t=>snap(X+w*(t-origin)/span);
 const gaps=[];
 if(missed){
  let edge=frames[0].center;
  for(const f of frames){
   if(f.center>edge)gaps.push([xAt(edge/fs),xAt(f.t)]);
   edge=f.center+512;
  }
  if(edge<=center)gaps.push([xAt(edge/fs),X+w]);
 }
 const begin=max(X,xAt(frames[0].t));
 const mask=()=>{
  for(const [x,x1] of gaps)if(x1>x)block(x,Y,x1-x,D,black);
 };
 return {n,offset,cache,mask,begin,xAt,edge:i=>snap(left+cw*i)};
}
// A time cursor refers to one measured centre, never to an interpolated
// value. Keep its sample address stable as the tape scrolls past it.
function probe(w,cache){
 if(v.cursor!=null&&(v.cursor<frames[0].center||v.cursor>center))v.cursor=null;
 const sample=v.cursor??center;
 const frame=v.cursor==null?(current?last:null):frames.find(f=>f.center===sample);
 const x=X+w*(1-((center-sample)/fs+hop*.5)/span);
 if(v.cursor!=null){
  g.save();g.setLineDash([7,4]);line(x,Y,x,F,black,4);line(x,Y,x,F,iv,1.7);g.restore();
  dot(x,Y-4,4,iv);
 }
 const read=(x,y,drag=false,preview=false)=>{
  const lag=floor(clamp(1-(x-X)/w)*span/hop);
  let t=center-lag*512,peakHz=null;
  if(t<frames[0].center){if(!preview)v.cursor=null;return;}
  // In the dot plot, select the contributing maximum, not a different
  // hop from the same reduced column. Ties prefer the earlier centre.
  if(scene===4&&(!missed||frames.some(f=>f.center===t))){
   const group=cache.group*512,from=floor(t/group)*group;
   const rows=cache.canvas.height,radius=rows>550?1:0;
   const row=clamp(floor((y-Y)/D*rows),0,rows-1),target=bandOf(fromHz(1-(y-Y)/D));
   let strongest=-Infinity,best=null,onRow=false;
   for(const f of frames){
    if(f.center<from)continue;
    if(f.center>=from+group)break;
    for(const [freq,d] of f.peaks){
     const hit=abs(clamp(floor((1-mapHz(freq))*rows),0,rows-1)-row)<=radius;
     if(!hit&&(onRow||bandOf(freq)!==target))continue;
     if((hit&&!onRow)||d>strongest){
      strongest=d;best=f.center;peakHz=freq;onRow=hit;
     }
    }
   }
   if(best!=null){t=best;if(!preview)select(bandOf(peakHz));}
  }
  if(preview)return {t,peakHz,frame:frames.find(f=>f.center===t)};
  const rowKey=scene===4?bandOf(v.bandHz):null;
  const repeat=!drag&&v.cursor!=null&&v.cursorBand===rowKey&&v.cursorHz===peakHz&&abs(v.cursor-t)*w/(span*fs)<max(6,8/unit);
  v.cursorBand=repeat?null:rowKey;
  v.cursor=repeat?null:t;v.cursorHz=repeat?null:peakHz;
 };
 return {frame,x,read,time:'t₁ = '+frameTime(sample/fs)+' s'};
}
function series(){
 const peaks=scene===4,prof=peaks?0:min(B*.18,155),w=B-prof;
 const cy=f=>F-D*mapHz(f);
 const {n,offset,cache,mask,begin,edge}=timeline(w);
 block(X,Y,w,D,paper?black:'#071417');
 g.save();g.imageSmoothingEnabled=false;
 g.beginPath();g.rect(begin,Y,max(0,X+w-begin),D);g.clip();
 const strip=(row,count,y,h)=>{
  const seam=edge(n-offset);
  g.drawImage(cache.canvas,offset,row,n-offset,count,edge(0),y,seam-edge(0),h);
  if(offset)g.drawImage(cache.canvas,0,row,offset,count,seam,y,edge(n)-seam,h);
 };
 if(peaks)strip(0,cache.canvas.height,Y,D);
 else for(let b=0;b<K;b++){
  const y=cy(e[b+1]),h=cy(e[b])-y;
  strip(b,1,y,max(.3,h-.75));
 }
 mask();g.restore();
 if(!peaks){
  for(let b=0;b<K;b++){
   const y=cy(e[b+1]),h=cy(e[b])-y;
   block(X+w+10,y,prof-10,h-.7,paper?grid:'#0d2224');
   if(current)block(X+w+10,y,(prof-10)*clamp((last.db[b]+90)/90),h-.7,b===band?red:mint);
  }
  tag(fmt(-90,0)+' → '+fmt(0,0)+' dB',R,Y-26,small,iv,'right',prof);
 }
 for(const [t,label] of timeTicks()){
  const x=X+w*t;line(x,Y,x,F,paper?steel+'52':'#a7c4c048');tag(label,x,F+24,small,dim,'center');
 }
 for(const f of tickFreq()){
  const y=cy(f);line(X,y,X+w,y,paper?steel+'42':'#b0d2cd30');tag(hz(f),X-9,y,small,dim,'right');
 }
 tag(tr('Hz  /  TEMPO (s)'),X,Y-26,small,iv);
 // Carry both red boundaries of the unfolded column into the time view.
 // A centre line here would erase a sustained tone in the peaks display.
 const topEdge=cy(e[band+1]),bottomEdge=cy(e[band]),sy=(topEdge+bottomEdge)/2;
 for(const y of [topEdge,bottomEdge]){
  if((bottomEdge-topEdge)*height/H>=4)line(X,y,X+w,y,red+'a8',1.2);
  line(X-3,y,X+11,y,red,2.2);line(X+w-11,y,X+w+4,y,red,2.2);
 }
 dot(X-5,sy,3.7,red);
 if(!peaks&&current&&last.db[band]>=-90){
  const x=X+w+10+(prof-10)*clamp((last.db[band]+90)/90);
  arc(x,sy,5,iv,1.6);
 }
 const cursor=peaks?probe(w,cache):null;
 const row=y=>bandOf(fromHz(1-(y-Y)/D));
 action('band',X,Y,B,D,(x,y,drag)=>{select(row(y));cursor?.read(x,y,drag);},(x,y)=>{
  const point=cursor?.read(x,y,false,true),f=peaks?point?.frame:frameAt(x,w);
  const b=point?.peakHz?bandOf(point.peakHz):row(y);
  const peak=f?.peaks.find(p=>p[0]===point?.peakHz);
  const label=peak?registerName(peak[0])+'  ·  '+fmt(peak[0],0)+' Hz':bandName(b);
  if(f&&!peaks&&x<X+w){
   const k=floor(f.center/(cache.group*512)),bin=cache.bins[(k%n+n)%n];
   const time=frameTime(bin.first.t)+(bin.count>1?' – '+frameTime(bin.last.t):'')+' s';
   return {b,head:label,value:fmt(db(bin.sums[b]/bin.count))+' dB  ·  '+time,locator:[x,cy(sqrt(e[b]*e[b+1]))]};
  }
  const value=f&&(!peaks||peak)?fmt(peak?peak[1]:f.db[b])+' dB   ·   t = '+frameTime(f.t)+' s':tr('Sem observações');
  return {b,head:label,value,locator:peak?[X+w*(f.t+hop*.5-origin)/span,cy(peak[0])]:null};
 });
 keybar(peaks?tr('NÍVEL DO BIN  /  dB'):tr('NÍVEL DA BANDA  /  dB'),dbScale(),tint,null,peaks?[]:levelModes());
 if(!peaks){histogramSide();return;}
 const f=cursor.frame,count=f?.peaks.length;
 tag(cursor.time,R,Y-26,small,iv,'right',B*.42);
 const r=rail(tr('DETECÇÃO LOCAL'),tr(count===1?'{n} pico':'{n} picos',{n:f?fmt(count,0):'—'}),tr('≥ −75 dB  /  proem. 9 dB'));
 // The list includes peaks outside the selected band. Separate the
 // red interval from the column labels so it cannot read as a filter.
 tag(railLabel,auxX,auxY+(port?auxH<=211?122:153:138),small,red,'left',port?auxW*.47:auxW);
 tag('Hz',r.x,r.y+9,small,dim);tag(tr('dB / BIN'),r.x+r.w,r.y+9,small,dim,'right',r.w*.60);
 const priority=hz=>v.cursor!=null&&hz===v.cursorHz?2:Number(bandOf(hz)===band);
 const strongest=f?f.peaks.slice().sort((p,q)=>priority(q[0])-priority(p[0])||q[1]-p[1]).slice(0,max(1,floor((r.h-26)/38))):[];
 if(v.cursor!=null&&v.cursorHz!=null)arc(cursor.x,cy(v.cursorHz),7,iv,1.8);
 strongest.forEach(([f,d],i)=>{
  const y=r.y+43+i*38;
  tag(fmt(f,0),r.x,y,font,bandOf(f)===band?red:iv);
  tag(fmt(d),r.x+r.w,y,font,mint,'right');
 });
}
function predominance(){
 const bars=new Uint32Array(40);
 const ix=f=>clamp(floor(mapHz(f)*bars.length),0,bars.length-1);
 let count=0;
 for(const f of frames)if(f.peak&&db(f.total)>=cutoff){bars[ix(f.peak)]++;count++;}
 const cap=1,best=bars.indexOf(max(...bars));
 const ticks=[0,.25,.5,.75,1].map(t=>[t,fmt(t*cap*100,1)]);
 axes(tr('FREQUÊNCIA  /  Hz'),tr('JANELAS ATIVAS  /  %'),freqTicks(),ticks);
 bars.forEach((n,i)=>{
  const h=n/max(1,count)/cap*D;
  const x=X+B*i/bars.length,w=B/bars.length-1;
  block(x,F-h,w,h,office?(i===best?'#993366':'#45459d'):i===best?mint:paper?steel:'#29ae9d');
  if(office&&h>2){g.lineWidth=1;g.strokeStyle=iv;g.strokeRect(x+.5,F-h+.5,w-1,h-1);}
 });
 if(current&&last.peak&&db(last.total)>=cutoff){
  const x=X+B*(ix(last.peak)+.5)/40;
  line(x,Y-4,x,F,red,1.8);dot(x,Y-4,4,red);
 }
 const desc=i=>fmt(fromHz(i/40))+' – '+fmt(fromHz((i+1)/40))+' Hz';
 const index=x=>clamp(floor((x-X)*40/B),0,39);
 action('vote',X,Y,B,D,x=>v.mark=index(x),x=>{
  const i=index(x);
  return {mark:i,head:desc(i),value:count?percent(bars[i]/count)+'  ·  '+tr('{n} janelas',{n:fmt(bars[i],0)}):tr('SEM JANELAS ATIVAS')};
 });
 const chosen=v.hover?.mark??v.mark;
 if(chosen!=null){
  g.lineWidth=1.7;g.strokeStyle=amber;g.strokeRect(X+chosen*B/40,Y,B/40,D);
 }
 const active=chosen??best;
 const r=rail(tr(chosen!=null?'CLASSE SELECIONADA':'MAIOR OCORRÊNCIA'),count?percent(bars[active]/count):'—',count?desc(active):tr('SEM JANELAS ATIVAS'));
 const info=[tr('Limiar total  {db} dB',{db:fmt(cutoff,0)}),
  tr('{n} válidas  /  {excluded} fora',{n:fmt(count,0),excluded:fmt(N-count,0)}),
  tr('1 voto por janela'),tr('Empate → menor Hz'),tr('40 classes em log₂ Hz')];
 info.forEach((l,i)=>tag(l,r.x,r.y+18+i*min(43,r.h/5),small,i<2?iv:dim,'left',r.w));
 if(count)dot(X+B*(best+.5)/40,F-bars[best]/count*D-5,4,mint);
 tag(tr('Linha  /  voto atual     Ponto  /  classe mais frequente'),pad,ribbon,small,iv,'left',bar-pad);
}
function stellar(){
 const cols=84,rows=54,cells=new Uint32Array(rows*cols);
 let n=0;
 const cell=f=>[clamp(floor(mapHz(f.centroid)*cols),0,cols-1),clamp(floor((db(f.total)+90)/90*rows),0,rows-1)];
 for(const f of frames)if(f.centroid!==null){
  const [i,j]=cell(f);cells[i+j*cols]++;n++;
 }
 const density=n=>n>0?.34+.66*Math.log(n)/Math.log(Math.ceil(64/hop)):0;
 const color=n=>tint(density(n));
 axes(tr('CENTROIDE  /  Hz'),tr('NÍVEL TOTAL  /  dB'),freqTicks(),[0,1/3,2/3,1].map(t=>[t,fmt(t*90-90,0)]));
 for(let i=0;i<cells.length;i++)if(cells[i]){
  const x=X+(i%cols+.5)*B/cols,y=F-(floor(i/cols)+.5)*D/rows;
  dot(x,y,.43*min(B/cols,D/rows),color(cells[i]));
 }
 if(current&&last.centroid!==null){
  const [i,j]=cell(last);arc(X+(i+.5)*B/cols,F-(j+.5)*D/rows,9,iv,2);
 }
 const address=(x,y)=>[clamp(floor((x-X)/B*cols),0,cols-1),clamp(floor((F-y)/D*rows),0,rows-1)];
 action('star',X,Y,B,D,(x,y)=>v.mark=address(x,y),(x,y)=>{
  const [i,j]=address(x,y),count=cells[i+j*cols];
  const label=j===0?'< '+fmt(-90+90/rows):j===rows-1?'≥ '+fmt(-90+90*j/rows):fmt(-90+90*j/rows)+' – '+fmt(-90+90*(j+1)/rows);
  return {mark:[i,j],head:fmt(fromHz(i/cols))+' – '+fmt(fromHz((i+1)/cols))+' Hz  ·  '+label+' dB',
   value:tr('{n} janelas',{n:fmt(count,0)})+(n?'   ·   '+percent(count/n):'')};
 });
 const choice=v.hover?.mark??v.mark;
 if(choice){const [i,j]=choice;plus(X+(i+.5)*B/cols,F-(j+.5)*D/rows,amber);}
 const selected=choice&&actions.find(z=>z.id==='star').inspect(X+(choice[0]+.5)*B/cols,F-(choice[1]+.5)*D/rows);
 const r=selected?rail(tr('CÉLULA SELECIONADA'),selected.value,selected.head):
  rail(tr('CENTROIDE DE POTÊNCIA'),current&&last.centroid?fmt(last.centroid,0)+' Hz':'—',tr('NÍVEL  {db} dB',{db:current?fmt(db(last.total)):'—'}));
 const rowsText=[tr('{n} janelas com centroide',{n:fmt(n,0)}),tr('{n} sem potência',{n:fmt(N-n,0)}),
  tr('Malha  84 × 54'),tr('Hz em escala log'),tr('Extremos em ≤ −90 e ≥ 0'),tr('Anel  /  janela atual')];
 rowsText.forEach((l,i)=>tag(l,r.x,r.y+13+i*min(41,r.h/6),small,i===0?iv:dim,'left',r.w));
 const stops=[0,1,10,100,Math.ceil(64/hop)];
 keybar(tr('JANELAS POR CÉLULA'),stops.map(n=>fmt(n,0)),tint,stops.map(density));
}

function revolutions(){
 const beats=view.beats??v.input.beats;
 const locked=opt.cycles===1&&beats.length>=5;
 const length=4,cycle=locked?floor((beats.length-1)/4):floor(now/length);
 const rad=min(B*.415,D*.415),radius=d=>rad*(.19+.81*clamp((d+90)/90));
 const point=(t,r)=>[CX+r*sin(TAU*t),CY-r*cos(TAU*t)];
 for(let d=-90;d<=0;d+=15){
  const r=radius(d);arc(CX,CY,r,d%30===0?(paper?steel+'80':'#37534f'):grid,1.5);
  if(d%30===0)tag(fmt(d,0),CX-r*.72,CY+r*.69,small,dim,'center');
 }
 for(let i=0;i<80;i++){
  const j=i/80;
  line(...point(j,rad+3),...point(j,rad+(i%5?8:14)),i%5?grid:steel,1.5);
  if(!(i%20)){
   line(...point(j,rad*.16),...point(j,rad),grid);
   tag(locked?tr('{n} pulsos',{n:fmt(i/20,0)}):fmt(i/20,0)+' s',...point(j,rad+34),small,iv,'center');
  }
 }
 const hues=[mint,amber,blue,violet];
 const ranges=[],tracePoints=[];
 for(let age=3;age>=0;age--){
  const k=cycle-age;if(k<0)continue;
  const start=locked?beats[4*k]:k*4,end=locked?beats[k*4+4]:(k+1)*4;
  if(start==null)continue;
  const trace=new Path2D();let prev=-1,tail=null;
  for(const f of frames){
   if(f.t<start||f.t>=(end??Infinity))continue;
   let u=(f.t-start)/4;
   if(locked){
    let b=4*k;while(b<4*k+3&&beats[b+1]<=f.t)b++;
    // Only finished beat intervals have a measured duration.
    if(beats[b+1]===undefined)continue;
    u=(b-4*k+(f.t-beats[b])/(beats[b+1]-beats[b]))/4;
   }
   const pt=point(u,radius(f.db[band]));
   if(f.t-prev>hop*1.5)trace.moveTo(...pt);else trace.lineTo(...pt);
   tracePoints.push([pt,f]);tail=pt;prev=f.t;
  }
  if(!tail)continue;
  ranges.push([age,fmt(max(start,frames[0].t),2)+' – '+fmt(prev,2)+' s']);
  g.setLineDash([[],[12,5],[5,4],[2,5]][age]);stroke(trace,hues[age],age?1.9:3);g.setLineDash([]);
  if(!age)dot(...tail,5,iv);
 }
 const nearest=(x,y)=>{
  let best=Infinity,point=null;
  for(const row of tracePoints){
   const [u,z]=row[0],d=(u-x)**2+(z-y)**2;
   if(d<best){best=d;point=row;}
  }
  return point?.[1];
 };
 action('trace',CX-rad,CY-rad,2*rad,2*rad,(x,y)=>v.cyclePoint=nearest(x,y)?.center,(x,y)=>{
  const f=nearest(x,y);
  return f?{sample:f.center,head:bandName(band),value:fmt(f.db[band])+' dB  ·  t = '+frameTime(f.t)+' s'}:null;
 });
 const choice=v.hover?.sample??v.cyclePoint;
 const active=choice!=null&&tracePoints.find(([,f])=>f.center===choice);
 if(active)arc(...active[0],7,iv,2.2);
 tag('dB',CX,CY,font,iv,'center');
 const r=rail(region(band)+'  ·  '+tr('BANDA {n}',{n:indexText(band+1)}),railLabel,active?frameTime(active[1].t)+' s  ·  '+fmt(active[1].db[band])+' dB':locked?tr('4 pulsos estimados'):tr('4 segundos por volta'));
 ranges.reverse().forEach(([i,t],j)=>{
  const y=r.y+18+j*min(49,r.h/4);
  g.setLineDash([[],[12,5],[5,4],[2,5]][i]);line(r.x,y,r.x+46,y,hues[i],3);g.setLineDash([]);
  tag(t,r.x+61,y,small,hues[i],'left',r.w-61);
 });
 tag(locked?tr('FASE ESTIMADA  /  intervalos concluídos'):opt.cycles?tr('SEM FASE ESTÁVEL  /  referência em segundos'):tr('SENTIDO HORÁRIO  /  raio de −90 a 0 dB'),pad,ribbon,small,iv,'left',bar-pad);
 action('cycle',auxX,auxY,auxW,120,(x)=>select(band+(x>auxX+auxW*.5?1:-1)));
}
function recurrence(){
 const n=round(span*10),end=floor((center+512)*10/fs),start=end-n;
 const side=min(D,B),x0=CX-side/2,y0=CY-side/2;
 // A block becomes invalid as soon as its first expected center expires,
 // even if the newest block has not advanced yet. All bounds are samples.
 const firstFull=max(start,floor((frames[0].center-512)*10/fs)+1);
 if(!v.rec||v.rec.end!==end||v.rec.n!==n||v.rec.firstFull!==firstFull){
  if(!v.rec||v.rec.n!==n||v.rec.end>end||v.rec.end<=start){
   const tile=document.createElement('canvas');tile.width=tile.height=n;
   const image=tile.getContext('2d').createImageData(n,n);
   v.rec={n,tile,image,pixels:new Uint32Array(image.data.buffer),levels:new Uint8Array(n*n),vectors:new Map(),end:start};
  }
  const rec=v.rec,{levels,pixels,image,vectors,tile}=rec;
  const shift=end-rec.end;
  const clear=i=>{
   for(const data of [pixels,levels]){
    data.fill(0,i*n,(i+1)*n);
    for(let j=i;j<n*n;j+=n)data[j]=0;
   }
  };
  // Copy the overlapping square as one typed span. Clear the row tails
  // copied across its seams, then write only newly completed pairs.
  if(shift>0&&shift<n){
   for(const data of [pixels,levels]){
    data.copyWithin(0,shift*(n+1));
    for(let row=1;row<=n-shift;row++)data.fill(0,row*n-shift,row*n);
    data.fill(0,(n-shift)*n);
   }
  }
  for(const b of vectors.keys())if(b<firstFull){
   vectors.delete(b);
   if(b>=start)clear(b-start);
  }
  const colors=v.colors;
  const phase=frames[0].center%512;
  const slot=b=>Math.ceil((b*fs-phase*10)/5120);
  let pos=N;
  const from=max(firstFull,rec.end);
  while(pos>0&&frames[pos-1].center*10>=from*fs)pos--;
  for(let b=from;b<end;b++){
   const i=pos;
   while(pos<N&&frames[pos].center*10<(b+1)*fs)pos++;
   if(pos-i!==slot(b+1)-slot(b))continue;
   const vec=new Float64Array(K);
   for(let j=i;j<pos;j++)for(let z=0;z<K;z++)vec[z]+=frames[j].power[z];
   let norm=0;for(const q of vec)norm+=q*q;
   if(!norm)continue;
   const inv=1/sqrt(norm);
   for(let z=0;z<K;z++)vec[z]*=inv;
   vectors.set(b,vec);
   for(const [other,profile] of vectors){
    let similarity=0;
    for(let z=0;z<K;z++)similarity+=vec[z]*profile[z];
    const k=round(clamp(similarity)*255),row=b-start,col=other-start;
    levels[row*n+col]=levels[col*n+row]=k;
    pixels[row*n+col]=pixels[col*n+row]=colors[k];
   }
  }
  tile.getContext('2d').putImageData(image,0,0);
  Object.assign(rec,{end,start,firstFull});
 }
 const {vectors,tile}=v.rec;
 block(x0,y0,side,side,paper?grid:'#12191e');
 g.imageSmoothingEnabled=false;g.drawImage(tile,x0,y0,side,side);g.imageSmoothingEnabled=true;
 const t0=(end-n)*.1;
 for(let j=0;j<=4;j++){
  const t=fmt(t0+span*j/4,1);
  tag(t,x0+side*j/4,y0+side+22,small,dim,'center');
  tag(t,x0-9,y0+side*j/4,small,dim,'right',58);
 }
 tag('t₁ × t₂    /    s',x0,Y-25,small,iv);
 // Suggest a fixed delay, not a beat or a phrase. Compare the most recent
 // two seconds with older profiles at least one second away. Never slide the
 // selected delay to chase high scores, and never override an explicit pair.
 if(!v.selectedPair&&v.pairLag==null&&end-firstFull>=60&&v.pairCheck!==end){
  v.pairCheck=end;
  let best=-1;
  for(let lag=10;lag<=min(floor(n/2),end-firstFull-20);lag++){
   let score=0,count=0;
   for(let k=end-20;k<end;k++){
    const p=vectors.get(k),q=vectors.get(k-lag);if(!p||!q)continue;
    for(let b=0;b<K;b++)score+=p[b]*q[b];
    count++;
   }
   if(count===20&&score>best+1e-8){best=score;v.pairLag=lag;}
  }
 }
 if(v.pairLag>=n)v.pairLag=null;
 if(v.selectedPair?.some(b=>b<start||b>=end))v.selectedPair=null;
 const [m,l]=v.hover?.pair??v.selectedPair??[end-1,end-1-(v.pairLag??10)];
 const p1=vectors.get(m),p2=vectors.get(l);
 const q=p1&&p2?p1.reduce((acc,z,i)=>acc+z*p2[i],0):null;
 const a=x0+side*(m-start+.5)/n,b=y0+side*(l-start+.5)/n;
 line(a,y0,a,y0+side,red,1.6);line(x0,b,x0+side,b,red,1.6);
 arc(a,b,9,black,6);arc(a,b,9,iv,2.5);
 dot(a,y0-3,3.7,red);dot(x0+side+3,b,3.7,red);
 const pairAt=(x,y)=>[start+clamp(floor((x-x0)*n/side),0,n-1),start+clamp(floor((y-y0)*n/side),0,n-1)];
 action('pair',x0,y0,side,side,(x,y)=>v.selectedPair=pairAt(x,y),(x,y)=>{
  const [i,j]=pairAt(x,y),p=vectors.get(i),q=vectors.get(j);
  return {pair:[i,j],head:fmt(i/10)+' s  ×  '+fmt(j/10)+' s',
   value:p&&q?tr('COSSENO  /  100 ms')+'  '+fmt(p.reduce((sum,k,b)=>sum+k*q[b],0),3):tr('Bloco mudo ou incompleto')};
 });
 const r=rail(tr('COSSENO  /  Δ {dt} s',{dt:fmt(abs(m-l)/10)}),q===null?'—':fmt(q,3),fmt(m/10)+' s  ×  '+fmt(l/10)+' s');
 if(p1&&p2){
  const ww=r.w/K;
  for(let j=0;j<K;j++){
   block(r.x+j*ww,r.y+r.h*.4,ww*.79,-p1[j]*r.h*.32,mint);
   block(r.x+j*ww,r.y+r.h*.4+3,ww*.79,p2[j]*r.h*.32,amber);
  }
  tag(tr('t₁ ↑     t₂ ↓     norma L² = 1'),r.x,r.y+r.h*.85,small,dim,'left',r.w);
 }else tag(tr('Bloco mudo ou incompleto'),r.x,r.y+24,small,dim,'left',r.w);
 keybar(tr('COSSENO  /  100 ms'),[fmt(0,0),fmt(.25,2),fmt(.5),fmt(.75,2),fmt(1,0)],tint);
}
function balance(){
 const energy=[0,0,0],hues=office?[navy95,'#993366','#ffcc00']:scene===11?
  (paper?['#225369','#79475b','#c3a370']:['#122b99','#8a2646','#c7a02d']):[mint,amber,paper?blue:'#a193fc'];
 // Keep the same printed hatch in each region and its corresponding swatch.
 if(mono&&!v.printFills){
  v.printFills=['#272727','#777777','#d8d8d8'].map((base,i)=>{
   const tile=document.createElement('canvas');tile.width=tile.height=8;
   const ctx=tile.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,8,8);
   if(i===1){
    ctx.strokeStyle='#535353';ctx.beginPath();ctx.moveTo(-1,1);ctx.lineTo(1,-1);
    ctx.moveTo(-1,9);ctx.lineTo(9,-1);ctx.moveTo(7,9);ctx.lineTo(9,7);ctx.stroke();
   }
   if(i===2){ctx.fillStyle='#929292';ctx.fillRect(3,3,2,2);}
   return g.createPattern(tile,'repeat');
  });
 }
 const fills=mono?v.printFills:hues;
 const reportInk=paper?'#161616':black,reportWhite=paper?'#ffffff':white;
 const ranges=[tr('Graves')+'  '+fmt(e[0],0)+'–'+fmt(250,0)+' Hz',tr('Médios')+'  '+fmt(250,0)+'–'+fmt(2000,0)+' Hz',tr('Agudos')+'  '+fmt(2,0)+'–'+fmt(e[K]/1000,e[K]%1000?1:0)+' kHz'];
 for(const f of frames)for(let i=0;i<3;i++)energy[i]+=f.parts[i]*hop;
 const sum=energy.reduce((a,b)=>a+b,0),values=energy.map(n=>sum?n/sum:0);
 v.shares=values;
 if(scene===11){
  const left=X-23,t=Y-13,w=B+40,h=D+37;
  if(office){
   tag(tr('Planilha 1  —  Distribuição de energia'),left+w*.5,t+14,font*1.22,ink95,'center',w-30,700);
  }else{
   block(left-4,t-4,w+6,h+6,mono?'#777777':'#777b7c');block(left-4,t-4,w+2,h+2,mono?'#f5f5f5':'#f5f6f2');
   block(left,t,w,h,mono?'#e0e0e0':'#c2c4bf');block(left+5,t+4,w-10,43,mono?'#444444':paper?'#254554':'#081675');
   tag(tr('Planilha 1  —  Distribuição de energia'),left+17,t+25,font,reportWhite,'left',w-89,700,'Arial');
   block(left+w-42,t+10,31,30,mono?'#cecece':'#c8cac6');tag('×',left+w-27,t+25,24,reportInk,'center');
  }
  const cx=left+w*.5,cy=t+h*.48,rad=min(h*(office?.323:.295),w*.31);
  const slice=(x,y)=>{
   const u=(atan2(y-cy,x-cx)/TAU+1.25)%1;
   return u<values[0]?0:u<values[0]+values[1]?1:2;
  };
  if(sum)action('slice',cx-rad,cy-rad,2*rad,2*rad,(x,y,drag)=>{
   if(drag||Math.hypot(x-cx,y-cy)<=rad)v.mark=slice(x,y);
  },(x,y)=>{
   if(Math.hypot(x-cx,y-cy)>rad&&!v.drag)return null;
   const mark=slice(x,y);
   return {mark,head:ranges[mark],value:percent(values[mark])+'   ·   '+fmt(duration,2)+' s'};
  });
  let turn=-PI*.5;
  for(let i=0;i<3;i++){
   if(!values[i])continue;
   const end=turn+TAU*values[i],mid=(turn+end)*.5;
   g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,rad,turn,end);g.closePath();
   g.fillStyle=fills[i];g.fill();
   if(office){g.lineWidth=1;g.strokeStyle=ink95;g.stroke();}
   // Narrow slices keep their exact angle and their label in the key.
   // Only print inside the disc if the whole text box fits at this radius.
   const label=percent(values[i]),size=min(font*1.24,rad*.19),x=cx+.59*rad*cos(mid),y=cy+.59*rad*sin(mid);
   const half=min(rad*.35,label.length*size*.31),tangent=half*abs(sin(mid))+size*.55*abs(cos(mid));
   const inward=half*abs(cos(mid))+size*.55*abs(sin(mid));
   if(values[i]>=.5||tangent<(.59*rad-inward)*Math.tan(PI*values[i]))
    tag(label,x,y,size,i===2?reportInk:reportWhite,'center',half*2,700,'Arial');
   if(i===(v.hover?.mark??v.mark))arc(cx,cy,rad+5,reportInk,3,turn,end);
   turn=end;
  }
  if(!sum)caption(tr('Sem energia medida'),cx,cy,font,reportInk,'center');
  for(let i=0;i<3;i++){
   const x=left+18+i*(w-20)/3;
   block(x,t+h-39,17,17,fills[i]);
   tag(ranges[i],x+25,t+h-38,font,reportInk,'left',(w-20)/3-36,600,'Arial');
   tag(sum?percent(values[i]):'—',x+25,t+h-15,small,reportInk,'left',(w-20)/3-36,700,'Arial');
  }
  tag(tr('SOMA DE POTÊNCIAS × Δt  /  TRECHO INTEIRO'),pad,ribbon,small,dim,'left',bar-pad);
 }else{
  const height=D*.72;
  for(let j=0;j<=4;j++){
   const x=X+B*j/4;line(x,Y,x,F,grid);tag(fmt((j/4-1)*span,0),x,F+19,small,dim,'center');
   const y=Y+height*(1-j/4);line(X,y,R,y,grid);tag(fmt(j*25,0)+'%',X-9,y,small,dim,'right');
  }
  tag(tr('POTÊNCIA  /  %'),X,Y-26,small,iv,'left',B*.295);
  tag(tr('TEMPO  /  s'),R,Y-26,small,iv,'right',B*.295);
  const {n,offset,cache,mask,begin,edge}=timeline(B);
  const levelCurve=new Path2D();let prior=null;
  g.save();g.beginPath();g.rect(begin,Y,max(0,R-begin),D+1);g.clip();
  for(let j=0;j<n;j++){
   const bin=cache.bins[(offset+j)%n];
   if(!bin.count)continue;
   const x=max(begin,edge(j)),right=min(R,edge(j+1));
   const parts=bin.sums,total=parts[0]+parts[1]+parts[2];
   if(total>0){
    let y=Y+height;
    for(let i=0;i<3;i++){
     const q=height*parts[i]/total;
     block(x,y-q,right-x,q,fills[i]);y-=q;
    }
   }
   const h=F-.19*D*clamp((db(total/bin.count)+90)/90);
   if(bin.first.center!==prior)levelCurve.moveTo(x,h);else levelCurve.lineTo(x,h);
   levelCurve.lineTo(right,h);
   prior=bin.last.center+512;
  }
  stroke(levelCurve,iv,1.75);
  mask();g.restore();
  tag(fmt(0,0),X-10,F-.19*D,small,dim,'right');tag(fmt(-90,0),X-10,F,small,dim,'right');
  tag(tr('NÍVEL TOTAL  /  dB'),X,Y+height+D*.045,small,dim);
  for(let i=0;i<3;i++){
   block(X+i*B/3,ribbon-7,15,15,fills[i]);
   tag(ranges[i],X+i*B/3+21,ribbon,small,office?iv:hues[i],'left',B/3-31);
  }
 }
 const r=rail(tr('ENERGIA  /  {seconds} s',{seconds:fmt(duration,2)}),sum?percent(max(...values)):'—',sum?ranges[values.indexOf(max(...values))]:tr('SEM TOTAL'));
 if(scene===10){
  const cursor=probe(B,v.strip),f=cursor.frame,rx=r.x+r.w;
  action('time',X,Y,B,D,cursor.read,x=>{
   const f=frameAt(x);
   return {locator:f?[X+B*(f.t+hop*.5-origin)/span,F-.19*D*clamp((db(f.total)+90)/90)]:null,
    head:f?'t = '+frameTime(f.t)+' s  ·  '+fmt(db(f.total))+' dB':tr('Janela selecionada'),
    value:f?.total?f.parts.map(q=>percent(q/f.total)).join('  /  '):tr('Sem observações')};
  });
  tag(cursor.time,CX,Y-26,small,iv,'center',B*.36);
  tag(tr('POTÊNCIA'),r.x+r.w*.72,r.y+9,small,iv,'right',r.w*.29);
  tag(tr('ENERGIA'),rx,r.y+9,small,mint,'right',r.w*.26);
  for(let i=0;i<3;i++){
   const y=r.y+32+(i+.31)*min(83,(r.h-25)/3);
   const q=f?.total?f.parts[i]/f.total:null;
   tag(ranges[i],r.x,y,small,office?iv:hues[i],'left',r.w*.425);
   tag(q==null?'—':percent(q),r.x+r.w*.72,y,font,iv,'right',r.w*.27);
   tag(sum?percent(values[i]):'—',rx,y,font,mint,'right',r.w*.26);
   block(r.x,y+16,r.w,5,grid);block(r.x,y+16,r.w*values[i],5,fills[i]);
   if(q!=null)dot(r.x+r.w*q,y+18,3.5,iv);
  }
  return;
 }
 for(let i=0;i<3;i++){
  const y=r.y+13+i*min(85,r.h/3);
  tag(ranges[i],r.x,y,small,scene===11?iv:hues[i],'left',r.w*.60);
  tag(sum?percent(values[i]):'—',r.x+r.w,y,font,iv,'right',r.w*.37);
  block(r.x,y+18,r.w,7,grid);block(r.x,y+18,r.w*values[i],7,fills[i]);
 }
}

function metrics(r,rows){
 const gap=min(r.h/rows.length,59);
 rows.forEach(([label,value],i)=>{
  const y=r.y+gap*(i+.45);
  const right=clamp((value.length+.3)*font*.64,r.w*.17,r.w*.44);
  tag(tr(label),r.x,y,small,dim,'left',r.w-right-12,500,'system-ui, sans-serif');
  tag(value,r.x+r.w,y,font,iv,'right',right,600);
  if(i+1<rows.length)line(r.x,y+gap*.5,r.x+r.w,y+gap*.5,grid);
  if(office)line(r.x+r.w-right-6,y-gap*.44,r.x+r.w-right-6,y+gap*.5,grid);
 });
}
function beatGrid(){
 const log=view.beatLog??v.input.beatLog??[],links=view.beatLinks??v.input.beatLinks??[];
 const first=log.findIndex(t=>t>=max(frames[0].t,origin));
 const beats=first<0?[]:log.slice(first).filter(t=>t<=now);
 const ibi=beats.map((t,i)=>i&&links[first+i]?(t-beats[i-1])*1000:null);
 const intervals=ibi.filter(d=>d!=null);
 const median=a=>{
  if(!a.length)return NaN;
  a.sort((p,q)=>p-q);return (a[floor((a.length-1)/2)]+a[floor(a.length/2)])*.5;
 };
 const med=median(intervals),mad=intervals.length>1?median(intervals.map(d=>abs(d-med))):NaN;
 const ms=d=>Number.isFinite(d)?fmt(d,0)+' ms':'—';
 const xAt=t=>X+B*(t-origin)/span;
 const low=Y+.64*D,strip=Y+.79*D;
 const cy=d=>low-(low-Y)*clamp((d+90)/90);
 for(const d of [-90,-60,-30,0]){
  const y=cy(d);line(X,y,R,y,grid);tag(fmt(d,0),X-12,y,small,dim,'right');
 }
 for(const [u,label] of timeTicks()){
  const x=X+u*B;line(x,Y,x,F,grid);tag(label,x,F+24,small,dim,'center');
 }
 tag(tr('NÍVEL TOTAL  /  dB'),X,Y-25,small,iv,'left',B*.53);
 tag(tr('TEMPO  /  s'),R,Y-25,small,dim,'right',B*.45);
 const levelPath=new Path2D();
 let prev;
 for(const f of frames){
  const x=xAt(f.t),y=cy(db(f.total));
  if(f.center!==prev)levelPath.moveTo(x,y);else levelPath.lineTo(x,y);
  prev=f.center+512;
 }
 if(v.mark!=null&&v.mark<frames[0].t)v.mark=null;
 const choice=v.hover?.mark??v.mark;
 const ceiling=max(250,Math.ceil(max(0,...intervals)/250)*250);
 line(X,F,R,F,steel);line(X,strip,R,strip,grid);
 tag(tr('Tempo entre pulsos')+'  /  ms',X,(low+strip)/2,small,dim,'left',B*.65);
 if(!intervals.length)tag(tr(beats.length?'Sem intervalo completo':'Sem pulsos confiáveis no trecho'),CX,(strip+F)/2,font,amber,'center',B-20);
 else{
  tag(fmt(ceiling,0),X-10,strip,small,dim,'right',60);tag(fmt(0,0),X-10,F,small,dim,'right');
  g.save();g.setLineDash([5,6]);line(X,F-(F-strip)*med/ceiling,R,F-(F-strip)*med/ceiling,steel);g.restore();
  tag(tr('Intervalo mediano')+'  '+ms(med),R,(low+strip)/2,small,iv,'right',B*.34);
 }
 for(let i=0;i<beats.length;i++){
  const x=xAt(beats[i]),focus=choice===beats[i];
  line(x,Y,x,low,focus?red:steel+'aa',focus?3:1.4);
  dot(x,low,focus?5:3.1,focus?red:amber);
  if(ibi[i]!=null){
   const y=F-(F-strip)*ibi[i]/ceiling;
   line(x,y,x,F,focus?red:steel,2);dot(x,y,focus?5:3.5,focus?red:amber);
  }
 }
 const attacks=(view.attackLog??v.input.attackLog??[]).filter(z=>z.t>=max(origin,frames[0].t)&&z.t<=now);
 for(const attack of attacks){
  const x=xAt(attack.t);
  g.beginPath();g.moveTo(x,Y+11);g.lineTo(x-4,Y+1);g.lineTo(x+4,Y+1);g.closePath();g.fillStyle=red;g.fill();
 }
 stroke(levelPath,mint,2.1);
 if(current)dot(xAt(now),cy(db(last.total)),4.5,iv);
 const nearest=x=>{
  let index=-1,d=Infinity;
  beats.forEach((t,i)=>{const delta=abs(xAt(t)-x);if(delta<d){d=delta;index=i;}});
  return d<max(12,B*.24/span)?index:-1;
 };
 const pick=x=>beats[nearest(x)]??frameAt(x)?.t;
 if(choice!=null&&!beats.includes(choice))line(xAt(choice),Y,xAt(choice),F,red,1.8);
 const onset=(x,y)=>y<=Y+25?attacks.find(z=>abs(xAt(z.t)-x)<6):null;
 action('pulse',X,Y,B,D,(x,y)=>v.mark=onset(x,y)?.t??pick(x),(x,y)=>{
  const peak=onset(x,y);
  if(peak)return {mark:peak.t,head:tr('Ataques estimados')+'  ·  '+fmt(peak.t,2)+' s',value:tr(registers[peak.group])+'  '+groupRange(peak.group),note:tr('Grupo com maior aumento espectral no ataque. Cada ataque conta uma vez.')};
  const i=nearest(x),f=frameAt(x);
  if(i===-1)return {mark:f?.t,head:tr('Nível total'),value:f?'t = '+frameTime(f.t)+' s  ·  '+fmt(db(f.total))+' dB':tr('Sem observações')};
  return {mark:beats[i],head:tr('Pulso estimado')+' '+fmt(i+1,0)+'  ·  '+fmt(beats[i],2)+' s',
   value:ibi[i]?ms(ibi[i])+'  ·  '+fmt(60000/ibi[i],0)+' BPM':tr('Sem intervalo completo')};
 });
 const reference=view.hasPhase??(v.input.phase!=null);
 const value=choice!=null?'t = '+fmt(choice,2)+' s   ·   Δt = '+ms(ibi[beats.indexOf(choice)]):
  !beats.length||!reference?tr('Sem referência de pulso'):!intervals.length?tr('Sem intervalo completo'):tr('Intervalo mediano')+'  '+ms(med);
 const r=rail(tr('PULSOS ESTIMADOS'),intervals.length?fmt(60000/med,0)+' BPM':'—',value);
 metrics(r,[['Ataques no trecho',fmt(attacks.length,0)],['Pulsos no trecho',fmt(beats.length,0)],['Pulsos desde a conexão',fmt(view.beatTotal??v.input.beatTotal??0,0)],
  ['Variação entre pulsos',ms(mad)],['Menor intervalo',ms(intervals[0])],['Maior intervalo',ms(intervals.at(-1))]]);
 tag(tr('GRADE  /  pulsos estimados     CURVA  /  nível total'),pad,ribbon,small,iv,'left',(bar-pad)*.65);
 tag('▼  '+tr('Ataques estimados'),bar,ribbon,small,red,'right',(bar-pad)*.32);
}
function chromaRange(){
 return tr('{lo} – {hi} Hz  ·  12 semitons iguais  ·  Lá4 = 440 Hz',{lo:fmt(view.chromaFloorHz,1),hi:fmt(min(4186,fs/2),0)});
}
function musicalMap(){
 const chroma=scene===13,rows=chroma?12:K;
 const notes=pitchNames;
 const {n,offset,cache,mask,begin,edge}=timeline(B);
 const yAt=i=>F-D*(chroma?i/12:mapHz(e[i]));
 const address=y=>chroma?clamp(floor(12*(F-y)/D),0,11):bandOf(fromHz((F-y)/D));
 const sums=new Float64Array(12);
 if(chroma)for(const bin of cache.bins)if(bin.count)for(let i=0;i<12;i++)sums[i]+=bin.sums[i];
 const total=sums.reduce((a,b)=>a+b,0);
 if(chroma)v.leadingPitch=sums.indexOf(max(...sums));
 const chosen=chroma?v.hover?.pitch??v.pitch??v.leadingPitch:band;
 g.save();g.beginPath();g.rect(begin,Y,max(0,R-begin),D);g.clip();
 g.imageSmoothingEnabled=false;
 const seam=edge(n-offset);
 for(let i=0;i<rows;i++){
  const y=yAt(i+1),h=yAt(i)-y;
  const height=max(.45,h-min(h*.15,chroma?2:.95));
  g.drawImage(cache.canvas,offset,i,n-offset,1,edge(0),y,seam-edge(0),height);
  if(offset)g.drawImage(cache.canvas,0,i,offset,1,seam,y,edge(n)-seam,height);
 }
 mask();g.restore();
 for(const [u,label] of timeTicks()){
  const x=X+B*u;line(x,Y,x,F,steel+'60');tag(label,x,F+24,small,dim,'center');
 }
 if(chroma)for(let i=0;i<12;i++){
  const y=(yAt(i)+yAt(i+1))/2;
  tag(notes[i],X-12,y,min(font,D/14),i===chosen?red:iv,'right');
 }else for(const [u,label] of freqTicks()){
  const y=F-D*u;tag(label,X-12,y,small,dim,'right');line(X,y,R,y,steel+'40');
 }
 tag(tr(chroma?'CLASSE DE ALTURA':'FREQUÊNCIA  /  Hz'),X,Y-25,small,iv,'left',B*.54);
 tag(tr('TEMPO  /  s'),R,Y-25,small,dim,'right',B*.45);
 for(const y of [yAt(chosen),yAt(chosen+1)])line(X,y,R,y,red,1.45);
 dot(X-4,(yAt(chosen)+yAt(chosen+1))/2,3.5,red);
 const pick=(x,y)=>{
  const i=address(y),f=frameAt(x);
  const data=chroma?{pitch:i,head:notes[i]}:{b:i,head:bandName(i)};
  if(!f)return {...data,value:tr('Sem observações')};
  const step=cache.group*512,k=floor(f.center/step),bin=cache.bins[(k%n+n)%n];
  const time=frameTime(bin.first.t)+(bin.count>1?' – '+frameTime(bin.last.t):'')+' s';
  const q=chroma?bin.total?bin.sums[i]/bin.total:null:bin.sums[i]/bin.count;
  return {...data,head:data.head+'   ·   '+time,locator:[x,(yAt(i)+yAt(i+1))*.5],value:q==null?tr('SEM TOTAL'):
   chroma?tr('POTÊNCIA')+'  '+percent(q):percent(q)+'   ·   '+fmt(bin.sums[i],0)+' / '+fmt(bin.count,0)+'   ≥ '+fmt(cutoff,0)+' dB'};
 };
 action(chroma?'pitch':'sustain',X,Y,B,D,(_,y)=>{if(chroma)v.pitch=address(y);else select(address(y));},pick);
 if(chroma){
  const r=rail(tr('CLASSE DE ALTURA')+'   ·   '+fmt(duration,2)+' s',notes[chosen]+'   '+(total?percent(sums[chosen]/total):'—'),
   fmt(view.chromaFloorHz,1)+' – '+fmt(min(4186,fs/2),0)+' Hz  ·  A4 = '+fmt(440,0)+' Hz');
  const step=r.w/12,h=r.h-57;
  for(let i=0;i<12;i++){
   const x=r.x+i*step,q=total?sums[i]/total:0;
   block(x,r.y+24,step*.78,h,trackFill);block(x,r.y+24+h*(1-q),step*.78,h*q,i===chosen?red:mint);
   tag(notes[i],x+step*.4,r.y+r.h-15,min(small,step*.67),i===chosen?red:iv,'center',step*.96);
  }
  for(const q of [.25,.5,.75])line(r.x,r.y+24+h*q,r.x+r.w,r.y+24+h*q,steel+'88',.85);
  tag(fmt(0,0)+'% ↑ '+fmt(100,0)+'%',r.x,r.y+5,small,dim,'left',r.w*.6);
  tag('Δ '+fmt(25,0)+'%',r.x+r.w,r.y+5,small,dim,'right',r.w*.38);
  const index=x=>clamp(floor((x-r.x)/step),0,11);
  action('pitches',r.x,r.y,r.w,r.h,x=>v.pitch=index(x),x=>{
   const pitch=index(x);
   return {pitch,head:notes[pitch]+'   ·   '+fmt(duration,2)+' s',value:total?percent(sums[pitch]/total):tr('SEM TOTAL')};
  });
  const ticks=[0,.05,.25,.5,1];
  keybar(tr('PARCELA DA POTÊNCIA  /  %'),ticks.map(t=>fmt(t*100,0)+'%'),tint,ticks.map(sqrt));
 }else{
  const st=AnteseAnalysis.sustain(frames,band,cutoff,fs);
  const r=rail(region(band)+'  ·  '+tr('BANDA {n}',{n:indexText(band+1)}),railLabel,tr('Limiar')+'  ≥ '+fmt(cutoff,0)+' dB');
  metrics(r,[['Tempo ativo',frameTime(st.total)+' s'],['Maior sequência',frameTime(st.longest)+' s'],
   ['Sequência atual',current?frameTime(st.current)+' s':'—'],['Trechos ativos',fmt(st.runs,0)],['Ocupação',percent(st.total/duration)]]);
  keybar(tr('Ocupação')+'  ≥ '+fmt(cutoff,0)+' dB',[0,25,50,75,100].map(t=>fmt(t,0)+'%'),tint);
 }
}

// Glass is a separate optical pass. Diffusion lives in unlit regions. It never
// feeds back into the plate, shifts labels or changes the exposure of data marks.
// The overview is a peak-preserving reduction. The loupe and all waveform
// readouts use the individual DFT bins, before pooling into octave bands.
function openFFT(){
 const {powers,components}=view;
 const df=fs/4096,a0=Math.ceil(20/df),a1=Math.floor(min(20000,fs/2)/df);
 if(!current||!powers||!components||a1<a0){
  caption(tr('Sem observações'),CX,CY,font,iv,'center');
  return;
 }
 const peak=clamp(round(v.bandHz/df),a0,a1);
 const chosen=clamp(v.hover?.bin??peak,a0,a1);
 const sx=k=>X+B*mapHz(k*df),bins=Array(7).fill(null);
 const columns=max(1,round(B*width/W)),maxima=new Uint16Array(columns);
 for(let k=a0;k<=a1;k++){
  const i=AnteseAnalysis.register(k*df),c=clamp(floor(columns*mapHz(k*df)),0,columns-1);
  if(bins[i]==null||powers[k]>powers[bins[i]])bins[i]=k;
  if(!maxima[c]||powers[k]>powers[maxima[c]])maxima[c]=k;
 }
 const group=AnteseAnalysis.register(chosen*df),edge=AnteseAnalysis.registers;
 const fg=office?navy95:mint;
 const sy=Y+D*.49,low=Y+D*.755,zoomY=sy+D*.123;
 const px=width/W;
 const dbAt=q=>sy-(sy-Y)*clamp((db(q)+90)/90);
 const limit=f=>X+B*mapHz(clamp(f,e[0],e[K]));
 const amplitude=k=>Math.hypot(components[2*k],components[2*k+1]);
 const phase=k=>Math.atan2(components[2*k+1],components[2*k]);
 const wave=(k,x,y,w,h,color)=>{
  line(x,y,x+w,y,grid);
  if(!amplitude(k))return;
  const off=phase(k),n=max(60,round(w*px)),path=new Path2D();
  for(let j=0;j<=n;j++){
   const q=y-h*cos(off+TAU*2*j/n);
   if(!j)path.moveTo(x,q);else path.lineTo(x+w*j/n,q);
  }
  stroke(path,color,office?max(1.55,1/px):2);
 };
 const dbLabel=k=>fmt(db(powers[k]),1)+' dB';
 const pitch=(k,detail=true)=>{
  const semitone=69+12*log2(k*df/440),nearest=round(semitone),cents=round(100*(semitone-nearest));
  const name=pitchNames[nearest%12]+fmt(floor(nearest/12)-1,0);
  return detail?name+' '+(cents>0?'+':'')+fmt(cents,0)+' ¢':name;
 };
 const info=k=>({bin:k,head:registerName(k*df)+'  ·  k = '+fmt(k,0)+'  ·  '+pitch(k),
  value:fmt(k*df,2)+' Hz  ·  '+dbLabel(k),note:tr('O bin selecionado mostra uma componente do sinal com janela Hann. Um tom pode ocupar vários bins.')});
 const choose=k=>{v.bandHz=k*df;v.automatic=v.autoBand=false;v.readClass=null;};
 tag(tr('Potência por bin')+'  /  dB',port?pad:X,Y-25,font,iv,'left',port?B*.57:B*.441,600);
 tag('Δf = '+fmt(df,3)+' Hz   ·   N = '+fmt(4096,0),port?bar:R,Y-25,small,dim,'right',B*.53);
 for(let i=0;i<7;i++){
  const l=limit(edge[i]),r=limit(edge[i+1]);
  if(l>=r)continue;
  if(i===group||i%2===1){
   g.save();g.globalAlpha=i===group?.115:.045;block(l,Y,r-l,sy-Y,i===group?red:iv);g.restore();
  }
  line(l,Y,l,sy,grid);
 }
 for(const d of [-90,-60,-30,0]){
  const cy=sy-(sy-Y)*(d+90)/90;
  line(X,cy,R,cy,grid);tag((d===-90?'≤ ':d===0?'≥ ':'')+fmt(d,0),X-10,cy,small,dim,'right',60);
 }
 for(let j=0;j<columns;j++)if(maxima[j]){
  const y=dbAt(powers[maxima[j]]);
  block(X+B*j/columns,y,B/columns+.15,sy-y,fg);
 }
 const mark=sx(chosen),my=dbAt(powers[chosen]);
 line(mark,Y,mark,sy,red,2);dot(mark,my,4.3,red);
 for(const f of tickFreq())tag(hz(f),limit(f),sy+small*1.05,small*.92,dim,'center',min(70,B*.082));
 // A dense column reports the same winning bin it paints. The loupe
 // still exposes all neighbours, including bins hidden behind that maximum.
 const at=x=>{
  const u=clamp((x-X)/B);
  return maxima[min(columns-1,floor(columns*u))]||clamp(round(fromHz(u)/df),a0,a1);
 };
 action('fft',X,Y,B,sy-Y,x=>choose(at(x)),x=>info(at(x)));
 // Keep a fixed bin axis through hover and drag. Re-centering the loupe
 // on every pointermove would make the inspected neighbourhood drift.
 const n=min(17,a1-a0+1),start=clamp(chosen-floor(n/2),a0,a1-n+1);
 if(v.drag?.id!=='bins'&&!v.hover?.loupe||v.binStart==null)v.binStart=start;
 const l=clamp(v.binStart,a0,a1-n+1),bw=B/n;
 const read=x=>l+clamp(floor((x-X)/bw),0,n-1);
 for(let i=0;i<n;i++){
  const k=l+i,left=X+i*bw,h=clamp((db(powers[k])+90)/90)*(low-zoomY);
  block(left+bw*.12,zoomY,bw*.76,low-zoomY,trackFill);
  block(left+bw*.12,low-h,bw*.76,h,k===chosen?red:fg);
  if(i%2===0)tag(fmt(k,0),left+bw*.5,low+small,small*.94,k===chosen?red:dim,'center',bw*1.73);
 }
 tag('k',X-14,low,small,dim,'right');
 action('bins',X,zoomY,B,low-zoomY+small*1.7,x=>choose(read(x)),x=>({...info(read(x)),loupe:true}));
 const phaseLabel=amplitude(chosen)?fmt(180*phase(chosen)/PI)+'°':'—';
 const wy=low+(F-low)*.68;
 for(const v of [1,-1])tag(fmt(v,0),X-12,wy-v*(F-low)*.25,small*.88,dim,'right',48);
 wave(chosen,X,wy,B,(F-low)*.25,red);
 const amp=amplitude(chosen);
 const magnitude=amp&&amp<.001?amp.toExponential(2).replace('.',fmt(1.1)[1]):fmt(amp,3);
 tag('k '+fmt(chosen,0)+'  ·  '+fmt(chosen*df,2)+' Hz  ·  '+pitch(chosen,!port)+'  ·  '+dbLabel(chosen),port?pad:X,F+22,font,iv,'left',port?B*.65:B*.59,600);
 tag('A = '+magnitude+'   ·   φ = '+phaseLabel,port?bar:R,F+22,small,red,'right',port?B*.47:B*.385);
 tag(tr('Frequência  /  Hz')+'   ·   '+tr('Bins vizinhos'),pad,ribbon,small,dim,'left',(bar-pad)*.405);
 tag(tr('Senoides normalizadas')+'   ·   '+(port?'2T':tr('Dois períodos'))+' = '+fmt(2000/(chosen*df),2)+' ms',bar,ribbon,small,dim,'right',(bar-pad)*.56);
 const head=port?max(32,small*1.5):39,cols=port?2:1;
 const rh=(auxH-head+(port?3:34))/(port?4:7),cw=auxW/cols;
 tag(tr('Bin mais forte')+'   /   '+tr('Grupos de frequência'),auxX,auxY+head*.43,small,iv,'left',auxW,700);
 const compact=port&&rh<64;
 for(let i=0;i<7;i++){
  const k=bins[i],active=group===i,left=auxX+(i%cols)*cw,t=auxY+head+floor(i/cols)*rh;
  const cy=t+rh*.49;
  if(active){g.save();g.globalAlpha=.12;block(left,t,cw-3,rh,red);g.restore();block(left,t,3,rh,red);}
  line(left,t,left+cw-5,t,grid);
  const label=tr(registers[i]),value=k&&powers[k]>0;
  const color=active?red:fg;
  const sz=min(small,rh*.34);
  tag(label,left+9,cy-rh*.18,sz,active?red:iv,'left',cw*.46-12,600);
  tag(groupRange(i),left+9,cy+rh*.19,sz*.93,dim,'left',cw*.46-12);
  if(value){
   wave(k,left+cw*.46,cy,cw*.20,rh*.26,color);
   tag('k '+fmt(k,0),left+cw-10,cy-rh*.18,sz,color,'right',cw*.30,600);
   tag(fmt(k*df,1)+' Hz',left+cw-10,cy+rh*.19,sz*.93,iv,'right',cw*.31);
   action('fft-group'+i,left,t,cw-5,rh,()=>choose(k),()=>({...info(k),note:tr('Em cada grupo, o bin de maior potência. Toque para selecionar.')}));
  }else tag('—',left+cw*.78,cy,sz,dim,'center');
 }
 if(port&&!compact)tag('k '+fmt(chosen,0)+'  ·  '+pitch(chosen),auxX+cw*1.5,auxY+head+rh*3.5,small,dim,'center',cw-16);
}
function optics(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
 if(!gl)return null;
 let program,tex,uniforms;
 function prepare(){
  program=gl.createProgram();
  function attach(type,src){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
  out vec2 uv;
  void main(){
   vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   uv=vec2(p.x,1.-p.y);
   gl_Position=vec4(p*2.-1.,0.,1.);
  }`);
  attach(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  uniform sampler2D plate;
  uniform vec4 lens;
  in vec2 uv;
  out vec4 pixel;
  void main(){
   vec3 src=textureLod(plate,uv,0.).rgb;
   // The darkest calibrated mark already has blue = 25 / 255. Keep even
   // a single empty cell between two bright deposits at its measured value.
   float mask=1.-smoothstep(.048,.090,max(src.r,max(src.g,src.b)));
   if(lens.z>.5||mask<=0.){pixel=vec4(src,1.);return;}
   vec2 pos=uv-.5;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   vec2 mesh=1.-2.*mod(floor(gl_FragCoord.xy),2.);
   float wire=.5+.5*mesh.y;
   float grazing=uv.x*.43+uv.y-.14-.12*sin(lens.y*.25);
   float sheen=pow(max(0.,1.-abs(grazing)*3.),3.);
   float edge=pow(max(0.,1.-abs(grazing-.04)*75.),3.);
   float tube=pow(max(0.,1.-abs(grazing-.76)*4.),2.);
   vec3 glass=vec3(.61,.84,1.)*(.049*sheen+.014*edge+.013*tube+.005*wire+.003);
   float fade=1.-.76*dot(pos,pos);
   vec3 scatter=vec3(0.);
   if(lens.x>0.){
    vec3 nearLight=textureLod(plate,uv,2.).rgb,farLight=textureLod(plate,uv,4.).rgb;
    vec3 ghost=textureLod(plate,uv+vec2(.002+.0007*sin(lens.y*.3),.003),2.).rgb;
    scatter=(nearLight*nearLight*.47+farLight*farLight*.41+.045*ghost)*lens.x;
    scatter/=1.+5.*max(scatter.r,max(scatter.g,scatter.b));
   }
   vec3 col=src+mask*((glass+scatter)*fade+grain*.014);
   col*=1.-mask*.023*wire*(.5+.5*mesh.x);
   pixel=vec4(col,1.);
  }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,4);
  uniforms=gl.getUniformLocation(program,'lens');
 }
 const lost=ev=>ev.preventDefault();
 canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',prepare);
 prepare();
 return {draw(sheet,glow,time,plain){
  if(gl.isContextLost())return null;
  if(canvas.width!==sheet.width||canvas.height!==sheet.height){
   canvas.width=sheet.width;canvas.height=sheet.height;gl.viewport(0,0,canvas.width,canvas.height);
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,glow>0?4:0);
  if(glow>0)gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform4f(uniforms,glow,time,plain?1:0,0);
  gl.drawArrays(gl.TRIANGLES,0,3);return canvas;
 },dispose(){
  canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',prepare);
  gl.deleteTexture(tex);gl.deleteProgram(program);canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
 }};
}
block(0,0,W,H,office?'#008080':black);
if(!office)for(const x of [pad-18,W-pad+18])for(const y of [top-30,foot+14])plus(x,y,steel);
if(model===9||v.sessionOpen){
 sessionReport();
}else{
header();
if(N){
 if(scene<=2)persistence();
 else if(scene<=4)series();
 else if(scene===5)predominance();
 else if(scene===6)stellar();
 else if(scene===7)revolutions();
 else if(scene===8)recurrence();
 else if(scene<=11)balance();
 else if(scene===12)beatGrid();
 else if(scene===15)openFFT();
 else musicalMap();
}else{
 for(let i=1;i<6;i++)arc(W*.5,H*.5,i*min(W,H)*.054,grid,1.3,-PI*1.32,PI*.32);
 caption(tr(missed?'LACUNA · PCM':v.input.label),W*.5,H*.5,font*1.2,iv,'center',W*.6);
}
if(v.info)method();else if(N&&v.hover&&!miniature)tooltip();
}
v.actions=actions;
// Keep deliberate inspection taps separate from the player's tap-to-unmute.
s.handlesStageTap=(nx,ny)=>v.actions.some(({x,y,w,h})=>nx*W>=x&&nx*W<=x+w&&ny*H>=y&&ny*H<=y+h);
const result=v.lens?.draw(v.sheet,paper?0:opt.halo??1,calm?0:v.exposureTime??0,paper);
if(result&&a.directWebGL&&a.presentWebGL){
 result.style.imageRendering=office?'pixelated':'';
 a.presentWebGL(result);
}
else{
 const ctx=p.drawingContext;
 ctx.save();if(office)ctx.imageSmoothingEnabled=false;
 ctx.drawImage(result??v.sheet,0,0,p.width,p.height);ctx.restore();
}
