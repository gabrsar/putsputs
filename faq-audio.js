(() => {
  const start = document.querySelector('.about-faq [data-faq-audio]');
  if (!start) return;

  const byId = (id) => document.getElementById(id);
  const about = byId('about-dialog');
  const source = byId('source-panel');
  const personal = byId('system');
  const capture = byId('capture-guide');
  const captureMain = byId('capture-main');
  const captureTour = captureMain.querySelector('.tab-tour');
  const captureActions = captureMain.querySelector('.capture-guide-actions');
  const fileOptions = byId('personal-audio');
  const t = (source, values) => window.PutsI18n?.t(source, values) ?? source;

  const content = {
    track: [1, 'Abra o seletor de áudio', 'Clique no nome da faixa para ver as fontes de áudio.'],
    personal: [2, 'Abra Meu som', 'Selecione Meu som na lista de fontes de áudio.'],
    capture: [3, 'Escolha como usar seu áudio', ''],
    files: [3, 'Escolha seus arquivos', 'Use Um ou vários arquivos ou Pasta inteira para abrir suas músicas.']
  };
  const choices = [
    ['capture-start', 'Compartilhar áudio', 'No seletor do navegador, escolha a aba em que a música está tocando e deixe a opção de compartilhar áudio ligada.'],
    ['capture-guide-mic', 'Microfone', 'Permita o acesso ao microfone para visualizar o som ao seu redor.'],
    ['capture-guide-file', 'Arquivo de áudio', 'Abra músicas do seu dispositivo. Você pode escolher um ou vários arquivos, ou uma pasta inteira.']
  ];

  const card = document.createElement('section');
  card.id = 'faq-audio-guide';
  card.setAttribute('aria-labelledby', 'faq-audio-title');
  card.setAttribute('data-i18n-ignore', '');
  card.innerHTML = `
    <small id="faq-audio-progress"></small>
    <h3 id="faq-audio-title" tabindex="-1" aria-describedby="faq-audio-progress faq-audio-description"></h3>
    <div id="faq-audio-description"><p></p><ul></ul></div>
    <div class="faq-audio-actions">
      <button type="button" class="primary" data-faq-audio-open></button>
      <button type="button" class="text-button" data-faq-audio-exit></button>
    </div>`;
  const title = card.querySelector('h3');
  const description = card.querySelector('p');
  const list = card.querySelector('ul');
  const open = card.querySelector('[data-faq-audio-open]');
  const exit = card.querySelector('[data-faq-audio-exit]');
  const pickers = [byId('track-picker'), byId('fullscreen-track-picker')];
  let step, picker, targets = [];

  function mark(elements) {
    for (const element of targets) element.removeAttribute('data-faq-audio-target');
    targets = elements;
    for (const element of targets) element.setAttribute('data-faq-audio-target', '');
  }

  function positionCard() {
    if (step !== 'track') return;
    const edge = 12;
    const anchor = picker.getBoundingClientRect();
    const {width, height} = card.getBoundingClientRect();
    const left = getComputedStyle(picker).direction === 'rtl' ? anchor.left : anchor.right - width;
    const below = anchor.bottom + edge;
    const top = below + height <= innerHeight - edge ? below : anchor.top - height - edge;
    card.style.left = `${Math.max(edge, Math.min(left, innerWidth - width - edge))}px`;
    card.style.top = `${Math.max(edge, top)}px`;
  }

  function updateCopy() {
    const [number, heading, text] = content[step];
    card.querySelector('small').textContent = t('Passo {step} de 3', {step: number});
    title.textContent = t(heading);
    description.textContent = t(text);
    description.hidden = !text;
    list.hidden = step !== 'capture';
    list.replaceChildren();
    if (step === 'capture') {
      for (const [id, label, instruction] of choices) {
        if (byId(id).hidden) continue;
        const item = document.createElement('li');
        const name = document.createElement('b');
        name.textContent = t(label);
        item.append(name, document.createTextNode(` ${t(instruction)}`));
        list.append(item);
      }
    }
    open.hidden = step !== 'track';
    open.textContent = t('Escolher fonte de áudio');
    exit.textContent = t('Sair do tutorial');
  }

  function show(next) {
    step = next;
    card.dataset.step = step;
    updateCopy();
    if (step === 'track') {
      const host = document.fullscreenElement || document.body;
      picker = pickers.find((button) => host.contains(button) && button.getClientRects().length);
      if (!picker) {
        finish(true);
        return;
      }
      mark([picker]);
      host.append(card);
      positionCard();
    } else if (step === 'personal') {
      mark([personal]);
      byId('personal-options').before(card);
    } else if (step === 'capture') {
      mark(choices.map(([id]) => byId(id)).filter((button) => !button.hidden));
      captureActions.before(card);
      if (captureTour === captureMain.firstElementChild) captureMain.append(captureTour);
    } else {
      mark([byId('file'), byId('folder')]);
      fileOptions.prepend(card);
    }
    title.focus();
  }

  function finish(returnToAbout = false) {
    if (!step) return;
    const focusedCard = card.contains(document.activeElement);
    step = undefined;
    mark([]);
    card.remove();
    if (captureTour === captureMain.lastElementChild) captureMain.prepend(captureTour);
    if (returnToAbout) {
      if (capture.open) capture.close();
      if (!source.hidden) byId('source-close').click();
      if (!about.open) about.showModal();
      start.focus({preventScroll: true});
    } else if (focusedCard && !capture.open && source.hidden) {
      picker?.focus({preventScroll: true});
    }
  }

  start.addEventListener('click', () => {
    about.close();
    show('track');
  });
  open.addEventListener('click', () => picker.click());
  exit.addEventListener('click', () => finish(true));

  document.addEventListener('puts-source-panel', ({detail}) => {
    // The source panel closes synchronously just before the capture dialog opens.
    queueMicrotask(() => {
      if (detail.open && step === 'track' && !source.hidden) show('personal');
      if (!detail.open && step === 'personal' && source.hidden && !capture.open) finish();
    });
  });
  personal.addEventListener('click', () => {
    if (step === 'personal' && capture.open) show('capture');
  });
  byId('capture-guide-file').addEventListener('click', () => {
    if (step === 'capture' && !fileOptions.hidden) show('files');
  });
  byId('capture-guide-back').addEventListener('click', () => {
    if (step === 'files' && fileOptions.hidden) show('capture');
  });
  document.addEventListener('puts-display-picker', () => {
    if (step === 'capture') finish();
  });
  capture.addEventListener('close', () => {
    if (!capture.open && (step === 'capture' || step === 'files')) finish();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || step !== 'track') return;
    event.preventDefault();
    event.stopPropagation();
    finish(true);
  }, true);
  document.addEventListener('pointerdown', ({target}) => {
    if (step === 'track' && !card.contains(target) && !pickers.some((button) => button.contains(target))) finish();
  });
  document.addEventListener('fullscreenchange', () => {
    if (step === 'track') show('track');
  });
  window.addEventListener('resize', positionCard);
  document.addEventListener('puts-language-change', () => {
    if (!step) return;
    updateCopy();
    positionCard();
  });
})();
