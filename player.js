(() => {
  const tracks = window.PutsTracks || {};
  const trackKeys = Object.keys(tracks).filter(key => !tracks[key].score);
  const layers = new Map();
  const lastStarts = new Map();
  const params = window.PutsLinkCode?.read().searchParams??new URLSearchParams(location.search);
  const localPreview = window.PutsOnboarding?.localPreview && !window.PutsOnboarding.active;
  const openingTrack = window.PutsOnboarding?.track;
  const repriseTrack = 'visual-huricane'; // See Your Music - Demo
  const preset = params.get('preset');
  const suggestedLink = !window.PutsOnboarding?.active && params.get('track') === 'suggested';
  let scoreVisual = preset, suggested = false, scoreTimer;
  const scoreKey = () => window.PutsScores?.forVisual(scoreVisual || $('preset').value);
  const defaultTrack = preset === 'reprise' ? repriseTrack : null;
  const requestedTrack = window.PutsOnboarding?.active ? openingTrack : suggestedLink ? scoreKey() : params.get('track') || defaultTrack;
  function randomSample(){
    let previous;
    try { previous = localStorage.getItem('puts-last-sample'); } catch {}
    previous ||= openingTrack;
    const eligible = trackKeys.filter(key => tracks[key].preview !== false);
    const choices = eligible.filter(key => key !== previous);
    const key = choices[Math.floor(Math.random()*choices.length)] || eligible[0] || trackKeys[0];
    return key;
  }
  const initialKey = Object.hasOwn(tracks, requestedTrack) ? requestedTrack
    : randomSample();
  const picker = $('example-track');
  const trackPicker = $('track-picker');
  const stageMute = $('unmute-stage');
  const silentVisual = () => $('preset').value === 'file:presets/dog-friendly.js';
  const mute = $('music-mute');
  const volumeControl = $('music-volume-control');
  const volumePopover = $('music-volume-popover');
  const volumeSlider = $('music-volume');
  const volumeValue = $('music-volume-value');
  const previous = $('music-prev');
  const next = $('music-next');
  const text = (source) => window.PutsI18n?.t(source) ?? source;
  let preview, previewLoad, clock = performance.now(), position = 0;
  let introAnalysisLoad;
  let paused = false, muted = true, visualPaused = false, starting = false;
  let audioStart = 'manual';
  let volume = .4, lastVolume = volume, kind = 'none', trackKey, fileName = '';
  let station, displayedStation = null, radioUnavailable = false;
  let reconnectSource;
  let radioRequest, pendingStation = null, radioNotice = '';
  let displayedPendingStation = null, displayedRadioLabel = '';
  const localPlayer = $('local-player');
  const localPlay = $('local-play');
  const reprisePlay = $('reprise-play');
  const localProgress = $('local-progress');
  let sampleSession=null, displayedTrackKey;
  const fadeSeconds = .45;
  const repriseLink = preset === 'reprise' && (params.get('reprise-exit') === 'tutorial' || requestedTrack === 'pulso-v11');
  const entryFade = repriseLink ? .12 : 2.5;
  const repriseActive = () => $('preset').value === 'file:presets/reprise.js';
  const transition = createPauseTransition();
  // Only the controlled player output may be auditioned. Mic and remote
  // capture never use this insert. Leave analysers and volume untouched.
  let insert;
  function removeInsert(){
    if (!insert) return;
    const {node, rack} = insert;
    insert = null;
    node.disconnect(rack.input);
    rack.output.disconnect(outputGain);
    node.connect(outputGain);
    rack.dispose();
  }
  function audition(create){
    if (!transition.input || mode !== 'live' || !source || !outputGain || insert) return null;
    return installInsert(create(context));
  }
  function installInsert(rack){
    const node = source;
    node.disconnect(outputGain);
    node.connect(rack.input);
    rack.output.connect(outputGain);
    insert = {node,rack};
    return {rack, close(){ if (insert?.rack === rack) removeInsert(); },
      get connected(){ return insert?.rack === rack; }};
  }
  let pausedBySpace = false, showAudioInvite = true;
  // Once a source is chosen, keep the track name in the picker, even for a sample.
  let pickedAudio = suggestedLink || (!window.PutsOnboarding?.active && Object.hasOwn(tracks, params.get('track')));
  document.addEventListener('puts-audio-selected', () => {
    pickedAudio = true;
    trackPicker.removeAttribute('data-demo-playing');
  }, {once:true});
  const pulse = $('playback-pulse');
  pulse.onanimationend = event => {
    if (!event.pseudoElement) delete pulse.dataset.action;
  };
  function flashPlayback(action) {
    $('playback-pulse-icon').setAttribute('href','#i-'+action);
    pulse.dataset.action = action;
    document.dispatchEvent(new Event('puts-playback-toggle'));
    // A quick reversal also restarts the reduced-motion opacity animation.
    for (const animation of pulse.getAnimations({subtree:true})) animation.currentTime = 0;
  }
  let standby = false, pauseTimer, resumeState;
  let handoff, linkedTrack = false;
  const session = window.PutsPlaybackSession?.(musicState, yieldPlayback);
  let stagePreview, volumeChosen=false, invitePending=!window.PutsOnboarding?.active;
  // Keep the preview on one media element so switching to Web Audio never restarts the song.
  function inviteAudio(pointer){
    if(kind!=='preview'||stageMute.hidden||paused||transition.pausing||volumeChosen||window.PutsOnboarding?.active||!preview)return;
    const audio=new Audio(tracks[trackKey].file || './assets/audio/'+trackKey+'.mp3');
    audio.volume=.01;
    if(audio.volume>.011)return;
    audio.loop=true;
    audio.currentTime=time();
    const events=new AbortController(),options={signal:events.signal};
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let proximity=0,level=.01,heat=0,frame,last=performance.now();
    function away(){proximity=0;}
    function move(event){
      if(event.pointerType==='touch'||stageMute.hidden||document.querySelector('dialog[open]')||!$('source-panel').hidden)return away();
      proximity=window.PutsOnboarding.proximity(stageMute,event);
    }
    function tick(now){
      const dt=Math.min(.1,(now-last)/1000);
      last=now;
      const blocked=document.hidden||stageMute.hidden||!$('source-panel').hidden||sampleSession||document.querySelector('dialog[open]');
      if(blocked)away();
      const target=.01+.99*proximity**3;
      level+=Math.max(-dt*2,Math.min(dt/2.5,target-level));
      const audible = blocked ? 0 : level*transition.speed();
      if(audio.volume!==audible)audio.volume=audible;
      if(Math.abs(proximity-heat)<.0001){
        frame=requestAnimationFrame(tick);
        return;
      }
      heat+=(proximity-heat)*(1-Math.exp(-dt/.18));
      if(!reduce.matches){
        stageMute.style.scale=String(1+.055*heat);
        stageMute.style.boxShadow='0 0 '+35*heat+'px rgba(255,100,62,'+.76*heat+')';
        stageMute.style.backgroundColor='color-mix(in srgb,var(--surface),#cd4926 '+65*heat+'%)';
      }
      frame=requestAnimationFrame(tick);
    }
    window.addEventListener('pointermove',move,options);
    document.documentElement.addEventListener('pointerleave',away,options);
    window.addEventListener('blur',away,options);
    document.addEventListener('visibilitychange',()=>{away();audio.volume=0;level=.01;},options);
    stagePreview={audio,release(){
      cancelAnimationFrame(frame);
      events.abort();
      for(const prop of ['scale','box-shadow','background-color'])stageMute.style.removeProperty(prop);
      stagePreview=null;
      return audio;
    }};
    move(pointer);
    frame=requestAnimationFrame(tick);
    audio.play().catch(()=>{}); // Autoplay may require a click. Keep the visual cue active.
  }
  window.addEventListener('pointermove',event=>{
    if(localPreview||!invitePending||!preview||event.pointerType==='touch'||stageMute.hidden||
       document.querySelector('dialog[open]')||!$('source-panel').hidden) return;
    const proximity=window.PutsOnboarding?.proximity(stageMute,event)??0;
    if(proximity<.2) return;
    invitePending=false;
    inviteAudio(event);
  },{passive:true});
  function stopSample() {
    const session=sampleSession;sampleSession=null;
    if(!session)return;
    delete trackPicker.dataset.samplePlaying;
    if (session.button) delete session.button.dataset.samplePlaying;
    clearTimeout(session.timer);
    session.gain.gain.setTargetAtTime(0,context.currentTime,.04);
    setTimeout(()=>{session.audio.pause();session.audio.removeAttribute('src');session.audio.load();session.source.disconnect();session.analyser?.disconnect();session.gain.disconnect();},250);
    gain();
  }
  function previewSample(key, button) {
    const track = tracks[key];
    if (!track || key === trackKey) return stopSample();
    return previewAudio(track.file || './assets/audio/' + key + '.mp3', button, track.name, 'sample-audio');
  }
  function previewRadio(selected, button) {
    if (selected === station || radioRequest) return stopSample();
    return previewAudio(selected.url, button, selected.name, 'radio-options');
  }
  async function previewAudio(url, button, name, group) {
    stopSample();
    if(standby||starting||visualPaused||window.PutsOnboarding?.active||!context||context.state!=='running'||isMuted()||stream||mode==='remote')return;
    const audio=new Audio();audio.crossOrigin='anonymous';audio.preload='auto';
    const node=context.createMediaElementSource(audio),level=context.createGain();
    level.gain.value=0;node.connect(level);level.connect(context.destination);
    const session=sampleSession={audio,source:node,gain:level,button,name,group};
    if(button?.querySelector?.('.sample-spectrum')){
      session.analyser=context.createAnalyser();
      session.analyser.fftSize=4096;
      session.bins=new Uint8Array(session.analyser.frequencyBinCount);
      node.connect(session.analyser);
    }
    audio.src=url;
    session.timer=setTimeout(stopSample,6000);
    try {
      await audio.play();
      if(sampleSession!==session)return;
      clearTimeout(session.timer);
      session.playing = true;
      gain();level.gain.setTargetAtTime(volume,context.currentTime,.08);
      trackPicker.dataset.samplePlaying = 'true';
      if (button) button.dataset.samplePlaying = 'true';
      audio.addEventListener('ended', () => {
        if (sampleSession === session) stopSample();
      }, { once: true });
      session.timer=setTimeout(stopSample,10000);
    } catch {if(sampleSession===session)stopSample();}
  }
  document.addEventListener('puts-source-panel',event=>{if(!event.detail.open)stopSample();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSample();});
  window.addEventListener('blur',stopSample);

  if (initialKey) {
    picker.replaceChildren(...Object.keys(tracks).map(key => new Option(tracks[key].name, key)));
  }

  function setText(id, value) {
    const element = $(id);
    if (element.textContent !== value) element.textContent = value;
  }

  function setButton(button, icon, label) {
    if (button.dataset.icon !== icon) {
      button.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + icon + '"/></svg>';
      button.dataset.icon = icon;
    }
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
  }

  const usesPreviewClock = () => kind === 'preview' || kind === 'synthetic';

  function duration() {
    if (usesPreviewClock()) return preview?.duration || tracks[trackKey]?.duration || 0;
    if (media && Number.isFinite(media.duration)) return media.duration;
    return tracks[trackKey]?.duration || 0;
  }

  function time() {
    if (usesPreviewClock()) {
      if (!preview) return 0;
      const elapsed = position + (paused ? 0 : (performance.now() - clock) / 1000);
      if (kind === 'synthetic') return elapsed % preview.duration;
      const bed=stagePreview?.audio||window.PutsOnboarding?.bed;
      if(bed&&!bed.paused&&bed.currentTime>0)return bed.currentTime;
      return Math.min(duration(), elapsed);
    }
    return media?.currentTime || 0;
  }

  const pausedNow = () => transition.pausing || visualPaused || (kind === 'preview' ? paused : Boolean(media?.paused));
  const isMuted = () => kind === 'synthetic' || muted || volume === 0;
  const hasPlayerAudio = () => kind !== 'none' && kind !== 'synthetic';

  function gain(immediate = false, entering = false) {
    if (!outputGain) return;
    const target = standby || (starting && resumeState) || isMuted() || sampleSession?.playing ? 0 : volume;
    if (entering && target && repriseActive()) return fadeTo(target, entryFade);
    const now = context.currentTime;
    outputGain.gain.cancelScheduledValues(now);
    if (immediate) outputGain.gain.setValueAtTime(target, now);
    else outputGain.gain.setTargetAtTime(target, now, .05);
  }

  function syncVolume() {
    const percent = String(Math.round(volume * 100));
    if (volumeSlider.value !== percent) volumeSlider.value = percent;
    if (volumeValue.textContent !== percent + '%') volumeValue.textContent = percent + '%';
  }

  function setVolume(percent) {
    volumeChosen=true;
    const wasAudible=stagePreview&&!stagePreview.audio.paused;
    if(!wasAudible||percent<=0)stagePreview?.release().pause();
    volume = Math.round(Math.max(0, Math.min(100, percent))) / 100;
    if (volume > 0) lastVolume = volume;
    session?.save();
    if(wasAudible&&volume>0){unmute();return;}
    gain();
    sampleSession?.gain.gain.setTargetAtTime(isMuted() ? 0 : volume, context.currentTime, .05);
    updateUI();
  }

  // The normal player owns the media, FFT, volume and session. A score is
  // selected on its visual's first frame, never while browsing cards.
  function scoreState(key, keep = false) {
    return {kind:'example', key, suggested:true, time:0, volume, lastVolume,
      muted:keep && muted, paused:keep && (visualPaused || transition.pausing)};
  }

  function followVisual() {
    clearTimeout(scoreTimer);
    if (!suggested || radioRequest || handoff || (standby && !linkedTrack)) return;
    const key = scoreKey();
    if (!key || key === trackKey) {
      if (media && !visualPaused && !starting) gain();
      return;
    }
    // A linked tab may prepare its new score but must not take the other tab's audio.
    if (standby) return restoreMusic(scoreState(key, true), true, {wait:true, linked:true});
    const change = () => {
      if (suggested && !standby && !radioRequest && !handoff && key === scoreKey())
        restoreMusic(scoreState(key, true), false);
    };
    if (media && !starting && !pausedNow() && !isMuted()) {
      fadeTo(0, .08);
      scoreTimer = setTimeout(change, 90);
    } else change();
  }

  $('suggested-music').onclick = () => {
    if (suggested) {
      clearTimeout(scoreTimer);
      suggested = false;
      if (media && !pausedNow()) gain();
      session?.save();
      if (trackKey) session?.remember({kind:'example', key:trackKey});
      updateUI();
    } else {
      if (!volume) volume = lastVolume;
      const key = scoreKey();
      if (key) session?.remember({kind:'suggested'});
      restoreMusic(scoreState(key), false, {manual:true});
    }
    $('source-close').click();
    document.dispatchEvent(new Event('puts-audio-selected'));
  };

  function updateSourcePanel(title, external, pausedNow) {
    if ($('source-panel').hidden) return;
    const preview = sampleSession?.playing ? sampleSession : null;
    setText('suggested-hint', text(suggested ? 'Desative para manter esta faixa' : 'A música muda com o visual'));
    const group = preview?.group || (reconnectSource ? 'personal-options' : layers.size ? 'relaxation-options' : station ? 'radio-options'
      : suggested ? 'suggested-source' : trackKey ? 'sample-audio' : external || kind === 'file' ? 'personal-options'
      : kind === 'synthetic' ? 'synthetic-source' : '');
    const state = preview ? 'Ouvindo prévia' : !group ? '' : starting ? 'Carregando…'
      : reconnectSource ? 'Reconectar'
      : external ? ($('audio-signal').classList.contains('receiving') ? 'Recebendo áudio da fonte.' : 'sem sinal audível')
      : pausedNow ? 'Pausado' : kind === 'synthetic' ? 'Animação sem som'
      : isMuted() || kind === 'preview' ? 'Sem som' : 'Tocando agora';
    const now = $('source-now');
    now.hidden = !group; // Accessible live region only.
    setText('source-state', state ? text(state) : '');
    setText('source-name', preview?.name || title);
    const playing = !!preview || state === 'Tocando agora' || state === 'Recebendo áudio da fonte.';
    for (const id of ['suggested-source','sample-audio','personal-options','radio-options','relaxation-options','synthetic-source']) {
      $(id).toggleAttribute('data-current', group === id);
      $(id).toggleAttribute('data-playing', group === id && playing);
    }
  }

  function updateUI() {
    if ($('suggested-music').ariaPressed !== String(suggested)) $('suggested-music').ariaPressed = String(suggested);
    const external = mode === 'remote' || Boolean(stream);
    const synthetic = kind === 'synthetic';
    const sample = Boolean(trackKey);
    const track = tracks[trackKey] || window.PutsAmbiences?.[trackKey];
    const canUnmute = !external && hasPlayerAudio() && (isMuted() || visualPaused) && !starting;
    const isPaused = pausedNow();
    const showPause = isPaused && !starting;
    if (document.body.dataset.playbackPaused !== String(showPause)) document.body.dataset.playbackPaused = String(showPause);

    reprisePlay.hidden = !media || (kind !== 'file' && kind !== 'example');
    if (!reprisePlay.hidden) {
      const resume = isPaused || isMuted();
      const label = text(resume ? 'Reproduzir' : 'Pausar');
      setButton(reprisePlay, resume ? 'play' : 'pause', label);
      if (reprisePlay.title !== label) reprisePlay.title = label;
    }
    const hideLocal = kind !== 'file' || !media;
    if (localPlayer.hidden !== hideLocal) localPlayer.hidden = hideLocal;
    if (!localPlayer.hidden) {
      const at = time();
      const total = duration();
      localProgress.max = total;
      localProgress.disabled = total <= 0;
      localProgress.value = at;
      setText('local-time', formatTime(at) + ' / ' + formatTime(total));
      const label = isPaused ? text('Reproduzir') : text('Pausar');
      setButton(localPlay, isPaused ? 'play' : 'pause', label);
      localPlay.title = label;
    }
    if (document.body.dataset.externalAudio !== String(external)) document.body.dataset.externalAudio = String(external);
    if (document.body.dataset.audioMuted !== String(canUnmute)) document.body.dataset.audioMuted = String(canUnmute);
    if (document.body.dataset.visualPaused !== String(visualPaused)) document.body.dataset.visualPaused = String(visualPaused);
    const offerExample = Boolean(initialKey) && mode === 'silence' && !starting && !window.remoteAudio?.waitingForHost;
    // The central invitation is only for the first silent preview. All paused
    // sessions, including restored tabs, resume from the stage or audio controls.
    // Keep the normal audio button for the interactive atlas. A second
    // invitation over its plot would also start hover audio during inspection.
    const inspecting = (repriseActive() || $('preset').value === 'file:presets/antese.js') && kind === 'preview';
    const hideInvite = !showAudioInvite || isPaused || silentVisual() || inspecting ||
      !(offerExample || (kind === 'preview' && canUnmute));
    if (stageMute.hidden !== hideInvite) stageMute.hidden = hideInvite;
    if(stagePreview&&(stageMute.hidden||paused))stagePreview.release().pause();
    const externalSource = mode === 'remote' ? window.remoteAudio?.connected : Boolean(stream);
    const mic = mode === 'remote' ? window.remoteAudio?.sourceType === 'mic'
      : Boolean(stream) && a.captureKind === 'mic';
    const sourceIcon = reconnectSource?.icon ?? (layers.size ? 'i-moon' : sample ? 'i-audio-music' : station ? 'i-audio-radio'
      : kind === 'file' ? 'i-audio-file' : mic ? 'i-audio-mic' : externalSource ? 'i-audio-computer'
        : synthetic ? 'i-audio-signal' : 'i-mute');
    const pickerIcon = showPause ? '#i-pause' : '#' + sourceIcon;
    for (const id of ['track-source-icon', 'fullscreen-source-icon']) {
      const icon = $(id);
      if (icon.getAttribute('href') !== pickerIcon) icon.setAttribute('href', pickerIcon);
    }
    const sourceTitle = mic ? text('Microfone') : mode === 'remote' && externalSource ? text('Áudio compartilhado')
      : stream ? text('Áudio do computador')
        : synthetic ? text('Sinal sintético') : text('Nenhum áudio conectado');
    for (const id of ['track-title', 'fullscreen-source-title']) {
      $(id).toggleAttribute('data-i18n-ignore', Boolean(track || fileName || station || pendingStation || reconnectSource?.file));
    }
    const title = reconnectSource?.label() ?? (layers.size > 1 ? [...layers.values()].map(layer=>text(layer.name)).join(' + ')
      : (track ? text(track.name) : undefined) || station?.name || fileName || sourceTitle);
    updateSourcePanel(title, externalSource, isPaused);
    setText('track-title', pendingStation?.name || title);
    setText('fullscreen-source-title', pendingStation?.name || title);
    const playerLabel = layers.size ? text('Sons para relaxar') : suggested ? text('Música sugerida') : sample ? text('Música de exemplo')
      : kind === 'file' ? text('Arquivo do seu computador') : station ? text('Rádio ao vivo')
        : externalSource && !mic ? text('Áudio do computador')
        : reconnectSource ? title : synthetic ? text('Animação sem som') : sourceTitle;
    const radioLabel = station ? text(isPaused ? 'Pausado' : 'Tocando agora') : '';
    const playbackLabel = showPause ? text('Pausado') : radioRequest ? text('Sintonizando…')
      : starting ? '' : hasPlayerAudio() && isMuted() ? text('Sem som')
      : suggested ? playerLabel : radioLabel || (media ? text('Tocando') : '');
    $('track-credit').toggleAttribute('data-playback-status', Boolean(playbackLabel));
    setText('fullscreen-source-kind', playbackLabel || playerLabel);
    setText('track-credit', playbackLabel || (track ? [track.author,track.license].filter(Boolean).map(value=>text(value)).join(' · ')
      : external ? text('O som continua na fonte original')
        : kind === 'file' ? text('Arquivo do seu computador') : ''));
    setText('source-label', playerLabel);
    const radio = pendingStation || station;
    const totalDuration = !radio && (sample || kind === 'file') ? duration() : 0;
    const length = Number.isFinite(totalDuration) && totalDuration > 0 ? formatTime(totalDuration) : '';
    const infoSource = radio ? text('Rádio ao vivo') : playerLabel;
    const infoTitle = radio?.name || title;
    setText('audio-info-source', infoTitle === infoSource ? '' : infoSource);
    setText('audio-info-title', infoTitle);
    setText('audio-info-details', [
      radio?.countryCode, radio && String(radio.tags || '').split(',').filter(Boolean).slice(0,3).join(' · '),
      !radio && track?.author, length, playbackLabel
    ].filter(Boolean).join(' · '));
    a.sourceName=sourceIcon==='i-mute'?'UNKNOWN':title;
    a.sourceKind=sourceIcon==='i-mute'?'':playerLabel;

    const current = synthetic ? 'true' : null;
    if ($('synthetic').ariaCurrent !== current) $('synthetic').ariaCurrent = current;
    volumeControl.hidden = synthetic;
    mute.disabled = external || !hasPlayerAudio() || starting;
    volumeSlider.disabled = mute.disabled;
    if (mute.disabled) volumePopover.hidden = true;
    syncVolume();


    if (previous) previous.disabled = layers.size > 0 || external || kind === 'file' || Boolean(station) || trackKeys.length < 2;
    if (next) next.disabled = layers.size > 0 || external || kind === 'file' || Boolean(station) || trackKeys.length < 2;
    const inviting=stagePreview&&!stagePreview.audio.paused;
    trackPicker.toggleAttribute('data-demo-playing',
      showAudioInvite && !pickedAudio && !isPaused && (Boolean(inviting) || (kind === 'example' && !isMuted() && !starting && !media?.ended)));
    const quiet=(isMuted()||visualPaused)&&!inviting;
    setText('stage-sound-title',text(inviting?'Manter o som ligado':(offerExample||kind==='preview')?'Ouvir exemplo':'Ligar som'));
    setText('stage-sound-tip',text(inviting?'Aproxime o cursor para aumentar o volume':offerExample?'Música de exemplo':'Toque para começar a ouvir'));
    if (showPause) setButton(mute, 'play', text('Reproduzir'));
    else setButton(mute, quiet ? 'mute' : 'sound', quiet ? text('Ligar som') : text('Silenciar'));
    setText('playback-status', starting || previewLoad ? text('Carregando…')
      : isPaused ? text('Pausado')
        : reconnectSource ? text('Reconectar') : synthetic ? playerLabel
        : quiet && hasPlayerAudio() && !offerExample ? text('Sem som')
          : externalSource || station ? text('Ao vivo')
            : hasPlayerAudio() ? text('Tocando')
              : radioUnavailable ? text('Rádio indisponível') : text('Nenhum áudio conectado'));
    setText('radio-status', text(radioNotice));
    // Hover auditions use a separate player. Only the main source belongs in a link.
    const linkKey = suggested ? 'suggested' : trackKey;
    if (displayedTrackKey !== linkKey) {
      displayedTrackKey = linkKey;
      const selected = kind === 'example' || kind === 'preview' ? linkKey : null;
      document.dispatchEvent(new CustomEvent('puts-sample-change', {detail:selected}));
    }
    const liveStation = mode === 'live' && station ? station : null;
    if (displayedStation !== liveStation || displayedPendingStation !== pendingStation ||
        displayedRadioLabel !== radioLabel) {
      displayedStation = liveStation;
      displayedPendingStation = pendingStation;
      displayedRadioLabel = radioLabel;
      document.dispatchEvent(new CustomEvent('puts-radio-station', {detail:liveStation}));
    }
  }

  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  function disposeLayer(layer) {
    layer.audio.onloadedmetadata = null;
    layer.audio.onerror = null;
    layer.audio.pause();
    layer.audio.removeAttribute('src');
    layer.audio.load();
    layer.node.disconnect();
    layer.level.disconnect();
  }

  function syncLayers() {
    if (layers.size) window.AntesePCM?.setLocal(context,transition.input,{media:[...layers.values()].map(layer=>layer.audio)});
    trackKey = layers.keys().next().value;
    media = layers.get(trackKey)?.audio;
    for (const layer of layers.values()) {
      // Bound the summed peak even for coherent layers at full volume.
      layer.level.gain.setTargetAtTime(1 / layers.size, context.currentTime, .09);
    }
    document.dispatchEvent(new Event('puts-mix-changed'));
    updateUI();
  }

  function rememberMix() {
    session?.remember(layers.size ? {kind:'ambient', layers:[...layers.keys()]} : {kind:'synthetic'});
  }

  function removeLayer(key, chosen = false) {
    const layer = layers.get(key);
    if (!layer) return;
    layers.delete(key);
    if (layers.size) {
      layer.level.gain.setTargetAtTime(0, context.currentTime, .025);
      setTimeout(()=>disposeLayer(layer), 160);
    } else {
      disposeLayer(layer);
      session?.clear();
      media = null;
      disconnect();
    }
    syncLayers();
    session?.save();
    if (chosen) rememberMix();
  }

  async function toggleSound(key) {
    if (standby) disconnect();
    if (layers.has(key)) return removeLayer(key, true);
    const first = !layers.size;
    if (first) {
      disconnect();
      kind = 'ambient';
      muted = false;
      if (!volume) volume = lastVolume;
    }
    const ready = init();
    if (first) {
      connectSource(context.createGain());
    }
    const layer = addLayer(key);
    syncLayers();
    try {
      const hold = visualPaused || (transition.pausing && media.paused);
      await Promise.all([ready, hold ? undefined : layer.audio.play()]);
      if (layers.get(key) !== layer || standby) return;
      const started = mode !== 'live';
      if(started)window.putsMetrics?.connected('ambient');
      mode = 'live';
      session?.take();
      rememberMix();
      message('');
      updateUI();
      return started;
    } catch { layer.audio.onerror?.(); }
  }

  function addLayer(key, seek) {
    const sound = window.PutsAmbiences[key];
    const audio = new Audio(sound.file);
    // Start at a different point in the continuous mix when seeking is available.
    if (seek != null) seekMedia(audio, seek);
    else audio.onloadedmetadata = () => {
      if (audio.seekable.length && Number.isFinite(audio.duration)) {
        const end = Math.min(audio.duration, audio.seekable.end(0));
        if (end <= 10) return;
        const span = end - 10;
        const previous = lastStarts.get(key);
        // Keep successive starts at least a quarter of the mix apart.
        const offset = previous === undefined ? Math.random() : (previous + .25 + Math.random() * .5) % 1;
        lastStarts.set(key, offset);
        audio.currentTime = offset * span;
      }
    };
    audio.loop = true;
    const node = context.createMediaElementSource(audio);
    const level = context.createGain();
    level.gain.value = 0;
    node.connect(level).connect(transition.input);
    const layer = {audio,node,level,name:sound.name};
    layers.set(key, layer);
    function failed() {
      if (layers.get(key) !== layer) return;
      removeLayer(key);
      message(text('Não foi possível tocar este som. Tente outro.'), 'error');
    }
    window.putsMetrics?.request('ambient');
    audio.onerror = failed;
    return layer;
  }

  function onDisconnect() {
    clearTimeout(scoreTimer);
    suggested = false;
    handoff = null;
    linkedTrack = false;
    removeInsert();
    delete pulse.dataset.action;
    transition.disconnect();
    pausedBySpace = false;
    clearTimeout(pauseTimer);
    resumeState = null;
    standby = false;
    if (layers.size) {
      for (const layer of layers.values()) disposeLayer(layer);
      layers.clear();
      media = null;
      document.dispatchEvent(new Event('puts-mix-changed'));
    }
    stagePreview?.release().pause();
    localPlayer.hidden = true;
    reprisePlay.hidden = true;
    stopSample();
    radioRequest?.abort();
    radioRequest = null;
    pendingStation = null;
    radioNotice = '';
    previewLoad?.abort();
    previewLoad = null;
    introAnalysisLoad?.load.abort();
    introAnalysisLoad = null;
    kind = 'none';
    audioStart = 'manual';
    trackKey = null;
    fileName = '';
    station = null;
    radioUnavailable = false;
    reconnectSource = null;
    preview = null;
    position = 0;
    paused = false;
    visualPaused = false;
    starting = false;
  }

  // A media element can have only one Web Audio source. Hand it and the
  // low-pass filter to the player when the quiet welcome becomes live.
  const introBeds=new WeakMap();
  function prepareIntroBed(element,volume){
    try{
      const AudioEngine=window.AudioContext||window.webkitAudioContext;
      context??=new AudioEngine();
      const filter=context.createBiquadFilter();
      filter.type='lowpass';
      filter.frequency.value=300;
      filter.Q.value=-3;
      const input=context.createMediaElementSource(element);
      // Use Web Audio for level control even when the browser locks media volume.
      const level=context.createGain();
      level.gain.value=volume;
      const panner=context.createStereoPanner?.();
      const output=panner??filter;
      input.connect(filter);
      if(panner)filter.connect(panner);
      output.connect(level).connect(context.destination);
      const bed={
        input,filter,level,panner,output,
        place(x,y){
          const now=context.currentTime;
          panner?.pan.setTargetAtTime(.32*x,now,.11);
          // Explore a little more of the mids without losing the muffled sound.
          filter.frequency.setTargetAtTime(300+y*(y>0?220:80),now,.11);
        },
        get playing(){return !element.paused&&context.state==='running';},
        play(){return Promise.all([context.resume(),element.play()]);},
        detach(){input.disconnect();output.disconnect();level.disconnect();}
      };
      introBeds.set(element,bed);
      return bed;
    }catch{
      // Leave the silent preview running until a gesture can start Web Audio.
      return null;
    }
  }
  function connectMedia(element) {
    media = element;
    const bed=introBeds.get(element);
    connectSource(bed?.input??context.createMediaElementSource(element),element);
    if(bed){
      introBeds.delete(element);
      // Filter the speakers only. The analysers keep the full spectrum.
      const {filter,output,panner}=bed;
      const effect=installInsert({input:filter,output,dispose(){
        clearTimeout(bed.timer);
        if(panner)filter.disconnect(panner);
      }});
      return (now,seconds)=>{
        for(const param of [filter.frequency,panner?.pan]){
          if(!param)continue;
          const value=param.value;
          param.cancelScheduledValues(now);
          param.setValueAtTime(value,now);
        }
        panner?.pan.linearRampToValueAtTime(0,now+seconds);
        filter.frequency.exponentialRampToValueAtTime(context.sampleRate/2,now+seconds);
        // The wall clock can run ahead of the audio render thread. Leave the
        // fully open filter connected until the last ramp block has played.
        const finish=()=>{
          const left=now+seconds-context.currentTime;
          if(left<0)effect.close();
          else bed.timer=setTimeout(finish,Math.max(16,left*1000));
        };
        bed.timer=setTimeout(finish,seconds*1000+16);
      };
    }
  }

  function connectSource(input, element) {
    source = transition.connect(input);
    if (element) window.AntesePCM?.setLocal(context,input,{media:[element]});
    source.connect(analyser);
    source.connect(detailAnalyser);
    stereoAnalysis.connect(source);
    source.connect(outputGain);
    gain(true);
  }

  async function prepareRadio(candidate, signal, wait) {
    if (signal.aborted) return null;
    const element = new Audio();
    element.crossOrigin = 'anonymous';
    element.muted = true;
    element.src = candidate.url;
    let timer, cancel;
    const interrupted = new Promise((_, reject) => {
      cancel = () => reject(Error('Radio connection interrupted'));
      signal.addEventListener('abort', cancel, {once:true});
      timer = setTimeout(cancel, wait);
    });
    try {
      await Promise.race([element.play(), interrupted]);
      return element;
    } catch {
      element.pause();
      element.removeAttribute('src');
      element.load();
      return null;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  }

  // Keep the actual media elements so choosing a source never opens a second stream.
  let introSample, introStream, introRequest;
  function releaseIntroMedia(){
    introRequest?.abort();
    introRequest=null;
    for(const element of [introSample?.element,introStream?.element]){
      if(!element)continue;
      element.onended=element.onerror=null;
      element.pause();
      element.removeAttribute('src');
      element.load();
    }
    introSample=introStream=null;
  }
  function prepareIntroMedia(key,stations,onStation){
    releaseIntroMedia();
    const sample=new Audio();
    sample.crossOrigin='anonymous';
    sample.preload='auto';
    sample.src=tracks[key].file;
    sample.load();
    introSample={key,element:sample};
    const request=introRequest=new AbortController();
    let index=0;
    async function tune(){
      while(!request.signal.aborted&&index<stations.length){
        const station=stations[index++];
        const element=await prepareRadio(station,request.signal,4200);
        if(!element)continue;
        if(request.signal.aborted){element.pause();element.removeAttribute('src');element.load();return;}
        introStream={element,station};
        element.onerror=element.onended=()=>{
          element.onerror=element.onended=null;
          introStream=null;
          element.pause();
          element.removeAttribute('src');element.load();
          onStation(null);
          tune();
        };
        onStation(station);
        return;
      }
      if(!request.signal.aborted)onStation(null,true);
    }
    tune();
  }
  async function liveRadio(selection) {
    window.putsMetrics?.request('radio');
    radioRequest?.abort();
    stopSample();
    const request = radioRequest = new AbortController();
    const discovering = typeof selection === 'function';
    pendingStation = discovering ? null : selection;
    message('');
    radioNotice = 'Sintonizando…';
    updateUI();

    let selected, element, radioError;
    try {
      const engineReady = init();
      engineReady.catch(() => {});
      const candidates = discovering ? await selection(request.signal) : [selection];
      await engineReady;
      for (const candidate of candidates) {
        if(introStream?.station.url===candidate.url){
          element=introStream.element;
          element.onerror=element.onended=null;
          introStream=null;
        }else element = await prepareRadio(candidate, request.signal, discovering ? 2600 : 12000);
        if (element || request.signal.aborted) {
          selected = candidate;
          break;
        }
      }
    } catch (error) {
      radioError=error;
      // The current source keeps playing if the catalogue or a candidate is unavailable.
    }
    if (radioRequest !== request) {
      element?.pause();
      element?.removeAttribute('src');
      element?.load();
      return false;
    }
    radioRequest = null;
    pendingStation = null;
    if (!element) {
      window.putsMetrics?.failure('radio',undefined,radioError);
      if (suggested) followVisual();
      radioNotice = '';
      message(text(discovering ? 'Nenhuma rádio do sorteio respondeu. Tente de novo.'
        : 'Esta rádio está indisponível. Tente outra estação.'), 'error');
      updateUI();
      return false;
    }

    disconnect();
    const ticket = generation;
    function unavailable() {
      if (ticket !== generation) return;
      disconnect();
      window.putsMetrics?.failure('radio');
      radioUnavailable = true;
      message(text('Esta rádio está indisponível. Tente outra estação.'), 'error');
      updateUI();
    }
    try {
      kind = 'radio';
      station = selected;
      muted = false;
      connectMedia(element);
      element.onerror = element.onended = unavailable;
      element.muted = false;
      window.putsMetrics?.connected('radio');
      mode = 'live';
      session?.take();
      session?.remember({kind:'radio', station:selected});
      message('');
      updateUI();
      return selected;
    } catch {
      unavailable();
      return false;
    }
  }

  // Reuse the bytes Reprise already fetched for the spectrum. Keep the
  // element silent until a gesture, and release unused previews on exit.
  let repriseSample;
  function prepareReprise(track, bytes, type, signal) {
    if (!repriseLink || !track?.file || track !== tracks[trackKey] ||
        kind !== 'preview' || starting || signal.aborted) return;
    const element = new Audio();
    element.preload = 'auto';
    element.src = URL.createObjectURL(new Blob([bytes], {type}));
    repriseSample = {key:trackKey, element};
    signal.addEventListener('abort', () => {
      if (repriseSample?.element !== element) return;
      repriseSample = null;
      URL.revokeObjectURL(element.src);
      element.removeAttribute('src');
      element.load();
    }, {once:true});
    element.load();
  }

  function prepareExample(element, key, ticket, introMedia) {
    element.muted = muted;
    element.preload = 'auto';
    if(!introMedia)element.crossOrigin = 'anonymous';
    element.loop = Boolean(tracks[key].loop);
    element.onended = () => {
      if (ticket !== generation || standby || transition.pausing) return;
      return liveExample(adjacentExample(1), 0, isMuted(), trackKeys.length, 0, null, null, true);
    };
    const reveal=connectMedia(element);
    element.volume=1;
    if(!introMedia)element.src = tracks[key].file || './assets/audio/' + key + '.mp3';
    return reveal;
  }

  async function liveExample(key, seek = 0, keepMuted = false, attempts = 1, fadeSeconds = repriseActive() ? entryFade : 0, introMedia = null, autoplay = null, sequence = false) {
    if (!Object.hasOwn(tracks, key)) return;
    window.putsMetrics?.request(autoplay?'auto':'example');
    const intro = window.PutsOnboarding;
    // Include playback startup in the welcome fade, just like the visual veil.
    const welcomeBed=introBeds.get(introMedia);
    const revealEnd=welcomeBed?performance.now()+fadeSeconds*1000:null;
    // The welcome bed becomes the demo, so its pending preview analysis still applies.
    const introLoad = intro?.active && introMedia && kind === 'preview' && key === trackKey && key === intro.track
      ? previewLoad : null;
    if (introLoad) previewLoad = null;
    disconnect(autoplay ?? undefined);
    if (introLoad) introAnalysisLoad = {load:introLoad, media:introMedia};
    const ticket = generation;
    kind = 'example';
    trackKey = key;
    picker.value = key;
    muted = keepMuted;
    starting = true;
    updateUI();

    try {
      const engineReady = init();
      engineReady.catch(() => {});
      if(introSample?.key===key){
        if(!introSample.element.error)introMedia=introSample.element;
        introSample=null;
      }
      if (!introMedia && repriseSample?.key === key && !repriseSample.element.error) {
        introMedia = repriseSample.element;
        repriseSample = null;
        url = introMedia.src; // disconnect() now owns the object URL.
      }
      const element = introMedia || new Audio();
      const initialGain = introMedia && !element.paused ? welcomeBed?.level.gain.value??element.volume : 0;
      const reveal=prepareExample(element, key, ticket, introMedia);
      if(fadeSeconds)outputGain.gain.setValueAtTime(initialGain,context.currentTime);
      if (seek > 0) element.currentTime = seek;
      const playing = element.play();
      // A very early tap can precede the silent preview while capture discovery
      // is still running. Fetch just the analysis without restarting the player.
      if (intro?.active && introMedia && key === intro.track && !intro.analysis && !introLoad) {
        const load = new AbortController();
        introAnalysisLoad = {load, media:element};
        loadPreviewAnalysis(key, load);
      }
      if (autoplay) {
        await playing;
        if (ticket !== generation) return;
        if (context.state !== 'running') throw new DOMException('Audio context is suspended', 'NotAllowedError');
      }
      await Promise.all([engineReady, playing]);
      if (ticket !== generation) return;
      if(fadeSeconds){
        const now=context.currentTime;
        outputGain.gain.setValueAtTime(initialGain,now);
        // Keep a short de-click ramp even if the entire reveal elapsed while buffering.
        const remaining=revealEnd==null?fadeSeconds:Math.max(.03,(revealEnd-performance.now())/1000);
        outputGain.gain.linearRampToValueAtTime(isMuted()?0:volume,now+remaining);
        reveal?.(now,remaining);
      }
      mode = 'live';
      audioStart = autoplay || sequence ? 'auto' : 'manual';
      window.putsMetrics?.connected(autoplay?'auto':'example');
      starting = false;
      session?.take(!autoplay);
      if (!autoplay && !sequence) session?.remember({kind:'example', key});
      message('');
      updateUI();
      element.onerror = () => {
        if (ticket !== generation) return;
        disconnect();
        message(text('Não foi possível tocar. Escolha outra música de exemplo.'), 'error');
        updateUI();
      };
    } catch (error) {
      if (ticket !== generation) return;
      if (attempts > 1) return liveExample(adjacentExample(1), 0, keepMuted, attempts - 1, 0, null, null, sequence);
      window.putsMetrics?.failure('example',undefined,error);
      const autoplayBlocked = autoplay && error?.name === 'NotAllowedError';
      if (key === initialKey && (tracks[key].preview !== false || autoplayBlocked)) {
        startPreview(seek, autoplay?.preserveRemote);
      } else {
        disconnect();
        updateUI();
      }
      if (!autoplayBlocked) {
        message(text('Não foi possível tocar. Escolha outra música de exemplo.'), 'error');
      }
    }
  }

  async function startPreview(seek = 0, preserveRemote = false) {
    if (!initialKey || mode === 'remote' || (window.remoteAudio?.waitingForHost && !preserveRemote)) return;
    disconnect({preserveRemote});
    const ticket = generation;
    kind = 'preview';
    visualPaused = false;
    paused = false;
    position = seek;
    clock = performance.now();
    trackKey = initialKey;
    try { localStorage.setItem('puts-last-sample',initialKey); } catch {}
    picker.value = initialKey;
    muted = true;
    mode = 'demo';
    if(tracks[initialKey].preview === false){mode='silence';updateUI();return;}
    const load = previewLoad = new AbortController();
    updateUI();
    return loadPreviewAnalysis(trackKey, load, ticket, seek);
  }

  // Only a current preview ticket may switch the transport into preview mode.
  // A request owned by the demo supplies the history to its existing renderer.
  async function loadPreviewAnalysis(key, load, ticket, seek) {
    try {
      const response = await fetch('./assets/audio/' + key + '-analysis.bin.gz', { signal: load.signal });
      if (!response.ok) throw Error('Preview unavailable');
      const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const intro = window.PutsOnboarding;
      const introDemo = intro?.active && introAnalysisLoad?.load === load && media === introAnalysisLoad.media &&
        (intro.demoMedia === media || document.documentElement.dataset.intro === 'welcome');
      if (ticket !== generation && !introDemo) return;
      const analysis = new PreviewAnalysis(data);
      // The opening can recover missed terrain rows after a seek or a hidden tab.
      if (intro?.active && key === intro.track) intro.analysis = analysis;
      if (ticket !== generation) return;
      preview = analysis;
      position = Math.min(seek, preview.duration - .1);
      clock = performance.now();
      // A silent demo uses the same analysis without becoming a playable source.
      if (kind === 'preview') mode = 'preview';
      groupEngine.reset();
    } catch {
      // The demo signal keeps the stage moving. The sound button already offers the sample.
    } finally {
      if (introAnalysisLoad?.load === load) introAnalysisLoad = null;
      if (ticket === generation) {
        previewLoad = null;
        updateUI();
      }
    }
  }

  function startSynthetic(startPaused = false) {
    kind = 'synthetic';
    mode = 'demo';
    visualPaused = paused = startPaused;
    message('');
    const load = previewLoad = new AbortController();
    updateUI();
    return loadPreviewAnalysis(openingTrack, load, generation, 0);
  }

  $('synthetic').onclick = $('demo').onclick = () => {
    disconnect();
    startSynthetic();
    session?.take(true);
    session?.remember({kind:'synthetic'});
    if (!$('source-panel').hidden) $('source-close').click();
    document.dispatchEvent(new Event('puts-audio-selected'));
  };

  function musicState(live) {
    if (starting || standby || resumeState) return;
    if (kind === 'synthetic') return {kind, volume, lastVolume, muted, paused:pausedNow()};
    if (mode !== 'live' || !media) return;
    const state = {kind, volume, lastVolume, muted, paused:pausedNow(), time:time()};
    if (kind === 'example') return {...state, key:trackKey, suggested};
    if (kind === 'radio') return {...state, station};
    if (kind === 'ambient') {
      const mix = Array.from(layers, ([key, layer]) => ({key, time:layer.audio.currentTime}));
      return {...state, layers:mix};
    }
    if (kind === 'file') {
      const file = localMusicState(live);
      if (file) return {...state, ...file, name:fileName};
    }
  }

  function pauseMedia() {
    for (const layer of layers.values()) layer.audio.pause();
    media?.pause();
  }

  function fadeTo(value, seconds = fadeSeconds) {
    const param = outputGain.gain, now = context.currentTime;
    const level = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(level, now);
    param.linearRampToValueAtTime(value, now + seconds);
  }

  function yieldPlayback() {
    handoff = null;
    if (standby) return;
    radioRequest?.abort();
    radioRequest = pendingStation = null;
    radioNotice = '';
    stopSample();
    stagePreview?.release().pause();
    if (starting || mode === 'silence' || stream || mode === 'remote') {
      // Never send "stop" to the separate capture window during a handoff.
      disconnect({preserveRemote:true});
    }
    window.remoteAudio?.leave();
    transition.clear();
    standby = true;
    visualPaused = true;
    if (usesPreviewClock()) {
      position = time();
      paused = true;
    }
    if (localPreview && media) {
      gain(true);
      pauseMedia();
    } else if (media && !media.paused) {
      fadeTo(0);
      pauseTimer = setTimeout(pauseMedia, fadeSeconds * 1000 + 20);
    }
    updateUI();
  }

  function seekMedia(element, offset) {
    // The outgoing tab keeps playing during download. Recalculate the seek
    // when metadata arrives, before the first audible frame.
    const state = resumeState;
    function align() {
      const elapsed = !state.paused && state.liveAt ? Math.max(0, Date.now()-state.liveAt)/1000 : 0;
      const at = offset + elapsed;
      element.currentTime = element.loop && element.duration > 0 ? at % element.duration : at;
    }
    align();
    if (state.liveAt && !state.paused && element.readyState === 0) {
      element.addEventListener('loadedmetadata', align, {once:true});
    }
  }

  function reconnectAudio(state) {
    const file = state.kind === 'file';
    const mic = state.kind === 'mic';
    reconnectSource = {
      file,
      icon: file ? 'i-audio-file' : mic ? 'i-audio-mic' : 'i-audio-computer',
      label: () => file ? state.name : text(mic ? 'Microfone' : 'Áudio do computador'),
      connect: file ? () => window.captureGuide.openFiles() : () => capture(state.kind)
    };
    return startSynthetic();
  }

  async function restoreMusic(state, preserveRemote, {manual = false, wait = false, linked = false} = {}) {
    disconnect({preserveRemote});
    if (state.reconnect) return reconnectAudio(state);
    linkedTrack = linked;
    const ticket = generation;
    suggested = state.kind === 'example' && state.suggested === true && !!tracks[state.key]?.score;
    if (suggested && state.key !== scoreKey()) state = {...state, key:scoreKey(), time:0, liveAt:0};
    volume = state.volume;
    lastVolume = state.lastVolume;
    volumeChosen = true;
    muted = state.muted;
    if (state.kind === 'synthetic') {
      startSynthetic(state.paused);
      if (!wait) session?.take(manual);
      return;
    }
    kind = state.kind;
    audioStart = 'restore';
    resumeState = state;
    starting = true;
    // resume() can stay pending until a gesture. Prepare the media graph
    // synchronously, but only transfer control once play() actually succeeds.
    const ready = init();
    ready.catch(()=>{});
    try {
      if (kind === 'file') {
        const track = await restoreLocalFile(state,ticket);
        if (ticket !== generation) return;
        fileName = track.name;
        seekMedia(media, state.time);
      } else if (kind === 'ambient') {
        connectSource(context.createGain());
        for (const item of state.layers) addLayer(item.key, item.time);
        syncLayers();
      } else if (kind === 'radio') {
        station = state.station;
        const element = new Audio();
        element.crossOrigin = 'anonymous';
        connectMedia(element);
        element.src = station.url;
      } else {
        picker.value = trackKey = state.key;
        prepareExample(new Audio(), trackKey, ticket);
        seekMedia(media, state.time);
      }
      if (kind === 'radio' || kind === 'example') {
        media.onerror = () => {
          if (ticket !== generation) return;
          disconnect({preserveRemote});
          message(text(state.kind === 'radio' ? 'Esta rádio está indisponível. Tente outra estação.'
            : 'Não foi possível tocar. Escolha outra música de exemplo.'), 'error');
          updateUI();
        };
        if (kind === 'radio') media.onended = media.onerror;
      }
      mode = 'live';
      if (state.paused || wait) {
        starting = false;
        visualPaused = true;
        standby = wait;
        resumeState = null;
        if (!standby) session.take(manual);
        updateUI();
        return;
      }
      updateUI();
      await playPrepared(manual, ready);
    } catch {
      if (ticket !== generation) return;
      disconnect({preserveRemote});
      if (localPreview && state.kind === 'file' && state.name) return reconnectAudio(state);
      message(text('Não foi possível retomar a reprodução. Selecione uma música para tentar novamente.'), 'error');
      updateUI();
    }
  }

  async function playPrepared(manual, ready = init(), smooth = false) {
    const ticket = generation;
    clearTimeout(pauseTimer);
    const rememberLink = manual && linkedTrack;
    standby = false;
    starting = true;
    outputGain.gain.cancelScheduledValues(context.currentTime);
    outputGain.gain.setValueAtTime(0,context.currentTime);
    try {
      ready.catch(()=>{});
      await resumeMedia();
      if (ticket !== generation) return;
      if (!manual && context.state !== 'running') throw new DOMException('Autoplay blocked','NotAllowedError');
      await ready;
      if (ticket !== generation) return;
      starting = visualPaused = false;
      resumeState = null;
      session?.take(manual);
      if (rememberLink && trackKey) session?.remember(suggested ? {kind:'suggested'} : {kind:'example', key:trackKey});
      linkedTrack = false;
      if (smooth) {
        transition.run(true);
        gain(true);
      } else fadeTo(isMuted() ? 0 : volume, repriseActive() ? entryFade : fadeSeconds);
      if (manual && !suggested) flashPlayback('play');
      message('');
    } catch (error) {
      if (ticket !== generation) return;
      pauseMedia();
      starting = false;
      visualPaused = true;
      if (error.name !== 'NotAllowedError') {
        message(text('Não foi possível retomar a reprodução. Selecione uma música para tentar novamente.'), 'error');
      }
    }
    updateUI();
  }

  async function startOpeningPreview(seek = 0, preserveRemote = false) {
    if (mode === 'remote' || standby) return;
    if (!initialKey) return;
    const discovering = window.remoteAudio?.waitingForHost;
    if (localPreview && silentVisual()) return startSynthetic();
    if (session && !window.PutsOnboarding?.active && (localPreview || !window.PutsOnboarding?.firstVisit) && !silentVisual()) {
      const ticket = generation;
      const state = await session.latest();
      if (ticket !== generation || standby || radioRequest) return;
      // A live player can answer immediately, while the independent capture
      // host is still being discovered. A disk checkpoint waits for the host.
      const hasTrack = Object.hasOwn(tracks, requestedTrack);
      if (localPreview && !state && !hasTrack) return startSynthetic();
      if (discovering && !state?.liveAt) return;
      if (state) {
        preserveRemote ||= discovering;
        const wait = localPreview && (document.hidden || Boolean(state.liveAt) || await session.otherPlayer());
        if (ticket !== generation || standby || radioRequest) return;
        pickedAudio = true;
        if (hasTrack && (!localPreview || params.has('track')) &&
            (state.kind !== 'example' || requestedTrack !== state.key || suggestedLink !== !!state.suggested)) {
          const linked = {kind:'example', key:requestedTrack, suggested:suggestedLink, time:0,
            volume:state.volume, lastVolume:state.lastVolume, muted:state.muted, paused:false};
          return restoreMusic(linked, preserveRemote, {wait, linked:true});
        }
        return restoreMusic(state, preserveRemote, {wait});
      }
    }
    const onboarding = window.PutsOnboarding;
    // The welcome spectrum can play while the capture host is still replying.
    // Keep discovery alive so a late host can take over the preview.
    if (discovering && !onboarding?.active) return;
    if (suggestedLink) return restoreMusic(scoreState(scoreKey()), preserveRemote, {linked:true});
    const openingPreview = startPreview(seek, preserveRemote || discovering);
    if (!initialKey || !onboarding || onboarding.firstVisit || onboarding.active || localPreview) return openingPreview;
    const ticket = generation;
    await openingPreview;
    if (ticket !== generation || kind !== 'preview' || paused || silentVisual() ||
        window.remoteAudio?.waitingForHost) return;
    const at = tracks[initialKey].preview === false ? 0 : time();
    return liveExample(initialKey, at, false, 1, entryFade, null, {preserveRemote});
  }

  function resumeMedia() {
    if (!layers.size) return media.play();
    return Promise.all([...layers.values()].map(layer=>layer.audio.play()));
  }

  async function unmute() {
    if (window.PutsOnboarding?.active && document.documentElement.dataset.intro === 'welcome') return;
    if (starting) return;
    // Listening in Reprise is one action even when a saved session is
    // both paused and muted. Resume the existing element at its playhead.
    const listen = repriseActive() && (kind === 'preview' || kind === 'example' || kind === 'file');
    if (pausedNow() && !listen) return toggle();
    if (!hasPlayerAudio()) return;
    if (!isMuted() && !pausedNow()) return;
    const fromStage = document.activeElement === stageMute;
    if (volume === 0) volume = lastVolume;
    if (kind === 'preview') {
      const at=repriseLink && repriseActive() ? 0 : time(),bed=stagePreview?.release();
      if(!volumeChosen&&!window.PutsOnboarding?.active)volume=lastVolume=1;
      await liveExample(trackKey,at,false,1,entryFade,bed);
    } else if (media) {
      const ticket = generation;
      media.muted = false;
      muted = false;
      if (pausedNow()) {
        transition.clear();
        pausedBySpace = false;
        return playPrepared(true);
      }
      gain(false, true);
      try {
        await Promise.all([init(), media.paused ? resumeMedia() : undefined]);
        if (ticket !== generation) return;
        visualPaused = false;
        session?.take();
        message('');
      } catch {
        if (ticket !== generation) return;
        muted = true;
        gain();
        message(text('Não foi possível retomar a reprodução. Selecione uma música para tentar novamente.'), 'error');
      }
      updateUI();
    }
    if (fromStage && stageMute.hidden && !mute.disabled && document.activeElement === document.body) mute.focus();
  }

  function finishPause(fromShortcut = false) {
    pausedBySpace = fromShortcut;
    if (usesPreviewClock()) {
      position = time();
      paused = true;
    }
    if (media) pauseMedia();
    visualPaused = true;
    session?.save();
    updateUI();
  }

  // A standby tab may still show an older track or even the silent signal.
  // Ask again inside the gesture, so a switch follows the current playhead.
  async function followPlayer(explicit) {
    const ticket = generation;
    const request = handoff = session.latest();
    init().catch(()=>{});
    const latest = await request;
    if (handoff !== request || ticket !== generation) return;
    handoff = null;
    if (latest) {
      if (!explicit && latest.paused) return;
      return restoreMusic({...latest, paused:false}, true, {manual:true});
    }
    if (media) return playPrepared(true);
    standby = false;
    if (kind === 'synthetic') return toggle();
    if (localPreview && kind === 'none') return startSynthetic();
  }

  async function toggle({smooth = false} = {}) {
    if (starting) return;
    showAudioInvite = false;
    smooth ||= pausedBySpace;
    pausedBySpace = false;
    if (localPreview && standby && !linkedTrack) return followPlayer(true);
    if (transition.pausing) {
      // A second press can arrive before or after the media stopped.
      transition.run(true);
      flashPlayback('play');
      if (media?.paused) {
        const ticket = generation;
        try { await resumeMedia(); }
        catch {
          if (ticket !== generation || transition.pausing) return;
          transition.clear();
          return finishPause();
        }
      }
      session?.save();
    } else if (!pausedNow()) {
      flashPlayback('pause');
      if (!smooth) {
        transition.clear();
        return finishPause();
      }
      transition.run(false, pauseMedia, ()=>finishPause(true));
      session?.save();
    } else if (media) {
      if (!localPreview && (standby || resumeState?.liveAt)) return followPlayer(true);
      return playPrepared(true, init(), smooth);
    } else {
      if (usesPreviewClock()) {
        if (position >= duration()) position = 0;
        paused = false;
        clock = performance.now();
      }
      visualPaused = false;
      if (smooth) transition.run(true);
      flashPlayback('play');
      session?.save();
    }
    updateUI();
  }

  function adjacentExample(by) {
    const key = trackKey || initialKey;
    return trackKeys[(trackKeys.indexOf(key) + by + trackKeys.length) % trackKeys.length];
  }

  function step(by) {
    const playback = liveExample(adjacentExample(by), 0, isMuted());
    $('source-close')?.click();
    return playback;
  }

  localPlay.onclick = toggle;
  reprisePlay.onclick = () => isMuted() || pausedNow() ? unmute() : toggle();
  $('local-stop').onclick = () => stopLocalPlayback(text('Áudio parado.'));
  localProgress.oninput = () => {
    if (kind !== 'file' || !media || localProgress.disabled) return;
    media.currentTime = Number(localProgress.value);
    session?.save();
    updateUI();
  };

  picker.onchange = () => liveExample(picker.value);
  if (previous) previous.onclick = () => step(-1);
  if (next) next.onclick = () => step(1);

  let volumeDrag,volumeDelay;
  volumeControl.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='mouse'||mute.disabled)return;
    clearTimeout(volumeDelay);
    volumeDelay=setTimeout(()=>{if(!mute.disabled)volumePopover.hidden=false;},240);
  });
  volumeControl.addEventListener('pointerleave',()=>{
    clearTimeout(volumeDelay);
    volumeDelay=setTimeout(()=>{
      if(!volumeDrag&&!volumeControl.contains(document.activeElement))volumePopover.hidden=true;
    },320);
  });
  let draggedVolume = false;
  mute.addEventListener('pointerdown', event => {
    draggedVolume = false;
    if (mute.disabled || !event.isPrimary || event.pointerType === 'mouse') return;
    volumeDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: volume * 100 };
    mute.setPointerCapture(event.pointerId);
  });
  mute.addEventListener('pointermove', event => {
    if (mute.disabled || volumeDrag?.id !== event.pointerId) return;
    const x = event.clientX - volumeDrag.x;
    const y = volumeDrag.y - event.clientY;
    if (!draggedVolume) {
      if (Math.hypot(x, y) < 6) return;
      draggedVolume = true;
      volumeDrag.horizontal = Math.abs(x) >= Math.abs(y);
    }
    volumePopover.hidden = false;
    setVolume(volumeDrag.start + (volumeDrag.horizontal ? x : y) / 1.4);
  });
  mute.addEventListener('lostpointercapture', () => { volumeDrag = null; });
  volumeControl.addEventListener('wheel', event => {
    if (mute.disabled || event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    volumePopover.hidden = false;
    const units = event.deltaMode === 0 ? .05 : 2;
    const change = Math.min(10, Math.max(1, Math.round(Math.abs(event.deltaY) * units)));
    setVolume(volume * 100 - Math.sign(event.deltaY) * change);
  }, { passive: false });
  volumeSlider.oninput = () => setVolume(Number(volumeSlider.value));
  volumeControl.addEventListener('keydown', event => {
    if (event.target === mute && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      volumePopover.hidden = false;
      volumeSlider.focus();
    } else if (event.key === 'Escape' && !volumePopover.hidden) {
      event.stopPropagation();
      volumePopover.hidden = true;
      mute.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!volumePopover.hidden && !volumeControl.contains(event.target)) volumePopover.hidden = true;
  });
  volumeControl.addEventListener('focusout', event => {
    if (event.relatedTarget && !volumeControl.contains(event.relatedTarget)) volumePopover.hidden = true;
  });

  mute.onclick = event => {
    if (draggedVolume && event?.detail) return;
    stopSample();
    if(stagePreview&&!stagePreview.audio.paused){
      position=time();
      clock=performance.now();
      stagePreview.release().pause();
      updateUI();
      return;
    }
    if (isMuted() || pausedNow()) {
      unmute();
    } else {
      muted = true;
      gain();
      session?.save();
      updateUI();
    }
  };
  stageMute.onclick = () => {
    if (mode === 'silence' && initialKey && !starting && !window.remoteAudio?.waitingForHost) {
      return liveExample(initialKey);
    }
    return unmute();
  };
  document.addEventListener('avs-preset-loaded', updateUI);
  document.addEventListener('avs-preset-presented', event => {
    if (!event.detail.value) return;
    scoreVisual = event.detail.value;
    followVisual();
  });

  // Focus, reloads, hover and programmatic events must not steal playback.
  // Audio controls and shortcuts already handle their own explicit gestures.
  function interact(event) {
    if (!event.isTrusted || document.hidden || starting || handoff || silentVisual()) return;
    if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        ['Alt','Control','Meta','Shift'].includes(event.key) || ['Space','KeyM'].includes(event.code))) return;
    if (event.type === 'pointerdown' && (!event.isPrimary || event.button !== 0)) return;
    if (event.target.closest?.('#reprise-tools>button,#music-mute,#local-player,#source-panel,#unmute-stage,#music-prev,#music-next,#resume-audio')) return;
    if (standby && !linkedTrack) return followPlayer(false);
    if (standby || resumeState) return playPrepared(true);
    if (kind === 'preview' && !paused && !event.target.closest?.('#track-picker,#fullscreen-track-picker')) unmute();
  }
  if (localPreview) {
    for (const type of ['pointerdown','keydown','wheel']) {
      window.addEventListener(type, interact, {capture:true, passive:true});
    }
  }

  let pointer;
  const stage = $('stage');
  stage.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) pointer = event;
  });
  stage.addEventListener('pointerup', event => {
    if (pointer?.pointerId !== event.pointerId) return;
    const tapped = Math.hypot(event.clientX - pointer.clientX, event.clientY - pointer.clientY) < 6;
    pointer = null;
    if (tapped && !silentVisual() && !handoff) {
      if (typeof state !== 'undefined' && state?.handlesStageTap) {
        const rect = stage.getBoundingClientRect();
        if (state.handlesStageTap((event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height)) return;
      }
      unmute();
    }
  });
  stage.addEventListener('pointercancel', () => { pointer = null; });
  window.avsPlayer = {
    audition, repriseTrack:requestedTrack==='pulso-v11'?requestedTrack:repriseTrack, prepareReprise,
    get canAudition(){ return mode==='live' && !!transition.input && !!outputGain; },
    onDisconnect, connectSource, toggle, unmute, startPreview: startOpeningPreview, previewSample, previewRadio, stopSample,
    toggleSound, hasSound:key=>layers.has(key),
    get stormTime() {
      return layers.get('storm')?.audio.currentTime;
    },
    selectExample: liveExample, prepareIntroBed,
    selectRadio: liveRadio, prepareIntroMedia, releaseIntroMedia,
    get audioKind() { return kind === 'file' ? 'local' : kind; },
    get audioStart() { return audioStart; },
    get suggestedMusic() { return suggested; },
    get currentStation() { return station; },
    get pendingStation() { return pendingStation; },
    get analysisTrack() { return preview && tracks[kind === 'synthetic' ? openingTrack : trackKey]; },
    get currentTrack() { return tracks[trackKey] || window.PutsAmbiences?.[trackKey]; },
    sampleEnergy(key, lo, hi) {
      const session=sampleSession;
      if(session?.button?.dataset.samplePlaying && session.button.dataset.sampleKey===key && session.analyser){
        const hz=context.sampleRate/session.analyser.fftSize;
        let peak=0;
        for(let i=Math.max(1,Math.floor(lo/hz));i<Math.min(session.bins.length,Math.ceil(hi/hz));i++)peak=Math.max(peak,session.bins[i]);
        return peak/255;
      }
      return !session&&key===trackKey&&!pausedNow()?a.energy(lo,hi):0;
    },
    refreshSampleSpectrum() {
      sampleSession?.analyser?.getByteFrequencyData(sampleSession.bins);
    },
    get playbackTime() { return time(); },
    get isMuted() { return hasPlayerAudio() && isMuted(); },
    get sequenceTrack() { return kind === 'example' || kind === 'file' ? media : null; },
    get previewing() { return !!sampleSession?.playing; },
    get isPlaying() { return !sampleSession?.playing && hasPlayerAudio() && !pausedNow() && !isMuted() && context?.state === 'running' && mode === 'live'; },
    get visualPaused() { return visualPaused; },
    get motionSpeed() { return visualPaused ? 0 : transition.speed(); },
    get pausing() { return transition.pausing; },
    get isPaused() { return pausedNow(); },
    saveMusic: () => session?.save(),
    forgetMusic: () => session?.clear(),
    resetAudioSelection: () => session?.remember(null),
    get reconnectSource() { return reconnectSource; },
    rememberCapture: kind => session?.remember({kind}),
    externalStarted(manual = true) {
      session?.take(manual);
      if (manual && stream) session?.remember({kind:a.captureKind});
      updateUI();
    },
    fileStarted(name) {
      kind = 'file';
      fileName = name;
      muted = false;
      visualPaused = false;
      session?.take();
      session?.remember({kind:'file', name});
      gain(false, true);
      updateUI();
    },
    read() {
      if (!preview || !usesPreviewClock()) return null;
      const at = time();
      let seconds=at;
      if(at>=duration()&&!paused){
        seconds=position=0;
        clock=performance.now();
        groupEngine.reset();
      }
      const opening=window.PutsOnboarding?.openingMedia;
      // Slow the welcome spectrum independently of the audible track.
      return preview.read(opening?opening.visualTime%preview.duration:seconds);
    },
    refresh: updateUI
  };
  document.addEventListener('puts-language-change', updateUI);
  setInterval(() => { updateUI(); session?.save(false); }, 250);
  updateUI();
  // Restoring a station or mix notifies the source panel and its translations.
  function openPlayer() {
    if (mode === 'remote') session?.take(false);
    else if (mode === 'silence') startOpeningPreview(window.PutsOnboarding?.active ? window.PutsOnboarding.offset : 0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',openPlayer,{once:true});
  else openPlayer();
})();
