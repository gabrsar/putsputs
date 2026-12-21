import { expect, test } from 'vitest';
import { mutedSource } from '../src/codeMute';
import type { Tab } from '../src/preset';

function mute(source:string,selection:string,tab:Tab='frame'){
  const start=source.indexOf(selection);
  expect(start).toBeGreaterThanOrEqual(0);
  return mutedSource(source,start,start+selection.length,{tab});
}

test('usa a precedência da AST e respeita parênteses',()=>{
  const code='rot = a + bass * (mid - treb);';
  expect(mute(code,'bass')).toBe('rot = a + 1 * (mid - treb);');
  expect(mute(code,'mid')).toBe('rot = a + bass * (0 - treb);');
  expect(mute(code,'(mid - treb)')).toBe('rot = a + bass * 1;');
  expect(mute(code,'bass * (mid - treb)')).toBe('rot = a + 0;');
  expect(mute('dx = 4 / sin(time);','sin(time)')).toBe('dx = 4 / 1;');
});

test('preserva a atribuição e ignora comentários e novas definições',()=>{
  const code='q1 = sin(time); // + q1\nzoom *= Q1;\nq1 = mid; rot += q1;';
  const expected='q1 = 1; // + q1\nzoom *= Q1;\nq1 = mid; rot += q1;';
  for(const selection of ['q1','sin(time)','q1 = sin(time); // + q1']) expect(mute(code,selection)).toBe(expected);
});

test('resolve usos mistos, parâmetros e aliases',()=>{
  expect(mute('gain = bass; rot += gain; zoom /= gain;','gain')).toBe('gain = 0; rot += gain; zoom /= 1;');
  expect(mute('q1 = bass; q2 = q1; zoom = q2;','q1')).toBe('q1 = 1; q2 = q1; zoom = q2;');
  expect(mute('cx = 0.2;','cx','base')).toBe('cx = 0.5;');
  expect(mute('zoom = 1.1; rot = 3;','zoom = 1.1; rot = 3;')).toBe('zoom = 1; rot = 0;');
  expect(mute('zoom += bass;','zoom += bass;')).toBe('zoom += 0;');
});

test('mantém tipos em declarações aritméticas simples de shader',()=>{
  expect(mute('float gain = 3.0; ret = color.rgb * gain;','float gain = 3.0;','comp'))
    .toBe('float gain = 1.0; ret = color.rgb * gain;');
  expect(mute('vec3 tint = vec3(0.5); ret *= tint;','tint','comp')).toBe('vec3 tint = vec3(1.0); ret *= tint;');
});
