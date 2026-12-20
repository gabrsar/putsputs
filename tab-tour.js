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
    youtube: ['Primeiro, toque uma música em outra aba.', 'Selecione a aba que está tocando.'],
    apps: ['Toque uma música no app {app} e deixe a janela aberta.', 'Selecione a janela do app {app}.'],
    other: ['Inicie a música. Esta opção compartilha a tela inteira e o som do sistema.', 'Selecione a tela que deseja compartilhar.']
  };
  tour.innerHTML = `
    <p></p>
    <div class="tour-sources">
      <button type="button" data-source="youtube"><i aria-hidden="true">▶</i>YouTube</button>
      <button type="button" data-source="apps"><svg aria-hidden="true" viewBox="0 0 20 20"></svg><span>Apps</span></button>
      <button type="button" data-source="other"><i aria-hidden="true">♫</i>Outro</button>
    </div>
    <div class="tour-stage">
    <div class="tour-heading"></div>
    <div class="tour-picker" aria-hidden="true">
      <div class="tour-tabs"><span></span><span></span><span></span></div>
      <div class="tour-panel">
        <div class="tour-list"><div>◉　putsputs</div><div class="tour-song"></div></div>
        <div class="tour-preview"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="tour-audio"><span>Compartilhar com áudio da guia</span><i></i></div>
      </div>
      <div class="tour-footer"><b>Compartilhar com áudio</b><span>Cancelar</span></div>
      <svg class="tour-pointer" viewBox="0 0 22 26"><path d="M2 2v21l6-6 4 8 4-2-4-8h8Z" fill="white" stroke="#111827" stroke-width="1.6"/></svg>
    </div>
    <div class="tour-caption"></div></div>`;
  const sources = [...tour.querySelectorAll('button')];
  const picker = tour.querySelector('.tour-picker');
  const pointer = tour.querySelector('.tour-pointer');
  const song = tour.querySelector('.tour-song');
  const tabs = [...tour.querySelector('.tour-tabs').children];
  const targets = [tabs[0], song,
    tour.querySelector('.tour-audio i'), tour.querySelector('.tour-footer b')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = sources[0], step = 0, visible = false, timer;

  const apps = [
    ['Spotify','#326c54','<circle cx="10" cy="10" r="10" fill="#1ed760"/><path d="M4 7q6-2 12 1M5 10q5-1.5 10 1M6 13q4-1 8 1" fill="none" stroke="#081710" stroke-linecap="round" stroke-width="1.6"/>'],
    ['YouTube Music','#aa243b','<circle cx="10" cy="10" r="10" fill="#f03"/><circle cx="10" cy="10" r="6" fill="none" stroke="white"/><path d="M8 6.5v7l5-3.5Z" fill="white"/>'],
    ['Amazon Music','#00758a','<rect width="20" height="20" rx="5" fill="#1de2ff"/><path d="M3 12q6 6 14 0l-1 3m1-3h-3M5 10V7q2-3 4 0v3-3q2-3 4 0v3" stroke="#031538" stroke-width="1.5" fill="none"/>'],
    ['Deezer','#7739ce','<rect width="20" height="20" rx="5" fill="#a238ff"/><path d="M3 7v3m3-5v8m4-5v8m4-11v8m3-6v3" stroke="white" stroke-width="2.4"/>'],
    ['Apple Music','#dc3757','<rect width="20" height="20" rx="5" fill="#fc365e"/><path fill="white" d="M7 5l9-2v10a2.6 2.2 0 1 1-1.5-2V7l-6 1.3V15A2.6 2.2 0 1 1 7 13Z"/>']
  ];
  const appButton = sources[1];
  const appIcon = appButton.querySelector('svg');
  let appIndex = 0, iconIndex = 0, appTimer;
  function showIcon(index) {
    iconIndex = index;
    appIcon.innerHTML = apps[index][2];
    if (!motion.matches && visible) {
      appIcon.animate([{opacity:0,translate:'0 5px'}, {opacity:1,translate:'0 0'}], 300);
    }
  }
  function rotateIcons() {
    clearInterval(appTimer);
    if (visible && !motion.matches) {
      appTimer = setInterval(() => showIcon((iconIndex+1)%apps.length), 2000);
    }
  }
  showIcon(0);

  function aim() {
    const box = picker.getBoundingClientRect();
    const target = targets[step].getBoundingClientRect();
    pointer.style.left = target.left - box.left + target.width * .63 + 'px';
    pointer.style.top = target.top - box.top + target.height * .67 + 'px';
  }

  function render() {
    clearTimeout(timer);
    const steps = [
      t('No seletor, clique em “{tab}”.', {tab:targets[0].textContent}),
      t(examples[selected.dataset.source][1],{app:apps[appIndex][0]}),
      t('Se a chave de áudio estiver cinza, clique para deixá-la azul.'),
      t('Clique em “{action}” e volte ao PutsPuts.', {action:t('Compartilhar com áudio')})
    ];
    tour.dataset.step = step;
    tour.querySelector('.tour-footer b').textContent = t(step < 2 ? 'Compartilhar' : 'Compartilhar com áudio');
    const caption = tour.querySelector('.tour-caption');
    caption.textContent = motion.matches ? steps.join(' ') : steps[step];
    if (!visible || motion.matches) return;
    aim();
    pointer.animate([{scale:1},{scale:.72},{scale:1}],{delay:520,duration:280});
    caption.animate([{opacity:.3,translate:'0 4px'},{opacity:1,translate:'0 0'}],300);
    timer = setTimeout(() => {
      step = (step+1)%steps.length;
      if (step === 0 && selected === appButton) {
        appIndex = (appIndex+1)%apps.length;
        choose(appButton);
        return;
      }
      render();
    }, [2200,2400,3000,3200][step]);
  }

  function choose(button) {
    selected = button;
    for (const item of sources) item.setAttribute('aria-pressed',item === button);
    const source = button.dataset.source;
    const name = browser.name;
    tour.dataset.source = source;
    tour.querySelector('.tour-heading').textContent = t('Demonstração · {browser}', {browser:name || t('Navegador')});
    tabs[0].textContent = name ? t('Guia do {browser}', {browser:name}) : t('Aba do navegador');
    tabs[1].textContent = t('Janela');
    tabs[2].textContent = t('Tela inteira');
    targets[0] = tabs[sources.indexOf(button)];
    for (const tab of tabs) tab.classList.toggle('chosen',tab === targets[0]);
    tour.querySelector('p').textContent = t(examples[source][0],{app:apps[appIndex][0]});
    tour.querySelector('.tour-audio span').textContent = t(source === 'youtube'
      ? 'Compartilhar com áudio da guia' : 'Compartilhar com áudio do sistema');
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
      song.append(button.firstElementChild.cloneNode(true),button.lastChild.textContent);
    }
    step = motion.matches ? 3 : 0;
    render();
  }
  for (const button of sources) button.onclick = () => {
    if (button === appButton) appIndex = selected === button ? (appIndex+1)%apps.length : iconIndex;
    choose(button);
  };
  motion.onchange = () => { rotateIcons(); choose(selected); };
  document.addEventListener('puts-language-change',() => choose(selected));
  new ResizeObserver(aim).observe(picker);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    rotateIcons();
    if (!visible) step = motion.matches ? 3 : 0;
    render();
  }).observe(tour);
  window.PutsI18n.apply(tour);
  choose(selected);
})();
