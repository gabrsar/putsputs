import { expect, test } from '@playwright/test';

test.beforeEach(async({context,baseURL})=>{
  await context.addCookies([{name:'putsputs-intro-v1',value:'done',url:baseURL!}]);
  await context.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
});

test('opens Lab from the canonical origin and plays a saved EEL preset in PutsPuts', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/lab');
  await expect(page).toHaveURL(/localhost:7777\/lab\/$/);
  await expect(page.locator('footer')).toContainText('Renderizando');
  await expect(page.locator('.save-note')).toHaveText('Salvo localmente', { timeout: 9_000 });
  await page.getByRole('link', { name: 'PutsPuts', exact: true }).click();

  const visual = page.locator('#stage canvas.direct-webgl-stage');
  await expect(page.locator('#preset')).toHaveValue(/^lab-local:/);
  await expect(page.locator('#preset-description')).toContainText('Rascunho local do MilkDrop Lab');
  await expect(visual).toBeVisible();
  await expect.poll(() => visual.evaluate((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d');
    const pixels = context?.getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels && pixels.some((value, index) => index % 4 !== 3 && value > 100);
  })).toBe(true);
  expect(errors).toEqual([]);
  await page.mouse.move(200,20);
  await page.getByRole('banner').getByRole('link',{name:'MilkDrop Lab',exact:true}).click();
  await expect(page).toHaveURL(/localhost:7777\/lab\/$/);
  await expect(page.locator('footer')).toContainText('Renderizando');
});

test('prepares a validated native EEL payload in the Lab', async ({ page }) => {
  await page.goto('/lab/');
  await expect(page.locator('footer')).toContainText('Renderizando');
  let payload;
  await page.route('**/__lab__/publish', async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 204 });
  });
  await page.getByRole('button', { name: 'Exportar', exact:true }).click();
  await page.getByRole('button', { name: 'Preparar publicação', exact:true }).click();
  await expect(page.getByRole('status')).toContainText('Preset preparado no catálogo local');
  expect(payload).toMatchObject({name:'Órbita fosforescente',preset:{init_eqs_eel:'phase = 0;',shapes:expect.any(Array)}});
});

test('a prepared catalog snapshot opens directly from its share link', async ({ page }) => {
  const id='58dd557b-bbd7-4ce7-a35f-5fab15918eaf';
  const layer={baseVals:{enabled:0},init_eqs_eel:'',frame_eqs_eel:''};
  const snapshot={id,name:'Preset de catálogo',preset:{
    version:2,baseVals:{},init_eqs_eel:'',frame_eqs_eel:'',pixel_eqs_eel:'',
    shapes:Array.from({length:4},()=>layer),waves:Array.from({length:4},()=>({...layer,point_eqs_eel:''})),
    warp:'',comp:'shader_body { ret = vec3(0.2, 0.6, 0.3); }',
  }};
  await page.route('**/presets/lab-catalog.js*',route=>route.fulfill({
    contentType:'application/javascript',body:'window.PutsPutsLabCatalog='+JSON.stringify([snapshot])+';',
  }));
  await page.goto('/?preset=lab-'+id);
  await expect(page.locator('#preset')).toHaveValue('lab-published:'+id);
  await expect(page.locator('#preset-description')).toContainText('Criado no MilkDrop Lab');
  await expect(page).toHaveURL(new RegExp('preset=lab-'+id));
  const canvas=page.locator('#stage canvas.direct-webgl-stage');
  await expect.poll(()=>canvas.evaluate((surface:HTMLCanvasElement)=>
    surface.getContext('2d')!.getImageData(2,2,1,1).data[1])).toBeGreaterThan(140);
});
