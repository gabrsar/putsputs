const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sketches.js'),'utf8');
const {inkArtist,inkSketchShape,inkSketchArea}=vm.runInNewContext(source+'\n;({inkArtist,inkSketchShape,inkSketchArea})');

function rng(seed){
  return ()=>{
    seed=(seed+0x6d2b79f5)|0;
    let mixed=Math.imul(seed^(seed>>>15),seed|1);
    mixed^=mixed+Math.imul(mixed^(mixed>>>7),mixed|61);
    return ((mixed^(mixed>>>14))>>>0)/4294967296;
  };
}

function draw(kind,seed,options={}){
  const artist=Object.assign(inkArtist(rng(seed^23),.25,.75),options);
  const parts=inkSketchShape(kind,rng(seed),artist);
  return {artist,parts};
}

function has(parts,role){
  return parts.some(part=>part.role===role);
}

function contains(points,[x,y]){
  let inside=false;
  points.forEach(([u,v],i)=>{
    const [p,q]=points[(i+1)%points.length];
    if((v>y)!==(q>y)&&x<u+(p-u)*(y-v)/(q-v))inside=!inside;
  });
  return inside;
}

function outline(parts){
  const vertices=parts.flatMap(part=>part.points);
  const max=Math.max(...vertices.map(([x,y])=>Math.hypot(x,y)));
  return JSON.stringify(parts.map(part=>part.points.map(([x,y])=>[Math.round(x/max*100),Math.round(y/max*100)])));
}

test('Houses have contrasting structure, accessible doors and windows in their own wall planes',()=>{
  const types=['slab','townhouse','chalet','porch','stilt','l-plan'];
  const signatures=new Set();
  for(const variant of types)for(const view of ['front','quarter'])for(const seed of [1,20,834]){
    const {artist,parts}=draw('house',seed,{variant,view,omission:false});
    const wall=parts.find(part=>part.role==='wall');
    const door=parts.find(part=>part.role==='door');
    assert.ok(wall&&has(parts,'roof')&&door,variant);
    assert.equal(artist.variant,variant);
    assert.equal(artist.view,view);
    assert.equal(Math.max(...door.points.map(p=>p[1])),Math.max(...wall.points.map(p=>p[1])));
    assert.ok(has(parts,'window'),variant);
    for(const pane of parts.filter(part=>part.role==='window')){
      assert.ok(parts.some(part=>part.role==='wall'&&pane.points.every(point=>contains(part.points,point))),variant);
    }
    if(variant==='porch')assert.ok(has(parts,'awning')&&has(parts,'post'));
    if(variant==='stilt')assert.ok(has(parts,'stairs')&&has(parts,'post'));
    if(variant==='l-plan')assert.equal(parts.filter(part=>part.role==='door').length,1);
    if(view==='front')assert.equal(wall.points[0][1],wall.points[1][1]);
    if(seed===1)signatures.add(outline(parts.filter(part=>!['window','door'].includes(part.role))));
  }
  assert.equal(signatures.size,types.length*2);
});

test('Boat profiles, plans, bows and quarter views keep the features of their families',()=>{
  const types={canoe:'thwart',rowboat:'oar',motorboat:'motor',fishing:'cabin',tug:'stack',sailboat:'sail'};
  const byView=new Map(['bow','profile','top','quarter'].map(view=>[view,new Set()]));
  for(const [variant,feature] of Object.entries(types)){
    const signatures=new Set();
    for(const [view,viewSignatures] of byView)for(const seed of [7,42,801]){
      const {artist,parts}=draw('boat',seed,{variant,view});
      assert.equal(artist.variant,variant);
      assert.equal(artist.view,view);
      assert.ok(has(parts,feature),`${variant} ${view} ${feature}`);
      assert.equal(has(parts,'sail'),variant==='sailboat');
      const hull=parts.find(part=>part.role==='hull');
      assert.ok(hull&&inkSketchArea(hull.points)>0,variant);
      const waterline=Math.max(...hull.points.map(p=>p[1]));
      assert.ok(hull.lines.some(line=>line.some(p=>Math.abs(p[1]-waterline)<1e-8)));
      assert.ok(parts.every(part=>part.points.every(p=>p[1]<=waterline+1e-8)),`${variant} ${view} touches water`);
      if(seed===7){
        const signature=outline([hull]);
        signatures.add(signature);
        viewSignatures.add(signature);
      }
    }
    assert.equal(signatures.size,4,variant);
  }
  for(const [view,signatures] of byView)assert.equal(signatures.size,Object.keys(types).length,view);
});

test('Recent family and viewpoint combinations can be excluded deterministically',()=>{
  for(const kind of ['house','boat']){
    const original=draw(kind,125);
    const {variant,view}=original.artist;
    const options={recentVariants:[{kind,variant,view}]};
    const varied=draw(kind,125,options);
    assert.notDeepEqual([varied.artist.variant,varied.artist.view],[variant,view]);
    assert.deepEqual(varied,draw(kind,125,options));
    const forced=draw(kind,125,{...options,variant,view});
    assert.deepEqual([forced.artist.variant,forced.artist.view],[variant,view]);
  }
});

test('Each omission changes one structural detail in both directions of exchanged hands',()=>{
  for(const [skill,finish] of [[.08,.92],[.92,.08]]){
    for(const [kind,variant,role] of [['house','porch','window'],['cow',null,'leg'],['car',null,'wheel']]){
      const controls={skill,finish,variant};
      const complete=draw(kind,721,{...controls,omission:false});
      const omitted=draw(kind,721,{...controls,omission:role});
      assert.equal(omitted.artist.omission,role);
      assert.equal(complete.artist.omission,false);
      if(role==='wheel'){
        const wheels=omitted.parts.filter(part=>part.role==='wheel');
        assert.equal(wheels.length,2);
        assert.equal(wheels.filter(part=>part.outlineOnly).length,1);
        assert.equal(complete.parts.filter(part=>part.outlineOnly).length,0);
        assert.deepEqual(wheels.map(part=>part.points),complete.parts.filter(part=>part.role==='wheel').map(part=>part.points));
      }else if(role==='leg'){
        assert.equal(complete.parts.filter(part=>part.role==='leg').length,4);
        assert.equal(omitted.parts.filter(part=>part.role==='leg').length,3);
        for(const leg of omitted.parts.filter(part=>part.role==='leg')){
          assert.ok(complete.parts.some(part=>part.role==='leg'&&JSON.stringify(part.points)===JSON.stringify(leg.points)));
        }
      }else{
        assert.ok(has(complete.parts,'window'));
        assert.ok(!has(omitted.parts,'window'));
        assert.ok(omitted.parts.filter(part=>part.role==='wall').every(part=>part.holes.length===0));
        assert.deepEqual(complete.parts.filter(part=>part.role==='wall').map(part=>part.points),
          omitted.parts.filter(part=>part.role==='wall').map(part=>part.points));
      }
      assert.deepEqual(omitted.parts.filter(part=>part.role!==role&&part.role!=='wall'),
        complete.parts.filter(part=>part.role!==role&&part.role!=='wall'));
    }
  }
});

test('Unforced omissions remain occasional and identify the omitted detail',()=>{
  for(const [kind,detail] of [['house','window'],['cow','leg'],['car','wheel']]){
    let omissions=0;
    for(let seed=0;seed<160;seed++){
      const {artist}=draw(kind,seed);
      assert.ok(artist.omission===false||artist.omission===detail,kind);
      if(artist.omission===detail)omissions++;
    }
    assert.ok(omissions>0&&omissions<24,kind);
  }
});
