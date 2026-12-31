'use strict';
let channel;
try{channel=new BroadcastChannel('avs-audio-v1');}catch{}
let context,stream,source,fft,detail,wave,bins,details,request=0,stereo,sourceType;
const pcmHost=crypto.randomUUID?.();
// Each reader has a short lease and acknowledges its own queue. A stalled
// renderer skips frame indices without blocking other readers or capture.
const pcmClients=new Map();
let unsubscribePCM;
function closePCM(reader){
  const client=pcmClients.get(reader);
  if(!client)return;
  client.channel.close();
  pcmClients.delete(reader);
  if(!pcmClients.size){unsubscribePCM?.();unsubscribePCM=null;}
}
function listenPCM(reader){
  if(!/^[a-f0-9-]{36}$/.test(reader)||!window.AntesePCM)return;
  let client=pcmClients.get(reader);
  if(!client){
    const channel=new BroadcastChannel('avs-antese-pcm-v1:'+reader);
    client={channel,sent:0,ack:0};
    pcmClients.set(reader,client);
    channel.onmessage=({data})=>{
      if(data?.type==='stop')closePCM(reader);
      if(data?.type==='ack'&&Number.isInteger(data.sequence)&&data.sequence>client.ack&&data.sequence<=client.sent){
        client.ack=data.sequence;
      }
    };
  }
  client.expires=performance.now()+5000;
  unsubscribePCM??=window.AntesePCM.subscribe(chunk=>{
    for(const client of pcmClients.values()){
      if(client.sent-client.ack>=8)continue;
      client.channel.postMessage({type:'chunk',sequence:++client.sent,chunk});
    }
  },status=>{
    for(const client of pcmClients.values())client.channel.postMessage({type:'status',status});
  });
  client.channel.postMessage({type:'status',status:window.AntesePCM.status});
}
// The opener can read the selected audio track without broadcasting raw audio or screen video.
window.putsCaptureAudioTrack=()=>stream?.getAudioTracks()[0];
const stateLabel=document.getElementById('state');
const errorLabel=document.getElementById('capture-error');
const sourceLine=document.getElementById('capture-source');
const sourceIcon=document.getElementById('capture-source-icon');
const sourceMenu=document.getElementById('capture-source-menu');
const sourceTrigger=sourceMenu.querySelector('summary');
sourceMenu.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')sourceMenu.open=true;});
sourceMenu.addEventListener('pointerleave',event=>{
  if(event.pointerType==='mouse'&&!sourceMenu.contains(document.activeElement))sourceMenu.open=false;
});
sourceMenu.addEventListener('focusout',event=>{if(!sourceMenu.contains(event.relatedTarget)&&!sourceMenu.matches(':hover'))sourceMenu.open=false;});
sourceMenu.addEventListener('keydown',event=>{
  if(event.key==='Escape'){sourceTrigger.focus();sourceMenu.open=false;}
});
const route=document.querySelector('.capture-route');
const sourceDetails={mic:['Microfone','mic'],browser:['Áudio da aba','tab'],window:['Áudio da janela','window'],monitor:['Áudio da tela','monitor'],shared:['Áudio compartilhado','audio']};
const browserName = window.captureBrowser.name;
if (browserName) {
  document.getElementById('capture-browser').textContent = browserName;
  if (browserName === 'Chrome' || browserName === 'Edge') {
    document.getElementById('capture-browser-icon').setAttribute('href','#capture-icon-'+browserName.toLowerCase());
  }
}
const level=document.getElementById('capture-level');
const resumeButton=document.getElementById('resume');
const stopButton=document.getElementById('stop');
function showError(message=''){
  errorLabel.textContent=message;
  errorLabel.hidden=!message;
}
function status(){
  const track=stream?.getAudioTracks()[0];
  const active=!!track && track.readyState==='live';
  return {type:'state',active,running:context?.state==='running',muted:!!track?.muted,sourceType:active?sourceType:null,pcmHost};
}
function announce(){
  const state=status();
  channel?.postMessage(state);
  const receiving=state.active&&state.running&&!state.muted;
  document.getElementById('capture-welcome').hidden=state.active;
  document.querySelector('.capture-monitor').hidden=!state.active;
  stateLabel.dataset.live=String(receiving);
  stateLabel.textContent=!state.active?'Nenhum áudio conectado':!state.running?'Captura pausada':state.muted?'Fonte sem áudio':'Captura ativa';
  const [label,icon]=state.active?sourceDetails[sourceType]:['Fonte de áudio','audio'];
  sourceLine.textContent=label;
  sourceIcon.setAttribute('href','#capture-icon-'+icon);
  route.dataset.live=String(receiving);
  route.dataset.connected=String(state.active);
  level.hidden=stopButton.hidden=!state.active;
  resumeButton.hidden=!state.active||state.running;
  if(!receiving){level.value=0;route.style.setProperty('--signal',0);}
}
const analysisStatus={},liveAnalysis=createLiveAnalysis(analysisStatus);
let lastSample=0;
function release(){liveAnalysis.stop();window.AntesePCM?.setLocal();if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;source?.disconnect();source=null;}
function stop(){request++;release();showError();announce();}
async function start(mic,preferredSurface){
  const report=result=>channel?.postMessage({type:'capture-result',mic:!!mic,result});
  report('requested');
  showError();
  if(!window.isSecureContext){showError('Abra o site por HTTPS para compartilhar áudio.');return;}
  if(!channel){showError('Conexão indisponível. Compartilhe áudio na página principal.');return;}
  const devices=navigator.mediaDevices;
  if(!(mic?devices?.getUserMedia:devices?.getDisplayMedia)){
    report('unsupported');
    showError(mic?'Microfone indisponível neste navegador.':'Compartilhamento indisponível neste navegador.');
    return;
  }
  const id=++request;
  let captured, nextSource, noAudio=false;
  try{
    context ||= new AudioContext();
    context.onstatechange=announce;
    const captureRequest=mic?devices.getUserMedia({audio:true}):window.captureBrowser.shareDisplay(preferredSurface);
    context.resume().catch(()=>{});
    captured=await captureRequest;
    if(id!==request)return;
    const audioTracks=captured.getAudioTracks().filter(track=>track.readyState==='live');
    noAudio=!audioTracks.length;
    if(noAudio&&!mic){
      report('no_audio');
      window.showMissingTrack(captured.getVideoTracks()[0]?.getSettings().displaySurface,surface=>start(false,surface));
      return;
    }
    if(noAudio)throw Error('Nenhuma entrada de microfone disponível.');
    if(!fft){fft=context.createAnalyser();fft.maxDecibels=0;}detail ||= context.createAnalyser();detail.fftSize=4096;detail.smoothingTimeConstant=.05;detail.minDecibels=-110;detail.maxDecibels=0;
    nextSource=context.createMediaStreamSource(new MediaStream(audioTracks));
    nextSource.connect(fft);nextSource.connect(detail);
    stereo ||= new StereoAnalysis(context);stereo.connect(nextSource);
    release();
    stream=captured;source=nextSource;
    window.AntesePCM?.setLocal(context,source,{tracks:audioTracks});
    const surface=captured.getVideoTracks()[0]?.getSettings().displaySurface;
    sourceType=mic?'mic':Object.hasOwn(sourceDetails,surface)?surface:'shared';
    report('connected');
    const current=stream;
    for(const track of current.getTracks()){track.onended=()=>{if(stream===current)stop()};track.onmute=announce;track.onunmute=announce;}
    announce();
  }catch(error){
    if(id===request){
      report(noAudio?'no_audio':error.name==='NotAllowedError'?'cancel_or_denied':'failed');
      if(mic||error.name!=='NotAllowedError')showError(error.name==='NotAllowedError'?'Compartilhamento cancelado ou bloqueado.':error.message);
    }
  }finally{
    if(captured && stream!==captured){captured.getTracks().forEach(track=>track.stop());nextSource?.disconnect();}
  }
}
if(channel)channel.onmessage=({data})=>{
  if(!data)return;
  if(data.type==='hello'){
    window.opener?.postMessage({type:'puts-capture-host'},location.origin);
    announce();return;
  }
  if(data.type==='stop'){stop();return;}
  if(data.type==='resume'){context?.resume().catch(()=>{});return;}
  if(data.type==='antese-pcm-listen'){
    if(pcmHost&&data.host===pcmHost&&typeof data.reader==='string')listenPCM(data.reader);
    return;
  }
  if(data.type!=='sample')return;
  const state=status();
  if(!state.active){channel.postMessage(state);return;}
  const n=[512,1024,2048,4096,8192].includes(data.fft)?data.fft:2048;
  if(fft.fftSize!==n)fft.fftSize=n;
  fft.smoothingTimeConstant=Math.max(0,Math.min(.98,Number(data.smooth)||0));
  if(!bins||bins.length!==n/2){bins=new Uint8Array(n/2);wave=new Float32Array(n);}
  details ||= new Uint8Array(2048);
  lastSample=performance.now();
  const inputLevel=state.running&&!state.muted?liveAnalysis.read(context,source,wave):undefined;
  fft.getByteFrequencyData(bins);
  if(!inputLevel)fft.getFloatTimeDomainData(wave);
  detail.getByteFrequencyData(details);
  if(!state.running||state.muted){bins.fill(0);wave.fill(0);details.fill(0);}
  channel.postMessage({...state,type:'data',inputLevel,sampleRate:context.sampleRate,binMaxDb:fft.maxDecibels,minDb:detail.minDecibels,maxDb:detail.maxDecibels,bins,wave,details,stereo:state.running&&!state.muted?stereo.read():{available:false}});
};
const monitorWave=new Float32Array(512);
setInterval(()=>{
  for(const [reader,client] of pcmClients)if(client.expires<performance.now())closePCM(reader);
  if(lastSample&&performance.now()-lastSample>2000){
    liveAnalysis.stop();lastSample=0;
  }
  if(stateLabel.dataset.live!=='true')return;
  fft.getFloatTimeDomainData(monitorWave);
  let power=0;
  for(const value of monitorWave)power+=value*value;
  level.value=Math.min(1,Math.sqrt(power/monitorWave.length)*4);
  route.style.setProperty('--signal',level.value);
},50);
function selectSource(mic){sourceMenu.open=false;sourceTrigger.focus();start(mic);}
document.getElementById('pick-tab').onclick=()=>start(false);
document.getElementById('pick-mic').onclick=()=>start(true);
document.getElementById('share').onclick=()=>selectSource(false);
document.getElementById('mic').onclick=()=>selectSource(true);
stopButton.onclick=stop;
resumeButton.onclick=()=>{showError();context?.resume().catch(error=>showError(error.message));};
window.addEventListener('pagehide',()=>{stop();for(const reader of pcmClients.keys())closePCM(reader);});
announce();
