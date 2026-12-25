// Run with ./dev.sh active. The spectrum below is numerical input only.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://localhost:7777/tests/ink-sketchbook.html?grupo=session&folha=rub&v=0');
    const report=await page.evaluate(()=>{
      const spectrum=new Float32Array(512);
      const audio={...signal,spectrum};
      const tick=(sheet,n=1,a=audio)=>{for(let i=0;i<n;i++)sheet.advance(a,3)};
      const pixels=canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      const white=canvas=>pixels(canvas).every(v=>v===255);
      const check=(value,message)=>{if(!value)throw Error(message)};
      const paper=(w,h,seed,base)=>createInkSheet(w,h,seed,4,base,true);
      const steps=[];
      for(const [w,h,seed] of [[320,180,1337],[190,342,941],[230,230,3]]){
        const sheet=paper(w,h,seed);
        spectrum.fill(.56);
        tick(sheet,170);
        const old=sheet.canvas,before=old.toDataURL();
        check(!white(old)&&!sheet.pageIndex,'Ordinary drawing should leave the page intact');
        spectrum.fill(0);tick(sheet,12);
        check(before===sheet.canvas.toDataURL(),'Motion in silence');
        check(sheet.turnPage()&&!sheet.turnPage(),'Only accept one flip');
        check(sheet.preview===old,'No blank transition frame');
        const paused={...audio,analysisDt:.06,dt:0};
        tick(sheet,8,paused);
        check(sheet.preview!==old&&!white(sheet.preview),'Fold is visible while paused');
        check(old.toDataURL()===before,'Old ink changed at mid-turn');
        tick(sheet,15,paused);
        check(!sheet.turning&&sheet.pageIndex===1&&white(sheet.canvas),'Fresh sheet in silence');
        check(old.toDataURL()===before,'Old ink was erased');
        spectrum[9]=.8;tick(sheet,16);
        check(!white(sheet.canvas),'One register can start the new drawing');
        check(sheet.turnPage(),'Reduced-motion command');
        tick(sheet,4,{...paused,reducedMotion:true});
        check(sheet.pageIndex===2&&white(sheet.canvas),'Reduced-motion turn');
        steps.push(w+'x'+h);
      }
      const dark=document.createElement('canvas');
      dark.width=640;dark.height=360;
      const ctx=dark.getContext('2d');
      ctx.fillStyle='#202027';ctx.fillRect(0,0,640,360);
      const packed=paper(320,180,701,dark);
      spectrum.fill(.57);
      for(let i=0;i<600&&!packed.turning;i++)tick(packed);
      check(packed.turning&&!packed.manualPageTurning,'Persistent saturation triggers a turn');
      tick(packed,1);
      const mid=packed.preview.toDataURL();
      spectrum.fill(0);tick(packed,50);
      check(packed.turning&&mid===packed.preview.toDataURL(),'Automatic fold ignores silence');
      check(packed.turnPage()&&packed.manualPageTurning,'User can finish a paused fold');
      tick(packed,32);
      check(white(packed.canvas)&&packed.pageIndex===1,'One page after user takeover');
      const hand=make('rub',380,214),before=pixels(hand.canvas);
      const changes=new Set();
      let rub;
      const oldStep=inkStep;
      inkStep=(p,...args)=>{
        if(p.stage.rub)rub=p.slot;
        return oldStep(p,...args);
      };
      try{hand.advance(signal,1)}finally{inkStep=oldStep}
      check(rub,'Rub example missed the dark ink');
      const after=pixels(hand.canvas);
      const [l,t,r,b]=rub.box,scale=hand.canvas.height/800;
      for(let i=0;i<after.length;i+=4){
        if(after[i]===before[i])continue;
        const x=(i/4)%hand.canvas.width,y=Math.floor(i/4/hand.canvas.width);
        check(x>=l*scale-1&&x<=r*scale+1&&y>=t*scale-1&&y<=b*scale+1,'Pigment changed outside the new mark');
        check(after[i]>before[i]&&after[i]<250,'Rub should leave traces');
        changes.add(i);
      }
      check(changes.size>5&&changes.size<before.length/400,'Non-local rubber');
      // Inspect the actual first oval, the rubber and the returning pencil.
      // An old mark far from the snout must survive even during a correction.
      const redo=make('redo',480,270);
      let draft,erased,repair,point,passes=0;
      spectrum.fill(.73);
      inkStep=(p,...args)=>{
        if(p.stage.repair){
          draft??=pixels(redo.canvas);
          repair=p.slot;
          passes++;
        }
        if(p.slot===repair&&!p.stage.repair)erased??=pixels(redo.canvas);
        if(p.stage.correction&&repair===p.slot)point??=pixels(redo.canvas);
        return oldStep(p,...args);
      };
      try{
        for(let i=0;i<1200&&!redo.complete;i++){
          tick(redo);
          if(passes===1){
            const still=redo.canvas.toDataURL();
            spectrum.fill(0);tick(redo,15);
            check(passes===1&&still===redo.canvas.toDataURL(),'Rub continued in silence');
            spectrum.fill(.73);
          }
        }
      }finally{inkStep=oldStep}
      check(redo.complete&&repair?.role==='muzzle'&&passes>=5&&point,'Missing muzzle correction');
      const mask=document.createElement('canvas');
      mask.width=redo.canvas.width;mask.height=redo.canvas.height;
      const pen=mask.getContext('2d'),unit=mask.height/800;
      pen.scale(unit,unit);pen.translate(repair.x,repair.y);
      pen.lineWidth=19;pen.lineCap=pen.lineJoin='round';
      for(const line of repair.mistakes){
        pen.beginPath();pen.moveTo(...line[0]);
        for(const pt of line.slice(1))pen.lineTo(...pt);
        pen.stroke();
      }
      const footprint=pixels(mask),final=pixels(redo.canvas);
      let lifted=0,ghosts=0,redrawn=0;
      for(let i=0;i<draft.length;i+=4){
        if(erased[i]>draft[i]+5){
          check(footprint[i+3],'Eraser left the failed stroke');
          lifted++;
          if(erased[i]<248)ghosts++;
        }
        if(final[i]+35<point[i])redrawn++;
      }
      check(lifted>50&&ghosts>lifted*.45&&redrawn>50,'The first pencil mark must survive a local redraw');
      // Feed the same phrase twice. Zoom and display order must not affect it.
      const replay=()=>{const s=paper(270,152,42);spectrum.fill(.7);tick(s,110);return s.canvas.toDataURL()};
      check(replay()===replay(),'Same seed and spectrum differ');
      return {sizes:steps,rubPixels:changes.size,lifted,ghosts,redrawn,autoPage:packed.pageIndex};
    });
    assert.deepEqual(errors,[]);
    console.log('Ink continuity',report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
