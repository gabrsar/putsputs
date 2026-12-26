(() => {
  const trigger = document.querySelector('.about-faq button[data-faq-shader]');
  if (!trigger) return;

  const byId = id => document.getElementById(id);
  const t = source => window.PutsI18n?.t(source) ?? source;
  const limit = 5_000_000;
  const dialog = document.createElement('dialog');
  dialog.id = 'faq-shader-dialog';
  dialog.dataset.i18nIgnore = '';
  dialog.setAttribute('aria-labelledby', 'faq-shader-title');
  dialog.innerHTML = `
    <header class="dialog-header">
      <h2 id="faq-shader-title" data-label="Enviar shader"></h2>
      <button type="button" class="icon-button" data-close>
        <svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>
      </button>
    </header>
    <p data-label="Escolha o visual atual ou um arquivo seu. Confira o código e os ajustes antes de abrir o formulário."></p>
    <p data-label="No MilkDrop Lab, use Exportar → Butterchurn JSON."></p>
    <div class="faq-shader-actions">
      <button type="button" data-editor autofocus data-label="Usar visual atual"></button>
      <button type="button" data-file data-label="Escolher arquivo"></button>
      <input type="file" accept=".frag,.glsl,.js,.txt,.milk,.json" hidden>
    </div>
    <label class="faq-shader-field" data-library hidden>
      <span data-label="Preset da biblioteca"></span>
      <select></select>
    </label>
    <p data-source-status role="status" hidden></p>
    <section data-review hidden>
      <label class="faq-shader-field" for="faq-shader-payload" data-label="Pacote para feedback"></label>
      <textarea id="faq-shader-payload" readonly dir="ltr" spellcheck="false"></textarea>
      <details data-source>
        <summary data-label="Ver código-fonte"></summary>
        <pre dir="ltr" tabindex="0"></pre>
      </details>
      <p data-label="Cole o pacote no feedback. Se ele for grande, compartilhe um link para o arquivo."></p>
      <div class="faq-shader-actions">
        <button type="button" data-copy data-label="Copiar pacote"></button>
        <button type="button" data-download data-label="Baixar pacote"></button>
        <a class="primary faq-shader-form" target="_blank" rel="noopener noreferrer"
          data-label="Abrir formulário de feedback"></a>
      </div>
      <p data-action-status role="status" hidden></p>
    </section>
  `;
  document.body.append(dialog);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', dialog.id);

  const fileInput = dialog.querySelector('input[type=file]');
  const libraryField = dialog.querySelector('[data-library]');
  const librarySelect = libraryField.querySelector('select');
  const sourceStatus = dialog.querySelector('[data-source-status]');
  const actionStatus = dialog.querySelector('[data-action-status]');
  const review = dialog.querySelector('[data-review]');
  const output = byId('faq-shader-payload');
  const sourcePreview = dialog.querySelector('[data-source]');
  const feedback = dialog.querySelector('.faq-shader-form');
  const close = dialog.querySelector('[data-close]');
  let library = [], packageName = '', revision = 0;

  function status(element, label = '') {
    element.dataset.label = label;
    element.hidden = !label;
    element.textContent = t(label);
  }

  function translate() {
    for (const element of dialog.querySelectorAll('[data-label]')) {
      element.textContent = t(element.dataset.label);
    }
    if (library.length) librarySelect.options[0].textContent = t('Selecione um preset.');
    close.setAttribute('aria-label', t('Fechar'));
    const href = byId('feedback-form')?.getAttribute('href');
    if (href) feedback.href = href;
    else feedback.removeAttribute('href');
  }

  function clearReview() {
    review.hidden = true;
    output.value = '';
    sourcePreview.open = false;
    sourcePreview.querySelector('pre').textContent = '';
    status(actionStatus);
  }

  function clear() {
    revision++;
    library = [];
    libraryField.hidden = true;
    librarySelect.replaceChildren();
    status(sourceStatus);
    clearReview();
  }

  function showReview(name, language, code, settings = null) {
    packageName = name.trim().slice(0, 100) || t('Meu shader');
    output.value = JSON.stringify({
      format: 'putsputs-shader-feedback',
      version: 1,
      name: packageName,
      language,
      settings,
      code
    }, null, 2);
    sourcePreview.querySelector('pre').textContent = code;
    status(actionStatus);
    review.hidden = false;
    output.focus();
  }

  function sourceLanguage(code) {
    if (ShaderStudio.isShader(code)) return 'glsl';
    if (MilkDrop.isPreset(code)) return 'putsputs-milkdrop';
    return 'javascript';
  }

  function useEditor() {
    clear();
    const code = window.codeEditor?.getValue();
    const preset = byId('preset').value;
    if (!code?.trim()) {
      status(sourceStatus, 'O código ainda não está disponível. Aguarde o visual carregar ou escolha um arquivo.');
      return;
    }
    const active = window.PutsShaderFeedbackState?.(code, preset);
    if (!active) status(sourceStatus, 'O código ainda não foi aplicado. O pacote inclui somente o código.');
    const settings = active ? {seed: active.seed, ...active.settings} : null;
    showReview(byId('local-preset-name').value, sourceLanguage(code), code, settings);
  }

  function showLibraryPreset(record) {
    const {name, code, seed} = record;
    showReview(name, sourceLanguage(code), code, seed == null ? null : {seed: String(seed).slice(0, 80)});
  }

  function readLibrary(records) {
    library = records.filter(record =>
      typeof record?.name === 'string' && typeof record.code === 'string' && record.code.trim());
    if (!library.length) return false;
    if (library.length === 1) showLibraryPreset(library[0]);
    else {
      librarySelect.replaceChildren(new Option(t('Selecione um preset.'), ''));
      library.forEach((record, index) => librarySelect.add(new Option(record.name.trim().slice(0, 100), String(index))));
      libraryField.hidden = false;
      librarySelect.focus();
    }
    return true;
  }

  function butterchurn(data) {
    const equationFields = ['init_eqs_eel', 'frame_eqs_eel', 'pixel_eqs_eel'];
    if (![1, 2].includes(data?.version) || !equationFields.every(key => typeof data[key] === 'string')) return;
    // Keep the Lab export's shader and parameter fields. Project history and other metadata are outside this format.
    const fields = (source, equations) => {
      const values = Object.entries(source?.baseVals ?? {}).filter(([, value]) => Number.isFinite(value));
      return {
        baseVals: Object.fromEntries(values),
        ...Object.fromEntries(equations.map(key => [key, typeof source?.[key] === 'string' ? source[key] : '']))
      };
    };
    const layers = (key, equations) => Array.isArray(data[key])
      ? data[key].slice(0, 4).map(layer => fields(layer, equations))
      : [];
    return {
      version: data.version,
      ...fields(data, equationFields),
      shapes: layers('shapes', ['init_eqs_eel', 'frame_eqs_eel']),
      waves: layers('waves', ['init_eqs_eel', 'frame_eqs_eel', 'point_eqs_eel']),
      warp: typeof data.warp === 'string' ? data.warp : '',
      comp: typeof data.comp === 'string' ? data.comp : ''
    };
  }

  function previewFile(name, extension, text) {
    if (!text.trim()) return false;
    if (extension === 'json') {
      let data;
      try { data = JSON.parse(text); } catch { return false; }
      const records = Array.isArray(data) ? data : data?.presets;
      if (Array.isArray(records)) return readLibrary(records);
      const preset = butterchurn(data);
      if (!preset) return false;
      showReview(name, 'butterchurn-json', JSON.stringify(preset, null, 2));
    } else {
      const modes = {frag: 'glsl', glsl: 'glsl', js: 'javascript', txt: 'text', milk: 'milkdrop'};
      if (!Object.hasOwn(modes, extension)) return false;
      if (extension === 'milk' && !/^\s*\[preset00\][\t ]*\r?$/im.test(text)) return false;
      const language = extension === 'js' ? sourceLanguage(text)
        : extension === 'txt' && ShaderStudio.isShader(text) ? 'glsl'
        : modes[extension];
      showReview(name, language, text);
    }
    return true;
  }

  async function readFile({target}) {
    const file = target.files[0];
    target.value = '';
    if (!file) return;
    clear();
    const request = revision;
    if (file.size > limit) {
      status(sourceStatus, 'O arquivo ultrapassa o limite de 5 MB.');
      return;
    }
    const extension = file.name.split('.').pop().toLowerCase();
    try {
      let code;
      if (extension === 'milk') {
        const bytes = await file.arrayBuffer();
        try { code = new TextDecoder('utf-8', {fatal: true}).decode(bytes); }
        catch { code = new TextDecoder('windows-1252').decode(bytes); }
      } else code = await file.text();
      if (request !== revision || !dialog.open) return;
      if (!previewFile(file.name.replace(/\.[^.]+$/, ''), extension, code)) {
        status(sourceStatus, 'Este arquivo não contém um preset compatível.');
      }
    } catch {
      if (request === revision && dialog.open) status(sourceStatus, 'Não foi possível ler o arquivo.');
    }
  }

  async function copyPackage() {
    const request = revision;
    try {
      await navigator.clipboard.writeText(output.value);
      if (request === revision && dialog.open) status(actionStatus, 'Pacote copiado. Cole no formulário de feedback.');
    } catch {
      if (request !== revision || !dialog.open) return;
      output.focus();
      output.select();
      status(actionStatus, 'Copie o pacote selecionado manualmente.');
    }
  }

  function downloadPackage() {
    const url = URL.createObjectURL(new Blob([output.value], {type: 'application/json'}));
    const link = document.createElement('a');
    const slug = packageName.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 64);
    link.href = url;
    link.download = (slug || 'putsputs') + '-feedback.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  trigger.addEventListener('click', () => {
    clear();
    translate();
    dialog.showModal();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', clear);
  dialog.querySelector('[data-editor]').addEventListener('click', useEditor);
  dialog.querySelector('[data-file]').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', readFile);
  librarySelect.addEventListener('change', () => {
    revision++;
    clearReview();
    if (librarySelect.value !== '') showLibraryPreset(library[Number(librarySelect.value)]);
  });
  dialog.querySelector('[data-copy]').addEventListener('click', copyPackage);
  dialog.querySelector('[data-download]').addEventListener('click', downloadPackage);
  feedback.addEventListener('click', event => {
    if (feedback.hasAttribute('href')) return;
    event.preventDefault();
    status(actionStatus, 'O formulário de feedback está indisponível.');
  });
  document.addEventListener('puts-language-change', translate);
})();
