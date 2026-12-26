import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { curves, targets, sources } from '../src/blocks';
import { detectLanguage, diagnostic, locales, sectionLabel, translate } from '../src/i18n';
import { messages, rows } from '../src/messages';
import { orbitPreset, tabs, partLabels } from '../src/preset';

describe('MilkDrop Lab languages',()=>{
  it('uses the same saved and browser language rules as the visualizer',()=>{
    for(const [index,language] of ['pt-PT','EN_us','zh-Hant','hi-IN','es-AR','ar-EG'].entries()) {
      expect(detectLanguage(null,['fr',language,'en'])).toBe(locales[index]);
      expect(detectLanguage(language,['fr','es'])).toBe(locales[index]);
    }
    expect(detectLanguage('bad',['xx'])).toBe('en');
  });

  it('has six nonempty translations per message, with all interpolated fields',()=>{
    expect(messages.size).toBe(rows.length);
    const fields=(text:string)=>[...text.matchAll(/\{\w+\}/g)].map(item=>item[0]).sort();
    for(const row of rows) {
      expect(row,row[0]).toHaveLength(locales.length);
      for(const locale of locales) {
        const text=translate(row,locale);
        expect(text.trim(),row[0]).not.toBe('');
        expect(fields(text),row[0]).toEqual(fields(row[0]));
      }
      expect(row[2],row[0]).toMatch(/\p{Script=Han}/u);
      expect(row[3],row[0]).toMatch(/\p{Script=Devanagari}/u);
      expect(row[5],row[0]).toMatch(/\p{Script=Arabic}/u);
    }
  });

  it('covers interface, code controls, section names and engine diagnostics',()=>{
    const keys=new Set([...Object.values(curves),...Object.values(sources).flatMap(Object.values),
      ...Object.values(targets).flatMap(group=>Object.values(group).map(item=>item.label)),
      ...tabs.map(item=>sectionLabel(item[1])),...Object.values(partLabels).map(sectionLabel)]);
    for(const name of ['main.tsx','Editor.tsx','AudioScopes.tsx','BlockEditor.tsx','BaseParameters.tsx','UnifiedEditor.tsx',
      'FormulaBrowser.tsx','codeControls.ts','expressionOverlay.ts','formats.ts','engine.ts','preset.ts']) {
      const code=readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
      for(const match of code.matchAll(/(?:\b(?:t|setEngineError|setNotice|new Error)\(|(?:labeled|ariaLabel)\([^,]+,)'([^']+)'/g))keys.add(match[1]);
    }
    expect([...keys].filter(key=>!messages.has(key))).toEqual([]);
  });

  it('translates compiler errors without changing the offending identifiers or custom code',()=>{
    expect(diagnostic('"my_func" is not defined.')).toBe('my_func não foi definido.');
    expect(diagnostic("'unknown_color' : undeclared identifier")).toBe('unknown_color não foi definido.');
    expect(diagnostic("Parse Error: Expecting 'a', got 'EOF'")).toMatch(/incompleta/);
    expect(diagnostic('Parâmetro repetido: wave_a.')).toBe('Parâmetro repetido: wave_a.');
    const sample=orbitPreset(), translated=orbitPreset(key=>translate(messages.get(key)!,'ar'));
    for(const key of ['frame_eqs_eel','pixel_eqs_eel','warp'] as const){
      const strip=(source:string)=>source.replace(/\/\/[^\n]*/g,'');
      expect(strip(translated[key])).toEqual(strip(sample[key]));
    }
  });
});
