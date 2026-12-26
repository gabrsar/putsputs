'use strict';
(() => {
  const tour = document.querySelector('.tab-tour');
  const browser = window.captureBrowser;
  if (browser.limited || !navigator.mediaDevices?.getDisplayMedia) {
    if (document.getElementById('capture-welcome')) {
      const explain = () => {
        if (browser.limited) browser.warn(tour);
        else tour.textContent = window.PutsI18n.t('Este navegador não oferece captura de tela. Use um arquivo ou tente compartilhar uma aba no Chrome ou Edge de computador.');
      };
      document.getElementById('pick-tab').hidden = true;
      document.getElementById('share').hidden = true;
      document.addEventListener('puts-language-change',explain);
      explain();
    }
    return;
  }
  const {t} = window.PutsI18n;
  const examples = {
    youtube: ['Deixe uma música tocando em outra aba.', 'Selecione a aba que está tocando.'],
    apps: ['Toque uma música no app {app} e deixe a janela aberta.', 'Selecione a janela do app {app}.'],
    other: ['Inicie a música. Esta opção compartilha a tela inteira e o som do sistema.', 'Selecione a tela que deseja compartilhar.']
  };
  const pickerMarkup = `
    <div class="tour-picker" aria-hidden="true" inert>
      <div class="tour-tabs"><span></span><span></span><span></span></div>
      <div class="tour-panel">
        <div class="tour-list"><div>◉　putsputs</div><div class="tour-song"></div></div>
        <div class="tour-preview"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="tour-native"></div>
        <div class="tour-audio">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <span></span><i><svg class="tour-arrow" viewBox="0 0 68 46" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4Q50 2 62 40M45 33l17 7 2-18"/></svg></i>
        </div>
      </div>
      <div class="tour-footer"><b></b><span>Cancelar</span></div>
      <svg class="tour-pointer" viewBox="0 0 22 26"><path d="M2 2v21l6-6 4 8 4-2-4-8h8Z" fill="white" stroke="#111827" stroke-width="1.6"/></svg>
    </div>`;

  function configurePicker(root, source) {
    root.dataset.source = source;
    root.classList.toggle('tour-mac',browser.mac);
    root.classList.toggle('tour-system',browser.mac && source !== 'youtube');
    const tabs = root.querySelector('.tour-tabs').children;
    tabs[0].textContent = browser.name ? t('Guia do {browser}', {browser:browser.name}) : t('Aba do navegador');
    tabs[1].textContent = t('Janela');
    tabs[2].textContent = t('Tela inteira');
    const chosen = tabs[source === 'youtube' ? 0 : source === 'apps' ? 1 : 2];
    for (const tab of tabs) tab.classList.toggle('chosen',tab === chosen);
    root.querySelector('.tour-native').textContent = t(source === 'apps' ? 'Escolher uma janela' : 'Escolher uma tela');
    root.querySelector('.tour-audio span').textContent = t(source === 'youtube'
      ? 'Compartilhar com áudio da guia' : 'Compartilhar com áudio do sistema');
    root.querySelector('.tour-footer span').textContent = t('Cancelar');
    return chosen;
  }

  function pointAt(box, target) {
    const bounds = box.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const pointer = box.querySelector('.tour-pointer');
    pointer.style.left = rect.left - bounds.left + rect.width * .55 + 'px';
    pointer.style.top = rect.top - bounds.top + rect.height * .55 + 'px';
  }

  tour.innerHTML = `
    <div id="tour-heading" class="tour-heading"></div>
    <div class="tour-sources" role="group" aria-labelledby="tour-heading">
      <button type="button" data-source="youtube" aria-controls="tour-stage">
        <span class="tour-art" aria-hidden="true"><i>▶</i></span><span class="tour-name">YouTube</span>
      </button>
      <button type="button" data-source="apps" aria-controls="tour-stage">
        <span class="tour-art" aria-hidden="true"><svg viewBox="0 0 20 20"></svg></span><span class="tour-name">Apps</span>
      </button>
      <button type="button" data-source="other" aria-controls="tour-stage">
        <span class="tour-art" aria-hidden="true"><svg viewBox="0 0 32 26" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="2" y="2" width="28" height="18" rx="3"/><path d="M11 24h10m-5-4v4" stroke-linecap="round"/></svg></span><span class="tour-name">Outro</span>
      </button>
    </div>
    <div class="tour-stage" id="tour-stage">
      <p></p>
      ${pickerMarkup}
      <div class="tour-caption"></div>
    </div>`;
  const stage = tour.querySelector('.tour-stage');
  const progress = document.createElement('span');
  progress.className = 'tour-progress';
  progress.setAttribute('aria-hidden','true');
  const sources = [...tour.querySelectorAll('button')];
  const companion = document.createElement('dialog');
  companion.id = 'capture-companion';
  companion.setAttribute('aria-labelledby','tour-heading');
  companion.setAttribute('aria-describedby','tour-stage');
  const counter = document.createElement('span');
  counter.className = 'tour-counter';
  const timeline = document.createElement('div');
  timeline.className = 'tour-timeline';
  timeline.setAttribute('aria-hidden','true');
  const picker = tour.querySelector('.tour-picker');
  const pointer = tour.querySelector('.tour-pointer');
  const song = tour.querySelector('.tour-song');
  // The first target is a real control, outside the illustrated browser.
  const shareButton = document.getElementById('capture-start') || document.getElementById('pick-tab');
  shareButton?.insertAdjacentHTML('beforeend',`
    <svg class="tour-start-arrow" aria-hidden="true" viewBox="0 0 52 42" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M48 4C26 4 12 15 12 37M3 25l9 12 13-9"/>
    </svg>`);
  let steps;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = sources[0], step = 0, visible = false, playback;

  const apps = [
    ['Spotify','#326c54','<circle cx="10" cy="10" r="10" fill="#1ed760"/><path d="M4 7q6-2 12 1M5 10q5-1.5 10 1M6 13q4-1 8 1" fill="none" stroke="#081710" stroke-linecap="round" stroke-width="1.6"/>'],
    ['YouTube Music','#aa243b','<circle cx="10" cy="10" r="10" fill="#f03"/><circle cx="10" cy="10" r="6" fill="none" stroke="white"/><path d="M8 6.5v7l5-3.5Z" fill="white"/>'],
    ['Amazon Music','#00758a','<rect width="20" height="20" rx="5" fill="#1de2ff"/><path d="M3 12q6 6 14 0l-1 3m1-3h-3M5 10V7q2-3 4 0v3-3q2-3 4 0v3" stroke="#031538" stroke-width="1.5" fill="none"/>'],
    ['Deezer','#7739ce','<rect width="20" height="20" rx="5" fill="#a238ff"/><path d="M3 7v3m3-5v8m4-5v8m4-11v8m3-6v3" stroke="white" stroke-width="2.4"/>'],
    ['Apple Music','#dc3757','<rect width="20" height="20" rx="5" fill="#fc365e"/><path fill="white" d="M7 5l9-2v10a2.6 2.2 0 1 1-1.5-2V7l-6 1.3V15A2.6 2.2 0 1 1 7 13Z"/>']
  ];
  const appButton = sources[1];
  const appIcon = appButton.querySelector('svg');
  let appIndex = 0;
  appIcon.innerHTML = apps[appIndex][2];

  function pause(paused) {
    tour.classList.toggle('tour-paused',paused);
    for (const item of sources) {
      const current = item === selected;
      item.setAttribute('aria-pressed',current);
      const label = item.querySelector('.tour-name').textContent;
      const action = current && !paused ? 'Pausar' : 'Reproduzir';
      item.setAttribute('aria-label',motion.matches ? label : t(action) + ' · ' + label);
    }
    const method = paused ? 'pause' : 'play';
    playback?.[method]();
    for (const animation of stage.getAnimations({subtree:true})) animation[method]();
  }

  function aim() {
    if (visible && !motion.matches && steps[step].target) pointAt(picker,steps[step].target);
  }

  function render() {
    playback?.cancel();
    playback = null;
    const tabOn = browser.mac && selected.dataset.source === 'youtube';
    const current = steps[step];
    const frame = motion.matches ? 3 : current.frame;
    const first = !current.target;
    tour.classList.toggle('tour-starting',first && !motion.matches);
    shareButton?.classList.toggle('tour-start-hint',visible && !companion.open && (first || motion.matches));
    if (companion.open) {
      counter.textContent = (step+1) + ' / ' + steps.length;
      for (const [i,segment] of [...timeline.children].entries()) {
        segment.classList.toggle('completed',i < step);
        if (i === step) segment.append(progress);
      }
    }
    tour.dataset.step = frame;
    tour.classList.toggle('tour-default-on',tabOn);
    tour.querySelector('.tour-footer b').textContent = t(tabOn || frame >= 2 ? 'Compartilhar com áudio' : 'Compartilhar');
    const caption = tour.querySelector('.tour-caption');
    caption.textContent = motion.matches ? steps.map(item=>item.text).join(' ') : current.text;
    if (!visible || motion.matches) return;
    aim();
    if (!first && !(tabOn && frame === 2)) pointer.animate([{scale:1},{scale:.72},{scale:1}],{delay:520,duration:280});
    caption.animate([{opacity:.3,translate:'0 4px'},{opacity:1,translate:'0 0'}],300);
    // The playback bar is the clock, so pause and resume also keep the caption in sync.
    const total = companion.open ? current.duration : steps.reduce((n,item)=>n+item.duration,0);
    const elapsed = companion.open ? 0 : steps.slice(0,step).reduce((n,item)=>n+item.duration,0);
    playback = progress.animate([
      {transform:'scaleX('+elapsed/total+')'},
      {transform:'scaleX('+(elapsed+current.duration)/total+')'}
    ],{duration:current.duration,fill:'forwards'});
    playback.onfinish = event => {
      if (event.target !== playback) return;
      step = (step+1)%steps.length;
      if (!companion.open && step === 0 && selected === appButton) {
        appIndex = (appIndex+1)%apps.length;
        appIcon.innerHTML = apps[appIndex][2];
        choose(appButton);
        return;
      }
      render();
    };
  }

  function choose(button) {
    selected = button;
    if (!companion.open) selected.append(progress);
    pause(false);
    const source = button.dataset.source;
    const name = browser.name;
    const tab = configurePicker(tour,source);
    const toggle = tour.querySelector('.tour-audio i');
    const native = browser.mac && source !== 'youtube';
    const action = tour.querySelector(native ? '.tour-native' : '.tour-footer b');
    const switchHint = browser.mac && source === 'youtube' ? 'Deixe o áudio da aba ligado.'
      : 'Se a chave de áudio estiver cinza, clique para deixá-la azul.';
    const finish = !native ? 'Clique em “{action}” e volte ao PutsPuts.'
      : source === 'apps' ? 'Clique em “{action}” e selecione a janela no macOS.' : 'Clique em “{action}” e selecione a tela no macOS.';
    steps = [];
    if (!companion.open) steps.push({frame:0, duration:3200, text:t('Primeiro, clique em “{action}”.',{action:t('Compartilhar áudio')})});
    steps.push({frame:0, duration:2200, target:tab, text:t('No seletor, clique em “{tab}”.',{tab:tab.textContent})});
    if (!native) steps.push({frame:1, duration:2400, target:song, text:t(examples[source][1],{app:apps[appIndex][0]})});
    steps.push(
      {frame:2, duration:3000, target:toggle, text:t(switchHint)},
      {frame:3, duration:3200, target:action, text:t(finish,{action:native ? action.textContent : t('Compartilhar com áudio')})}
    );
    if (companion.open) timeline.replaceChildren(...steps.map(()=>document.createElement('span')));
    tour.querySelector('.tour-heading').textContent = t('Demonstração · {browser}', {browser:name || t('Navegador')});
    tour.querySelector('p').textContent = t(examples[source][0],{app:apps[appIndex][0]});
    song.replaceChildren();
    if (source !== 'youtube') {
      const thumbnail = document.createElement('span');
      thumbnail.className = 'tour-thumbnail';
      song.append(thumbnail);
    }
    if (button === appButton) {
      const [name,color,icon] = apps[appIndex];
      tour.style.setProperty('--tour-app',color);
      const previewIcon = appIcon.cloneNode(false);
      previewIcon.innerHTML = icon;
      song.append(previewIcon,name);
    } else if (source === 'youtube') {
      song.append(button.querySelector('i').cloneNode(true),button.querySelector('.tour-name').textContent);
    }
    step = 0;
    render();
  }
  for (const button of sources) button.onclick = () => {
    if (selected === button && !motion.matches) {
      pause(!tour.classList.contains('tour-paused'));
    } else choose(button);
  };
  motion.onchange = () => choose(selected);
  document.addEventListener('puts-language-change',() => choose(selected));
  new ResizeObserver(aim).observe(picker);
  new IntersectionObserver(([entry]) => {
    if (companion.open || visible === entry.isIntersecting) return;
    visible = entry.isIntersecting;
    if (!visible) { step = 0; pause(false); }
    render();
  }).observe(tour);
  window.PutsI18n.apply(tour);
  choose(selected);

  // Move the same demo into the top layer while the browser owns the center.
  // The selected source survives a cancellation, even in the separate capture window.
  document.addEventListener('puts-display-picker',({detail:{closed,preferredSurface}}) => {
    if (companion.open) return;
    const home = tour.parentElement;
    const source = {browser:'youtube',window:'apps',monitor:'other'}[preferredSurface];
    const options = tour.querySelector('.tour-sources');
    options.inert = true;
    tour.append(counter,timeline);
    companion.append(tour);
    document.body.append(companion);
    companion.showModal();
    visible = true;
    choose(sources.find(button=>button.dataset.source === source) || selected);

    closed.then(errorName => {
      companion.close();
      companion.remove();
      counter.remove();
      timeline.remove();
      options.inert = false;
      home.prepend(tour);
      visible = tour.getClientRects().length > 0;
      choose(selected);
      if (errorName === 'NotAllowedError') window.captureGuide?.open();
    });
  });

  // Keep the retry in the window that requested capture, including capture.html.
  window.showMissingTrack = (surface, retry) => {
    const source = browser.mac && surface === 'window' ? 'apps'
      : browser.mac && surface === 'monitor' ? 'other' : 'youtube';
    const native = source !== 'youtube';
    const isWindow = source === 'apps';
    document.querySelector('#missing-track[open]')?.close();
    const dialog = document.createElement('dialog');
    dialog.id = 'missing-track';
    dialog.setAttribute('aria-labelledby','audio-help-title');
    dialog.setAttribute('aria-describedby','audio-help-detail');
    dialog.innerHTML = `
      <h2 id="audio-help-title"></h2>
      <p id="audio-help-detail"></p>
      <div class="tab-tour" aria-hidden="true">
        <div class="tour-heading"></div>
        ${pickerMarkup}
      </div>
      <div class="audio-help-actions">
        <button type="button" id="dismiss-share">Agora não</button>
        <button type="button" id="retry-share" autofocus></button>
      </div>`;
    const demo = dialog.querySelector('.tab-tour');
    const box = demo.querySelector('.tour-picker');
    const button = dialog.querySelector('#retry-share');
    const song = box.querySelector('.tour-song');
    const toggle = box.querySelector('.tour-audio i');
    const share = box.querySelector('.tour-footer b');
    const next = native ? box.querySelector('.tour-native') : share;
    const cursor = box.querySelector('.tour-pointer');
    const close = () => dialog.close();
    let timeout, target;

    function localize() {
      dialog.querySelector('h2').textContent = t(native ? 'Ative o áudio do sistema' : 'Ative o áudio da aba');
      dialog.querySelector('p').textContent = t(!native ? 'No seletor do navegador, escolha a aba da música e ative o compartilhamento de áudio da aba.'
        : isWindow ? 'Ligue o áudio e escolha a janela no macOS.' : 'Ligue o áudio e escolha a tela no macOS.');
      button.textContent = t(!native ? 'Escolher aba' : isWindow ? 'Escolher janela' : 'Escolher tela');
      dialog.querySelector('#dismiss-share').textContent = t('Agora não');
      demo.querySelector('.tour-heading').textContent = t('Demonstração · {browser}',{browser:browser.name || t('Navegador')});
      configurePicker(demo, source);
      song.textContent = t('Minha música');
      play();
    }

    // Show the missing setting first, then the next action in the actual picker.
    const sequence = native
      ? [[1,toggle,1850],[2,toggle,1600],[3,next,1750]]
      : [[0,song,520],[1,toggle,1700],[2,toggle,1500],[3,next,1550]];
    function play(index = 0) {
      clearTimeout(timeout);
      if (!dialog.open) return;
      const [frame,aimAt,hold] = sequence[motion.matches ? sequence.length-1 : index];
      demo.dataset.step = frame;
      share.textContent = t(frame >= 2 ? 'Compartilhar com áudio' : 'Compartilhar');
      target = aimAt;
      if (motion.matches) return;
      pointAt(box,target);
      if (frame !== 1) cursor.animate([{scale:1},{scale:.72},{scale:1}],{delay:frame === 2 ? 0 : 380,duration:230});
      timeout = setTimeout(()=>play((index+1)%sequence.length), hold);
    }
    const resize = new ResizeObserver(()=>{ if (target && dialog.open) pointAt(box,target); });
    resize.observe(box);
    dialog.querySelector('#dismiss-share').onclick = close;
    button.onclick = () => {
      close();
      // getDisplayMedia must run synchronously in this click, before any await.
      retry(native ? surface : 'browser');
    };
    document.addEventListener('puts-audio-selected',close);
    document.addEventListener('puts-language-change',localize);
    motion.addEventListener('change',localize);
    dialog.onclose = () => {
      clearTimeout(timeout);
      resize.disconnect();
      motion.removeEventListener('change',localize);
      document.removeEventListener('puts-language-change',localize);
      document.removeEventListener('puts-audio-selected',close);
      dialog.remove();
    };
    localize();
    document.body.append(dialog);
    dialog.showModal();
    play();
  };
})();
