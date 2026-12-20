import { expect, it, vi } from 'vitest';
import { appendBlock, blockLine, curves, readBlocks, recipe, sources } from '../src/blocks';
import { entryFor, reference } from '../src/reference';
import { validateEquations } from '../src/engine';
import { emptyPreset } from '../src/preset';

vi.mock('butterchurn',()=>({default:{}}));

it('keeps every EEL formula and shader replacement discoverable in its own language',()=>{
  for(const entry of reference.filter(e=>e.group==='Funções EEL'||e.call)){
    expect(entry.family,entry.name).toBeTruthy();
    expect(entryFor(entry.name,entry.address)).toBe(entry);
  }
  expect(entryFor('mix',{tab:'pixel'})).toBeUndefined();
  expect(entryFor('sin',{tab:'warp'})?.group).toBe('GLSL');
  expect(entryFor('SIN',{tab:'frame'})?.group).toBe('Funções EEL');
  expect(entryFor('sqrt',{tab:'frame'})?.description).not.toEqual(entryFor('sqrt',{tab:'comp'})?.description);
});

it('round-trips all block curves, sources and operations as valid EEL',()=>{
  for(const stage of ['frame','pixel'] as const){
    const p=emptyPreset();
    for(const source of Object.keys(sources[stage])){
      let text='';
      for(const curve of Object.keys(curves)){
        for(const mode of ['add','multiply','set'] as const){
          const block={...recipe(stage,'rot',source,curve),mode,amount:-.0125,rate:1.5};
          expect(readBlocks(blockLine(block),stage).blocks).toEqual([{...block,line:0}]);
          text=appendBlock(text,block);
        }
      }
      p[stage==='frame'?'frame_eqs_eel':'pixel_eqs_eel']=text;
      expect(validateEquations(p)).toEqual([]);
    }
  }
});

it('leaves comments, independent edits, disabled blocks and arbitrary EEL intact',()=>{
  const block=recipe('frame','zoom','bass - 1','direct');
  const line=blockLine(block);
  const prefix='phase = time * .5;\r\n/*\r\n'+line+'\r\n*/\r\n'+line.replace('bass','custom');
  const code=appendBlock(prefix,{...block,enabled:false});
  const result=readBlocks(code,'frame');
  expect(result.blocks).toEqual([{...block,enabled:false,line:5}]);
  expect(result.manual).toEqual([5]);
  expect(result.lines.slice(0,5).join('\n').trimEnd()).toEqual(prefix);
  expect(readBlocks('/*\n'+line,'frame').comment).toBe(true);
  expect(readBlocks(line.replace('0.025','0.015'),'frame').blocks[0].amount).toBe(.015);
  expect(readBlocks(line.replace('0.025 * ','.030*'),'frame').blocks[0].amount).toBe(.03);
});
