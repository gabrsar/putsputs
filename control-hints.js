// Shared by the studio and the audio capture window.
(() => {
  const delay = 550;
  const id = 'puts-control-hint';
  const controls = '[data-choice-hint],button,summary,select,textarea,input:not([type=hidden]),a[href],meter,canvas[aria-label],[role=button],[role=switch],[contenteditable=true],.ace_editor,#stage-color-plane';
  const pressed = el => el.getAttribute('aria-pressed') === 'true';
  const touchControls = matchMedia('(pointer: coarse)');
  const editKeys = [/Mac|iPhone|iPad|iPod/.test(navigator.platform) ? '⌘' : 'Ctrl', 'Enter'];
  const descriptions = [
    ['[data-choice-hint]', el => el.getAttribute('aria-label') || [...el.querySelectorAll('span,strong')].map(part => part.textContent).join(' · '), 'open', {
      detail: el => el.dataset.choiceHint
    }],
    ['.icon-summary', el => el.querySelector('span').textContent+' · '+el.querySelector('strong').textContent, 'open'],
    ['#party','Modo festa','open',{detail:'Luzes piscantes e movimento rápido'}],
    ['#about-toggle', 'Abrir informações e atalhos', 'open'],
    ['#track-picker,#fullscreen-track-picker', 'Escolher a fonte de áudio', 'sound', {
      detail: () => touchControls.matches ? 'Escolha uma música, uma rádio ou o microfone.' : 'Use música do aparelho, rádios, microfone ou áudio do computador.'
    }],
    ['#music-mute', el => el.dataset.icon==='play' ? 'Reproduzir' : 'Silenciar ou ligar o som', 'sound', {
      detail: () => touchControls.matches ? 'Arraste para mudar o volume.' : 'Arraste no celular ou role a roda do mouse aqui para mudar o volume.'
    }],
    ['#music-volume', 'Ajustar o volume', 'range'],
    ['#local-progress', 'Avançar ou voltar na faixa', 'range'],
    ['#share,#pick-tab,#capture-start', 'Compartilhar o áudio do computador', 'sound'],
    ['#mic,#capture-guide-mic', 'Usar o microfone', 'sound'],
    ['#capture-guide-file', 'Abrir opções de música local', 'open'],
    ['.radio-station[data-no-track]', el => el.querySelector('.radio-name').textContent, 'sound', {
      detail: 'Esta rádio não informa o artista nem o título da música no momento.'
    }],
    ['#radio-random', 'Sintonizar uma rádio aleatória', 'sound'],
    ['#radio-star', el => el.getAttribute('aria-pressed') === 'true' ? 'Remover dos favoritos' : 'Favoritar rádio', null],
    ['#relaxation-list button', el => el.getAttribute('aria-label'), 'sound'],
    ['#deck-prev', el => el.ariaLabel, 'back', {keys: ['←']}],
    ['#deck-next', el => el.ariaLabel, 'next', {keys: ['→']}],
    ['#variant-prev', el => el.ariaLabel, 'back', {keys: ['↑']}],
    ['#variant-next', el => el.ariaLabel, 'next', {keys: ['↓']}],
    ['.look-row:only-child .model-summary[aria-expanded=false]:has(+ #quick-model .variant-choice)', 'Trocar variante', 'open', {keys: ['↑ / ↓']}],
    ['#preset-prev', 'Visual anterior', 'back'],
    ['#preset-next', 'Próximo visual', 'next'],
    ['#quick-variation button[data-prismatic]', 'Prismática', 'prism', {
      detail: 'As cores do visual atual percorrem o arco-íris a cada 16 segundos.',
      extra: () => touchControls.matches
        ? 'Toque para ativar o ciclo de cores. Escolha Original para sair desse efeito.'
        : 'Passe o mouse para experimentar. Clique ou toque para manter o ciclo de cores.'
    }],
    ['#library-toggle', 'Abrir a biblioteca de visuais', 'open', {
      detail: 'Explore as prévias e escolha os visuais da sua sessão.',
      extra: 'Na seção Troca automática, marque quais visuais entram na sequência.'
    }],
    ['#shuffle-interval', 'Escolher quando trocar de visual', 'open', {
      detail: 'Troque por tempo, faixa ou viradas da música.',
      extra: 'Dinâmico acompanha as frases da música. Por música troca de visual a cada faixa ou após 6 segundos de silêncio em fontes contínuas.'
    }],
    ['#shuffle-mode', el => el.getAttribute('aria-label'), null, {
      detail: 'Alterne entre visual fixado e modo aleatório.',
      keys: ['Shift','Espaço']
    }],
    ['#settings-toggle', el => el.getAttribute('aria-label'), null, {
      detail: el => touchControls.matches
        ? ['Toque para escolher variantes e cores.', 'Toque para abrir todos os ajustes.', 'Toque para voltar ao palco.'][el.dataset.settingsLevel]
        : ['As variantes são sorteadas ao trocar de visual. Clique para escolher variantes e cores.', 'Clique para abrir todos os controles do visual e do som.', 'Clique para fechar os ajustes e voltar ao palco livre.'][el.dataset.settingsLevel]
    }],
    ['#pin-ui', el => el.getAttribute('aria-label'), null, {
      detail: el => pressed(el) ? 'Os controles voltam a sumir quando você para de interagir.' : 'Mantém os controles na tela enquanto você assiste.'
    }],
    ['#full', el => pressed(el) ? 'Sair da tela cheia' : 'Tela cheia', null, {
      keys: el => [pressed(el) ? 'Esc' : 'F']
    }],
    ['#preset-reset', 'Restaurar padrão', null, {
      detail: 'Restaura o padrão do visual e os ajustes de palco usados ao abri-lo. O som não muda.'
    }],
    ['#hide-ui', 'Esconder controles', null, {
      detail: () => touchControls.matches
        ? 'Toque no visual para mostrar os controles de novo.'
        : 'Para mostrar os controles de novo, clique, mova o mouse um pouco mais ou pressione H.',
      keys: () => touchControls.matches ? [] : ['H']
    }],
    ['#about-close,#library-close,#source-close,#capture-guide-close,#stage-color-close,#visual-credit-dialog button,[data-close-panel]',
      el => el.getAttribute('aria-label'), null, {keys: ['Esc']}],
    ['#visual-credit', 'Ver créditos do visual', 'open'],
    ['#record-visual,#record-stop', el => el.getAttribute('aria-label'), null, {
      detail: el => el.getAttribute('aria-description') || 'O vídeo inclui o áudio ativo e a marca putsputs. Os controles ficam de fora.'
    }],
    ['#stage-color-plane', 'Escolher saturação e brilho', 'range'],
    ['#stage-tempo,#visual-speed', 'Ajustar a velocidade do movimento', 'range'],
    ['#render-quality', 'Ajustar qualidade e desempenho', 'open', {
      detail: 'Trocar a qualidade reinicia o visual e mantém o áudio. No modo automático, os shaders ajustam resolução e efeitos.'
    }],
    ['#gain', 'Aumentar ou reduzir a resposta ao som', 'range', {
      detail: 'Aumente o ganho se o visual mal reage a sons baixos. Use o controle de volume para mudar o que você ouve.'
    }],
    ['#smooth', 'Suavizar a resposta ao som', 'range', {
      detail: 'Valores altos suavizam as mudanças rápidas no espectro. Valores baixos acompanham melhor as batidas.'
    }],
    ['#scope', 'Ver onda e frequências do áudio', 'sound'],
    ['#demo', 'Sinal sintético', null, {detail:'Animação sem som'}],
    ['#run', 'Executar o código do visual', null, {
      detail: 'As alterações do editor aparecem no palco.',
      keys: editKeys
    }],
    ['.preset-enable input', 'Incluir na troca automática', null],
    ['#intro-start', 'Começar o tutorial', null],
    ['.sound-style-next', 'Experimentar outro estilo', null],
    ['#capture-source-menu summary', 'Trocar a fonte de captura', 'open'],
    ['.capture-actions #stop', 'Desconectar a captura de áudio', 'sound']
  ];

  const popup = document.createElement('div');
  popup.id = id;
  popup.className = 'control-hint';
  popup.setAttribute('role', 'tooltip');
  popup.setAttribute('popover', 'manual');
  popup.setAttribute('data-i18n-ignore', '');
  popup.hidden = true;
  const picture = document.createElement('span');
  picture.className = 'control-hint-picture';
  picture.setAttribute('aria-hidden', 'true');
  const content = document.createElement('span');
  content.className = 'control-hint-content';
  const heading = document.createElement('span');
  heading.className = 'control-hint-heading';
  const caption = document.createElement('span');
  const shortcut = document.createElement('span');
  shortcut.className = 'control-hint-shortcut';
  shortcut.dir = 'ltr';
  heading.append(caption, shortcut);
  const detail = document.createElement('span');
  detail.className = 'control-hint-detail';
  const extraDetail = document.createElement('span');
  extraDetail.className = 'control-hint-extra';
  const preview = document.createElement('span');
  preview.className = 'control-hint-preview';
  preview.setAttribute('aria-hidden', 'true');
  content.append(heading, detail, extraDetail, preview);
  popup.append(picture, content);
  document.body.append(popup);

  const drawings = {open: '⌄', sound: '♫', range: '', mix: '', prism: '△', back: '‹', next: '›'};
  const translate = source => window.PutsI18n.t(source);
  let target, timer, linger, press, blockedClick, nativeTitle;

  function findTarget(node) {
    if (!(node instanceof Element) || popup.contains(node) || node.closest('#stage')) return null;
    const control = node.closest('label,option,' + controls);
    if (control?.matches('option')) return null;
    // Chromium renders a separate button inside customizable selects.
    if (control?.closest('select')) return control.closest('select');
    if (control?.matches('label')) return control.control?.matches(controls) ? control.control : null;
    return control?.closest('.ace_editor') ?? control;
  }

  function describe(el) {
    const binding = el.getAttribute('aria-keyshortcuts');
    const keys = binding === '- +' ? ['− / +'] :
      binding?.split(' ')[0].split('+').map(key => key === 'Control' ? editKeys[0] : key);
    const rule = descriptions.find(([selector]) => el.matches(selector));
    if (rule) {
      const [, source, drawing, options = {}] = rule;
      const resolve = value => typeof value === 'function' ? value(el) : value;
      const explanation = resolve(options.detail);
      const activeDetail = options.active?.(el) ? options.activeDetail : '';
      const description = [explanation, activeDetail].filter(Boolean).map(line => translate(line)).join(' ');
      return [translate(resolve(source)), drawing, description, resolve(options.keys) ?? keys, translate(resolve(options.extra))];
    }
    // Show shortcuts even on controls whose captions are already visible.
    if (!el.matches('button,[role=button],summary') || (!binding && /[\p{L}\p{N}]/u.test(el.innerText))) return null;
    const name = el.getAttribute('aria-label') || el.title || (nativeTitle?.node === el ? nativeTitle.value : '');
    if (!name) return null;
    const drawing = el.matches('[aria-expanded],[aria-haspopup],summary') ? 'open' : null;
    return [translate(name), drawing, '', keys];
  }

  function describeTarget(add) {
    const current = (target.getAttribute('aria-describedby') || '').split(/\s+/).filter(token => token && token !== id);
    if (add) current.push(id);
    if (current.length) target.setAttribute('aria-describedby', current.join(' '));
    else target.removeAttribute('aria-describedby');
  }

  function close() {
    clearTimeout(timer);
    clearTimeout(linger);
    if (target && !popup.hidden) describeTarget(false);
    target?.removeAttribute('data-control-hint-target');
    if (nativeTitle?.node.getAttribute('title') === '') nativeTitle.node.setAttribute('title', nativeTitle.value);
    if (!popup.hidden) popup.hidePopover?.();
    popup.hidden = true;
    target = nativeTitle = null;
  }

  function draw([text, drawing, explanation, keys = [], extra = '']) {
    caption.textContent = text;
    detail.textContent = explanation || '';
    detail.hidden = !explanation;
    extraDetail.textContent = extra;
    extraDetail.hidden = true;
    preview.hidden = true;
    popup.dataset.effect = drawing === 'mix' || drawing === 'prism' ? drawing : '';
    if (touchControls.matches) keys = [];
    shortcut.replaceChildren();
    shortcut.hidden = !keys.length;
    for (const key of keys) {
      if (shortcut.childElementCount) shortcut.append('+');
      const keycap = document.createElement('kbd');
      keycap.textContent = translate(key);
      shortcut.append(keycap);
    }
    picture.dataset.drawing = drawing ?? '';
    picture.hidden = !Object.hasOwn(drawings, drawing);
    picture.textContent = drawings[drawing] ?? '';
    popup.dir = document.documentElement.dir || 'ltr';
    const studio = target.closest('#control-studio');
    const group = target.closest('.cs-number');
    popup.toggleAttribute('data-inspector', !!studio);
    if (studio) picture.hidden = true;
    let anchor = (group || target).getBoundingClientRect();
    const viewport = window.visualViewport;
    const viewLeft = viewport?.offsetLeft ?? 0;
    const viewTop = viewport?.offsetTop ?? 0;
    const css = getComputedStyle(popup);
    const inset = side => Math.max(12, parseFloat(css.getPropertyValue('--hint-safe-' + side)) || 0);
    const left = viewLeft + inset('left');
    const right = viewLeft + (viewport?.width ?? document.documentElement.clientWidth) - inset('right');
    const top = viewTop + inset('top');
    const bottom = viewTop + (viewport?.height ?? window.innerHeight) - inset('bottom');
    const gap = 10;
    const panel = studio?.getBoundingClientRect();
    const widthLimit = panel ? Math.min(right - left, panel.width - 24) : right - left;
    popup.style.setProperty('--hint-available-width', Math.max(0, widthLimit) + 'px');
    if (group && Math.max(anchor.top - top, bottom - anchor.bottom) < popup.offsetHeight + gap) {
      anchor = target.getBoundingClientRect();
    }
    const spaceAbove = anchor.top - gap - top;
    const spaceBelow = bottom - anchor.bottom - gap;
    const availableHeight = Math.max(spaceAbove, spaceBelow);
    function addIfItFits(section) {
      section.hidden = false;
      if (popup.getBoundingClientRect().height > availableHeight) section.hidden = true;
    }
    // Keep the essential explanation available when only the compact hint fits.
    if (popup.dataset.effect) addIfItFits(preview);
    if (extra) addIfItFits(extraDetail);
    const {width, height} = popup.getBoundingClientRect();
    const below = spaceBelow >= height || (spaceAbove < height && spaceBelow >= spaceAbove);
    const y = below ? anchor.bottom + gap : anchor.top - gap - height;
    const x = panel ? panel.left + (panel.width - width) / 2 : anchor.left + (anchor.width - width) / 2;
    popup.style.left = Math.max(left, Math.min(x, right - width)) + 'px';
    popup.style.top = Math.max(top, Math.min(y, bottom - height)) + 'px';
    popup.dataset.side = below ? 'below' : 'above';
  }

  function show() {
    if (!target?.isConnected || !target.getClientRects().length || target.closest('[hidden],[inert]')) {
      close();
      return;
    }
    const hint = describe(target);
    if (!hint) {
      close();
      return;
    }
    const container = target.closest('dialog[open]') || document.fullscreenElement || document.body;
    if (popup.parentElement !== container) container.append(popup);
    popup.hidden = false;
    popup.showPopover?.();
    draw(hint);
    describeTarget(true);
  }

  function schedule(el, event) {
    close();
    if (!el || !describe(el)) return;
    target = el;
    const titled = el.closest('[title]');
    if (titled?.title) {
      nativeTitle = {node: titled, value: titled.title};
      titled.title = '';
    }
    // Suppress native titles above, but leave tutorial interactions to the guide.
    if (document.documentElement.hasAttribute('data-intro')) return;
    target.setAttribute('data-control-hint-target', '');
    if (event) press = {el, id: event.pointerId, x: event.clientX, y: event.clientY, shown: false};
    timer = setTimeout(() => {
      show();
      if (event && press && !popup.hidden) press.shown = true;
    }, delay);
  }

  // Delegation also covers presets, stations and controls created after load.
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    const el = findTarget(event.target);
    if (el && el !== target) schedule(el);
  }, true);
  document.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && findTarget(event.target) === target
        && findTarget(event.relatedTarget) !== target) close();
  }, true);
  document.addEventListener('pointerdown', event => {
    blockedClick = press = null;
    if (event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0) {
      close();
      return;
    }
    // Long presses on live surfaces already have a continuous action.
    if (event.target.closest('#control-studio :is(.cs-compare,.cs-band button:last-child,.cs-pad,.cs-track)')) {
      close();
      return;
    }
    schedule(findTarget(event.target), event);
  }, true);
  document.addEventListener('pointermove', event => {
    if (press?.id !== event.pointerId || Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6) return;
    if (press.shown) blockedClick = press;
    press = null;
    close();
  }, {capture: true, passive: true});
  document.addEventListener('pointerup', event => {
    if (press?.id !== event.pointerId) return;
    if (press.shown) {
      blockedClick = press;
      const readingTime = detail.hidden ? 2000 : extraDetail.hidden ? 5500 : 8000;
      linger = setTimeout(close, readingTime);
    } else close();
    press = null;
  }, true);
  document.addEventListener('pointercancel', event => {
    if (press?.id !== event.pointerId) return;
    press = null;
    close();
  }, true);
  document.addEventListener('click', event => {
    if (event.detail && blockedClick?.el === findTarget(event.target)) {
      blockedClick = null;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    close();
  }, true);
  document.addEventListener('contextmenu', event => {
    if (!press || findTarget(event.target) !== press.el) return;
    // Leave selection and editing menus available in text fields and editors.
    if (press.el.matches('.ace_editor,textarea,[contenteditable],input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit])')) return;
    event.preventDefault();
  }, true);
  document.addEventListener('focusin', event => {
    const el = findTarget(event.target);
    if (!press && el?.matches(':focus-visible')) schedule(el);
  }, true);
  document.addEventListener('focusout', event => {
    if (!press && findTarget(event.target) === target) close();
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !target) return;
    close();
  }, true);
  document.addEventListener('puts-language-change', () => {
    if (popup.hidden) return;
    const hint = describe(target);
    if (hint) draw(hint);
    else close();
  });
  for (const event of ['scroll', 'resize', 'blur', 'fullscreenchange', 'close', 'visibilitychange']) {
    const source = ['resize', 'blur'].includes(event) ? window : document;
    source.addEventListener(event, () => {
      press = null;
      close();
    }, {capture: source === document, passive: true});
  }
})();
