const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
require('../preset-details.js');
require('../control-scale.js');
const shader=vm.runInNewContext(read('shader-studio.js')+'\nShaderStudio');
const milk=vm.runInNewContext(read('milkdrop.js')+'\nMilkDrop');
const settings=read('preset-settings.js');
const part=(start,end)=>settings.slice(settings.indexOf(start),settings.indexOf(end,settings.indexOf(start)));
const bindWith=new Function('saved','stageLook','MilkDrop','location',
 'const document={documentElement:{dataset:{}}};'+part(' const gardenChoices=', ' const gardenOptionHints=')+
 part(' const slider=',' function refreshFilter')+part(' const worlds=',' // Named choices are variants by default.')+
 part(' function bind(',' const defaultTint=')+';return bind;');
const stage={style:0,levels:{}};
const entries=vm.runInNewContext(read('presets/lab-catalog.js')+'\n'+
  ((src)=>src.slice(src.indexOf('const retiredPresets='),src.indexOf('select.replaceChildren(')))(read('preset-library.js'))+
  ';library.filter(e=>e.path&&!retiredPresets.has("file:"+e.path))',
  {window:{},document:{createElement:()=>({append(){}})},Option:class{},MilkDrop:milk});
function verify(field){
 const {name,label,min,max,step,value,hint,group}=field;
 assert.ok(label&&hint&&['motion','shader','color','sound','filter'].includes(group),name);
 assert.ok(Number.isFinite(min)&&Number.isFinite(max)&&min<max&&min<=value&&value<=max&&step>0,name);
 assert.equal(ControlScale.free(field),false,name);
 assert.equal(ControlScale.create(field).normalize(max+10),max,name);
}
test('Bundled creative fields have safe ranges, a source consumer and an exact original value',()=>{
 const bind=bindWith({},stage,milk,{search:''});
 for(const {path:file,sourcePath} of entries){
  const key='file:'+file,source=read(sourcePath||file);
  const isShader=shader.isShader(source);
  if(!isShader)assert.doesNotThrow(()=>new Function('p','a','s',source),file);
  const sliders=isShader?shader.parameters(source):[];
  const look=bind(key,{sliders});
  const names=look.fields.map(f=>f.name);
  assert.equal(new Set(names).size,names.length,file);
  const helper={'wireframe-orbital':'wireframe.js','fire-pilot':'fire-pilot.js',vfd:'vfd-core.js'}[path.basename(file,'.js')];
  const drawing=source+(helper?read(helper):'')+(file.includes('milkdrop-')?read('milkdrop.js'):'');
  for(const field of look.fields.filter(f=>f.detail)){
   verify(field);
   const name=field.name.replace(/^uniform:/,'');
   assert.ok(drawing.split(name).length>(isShader?2:1),file+' → '+name);
   assert.equal(look.fieldValue(field.name),field.value,file+' → '+name);
  }
 }
});
test('Style changes preserve native defaults, hard bounds, explicit zero and per-visual edits',()=>{
 const key='file:presets/terrain-history.js';
 const saved={[key]:{edits:{0:{starCount:0,skyDrift:30,starSize:NaN},1:{starCount:300.7}}}};
 const style={style:0,levels:{}};
 const bind=bindWith(saved,style,milk,{search:''});
 const terrain=bind(key);
 assert.equal(terrain.values.starCount,0);
 assert.equal(terrain.values.skyDrift,4);
 assert.equal(terrain.values.starSize,1);
 for(const id of [1,2,3,4,0]){
  style.style=id;terrain.load();
  assert.equal(terrain.values.starCount,[0,301,120,120,120][id]);
 }
 assert.equal(bind('file:presets/retro-scope.js').values.starCount,undefined);
 assert.deepEqual(PresetDetails.fieldsFor('local:terrain-history'),[]);
 assert.equal(PresetDetails.describe('local:my-project','sceneZoom'),undefined);
});
test('MilkDrop discovers imports, unlocks dependent axes and rejects invalid saved overrides',()=>{
 const visible=PresetDetails.milkVisible;
 assert.equal(visible('my-import','wave_x',{}),true);
 assert.equal(visible('milkdrop-oozing-resistance','wave_x',{}),false);
 assert.equal(visible('milkdrop-oozing-resistance','wave_x',{wave_a:.8}),true);
 assert.equal(visible('milkdrop-glass-eddy','wave_x',{wave_a:0}),false);
 assert.equal(visible('milkdrop-glass-eddy','warpscale',{warp:0}),false);
 assert.equal(visible('milkdrop-glass-eddy','wave_x',{wave_a:0,wave_x:.4}),true);
 const safe=milk.normalizeControls({sx:0,warpscale:0,wave_x:0,rot:NaN,gammaadj:1.2,bad:25});
 assert.deepEqual({...safe},{sx:.8,warpscale:.1,wave_x:0,gammaadj:1.2});
});

test('Odyssey follows the selected scene, flight path, cabin and optical filter',()=>{
 const show=PresetDetails.odysseyVisible;
 assert.equal(show('oceanDistance',{model:10}),true);
 assert.equal(show('oceanDistance',{model:10,flightPath:2}),false);
 assert.equal(show('waves',{model:12}),false);
 assert.equal(show('glass',{model:12,cockpit:2}),true);
 assert.equal(show('projectionLevel',{cockpit:2,visor:0}),false);
 assert.equal(show('explosions',{model:7,opticalFilter:1}),false);
 assert.equal(show('alertPulse',{model:9}),true);
 assert.equal(show('holdEnd',{model:12,flightPath:6}),true);
 assert.equal(show('holdEnd',{model:9,flightPath:3}),false);
 assert.equal(show('syncEcho',{diskMusic:0}),false);
 assert.equal(show('jetLight',{jets:0}),false);
});
