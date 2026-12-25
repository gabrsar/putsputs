const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sheet.js'),'utf8');
const inkDunePasses=vm.runInNewContext(source+'\ninkDunePasses');

const gap=3;
const crop=[-105,-135,110,135];
const ring=[[-140,-160],[145,-160],[145,160],[-140,160]];
const hole=[[40,10],[75,10],[75,50],[40,50]];

function waves(contours,limits=crop){
  let seed=401;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return Array.from(inkDunePasses({x:0,y:0,scale:150},contours,gap,.7,random,limits),points=>({
    points,
    strokes:Array.from(points.slice(1),(point,i)=>[points[i],point]).filter(([,tip])=>!tip[3])
  }));
}

function section(strokes,x){
  return strokes.flatMap(([[a,b],[c,d]])=>{
    if(a===c)return a===x?[b,d]:[];
    const t=(x-a)/(c-a);
    return t>=0&&t<=1?[b+(d-b)*t]:[];
  });
}

test('dune hatching finishes each curved crest before the next and leaves bare paper between them',()=>{
  const passes=waves([ring]);
  const slices=passes.map(({strokes})=>[-gap,0,gap].flatMap(x=>section(strokes,x)));
  const heights=slices.flat().sort((a,b)=>a-b);
  const separators=heights.flatMap((y,i)=>y-heights[i-1]>4*gap?[(y+heights[i-1])/2]:[]);
  assert.ok(separators.length>0,'the vertical section must include bare paper between crests');

  const band=y=>separators.filter(separator=>y>separator).length;
  const order=[];
  slices.forEach((heights,i)=>{
    if(!heights.length)return;
    const bands=new Set(heights.map(band));
    assert.equal(bands.size,1,'a pencil pass must stay in one crest');
    const [crest]=bands;
    if(order.length)assert.ok(crest>=order.at(-1),'hatching resumed on a previous crest');
    order.push(crest);
    assert.ok(passes[i].strokes.every(([[x,y],tip])=>{
      return Number.isFinite(tip[4])&&Math.hypot(tip[0]-x,tip[1]-y)<4*gap;
    }),'each pencil mark must be short and carry a grade');
  });
  assert.ok(new Set(order).size>1,'marks must reach more than one crest');

  assert.ok(passes.some(({strokes})=>{
    const ridge=[-90,-45,0,45,90].map(x=>{
      const heights=[x-gap,x,x+gap].flatMap(sample=>section(strokes,sample));
      return heights.reduce((sum,y)=>sum+y,0)/heights.length;
    });
    const curved=ridge.slice(1,-1).some((y,i)=>Math.abs(y-(ridge[i]+ridge[i+2])/2)>2*gap);
    const slopes=strokes.map(([[x,y],[u,v]])=>(v-y)/(u-x)).filter(Number.isFinite);
    return curved&&slopes.some(slope=>slope>.2)&&slopes.some(slope=>slope<-.2);
  }),'one crest must bend across the paper and carry both rising and falling strokes');
});

test('dune hatching leaves a contour hole blank and keeps cropped points finite',()=>{
  const solid=waves([ring]).flatMap(({strokes})=>strokes);
  const passes=waves([ring,hole]);
  const hollow=passes.flatMap(({strokes})=>strokes);
  const insideHole=y=>y>10+gap&&y<50-gap;
  for(const x of [46,57,69]){
    assert.ok(section(solid,x).some(insideHole),'the hole must interrupt an otherwise inked crest');
    assert.ok(!section(hollow,x).some(insideHole),'ink crossed the interior of the hole');
  }
  for(const x of [30,85])assert.ok(section(hollow,x).some(insideHole),'the crest must continue beside the hole');

  const [left,top,right,bottom]=crop;
  for(const {points} of passes){
    assert.ok(points.every(([x,y,z])=>[x,y,z].every(Number.isFinite)));
    for(const [x,y] of points){
      assert.ok(x>=left-2*gap&&x<=right+2*gap&&y>=top-2*gap&&y<=bottom+2*gap);
    }
  }
});
