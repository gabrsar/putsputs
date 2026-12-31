(() => {
  const storageKey = 'avs-persistent-audio';
  const popupName = 'avs-capture:' + location.origin;
  const text = (source) => window.PutsI18n?.t(source) ?? source;
  let channel, active = false;
  try {
    channel = new BroadcastChannel('avs-audio-v1');
    active = sessionStorage.getItem(storageKey) === 'yes';
  } catch {
    // Browser storage and local communication can be disabled independently.
  }
  // Discover the live host even when session storage was lost or a new tab opens.
  let discovering = Boolean(channel);
  let restoring = discovering;
  let latest, popup, pending = false, running = false, connected = false;
  let sourceType = null;
  let lastRequest = 0, lastReply = 0;
  let state = 'Captura persistente inativa';
  let pcmHost = null;

  function selectPCM(host) {
    if (host === pcmHost) return;
    pcmHost = host;
    window.AntesePCM?.setRemote(host === null ? null : (deliver, report) => {
      if (!host || !crypto.randomUUID) {
        report({ state: 'limited' });
        return;
      }
      const reader = crypto.randomUUID();
      const transport = new BroadcastChannel('avs-antese-pcm-v1:' + reader);
      let lastContact = performance.now();
      report({ state: 'waiting' });
      transport.onmessage = ({ data }) => {
        lastContact = performance.now();
        if (data?.type === 'status') report(data.status);
        if (data?.type === 'chunk') {
          transport.postMessage({ type: 'ack', sequence: data.sequence });
          const { source, sampleRate } = data.chunk;
          report({ state: 'live', source, sampleRate });
          deliver(data.chunk);
        }
      };
      function renew() {
        if (performance.now() - lastContact > 4000) report({ state: 'unavailable' });
        channel.postMessage({ type: 'antese-pcm-listen', host, reader });
      }
      const interval = setInterval(renew, 1000);
      renew();
      return () => {
        clearInterval(interval);
        transport.postMessage({ type: 'stop' });
        transport.close();
      };
    });
  }

  function remember(value) {
    try { sessionStorage.setItem(storageKey, value ? 'yes' : 'no'); } catch {}
  }

  function clear() {
    selectPCM(null);
    active = false;
    discovering = false;
    restoring = false;
    connected = false;
    running = false;
    pending = false;
    latest = null;
    sourceType = null;
    state = 'Captura persistente inativa';
    remember(false);
  }

  function restorePreview() {
    if (!restoring) return;
    restoring = false;
    // A slow/background host is not a request to stop its MediaStream.
    if (mode === 'silence') window.avsPlayer?.startPreview(0, true);
  }

  const remote = {
    get state() { return text(state); },
    get needsResume() { return connected && !running; },
    get waitingForHost() { return restoring; },
    get connected() { return connected; },
    get recordingTrack() {
      if (!connected || !running || !popup || popup.closed) return null;
      try { return popup.putsCaptureAudioTrack?.() ?? null; } catch { return null; }
    },
    get sourceType() { return connected ? sourceType : null; },
    open() {
      if (!channel) {
        message(text('A conexão com a janela de captura está indisponível. Compartilhe áudio diretamente nesta página.'), 'error');
        return;
      }
      const target = window.open('', popupName, 'popup,width=620,height=720');
      if (!target) {
        window.putsMetrics?.event('capture_result','blocked');
        message(text('Permita a abertura da janela de captura no navegador.'), 'error');
        return;
      }
      if (mode !== 'remote') disconnect({preserveRemote:true});
      window.putsMetrics?.event('capture_result','opened');
      popup = target;
      active = true;
      discovering = true;
      remember(true);
      try { if (popup.location.href === 'about:blank') popup.location.href = 'capture.html'; } catch {}
      popup.focus();
      channel.postMessage({ type: 'hello' });
      message('');
    },
    leave: clear,
    detach() {
      if (active) channel?.postMessage({ type: 'stop' });
      clear();
    },
    resume() {
      if (!active) return;
      channel.postMessage({ type: 'resume' });
      if (popup && !popup.closed) popup.focus();
      message(text('Se o áudio continuar pausado, clique em Retomar na janela de captura.'));
    },
    read() {
      if (!active) return null;
      const now = performance.now();
      const fft = Number($('fft').value);
      if (!pending || now - lastRequest > 500) {
        pending = true;
        lastRequest = now;
        channel.postMessage({ type: 'sample', fft, smooth: Number($('smooth').value) });
      }
      if (connected && now - lastReply > 3000) {
        window.putsMetrics?.failure('capture_stalled');
        connected = false;
        selectPCM(null);
        state = 'A janela de captura parou de responder. Selecione a fonte para reconectar.';
      }
      return latest && now - latest.received < 750 && latest.wave.length === fft ? latest : null;
    }
  };

  if (channel) {
    // Recover the same-origin capture window after reloading its opener.
    window.addEventListener('message', event => {
      if (event.origin === location.origin && event.data?.type === 'puts-capture-host' &&
          event.source?.name === popupName) popup = event.source;
    });
    channel.onmessage = ({ data }) => {
      if(active && data?.type==='capture-result'){
        if(data.result==='connected'){
          if(popup)window.avsPlayer?.rememberCapture(data.mic?'mic':'system');
          return;
        }
        if(data.result==='requested')window.putsMetrics?.request(data.mic?'mic':'system');
        else window.putsMetrics?.event('capture_result',data.result);
        // The capture window owns its retry dialog and the next user gesture.
        return;
      }
      if ((!active && !discovering) || !['state', 'data'].includes(data?.type)) return;
      // Idle auxiliary windows must not cancel discovery of the active one.
      if (!data.active && (!connected || data.pcmHost !== pcmHost)) return;
      if (data.active) active = true;
      restoring = false;
      pending = false;
      if (connected !== data.active) {
        remember(data.active);
        window.putsMetrics?.event('capture_result',data.active?'connected':'ended');
        if(data.active)window.putsMetrics?.connected(data.sourceType==='mic'?'mic':'system');
      }
      connected = data.active;
      sourceType = connected ? data.sourceType ?? sourceType : null;
      running = data.running;
      lastReply = performance.now();
      state = !connected ? 'Compartilhamento encerrado. Abra a janela de captura para reconectar.'
        : !running ? 'Captura pausada. Clique em Retomar áudio.'
          : data.muted ? 'A fonte está temporariamente sem áudio.' : 'Captura persistente conectada.';
      if (data.active && mode !== 'remote') {
        // Cancel any in-flight preview fetch before adopting the live host.
        disconnect({preserveRemote:true});
        groupEngine.reset();
        mode = 'remote';
        window.avsPlayer?.externalStarted?.(false);
        if (window.PutsOnboarding?.active) document.dispatchEvent(new Event('puts-audio-selected'));
      }
      selectPCM(connected ? data.pcmHost : null);
      if (data.type === 'data' && data.wave && running && !data.muted) {
        latest = { ...data, received: lastReply };
      } else if (!connected || !running || data.muted) {
        latest = null;
      }
    };
    if (restoring) {
      channel.postMessage({ type: 'hello' });
      setTimeout(restorePreview, 1500);
      // Background tabs may deliver BroadcastChannel replies late.
      let attempts = 0;
      const retry = setInterval(() => {
        if (!discovering || connected || ++attempts >= 20) {clearInterval(retry);return;}
        channel.postMessage({type:'hello'});
      }, 500);
      window.addEventListener('pageshow', () => {if(discovering)channel.postMessage({type:'hello'});});
      document.addEventListener('visibilitychange', () => {
        if(discovering && !document.hidden)channel.postMessage({type:'hello'});
      });
    }
  }
  window.remoteAudio = remote;
})();
