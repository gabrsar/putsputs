import { expect, test } from '@playwright/test';
import { locales, translate } from '../src/i18n';
import { messages } from '../src/messages';
import { localLessons } from '../src/lessons';
import { localEntry, reference } from '../src/reference';

for(const [index,locale] of locales.entries())test.describe(locale,()=>{
  test.use({locale});
  test('detects, searches and switches language without replacing the editor, audio settings or exercise',async({page,context})=>{
    test.setTimeout(45_000);
    const other=locales[(index+1)%locales.length];
    const label=(key:string,language=locale)=>translate(messages.get(key)!,language);
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/lab/');
    await expect(page.locator('html')).toHaveAttribute('lang',locale);
    await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
    await expect(page.locator('footer')).toContainText(label('Renderizando'));
    await expect(page.locator('.view-lines')).toContainText('phase = time * 0.35;');
    const editor=await page.locator('.monaco-editor').elementHandle();
    await page.getByLabel(label('Fonte de áudio')).selectOption('manual');
    await page.locator('.transport-play').click();
    await page.locator('.band-0 input').fill('2.35');
    const guide=localEntry(reference.at(-1)!,locale);
    await page.getByLabel(label('Buscar documentação')).fill(guide.name);
    const result=page.locator('.results button').filter({hasText:guide.name});
    await result.first().click();
    await expect(page.locator('.doc-detail p')).toHaveText(guide.description);
    await page.getByRole('button',{name:label('Painéis'),exact:true}).click();
    await page.getByRole('button',{name:label('Exercícios'),exact:true}).click();
    const lessons=page.locator('.lesson-layout');
    await lessons.locator('nav button').nth(1).click();
    await lessons.locator('summary').click();
    const source=await lessons.locator('pre').textContent();
    await expect(lessons.locator('article h3')).toHaveText(localLessons(locale)[1].title);
    for(const width of [390,320]){
      await page.setViewportSize({width,height:820});
      await expect.poll(()=>page.evaluate(()=>['.app','.topbar','.editor-actions','.lesson-layout article'].filter(selector=>{
        const node=document.querySelector(selector)!;
        return node.scrollWidth>node.clientWidth+1;
      }))).toEqual([]);
    }
    // The visualizer saves this preference in a different same-origin tab.
    const peer=await context.newPage();
    await peer.goto('/robots.txt');
    await peer.evaluate(value=>localStorage.setItem('putsputs-language',value),other);
    await expect(page.locator('html')).toHaveAttribute('lang',other);
    await expect(lessons.locator('article h3')).toHaveText(localLessons(other)[1].title);
    await expect(lessons.locator('pre')).toHaveText(source!);
    await expect(page.locator('.doc-detail p')).toHaveText(localEntry(guide,other).description);
    await expect(page.locator('.band-0 input')).toHaveValue('2.35');
    expect(await editor?.evaluate(node=>node.isConnected)).toBe(true);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang',other);
    await expect(page.locator('.view-lines')).toContainText('phase = time * 0.35;');
    await peer.evaluate(()=>localStorage.removeItem('putsputs-language'));
    await expect(page.locator('html')).toHaveAttribute('lang',locale);
    await expect(page.locator('.source-select select')).toHaveAttribute('aria-label',label('Fonte de áudio'));
    expect(errors).toEqual([]);
  });
});
