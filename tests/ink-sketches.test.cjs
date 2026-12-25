const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(file=>fs.readFileSync(require.resolve('../'+file),'utf8')).join('\n');
const {inkSketchLayout,inkSketchThemes,inkSketchFraction,inkSketchFigure,inkSketchArea,inkSketchLetters,inkLetter,inkSolid}=
  vm.runInNewContext(source+'\n;({inkSketchLayout,inkSketchThemes,inkSketchFraction,inkSketchFigure,inkSketchArea,inkSketchLetters,inkLetter,inkSolid})');

function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

test('Rabiscos chooses mostly small figures, with the full 1–200% range even in quiet passages',()=>{
  for(const volume of [0,1]){
    const counts=[0,0,0,0,0];
    for(let i=0;i<1000;i++){
      const samples=[(i+.5)/1000,.5];
      const fraction=inkSketchFraction(()=>samples.shift(),volume);
      counts[[.05,.15,.5,1,2].findIndex(limit=>fraction<limit)]++;
    }
    assert.deepEqual(counts,[550,280,120,40,10]);
    assert.equal(inkSketchFraction(()=>0,volume),.01);
    assert.ok(inkSketchFraction(()=>.999999,volume)>1.9999);
  }
});

test('Rabiscos scales the whole drawing before clipping, excluding unpainted holes',()=>{
  const random=rng(401);
  for(const kind of new Set(Object.values(inkSketchThemes).flat())){
    for(const fraction of [.01,2]){
      const target=1600*900*fraction;
      const {parts}=inkSketchFigure(kind,target,random);
      let total=0;
      for(const {points,holes} of parts){
        const area=inkSketchArea(points)-holes.reduce((n,hole)=>n+inkSketchArea(hole),0);
        assert.ok(area>0,kind);
        total+=area;
      }
      assert.ok(Math.abs(total/target-1)<1e-8,kind);
    }
  }
});

test('Letters and digits have closed inkable bodies with internal cutouts',()=>{
  const random=rng(518);
  const chars=Object.values(inkSketchLetters).join('');
  for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')assert.ok(chars.includes(char));
  for(const char of chars){
    const [outline,...holes]=inkLetter(char,random);
    const count=({O:1,B:2,'8':2,A:1,'0':2})[char];
    if(count!=null)assert.equal(holes.length,count,char);
    assert.ok(inkSketchArea(outline)>holes.reduce((n,h)=>n+inkSketchArea(h),0),char);
    for(const hole of holes)for(const [x,y] of hole){
      let inside=false;
      outline.forEach(([u,v],i)=>{
        const [p,q]=outline[(i+1)%outline.length];
        if((v>y)!==(q>y)&&x<u+(p-u)*(y-v)/(q-v))inside=!inside;
      });
      assert.ok(inside,char);
    }
  }
});

test('Every visible solid face gets an independent hatch direction and lighting',()=>{
  const random=rng(19);
  for(const kind of inkSketchThemes.solids){
    const {parts}=inkSketchFigure(kind,96000,random);
    if(kind==='cone')assert.equal(parts.length,1);
    else assert.ok(parts.length>=2,kind);
    if(kind==='cube')assert.equal(parts.length,3);
    if(kind==='cylinder')assert.equal(parts.length,2);
    if(parts.length>1)assert.ok(new Set(parts.map(p=>p.shade)).size>1,kind);
    for(const {angle,shade} of parts)assert.ok(Number.isFinite(angle)&&shade>=0&&shade<=1,kind);
  }
});

test('Round solids have a continuous side, tangent silhouette and a shared cylinder rim',()=>{
  for(const kind of ['cone','cylinder']){
    for(const pose of [[0,0,0,0],[.42,.999,.999,.999],[.81,.27,.76,.18],[.999,0,.999,.999]]){
      const samples=pose.slice();
      const [side,cap]=inkSolid(kind,()=>samples.shift());
      const count=cap?side.points.length/2:side.points.length-1;
      const base=side.points.slice(0,count);
      assert.ok(base.length>50,kind);
      const outline=[...base];
      if(cap){
        assert.deepEqual(side.points.slice(count).reverse(),cap.points.slice(0,count));
        outline.push(...cap.points.slice(count-1),cap.points[0]);
      }else outline.push(side.points.at(-1));
      for(let i=0;i<outline.length;i++){
        if(!cap&&i===outline.length-1)continue;
        const [a,b]=outline[(i+outline.length-1)%outline.length];
        const [x,y]=outline[i], [c,d]=outline[(i+1)%outline.length];
        const turn=Math.atan2((x-a)*(d-y)-(y-b)*(c-x),(x-a)*(c-x)+(y-b)*(d-y));
        assert.ok(Math.abs(turn)<.24,`${kind} has a visible corner at ${i}: ${turn}`);
      }
    }
  }
});

test('Portrait and landscape studies crop oversized figures and repeat with the same seed',()=>{
  for(const [w,h] of [[800,1422],[1422,800]]){
    const plan=()=>inkSketchLayout(w,h,0,rng(1024243015^0x5c72af1),.3,{kind:'polygon',fraction:1.7});
    const slots=plan();
    assert.deepEqual(slots,plan());
    const main=slots[0].figure;
    assert.ok(main.area>w*h&&main.area<=w*h*2);
    assert.ok(slots.some(({figure,box:[l,t,r,b]})=>figure===main&&(l<0||t<0||r>w||b>h)));
    for(const {box:[l,t,r,b]} of slots)assert.ok(l<w&&t<h&&r>0&&b>0);
  }
});
