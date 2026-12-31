// A quiet source can still have a healthy connection.
(() => {
  const label = document.getElementById('capture-health');
  const resumeButton = document.getElementById('resume-audio');
  const recovery = document.getElementById('capture-recovery');
  const notice = document.getElementById('capture-notice');
  let reconnect;
  let silentSince;
  const text = (source) => window.PutsI18n?.t(source) ?? source;

  // An OS interruption may pause the element independently of Web Audio.
  // Never override a user pause, a fading pause or a handoff to another tab.
  function interruptedMedia() {
    return mode === 'live' && media?.paused && !media.ended &&
      !window.avsPlayer?.visualPaused && !window.avsPlayer?.pausing;
  }
  function report() {
    const remote = mode === 'remote';
    const local = mode === 'live';
    const needsResume = interruptedMedia() || (remote && window.remoteAudio?.needsResume) ||
      (local && context && ['suspended', 'interrupted'].includes(context.state));
    const track = stream?.getAudioTracks()[0];
    const previous = window.avsPlayer?.reconnectSource;
    reconnect = previous?.connect ?? (mode === 'silence' && interruptedCapture ? () => capture(interruptedCapture)
      : remote && !window.remoteAudio.connected ? () => window.remoteAudio.open()
      : local && stream && (!track || track.readyState === 'ended') ? () => capture(a.captureKind) : null);
    const connected = remote ? window.remoteAudio.connected : local && Boolean(stream);
    const quiet = connected && a.level < .0001;
    silentSince = quiet ? silentSince ?? performance.now() : undefined;
    const quietLongEnough = silentSince !== undefined && performance.now() - silentSince > 1500;
    const caption = previous ? previous.label() : reconnect ? text('Captura interrompida.') : needsResume ? '' : quietLongEnough
      ? text('Áudio conectado. Aguardando som na fonte.') : '';
    if (notice.textContent !== caption) notice.textContent = caption;
    const hideNotice = !caption;
    if (notice.hidden !== hideNotice) notice.hidden = hideNotice;
    const action = text(previous?.file ? 'Arquivo de áudio' : reconnect ? 'Reconectar' : 'Retomar áudio');
    if (resumeButton.textContent !== action) resumeButton.textContent = action;
    const hideResume = !needsResume && !reconnect;
    if (resumeButton.hidden !== hideResume) resumeButton.hidden = hideResume;
    const hideRecovery = notice.hidden && resumeButton.hidden;
    if (recovery.hidden !== hideRecovery) recovery.hidden = hideRecovery;
    recovery.classList.toggle('needs-action', !resumeButton.hidden);
    const parts = [];
    if (remote) {
      parts.push(window.remoteAudio.state);
    } else if (local) {
      if (stream) {
        if (!track || track.readyState === 'ended') {
          parts.push(text('Compartilhamento encerrado. Selecione a fonte para reconectar.'));
        } else if (track.muted) {
          parts.push(text('A fonte está temporariamente sem áudio.'));
        } else if (context?.state === 'running') {
          parts.push(a.level < .0001
            ? text('Áudio conectado. Aguardando som na fonte.')
            : text('Recebendo áudio da fonte.'));
        }
      } else if (media) {
        parts.push(media.ended ? text('A música terminou.') : media.paused
          ? text('Reprodução pausada.')
          : text('Reprodução ativa.'));
      }
      if (needsResume) parts.push(text('Clique em Retomar áudio.'));
    } else if (mode === 'preview') {
      parts.push(text('Prévia visual sem som.'));
    } else if (mode === 'demo') {
      parts.push(text('Demonstração com sinal sintético.'));
    } else {
      parts.push(text('Captura inativa.'));
    }
    if (document.hidden) parts.push(text('A animação pode pausar quando a aba fica em segundo plano.'));
    const status = parts.join(' · ');
    if (label.textContent !== status) label.textContent = status;
  }

  resumeButton.onclick = async () => {
    // The source can change between two status polls.
    report();
    if (reconnect) {
      resumeButton.disabled = true;
      try { await reconnect(); }
      finally { resumeButton.disabled = false; }
    } else if (mode === 'remote') {
      window.remoteAudio.resume();
    } else if (interruptedMedia()) {
      await window.avsPlayer.toggle();
    } else if (mode === 'live' && context && context.state !== 'closed') {
      try {
        await context.resume();
      } catch {
        message(text('Não foi possível retomar o áudio. Selecione a fonte para reconectar.'), 'error');
      }
    }
    report();
  };
  function recover() {
    if (!document.hidden && mode === 'live' && context && ['suspended', 'interrupted'].includes(context.state)) {
      context.resume().then(report, report);
    }
    report();
  }
  document.addEventListener('visibilitychange', recover);
  window.addEventListener('pageshow', recover);
  document.addEventListener('puts-language-change', report);
  setInterval(report, 500);
  report();
})();
