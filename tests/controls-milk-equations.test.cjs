const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');

const read=name=>readFileSync(require.resolve('../'+name),'utf8');
const pixelOutputs=['zoom','zoomexp','rot','warp','cx','cy','sx','sy','dx','dy'];
const frameOutput=/^(?:q\d+|(?:wave|ob|ib)_[rgb])$/;
const fields=vm.runInNewContext(read('controls-milk-pixels.js')+'\nMilkPixelControls');
const math={
 above:(a,b)=>+(a>b),below:(a,b)=>+(a<b),equal:(a,b)=>+(Math.abs(a-b)<1e-5),
 sqrt:Math.sqrt,pow:(a,b)=>Math.pow(a,b)||0,sqr:v=>v*v,
 sigmoid:(v,g)=>1/(1+Math.exp(-v*g)),div:(a,b)=>b===0?0:a/b,
 ndiv:(a,b)=>b===0?0:a/b,mod:(a,b)=>b===0?0:Math.floor(a)%Math.floor(b),
 bnot:a=>+(Math.abs(a)<1e-5),randint:max=>Math.floor(max*.42)
};
const evaluate=body=>vm.runInNewContext(`a=>{${body};return a;}`,math);
const fallback=/\(a\.puts_(\w+)\?\?(-?[.\d]+(?:[eE][+-]?\d+)?)\)/g;

function presetFor(id){
 let preset;
 vm.runInNewContext(read('presets/'+id+'.js'),{p:{},a:{},s:{},
  MilkDrop:{draw(p,a,s,config){preset=config;},drawLook(p,a,s,config){preset=config;}}
 });
 return preset;
}

let seed=470130;
function random(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return seed/2**32;
}
const samples=Array.from({length:180},(_,index)=>{
 const x=random(),y=random(),rad=Math.hypot(x-.5,y-.5)*2;
 const sample={x,y,rad,ang:Math.atan2(x-.5,y-.5),frame:index,
  time:random()*75,fps:35+30*random(),bass_att:3*random(),mid_att:3*random(),treb_att:3*random(),
  bass:3*random(),mid:3*random(),treb:3*random(),aspectx:.9,aspecty:1,
  zoom:1,zoomexp:1.01,rot:.06,sx:1,sy:1,dx:.005,dy:-.005,cx:.5,cy:.5,warp:.3,
  thresh:1.3,dx_r:.02,dy_r:.025,leafset:6};
 for(let q=1;q<=32;q++)sample['q'+q]=3*random()-.6;
 return sample;
});

function differs(base,edited,keys){
 return keys.some(key=>Number.isFinite(base[key])&&Number.isFinite(edited[key])&&Math.abs(base[key]-edited[key])>1e-9);
}

for(const [id,controls] of Object.entries(fields)){
 test(id+' binds its equation coefficients and applies them past suggestion',()=>{
  const preset=presetFor(id);
  for(const [names,source,keys] of [
   [preset.putsPixelInputs,preset.pixel_eqs_str,pixelOutputs],
   [preset.putsFrameInputs,preset.frame_eqs_str,null]
  ]){
   if(!names)continue;
   const section=Array.from(controls).filter(({name})=>names.includes(name));
   assert.deepEqual(Array.from(names).sort(),Array.from(section,field=>field.name).sort());
   const evalEquation=evaluate(source);
   const evalFallback=evaluate(source.replace(fallback,'$2'));
   const defaults={};
   for(const [,name,value] of source.matchAll(fallback)){
    assert.equal(section.find(field=>field.name===name)?.value,Number(value));
    defaults['puts_'+name]=Number(value);
   }
   assert.equal(Object.keys(defaults).length,names.length);
   const settled=new Set();
   const seedFrame=keys?null:evaluate(preset.init_eqs_str);
   const initial=seedFrame?.({gmegabuf:[],megabuf:[],wave_r:1,wave_g:1,wave_b:1,...preset.baseVals,...samples[0]});
   // These probes exercise the active buffers near the beginning of the arena.
   if(initial?.gmegabuf?.length>4096)initial.gmegabuf.length=4096;
   if(initial?.megabuf?.length>4096)initial.megabuf.length=4096;
   if(id==='milkdrop-alien-fish-pond'){
    for(let index=0;index<initial.count;index++){
     const offset=index*initial.attributes;
     initial.gmegabuf[offset+11]=.03;
     initial.gmegabuf[offset+12]=.06;
    }
   }
   for(const sample of samples){
    const before=initial?{...initial,...sample,
     avg:sample.bass_att*.55,peak:sample.mid_att*.55,t0:sample.time-sample.treb_att*.5
    }:sample;
    const evaluateWith=inputs=>evalEquation({...before,gmegabuf:before.gmegabuf?.slice(),megabuf:before.megabuf?.slice(),...inputs});
    const baseline=evaluateWith({});
    const fromLiterals=evalFallback({...before,gmegabuf:before.gmegabuf?.slice(),megabuf:before.megabuf?.slice()});
    assert.deepEqual(baseline,fromLiterals);
    const explicit=evaluateWith(defaults);
    for(const key of Object.keys(defaults))delete explicit[key];
    assert.deepEqual(explicit,baseline);
    const outputs=keys??Object.keys(baseline).filter(key=>frameOutput.test(key)||pixelOutputs.includes(key));
    for(const {name,suggested} of section){
     const span=suggested.max-suggested.min;
     const nameKey='puts_'+name;
     for(const [side,value] of [['lower',suggested.min-span*.5],['upper',suggested.max+span*.5]]){
      const tag=name+':'+side;
      if(settled.has(tag))continue;
      const changed=evaluateWith({[nameKey]:value});
      if(differs(baseline,changed,outputs)||!keys&&JSON.stringify(baseline.gmegabuf)!==JSON.stringify(changed.gmegabuf))settled.add(tag);
     }
    }
   }
   assert.deepEqual(section.flatMap(({name})=>['lower','upper'].map(side=>name+':'+side)).filter(tag=>!settled.has(tag)),[]);
  }
  assert.equal(controls.length,(preset.putsFrameInputs?.length??0)+(preset.putsPixelInputs?.length??0));
 });
}
