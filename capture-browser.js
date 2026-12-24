'use strict';
(() => {
  const ua = navigator.userAgent;
  const brands = navigator.userAgentData?.brands || [];
  const has = brand => brands.some(item => item.brand === brand);
  const name = /Firefox\/|FxiOS\//.test(ua) ? 'Firefox'
    : /Edg(?:A|iOS)?\//.test(ua) || has('Microsoft Edge') ? 'Edge'
    : /OPR\//.test(ua) || has('Opera') ? 'Opera'
    : navigator.brave || has('Brave') ? 'Brave'
    : /Vivaldi\//.test(ua) ? 'Vivaldi'
    : has('Google Chrome') || (!brands.length && /Chrome\/|CriOS\//.test(ua)) ? 'Chrome'
    : has('Chromium') || /Chromium\//.test(ua) ? 'Chromium'
    : /Version\/.*Safari\//.test(ua) ? 'Safari' : '';
  const limited = name === 'Firefox' || name === 'Safari';
  function warn(container) {
    const t = window.PutsI18n.t;
    const title = document.createElement('strong');
    title.textContent = name + ' · ' + t('Áudio da tela indisponível');
    const detail = document.createElement('span');
    detail.textContent = t('O compartilhamento de tela pode enviar só a imagem. Para compartilhar som, abra o PutsPuts no Chrome ou Edge no computador. Aqui, use o microfone ou um arquivo de música.');
    container.classList.add('capture-warning');
    container.setAttribute('role','alert');
    container.replaceChildren(title, detail);
  }
  const mac = navigator.userAgentData?.platform === 'macOS' || /Macintosh/.test(ua);
  function shareDisplay(preferredSurface, allowSwitching = false) {
    const video = {frameRate:{ideal:1,max:1}};
    if (preferredSurface) video.displaySurface = preferredSurface;
    const options = {video, audio:{suppressLocalAudioPlayback:false}, systemAudio:'include'};
    if (allowSwitching) options.surfaceSwitching = 'include';
    // Otherwise Chrome may switch to the tab being shared, hiding the retry dialog.
    if (window.CaptureController?.prototype.setFocusBehavior) {
      try {
        const controller = new window.CaptureController();
        controller.setFocusBehavior('no-focus-change');
        options.controller = controller;
      } catch { /* Older implementations can still share with the default focus. */ }
    }
    // Keep the native request in the user gesture. The guide only observes its lifetime.
    const request = navigator.mediaDevices.getDisplayMedia(options);
    // Share only the outcome with the UI, never the captured stream.
    const closed = request.then(()=>null,error=>error.name);
    document.dispatchEvent(new CustomEvent('puts-display-picker',{detail:{closed,preferredSurface}}));
    return request;
  }
  window.captureBrowser = {name, limited, warn, mac, shareDisplay};
})();
