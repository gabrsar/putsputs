// Peak per logarithmic band keeps a narrow sweep visible even when the
// average energy of its entire frequency range is almost zero.
function createInkSpectrum(){
  const peaks=new Float32Array(32),bands=new Float32Array(32);
  const sound={bands,level:0,center:0,low:0,high:0,change:0};
  let binWidth,indices;
  sound.update=a=>{
    const fft=a.spectrum;
    const hz=a.binHz||24000/(fft?.length||1);
    const dt=Math.min(.12,Math.max(0,a.analysisDt??a.dt??1/60));
    if(!fft?.length)return sound;
    if(binWidth!==hz||indices.length!==fft.length){
      binWidth=hz;
      indices=Uint8Array.from(fft,(_,i)=>Math.max(0,Math.min(31,Math.floor(32*Math.log2(Math.max(1,i)*hz/40)/9))));
    }
    peaks.fill(0);
    for(let i=1;i<fft.length&&i*hz<=20000;i++){
      const k=indices[i];
      if(fft[i]>peaks[k])peaks[k]=Math.min(1,fft[i]);
    }
    let total=0,moment=0,level=0,low=0,high=0;
    const rise=-Math.expm1(-dt/.028),fall=-Math.expm1(-dt/.095);
    for(let i=0;i<32;i++){
      bands[i]+=(peaks[i]-bands[i])*(peaks[i]>bands[i]?rise:fall);
      const v=bands[i],weight=v**3;
      level=Math.max(level,v);
      if(i<10)low=Math.max(low,v);
      if(i>=23)high=Math.max(high,v);
      total+=weight;moment+=weight*i;
    }
    const center=total>.0001?moment/(31*total):sound.center;
    const delta=(center-sound.center)*(-Math.expm1(-dt/.055));
    sound.center+=delta;
    sound.change+=(Math.min(1,Math.abs(delta)/Math.max(dt,.001))*level-sound.change)*rise;
    sound.level=level;sound.low=low;sound.high=high;
    return sound;
  };
  return sound;
}

const inkBandEdges=[0,5,10,14,18,22,26,32];

// A small lead is required to take the brush from a neighbouring band.
// Compare peaks, not sums: a narrow note can win over a broad chord.
function createInkBrushSelector(){
  const edges=inkBandEdges;
  const levels=new Float32Array(edges.length-1);
  let current=1;
  return bands=>{
    let winner=current;
    for(let k=0;k<levels.length;k++){
      let peak=0;
      for(let j=edges[k];j<edges[k+1];j++)peak=Math.max(peak,bands[j]);
      levels[k]=peak;
    }
    for(let k=0;k<levels.length;k++)if(levels[k]>levels[winner])winner=k;
    if(levels[winner]<.035)return current=1;
    if(levels[winner]>levels[current]*1.055+.008)current=winner;
    return current;
  };
}

// Original pen paths on a 24-unit repeat. The optional second path is solid.
const mosaicTiles=[
  // Scales, fans, scallops, linked rings, whirlpools.
  ['M0 20Q12 -8 24 20M4 20Q12 1 20 20M8 20Q12 11 16 20'],
  ['M0 18Q12 -5 24 18L12 22ZM12 22V7M12 22 5 11M12 22 19 11'],
  ['M0 6Q12 28 24 6M0 13Q12 35 24 13','M8 5Q12 15 16 5Z'],
  ['M12 3a9 9 0 1 1-.01 0M0 12Q6 2 12 12T24 12'],
  ['M22 13C22 -1 2 -2 2 12S20 25 18 12 4 6 8 14Q12 19 14 12'],
  // Leaves, wheat, flower, eye, four-petal knot.
  ['M2 22Q0 2 22 2Q22 22 2 22ZM2 22 22 2M10 14V6M10 14H18'],
  ['M12 0V24M12 11 3 3M12 19 3 11M12 11 21 3M12 19 21 11','M3 17 12 24 21 17 12 20Z'],
  ['M12 9C0 -2 24 -2 12 9M15 12C26 0 26 24 15 12M12 15C24 26 0 26 12 15M9 12C-2 24 -2 0 9 12','M12 9a3 3 0 1 1-.01 0'],
  ['M0 12Q12 -4 24 12Q12 28 0 12ZM12 6a6 6 0 1 1-.01 0','M12 9a3 3 0 1 1-.01 0'],
  ['M12 12C-10 -3 4 -3 12 12C27 -10 27 4 12 12C34 27 20 27 12 12C-3 34 -3 20 12 12Z'],
  // Keys, square spiral, meander, stairs, interlocking elbows.
  ['M0 19H5V5H19V14H11V10M11 19H24'],
  ['M22 22H2V2H22V17H7V7H17V12H12'],
  ['M0 5H8V19H16V5H24M0 12H3V24M21 24V12H24'],
  ['M0 24V16H8V8H16V0M8 24H16V16H24','M0 0H10V4H4V10H0Z'],
  ['M0 6H18V24M6 24V12H0M12 0V2M24 12H22','M0 0H24V4H0ZM9 10H15V24H9Z'],
  // Diamonds, facets, pyramids, cubes, hexagonal cells.
  ['M12 0 24 12 12 24 0 12Z','M12 6 18 12 12 18 6 12Z'],
  ['M0 0 24 24M0 24 24 0M12 0V24','M0 0 12 12 0 24ZM12 12 24 0H12Z'],
  ['M0 22 12 2 24 22ZM6 22 12 12 18 22','M12 2 24 22H18Z'],
  ['M0 6 12 0 24 6V18L12 24 0 18ZM0 6 12 12 24 6M12 12V24','M12 12 24 6V18L12 24Z'],
  ['M2 7 12 1 22 7V17L12 23 2 17ZM7 10 12 7 17 10V15L12 18 7 15Z'],
  // Woven reeds, ladder, basket, stitched seams, bow ties.
  ['M0 3H12V15H24M0 9H6V21H24M18 0V9H24'],
  ['M4 0V24M20 0V24M4 4H20M4 12H20M4 20H20'],
  ['M0 3H12M0 8H12M15 0V12M21 0V12M3 12V24M9 12V24M12 15H24M12 21H24'],
  ['M0 12H24M2 6 8 18M10 6 16 18M18 6 24 18'],
  ['M0 0 24 24M24 0 0 24','M1 1H23L12 12ZM1 23H23L12 12Z'],
  // Truchet arcs, waves, raindrops, starbursts, windmills.
  ['M0 12Q12 12 12 0M12 24Q12 12 24 12M0 6Q6 6 6 0M18 24Q18 18 24 18'],
  ['M0 17Q5 3 13 7Q7 11 15 15Q19 18 24 17M0 22Q6 13 12 19T24 22'],
  ['M12 1Q-3 21 12 22Q27 21 12 1Z','M12 10Q5 20 12 19Q19 20 12 10Z'],
  ['M12 1V23M1 12H23M4 4 20 20M4 20 20 4','M12 5 19 12 12 19 5 12Z'],
  ['M0 12H24M12 0V24','M12 12 2 3H12ZM12 12 21 2V12ZM12 12 22 21H12ZM12 12 3 22V12Z'],
  // Fern, ginkgo, pea pod, poppy, curled shoot, dragonfly wing, plume.
  ['M3 23Q13 14 19 1M6 19Q1 18 2 10Q7 13 6 19M10 14Q6 11 8 4Q12 8 10 14M7 19Q12 14 18 17Q15 21 7 19M12 12Q17 7 22 9Q19 14 12 12'],
  ['M8 23Q14 18 12 13M11 18C9 14 0 14 2 8Q4 2 10 3L12 8L14 2Q22 2 22 9C22 13 16 11 11 18M11 17L6 7M12 16L18 6'],
  ['M2 22C11 19 23 23 22 2C16 8 5 3 2 22ZM2 22Q13 15 22 2','M7 14a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 10a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0'],
  ['M6 23Q13 19 12 10C-1 19 0 4 10 7C6 0 22 0 15 8C24 2 25 17 13 11Q20 20 10 16M9 20Q4 16 2 17','M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
  ['M3 22C10 14-2 3 13 2C25 1 24 18 15 17C6 16 10 5 16 8Q20 11 15 13M6 22Q10 16 13 21'],
  ['M2 21Q3-2 20 3C26 5 19 19 2 21ZM2 21Q11 8 20 3M7 15L8 6M12 10L17 12M5 18L14 16'],
  ['M2 22Q14 15 21 2M5 19Q-2 8 13 3L10 10L18 2M6 20Q14 23 21 10L14 13L22 6M6 16L7 11M10 17L15 16'],
  // Folded kite, compass, stepped meander, cut gem, keyhole, paper fan, braid.
  ['M3 5L21 2L18 20L3 5L11 12L21 2M11 12L9 22L4 20','M11 12L18 20L21 2Z'],
  ['M12 1L15 10L23 12L15 15L12 23L9 15L1 12L9 9ZM4 4L7 7M17 17L20 20','M12 1V12H23L15 10ZM12 23V12H1L9 15Z'],
  ['M1 16H6V6H18V12H12V20H23M1 22H9V9H15M3 10V3H21V15H16'],
  ['M1 9L7 3H17L23 9L12 22L1 9H23M7 3L12 22L17 3L12 9Z','M1 9H8L12 22Z'],
  ['M3 21V11L12 2L21 11V21H15V13L12 10L9 13V21H3ZM12 15V22'],
  ['M2 21L4 4L10 10L14 2L17 12L23 10L21 21ZM2 21L10 10L14 21L17 12L19 21M6 21L10 10'],
  ['M1 5L7 11L13 5L19 11L23 7M1 12L7 18L13 12L19 18L23 14M3 3L7 7L11 3M9 21L13 17L17 21'],
  // Pointillist spiral, dotted sun, rain, seed head, constellations, beaded wave.
  ['',stipple(14,i=>{const t=i*.72,r=1+i*.72;return [12+r*Math.cos(t),12+r*Math.sin(t),.8+.07*i]})],
  ['M12 7a5 5 0 1 0 .01 0',stipple(12,i=>[12+10*Math.cos(i*Math.PI/6),12+10*Math.sin(i*Math.PI/6),i%2?1:1.8])],
  ['',stipple(12,i=>[4+7*Math.floor(i/4)+i%4,3+i%4*5.5+i%3,2.15-.39*(i%4)])],
  ['M3 22Q12 15 14 10',stipple(11,i=>[14+Math.sqrt(i)*2.8*Math.cos(2.4*i),10+Math.sqrt(i)*2.8*Math.sin(2.4*i),1.55])],
  ['M3 16L8 5L14 14L21 8M14 14L17 21',stipple(5,i=>[[3,8,14,21,17][i],[16,5,14,8,21][i],i%2?1.6:2.6])],
  ['',stipple(9,i=>[2+i*2.5,12-7*Math.sin(i*Math.PI/4),i%4===2?2.35:1.25])],
  // The seven simple fills are available to both pens, too.
  ['',stipple(1,()=>[12,12,7.4])],
  ['','M5 5H19V19H5Z'],
  ['M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0'],
  ['M0 18L12 6L24 18'],
  ['M0 12Q6-3 12 12T24 12'],
  ['M0 12L6 4L18 20L24 12'],
  ['M0 12H24']
];

function stipple(count,point){
  return Array.from({length:count},(_,i)=>{
    const [x,y,r]=point(i);
    return 'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0';
  }).join('');
}

function drawMosaicTile(c,tile,size,width,ink,progress,reverse=false){
  c.save();
  c.scale(size/24,size/24);
  c.translate(-12,-12);
  if(progress<1){
    c.beginPath();c.rect(reverse?26-28*progress:-2,-2,28*progress,28);c.clip();
  }
  c.strokeStyle=c.fillStyle=ink;
  c.lineWidth=width*24/size;
  if(tile[1])c.fill(tile[1]);
  if(tile[0])c.stroke(tile[0]);
  c.restore();
}

// Each pen listens only to its own register. The peak determines the size
// of a mark. The spectral centroid within that register sets the spacing
// independently of how loud the note is.
function inkPatternBand(bands,k){
  const lo=inkBandEdges[k],hi=inkBandEdges[k+1];
  let level=0,total=0,moment=0;
  for(let i=lo;i<hi;i++){
    const amplitude=bands[i],power=amplitude**3;
    level=Math.max(level,amplitude);
    total+=power;
    moment+=i*power;
  }
  const pitch=(total?moment/total:(lo+hi-1)*.5)/31;
  return {level,pitch};
}

// Persistent monochrome drawing. Keep only the sheet and the current gesture.
function createInkSheet(width,height,seed,mode,previousSheet) {
  const canvas=document.createElement('canvas');
  const scale=Math.min(2,2560/Math.max(width,height));
  canvas.width=Math.round(width*scale);
  canvas.height=Math.round(height*scale);
  const preview=document.createElement('canvas');
  if(mode!==7){preview.width=canvas.width;preview.height=canvas.height;}
  const dry=canvas.getContext('2d'),live=preview.getContext('2d');
  let c=dry;
  const unit=Math.min(canvas.width,canvas.height)/800;
  const W=canvas.width/unit,H=canvas.height/unit;
  live.scale(unit,unit);
  live.lineCap=live.lineJoin='round';
  c.scale(unit,unit);
  c.lineCap=c.lineJoin='round';
  c.fillStyle='white';
  c.fillRect(0,0,W,H);
  if(previousSheet)c.drawImage(previousSheet,0,0,W,H);
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tau=2*Math.PI, sin=Math.sin, cos=Math.cos;
  const jitter=()=>random()-.5;
  const sound=createInkSpectrum();
  // Zen option bits 18–20. Age the dry canvas before the next pen
  // segment. Keep the live overlay and playing area out of the blur pass.
  let fade=false,smudge=false,weight=1,age=0,soft;
  function preparePaper(a){
    sound.update(a);
    const flags=a.presetParams?.model??0;
    fade=!!(flags&131072);
    smudge=!!(flags&262144);
    weight=flags&524288?1+sound.level*(.22+1.5*sound.center):1;
    if(mode===8||(!fade&&!smudge)){age=0;return false;}
    age+=Math.max(0,Math.min(.12,a.dt??1/60));
    if(age<.25)return false;
    dry.save();
    if(smudge){
      if(!soft){
        const small=document.createElement('canvas');
        small.width=Math.max(1,Math.round(W/3));
        small.height=Math.max(1,Math.round(H/3));
        soft=small.getContext('2d');
        soft.imageSmoothingQuality='high';
      }
      soft.drawImage(canvas,0,0,soft.canvas.width,soft.canvas.height);
      dry.globalAlpha=-Math.expm1(-age*.72);
      dry.drawImage(soft.canvas,0,0,W,H);
    }else soft=null;
    if(fade){
      dry.globalAlpha=1-Math.pow(.5,age/5);
      dry.fillStyle='white';
      dry.fillRect(0,0,W,H);
    }
    dry.restore();
    age=0;
    return true;
  }
  function vibration(u,amplitude){
    const k=u*31,i=Math.min(30,Math.floor(k));
    const spectrum=sound.bands[i]+(sound.bands[i+1]-sound.bands[i])*(k-i);
    const harmonic=1.5+7*sound.center;
    return sin(Math.PI*u)*(
      amplitude*sin(phase+u*tau*2)+high*4*sin(phase*1.7-u*tau*6)
      +(5+amplitude*.4)*(spectrum+sound.change)*sin(phase*.6+tau*u*harmonic));
  }
  function line(path,size=2,color='black'){
    c.strokeStyle=color;
    c.lineWidth=size*weight;
    c.stroke(path);
  }
  if(mode===8){
    // Length is measured in phase travelled, density in strokes per radian.
    // Speed can change without stretching every gap already in the trail.
    const voices=Array.from({length:3},(_,k)=>{
      const phase=random()*tau;
      const count=[88,76,68][k];
      const history=Array.from({length:count},(_,i)=>({
        phase:phase-i*.047*(k===1?-1:1),level:0,folds:k,weight:1,bend:0
      }));
      return {phase,history,offset:k*tau/3+phase*.25,credit:0,level:0,
        impulse:0,drift:0,folds:k,bend:0,velocity:.4+k*.18,
        span:.65-.09*k,density:21,sustain:0};
    });
    // Split a segment from its midpoint. New joints start on the existing
    // line and move out from it, preserving continuity across vertex counts.
    const joints=[4,2,6,1,5,3,7];
    const xs=new Float64Array(9),ys=new Float64Array(9);
    function drawFan(voice,k){
      const {history,offset,credit,drift,span}=voice;
      for(let i=history.length-1;i>=0;i--){
        const s=history[i],p=s.phase;
        const u=Math.max(Math.abs(voice.phase-p)/span,(i+credit)/history.length);
        if(u>=1)continue;
        // Each stroke keeps the gesture and pressure it was born with.
        // As the hand turns, the two endpoints trade their leading harmonic.
        const turn=s.turn??0;
        const left=p+offset+.71*drift+.29*sin(p*1.7+drift)+turn*.32*cos(2*p-offset);
        const right=offset+2.4-p*(1.17+.14*k)+.59*drift+.35*sin(p*.81)-turn*.43*sin(1.5*p+offset);
        xs[0]=.5+.45*cos(left);
        ys[0]=.5+.44*sin(1.21*left+offset);
        xs[8]=.5+.46*cos(right);
        ys[8]=.5+.45*sin(right*1.37-offset);
        const folds=Math.ceil(s.folds-.005);
        for(let j=0;j<folds;j++){
          const n=joints[j],step=n&-n;
          const f=Math.min(1,s.folds-j);
          const pull=f*f*(3-2*f)*(.35+.28*s.level+.12*s.bend)*Math.sqrt(step/4);
          const a=p*(1.35+.13*n)+drift*(.5+.08*k)+n*2.4+offset;
          const mx=(xs[n-step]+xs[n+step])*.5,my=(ys[n-step]+ys[n+step])*.5;
          xs[n]=mx+(.5+.47*cos(a)-mx)*pull;
          ys[n]=my+(.5+.46*sin(a*1.31+offset)-my)*pull;
        }
        const spread=smudge?11*u*u:0;
        const crowd=Math.min(1,Math.max(0,((s.density??21)-24)/24));
        const width=(1.45+(1.55-.4*k)*s.level+.75*(1-u))*s.weight*(1-.24*crowd);
        const opacity=(.64+.29*s.level)*(1-.16*crowd)/(1+.105*s.folds);
        const taper=Math.min(1,(1-u)*3.5);
        c.globalAlpha=opacity*taper*taper*(3-2*taper)*Math.min(1,i+credit)
          *(fade?Math.exp(-4*u):1)*width/(width+spread);
        c.lineWidth=width+spread;
        c.beginPath();
        c.moveTo(W*xs[0],H*ys[0]);
        for(let n=1;n<8;n++){
          if(joints.indexOf(n)<folds)c.lineTo(W*xs[n],H*ys[n]);
        }
        c.lineTo(W*xs[8],H*ys[8]);
        c.stroke();
      }
    }
    return {canvas,preview:canvas,advance(a,speed,present=true){
      preparePaper(a);
      const dt=Math.min(.12,Math.max(0,a.dt??1/60))*Math.min(4,Math.max(0,speed));
      const real=Math.min(.12,Math.max(0,a.analysisDt??dt));
      const beat=Math.min(1,a.rhythm?.onset||0);
      const levels=[a.bass||0,a.mid||0,a.treble||0];
      const presence=[0,0,0];
      for(let j=0;j<32;j++){
        const k=j<10?0:j<23?1:2;
        levels[k]=Math.max(levels[k],sound.bands[j]);
        presence[k]+=sound.bands[j]/(k===1?13:10);
      }
      voices.forEach((v,k)=>{
        const level=Math.min(1,levels[k]);
        const rise=Math.max(0,level-v.level);
        v.impulse=Math.max(v.impulse*Math.exp(-real/(.34-.08*k)),rise,beat*level);
        v.level+=(level-v.level)*(-Math.expm1(-real/(rise?.052:.32)));
        const accent=v.impulse;
        v.phrase=(v.phrase??0)+(a.reducedMotion?0:dt*(.18+.027*k+.09*v.level));
        const swing=.5+.5*sin(v.drift*1.8+v.offset);
        const drive=.19+.12*k+v.level*(.7+.85*swing)+accent*(1.4+.42*k);
        v.velocity+=(drive-v.velocity)*(-Math.expm1(-real/(.24-.055*k)));
        v.drift+=dt*(.29+.13*k+.68*v.level+.54*accent);
        v.bend+=(sound.center-v.bend)*(-Math.expm1(-real/.22));
        const folds=Math.min(7,Math.max(0,k-.65+v.level*(3.8+2*swing)+2*accent+sound.change));
        v.folds+=(folds-v.folds)*(-Math.expm1(-real/.27));
        // Bass leaves long arcs. Sustained chords build close parallel
        // strokes. Attacks open a gap followed by a denser afterimage.
        v.sustain+=(v.level-v.sustain)*(-Math.expm1(-real/(v.level>v.sustain?.46:1.08)));
        const reach=.48-.065*k+(1.62-.34*k)*v.sustain+
          (.75+.36*k)*accent+.57*v.level*sound.change+.32*v.level*swing;
        v.span+=(reach-v.span)*(-Math.expm1(-real/(reach>v.span?.115:.78)));
        const packing=21+v.sustain*(9+6*k)+13*presence[k]+
          13*v.level*(1-swing)+9*sound.high*v.level-16*accent;
        v.density+=(Math.max(10,packing)-v.density)*(-Math.expm1(-real/(accent>.45?.06:.24)));
        const delta=dt*v.velocity*(k===1?-1:1);
        const steps=Math.abs(delta)*v.density;
        v.credit+=steps;
        v.phase+=delta;
        while(v.credit>=1){
          v.credit--;
          const sample=v.history.pop();
          sample.phase=v.phase-delta*v.credit/steps;
          sample.level=v.level;sample.folds=v.folds;
          sample.density=v.density;
          const phase=v.phrase+v.offset;
          sample.turn=a.reducedMotion?0:sin(phase)*cos(.37*v.phrase+v.offset);
          const pressure=a.reducedMotion?1:1+.31*sin(phase+.6)+.12*sin(sample.phase*2.3+phase);
          sample.weight=weight*pressure;sample.bend=v.bend;
          v.history.unshift(sample);
        }
      });
      if(!present)return false;
      c.fillStyle='white';c.fillRect(0,0,W,H);
      voices.forEach(drawFan);
      c.globalAlpha=1;
      return true;
    }};
  }
  if(mode===7){
    // Integrate pitch along the pen's path. Only the new arc responds to
    // sound. Angles and radii stay bounded even across repeated passes.
    const pen={radius:15,angle:random()*tau,direction:1,bass:0,mid:0,high:0,passes:0,wave:0,offset:0};
    function point(){
      const r=pen.radius,t=pen.angle;
      const sweep=pen.direction>0?(r-15)/375:(390-r)/375;
      const twist=.32*Math.log(r/400)+(pen.passes+sweep)*.21;
      const u=cos(t+twist),v=sin(t+twist);
      const roundedSquare=1/Math.pow(u**4+v**4,.25);
      // Gradually fit the perimeter to the viewport so the pen stays visible.
      const edge=1/Math.pow((cos(t)*800/W)**8+(sin(t)*800/H)**8,.125);
      const f=Math.min(1,Math.max(0,(r-145)/245));
      const distance=r*(roundedSquare+(edge-roundedSquare)*f*f*(3-2*f))+pen.offset;
      return [W/2+distance*cos(t),H/2-distance*sin(t)];
    }
    function trace(turns,pitch,width){
      const steps=Math.ceil(turns*420);
      if(!steps)return;
      const path=new Path2D();
      path.moveTo(...point());
      for(let i=0;i<steps;i++){
        pen.angle=(pen.angle+tau*turns/steps)%tau;
        pen.wave=(pen.wave+tau*turns/steps*(3+16*sound.center))%tau;
        const offset=(1.2+3*sound.center)*sound.level*sin(pen.wave);
        pen.offset+=(offset-pen.offset)*.35;
        pen.radius+=pen.direction*pitch*turns/steps;
        if(pen.radius>=390||pen.radius<=15){
          pen.radius=Math.max(15,Math.min(390,pen.radius));
          pen.direction*=-1;
          pen.passes++;
        }
        path.lineTo(...point());
      }
      if(pen.passes)line(path,width+2.5,'white');
      line(path,width);
    }
    if(!previousSheet)trace(7,6,2.2);
    return {canvas,preview:canvas,pen,advance(a,speed){
      const aged=preparePaper(a);
      const dt=Math.min(.12,Math.max(0,a.dt??1/60));
      const audioDt=Math.min(.12,Math.max(0,a.analysisDt??dt));
      const follow=(value,input,release)=>{
        const level=Math.max(0,Math.min(1,input||0));
        return value+(level-value)*(-Math.expm1(-audioDt/(level>value?.045:release)));
      };
      pen.bass=follow(pen.bass,a.bass,.24);
      pen.mid=follow(pen.mid,a.mid,.32);
      pen.high=follow(pen.high,a.treble,.16);
      const pitch=5+21*Math.max(pen.bass,.6*sound.low)+6*pen.mid+5*sound.change;
      const turns=dt*Math.min(4,Math.max(0,speed))*(.76+.65*pen.high)*Math.sqrt(175/(pen.radius+55));
      trace(turns,pitch,2.1+1.6*pen.mid+.6*pen.bass+1.6*sound.high);
      return aged||turns>0;
    }};
  }
  function dot(x,y,r,color){
    c.beginPath(); c.arc(x,y,r*Math.sqrt(weight),0,tau);
    c.fillStyle=color; c.fill();
  }
  function polygon(vertices){
    const p=new Path2D();
    for(const v of vertices)p.lineTo(...v);
    p.closePath();
    return p;
  }
  // A shuffled, jittered lattice prevents long runs of empty corners.
  let sites=[];
  function site(size){
    if(!sites.length){
      const cols=Math.ceil(W/size),rows=Math.ceil(H/size);
      for(let i=0;i<cols*rows;i++)sites.push([(i%cols+.5+jitter()*.6)*W/cols,
        (Math.floor(i/cols)+.5+jitter()*.6)*H/rows]);
    }
    return sites.splice(Math.floor(random()*sites.length),1)[0];
  }
  function subdivide(){
    let cells=[[[0,0],[W,0],[W,H],[0,H]]];
    for(let depth=0;depth<5;depth++){
      cells=cells.flatMap(points=>{
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        const angle=(Math.max(...xs)-Math.min(...xs)>Math.max(...ys)-Math.min(...ys)?0:tau/4)+jitter()*1.65;
        const projection=([x,y])=>x*cos(angle)+y*sin(angle);
        const mid=points.reduce((sum,v)=>sum+projection(v),0)/points.length;
        const halves=[[],[]];
        points.forEach((a,i)=>{
          const b=points[(i+1)%points.length],u=projection(a)-mid,v=projection(b)-mid;
          halves[+(u>0)].push(a);
          if((u>0)!==(v>0)){
            const cut=a.map((x,k)=>x+(b[k]-x)*u/(u-v));
            halves.forEach(h=>h.push(cut));
          }
        });
        return halves;
      });
    }
    return cells;
  }
  if(mode===2||mode===4){
    const mosaic=mode===2;
    const slots=[],pens=[],averages=[];
    const outlineTime=.14,eraseTime=.06;
    let available=[],motifs=[];
    const pick=list=>list.splice(Math.floor(random()*list.length),1)[0];
    if(mosaic){
      for(const vertices of subdivide()){
        const x=vertices.reduce((s,v)=>s+v[0],0)/vertices.length;
        const y=vertices.reduce((s,v)=>s+v[1],0)/vertices.length;
        slots.push({x,y,points:vertices.map(v=>[v[0]-x,v[1]-y])});
      }
    }else{
      // Pack loose sketches from large to small. Every slot can be erased
      // and reused without painting over a neighbouring sketch.
      for(let i=0;i<600;i++){
        const x=random()*W,y=random()*H;
        let r=Math.min(133, x,W-x,y,H-y);
        for(const s of slots)r=Math.min(r,Math.hypot(s.x-x,s.y-y)-s.r-4);
        if(r>48)slots.push({x,y,r});
      }
    }

    function startPen(first){
      if(!available.length)available=slots.filter(s=>!pens.some(p=>p.slot===s));
      if(!motifs.length)motifs=mosaicTiles.slice();
      const slot=pick(available);
      const tile=pick(motifs).map(d=>d?new Path2D(d):null);
      const angle=random()*tau,ca=cos(angle),sa=sin(angle);
      let vertices=slot.points;
      if(!mosaic){
        const n=[3,4,5,6,8,32][Math.floor(random()*6)],a=random()*tau;
        vertices=Array.from({length:n},(_,i)=>{
          const theta=a+i*tau/n,r=(slot.r-3)*(.96+.08*jitter());
          return [r*cos(theta),r*sin(theta)];
        });
      }
      // Work in the pen's coordinate system. Chord intersections give
      // the exact visible length of each pass, including at narrow tips.
      const points=vertices.map(([x,y])=>[ca*x+sa*y,ca*y-sa*x]);
      const ys=points.map(v=>v[1]),top=Math.min(...ys),span=Math.max(...ys)-top;
      const perimeter=points.reduce((sum,[x,y],i)=>{
        const b=points[(i+1)%points.length];
        return sum+Math.hypot(x-b[0],y-b[1]);
      },0);
      return {slot,tile,angle,points,path:polygon(points),perimeter,top,span,
        inverted:random()<.21,duration:2.2+3.2*random(),rows:[],
        progress:first ? .26+.46*random() : slot.used ? -eraseTime : 0,peak:0};
    }

    // Integrate spacing one pass at a time. A change of pitch affects the
    // next row without sliding the earlier ones across the page.
    function advanceRows(p,pitch,level){
      let start=p.rows.at(-1)?.end??outlineTime;
      while(start<p.progress){
        const gap=(70-51*pitch)*(mosaic?1:Math.min(1,p.slot.r/100));
        const leftOver=p.span*(1-start)/(1-outlineTime);
        const step=leftOver<1.4*gap?leftOver:gap;
        const end=step===leftOver?1:start+(1-outlineTime)*step/p.span;
        const y=p.top+p.span*((start+end)*.5-outlineTime)/(1-outlineTime);
        let left=Infinity,right=-Infinity;
        for(let i=0;i<p.points.length;i++){
          const [ax,ay]=p.points[i],[bx,by]=p.points[(i+1)%p.points.length];
          if((ay>y)===(by>y))continue;
          const x=ax+(bx-ax)*(y-ay)/(by-ay);
          left=Math.min(left,x);right=Math.max(right,x);
        }
        const count=Math.max(1,Math.round((right-left)/gap));
        const marks=Array.from({length:count},(_,i)=>({
          x:(left+right)*.5+(i-(count-1)*.5+.08*jitter())*gap,
          y:y+.1*jitter()*gap,tilt:.23*jitter(),width:.88+.24*random()
        }));
        const reverse=p.rows.length%2===1;
        if(reverse)marks.reverse();
        p.rows.push({start,end,marks,gap,reverse});
        start=end;
      }
      for(const row of p.rows){
        row.travel=Math.min(1,(p.progress-row.start)/(row.end-row.start))*row.marks.length;
        for(let j=0;j<row.travel;j++)row.marks[j].level??=level;
      }
    }

    function renderPen(ctx,p,level,reduced){
      const {slot,path,progress,inverted}=p;
      const outline=Math.min(1,progress/outlineTime);
      ctx.save();
      ctx.translate(slot.x,slot.y);
      ctx.rotate(p.angle);
      if(slot.used||previousSheet){
        ctx.fillStyle='white';
        // The old sketch disappears before the next outline begins.
        ctx.globalAlpha=Math.min(1,1+progress/eraseTime);
        if(mosaic)ctx.fill(path);
        else {ctx.beginPath();ctx.arc(0,0,slot.r,0,tau);ctx.fill();}
        ctx.globalAlpha=1;
      }
      if(progress<=0){ctx.restore();return;}
      if(!mosaic){
        const radius=.68+.32*(reduced?p.peak:.38*p.peak+.62*level);
        ctx.scale(radius,radius);
      }
      if(inverted){
        ctx.globalAlpha=outline;
        ctx.fillStyle='#161616';ctx.fill(path);
        ctx.globalAlpha=1;
      }
      // One perimeter, followed by one pattern. Only wet ink responds.
      if(outline<1)ctx.setLineDash([outline*p.perimeter,p.perimeter]);
      ctx.lineWidth=mosaic?4.2:3.5;
      ctx.strokeStyle='#111';ctx.stroke(path);
      ctx.clip(path);
      const ink=inverted?'white':'#111';
      for(const row of p.rows){
        for(let i=0;i<row.travel;i++){
          const m=row.marks[i];
          const force=reduced?m.level:.32*m.level+.68*level;
          const size=row.gap*(.34+.69*force);
          ctx.save();
          ctx.translate(m.x,m.y);
          ctx.rotate(m.tilt);
          const width=Math.max(1.95,size*.091)*m.width*p.weight;
          drawMosaicTile(ctx,p.tile,size,width,ink,Math.min(1,row.travel-i),row.reverse);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    for(let k=0;k<inkBandEdges.length-1;k++)pens.push(startPen(true));
    return {canvas,preview,advance(a,speed,present=true){
      preparePaper(a);
      const dt=Math.min(.12,Math.max(0,a.dt??1/60))*Math.min(4,Math.max(0,speed));
      const follow=-Math.expm1(-Math.min(.12,Math.max(0,a.analysisDt??a.dt??1/60))/.85);
      for(let k=0;k<pens.length;k++){
        let p=pens[k];
        const band=inkPatternBand(sound.bands,k);
        const fallback=k<2?a.bass:k<5?a.mid:a.treble;
        const peak=a.spectrum?.length?band.level:Math.min(1,Math.max(0,fallback||0));
        // FFT peaks are already compressed. Preserve sustained amplitude
        // and accent small attacks relative to this register's recent level.
        const mean=averages[k]??peak;
        averages[k]=mean+follow*(peak-mean);
        const attack=a.reducedMotion?0:1.85*(peak-averages[k]);
        const base=.65*peak+.35*Math.sqrt(peak);
        const level=peak>.015 ? base+Math.max(-.68*base,Math.min(.72*(1-base),attack)) : 0;
        const width=a.presetParams?.model&524288?1+level*(.22+1.5*band.pitch):1;
        p.peak=Math.max(p.peak,level);
        p.level=level;
        p.weight=width;
        if(level)p.progress+=dt/p.duration;
        if(p.progress>=1){
          const remaining=(p.progress-1)*p.duration;
          p.progress=1;
          advanceRows(p,band.pitch,level);
          renderPen(dry,p,level,a.reducedMotion);
          p.slot.used=true;
          p=pens[k]=startPen(false);
          p.progress+=remaining/p.duration;
          p.level=p.peak=level;
          p.weight=width;
        }
        advanceRows(p,band.pitch,level);
      }
      if(present){
        live.drawImage(canvas,0,0,W,H);
        for(const p of pens)renderPen(live,p,p.level,a.reducedMotion);
      }
      return true;
    }};
  }
  const strings=mode===0||mode===1||mode===6;
  let inkBalance=0;
  const selectBrush=mode===3?createInkBrushSelector():null;
  let brush=1;
  // Independent envelopes for pressure, spacing and pen travel.
  let pressure=0,density=0,glide=0;
  let turn=random()*tau,phase=0,energy=0,attack=0,high=0;
  // One continuous trajectory. A beat prints the current pose without
  // changing the curve, its orientation or the direction of travel.
  let travel=0;
  function ribbonStroke(progress,freeze){
    const length=Math.hypot(W,H)*.8;
    const x=W*(.5+.26*sin(.61*travel+turn));
    const y=H*(.5+.28*sin(.83*travel));
    const angle=turn+.33*travel+.39*sin(.74*travel);
    const bend=length*(.32+.055*sin(.91*travel));
    const t=.5+.48*sin(1.21*travel);
    const path=new Path2D();
    const amplitude=17*(energy+.8*attack);
    for(let j=0;j<=192;j++){
      const u=j/192,second=u>.5,v=u*2-(second?1:0),z=1-v;
      const cubic=(a,b,d,e)=>a*z*z*z+3*b*z*z*v+3*d*z*v*v+e*v*v*v;
      const px=second?cubic(0,.4,.25,1):cubic(-1,-.35,-.4,0);
      const py=second?cubic(t-.5,3*t-2.6,1.8-t,-t):cubic(t-.5,-1-t,1.6-t,t-.5);
      const wave=vibration(u,amplitude);
      path.lineTo(length*px,bend*py+wave);
    }
    c.save();c.translate(x,y);c.rotate(angle);
    const weight=1.8+energy*1.6+attack*1.5;
    line(path,weight+6,'white');
    line(path,weight);
    if(!freeze){
      c.setLineDash([length*.12,length*4]);
      c.lineDashOffset=-progress*length*2.5;
      line(path,weight+2+attack*3);
    }
    c.restore();
  }
  // Each new contour owns a fixed set of control points. Only the live
  // contour samples the oscillators. The next beat rasterizes it once.
  function* contours(){
    const cable=mode===6;
    const [x,y]=site(cable?400:330);
    turn+=2.4+jitter()*.8;
    const length=cable?Math.hypot(W,H)*.74:250+random()*210;
    const bend=length*(.32+.2*energy);
    const count=cable?1:26;
    const reverse=random()<.5,curl=jitter()*1.7,sign=random()<.5?1:-1;
    const depth=random(),offset=random()*tau;
    const pale=cable&&random()<.19;
    let previous;
    for(let i=0;i<count;i++){
      const t=reverse?1-i/(count-1):i/(count-1);
      const points=[];
      const samples=cable?192:96;
      for(let j=0;j<=samples;j++){
        const u=j/samples;
        if(cable){
          points.push([length*(2*u-1)+sin(u*12+offset)*120,
            180*sin(u*7+offset)+60*sin(u*16+offset)]);
          continue;
        }
        const v=u,z=1-v;
        const cubic=(a,b,d,e)=>a*z*z*z+3*b*z*z*v+3*d*z*v*v+e*v*v*v;
        points.push([length*cubic(-.65,-.43,.36,.65),
          bend*cubic(0,2.8*t-1.5+curl,2.8*t-.5-curl,0)]);
      }
      yield (progress,freeze)=>{
        const path=new Path2D();
        const amplitude=(cable?32:9)*(energy+.8*attack);
        for(let j=0;j<=samples;j++){
          const u=j/samples,[px,py]=points[j];
          const wave=vibration(u,amplitude);
          path.lineTo(px,py+wave);
        }
        c.save();c.translate(x,y);c.rotate(turn);c.scale(1,sign);
        // The active string is visible end to end, with a travelling accent.
        const weight=(2.6+sin(t*8)*.7)+energy*1.6+attack*1.5;
        if(cable){
          const w=3+depth**3*15+4*energy+6*sound.low;
          c.translate(w*.4,w*.7);line(path,w*1.4,'#aaa69e');
          c.translate(-w*.4,-w*.7);line(path,w+2,'white');
          line(path,w,pale?'#dddcd9':'#141416');
          c.translate(-w*.08,-w*.15);line(path,w*.48,pale?'white':'#454443');
          c.translate(-w*.06,-w*.1);line(path,w*.12,'#93908a');
        }else{
          if(previous){
            const strip=new Path2D(previous.path);
            strip.closePath();
            const next=new Path2D(path);next.closePath();strip.addPath(next);
            c.fillStyle='white';c.fill(strip,'evenodd');
            line(previous.path,previous.weight);
          }
          line(path,weight+3,'white');
          line(path,weight);
          if(!freeze){
            c.setLineDash([length*.12,length*4]);
            c.lineDashOffset=-progress*length*1.5;
            line(path,weight+2+attack*3);
          }
        }
        c.restore();
        if(freeze)previous={path,weight};
      };
    }
  }
  // Independent pens share the dry sheet. A new accent starts another
  // spiral without advancing, relocating or restarting the others.
  const frames=[];
  let beatAge=Infinity,previousBass=0,previousBeat=0,beatImpulse=0;
  function startFrame(primary){
    const [x,y]=primary?[W/2,H/2]:site(245);
    const radius=primary?262:110+random()*78+45*pressure;
    const angle=tau/8+(primary?0:jitter()*.85);
    const inverted=!primary&&random()<.18;
    const frame={x,y,radius,angle,inverted,primary,direction:random()<.5?-1:1,
      progress:0,turnSum:0,duration:0,outer:true,pace:primary?1:.85+.38*random()};
    frames.push(frame);
    return frame;
  }
  function drawFrame(f,progress){
    c.save();c.translate(f.x,f.y);c.rotate(f.angle);
    const p=new Path2D(),r=f.radius;
    p.moveTo(r,0);
    for(let j=0;j<4;j++){
      const t=Math.min(1,Math.max(0,progress*4-j));
      const a=tau*j/4,b=a+tau/4;
      p.lineTo(r*((1-t)*cos(a)+t*cos(b)),r*((1-t)*sin(a)+t*sin(b)));
      if(t<1)break;
    }
    if(f.outer){
      const paper=polygon([[r,0],[0,r],[-r,0],[0,-r]]);
      c.save();
      if(progress<1){
        c.beginPath();c.moveTo(0,0);c.arc(0,0,r+5,0,tau*progress);c.closePath();c.clip();
      }
      c.fillStyle=f.inverted?'#171717':'white';c.fill(paper);
      c.restore();
      line(p,4.7,'white');
    }
    const width=f.outer?2.85:Math.min(1.1+1.35*pressure+.42*beatImpulse,.86+r*.046);
    line(p,width,f.inverted?'white':'#101010');
    c.restore();
  }
  function finishFrameTurn(f,gap){
    // Place each corner exactly on the preceding side.
    f.angle+=f.direction*Math.atan2(gap,1-gap);
    f.radius*=Math.hypot(1-gap,gap);
    f.outer=false;
    f.progress=f.turnSum=f.duration=0;
  }
  function advanceFrames(a,dt,realDt,hit,onset,present){
    const bass=Math.max(a.bass||0,sound.low);
    const rise=bass-previousBass;
    const accent=(onset>=.52&&previousBeat<.52)||(hit&&bass>.52&&rise>.08)||rise>.38;
    previousBass=bass;previousBeat=onset;
    beatAge+=realDt;
    beatImpulse*=Math.exp(-realDt/.19);
    if(!started){
      const first=startFrame(true);
      if(!previousSheet)for(let j=0;j<6;j++){
        drawFrame(first,1);finishFrameTurn(first,.067);
      }
      started=true;
    }
    if(accent&&beatAge>=.22){
      beatAge=0;beatImpulse=1;
      if(frames.length<6)startFrame(false);
    }
    const pitch=sound.center*sound.level;
    const turn=.028+.093*density+.046*pitch+.035*pressure+.115*beatImpulse;
    const pace=.9+3.2*energy+5.1*glide+3.4*density+9*beatImpulse;
    for(let i=frames.length-1;i>=0;i--){
      const f=frames[i];
      let distance=dt*pace*f.pace;
      while(distance>0){
        const step=Math.min(1-f.progress,distance);
        f.progress+=step;distance-=step;
        f.turnSum+=turn*step;f.duration+=step;
        if(f.progress<1)break;
        drawFrame(f,1);
        finishFrameTurn(f,f.turnSum/f.duration);
        if(f.radius<10){
          frames.splice(i,1);
          break;
        }
      }
    }
    if(!frames.length){
      // No beat, no random jump. Resume from a centred, gently tilted sheet.
      const f=startFrame(true);
      f.angle+=.21*sin(phase*.1);
    }
    if(present){
      c=live;c.drawImage(canvas,0,0,W,H);
      for(const f of frames)if(f.progress>0)drawFrame(f,f.progress);
      c=dry;
    }
    return true;
  }
  function* gesture(power){
    if(mode===1){while(true)yield ribbonStroke;}
    if(strings){yield* contours();return;}
    if(mode===3){
      const [x,y]=site(400), angle=random()*tau;
      const span=Math.hypot(W,H)*.65, phase=random()*tau;
      const size=14+random()**2*(90+power*170);
      // Estimate coverage from painted area without reading pixels back from the GPU.
      const white=started&&random()<Math.min(.95,Math.max(.05,.42+inkBalance*1.5));
      const pigment=white?'white':'black';
      const point=t=>[span*(2*t-1)+sin(t*12+phase)*120,
        180*sin(t*7+phase)+60*sin(t*16+phase)];
      const count=Math.ceil(span/5);
      let b=point(0),bristlePhase=0,untilStamp=0,lastBrush=-1;
      const contrast=white?'#171719':'white';
      for(let i=0;i<count;i++){
        const t=i/count,a=b;
        b=point((i+1)/count);
        bristlePhase+=.08+.55*sound.center;
        b[1]+=sin(bristlePhase)*sound.level*(3+10*sound.center);
        const px=x+a[0]*cos(angle)-a[1]*sin(angle);
        const py=y+a[0]*sin(angle)+a[1]*cos(angle);
        if(px<0||py<0||px>W||py>H)continue;
        const w=size*(.55+energy*.6+attack*.45+.65*sound.low)*(.08+.92*sin(Math.PI*t)**.7)*(.68+.3*sin(13*t+phase));
        c.save();c.translate(x,y);c.rotate(angle);
        c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
        const d=Math.hypot(b[1]-a[1],b[0]-a[0]);
        const breadth=Math.min(104,Math.max(16,w*.85+10*energy));
        const coverage=[1,.82,.38,.31,.32,.28,.19][brush];
        inkBalance=inkBalance*.998+(white?-1:1)*coverage*breadth*d/(W*H);
        function strand(y,width,color){
          const p=new Path2D();p.moveTo(0,y);p.lineTo(d+.5,y);line(p,width,color);
        }
        // Space repeated marks by distance travelled, independent of fps.
        if(lastBrush!==brush){untilStamp=0;lastBrush=brush;}
        function stamp(spacing,draw){
          while(untilStamp<d){
            draw(untilStamp);
            untilStamp+=spacing;
          }
          untilStamp-=d;
        }
        if(brush===0){
          // Sub-bass: a loaded flat brush with a fine split in the ink.
          const width=Math.max(9,w*1.05);
          c.lineCap='butt';
          strand(-width*.5,1.6,contrast);
          strand(width*.5,1.6,contrast);
          strand(0,width,pigment);
          strand(-width*.19,width*.042,contrast);
          strand(width*.32,1.1,contrast);
        }else if(brush===1){
          // Bass: the original irregular dry bristles.
          if(white){
            strand(-w*.4,1.8,'#282828');
            strand(w*.4,1.3,'#282828');
          }
          strand(0,w*.69,pigment);
          for(let k=-18;k<=18;k++){
            if(random()<.18)continue;
            strand(w*(k+jitter())/32,.4+random()*w*.035,pigment);
          }
          for(let k=0;k<2+high*5+sound.high*8;k++)dot(random()*d,jitter()*(w+65+150*sound.center),.35+random()**6*(4+5*sound.change),pigment);
        }else if(brush===2){
          // Low mids: a comb of parallel nibs.
          const n=3+Math.round(2*energy);
          for(let j=-n;j<=n;j++){
            const y=j*breadth/(2*n);
            const width=Math.max(1.3,breadth/(5*n))*(j===0?1.6:1);
            if(white)strand(y,width+1.6,contrast);
            strand(y,width,pigment);
          }
        }else if(brush===3){
          // Mids: two rows of tapered barbs growing from a spine.
          strand(0,2.6+2*energy,pigment);
          stamp(5+.09*breadth,u=>{
            for(const sign of [-1,1]){
              const reach=breadth*(.45+jitter()*.13);
              const p=polygon([[u,0],[u-reach*.58,sign*reach],[u+3+4*energy,0]]);
              c.fillStyle=pigment;c.fill(p);
            }
          });
        }else if(brush===4){
          // Upper mids: open diamonds with a contrasting centre.
          const r=5+breadth*.18;
          stamp(1.8*r,u=>{
            const p=polygon([[u-r,0],[u,-1.45*r],[u+r,0],[u,1.45*r]]);
            c.fillStyle=contrast;c.fill(p);
            line(p,1.8+2*energy,pigment);
            dot(u,0,r*.3,pigment);
          });
        }else if(brush===5){
          // Presence: a dotted double line and hollow ink beads.
          const r=3+breadth*.13;
          stamp(2.35*r,u=>{
            dot(u,0,r,pigment);
            dot(u,0,r*.55,contrast);
            for(const sign of [-1,1])dot(u,sign*r*1.65,r*.19,pigment);
          });
        }else{
          // Treble: fine mist, with larger drops on attacks.
          for(let k=0;k<5+sound.high*12;k++){
            const offset=jitter()*random()*(breadth+110);
            dot(random()*d,offset,.5+random()**5*(2+6*attack),pigment);
          }
          stamp(8,u=>dot(u,jitter()*breadth*.2,1.4+3*attack,pigment));
        }
        c.restore();
        yield;
      }
    }
  }
  let active,stroke,elapsed=0,credit=0,started=false,lastOnset=0;
  function next(){
    do{
      active??=gesture(energy);
      const part=active.next();
      if(part.done)active=null;
      else {stroke=part.value;return;}
    }while(true);
  }
  function commit(){
    c=dry;
    stroke?.(1,true);
    next();
  }
  return {canvas,preview:mode===3?canvas:preview,advance(a,speed,present=true){
    preparePaper(a);
    if(selectBrush)brush=selectBrush(sound.bands);
    const dt=Math.min(.12,Math.max(0,a.dt??1/60));
    const realDt=Math.min(.12,Math.max(0,a.analysisDt??dt));
    const rate=Math.max(0,Math.min(4,speed));
    const rhythm=a.rhythm??{};
    const target=Math.max(.58*sound.level,Math.min(1,(a.bass||0)*.8+(a.mid||0)*.6+(a.treble||0)*.4));
    const onset=rhythm.onset??Math.max(0,target-energy);
    const hit=(onset>.22&&lastOnset<=.22)||Object.values(a.groups??{}).some(g=>g.enabled&&g.hit&&g.low<250);
    lastOnset=onset;
    attack=Math.max(onset,attack*Math.exp(-realDt/.15));
    energy+=(target-energy)*(-Math.expm1(-realDt/(target>energy?.055:.38)));
    high+=((a.treble||0)-high)*(-Math.expm1(-realDt/.07));
    phase+=dt*rate*(7+energy*16+attack*9);
    if(mode===5){
      const follow=(value,input,rise,fall)=>{
        const level=Math.min(1,Math.max(0,input||0));
        return value+(level-value)*(-Math.expm1(-realDt/(level>value?rise:fall)));
      };
      pressure=follow(pressure,Math.max((a.bass||0)*1.55,sound.low),.035,.22);
      density=follow(density,(a.mid||0)*1.8,.11,.38);
      glide=follow(glide,Math.max((a.treble||0)*2.3,sound.high*.78),.035,.24);
      return advanceFrames(a,dt*rate,realDt,hit,onset,present);
    }
    if(!started){
      next();
      if(!previousSheet){
        const initial={0:30,1:35,3:68,6:5}[mode];
        for(let i=0;i<initial;i++){
          if(mode===1)travel=(i-initial)*.036;
          commit();
        }
        travel=0;
      }
      started=true;
    }
    if(mode===1)travel+=dt*rate*(.065+.085*energy+.045*attack);
    const locked=rhythm.confidence>.4&&rhythm.bpm>0;
    const period=locked?60/rhythm.bpm:.82;
    if(strings){
      elapsed+=realDt;
      // Re-anchor to attacks. Coast on the shared beat period if a hit is missed.
      const accent=hit&&elapsed>=(locked?.7*period:.24);
      if(accent||elapsed>=period+(locked?.055:0)){
        commit();
        elapsed=accent?0:elapsed-period;
      }
    }else{
      const strokesPerSecond=85+energy*155+attack*240;
      credit+=dt*rate*strokesPerSecond;
      while(credit>=1){commit();credit--;}
    }
    if(present&&mode!==3){
      c=live;
      c.drawImage(canvas,0,0,W,H);
      stroke?.(strings?Math.min(1,elapsed/period):credit,false);
      c=dry;
    }
    return true;
  }};
}
