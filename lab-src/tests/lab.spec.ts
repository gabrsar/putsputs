import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function open(page:Page) {
  await page.goto('/lab/');
  await expect(page.locator('footer')).toContainText('Renderizando');
  await expect(page.locator('.monaco-editor')).toBeVisible();
}
function status(page:Page) { return page.locator('footer > span').first(); }

async function replaceCode(page:Page, code:string) {
  await page.locator('.monaco-editor .view-lines').click({position:{x:40,y:14}});
  const modifier=await page.evaluate(()=>/mac/i.test(navigator.platform)?'Meta':'Control');
  await page.keyboard.press(modifier+'+a');
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.evaluate(text=>navigator.clipboard.writeText(text),code);
  await page.keyboard.press(modifier+'+v');
}
async function apply(page:Page) {
  await page.getByRole('button',{name:'Aplicar preset',exact:true}).click();
}

test('keeps the rendered preset after EEL and GLSL errors, then recovers',async({page})=>{
  await open(page);
  await page.getByRole('switch').click();
  await page.getByRole('button',{name:'Pausar',exact:true}).click();
  const pixels=async()=>page.locator('.frame-canvas').evaluate((e:HTMLCanvasElement)=>e.toDataURL());
  const original=await pixels();
  await replaceCode(page,'q1 = 2;\nzoom = some_missing_function(1);');
  await apply(page);
  await expect(status(page)).toContainText('Último preset válido');
  await expect(page.locator('.error-list')).toContainText('frame · L2');
  expect(await pixels()).toBe(original);
  await replaceCode(page,'zoom = 1.02;\nq1 = bass;');
  await apply(page);
  await expect(status(page)).toContainText('Renderizando');
  await page.getByRole('tab',{name:'Shader Composite'}).click();
  const previous=await pixels();
  await replaceCode(page,'shader_body {\n  ret = unknown_color;\n}');
  await apply(page);
  await expect(status(page)).toContainText('Último preset válido');
  await expect(page.locator('.error-list')).toContainText('comp · L2');
  expect(await pixels()).toBe(previous);
  await replaceCode(page,'shader_body {\n  ret = vec3(0.1, 0.3, 0.2);\n}');
  await apply(page);
  await expect(status(page)).toContainText('Renderizando');
  expect(await pixels()).not.toBe(previous);

  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await expect.poll(()=>page.locator('.frame-canvas').evaluate((canvas:HTMLCanvasElement)=>
    canvas.getContext('2d')!.getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data[1])).toBeGreaterThan(50);
  const screenshot=(await page.locator('.display').screenshot()).toString('base64');
  const colors=await page.evaluate(async data=>{
    const png=Uint8Array.from(atob(data),byte=>byte.charCodeAt(0));
    const image=await createImageBitmap(new Blob([png],{type:'image/png'}));
    const canvas=new OffscreenCanvas(image.width,image.height);
    const context=canvas.getContext('2d')!;
    context.drawImage(image,0,0);
    const x=Math.floor(image.width/2), y=Math.floor(image.height/2);
    return [[x,y],[x,8],[x,image.height-8],[8,y],[image.width-8,y]].map(([px,py])=>
      Array.from(context.getImageData(px,py,1,1).data));
  },screenshot);
  expect(colors[0][1]).toBeGreaterThan(50);
  for(const color of colors.slice(1)) expect(color).toEqual(colors[0]);
});

test('uses actual manual band inputs, renders the mesh and maximizes the preview',async({page})=>{
  await open(page);
  const canvas=page.locator('.frame-canvas');
  const hasLight=await canvas.evaluate((e:HTMLCanvasElement)=>e.getContext('2d')!.getImageData(0,0,e.width,e.height).data.some((value,index)=>index%4!==3&&value>125));
  expect(hasLight).toBe(true);
  await page.getByLabel('Fonte de áudio').selectOption('manual');
  await page.getByRole('slider',{name:'bass',exact:true}).focus();
  await page.keyboard.press('End');
  await expect(page.locator('.band-0 strong')).toHaveText('3.00');
  await page.getByRole('button',{name:'Alternar malha por pixel'}).click();
  await expect(page.locator('.mesh-canvas')).toBeVisible();
  await page.getByRole('button',{name:'Maximizar prévia'}).click();
  await expect(page.getByRole('region',{name:'Editor',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Restaurar painéis'}).click();
  await expect(page.getByRole('tab',{name:'Equações por quadro'})).toBeVisible();
});

test('loads examples, persists edits and opens the lessons with the solution collapsed',async({page})=>{
  await open(page);
  await page.getByLabel('Buscar documentação').fill('bass_att');
  await page.getByRole('button',{name:/bass_att Áudio/}).click();
  await page.getByRole('button',{name:'Carregar no editor'}).click();
  await expect(page.locator('.view-lines')).toContainText('zoom = 1 + 0.02');
  await expect(status(page)).toContainText('Renderizando');
  await page.reload();
  await expect(page.locator('.view-lines')).toContainText('zoom = 1 + 0.02');
  await page.getByRole('button',{name:'Painéis',exact:true}).click();
  await page.getByRole('button',{name:'Histórico',exact:true}).click();
  await expect(page.getByRole('button',{name:'Restaurar',exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.getByRole('button',{name:'Painéis',exact:true}).click();
  await page.getByRole('button',{name:'Exercícios',exact:true}).click();
  await expect(page.locator('.lesson-layout nav button')).toHaveCount(14);
  await expect(page.getByRole('button',{name:'Carregar solução'})).toBeHidden();
  await page.getByText('Solução',{exact:true}).click();
  await expect(page.getByRole('button',{name:'Carregar solução'})).toBeVisible();
  await page.getByRole('button',{name:'Carregar preset inicial'}).click();
  await expect(page.getByRole('tab',{name:'Parâmetros base'})).toHaveAttribute('aria-selected','true');
});

test('imports HLSL and exports native JSON without requesting external assets',async({page})=>{
  const outside:string[]=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if (url.protocol.startsWith('http') && url.hostname!=='localhost') {outside.push(url.href); return route.abort();}
    return route.continue();
  });
  await open(page);
  const milk='MILKDROP_PRESET_VERSION=201\n[preset00]\nfDecay=0.97\ncomp_1=`shader_body\ncomp_2=`{\ncomp_3=`ret = float3(0.2, 0.6, 0.3);\ncomp_4=`}';
  await page.locator('input[accept=".milk,.json"]').setInputFiles({name:'cor.milk',mimeType:'text/plain',buffer:Buffer.from(milk)});
  await expect(page.locator('.preset-link')).toContainText('cor');
  await expect(status(page)).toContainText('Renderizando');
  await page.getByRole('tab',{name:'Shader Composite'}).click();
  await expect.poll(()=>page.locator('.frame-canvas').evaluate((e:HTMLCanvasElement)=>e.getContext('2d')!.getImageData(20,20,1,1).data[1])).toBeGreaterThan(140);
  await page.getByRole('button',{name:'Exportar',exact:true}).click();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Butterchurn JSON',exact:true}).click();
  const asset=await download;
  expect(asset.suggestedFilename()).toBe('cor.json');
  expect(JSON.parse(await readFile(await asset.path(),'utf8')).comp).toContain('shader_body');
  expect(outside).toEqual([]);
});

function wav() {
  const sampleRate=44100;
  const samples=22050;
  const data=Buffer.alloc(44+samples*2);
  data.write('RIFF',0); data.writeUInt32LE(data.length-8,4); data.write('WAVEfmt ',8);
  data.writeUInt32LE(16,16); data.writeUInt16LE(1,20); data.writeUInt16LE(1,22);
  data.writeUInt32LE(sampleRate,24); data.writeUInt32LE(sampleRate*2,28);
  data.writeUInt16LE(2,32); data.writeUInt16LE(16,34);
  data.write('data',36); data.writeUInt32LE(samples*2,40);
  for(let i=0;i<samples;i++) data.writeInt16LE(Math.round(12000*Math.sin(i*2*Math.PI*180/sampleRate)),44+i*2);
  return data;
}

test('uses a local WAV and a Web Audio microphone stream',async({page})=>{
  await open(page);
  await page.locator('input[accept="audio/*"]').setInputFiles({name:'tom.wav',mimeType:'audio/wav',buffer:wav()});
  await expect(page.getByLabel('Fonte de áudio')).toHaveValue('file');
  await expect(page.getByText('tom.wav')).toBeVisible();
  await page.getByRole('button',{name:'Silenciar som',exact:true}).click();
  await expect(page.getByRole('button',{name:'Ativar som',exact:true})).toBeVisible();
  await page.context().grantPermissions(['microphone']);
  await page.getByLabel('Fonte de áudio').selectOption('mic');
  await expect(page.getByLabel('Fonte de áudio')).toHaveValue('mic');
  await expect(page.getByText('tom.wav')).toHaveCount(0);
  await page.getByLabel('Fonte de áudio').selectOption('synth');
  await expect(page.getByLabel('Fonte de áudio')).toHaveValue('synth');
});

test('formats equations and applies them with the platform shortcut',async({page})=>{
  await open(page);
  await page.getByRole('switch').click();
  await replaceCode(page,'zoom=1.023;\nq1=sin(time);');
  await page.getByRole('button',{name:'Ações do código',exact:true}).click();
  await page.getByRole('button',{name:'Formatar código'}).click();
  await expect(page.locator('.view-lines')).toContainText('zoom = 1.023;');
  await page.locator('.monaco-editor .view-lines').click({position:{x:52,y:12}});
  const modifier=await page.evaluate(()=>/mac/i.test(navigator.platform)?'Meta':'Control');
  await page.keyboard.press(modifier+'+Enter');
  await expect(status(page)).toContainText('Renderizando');
  await page.locator('.monaco-editor .view-lines').getByText('zoom',{exact:true}).click();
  await expect(page.locator('.doc-detail h3')).toHaveText('zoom');
});

test('pauses scope painting with the preview and resumes on fresh audio frames', async ({page}) => {
  await page.addInitScript(() => {
    const stroke = CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.stroke = function(...args: [] | [Path2D]) {
      if (this.canvas.getAttribute('aria-label') === 'Forma de onda' && this.strokeStyle === '#aee674') {
        const count = Number(this.canvas.dataset.paints ?? 0);
        this.canvas.dataset.paints = String(count + 1);
      }
      Reflect.apply(stroke, this, args);
    };
  });
  await open(page);
  await page.getByRole('button',{name:'Gráficos de áudio',exact:true}).click();
  const waveform = page.getByLabel('Forma de onda', { exact: true });
  const paints = async () => Number(await waveform.getAttribute('data-paints'));
  await expect.poll(paints).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  // The monitor can still present the last sample captured before the pause.
  await expect.poll(async () => {
    const before = await paints();
    await page.waitForTimeout(250);
    return (await paints()) - before;
  }).toBe(0);
  const frozen = await paints();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect.poll(paints).toBeGreaterThan(frozen + 3);
});

test('edits the same preset in the single-page view and folds each section independently', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Página única', exact: true }).click();
  const unified = page.getByLabel('Código do preset em página única');
  await expect(unified.locator(':scope > .code-section')).toHaveCount(8);

  const base = unified.getByRole('button', { name: 'Parâmetros base', exact: true });
  const frame = unified.getByRole('button', { name: 'Equações por quadro', exact: true });
  await base.click();
  await expect(base).toHaveAttribute('aria-expanded', 'false');
  await expect(frame).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Recolher tudo', exact: true }).click();
  await expect(unified.locator(':scope > .code-section > h3 > button[aria-expanded="false"]')).toHaveCount(8);

  await frame.click();
  const editor = unified.locator('[data-section="frame"] .monaco-editor .view-lines');
  await editor.click({ position: { x: 40, y: 12 } });
  const modifier = await page.evaluate(() => /mac/i.test(navigator.platform) ? 'Meta' : 'Control');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('zoom=1.024;\nq1 = bass;'));
  await page.keyboard.press(modifier + '+a');
  await page.keyboard.press(modifier + '+v');
  await page.getByRole('button',{name:'Ações do código',exact:true}).click();
  await page.getByRole('button', { name: 'Formatar código', exact: true }).click();
  await expect(editor).toContainText('zoom = 1.024;');
  await apply(page);
  await expect(status(page)).toContainText('Renderizando');

  await page.getByRole('button', { name: 'Expandir seções', exact: true }).click();
  const shapes = unified.locator('[data-section="shapes"]');
  const slot = shapes.getByRole('button', { name: 'Camada 1', exact: true });
  await slot.click();
  const shapeBody = shapes.locator('[data-section="shapes/0"]');
  await expect(shapeBody.getByRole('button', { name: 'Parâmetros base', exact: true })).toHaveAttribute('aria-expanded', 'true');
  await shapeBody.getByRole('button', { name: 'Equações por quadro', exact: true }).click();
  await expect(shapeBody.getByRole('button', { name: 'Equações por quadro', exact: true })).toHaveAttribute('aria-expanded', 'true');

  await page.getByRole('button', { name: 'Abas', exact: true }).click();
  await page.getByRole('tab', { name: 'Equações por quadro', exact: true }).click();
  await expect(page.locator('.monaco-editor .view-lines')).toContainText('zoom = 1.024;');
});

test('scrubs a literal, restores it, and swaps compatible functions directly in the editor', async ({page})=>{
  await open(page);
  const lines=page.locator('.monaco-editor .view-lines');
  await lines.getByText('0.35',{exact:true}).hover();
  const slider=page.getByRole('slider',{name:'Ajustar valor no código'});
  await expect(slider).toBeVisible();
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(lines).toContainText('0.351');
  await expect(status(page)).toContainText('Renderizando');
  const control=page.getByRole('group',{name:'Editar valor no código'});
  await control.getByRole('button',{name:'Restaurar',exact:true}).click();
  await expect(lines.getByText('0.35',{exact:true})).toBeVisible();
  await page.keyboard.press('Escape');

  await lines.getByText('sin',{exact:true}).hover();
  const choices=page.getByRole('group',{name:'Substituir função'});
  await expect(choices).toBeVisible();
  await choices.getByRole('button',{name:'cos(x)',exact:true}).click();
  await expect(lines).toContainText('0.008 * cos(phase)');
  await expect(status(page)).toContainText('Renderizando');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Página única',exact:true}).click();
  const frame=page.locator('[data-section="frame"] .view-lines');
  await frame.getByText('0.008',{exact:true}).hover();
  await expect(slider).toBeVisible();
  await page.getByRole('combobox',{name:'Modular valor'}).selectOption('bass - 1');
  await expect(frame).toContainText('bass - 1');
  await expect(status(page)).toContainText('Renderizando');
});

test('changes GLSL values and functions while preserving manual application',async({page})=>{
  await open(page);
  await page.getByRole('switch').click();
  await page.getByRole('tab',{name:'Shader Composite'}).click();
  await replaceCode(page,'shader_body {\n  ret = vec3(sin(time) * 0.2);\n}');
  const lines=page.locator('.monaco-editor .view-lines');
  await lines.getByText('0.2',{exact:true}).hover();
  const field=page.getByRole('spinbutton',{name:'Valor exato'});
  await field.fill('1');
  await field.press('Enter');
  await expect(lines).toContainText('* 1.0');
  await expect(status(page)).toContainText('Alterações pendentes');
  await page.keyboard.press('Escape');
  await lines.getByText('sin',{exact:true}).hover();
  await page.getByRole('group',{name:'Substituir função'}).getByRole('button',{name:'cos(x)',exact:true}).click();
  await expect(lines).toContainText('cos(time)');
  await apply(page);
  await expect(status(page)).toContainText('Renderizando');
});

test('copies and downloads the complete source including collapsed blocks and draft edits',async({page})=>{
  await open(page);
  await page.getByRole('switch').click();
  await replaceCode(page,'zoom = ; // rascunho sem compilar');
  await page.getByRole('button',{name:'Página única',exact:true}).click();
  await page.getByRole('button',{name:'Recolher tudo',exact:true}).click();

  await page.getByRole('button',{name:'Ações do código',exact:true}).click();
  await page.getByRole('button',{name:'Copiar todo o código',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Código completo copiado');
  // Chrome on Windows translates LF to CRLF on the system clipboard.
  const clipboard=async()=> (await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n');
  const source=await clipboard();
  expect(source).toContain('zoom = ; // rascunho sem compilar');
  expect(source).toContain('// ── Base parameters ──');
  expect(source).toContain('// ── Custom waves ──');
  expect(source).toContain('// ── Slot 4 ──');
  expect(source).toContain('// Per-point equations');
  expect(source).toContain('// ── Warp shader ──');
  expect(source).toContain('shader_body');
  expect(source).toContain('// ── Composite shader ──');

  await page.getByRole('button',{name:'Ações do código',exact:true}).click();
  await page.getByRole('button',{name:'Copiar como Markdown',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Código copiado como Markdown');
  expect(await clipboard()).toBe('```\n'+source+'```\n');

  const downloaded=page.waitForEvent('download');
  await page.getByRole('button',{name:'Ações do código',exact:true}).click();
  await page.getByRole('button',{name:'Salvar código como texto',exact:true}).click();
  const file=await downloaded;
  expect(file.suggestedFilename()).toBe('Órbita fosforescente.txt');
  expect(await readFile(await file.path(),'utf8')).toBe(source);
});

test('materializes a clicked inherited parameter and selects its value for editing',async({page})=>{
  await open(page);
  await page.getByRole('tab',{name:'Parâmetros base'}).click();
  const defaults=page.getByLabel('Lista de parâmetros base',{exact:true});
  const inherited=defaults.getByRole('button',{name:'Editar valor herdado: echo_zoom = 2',exact:true});
  await expect(inherited).toBeVisible();
  await expect(defaults.getByRole('button',{name:/Editar valor herdado: zoom =/})).toHaveCount(0);
  await inherited.click();
  await page.keyboard.insertText('1.25');
  await expect(page.locator('.monaco-editor .view-lines')).toContainText('echo_zoom = 1.25;');
  await expect(inherited).toHaveCount(0);
  await apply(page);
  await expect(status(page)).toContainText('Renderizando');

  await page.getByRole('button',{name:'Página única',exact:true}).click();
  const shapes=page.locator('[data-section="shapes"]');
  await shapes.getByRole('button',{name:'Formas personalizadas',exact:true}).click();
  await shapes.getByRole('button',{name:'Camada 1',exact:true}).click();
  const shape=shapes.locator('[data-section="shapes/0/base"]');
  await shape.getByRole('button',{name:'Editar valor herdado: sides = 4',exact:true}).click();
  await page.keyboard.insertText('6');
  await expect(shape.locator('.view-lines')).toContainText('sides = 6;');
});

test('filters out zero parameters and applies neutral values as a single undoable edit',async({page})=>{
  await open(page);
  await page.getByRole('switch').click();
  await page.getByRole('tab',{name:'Parâmetros base'}).click();
  const list=page.getByLabel('Lista de parâmetros base',{exact:true});
  const definedZero=list.getByRole('button',{name:'Editar valor definido: wave_a = 0',exact:true});
  const inheritedZero=list.getByRole('button',{name:'Editar valor herdado: echo_alpha = 0',exact:true});
  await expect(definedZero).toHaveCount(1);
  await expect(inheritedZero).toHaveCount(1);
  await list.getByRole('button',{name:'Mostrar só valores diferentes de zero'}).click();
  await expect(definedZero).toHaveCount(0);
  await expect(inheritedZero).toHaveCount(0);

  const neutral = list.getByRole('button',{name:'Aplicar valores neutros',exact:true});
  await neutral.click();
  await expect(list.getByRole('button',{name:'Editar valor definido: zoom = 1',exact:true})).toHaveCount(1);
  await expect(list.getByRole('button',{name:'Editar valor definido: decay = 1',exact:true})).toHaveCount(1);
  await expect(list.getByRole('button',{name:/Editar valor definido: warp =/})).toHaveCount(0);
  await expect(neutral).toBeDisabled();
  await expect(status(page)).toContainText('Alterações pendentes');
  const modifier=await page.evaluate(()=>/mac/i.test(navigator.platform)?'Meta':'Control');
  await page.keyboard.press(modifier+'+z');
  await expect(list.getByRole('button',{name:'Editar valor definido: zoom = 1.012',exact:true})).toHaveCount(1);
  await page.getByRole('tab',{name:'Equações por quadro',exact:true}).click();
  await expect(page.locator('.view-lines')).toContainText('phase = time * 0.35;');
});

test('groups edits into a five-second autosave and flushes the latest draft on reload',async({page})=>{
  await page.clock.install();
  await open(page);
  const saveNote=page.locator('.save-note');
  const storedFrame=()=>page.evaluate(()=>{
    const store=JSON.parse(localStorage.getItem('milkdrop-lab-v1')??'null');
    return store?.projects.find((item:{ id:string })=>item.id===store.active)?.pages.frame as string|undefined;
  });
  await page.clock.fastForward(5000);
  await expect(saveNote).toHaveText('Salvo localmente');
  const original=await storedFrame();
  await page.getByRole('switch').click();

  await replaceCode(page,'q1 = 0.123;');
  await expect(saveNote).toHaveText('Salvamento pendente');
  await page.clock.fastForward(2400);
  expect(await storedFrame()).toBe(original);

  await replaceCode(page,'q1 = 0.456;');
  await page.clock.fastForward(1000);
  expect(await storedFrame()).toBe(original);
  await page.clock.fastForward(1700);
  await expect(saveNote).toHaveText('Salvo localmente');
  expect(await storedFrame()).toBe('q1 = 0.456;');

  await replaceCode(page,'q1 = 0.789;');
  await expect(saveNote).toHaveText('Salvamento pendente');
  await page.reload();
  await expect(page.locator('.view-lines')).toContainText('q1 = 0.789;');
  expect(await storedFrame()).toBe('q1 = 0.789;');
});

test('mutar trecho preserva o código e permite reativar pelo teclado',async({page})=>{
  await open(page);
  await replaceCode(page,'zoom = 1 + bass;');
  await expect(status(page)).toContainText('Renderizando');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  for(let i=0;i<4;i++) await page.keyboard.press('Shift+ArrowLeft');
  await page.getByRole('button',{name:'Desativar',exact:true}).click();
  await expect(page.locator('.muted-code')).toHaveText('bass');
  await page.waitForTimeout(650);
  await expect(page.getByRole('button',{name:'Reativar',exact:true})).toBeVisible();
  await page.keyboard.press('Alt+m');
  await expect(page.locator('.muted-code')).toHaveCount(0);
  await page.keyboard.press('Home');
  await page.keyboard.press('Alt+m');
  await expect(page.locator('.muted-code').first()).toBeVisible();
  await page.getByRole('button',{name:'Reativar',exact:true}).click();
  await expect(page.locator('.monaco-editor .view-lines')).toContainText('zoom = 1 + bass;');
});

test('mutar trecho pela margem em abas e página única',async({page})=>{
  await open(page);
  await replaceCode(page,'zoom = 1;\nq1 = bass;');
  await expect(status(page)).toContainText('Renderizando');
  await page.locator('.view-lines').getByText('zoom',{exact:true}).hover();
  await page.getByRole('button',{name:'Desativar linha 1',exact:true}).click();
  await expect(page.locator('.muted-code').first()).toContainText('zoom');
  await expect(page.locator('.muted-code').filter({hasText:'bass'})).toHaveCount(0);
  await page.getByRole('button',{name:'Reativar trecho'}).click();
  await page.getByRole('button',{name:'Página única',exact:true}).click();
  const frame=page.locator('[data-section="frame"]');
  const token=frame.locator('.view-lines').getByText('bass',{exact:true});
  await token.scrollIntoViewIfNeeded();
  const box=(await token.boundingBox())!;
  const y=box.y+box.height/2;
  await page.mouse.move(box.x+1,y);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width-1,y,{steps:8});
  await page.mouse.up();
  await frame.getByRole('button',{name:'Desativar seleção'}).click();
  await expect(frame.locator('.muted-code')).toHaveText('bass');
  await frame.getByRole('button',{name:'Reativar trecho'}).click();
  await expect(frame.locator('.muted-code')).toHaveCount(0);
});
