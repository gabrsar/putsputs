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
  window.captureBrowser = {name, limited, warn};
})();
