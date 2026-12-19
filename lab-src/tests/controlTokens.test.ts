import { expect, it, vi } from 'vitest';
import { controlTokens, renderNumber, sliderDomain, type NumberToken } from '../src/controlTokens';
import { validateEquations } from '../src/engine';
import { emptyPreset } from '../src/preset';

vi.mock('butterchurn',()=>({default:{}}));

it('finds numeric literals and nested calls without treating comments or identifier suffixes as controls',()=>{
  const code='// 42 and sin(1)\nq1 = max(sin(time), -0.24) - 4; /* cos(8) */\nq2 = above(q32, +0.5);';
  const controls=controlTokens(code,{tab:'frame'});
  expect(controls.map(token=>token.text)).toEqual(['max','sin','-0.24','4','above','+0.5']);
  expect(controls[0]).toMatchObject({ choices:expect.arrayContaining([expect.objectContaining({name:'min'})]) });
  expect(controls[1]).toMatchObject({ choices:expect.arrayContaining([expect.objectContaining({name:'cos'})]) });
  expect(controls[0]).not.toMatchObject({ choices:expect.arrayContaining([expect.objectContaining({name:'cos'})]) });
  for(const token of controls) expect(code.slice(token.start,token.end)).toBe(token.text);
});

it('uses parameter bounds and serializes through the actual EEL compiler',()=>{
  const [token]=controlTokens('decay = 0.96;',{tab:'base'}) as NumberToken[];
  expect(sliderDomain(token)).toEqual({min:0,max:1,step:.001});
  expect(token.modulatable).toBe(false);
  const preset=emptyPreset();
  preset.frame_eqs_eel=`q1 = ${renderNumber(token,.00000002)};`;
  expect(validateEquations(preset)).toEqual([]);
});

it('preserves GLSL numeric types and picks only matching shader signatures',()=>{
  const controls=controlTokens('ret = vec3(sin(time), 0.2, float(0x1u)); int j = 3;', {tab:'warp'});
  expect(controls.map(token=>token.text)).toEqual(['sin','0.2','0x1u','3']);
  expect(renderNumber(controls[1] as NumberToken,1)).toBe('1.0');
  expect(renderNumber(controls[2] as NumberToken,2)).toBe('0x2u');
  expect(renderNumber(controls[3] as NumberToken,4)).toBe('4');
  expect(controls[0]).toMatchObject({choices:expect.arrayContaining([expect.objectContaining({name:'cos'})])});
});
