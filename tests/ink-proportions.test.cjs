const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sketches.js'),'utf8');
const inkIllustration=vm.runInNewContext(`${source}\ninkIllustration`);

function drawing(kind,seed,options){
  seed=Math.imul(seed,2654435761);
  let draws=0;
  const random=()=>{
    draws++;
    return ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  };
  const artist={skill:.5,omission:false,...options};
  const parts=inkIllustration(kind,random,artist);
  return {parts,draws,artist};
}

function bounds(points){
  const x=points.map(point=>point[0]),y=points.map(point=>point[1]);
  return {left:Math.min(...x),top:Math.min(...y),right:Math.max(...x),bottom:Math.max(...y)};
}

function inside(points,[x,y]){
  let contains=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [u,v]=points[i],[p,q]=points[j];
    if((v>y)!==(q>y)&&x<(p-u)*(y-v)/(q-v)+u)contains=!contains;
  }
  return contains;
}

test('House errors resize the door and windows within the same facade and roof',()=>{
  for(const variant of ['slab','townhouse','chalet','porch','stilt','l-plan']){
    for(const view of ['front','quarter']){
      for(let seed=1;seed<=500;seed+=13){
        const render=error=>drawing('house',seed,{variant,view,error});
        const usual=render(0);
        assert.deepEqual(usual.parts,render(undefined).parts);
        for(const error of [-1,-.5,.5,1]){
          const {parts,draws,artist}=render(error);
          const label=`${variant}/${view} seed=${seed} error=${error}`;
          assert.equal(draws,usual.draws,label);
          assert.equal(artist.variant,variant,label);
          assert.equal(artist.view,view,label);
          assert.deepEqual(parts.filter(part=>part.role.startsWith('roof')),usual.parts.filter(part=>part.role.startsWith('roof')),label);
          const door=bounds(parts.find(part=>part.role==='door').points);
          const regularDoor=bounds(usual.parts.find(part=>part.role==='door').points);
          const ratio=(door.right-door.left)/(regularDoor.right-regularDoor.left);
          if(error===1)assert.ok(ratio<.4,label);
          if(error===-1)assert.ok(ratio>1.6,label);
          assert.equal(door.bottom,regularDoor.bottom,label);
          assert.ok(error*(door.top-regularDoor.top)>0,label);
          const windows=parts.filter(part=>part.role==='window');
          const regularWindows=usual.parts.filter(part=>part.role==='window');
          assert.equal(windows.length,regularWindows.length,label);
          for(let i=0;i<windows.length;i++){
            const {points,tone}=windows[i],pane=bounds(points);
            const regular=bounds(regularWindows[i].points);
            assert.equal(tone,regularWindows[i].tone,label);
            const widthRatio=(pane.right-pane.left)/(regular.right-regular.left);
            const heightRatio=(pane.bottom-pane.top)/(regular.bottom-regular.top);
            assert.ok(error*(widthRatio-1)>0&&error*(heightRatio-1)>0,label);
            if(error===1)assert.ok(widthRatio>1.35&&heightRatio>1.3,label);
            if(error===-1)assert.ok(widthRatio<.7&&heightRatio<.7,label);
            const wall=parts.find(part=>part.holes.includes(points));
            assert.ok(wall&&points.every(point=>inside(wall.points,point)),label);
            const awning=parts.find(part=>part.role==='awning');
            if(awning&&wall===parts[0])assert.ok(pane.bottom<bounds(awning.points).top,label);
          }
        }
      }
    }
  }
  const options={variant:'porch',view:'quarter',error:1};
  const omitted=drawing('house',31,{...options,omission:'window'});
  assert.equal(omitted.parts.filter(part=>part.role==='window').length,0);
  assert.equal(omitted.draws,drawing('house',31,options).draws);
});

test('Car errors reverse wheel sizes while both tires share the ground and fit the body',()=>{
  for(let seed=1;seed<=500;seed+=7){
    const render=(error,omission=false)=>drawing('car',seed,{error,omission});
    const usual=render(0);
    assert.deepEqual(usual.parts,render(undefined).parts);
    const [regularBody]=usual.parts;
    for(const error of [-1,-.5,.5,1]){
      const {parts,draws}=render(error);
      const [body]=parts;
      const wheels=parts.filter(part=>part.role==='wheel');
      const [left,right]=wheels.map(wheel=>bounds(wheel.points));
      const ratio=(right.right-right.left)/(left.right-left.left);
      const label=`seed=${seed} error=${error}`;
      if(error===1)assert.ok(ratio>2,label);
      if(error===-1)assert.ok(ratio<.5,label);
      assert.equal(draws,usual.draws,label);
      assert.deepEqual(body.points.slice(0,8),regularBody.points.slice(0,8),label);
      assert.deepEqual(body.holes,regularBody.holes,label);
      assert.ok(Math.abs(left.bottom-right.bottom)<1e-8,label);
      assert.ok(left.top<34&&right.top<34,label);
      const outline=[...body.points.slice(0,8),body.points.at(-1)];
      for(const [wheelIndex,wheel] of wheels.entries()){
        const tire=bounds(wheel.points),hub=bounds(wheel.holes[0]);
        const x=(tire.left+tire.right)/2,y=(tire.top+tire.bottom)/2;
        const arch=body.points.slice(8+(1-wheelIndex)*21,8+(2-wheelIndex)*21);
        const radius=(tire.right-tire.left)/2;
        assert.ok(Math.abs((hub.left+hub.right)/2-x)<1e-8,label);
        assert.ok(Math.abs((hub.top+hub.bottom)/2-y)<1e-8,label);
        assert.ok(Math.abs((hub.right-hub.left)/2-radius*.43)<1e-8,label);
        assert.ok(Math.abs(arch[0][1]-34)<1e-8&&Math.abs(arch.at(-1)[1]-34)<1e-8,label);
        assert.ok(arch.every(([u,v])=>Math.abs(Math.hypot(u-x,v-y)-radius-3)<1e-8),label);
        assert.ok(arch.slice(1,-1).every(point=>inside(outline,point)),label);
        assert.ok(wheel.points.every(point=>!inside(body.points,point)),label);
      }
      const omitted=render(error,'wheel').parts.filter(part=>part.role==='wheel').findIndex(part=>part.outlineOnly);
      const regularOmitted=render(0,'wheel').parts.filter(part=>part.role==='wheel').findIndex(part=>part.outlineOnly);
      assert.ok(omitted>=0,label);
      assert.equal(omitted,regularOmitted,label);
    }
  }
});
