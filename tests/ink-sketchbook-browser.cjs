// Run with ./dev.sh. The sketchbook and the player use the same canvas renderer.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1250,height:900}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://localhost:7777/tests/ink-sketchbook.html');
    const results=await page.evaluate(()=>{
      const counts={};
      for(const tab of buttons){
        tab.click();
        const items=[...grid.children];
        counts[tab.dataset.set]=items.length;
        for(const button of items){
          button.click();
          const pixels=ctx.getImageData(0,0,page.width,page.height).data;
          const paper=pixels[0];
          if(!drawing.complete||!pixels.some((v,i)=>i%4===0&&Math.abs(v-paper)>40)){
            throw Error('Empty or unfinished '+button.dataset.id);
          }
        }
      }
      return counts;
    });
    assert.equal(results.attempts,17);
    assert.ok(await page.evaluate(()=>inkSeriesKinds.every(kind=>Object.hasOwn(groups.series,kind))));
    const poses=await page.evaluate(()=>{
      const step=inkStep,starts=new Set();
      let checked=0;
      try{
        for(const solo of [true,false])for(let seed=12;seed<24;seed++){
          const sheet=createInkSheet(290,190,seed*531,4,null,true,{
            theme:'sample',kind:'horse',skill:.46,finish:.46,artist:{variant:'stallion'}
          });
          const spectrum=new Float32Array(512).fill(solo?0:.63);
          spectrum[9]=.65;
          const outlines=new Set(),live=new Set(),features=new Set();
          let paint=false,refined=false,finished=false;
          inkStep=(pen,...args)=>{
            const s=pen.stage;
            if(pen.slot.pass==='sketch'&&s.details){
              if(paint)throw Error('Late pencil drawing');
              features.add(pen.slot.role);
            }
            if(s.outline){
              if(paint)throw Error('Horse outline started after paint');
              if(!outlines.size)starts.add(pen.slot.role);
              outlines.add(s);
              live.add(pen);
            }
            if(s.underprint||s.id){
              if(outlines.size!==5||[...live].some(p=>p.progress!==1)||
                 !['head','muzzle','body'].every(role=>features.has(role))){
                throw Error('Paint started before the horse and its features were drawn');
              }
              if(refined)finished=true;
              paint=true;
            }
            if(s.refine){
              if(!paint)throw Error('Pencil reinforcement before the first coat');
              refined=true;finished=false;
            }
            return step(pen,...args);
          };
          for(let n=0;n<900&&!sheet.complete;n++){
            if(!solo&&n===9){spectrum.fill(0);spectrum[4]=.7}
            sheet.advance({...signal,spectrum},3);
          }
          if(!sheet.complete||!finished)throw Error('Horse missing the last coat after refinement');
          checked++;
        }
      }finally{inkStep=step}
      return {checked,starts:[...starts].sort()};
    });
    assert.deepEqual(poses,{checked:24,starts:['body','head']});
    const coats=await page.evaluate(()=>{
      const brush=inkBrush;
      try{
        return ['match','colour','both'].map(furStyle=>{
          const sheet=createInkSheet(330,230,3712,4,null,true,{
            theme:'sample',kind:'horse',skill:.58,finish:.58,
            artist:{variant:'stallion',furStyle,tailPose:'swept',gesture:'single',guided:false,error:.08}
          });
          let body,hair,before;
          const strands=new Set();
          inkBrush=(ctx,style,run,...rest)=>{
            if(style.fur){
              before??=sheet.canvas.toDataURL();
              hair??=run;
              if(run.paint!==hair.paint||run.nib!==hair.nib)throw Error('Unplanned change between locks');
              if(run.points.some(p=>p[3]))throw Error('Ink crossed a pen lift');
              strands.add(run);
            }else body??=run;
            return brush(ctx,style,run,...rest);
          };
          finish(sheet);
          if(!hair?.paint||!body?.paint||strands.size<4||before===sheet.canvas.toDataURL()){
            throw Error('Missing mane or tail paint');
          }
          return [body.paint===hair.paint,body.nib===hair.nib];
        });
      }finally{inkBrush=brush}
    });
    assert.deepEqual(coats,[[true,true],[false,true],[false,false]]);
    const layered=await page.evaluate(()=>{
      const step=inkStep,plan=inkDrawingPlan;
      const samples=[{theme:'street'},{theme:'studio'},...['cube','cylinder','kite','polygon','portrait','smile','harbor']
        .map(kind=>({theme:'sample',kind}))];
      try{
        for(const sample of samples){
          let required=0,paint=false;
          const active=new Set(),name=sample.kind??sample.theme;
          inkDrawingPlan=slots=>{
            const result=plan(slots);
            required=result.filter(s=>s.pass==='sketch').length;
            return result;
          };
          inkStep=(pen,...args)=>{
            const {slot,stage}=pen;
            if(slot.pass==='sketch'){
              if(paint||stage.id||stage.underprint||stage.shadow)throw Error(name+' mixed pencil and paint');
              active.add(pen);
            }else if(!paint){
              if(!required||active.size!==required||[...active].some(p=>p.progress!==1)){
                throw Error(name+' painted while the pencil was still moving');
              }
              paint=true;
            }
            return step(pen,...args);
          };
          const sheet=createInkSheet(240,160,2417,4,null,true,sample);
          const spectrum=new Float32Array(512).fill(.68);
          for(let n=0;n<1800&&!sheet.complete;n++){
            if(n===11){spectrum.fill(0);spectrum[94]=.6}
            if(n===170)spectrum.fill(.55);
            sheet.advance({...signal,spectrum},3);
          }
          if(!sheet.complete||!paint)throw Error(name+' did not finish');
        }
      }finally{inkStep=step;inkDrawingPlan=plan}
      return samples.length;
    });
    assert.equal(layered,9);
    const correction=await page.evaluate(()=>{
      const sheet=createInkSheet(420,240,42,4,null,true,{
        theme:'sample',kind:'cube',skill:.25,finish:.25,artist:{error:.9,correct:true,gesture:'single'}
      });
      const step=inkStep;
      let before,passes=0;
      inkStep=(pen,...args)=>{
        if(pen.stage.correction){
          before??=sheet.canvas.toDataURL();
          passes++;
        }
        return step(pen,...args);
      };
      try{finish(sheet)}finally{inkStep=step}
      return {passes,changed:before!==sheet.canvas.toDataURL()};
    });
    assert.ok(correction.passes>=5&&correction.changed,'The correction must be drawn over time');
    assert.ok(results.session>=5&&results.variations>=18&&results.studies>=11);
    assert.ok(results.scenes>=8&&results.subjects>=32&&results.pencil>=2);
    await page.click('[data-set="session"]');
    await page.click('[data-id="turn"]');
    assert.ok(await page.evaluate(()=>drawing.complete));
    await page.click('[data-set="subjects"]');
    const picture=()=>page.locator('#page').evaluate(canvas=>canvas.toDataURL());
    const first=await picture();
    await page.selectOption('#hand','reverse');
    const second=await picture();
    assert.notEqual(first,second);
    await page.reload();
    assert.ok(await picture()===second,'Reopening a version should reproduce its pixels');
    await page.click('#play');
    await page.waitForFunction(()=>playing&&!drawing.complete);
    await page.click('#play');
    const paused=await picture();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.ok(await picture()===paused,'A paused sketch must stay still');
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    const result=await page.evaluate(()=>{
      const scene=createInkSheet(360,210,3881873095,4,null,true,{theme:'village'});
      const spectrum=new Float32Array(512).fill(.68);
      const step=()=>scene.advance({dt:.1,spectrum,binHz:46.875,presetParams:{dynamicColor:true}},3);
      for(let i=0;i<6;i++)step();
      const before=scene.canvas.toDataURL();
      spectrum.fill(0);
      for(let i=0;i<28;i++)step();
      const frozen=scene.canvas.toDataURL()===before;
      // Six registers vanish, the one remaining voice must finish the page.
      spectrum[9]=.75;
      for(let i=0;i<1200&&!scene.complete;i++)step();
      const next=createInkSheet(210,360,3881873095,4,scene.canvas,true);
      const keptInk=next.canvas.getContext('2d').getImageData(0,0,420,720).data.some(v=>v!==255);
      return {complete:scene.complete,frozen,keptInk};
    });
    assert.deepEqual(result,{complete:true,frozen:true,keptInk:true});
    assert.deepEqual(errors,[]);
    console.log('Sketchbook',results,result,poses);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
