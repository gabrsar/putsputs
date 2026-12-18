// Shared by the studio and the audio capture window.
(() => {
  const delay = 550;
  const id = 'puts-control-hint';
  const controls = 'button,summary,select,textarea,input:not([type=hidden]),a[href],meter,canvas[aria-label],[role=button],[role=switch],[contenteditable=true],.ace_editor,#stage-color-plane';
  const pressed = el => el.getAttribute('aria-pressed') === 'true';
  const mixing = el => el.matches('input') ? el.checked : pressed(el);
  const touchControls = matchMedia('(pointer: coarse)');
  const editKeys = [/Mac|iPhone|iPad|iPod/.test(navigator.platform) ? '⌘' : 'Ctrl', 'Enter'];
  const descriptions = [
    ['#about-toggle', 'Abrir informações e atalhos', 'open'],
    ['#track-picker,#fullscreen-track-picker', 'Escolher a fonte de áudio', 'sound', {
      detail: 'Use música do aparelho, rádios, microfone ou áudio do computador.'
    }],
    ['#music-mute', 'Silenciar ou ligar o som', 'sound', {
      detail: 'Arraste no celular ou role a roda do mouse aqui para mudar o volume.'
    }],
    ['#music-volume', 'Ajustar o volume', 'range'],
    ['#local-progress', 'Avançar ou voltar na faixa', 'range'],
    ['#system,#share,#pick-tab,#capture-start', 'Compartilhar o áudio do computador', 'sound', {
      detail: 'Escolha uma aba com som e marque “Compartilhar áudio” no seletor.'
    }],
    ['#mic', 'Usar o microfone', 'sound'],
    ['#local-files-toggle', 'Abrir opções de música local', 'open'],
    ['#radio-random', 'Sintonizar uma rádio aleatória', 'sound'],
    ['#radio-star', el => el.getAttribute('aria-pressed') === 'true' ? 'Remover dos favoritos' : 'Favoritar rádio', null],
    ['#relaxation-list button', 'Alternar este som ambiente', 'sound'],
    ['#deck-prev', 'Visual anterior', 'back', {keys: ['←']}],
    ['#deck-next', 'Próximo visual', 'next', {keys: ['→']}],
    ['#preset-prev', 'Visual anterior', 'back'],
    ['#preset-next', 'Próximo visual', 'next'],
    ['#quick-variation button[data-prismatic]', 'Prismática', 'prism', {
      detail: 'As cores do visual atual percorrem o arco-íris a cada 16 segundos.'
    }],
    ['#library-toggle', 'Abrir a biblioteca de visuais', 'open', {
      detail: 'Explore as prévias e escolha os visuais da sua sessão.'
    }],
    ['#mixing-toggle,#stage-mixing', el => mixing(el) ? 'Desativar Mixing' : 'Ativar Mixing', 'mix', {
      detail: 'Em visuais compatíveis, alterna entre modelos e efeitos do próprio visual a cada poucos segundos, com transições suaves.',
      activeDetail: 'Volta ao modelo e aos efeitos que você escolheu.',
      active: mixing
    }],
    ['#shuffle-interval', 'Escolher quando trocar de visual', 'open', {
      detail: 'Fixe o visual ou troque por tempo, faixa ou viradas da música.'
    }],
    ['#shuffle-mode', el => pressed(el) ? 'Pausar troca de visuais' : 'Retomar troca de visuais', null, {
      detail: 'Sorteia visuais da sessão no intervalo escolhido.',
      activeDetail: 'Mantém o visual atual até você retomar a sequência.',
      active: pressed,
      keys: ['Espaço']
    }],
    ['#settings-toggle', el => el.getAttribute('aria-expanded') === 'true' ? 'Fechar ajustes' : 'Abrir ajustes do visual', 'open', {
      detail: el => el.getAttribute('aria-expanded') === 'true' ? '' : 'Mude cores, movimento e resposta ao som.'
    }],
    ['#pin-ui', el => el.getAttribute('aria-label'), null, {
      detail: el => pressed(el) ? 'Os controles voltam a sumir quando você para de interagir.' : 'Mantém os controles na tela enquanto você assiste.'
    }],
    ['#full', el => pressed(el) ? 'Sair da tela cheia' : 'Tela cheia', null, {
      keys: el => [pressed(el) ? 'Esc' : 'F']
    }],
    ['#hide-ui', 'Esconder controles', null, {
      detail: () => touchControls.matches
        ? 'Com a interface desafixada, os controles somem após alguns segundos sem tocar na tela. Toque no visual para trazê-los de volta.'
        : 'Com a interface desafixada, os controles somem se você deixar o mouse parado fora dos botões por um tempo. Mova o mouse para trazê-los de volta.',
      keys: () => touchControls.matches ? [] : ['H']
    }],
    ['#about-close,#library-close,#source-close,#capture-guide-close,#stage-color-close,#visual-credit-dialog button,[data-close-panel]',
      el => el.getAttribute('aria-label'), null, {keys: ['Esc']}],
    ['#desktop-keys', 'Dispensar os atalhos na tela', null],
    ['#visual-credit', 'Ver créditos do visual', 'open'],
    ['#stage-color-settings', 'Escolher a cor do palco', 'open'],
    ['#stage-color-plane', 'Escolher saturação e brilho', 'range'],
    ['#stage-tempo,#visual-speed', 'Ajustar a velocidade do movimento', 'range'],
    ['#render-quality', 'Ajustar qualidade e desempenho', 'open'],
    ['#gain', 'Aumentar ou reduzir a resposta ao som', 'range'],
    ['#smooth', 'Suavizar a resposta ao som', 'range'],
    ['#scope', 'Ver onda e frequências do áudio', 'sound'],
    ['#demo', 'Testar com som sintético', 'sound'],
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
  const heading = document.createElement('span');
  heading.className = 'control-hint-heading';
  const caption = document.createElement('span');
  const shortcut = document.createElement('span');
  shortcut.className = 'control-hint-shortcut';
  shortcut.dir = 'ltr';
  heading.append(caption, shortcut);
  const detail = document.createElement('span');
  detail.className = 'control-hint-detail';
  content.append(heading, detail);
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
    const rule = descriptions.find(([selector]) => el.matches(selector));
    if (rule) {
      const [, source, drawing, options = {}] = rule;
      const resolve = value => typeof value === 'function' ? value(el) : value;
      const explanation = resolve(options.detail);
      const activeDetail = options.active?.(el) ? options.activeDetail : '';
      return [translate(resolve(source)), drawing, [explanation, activeDetail].filter(Boolean).map(line => translate(line)).join(' '), resolve(options.keys)];
    }
    // Named icon buttons still need a visible label. Text buttons and fields
    // already explain themselves unless they have a specific description above.
    if (!el.matches('button,[role=button],summary') || /[\p{L}\p{N}]/u.test(el.innerText)) return null;
    const name = el.getAttribute('aria-label') || el.title || (nativeTitle?.node === el ? nativeTitle.value : '');
    if (!name) return null;
    const drawing = el.matches('[aria-expanded],[aria-haspopup],summary') ? 'open' : null;
    return [translate(name), drawing];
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

  function draw([text, drawing, explanation, keys = []]) {
    caption.textContent = text;
    detail.textContent = explanation || '';
    detail.hidden = !explanation;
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
    const anchor = target.getBoundingClientRect();
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? document.documentElement.clientWidth);
    const bottom = top + (viewport?.height ?? window.innerHeight);
    const gap = 8;
    popup.style.maxWidth = Math.min(explanation ? 294 : 248, right - left - 2 * gap) + 'px';
    const {width, height} = popup.getBoundingClientRect();
    const below = anchor.bottom + gap + height <= bottom - gap;
    const y = below ? anchor.bottom + gap : anchor.top - gap - height;
    const x = anchor.left + (anchor.width - width) / 2;
    popup.style.left = Math.max(left + gap, Math.min(x, right - width - gap)) + 'px';
    popup.style.top = Math.max(top + gap, Math.min(y, bottom - height - gap)) + 'px';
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
    target.setAttribute('data-control-hint-target', '');
    if (event) press = {el, id: event.pointerId, x: event.clientX, y: event.clientY, shown: false};
    const titled = el.closest('[title]');
    if (titled?.title) {
      nativeTitle = {node: titled, value: titled.title};
      titled.title = '';
    }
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
      linger = setTimeout(close, detail.hidden ? 2000 : 4500);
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
