import { describe, expect, it, vi } from 'vitest';
import { validateEquations, sampleSignal } from '../src/engine';
import { fromJson, fromMilk, toMilk } from '../src/formats';
import { lessons } from '../src/lessons';
import { checkpoint, changeBase, emptyPreset, inheritedBaseParameters, newProject, orbitPreset, parseBase, readPages, presetPages, applyNeutralBaseParameters } from '../src/preset';
import { reference } from '../src/reference';

vi.mock('butterchurn', () => ({ default: {} }));

describe('preset editing', () => {
  it('maps all eight editor tabs and every slot back to native Butterchurn JSON', () => {
    const p = orbitPreset();
    p.shapes[3].frame_eqs_eel = 'x = 0.2;';
    p.waves[2].point_eqs_eel = 'x = sample; y = value1;';
    expect(readPages(presetPages(p), p.version)).toEqual({ preset:p, errors:[] });
    expect(fromJson(JSON.stringify(p))).toEqual(p);
  });

  it('recognizes comments, multiple settings and invalid keys with their lines', () => {
    const source = '/* ignored\nzoom = 7; */\ndecay = .98; // tail\nrot = 1e-2; zoom = 1.02;\nwrong = 1;\nrot = 2;';
    const result = parseBase(source,'base');
    expect(result.values).toEqual({ decay:.98, rot:.01, zoom:1.02 });
    expect(result.errors.map(e=>e.line)).toEqual([5,6]);
    expect(changeBase('zoom = 1.1; // keep', 'zoom', 1.02)).toBe('zoom = 1.02; // keep');
    expect(changeBase('/* zoom = 4; */ rot = 0; zoom = 1;', 'zoom', 1.02)).toBe('/* zoom = 4; */ rot = 0; zoom = 1.02;');
  });

  it('lists only inherited settings for the current base block', () => {
    const global = Object.fromEntries(inheritedBaseParameters('ZOOM = ; // edit in progress\n/* rot = 1; */', { tab:'base' }));
    expect(global).toMatchObject({ rot:0, decay:.98 });
    expect(global).not.toHaveProperty('zoom');
    expect(global).not.toHaveProperty('red_blue');
    const shape = Object.fromEntries(inheritedBaseParameters('enabled = 0;', {tab:'shapes',slot:0,part:'base'}));
    expect(shape).toMatchObject({ sides:4, rad:.1 });
    expect(shape).not.toHaveProperty('enabled');
    expect(inheritedBaseParameters('', {tab:'frame'})).toEqual([]);
  });

  it('applies neutral values to the current base block and preserves comments', () => {
    const input = 'zoom = 1.02; // preserve\n/* ignore decay = 1; */ rot = .04;';
    const address = { tab:'base' } as const;
    const output = applyNeutralBaseParameters(input,address);
    expect(output).toContain('zoom = 1; // preserve\n/* ignore decay = 1; */ rot = 0;');
    const result = parseBase(output,'base');
    expect(result.errors).toEqual([]);
    const effective = {...Object.fromEntries(inheritedBaseParameters(output,address)),...result.values};
    expect(effective).toMatchObject({
      decay:1,gammaadj:1,warp:0,echo_alpha:0,wave_a:0,bmotionvectorson:0,
      zoom:1,zoomexp:1,warpscale:1,sx:1,sy:1,cx:.5,cy:.5,
    });
    expect(applyNeutralBaseParameters(output,address)).toBe(output);
    expect(applyNeutralBaseParameters(input,{tab:'frame'})).toBe(input);
  });

  it('keeps valid geometry and sampling when neutralizing shapes and waves', () => {
    const shape = parseBase(applyNeutralBaseParameters(
      'enabled = 1; sides = 3; tex_zoom = .5;', {tab:'shapes',slot:0,part:'base'},
    ),'shapes').values;
    const wave = parseBase(applyNeutralBaseParameters(
      'enabled = 1; samples = 10; scaling = 2;', {tab:'waves',slot:1,part:'base'},
    ),'waves').values;
    expect(shape).toMatchObject({enabled:0,sides:4,tex_zoom:1});
    expect(wave).toMatchObject({enabled:0,samples:512,scaling:1,smoothing:0});
  });

  it('keeps bounded, deduplicated snapshots independent of the draft', () => {
    let project = newProject('Test');
    for(let i=0;i<35;i++) project=checkpoint(project,{...project.pages,frame:`q1 = ${i};`},2);
    expect(project.history).toHaveLength(30);
    expect(project.history[0].pages.frame).toBe('q1 = 34;');
    expect(project.pages.frame).toBe('');
    expect(checkpoint(project,project.history[0].pages,2)).toBe(project);
  });

  it('reports original positions from the EEL parser, including disabled slots', () => {
    const p = emptyPreset();
    p.frame_eqs_eel = 'q1 = 3;\nzoom = not_a_function(1);';
    p.waves[3].point_eqs_eel = 'x = ;';
    expect(validateEquations(p)).toMatchObject([{page:'frame',line:2},{page:'waves/3/point',line:1}]);
  });
});

describe('interoperability', () => {
  it('preserves MilkDrop 2 parameters and EEL layers without shaders', async () => {
    const p = emptyPreset();
    p.baseVals.zoom=1.021;
    p.frame_eqs_eel='rot = 0.02;';
    p.pixel_eqs_eel='zoom = 1 + rad * 0.1;';
    p.shapes[1].baseVals={enabled:1,sides:6};
    p.shapes[1].init_eqs_eel='t1 = 0.25;';
    p.waves[2].baseVals={enabled:1,spectrum:1};
    p.waves[2].point_eqs_eel='x = sample;';
    const result = await fromMilk(toMilk(p));
    expect(result).toMatchObject(p);
    expect(() => toMilk(orbitPreset())).toThrow(/GLSL/);
    expect(() => fromJson('{"init_eqs_str":"a.zoom = 1"}')).toThrow(/EEL/);
  });

  it('imports sparse MilkDrop 1 vertex equations', async () => {
    const p = await fromMilk('[preset00]\nfDecay=0.94\nper_pixel_1=zoom=1.02;');
    expect(p).toMatchObject({version:1,baseVals:{decay:.94},pixel_eqs_eel:'zoom=1.02;'});
  });

  it('converts a MilkDrop HLSL shader locally', async () => {
    const p = await fromMilk('MILKDROP_PRESET_VERSION=201\n[preset00]\nwarp_1=`shader_body\nwarp_2=`{\nwarp_3=`ret = tex2D(sampler_main, uv).xyz;\nwarp_4=`}');
    expect(p.warp).toContain('shader_body');
    expect(p.warp).toContain('sampler_main');
  });
});

it('compiles EEL in the demo, every lesson and every reference example', () => {
  expect(validateEquations(orbitPreset())).toEqual([]);
  expect(lessons).toHaveLength(14);
  for (const lesson of lessons) {
    expect(validateEquations(lesson.start()),lesson.title).toEqual([]);
    expect(validateEquations(lesson.solve(lesson.start())),lesson.title).toEqual([]);
  }
  for (const item of reference) {
    if(item.group!=='Funções EEL') continue;
    const p = emptyPreset();p.frame_eqs_eel=item.example ?? '';
    expect(validateEquations(p),item.name).toEqual([]);
  }
});

it('generates audio data and centers digital silence at 128', () => {
  const output = new Uint8Array(1024);
  sampleSignal(output, .25, [0,0,0]);
  expect(output.every(v=>v===128)).toBe(true);
  sampleSignal(output, .25, [1,2,3]);
  expect(new Set(output).size).toBeGreaterThan(80);
});
