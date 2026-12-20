import { expect, test } from '@playwright/test';
import { reference } from '../src/reference';

test('shows nested live expression values without changing the source',async({page})=>{
  await page.goto('/lab/');
  const lines=page.locator('.view-lines');
  await page.getByRole('button',{name:'Valores',exact:true}).click();
  await lines.getByText('sin',{exact:true}).click();
  const overlay=page.locator('.expression-overlay');
  await expect(overlay).toBeVisible();
  await expect(overlay.getByText('sin(phase)',{exact:true})).toBeVisible();
  await expect(overlay.getByText('phase',{exact:true})).toBeVisible();
  const values=overlay.locator('div > span');
  await expect(values.nth(1)).toHaveText(/^-?\d/);
  const first=await values.nth(1).textContent();
  await expect(values.nth(1)).not.toHaveText(first!);
  await expect(lines).toContainText('sin(phase)');
  await page.getByRole('button',{name:'Valores',exact:true}).click();
  await expect(overlay).toBeHidden();
});

test('replaces clicked values and signals and undoes from the toolbar',async({page})=>{
  await page.goto('/lab/');
  const code=page.locator('.view-lines');
  await code.getByText('0.35',{exact:true}).click();
  await page.getByLabel('Substituir por variável').selectOption('mid');
  await expect(code).toContainText('phase = time * mid;');
  await page.getByRole('button',{name:'Desfazer',exact:true}).click();
  await expect(code).toContainText('phase = time * 0.35;');
  await code.getByText('time',{exact:true}).click();
  await page.getByLabel('Substituir por variável').selectOption('treb');
  await expect(code).toContainText('phase = treb * 0.35;');
  await page.getByRole('button',{name:'Desfazer',exact:true}).click();
  await expect(code).toContainText('phase = time * 0.35;');
});

test.beforeEach(async({page})=>{
  await page.goto('/lab/');
  await expect(page.locator('footer')).toContainText('Renderizando');
});

test('browses and explains functions in docs and inline controls',async({page})=>{
  const results=page.locator('.results button');
  await expect(results).toHaveCount(38);
  await results.last().click();
  await page.locator('.catalog-back').click();
  await expect(results.last()).toBeInViewport();
  await results.first().scrollIntoViewIfNeeded();
  await results.first().hover();
  await expect(page.getByRole('tooltip')).toContainText('sin(time)');
  await results.first().click();
  await page.locator('.doc-detail pre').getByText('sin').hover();
  await expect(page.getByRole('tooltip')).toContainText('seno');
  await page.getByLabel('Buscar documentação').fill('angulo');
  await expect(results.filter({hasText:'atan2'})).toHaveCount(1);
  await page.getByRole('button',{name:'GLSL',exact:true}).click();
  await expect(results.filter({hasText:'smoothstep'})).toHaveCount(1);
  await page.locator('.view-lines').getByText('sin',{exact:true}).hover();
  const help=page.locator('.code-control-popover .formula-help');
  await expect(help).toContainText('sin(time)');
  await page.getByRole('group',{name:'Substituir função'}).getByRole('button',{name:'cos(x)',exact:true}).click();
  await expect(help).toContainText('cos(time)');
  await page.getByRole('button',{name:'Restaurar',exact:true}).click();
  await expect(help).toContainText('sin(time)');
});

test('auditions a shader formula on hover, restores on exit and edits only on click',async({page})=>{
  await page.goto('/lab/');
  await expect(page.locator('footer')).toContainText('Renderizando');
  await page.getByRole('switch').click();
  await page.getByRole('tab',{name:'Composite shader'}).click();
  const lines=page.locator('.view-lines');
  await lines.click({position:{x:20,y:12}});
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.evaluate(()=>navigator.clipboard.writeText('shader_body {\n  ret = vec3(sin(0.0));\n}'));
  await page.keyboard.press('ControlOrMeta+v');
  await page.getByRole('button',{name:'Aplicar preset'}).click();
  const canvas=page.locator('.frame-canvas');
  const red=()=>canvas.evaluate((element:HTMLCanvasElement)=>
    element.getContext('2d')!.getImageData(element.width>>1,element.height>>1,1,1).data[0]);
  await expect.poll(red).toBeLessThan(20);
  const cos=page.getByRole('group',{name:'Substituir função'}).getByRole('button',{name:'cos(x)',exact:true});
  await lines.getByText('sin',{exact:true}).hover();
  await cos.hover();
  const picker=await page.locator('.formula-picker').boundingBox();
  const preview=await page.getByRole('region',{name:'Preview',exact:true}).boundingBox();
  expect(picker!.x+picker!.width).toBeLessThanOrEqual(preview!.x);
  await expect.poll(red).toBeGreaterThan(220);
  await expect(lines).toContainText('sin(0.0)');
  await page.locator('.pane-heading').first().hover();
  await expect.poll(red).toBeLessThan(20);
  await lines.getByText('sin',{exact:true}).hover();
  await cos.click();
  await expect(lines).toContainText('cos(0.0)');
  await expect.poll(red).toBeLessThan(20);
  await page.getByRole('button',{name:'Aplicar preset'}).click();
  await expect.poll(red).toBeGreaterThan(220);
});

test('documents overloaded calls and compiles catalog examples in a WebGL shader',async({page})=>{
  await page.getByRole('tab',{name:'Warp shader'}).click();
  await page.locator('.view-lines').getByText('atan',{exact:true}).hover();
  await expect(page.locator('.monaco-hover:visible').first()).toContainText('quadrante');
  await page.getByRole('tab',{name:'Composite shader'}).click();
  const examples=reference.filter(item=>item.group==='GLSL'&&item.call)
    .map(item=>item.example!.split('\n')[1]).join('\n');
  await page.getByRole('switch').click();
  await page.locator('.view-lines').click({position:{x:20,y:12}});
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.evaluate(text=>navigator.clipboard.writeText(text),'shader_body {\n'+examples+'\n}');
  await page.keyboard.press('ControlOrMeta+v');
  await expect(page.locator('footer')).toContainText('Alterações pendentes');
  await page.getByRole('button',{name:'Aplicar preset'}).click();
  await expect(page.locator('footer')).not.toContainText('Alterações pendentes');
  expect(await page.locator('.error-list').allTextContents()).toEqual([]);
  await expect(page.locator('footer')).toContainText('Renderizando');
});

test('composes, reorders and reloads blocks alongside the original equations',async({page})=>{
  const blocks=page.locator('.effect');
  await page.getByText('Blocos',{exact:true}).click();
  await page.getByText('Zoom nos graves').click();
  await page.getByText('Giro suave').click();
  await blocks.first().getByLabel('Sinal').selectOption('mid');
  await blocks.first().getByLabel('Curva').selectOption('abs');
  await blocks.first().getByLabel('Operação').selectOption('multiply');
  await blocks.first().getByLabel('Intensidade').press('ArrowRight');
  await blocks.last().getByTitle('Mover para cima').click();
  await expect(blocks.first()).toContainText('rot = rot +');
  await blocks.first().locator('code').getByText('sin').hover();
  await expect(page.getByRole('tooltip')).toContainText('seno');
  await blocks.first().getByTitle('Ativar bloco').click();
  await blocks.first().getByTitle('Duplicar bloco').click();
  await expect(blocks).toHaveCount(3);
  await blocks.last().getByTitle('Remover bloco').click();
  await expect(blocks).toHaveCount(2);
  await expect(page.locator('footer')).toContainText('Renderizando');
  await page.getByText('Na malha').click();
  await expect(blocks).toHaveCount(0);
  await page.getByText('Anéis').click();
  await expect(blocks.first()).toContainText('rad * 8 - time');
  await expect(page.locator('footer')).toContainText('Renderizando');
  await page.reload();
  await expect(blocks).toHaveCount(2);
  await expect(blocks.first()).toHaveAttribute('data-active','false');
  await page.getByText('Ver código').click();
  const editor=page.locator('.view-lines');
  await expect(editor).toContainText('phase = time * 0.35');
  await expect(editor).toContainText('// rot = rot +');
  await expect(editor).toContainText('zoom = zoom * (1 + 0.02525 * abs((mid) * 1))');
  await page.getByText('Blocos',{exact:true}).click();
  await expect(blocks).toHaveCount(2);
});
