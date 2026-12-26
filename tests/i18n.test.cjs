const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(require.resolve('../' + file),'utf8');
const catalog = read('i18n.js').replace('window.PutsI18n={','window.PutsI18n={messages,translate,');
test('Each source string has one translation across all catalog sections',()=>{
  const seen=new Set();
  for(const row of catalog.split('\n')){
    const fields=row.split('|');
    if(fields.length!==6 || /^\s/.test(row))continue;
    assert.ok(!seen.has(fields[0]),'Duplicate translation for '+fields[0]);
    seen.add(fields[0]);
  }
  assert.ok(seen.size>5000);
});
const presets = read('preset-library.js').split('const library=[')[1].split('];')[0];
const labels = [...presets.matchAll(/(?:name|text|credit)"?:\s*(['"])(.*?)\1/g)].map(m=>m[2]);
labels.push('Trocar variante','Diminuir ou aumentar a velocidade','Modo noturno','Limpar traços nos visuais de desenho',
  'Traços apagados','Favoritar ou desfavoritar o visual','Fixar ou soltar os controles');
const literal = /^(?:AVS · (Dot Plane|Scope Star|Roto Feedback)|\d+ kHz|Ctrl ↵|Esc|F|p|puts|putsputs|PutsPuts|MilkDrop|Gabriel Saraiva|ChatGPT|Geckoo1337|Nebular Afterglow|Radio Browser|Pulso|CC BY-NC-SA 4.0|Butterchurn|butterchurn-presets( 2.4.7)?|p5\.js|projectM)$/;
const modelRows = read('preset-settings.js').split('const models={')[1].split('};')[0];
for (const row of modelRows.matchAll(/\['[^']+'(?:,'[^']+')+\]/g)) {
  labels.push(...[...row[0].matchAll(/'([^']+)'/g)].slice(1).map(m=>m[1]).filter(label=>!/^\d+×$/.test(label)));
}
for (const file of ['index.html','capture.html']) {
  const page = read(file).replace(/<(script|style|svg|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  for (const match of page.matchAll(/(?:aria-label|aria-description|placeholder|title|alt)="([^"]+)"/g)) labels.push(match[1]);
  for (const text of page.split(/<[^>]+>/)) {
    for (const line of text.split('\n')) if (/[a-zA-Z]/.test(line) && !/^a\./.test(line.trim())) labels.push(line.trim());
  }
  assert.match(page.includes('i18n.js') ? page : read(file),/src="i18n\.js/);
}
const root={nodeType:1,matches:()=>false,getAttribute:()=>null,querySelectorAll:()=>[]};
const document={documentElement:root,createTreeWalker:()=>({nextNode:()=>null}),dispatchEvent(){}};
for (const lang of ['pt-BR','en','zh-CN','hi','es','ar']) test('UI, capture and built-in presets in '+lang,()=>{
  const window={addEventListener(){}};
  vm.runInNewContext(catalog,{window,document,navigator:{language:lang},Node:{ELEMENT_NODE:1},NodeFilter:{},CustomEvent:class{},MutationObserver:class{observe(){}}});
  const {messages,language,t,translate,introHeadline,introQuestion}=window.PutsI18n;
  assert.equal(language,lang);
  assert.equal(root.dir,lang==='ar'?'rtl':'ltr');
  const {before,emphasis,after,label}=introHeadline();
  assert.ok(before && emphasis);
  assert.equal(label,before+emphasis+after);
  assert.match(label,/[.。।?？؟]$/);
  if (lang==='pt-BR') assert.deepEqual([before,emphasis,after,label],['Olha o ','som.','','Olha o som.']);
  if (lang==='en') {
    assert.deepEqual([before,emphasis,after,label],['See what you ','hear.','','See what you hear.']);
    assert.equal(t('Dá o play'),'Press play');
    assert.equal(t('Asas de luz'),'Wings of light');
  }
  for (let step=0;step<3;step++) {
    const question=introQuestion(step);
    assert.ok(question.before && question.verb && question.after);
    assert.ok(question.label.includes(question.verb));
    assert.match(question.label, step===2 ? /[?？؟]$/ : /[.。।]$/);
    if (lang!=='en') assert.doesNotMatch(question.label,/Can you|But can you/);
  }
  for (const source of [
    'Pular','Próximo','Começar','Entendi','Começar tutorial','Tentar de novo','Dá o play',
    'Asas de luz','As barras do espectro formam montanhas, abrem asas e se soltam em partículas de luz.',
    'Troca de visual com as setas','Toque no nome da faixa','Experimente com seu som',
    'Agora é com você','Todos os direitos reservados','Atalhos de teclado','Posso colocar a minha música?',
    'Me mostre como colocar minha música','Passo {step} de 3','Escolha como usar seu áudio','Sair do tutorial',
    'Usar visual atual','Copiar pacote','Baixar pacote','Abrir formulário de feedback',
    'Atalhos de teclado. Clique para não mostrar novamente.','Editor de código do preset','Amplitude RMS',
    'Distância de foco','Expansão do depósito','Escala do medidor',
    'Vários estilos!','Escolha um som!','Trocar estilo','Mandala','Ondas','Terreno','Partículas','Anéis',
    'Nesta simulação, graves, médios e agudos alteram a forma, a cor e o movimento do visual.'
  ]) {
    assert.ok(messages.has(source),source);
    if (lang!=='pt-BR' && !['Mandala','Ondas','Terreno','Partículas'].includes(source)) {
      assert.notEqual(t(source),source,source);
    }
  }
  for (const [source,keys] of [
    ['O espectro desenha os traços, e a música alterna pinceladas e efeitos nos espelhos. S muda os eixos e C limpa a tinta.',['S','C']],
    ['A caneta vai e volta sobre o papel. Os traços antigos somem aos poucos. Frequência e amplitude desenham os arcos. P pausa o traço e C limpa o papel.',['P','C']],
    ['Campo amplo de interferência com duas fontes, waveform no relevo e vinheta suave; clique move a fonte e W alterna linhas/pontos.',['W']]
  ]) {
    assert.ok(messages.has(source),source);
    for (const key of keys) assert.match(t(source),new RegExp('(^|[^A-Za-z])'+key+'([^A-Za-z]|$)'),source);
  }
  // Text rendered in a canvas never visits the DOM translator.
  for (const file of ['shader-saturn','relativistic-odyssey','foundry-realms','couch-jacquard',
    'couch-dancing-weave','polarizer-film','guitar-resonance','sound-wave-field','embroidery-hoop','embroidery-bloom']) {
    const code=read('presets/'+file+'.js');
    for (const [,key] of code.matchAll(/(?:\btr\(|\btextFor\(|const instruction=)'([^']+)'/g)) {
      assert.ok(messages.has(key),file+' — '+key);
    }
    if (file==='shader-saturn') {
      const facts=code.split('const facts=[')[1].split('];')[0];
      for (const [,title,caption] of facts.matchAll(/\['([^']+)','([^']+)'/g)) {
        assert.ok(messages.has(title),title);
        assert.ok(messages.has(caption),caption);
        if(lang!=='pt-BR')assert.notEqual(t(caption),caption);
      }
    }
  }
  // Walkthrough strings are created after the static HTML is localized.
  for (const file of ['tab-tour.js','capture-browser.js']) {
    for (const [,source] of read(file).matchAll(/'([^'\n]+)'/g)) {
      if (/[áãçéíóúâêõ]|^[A-Z].* /.test(source) && !['Microsoft Edge','Google Chrome','YouTube Music','Amazon Music','Apple Music'].includes(source)) {
        assert.ok(messages.has(source),source);
        if (lang !== 'pt-BR') assert.notEqual(t(source),source,source);
      }
    }
  }
  const browserTab = t('Guia do {browser}',{browser:'Edge'});
  assert.ok(browserTab.includes('Edge'));
  for (const tab of [browserTab,t('Janela'),t('Tela inteira'),t('Aba do navegador')]) {
    assert.ok(t('No seletor, clique em “{tab}”.',{tab}).includes(tab));
  }
  const action = t('Compartilhar com áudio');
  assert.ok(t('Clique em “{action}” e volte ao PutsPuts.',{action}).includes(action));
  assert.ok(labels.length>350);
  const missing=[...new Set(labels.filter(s=>!literal.test(s)&&!messages.has(s)))];
  assert.deepEqual(missing,[]);
  for(const [key,values] of messages){
    if(!key)continue;
    assert.equal(values.length,5,key);
    assert.ok(t(key).trim(),key);
    assert.deepEqual((t(key).match(/\{\w+\}/g)||[]).sort(),(key.match(/\{\w+\}/g)||[]).sort(),key);
  }
  const card={closest:()=>true};
  assert.equal(translate('Ver Shader · Maré cromática',card,'aria-label'),t('Ver {name}',{name:t('Shader · Maré cromática')}));
  assert.equal(translate('MilkDrop clássico · Geiss',card,'aria-description'),t('MilkDrop clássico')+' · Geiss');
  const meter='{source} · GRAVE {bass} · MÉDIO {mid} · AGUDO {treble} · RMS {rms}';
  assert.equal(translate('SILENCE · GRAVE 0.21 · MÉDIO 0.30 · AGUDO 0.15 · RMS 0.07',{id:'meters',matches:()=>false}),
    t(meter,{source:t('SILENCE'),bass:'0.21',mid:'0.30',treble:'0.15',rms:'0.07'}));
  const largeFile='meu preset.json';
  assert.equal(
    translate('Importação cancelada: Arquivo maior que 5 MB: '+largeFile,{id:'local-preset-status',matches:()=>false}),
    t('Importação cancelada: {detail}',{detail:t('Arquivo maior que 5 MB: {name}',{name:largeFile})})
  );
});
