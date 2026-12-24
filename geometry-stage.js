// Only the original library scripts opt in. Edits and custom JS keep the
// complete synchronous p, a, s API, including DOM access.
const GeometryStage=(()=>{
 const types=new Map([['file:presets/terrain-history.js','terrain'],['file:presets/wireframe-orbital.js','wire'],
  ['file:presets/wireframe-peaks.js','peaks'],['file:presets/shader-aperture-run.js','iris']]);
 const originals=new Map();
 function remember(key,code){if(types.has(key))originals.set(key,code);}
 function create(key,code,draw,initial){
  if(originals.get(key)!==code)return;
  const kind=types.get(key),terrain=kind==='terrain';
  const iris=kind==='iris',peaks=kind==='peaks';
  const rows=[],held=new Set(),groups=[];
  const controls=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Enter'];
  const bands=peaks?new Float64Array(96):null;
  let keys=0,fire=false;
  let dx=0,dy=0,drag,fallback,mesh,stats;
  const feed={
   kind,initial:terrain?initial:null,
   get rows(){return fallback?.rows??rows;},
   get mesh(){return fallback?.mesh??mesh;},
   get stats(){return fallback?.renderStats??stats;},
   accumulate(a){
    if(iris){
     for(let i=0;i<controls.length;i++)if(a.keyboard?.pressed(controls[i]))keys|=1<<i;
     fire||=!!(a.mouse?.clicked||a.keyboard?.down('KeyF'));
    }
    if(terrain||iris){
     for(const key in a.groups)if(a.groups[key].hit)held.add(key);
    }else if(kind==='wire'&&a.orbitDrag&&drag!==a.orbitDrag){
     drag=a.orbitDrag;dx+=drag.x;dy+=drag.y;
    }
   },
   sample(frame,a){
    let n=0;
    for(const key in a.groups){
     const g=a.groups[key],out=groups[n++]??={};
     out.low=g.low;out.high=g.high;out.enabled=g.enabled;
     if(iris)out.level=g.level??g.energy;
     else out.recordedLevel=g.enabled?a.visualLevel(g.db??-120):0;
     out.hit=held.has(key);
    }
    held.clear();groups.length=n;frame.groups=groups;
    // Structured cloning snapshots the numeric controls together with this frame.
    frame.presetParams=a.presetParams;
    if(terrain){
     frame.analysisTime=a.analysisTime;
     frame.introActivated=a.introActivated;frame.introBeat=a.introBeat;frame.introHeat=a.introHeat;
     const {energy,energyTrend,confidence,bpm}=a.rhythm??{};
     Object.assign(frame.rhythm,{energy:energy??a.music?.energy,energyTrend:energyTrend??a.music?.trend,confidence,bpm});
     frame.timbre=a.timbre&&{centroidHz:a.timbre.centroidHz};
     frame.waveform=a.waveform;
    }else{
     if(iris){
      frame.music={energy:a.music?.energy,spectralCenter:a.music?.spectralCenter};
      frame.rhythm.energy=a.rhythm?.energy;
      if(frame.stereo?.left)frame.stereo.left.energy=a.stereo.left.energy;
      if(frame.stereo?.right)frame.stereo.right.energy=a.stereo.right.energy;
      frame.waveform=a.waveform;frame.keys=keys;frame.fire=fire;
      keys=0;fire=false;return;
     }
     if(peaks){
      // Apply the user's amplitude curve before crossing the worker boundary.
      frame.peakBands=Wireframe.peakBands(a,bands);
      frame.mouse={inside:a.mouse?.inside,ny:a.mouse?.ny};
      frame.pixelDensity=a.pixelDensity;return;
     }
     frame.detailMagnitude=a.detailMagnitude;frame.detailBinHz=a.detailBinHz;
     frame.orbitDrag=drag&&{x:dx,y:dy,zoom:drag.zoom};dx=dy=0;
     frame.renderScale=a.renderScale;frame.pixelDensity=a.pixelDensity;
    }
   },
   receive(data){
    stats=data.renderStats;
    if(data.mesh)mesh=data.mesh;
    if(data.rows){
     for(const row of data.rows)rows.push(row);
     if(rows.length>data.rowCount)rows.splice(0,rows.length-data.rowCount);
    }
   },
   present(p,a,canvas){
    const ctx=p.drawingContext;
    if(!terrain&&a.directWebGL){a.presentWebGL(canvas);return;}
    if(!terrain){ctx.drawImage(canvas,0,0,p.width,p.height);return;}
    ctx.clearRect(0,0,p.width,p.height);
    if(a.directWebGL)a.presentWebGL(canvas,true);
    else ctx.drawImage(canvas,0,0,p.width,p.height);
    if(a.showHUD){
     ctx.save();ctx.font='10px sans-serif';ctx.textBaseline='top';
     ctx.fillStyle='rgba(130,185,180,.667)';ctx.fillText('MUNDO MUSICAL',12,12);ctx.restore();
    }
   },
   restore(){
    fallback={};
    return {draw:(p,a)=>draw(p,a,fallback),dispose:()=>fallback.dispose?.(),
     get gpuFrameMs(){return fallback.gpuFrameMs;}};
   }
  };
  return feed;
 }
 return {remember,create};
})();
