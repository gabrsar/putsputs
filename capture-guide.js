(() => {
  const guide = document.getElementById('capture-guide');
  const start = document.getElementById('capture-start');
  const tour = guide.querySelector('.tab-tour');
  const note = document.getElementById('capture-browser-note');
  const persistent = document.getElementById('capture-persistent');
  const mic = document.getElementById('capture-guide-mic');
  const main = document.getElementById('capture-main');
  const files = document.getElementById('personal-audio');
  const openFiles = document.getElementById('capture-guide-file');
  const back = document.getElementById('capture-guide-back');
  const {limited, warn} = window.captureBrowser;
  const text = (source) => window.PutsI18n?.t(source) ?? source;

  function blockedReason(kind = 'system') {
    const system = kind === 'system';
    if (!window.isSecureContext) {
      return text('Abra o site por HTTPS para compartilhar áudio ou use um arquivo de música.');
    }
    if (system && !navigator.mediaDevices?.getDisplayMedia) {
      return text('Este navegador não oferece captura de tela. Use um arquivo ou tente compartilhar uma aba no Chrome ou Edge de computador.');
    }
    if (!system && !navigator.mediaDevices?.getUserMedia) {
      return text('Este navegador não oferece captura por microfone. Você pode abrir um arquivo de música.');
    }
    return '';
  }

  function describeError(error, kind) {
    const blocked = blockedReason(kind);
    if (blocked) return blocked;
    const system = kind === 'system';
    if (error.code === 'no-audio-track' || error.message === 'no-audio-track') {
      return system
        ? text('Escolha a aba da música e ative a opção de compartilhar o áudio dela.')
        : text('O microfone não forneceu áudio. Confira o dispositivo de entrada nas configurações do navegador.');
    }
    switch (error.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return system
          ? text('O compartilhamento foi cancelado ou bloqueado. Reabra o seletor para tentar novamente.')
          : text('O acesso ao microfone foi cancelado ou bloqueado. Confira a permissão do site no navegador.');
      case 'InvalidStateError':
        return text('Deixe esta aba em primeiro plano e clique novamente para compartilhar.');
      case 'NotReadableError':
        return text('Não foi possível acessar a fonte de áudio. Confira as permissões no sistema ou tente outra fonte.');
      case 'NotFoundError':
        return text('Nenhuma fonte disponível. Tente outra fonte ou abra um arquivo de música.');
      default:
        return text('Não foi possível iniciar a captura. Tente novamente ou use um arquivo de música.');
    }
  }

  function updateNote() {
    const blocked = blockedReason();
    note.hidden = !blocked && !limited;
    if (limited) warn(note);
    else if (blocked) note.textContent = blocked;
    tour.hidden=Boolean(blocked||limited);
    start.hidden=start.disabled=Boolean(blocked||limited);
    mic.hidden = Boolean(blockedReason('mic'));
    persistent.hidden = !window.remoteAudio || location.hostname !== 'localhost' || (start.hidden && mic.hidden);
    const secureLink = document.getElementById('capture-https-link');
    if (secureLink) {
      secureLink.hidden = window.isSecureContext || location.protocol !== 'http:';
      if (!secureLink.hidden) secureLink.href = location.href.replace(/^http:/, 'https:');
    }
  }

  function showFiles(active) {
    main.hidden = active;
    files.hidden = back.hidden = !active;
    guide.querySelector('.audio-privacy').open = false;
    const title = limited || blockedReason() ? 'Meu som' : 'Áudio do computador';
    back.setAttribute('aria-label', text(title));
    document.getElementById('capture-guide-title').textContent = text(active ? 'Arquivo de áudio' : title);
    guide.scrollTop = 0;
  }
  window.captureGuide = {
    blockedReason,
    describeError,
    refresh: updateNote,
    open() {
      // Keep the tutorial choices in place behind the modal, including on cancel.
      if (document.documentElement.dataset.intro !== 'choose') document.getElementById('source-close').click();
      showFiles(false);
      updateNote();
      guide.showModal();
    },
    openFiles() {
      if (!guide.open) document.getElementById('source-close').click();
      showFiles(true);
      if (!guide.open) guide.showModal();
      document.getElementById('file').focus();
    }
  };
  document.getElementById('capture-guide-close').onclick = () => guide.close();
  // Keep the permission request in the initiating click, including in fullscreen.
  start.onclick = () => {
    if (limited || blockedReason()) return;
    guide.close();
    capture('system');
  };
  mic.onclick = () => {
    guide.close();
    capture('mic');
  };
  persistent.onclick = () => {
    guide.close();
    window.remoteAudio.open();
  };
  openFiles.onclick = window.captureGuide.openFiles;
  back.onclick = () => {
    showFiles(false);
    updateNote();
    openFiles.focus();
  };
  document.addEventListener('puts-audio-selected', () => {
    if (guide.open && !files.hidden) guide.close();
  });
  document.getElementById('system').onclick = window.captureGuide.open;
  document.addEventListener('puts-language-change', updateNote);
})();
