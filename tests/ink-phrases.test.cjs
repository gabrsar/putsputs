const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const code=file=>fs.readFileSync(require.resolve('../'+file),'utf8');

test('A split nib travels into the mandala, without changing the twelve main contours',()=>{
 const draw=new Function('p','a','s','Path2D',code('presets/ink-mandala.js'));
 class Path{moveTo(x,y){this.tip=x}lineTo(){}closePath(){}addPath(){}}
 function frame(brush,reducedMotion=false){
  const tips=[],rings=[];
  const ctx={fillRect(){},translate(){},save(){},rotate(){},restore(){},fill(){},
   stroke(path){if(path.tip)(this.strokeStyle.startsWith('rgba(219,')?tips:rings).push(path.tip)}};
  draw({width:700,height:700,drawingContext:ctx},{dt:0,reducedMotion},{brush},Path);
  return {tips,rings};
 }
 const start=frame(0),opening=frame(1.5),open=frame(Math.PI);
 assert.equal(start.rings.length,12);
 assert.equal(start.tips.length,0);
 assert.ok(opening.tips.length>0&&opening.tips.length<12);
 assert.equal(open.tips.length,12);
 assert.deepEqual(open.rings,start.rings);
 assert.deepEqual(frame(Math.PI,true),start);
});

test('Constant audio still changes pen pressure, with a stable reduced-motion alternative',()=>{
 const create=new Function('document',code('ink-sheet.js')+';return createInkSheet');
 function play(reducedMotion){
  const widths=[];
  const ctx={scale(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){widths.push(this.lineWidth)}};
  const sheet=create({createElement:()=>({getContext:()=>ctx})})(1200,800,1337,8);
  for(let i=0;i<300;i++)sheet.advance({dt:.05,reducedMotion},1,false);
  sheet.advance({dt:.05,reducedMotion},1);
  return widths;
 }
 const still=play(true),moving=play(false);
 assert.equal(still.length,moving.length);
 assert.ok(moving.some((width,i)=>Math.abs(width-still[i])>.3));
 assert.ok(moving.every(width=>width>0&&Number.isFinite(width)));
});

test('Retired pen endpoints reopen as lines and curves without losing ink effects',()=>{
 const source=code('preset-settings.js');
 const restore=new Function(source.slice(source.indexOf(' function restoreModel('),source.indexOf(' function modelOptions('))+';return restoreModel')();
 for(const id of [3,4]){
  const record={model:id,mods:(1<<(id-1))|524288|32};
  restore('file:presets/zen-string-spiral.frag',['base','night','curves'],record);
  assert.deepEqual(record,{model:2,mods:2|524288|32});
 }
});
