(() => {
  const tracks = window.PutsTracks || {};
  const trackKeys = Object.keys(tracks);
  const params = new URLSearchParams(location.search);
  const requestedTrack = window.PutsOnboarding?.active ? 'see-sound'
    : params.get('track') || (params.get('preset') === 'see-sound' ? 'see-sound' : null);
  const initialKey = Object.hasOwn(tracks, requestedTrack) ? requestedTrack
    : tracks['beethoven-five'] ? 'beethoven-five' : trackKeys[0];
  const picker = $('example-track');
  const trackPicker = $('track-picker');
  const stageMute = $('unmute-stage');
  const mute = $('music-mute');
  const previous = $('music-prev');
  const next = $('music-next');
  const text = (source) => window.PutsI18n?.t(source) ?? source;
  let preview, previewLoad, clock = performance.now(), position = 0;
  let paused = false, muted = true, visualPaused = false, starting = false;
  let volume = .4, lastVolume = volume, kind = 'none', trackKey, fileName = '';
  const localPlayer = $('local-player');
  const localPlay = $('local-play');
  const localProgress = $('local-progress');
  let sampleSession=null;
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
  async function previewSample(key, button) {
    stopSample();
    if(!tracks[key]||key===trackKey||!context||context.state!=='running'||isMuted()||stream||mode==='remote')return;
    const audio=new Audio();audio.crossOrigin='anonymous';audio.preload='auto';
    const node=context.createMediaElementSource(audio),level=context.createGain();
    level.gain.value=0;node.connect(level);level.connect(context.destination);
    const session=sampleSession={audio,source:node,gain:level,button};
    if(button?.querySelector?.('.sample-spectrum')){
      session.analyser=context.createAnalyser();
      session.analyser.fftSize=4096;
      session.bins=new Uint8Array(session.analyser.frequencyBinCount);
      node.connect(session.analyser);
    }
    audio.src=tracks[key].file||'./assets/audio/'+key+'.mp3';
    try {
      await audio.play();
      if(sampleSession!==session)return;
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
    picker.replaceChildren(...trackKeys.map(key => new Option(tracks[key].name, key)));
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

  function duration() {
    if (kind === 'preview') return preview?.duration || tracks[trackKey]?.duration || 0;
    if (media && Number.isFinite(media.duration)) return media.duration;
    return tracks[trackKey]?.duration || 0;
  }

  function time() {
    if (kind === 'preview') {
      if (tracks[trackKey]?.preview === false) return 0;
      if(!preview)return 0;
      return Math.min(duration(), position + (paused ? 0 : (performance.now() - clock) / 1000));
    }
    return media?.currentTime || 0;
  }

  const pausedNow = () => kind === 'preview' ? paused : media ? media.paused : visualPaused;
  const isMuted = () => muted || volume === 0;
  const hasLocalMusic = () => kind === 'preview' || kind === 'example' || kind === 'file';

  function gain(immediate = false) {
    if (!outputGain) return;
    const target = isMuted() || sampleSession ? 0 : volume;
    const now = context.currentTime;
    outputGain.gain.cancelScheduledValues(now);
    if (immediate) outputGain.gain.setValueAtTime(target, now);
    else outputGain.gain.setTargetAtTime(target, now, .05);
  }

  function updateUI() {
    const external = mode === 'remote' || Boolean(stream);
    const sample = Boolean(trackKey);
    const track = tracks[trackKey];
    const canUnmute = !external && hasLocalMusic() && isMuted() && !starting;
    const isPaused = pausedNow();

    localPlayer.hidden = kind !== 'file' || !media;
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
    document.body.dataset.externalAudio = String(external);
    document.body.dataset.audioMuted = String(canUnmute);
    document.body.dataset.visualPaused = String(visualPaused);
    stageMute.hidden = !canUnmute;
    const sourceTitle = mode === 'remote' ? text('Áudio compartilhado')
      : stream ? (a.captureKind === 'system' ? text('Áudio do computador') : text('Microfone'))
        : mode === 'demo' ? text('Sinal sintético') : text('Nenhum áudio conectado');
    $('track-title').toggleAttribute('data-i18n-ignore', Boolean(track || fileName));
    const title = (track?.translate ? text(track.name) : track?.name) || fileName || sourceTitle;
    setText('track-title', title);
    setText('fullscreen-source-title', title);
    setText('fullscreen-source-kind', sample ? text('♫ Música de exemplo')
      : kind === 'file' ? text('♫ Seu arquivo') : text('Fonte de áudio'));
    setText('track-credit', track ? `${track.author} · ${text(track.license)}`
      : external ? text('O som continua na fonte original')
        : kind === 'file' ? text('Arquivo do seu computador') : '');
    setText('source-label', sample ? text('♫ Música de exemplo')
      : kind === 'file' ? text('♫ Seu arquivo')
        : external ? text('♫ Áudio de aba ou do computador') : text('♫ Escolher áudio'));

    mute.disabled = external || !hasLocalMusic() || starting;


    if (previous) previous.disabled = external || kind === 'file' || trackKeys.length < 2;
    if (next) next.disabled = external || kind === 'file' || trackKeys.length < 2;
    setButton(mute, isMuted() ? 'mute' : 'sound', isMuted() ? text('Ligar som') : text('Silenciar'));
    setText('playback-status', starting || previewLoad ? text('Carregando…')
      : isPaused ? text('Pausado')
        : external ? text('Ao vivo')
          : isMuted() && hasLocalMusic() ? text('Sem som')
            : hasLocalMusic() ? text('Tocando') : text('Nenhum áudio conectado'));
  }

  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  function onDisconnect() {
    localPlayer.hidden = true;
    stopSample();
    previewLoad?.abort();
    previewLoad = null;
    kind = 'none';
    trackKey = null;
    fileName = '';
    preview = null;
    position = 0;
    paused = false;
    visualPaused = false;
    starting = false;
  }

  async function liveExample(key, seek = 0, keepMuted = false) {
    if (!Object.hasOwn(tracks, key)) return;
    disconnect();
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
      const element = new Audio();
      element.muted = keepMuted;
      element.preload = 'auto';
      element.crossOrigin = 'anonymous';
      element.loop = false;
      media = element;
      source = context.createMediaElementSource(element);
      source.connect(analyser);
      source.connect(detailAnalyser);
      stereoAnalysis.connect(source);
      source.connect(outputGain);
      gain(true);
      element.src = tracks[key].file || './assets/audio/' + key + '.mp3';
      if (seek > 0) element.currentTime = Math.min(seek, tracks[key].duration - .1);
      await Promise.all([engineReady, element.play()]);
      if (ticket !== generation) return;
      mode = 'live';
      starting = false;
      message('');
      updateUI();
      element.onerror = () => {
        if (ticket !== generation) return;
        disconnect();
        message(text('Não foi possível tocar. Escolha outra música de exemplo.'));
        updateUI();
      };
    } catch {
      if (ticket !== generation) return;
      if (key === initialKey && tracks[key].preview !== false) {
        startPreview(seek);
      } else {
        disconnect();
        updateUI();
      }
      message(text('Não foi possível tocar. Escolha outra música de exemplo.'));
    }
  }

  async function startPreview(seek = 0, preserveRemote = false) {
    if (!initialKey || mode === 'remote' || window.remoteAudio?.waitingForHost) return;
    disconnect({preserveRemote});
    const ticket = generation;
    kind = 'preview';
    visualPaused = false;
    paused = false;
    position = seek;
    clock = performance.now();
    trackKey = initialKey;
    picker.value = initialKey;
    muted = true;
    mode = 'demo';
    if(tracks[initialKey].preview === false){mode='silence';updateUI();return;}
    previewLoad = new AbortController();
    updateUI();
    try {
      const response = await fetch('./assets/audio/' + trackKey + '-analysis.bin.gz', { signal: previewLoad.signal });
      if (!response.ok) throw Error('Preview unavailable');
      const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      if (ticket !== generation) return;
      preview = new PreviewAnalysis(data);
      position = Math.min(seek, preview.duration - .1);
      clock = performance.now();
      mode = 'preview';
      groupEngine.reset();
    } catch {
      if (ticket === generation) message(text('Prévia visual. Clique em Ligar som para ouvir o exemplo.'));
    } finally {
      if (ticket === generation) {
        previewLoad = null;
        updateUI();
      }
    }
  }

  async function unmute() {
    if (window.PutsOnboarding?.active && document.documentElement.dataset.intro === 'welcome') return;
    if (starting || !hasLocalMusic() || !isMuted()) return;
    const fromStage = document.activeElement === stageMute;
    if (volume === 0) {
      volume = lastVolume || .4;

    }
    if (kind === 'preview') {
      await liveExample(trackKey, time());
    } else if (media) {
      const ticket = generation;
      media.muted = false;
      muted = false;
      gain();
      try {
        await Promise.all([init(), media.paused ? media.play() : undefined]);
        if (ticket !== generation) return;
        visualPaused = false;
        message('');
      } catch {
        if (ticket !== generation) return;
        muted = true;
        gain();
        message(text('Não foi possível retomar a reprodução. Selecione uma música para tentar novamente.'));
      }
      updateUI();
    }
    if (fromStage && stageMute.hidden && !mute.disabled && document.activeElement === document.body) mute.focus();
  }

  async function toggle() {
    if (starting) return;
    if (kind === 'preview') {
      position = time();
      paused = !paused;
      clock = performance.now();
      visualPaused = paused;
      if (position >= duration()) position = 0;
    } else if (media) {
      const ticket = generation;
      if (media.paused) {
        try {
          await Promise.all([init(), media.play()]);
          if (ticket !== generation) return;
          visualPaused = false;
        } catch {
          if (ticket !== generation) return;
          message(text('Não foi possível retomar a reprodução. Selecione uma música para tentar novamente.'));
        }
      } else {
        media.pause();
        visualPaused = true;
      }
    } else {
      visualPaused = !visualPaused;
    }
    updateUI();
  }

  function step(by) {
    const current = trackKeys.indexOf(trackKey || initialKey);
    const selected = trackKeys[(current + by + trackKeys.length) % trackKeys.length];
    const playback = liveExample(selected, 0, isMuted());
    $('source-close')?.click();
    return playback;
  }

  localPlay.onclick = toggle;
  $('local-stop').onclick = () => stopLocalPlayback(text('Áudio parado.'));
  localProgress.oninput = () => {
    if (kind !== 'file' || !media || localProgress.disabled) return;
    media.currentTime = Number(localProgress.value);
    updateUI();
  };

  picker.onchange = () => liveExample(picker.value);
  if (previous) previous.onclick = () => step(-1);
  if (next) next.onclick = () => step(1);

  mute.onclick = () => {
    stopSample();
    if (isMuted()) {
      unmute();
    } else {
      muted = true;
      gain();
      updateUI();
    }
  };
  stageMute.onclick = unmute;

  let pointer;
  const stage = $('stage');
  stage.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) pointer = event;
  });
  stage.addEventListener('pointerup', event => {
    if (pointer?.pointerId !== event.pointerId) return;
    const tapped = Math.hypot(event.clientX - pointer.clientX, event.clientY - pointer.clientY) < 6;
    pointer = null;
    if (tapped) unmute();
  });
  stage.addEventListener('pointercancel', () => { pointer = null; });
  window.avsPlayer = {
    onDisconnect, toggle, unmute, startPreview, previewSample, stopSample,
    selectExample: liveExample,
    get currentTrack() { return tracks[trackKey]; },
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
    get isPlaying() { return hasLocalMusic() && !pausedNow() && !isMuted() && context?.state === 'running' && mode === 'live'; },
    get visualPaused() { return visualPaused; },
    get isPaused() { return pausedNow(); },
    fileStarted(name, index, count) {
      const previousFile = $('local-prev'), nextFile = $('local-next');
      previousFile.disabled = index <= 0;
      nextFile.disabled = index >= count - 1;
      previousFile.onclick = () => playLocalFile(index - 1);
      nextFile.onclick = () => playLocalFile(index + 1);
      kind = 'file';
      fileName = name;
      muted = false;
      visualPaused = false;
      gain();
      updateUI();
    },
    read() {
      if (!preview || kind !== 'preview') return null;
      const at = time();
      if (at < duration() || paused) return preview.read(at);
      position = 0;
      clock = performance.now();
      groupEngine.reset();
      return preview.read(0);
    },
    refresh: updateUI
  };
  document.addEventListener('puts-language-change', updateUI);
  setInterval(updateUI, 250);
  updateUI();
  startPreview();
})();
