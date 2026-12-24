// Peak per logarithmic band keeps a narrow sweep visible even when the
// average energy of its entire frequency range is almost zero.
function createInkSpectrum(){
  const peaks=new Float32Array(32),bands=new Float32Array(32);
  const sound={bands,peaks,level:0,center:0,low:0,high:0,change:0};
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

// One period of a continuous brush movement. X is distance along the
// paper, Y is displacement across it. A loop can double back on itself.
// Each movement ends where the following one starts, including the dots.
const inkGestures=(()=>{
  const gestures=[];
  const wave=t=>Math.sin(2*Math.PI*t),arc=t=>Math.sin(Math.PI*t);
  const add=(points,dotted=false)=>gestures.push({points,dotted});
  const curve=(y,x=t=>t,dotted=false)=>add(Array.from({length:37},(_,i)=>{
    const t=i/36;
    return [x(t),y(t)];
  }),dotted);
  const corners=(...points)=>add([[0,0],...points,[1,0]]);

  // Rolling hills, shell ridges, ripples, plumes and curling waves.
  curve(wave);
  curve(t=>arc(t));
  curve(t=>Math.abs(wave(t)));
  curve(t=>wave(t)*(.65+.35*wave(3*t)));
  curve(t=>arc(t)*(.52+.48*arc(t*5)));
  curve(t=>wave(t)*arc(t));
  curve(t=>.72*wave(t)+.28*wave(3*t));
  curve(t=>wave(t+.09*wave(t)));
  curve(t=>arc(t)*(1-1.8*wave(t)**2));
  curve(t=>wave(t)*(.6+.4*Math.cos(4*Math.PI*t)));
  // Cursive loops, figure eights, seed pods, tendrils and bent reeds.
  curve(t=>arc(t)**2,t=>t+.31*wave(t));
  curve(wave,t=>t-.29*wave(2*t));
  curve(t=>wave(t*2),t=>t+.24*wave(t));
  curve(t=>wave(t),t=>t+.28*wave(t));
  curve(t=>arc(t)*wave(t*2),t=>t-.18*wave(t));
  curve(t=>arc(t)**2,t=>t-.27*wave(2*t));
  curve(t=>wave(t)*arc(t),t=>t+.36*wave(t));
  curve(t=>arc(t)*wave(t*3),t=>t+.17*wave(t*2));
  curve(t=>arc(t)*(.32+.68*wave(t*2)),t=>t+.14*wave(t*2));
  curve(t=>arc(t)*wave(2*t),t=>t+.31*wave(t));
  // Angular movements. Corners stay sharp even at a low frame rate.
  corners([.25,1],[.75,-1]);
  corners([.5,1]);
  corners([.25,1],[.5,0],[.75,.55]);
  corners([.34,1],[.5,-.5],[.66,1]);
  corners([.16,.85],[.35,-.32],[.48,.3],[.72,-1]);
  corners([.5,1],[.9,0],[.5,-1],[.1,0]);
  corners([.5,1],[.32,0],[.8,-1],[.62,0]);
  corners([.2,0],[.35,1],[.65,1],[.8,0]);
  corners([.33,0],[.33,1],[.66,1],[.66,0]);
  corners([.25,0],[.25,-.8],[.75,-.8],[.75,.8],[.5,.8],[.5,0]);
  corners([.17,1],[.5,1],[.5,-1],[.83,-1]);
  corners([.2,0],[.2,1],[.4,1],[.4,0],[.6,0],[.6,-1],[.8,-1],[.8,0]);
  corners([.7,1],[.3,1],[.7,-1],[.3,-1]);
  corners([.5,.85],[.5,-.85],[.14,-.85],[.86,.85],[.86,0]);
  corners([.2,0],[.6,1],[.84,.6],[.4,-1],[.16,-.6],[.54,0]);
  corners([.3,.8],[.53,.8],[.8,0],[.53,-.8],[.3,-.8],[0,0]);
  corners([.4,0],[.4,.85],[.16,.85],[.16,-.85],[.85,-.85],[.85,.85],[.63,.85],[.63,0]);
  corners([.1,0],[.36,1],[.64,-1],[.9,0]);
  corners([.12,0],[.44,1],[.44,.3],[.73,-.85],[.73,0]);
  corners([.3,.8],[.45,.25],[.68,.76],[.83,-.9]);
  // Serrated leaves, soft scallops, tangled coils and long hatching.
  curve(t=>arc(t)*(.8+.2*wave(6*t)));
  curve(t=>.5*wave(t)+.5*wave(t*2),t=>t-.19*wave(t));
  curve(t=>arc(t)*wave(4*t),t=>t-.12*wave(4*t));
  curve(t=>wave(t)*Math.abs(wave(t)));
  curve(t=>wave(t)*.64+wave(4*t)*.24,t=>t+.11*wave(t*3));
  curve(t=>arc(t)**4,t=>t+.07*arc(t));
  curve(t=>wave(t)*.22);
  curve(t=>.12*wave(t*2)+.24*arc(t));
  curve(t=>.75*arc(t)*wave(t*2.5),t=>t+.2*wave(3*t));
  // A raised nib follows the same trajectory, touching down at intervals.
  curve(wave,t=>t,true);
  curve(t=>.06*wave(t),t=>t,true);
  curve(t=>arc(t)**2,t=>t+.31*wave(t),true);
  curve(t=>arc(t)*wave(t*3),t=>t+.14*wave(t),true);
  curve(t=>Math.abs(wave(t)),t=>t,true);
  curve(t=>wave(t*2),t=>t+.18*wave(t),true);
  curve(t=>1-Math.abs(2*t-1),t=>t,true);
  curve(t=>wave(t)*arc(t),t=>t-.17*wave(2*t),true);
  return gestures;
})();

// Join several periods into a single pass. The guide is fixed, but the
// height of every new point will be sampled when the brush reaches it.
function inkPass(gesture,from,to,y,gap,random){
  const turns=Math.max(1,Math.round(Math.abs(to-from)/gap));
  const step=(to-from)/turns,points=[];
  const phase=random()*Math.PI*2;
  for(let j=0;j<turns;j++){
    const height=gap*(.44+.1*random());
    for(let i=j?1:0;i<gesture.points.length;i++){
      const [x,h]=gesture.points[i],u=j+x;
      const drift=.07*gap*Math.sin(phase+u*1.76)+.48*Math.sin(phase+u*17);
      points.push([from+step*u,y+drift,height*h]);
    }
  }
  return points;
}

// Arc length keeps the tip moving through corners and loops. Only the
// newly travelled section gets rasterized. Keep the actual end point to
// join the next sample, even when pressure changes halfway along a line.
function inkRun(points,start,end){
  const distance=[0];
  for(let i=1;i<points.length;i++){
    const [x,y,h]=points[i],[px,py,ph]=points[i-1];
    distance.push(distance[i-1]+Math.hypot(x-px,y-py+.75*(h-ph)));
  }
  return {points,distance,start,end,index:1,tip:points[0],travel:0,dash:0};
}

// Advance once. All bristles of a brush follow the same new piece of line.
function inkSegment(run,progress,height){
  const {points,distance}=run;
  const target=Math.min(1,(progress-run.start)/(run.end-run.start))*distance.at(-1);
  if(target<=run.travel)return null;
  const segment=[run.tip];
  while(run.index<points.length){
    const i=run.index,reach=distance[i];
    const t=reach<=target?1:(target-distance[i-1])/(reach-distance[i-1]);
    const [x,y,h]=points[i-1],[nx,ny,nh]=points[i];
    run.tip=[x+t*(nx-x),y+t*(ny-y)+height*(h+t*(nh-h))];
    if(points[i][3])run.tip[3]=true;
    if(points[i][4]!=null)run.tip[4]=points[i][4];
    segment.push(run.tip);
    if(t<1)break;
    run.index++;
    if(reach===target)break;
  }
  run.travel=target;
  return segment;
}

function inkLine(ctx,segment,width,offset=0){
  ctx.lineWidth=width;
  ctx.beginPath();
  ctx.moveTo(segment[0][0],segment[0][1]+offset);
  for(let i=1;i<segment.length;i++){
    const [x,y,,lift]=segment[i];
    if(lift)ctx.moveTo(x,y+offset);
    else ctx.lineTo(x,y+offset);
  }
  ctx.stroke();
}

function inkAdvanceDash(run,segment){
  for(let i=1;i<segment.length;i++){
    const a=segment[i-1],b=segment[i];
    run.dash+=Math.hypot(b[0]-a[0],b[1]-a[1]);
  }
}

function inkDots(ctx,run,segment,width){
  ctx.setLineDash([.16,run.spacing]);
  ctx.lineDashOffset=run.dash;
  inkLine(ctx,segment,width);
  inkAdvanceDash(run,segment);
  ctx.setLineDash([]);
}

function traceInk(ctx,run,progress,height,width,dotted){
  const segment=inkSegment(run,progress,height);
  if(!segment)return;
  if(dotted)inkDots(ctx,run,segment,width);
  else inkLine(ctx,segment,width);
}

// Each group contributes one technique per round. Keep dark areas, delicate
// lines and open paper in circulation, even on the smallest sheet.
const inkTechniques=[
  [
    {id:'solid',nib:'broad',shape:'wash',gap:13,width:21},
    {id:'linocut',nib:'hard',shape:'reed',gap:15,width:2.7,negative:true},
    {id:'nightGarden',nib:'quill',shape:'loops',gap:33,width:2.8,negative:true},
    {id:'starlight',nib:'ink',shape:'curve',gap:12,width:3.6,negative:true,dots:7}
  ],[
    {id:'silverpoint',nib:'needle',gap:4.1,width:.85,alpha:.78,angle:0},
    {id:'pencilGrade',nib:'hb',gap:4.8,width:1.45,gradient:true,angle:.78},
    {id:'graphiteMesh',nib:'needle',gap:7,width:1.12,cross:1.57,alpha:.8},
    {id:'topography',nib:'hb',shape:'curve',gap:5.2,width:1.3,alpha:.85}
  ],[
    {id:'etching',nib:'ink',gap:9,width:2.25,angle:-.76},
    {id:'linen',nib:'hard',gap:12,width:1.95,cross:1.12},
    {id:'woodcut',nib:'marker',shape:'reed',gap:10,width:4.9},
    {id:'fan',nib:'quill',shape:'fan',gap:9,width:1.7}
  ],[
    {id:'poppySeeds',nib:'hard',gap:7,width:3.3,dots:8},
    {id:'pearlStrings',nib:'ink',shape:'curve',gap:15,width:5.9,dots:10},
    {id:'halftone',nib:'hb',gap:9,width:5.4,dots:10,gradient:true,angle:0},
    {id:'constellation',nib:'ink',shape:'gesture',gap:30,width:3.8,dots:7}
  ],[
    {id:'willowCharcoal',nib:'charcoal',shape:'reed',gap:13,width:9},
    {id:'dryFlat',nib:'dry',gap:20,width:16},
    {id:'broom',nib:'frayed',shape:'curve',gap:27,width:19},
    {id:'splitNib',nib:'fork',shape:'gesture',gap:36,width:7}
  ],[
    {id:'copperplate',nib:'script',shape:'gesture',gap:43,width:4},
    {id:'brushScript',nib:'quill',shape:'loops',gap:39,width:6},
    {id:'brokenRibbon',nib:'ink',shape:'gesture',gap:35,width:4,partial:true},
    {id:'inkSwells',nib:'script',shape:'curve',gap:24,width:8,gradient:true}
  ],[
    {id:'scrawl',nib:'hb',shape:'scrawl',gap:16,width:1.85},
    {id:'vine',nib:'soft6b',shape:'vine',gap:37,width:2.7},
    {id:'coil',nib:'soft',shape:'loops',gap:23,width:2.1},
    {id:'pleats',nib:'marker',shape:'pleat',gap:18,width:2.4}
  ]
];
// These marks need their own tool for the whole pass. A white scratch and
// the rotary brush lay down a dark ground, one broad stroke at a time.
const inkStudio=[
  [
    {id:'whiteScratches',nib:'needle',shape:'scratch',gap:3.55,width:2.12,negative:true},
    {id:'blackScratches',nib:'needle',shape:'scratch',gap:3.6,width:2.04},
    {id:'fractal',nib:'ink',shape:'koch',gap:24,width:1.8},
    {id:'laser',nib:'laser',shape:'etch',gap:6.3,width:1.25,angle:0}
  ],[
    {id:'stars',nib:'ink',shape:'star',gap:39,width:2.15},
    {id:'polisher',nib:'foam',shape:'orbit',gap:44,width:2.9,negative:true},
    {id:'spray',nib:'spray',shape:'curve',gap:31,width:16},
    {id:'chisel',nib:'chisel',shape:'pleat',gap:27,width:11}
  ],[
    {id:'hydromarker',nib:'water',shape:'curve',gap:17,width:16},
    {id:'crayon',nib:'wax',shape:'scrawl',gap:26,width:7.3},
    {id:'coal',nib:'coal',shape:'reed',gap:23,width:16},
    {id:'subdivisions',nib:'hb',shape:'subdivide',angle:0}
  ]
];
const inkBlur={id:'blurStroke',nib:'drag',shape:'smear',gap:27,width:23};
for(const family of inkStudio)inkTechniques.push(family);

// Each field gives a preferred hatching direction and a local density.
// Evaluate it in paper coordinates, independent of the alternating pass
// direction. A form only appears as the individual cuts accumulate.
const inkFields=['petals','dunes','whorl','facets','contours','spheres'];
function inkField(kind,x,y){
  const a=Math.atan2(y,x),r=Math.hypot(x,y);
  const {sin,cos,abs}=Math;
  switch(kind){
    case 'petals':{
      const wave=6*a+2.6*r;
      return [a+.57*sin(wave),.5+.5*cos(15*r-2.5*cos(wave))];
    }
    case 'dunes':{
      const ridge=2.9*x+1.55*y;
      return [Math.atan(.67*cos(ridge)),.5+.5*cos(13*y-3*sin(ridge))];
    }
    case 'whorl':
      return [a+1.23,.5+.5*cos(3*a-18*r)];
    case 'facets':{
      const u=x*1.7,v=y*1.7,dx=u-Math.round(u),dy=v-Math.round(v);
      return [dx*dy<0 ? .79 : -.79,.5+.5*cos(8*(abs(dx)+abs(dy)))];
    }
    case 'contours':{
      const f=sin(3.7*x)+cos(3*y)+.53*sin(4*x+3*y);
      const d=.53*cos(4*x+3*y);
      return [Math.atan2(3.7*cos(3.7*x)+4*d,3*sin(3*y)-3*d),.5+.5*cos(5*f)];
    }
    case 'spheres':{
      const u=x-1.42*Math.round(x/1.42),v=y-1.42*Math.round(y/1.42);
      const z=Math.sqrt(Math.max(0,.43-u*u-v*v));
      return [Math.atan2(v,u)+1.57,z?Math.min(1,.63+.61*u+.62*v-.33*z):.02];
    }
  }
}

function inkScratches(field,from,to,y,gap,level,random){
  const n=Math.max(1,Math.round(Math.abs(to-from)/(gap*1.17)));
  const step=(to-from)/n,points=[];
  for(let i=0;i<n;i++){
    const x=from+(i+.5+.53*(random()-.5))*step;
    const cy=y+gap*.65*(random()-.5);
    const [angle,tone]=inkField(field.kind,(x-field.x)/field.scale,(cy-field.y)/field.scale);
    // Go back over shadows, lifting between cuts. Highlights retain a few
    // short, near-transparent marks that show the direction of the hand.
    const repeats=1+Math.floor(tone*tone*2.3+random());
    for(let j=0;j<repeats;j++){
      const a=angle+.36*(random()-.5)+(j===2 ? .83 : 0);
      const reach=gap*(.38+.71*tone)*(.69+.62*level)*(.8+.48*random());
      const dx=reach*Math.cos(a),dy=reach*Math.sin(a);
      const px=x+j*.28*gap*(random()-.5),py=cy+j*.31*gap*(random()-.5);
      const grade=Math.min(4,Math.floor(tone*4.3+random()*.68));
      const sign=j%2?-1:1;
      points.push([px-dx*sign,py-dy*sign,0,true],
        [px,py+.52*(random()-.5),0,false,grade],[px+dx*sign,py+dy*sign,0,false,grade]);
    }
  }
  return points;
}

// Batch the newly travelled pieces by pencil grade. Keep the tip's grade
// across frames so fast and slow strokes reveal the same tonal structure.
function inkScratchLines(ctx,segment,width,load,hardness){
  const cuts=[[],[],[],[],[]];
  for(let i=1;i<segment.length;i++){
    const tip=segment[i];
    if(tip[3])continue;
    const group=cuts[tip[4]];
    const [x,y]=segment[i-1];
    if(group.at(-1)!==segment[i-1])group.push([x,y,0,true]);
    group.push(tip);
  }
  ctx.lineCap='round';
  cuts.forEach((path,grade)=>{
    if(!path.length)return;
    ctx.globalAlpha=load*(.1+.225*grade);
    inkLine(ctx,path,width*(.6+.17*grade+.36*(1-hardness)));
  });
}

// A lifted tip still travels to the next mark. The fourth coordinate
// distinguishes these short moves from the lines that actually carry ink.
function inkMarks(shape,from,to,y,gap,level,random){
  const span=to-from;
  const count=Math.max(1,Math.round(Math.abs(span)/(gap*1.16)));
  const step=span/count,points=[];
  for(let j=0;j<count;j++){
    const cx=from+step*(j+.5+.19*(random()-.5));
    const cy=y+gap*(random()-.5)*.22;
    const rays=[4,5,5,6,7,8][Math.floor(6*random())];
    const crossed=rays%2&&random()<.62;
    const angle=-Math.PI/2+(random()-.5)*1.3;
    const radius=Math.min(gap,Math.abs(step))*(.3+.2*level)*(.8+.34*random());
    const inner=.24+.32*random();
    const first=points.length,n=crossed?rays:rays*2;
    for(let i=0;i<n;i++){
      const a=angle+Math.PI*2*i*(crossed?2:1)/n+.095*(random()-.5);
      const r=radius*(!crossed&&i%2?inner:1)*(.88+.24*random());
      points.push([cx+r*Math.cos(a),cy+r*Math.sin(a),0,i===0]);
    }
    points.push([points[first][0]+.44*random(),points[first][1],0]);
  }
  return points;
}

// Koch line. Each third is recursively replaced by four connected edges.
function inkFractal(from,to,y,gap,random){
  const parts=Math.max(1,Math.ceil(Math.abs(to-from)/(gap*1.96)));
  const span=(to-from)/parts;
  y+=Math.abs(span)*Math.sqrt(3)/12;
  const points=[[from,y,0]];
  function edge(x,y,dx,dy,depth){
    if(!depth){points.push([x+dx,y+dy,0]);return;}
    const a=dx/3,b=dy/3,h=Math.sign(span)*Math.sqrt(3)/2;
    edge(x,y,a,b,depth-1);
    edge(x+a,y+b,a/2+b*h,b/2-a*h,depth-1);
    edge(x+dx/2+b*h,y+dy/2-a*h,a/2-b*h,b/2+a*h,depth-1);
    edge(x+2*a,y+2*b,a,b,depth-1);
  }
  for(let i=0;i<parts;i++)edge(from+i*span,y,span,0,Math.abs(span)>38?3:2);
  for(let i=1;i<points.length-1;i++)points[i][1]+=.55*(random()-.5);
  return points;
}

const inkRenewals=['rubber','stump','drag','whiteBrush','overpaint','repair','invert','ghost'];

// The guide defines the gesture, not a bitmap. Each row gets hand pressure,
// spacing and drift at the time the nib reaches it.
function inkGuide(style,gesture,from,to,y,gap,v,random,level=.5){
  if(style.shape==='scratch')return inkScratches(style.field,from,to,y,gap,level,random);
  if(style.shape==='star')return inkMarks(style.shape,from,to,y,gap,level,random);
  if(style.shape==='koch')return inkFractal(from,to,y,gap,random);
  if(style.shape==='gesture')return inkPass(gesture,from,to,y,gap,random);
  const width=to-from,phase=random()*6.283185;
  const turns=Math.max(1,Math.round(Math.abs(width)/(gap*(style.shape==='orbit' ? .36 : 1.35))));
  const loop=['scrawl','loops','vine','pleat','orbit','smear','etch'].includes(style.shape);
  const count=loop?turns*28:Math.max(6,Math.ceil(Math.abs(width)/5));
  const points=[];
  for(let i=0;i<=count;i++){
    const t=i/count,a=t*6.283185*turns;
    const jitter=random()-.5;
    let x=from+t*width,h=0;
    switch(style.shape){
      case 'orbit':{
        const radius=gap*(.35+.23*level+.054*Math.sin(.31*a+phase));
        x+=radius*Math.cos(a+phase);
        h=radius*Math.sin(a+phase);
        break;
      }
      case 'smear':x+=gap*.39*Math.sin(a);h=gap*.79*Math.sin(a*.5+phase);break;
      case 'etch':h=gap*.45*Math.round(2*Math.sin(t*12.56+v*5));break;
      case 'wash':
        if(style.ground==='wax')h=gap*(.18*Math.sin(a*.52+phase)+.25*jitter);
        else if(style.ground==='spray')h=gap*.32*Math.sin(9*t+phase);
        else if(style.ground==='coal')h=gap*(.22*Math.sin(15*t+phase)+.13*jitter);
        else if(style.ground==='impasto')h=gap*(.14*Math.sin(8*t+phase)+.04*Math.sin(26*t+phase));
        else h=1.2*Math.sin(13*t+phase);
        break;
      case 'rub':h=gap*.13*Math.sin(19*t+phase);x+=Math.sign(width)*gap*.34*Math.sin(39*t);break;
      case 'reed':h=gap*(.16*Math.sin(9*t+phase)+.17*jitter);break;
      case 'curve':h=gap*.38*Math.sin(6.28*t+v*4);break;
      case 'fan':h=(v-.5)*gap*4*(t-.5);break;
      case 'pleat':h=gap*.55*Math.asin(Math.sin(a))*.63;break;
      case 'vine':x+=gap*.32*Math.sin(2*a);h=gap*.52*Math.sin(a);break;
      case 'loops':x+=gap*.56*Math.sin(a);h=gap*.46*Math.cos(a);break;
      case 'scrawl':x+=gap*(.98+.12*Math.sin(3*t+phase))*Math.sin(2*a);
        h=gap*(.75*Math.cos(2*a)+.2*Math.sin(2.3*a+phase)+.09*jitter);break;
    }
    const drift=style.shape==='etch'?0:.68*jitter+.66*Math.sin(7*t+phase);
    if(style.shape==='orbit'||style.shape==='smear')points.push([x,y+drift+h,0]);
    else points.push([x,y+drift,h]);
  }
  points[0][2]=points[count][2]=0;
  return points;
}

// The hand sets the tempo, the tool sets the mark. Switch instruments only
// when the hand lifts between passes so a change never edits a previous line.
const inkNibs={
  needle:  {size:.59,hardness:.87,flow:.94,speed:.88},
  hb:      {size:1,hardness:.64,flow:.85,speed:1},
  soft6b:  {size:1.34,hardness:.32,flow:.84,speed:.92,soft:1.6},
  charcoal:{size:1,hardness:.22,flow:.91,speed:1.03,hairs:13},
  ink:     {size:.94,hardness:.92,flow:1,speed:1.08},
  quill:   {size:.81,hardness:.78,flow:1,speed:.9,taper:true},
  script:  {size:1.16,hardness:.66,flow:1,speed:.84,taper:true,slant:.6},
  broad:   {size:1.34,hardness:.68,flow:1,speed:1.1},
  dry:     {size:1,hardness:.55,flow:.92,speed:1.15,hairs:9},
  soft:    {size:1.2,hardness:.23,flow:.79,speed:.89,soft:2.2},
  hard:    {size:1,hardness:.97,flow:1,speed:1.12},
  stump:   {size:1.6,hardness:.1,flow:.52,speed:.93,soft:2.7},
  marker:  {size:1.26,hardness:.71,flow:.97,speed:1.04,slant:1.1},
  side:    {size:1.3,hardness:.3,flow:.7,speed:1.08,hairs:8},
  frayed:  {size:1,hardness:.46,flow:.91,speed:1.15,hairs:5},
  fork:    {size:1,hardness:.9,flow:1,speed:1},
  laser:   {size:1,hardness:.99,flow:1,speed:1.14,material:true},
  chisel:  {size:1,hardness:.86,flow:1,speed:.91,material:true},
  water:   {size:1,hardness:.39,flow:1,speed:.94,material:true},
  wax:     {size:1,hardness:.48,flow:1,speed:1.06,material:true},
  coal:    {size:1,hardness:.19,flow:1,speed:.89,material:true},
  spray:   {size:1,hardness:.3,flow:1,speed:1.18,material:true},
  foam:    {size:1,hardness:.4,flow:1,speed:.83,material:true},
  drag:    {size:1,hardness:.1,flow:1,speed:.82}
};

// Meter particles along the travelled distance. A fast pass deposits the
// same density of pigment as a slow pass without scattering new dots on a
// stationary stroke. Keep this noise separate from the layout generator.
function inkScatter(ctx,run,segment,spread,step,grain,kind){
  const random=()=>{
    run.noise=(Math.imul(run.noise,1664525)+1013904223)>>>0;
    return run.noise/4294967296;
  };
  let marks=0;
  ctx.beginPath();
  for(let i=1;i<segment.length;i++){
    const [x,y]=segment[i-1],dx=segment[i][0]-x,dy=segment[i][1]-y;
    const length=Math.hypot(dx,dy);
    if(!length)continue;
    while(run.dab<length){
      const angle=random()*6.283185,r=spread*random()**(kind==='wax' ? .5 : 1.35);
      const px=x+dx*run.dab/length+Math.cos(angle)*r;
      const py=y+dy*run.dab/length+Math.sin(angle)*r;
      if(kind==='foam'){
        const radius=grain*(.23+1.45*random()**2);
        ctx.moveTo(px+radius,py);
        ctx.arc(px,py,radius,0,Math.PI*2);
      }else{
        const size=grain*(.06+random()**3);
        ctx.moveTo(px,py);
        ctx.lineTo(px+size*dx/length,py+size*dy/length);
      }
      marks++;
      run.dab+=step*(.5+random());
    }
    run.dab-=length;
  }
  if(marks){
    ctx.lineWidth=kind==='foam' ? .87 : grain*.74;
    ctx.stroke();
  }
}

// Smearing copies only the local sample. The blur brush has no stroke
// colour, so even on coloured paper it can only redistribute pigment.
function inkRub(dry,stage,run,segment,level){
  const {paper,radius,scale}=stage.sample;
  const smear=stage.nib==='drag',drag=stage.tool==='drag';
  const r=smear?stage.width*(.34+.48*level):run.gap*(.79+.21*level);
  const shift=drag?run.direction*(10+12*level):0;
  for(let i=1;i<segment.length;i++){
    const [ax,ay]=segment[i-1],[bx,by]=segment[i];
    const length=Math.hypot(bx-ax,by-ay);
    if(!length)continue;
    while(run.dab<length){
      const x=ax+(bx-ax)*run.dab/length,y=ay+(by-ay)*run.dab/length;
      dry.save();
      if(smear){
        // A soft fingertip carries pigment through a turn. Blend the rim
        // less than the centre so the individual contacts disappear.
        run.dx=.62*(run.dx||0)+.38*(bx-ax)*r*1.25/length;
        run.dy=.62*(run.dy||0)+.38*(by-ay)*r*1.25/length;
      }
      const sx=radius+x-r-(smear?run.dx:shift),sy=radius+y-r-(smear?run.dy:0);
      const layers=smear?3:1;
      for(let j=0;j<layers;j++){
        dry.beginPath();dry.arc(x,y,r*(1-.26*j),0,Math.PI*2);dry.clip();
        dry.globalAlpha=smear ? .085+.1*j : drag ? .53 : .67;
        dry.drawImage(paper,sx*scale,sy*scale,2*r*scale,2*r*scale,x-r,y-r,2*r,2*r);
      }
      dry.restore();
      run.dab+=r*(smear ? .26 : .37);
    }
    run.dab-=length;
  }
}

function inkMaterial(ctx,run,segment,width,pressure,load,hardness){
  const line=(w,alpha,offset=0)=>{
    ctx.globalAlpha=load*alpha;
    inkLine(ctx,segment,w,offset);
  };
  // Rounded translucent caps would darken every frame join.
  if(['water','wax','coal'].includes(run.nib))ctx.lineCap='butt';
  const soft=1-hardness;
  switch(run.nib){
    case 'foam':
      line(width*(1.75+soft*1.7),.16+.12*soft);
      line(width,.88);
      line(width*.32,.92,2.2+width);
      ctx.globalAlpha=load*.86;
      inkScatter(ctx,run,segment,width*2.7,4.1,1.45+pressure,'foam');
      break;
    case 'spray':
      ctx.globalAlpha=load*(.48+.4*pressure);
      inkScatter(ctx,run,segment,width*(1+soft),.52-.28*pressure,1.2+pressure,'spray');
      break;
    case 'laser':
      // The thin burn and its intermittent perforations share one path.
      line(width*(2+soft),.11+.22*soft);
      line(width,.96);
      ctx.globalAlpha=load;
      inkDots(ctx,run,segment,width*1.75);
      break;
    case 'chisel':
      // Sweep a flat bevel along the stroke. The cut narrows when the hand
      // travels in the direction of the edge.
      for(let i=-4;i<=4;i++){
        const d=i*width/8;
        const bevel=segment.map(([x,y])=>[x+.65*d,y+d]);
        ctx.globalAlpha=load*(i===4?.34:1);
        inkLine(ctx,bevel,width*(.175+.04*soft));
      }
      break;
    case 'water':
      line(width*(1.04+.34*soft),.09+.09*soft);
      line(width,.35);
      line(width*.86,.18);
      for(const side of [-1,1])line(width*(.06+.09*soft),.29+.47*hardness,side*width*.46);
      break;
    case 'wax':
      line(width*(1+.28*soft),.21);
      for(let i=0;i<4;i++){
        ctx.setLineDash([2.2+i,1.3+i*.3]);
        ctx.lineDashOffset=run.travel+i*3;
        line(width*.19,.57,(i-1.5)*width*.24);
      }
      ctx.setLineDash([]);
      ctx.globalAlpha=load*.77;
      inkScatter(ctx,run,segment,width*.57,.48,1.5,'wax');
      break;
    case 'coal':
      line(width*(1.12+soft),.08+.12*soft);
      line(width*1.26,.27);
      line(width*(.56+.45*hardness),.45+.3*hardness);
      line(width*.48,.76,-.16*width);
      ctx.globalAlpha=load*.68;
      inkScatter(ctx,run,segment,width*1.21,.39,1.9,'coal');
      break;
  }
}

// One material for the whole region. A bed for white ink gets closer
// overlaps, but the paper still shows through the individual strokes.
const inkGrounds=['spray','impasto','wax','coal'];
function inkGroundStroke(ctx,style,run,segment,opacity,hardness,weight){
  const bed=style.underprint;
  const w=run.gap*(.82+.26*opacity)*(bed?1.14:1)*Math.sqrt(weight);
  const load=bed ? .94+.06*opacity : .72+.28*opacity;
  const line=(size,alpha,offset=0)=>{
    ctx.globalAlpha=load*alpha;
    inkLine(ctx,segment,w*size,offset*w);
  };
  const grain=(spread,step,size,alpha)=>{
    ctx.lineCap='round';
    ctx.globalAlpha=load*alpha;
    inkScatter(ctx,run,segment,w*spread,step,size*Math.min(1.3,Math.sqrt(w/15)),style.ground);
  };
  ctx.lineCap='butt';
  switch(style.ground){
    case 'spray':
      // A soft cone of mist, with larger droplets near its axis.
      line(2.65,.21);
      line(1.83,.31);
      line(.96,.34);
      grain(1.23,.23,2.35+.65*hardness,.85);
      break;
    case 'impasto':
      // A palette knife leaves a loaded edge and thin skips along the flat.
      line(1.14,.31);
      ctx.lineCap='round';
      line(.72+.15*hardness,.99,-.045);
      line(.09,.96,.46);
      line(.045,.82,.55);
      break;
    case 'wax':
      line(1.22,.43);
      for(let i=0;i<7;i++){
        const skip=Math.sin(run.phase+i*2.8);
        ctx.setLineDash([3.3+i*.7,1.5+.8*skip,2.4-skip,1.4]);
        ctx.lineDashOffset=run.dash+i*3.7+run.phase;
        line(.17,.89,(i-3)*.15);
      }
      ctx.setLineDash([]);
      inkAdvanceDash(run,segment);
      grain(.61,.36,1.85,.77);
      break;
    case 'coal':
      line(1.87,.26);
      line(1.28,.41);
      line(.59+.21*hardness,.81,-.07);
      line(.31,.75,-.23);
      grain(.93,.32,2.1,.67);
      break;
  }
}

// A broad pressure wave crosses successive passes. A smaller oscillation
// follows the nib itself. Neither depends on the wall clock or old pixels.
function inkDepth(nib,level,u,v,phase,tilt){
  const clamp=x=>Math.max(0,Math.min(1,x));
  const roll=Math.sin(phase+v*8.4+u*3.7);
  const flex=Math.sin(tilt+u*7.2);
  const contact=clamp(.12+.8*level+.27*roll+.16*flex);
  const hardness=clamp(nib.hardness+.46*(contact-.5)+.14*Math.cos(phase+v*5.3-u*4));
  const floor=.17+.28*nib.hardness;
  return {opacity:floor+(1-floor)*contact,hardness};
}

function inkBrush(ctx,style,run,segment,pressure,weight){
  const u=run.travel/run.distance.at(-1),nib=inkNibs[run.nib];
  const shade=style.gradient ? .28+1.52*run.v : 1;
  const flex=1+run.flex*Math.sin(u*5.6+run.phase);
  let width=style.width*shade*(.48+.86*pressure)*weight*nib.size*flex;
  ctx.strokeStyle=style.negative?'white':run.paint??'black';
  if(style.shape==='wash'&&style.negative){
    ctx.globalAlpha=1;
    inkLine(ctx,segment,Math.max(run.gap*1.56,width));
    return;
  }
  const x=run.direction===-1?1-u:u;
  const {opacity,hardness}=inkDepth(nib,pressure,x,run.v,style.phase??0,run.phase);
  if(style.ground){
    inkGroundStroke(ctx,style,run,segment,opacity,hardness,weight);
    return;
  }
  const load=(style.alpha??1)*nib.flow*opacity;
  const soft=1-hardness;
  ctx.globalAlpha=load;
  if(style.shape==='scratch'){
    inkScratchLines(ctx,segment,width,load,hardness);
    return;
  }
  if(nib.material){
    inkMaterial(ctx,run,segment,width,pressure,load,hardness);
    return;
  }
  if(style.dots||run.dotted){
    inkDots(ctx,run,segment,width*(.91+.21*soft));
    return;
  }
  // Butt joins avoid pooling semi-transparent ink at frame boundaries.
  ctx.lineCap='butt';
  if(!nib.soft&&!nib.hairs&&soft>.15){
    ctx.globalAlpha=load*.29*soft;
    inkLine(ctx,segment,width*(1+1.21*soft));
    ctx.globalAlpha=load*(1-.28*soft);
  }
  if(nib.taper||nib.slant){
    if(nib.taper)width*=.16+Math.sin(Math.PI*u)**.7;
    if(nib.slant){
      const a=segment[0],b=segment.at(-1);
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      width*=.28+Math.abs(Math.sin(angle-nib.slant));
    }
    inkLine(ctx,segment,width);
  }else if(run.nib==='fork'){
    inkLine(ctx,segment,width*.43,-width*.32);
    inkLine(ctx,segment,width*.18,width*.35);
  }else if(nib.soft){
    // Feather the two edges along the actual trajectory, including turns.
    const spread=1+soft*(nib.soft-.55);
    for(const [scale,alpha] of [[spread,.15*soft],[(1+spread)/2,.32*soft],[1,.43+.37*hardness],[.52,.55]]){
      ctx.globalAlpha=load*alpha;
      inkLine(ctx,segment,width*scale);
    }
  }else if(nib.hairs){
    if(run.nib==='charcoal'||run.nib==='side'){
      ctx.globalAlpha=load*(.36+.32*hardness);
      inkLine(ctx,segment,width*(1+.35*soft));
    }
    for(const [position,amount] of run.bristles){
      ctx.globalAlpha=load*(.24+.74*amount);
      inkLine(ctx,segment,.35+1.5*amount+.48*soft,position*width);
    }
  }else inkLine(ctx,segment,width);
}

// Seven shuffled ranges place both extremes on the page together. The
// logarithmic scale gives a continuous 20:1 range around the normal pace.
function inkHand(rank,random){
  const u=random();
  const haste=rank===0 ? .034*u : rank===6 ? .966+.034*u : (rank+u)/7;
  const pause=random();
  return {haste,rate:20**(haste-.5),swing:random()*Math.PI*2,
    slope:(random()-.5)*1.25,restAt:.26+.57*random(),
    rest:pause<.12?1.1+1.7*random():pause<.55?.08+.4*random():0};
}

function inkStep(p,dt,level,onset,reduced){
  const h=p.hand;
  if(p.wait>0){p.wait=Math.max(0,p.wait-dt);return 0;}
  const s=p.stage,t=(p.progress-s.start)/(s.end-s.start);
  const nib=inkNibs[p.run?.nib??s.nib];
  let rate=h.rate*(nib?.speed??1);
  if(!reduced){
    const reach=p.run?p.run.travel/p.run.distance.at(-1):.5;
    const edge=1-.28*(1-h.haste)*(2*reach-1)**4;
    const swing=1+.22*Math.sin(17*t+h.swing)+h.slope*(t-.5);
    rate*=edge*swing*(.8+.36*level+.34*level*onset);
  }
  const limit=Math.sqrt(20);
  rate=Math.min(limit,Math.max(1/limit,rate));
  // Even at maximum visual speed, make the eraser, outline and fill travel
  // visibly. Do not consume a whole stage in one slow display frame.
  const step=Math.min(dt*rate/p.duration,(s.end-s.start)*.2,.075);
  if(!reduced&&s.id&&h.rest&&t<h.restAt&&t+step/(s.end-s.start)>=h.restAt){
    p.wait=h.rest;
    h.rest=0;
  }
  return step;
}

// Each pen listens only to its own register. The peak determines the size
// of a mark. The spectral centroid within that register sets the spacing
// independently of how loud the note is.
function inkPatternBand({bands,peaks},k){
  const lo=inkBandEdges[k],hi=inkBandEdges[k+1];
  let level=0,raw=0,total=0,moment=0;
  for(let i=lo;i<hi;i++){
    const amplitude=bands[i],power=amplitude**3;
    level=Math.max(level,amplitude);
    raw=Math.max(raw,peaks[i]);
    total+=power;
    moment+=i*power;
  }
  const pitch=(total?moment/total:(lo+hi-1)*.5)/31;
  return {level,pitch,raw};
}

// Keep the actual polygon in the coordinate system of the hand. Splitting
// and joining are performed in sheet coordinates before assigning a pen.
function inkCell(vertices,generation){
  const xs=vertices.map(v=>v[0]),ys=vertices.map(v=>v[1]);
  const x=xs.reduce((a,b)=>a+b)/vertices.length;
  const y=ys.reduce((a,b)=>a+b)/vertices.length;
  const points=vertices.map(([u,v])=>[u-x,v-y]);
  const r=Math.max(...points.map(([u,v])=>Math.hypot(u,v)));
  return {generation,x,y,r,points,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
}

function inkVertices(slot){
  return slot.points.map(([x,y])=>[x+slot.x,y+slot.y]);
}

function inkCut(vertices,project,mid){
  const halves=[[],[]],seam=[];
  vertices.forEach((a,i)=>{
    const b=vertices[(i+1)%vertices.length],u=project(a)-mid,v=project(b)-mid;
    halves[+(u>0)].push(a);
    if((u>0)!==(v>0)){
      const cut=a.map((x,k)=>x+(b[k]-x)*u/(u-v));
      halves[0].push(cut);halves[1].push(cut);seam.push(cut);
    }
  });
  return {halves,seam};
}

// A subdivision is one pen filling a region, independent of the occasional
// split that hands different parts of the sheet to different pens.
const inkDivisionModes=['orthogonal','parallel','oblique','mixed'];

function inkDivisions(vertices,mode,unit,seed){
  const hull=inkHull(vertices);
  const area=Math.abs(hull.reduce((sum,[x,y],i)=>{
    const [u,v]=hull[(i+1)%hull.length];
    return sum+x*v-y*u;
  },0))/2;
  const size=Math.sqrt(area);
  // Keep the random choices of this tree independent of the other pens.
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return {mode,random,unit,area,size,run:null,start:0,
    cells:[{vertices:hull,depth:0,angle:mode==='oblique'?Math.PI/6:0}]};
}

// Draw the large divisions across the page first. Then linger inside one
// branch, leaving some quiet cells between patches of fine parallel lines.
function inkNextDivider(tree,pitch){
  const {random,mode,unit}=tree;
  const gap=Math.max(1.6/unit,Math.min(5.6,tree.size*.024)*(1.45-.91*pitch));
  while(tree.cells.length){
    const {vertices,depth,angle}=tree.cells.shift();
    const axis=a=>{
      const c=Math.cos(a),s=Math.sin(a);
      const project=([x,y])=>x*c+y*s;
      const values=vertices.map(project);
      const low=Math.min(...values);
      return {a,project,low,span:Math.max(...values)-low};
    };
    const right=Math.PI/2;
    let normal=axis(angle);
    if(mode==='parallel'){
      // Several parallel cuts before turning to divide the new strips.
      if((depth&&depth%4===0)||normal.span<gap*2.5)normal=axis(angle+right);
    }else if(mode==='oblique'){
      if(depth)normal=axis(angle+(random()<.5?-1:1)*Math.PI/3);
    }else{
      if(mode==='mixed'&&depth&&depth%3===0)normal=axis(angle+(random()-.5)*1.32);
      const other=axis(normal.a+right);
      if(other.span>normal.span*(.78+.55*random()))normal=other;
    }
    if(normal.span<gap*2||depth>=20)continue;
    const ratio=.23+.54*random();
    const mid=normal.low+Math.max(gap,Math.min(normal.span-gap,ratio*normal.span));
    const {halves,seam}=inkCut(vertices,normal.project,mid);
    if(seam.length!==2)continue;
    if(random()<.5)seam.reverse();
    const [[x,y],[u,v]]=seam,length=Math.hypot(u-x,v-y);
    if(length<gap)continue;
    for(const half of halves){
      if(depth>=3&&random()<.13)continue;
      const child={vertices:half,depth:depth+1,angle:normal.a};
      if(depth>=3&&depth%4!==2&&random()<.64)tree.cells.unshift(child);
      else tree.cells.push(child);
    }
    // Each seam has its own arc-length run. Endpoints sit exactly on the
    // parent edges, with just a little pencil drift in between.
    const n=Math.max(2,Math.ceil(length/9)),points=[];
    for(let i=0;i<=n;i++){
      const t=i/n,drift=i&&i<n?(random()-.5)*Math.min(.86,length*.025):0;
      points.push([x+(u-x)*t-(v-y)*drift/length,y+(v-y)*t+(u-x)*drift/length,0]);
    }
    const budget=tree.size*4+tree.area/(gap*1.46);
    const end=Math.min(1,tree.start+Math.max(1/1600,(length+8)/budget));
    const run=inkRun(points,tree.start,end);
    run.depth=depth;
    run.width=(.69+3.35*.77**depth)*(.85+.3*random());
    run.phase=random()*Math.PI*2;
    return run;
  }
  return null;
}

function inkDrawDivisions(ctx,tree,progress,level,pitch,weight=1){
  while(progress>tree.start){
    const run=tree.run??=inkNextDivider(tree,pitch);
    if(!run)return true;
    const segment=inkSegment(run,progress,0);
    if(segment){
      const tone=inkDepth(inkNibs.hb,level,run.travel/run.distance.at(-1),tree.start,run.phase,run.depth);
      ctx.globalAlpha=(.52+.48*tone.opacity)*Math.max(.57,1-run.depth*.034);
      ctx.lineCap='butt';
      inkLine(ctx,segment,run.width*(.54+.78*level)*weight);
    }
    if(progress<run.end)break;
    tree.start=run.end;
    tree.run=null;
  }
  return tree.start>=1;
}

function inkDivide(slot,parts,random){
  const [l,t,r,b]=slot.box;
  const angle=(r-l>b-t?0:Math.PI/2)+(random()-.5)*1.09;
  const project=([x,y])=>x*Math.cos(angle)+y*Math.sin(angle);
  let rest=inkVertices(slot);
  const low=Math.min(...rest.map(project)),span=Math.max(...rest.map(project))-low;
  const pieces=[];
  for(let i=1;i<=parts;i++){
    let vertices=rest,divider;
    if(i<parts){
      const cut=inkCut(rest,project,low+span*(i+.18*(random()-.5))/parts);
      [vertices,rest]=cut.halves;
      divider=cut.seam;
    }
    const cell=inkCell(vertices,slot.generation);
    pieces.push({...cell,style:slot.style,negative:slot.negative,operation:'split',divider});
  }
  return pieces;
}

// The two final siblings in the mosaic have a convex parent. On the sketch
// sheet the same hull also bridges the white gap between nearby drawings.
function inkHull(vertices){
  const sorted=vertices.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function chain(points){
    const side=[];
    for(const p of points){
      while(side.length>1){
        const a=side.at(-2),b=side.at(-1);
        if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>1e-6)break;
        side.pop();
      }
      side.push(p);
    }
    return side.slice(0,-1);
  }
  return [...chain(sorted),...chain(sorted.reverse())];
}

function inkOverlap(a,b){
  function separated(p,q){
    return p.some(([x,y],i)=>{
      const [u,v]=p[(i+1)%p.length];
      const normal=([s,t])=>(s-x)*(v-y)-(t-y)*(u-x);
      return Math.max(...p.map(normal))<=Math.min(...q.map(normal))+1e-6;
    });
  }
  return !separated(a,b)&&!separated(b,a);
}

function inkRevisions(finished,active,mosaic,random){
  const open=new Set(finished),jobs=[];
  const target=Math.ceil(open.size/7);
  const occupied=[...finished,...active];
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  for(const a of finished){
    if(!open.has(a)||jobs.length>=target)continue;
    const candidates=[...open].filter(b=>a!==b&&(mosaic?a.pair===b.pair:distance(a,b)<a.r+b.r+78));
    candidates.sort((p,q)=>distance(a,p)-distance(a,q));
    for(const b of candidates){
      const hull=inkHull([...inkVertices(a),...inkVertices(b)]);
      if(!mosaic&&occupied.some(s=>s!==a&&s!==b&&inkOverlap(hull,inkVertices(s))))continue;
      const merged={...inkCell(hull,a.generation),operation:'merge'};
      jobs.push(merged);
      occupied.push(merged);
      open.delete(a);open.delete(b);
      break;
    }
  }
  let splits=0;
  for(const slot of open){
    if(splits<target&&slot.r>48){
      const n=slot.r>80&&random()<.48?3:2;
      jobs.push(...inkDivide(slot,n,random));
      splits++;
    }else jobs.push(slot);
  }
  return jobs;
}

// One draw per completed region on a mature page, independent of frame
// rate, brush complexity and the random sequence used to place the marks.
function inkWipeLottery(seed){
  let state=seed^0x171a7298;
  return ()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state/4294967296<.001;
  };
}

function inkEraser(width,height,random){
  const vertical=height>width;
  const along=Math.max(width,height),across=Math.min(width,height);
  const rows=10,step=across/rows;
  const reverse=random()<.5,flip=random()<.5;
  const points=[];
  for(let row=0;row<rows;row++){
    const phase=random()*Math.PI*2;
    for(let i=0;i<=32;i++){
      const t=i/32;
      const u=(row%2===0)===reverse?t:1-t;
      const x=u*(along+.5*step)-.25*step;
      const wave=.12*Math.sin(t*8+phase)+.05*(random()-.5);
      const y=(row+.5+wave)*step;
      const v=flip?across-y:y;
      points.push(vertical?[v,x,0]:[x,v,0]);
    }
  }
  return {run:inkRun(points,0,1),step,progress:0};
}

function inkErase(ctx,eraser,progress){
  const segment=inkSegment(eraser.run,progress,0);
  if(!segment)return;
  ctx.save();
  ctx.strokeStyle='white';
  ctx.lineCap=ctx.lineJoin='round';
  // The dusty leading edge fades first. Overlapping solid cores reach
  // every corner without a clearing rectangle on the last frame.
  for(const [size,alpha] of [[1.98,.13],[1.73,.38],[1.49,1]]){
    ctx.globalAlpha=alpha;
    inkLine(ctx,segment,size*eraser.step);
  }
  ctx.restore();
}

// Keep the sheet and the current gesture. Palette changes affect only new marks.
function createInkSheet(width,height,seed,mode,previousSheet,dynamic=false) {
  const canvas=document.createElement('canvas');
  const maxSide=mode===2||mode===4?3200:2560;
  const scale=Math.min(2,maxSide/Math.max(width,height));
  canvas.width=Math.round(width*scale);
  canvas.height=Math.round(height*scale);
  const preview=document.createElement('canvas');
  if(mode!==7&&mode!==2&&mode!==4){preview.width=canvas.width;preview.height=canvas.height;}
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
  // Keep hue independent of the geometry RNG and of the number of preview frames.
  const hueSeed=seed%360,sceneSeed=seed;
  // Arcs, ribbons, mosaic, dry brush, sketches, frames, cables, spiral, fans.
  const inkHue=[184,220,186,205,199,341,201,225,179][mode];
  let colorful=dynamic,serial=0,paint='black';
  function pigmentFor(id,pale=false,accent=false){
    if(dynamic){
      const hue=ShaderStudio.elementHue(sceneSeed,id*3,inkHue,accent);
      const light=pale?91:accent?46:28+id%4*5;
      return 'hsl('+hue+' '+(accent?72:61)+'% '+light+'%)';
    }
    if(id%13===0)return '#141419';
    return 'hsl('+((hueSeed+id*137.508)%360)+' 88% '+(39+id%5*3)+'%)';
  }
  function preparePaper(a){
    sound.update(a);
    const flags=a.presetParams?.model??0;
    dynamic=!!a.presetParams?.dynamicColor;
    colorful=dynamic||!!(flags&4194304);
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
    if(colorful && color==='white' && [0,1,6,7].includes(mode))return;
    const mix=colorful && color!=='white' && mode!==3;
    if(mix)c.globalCompositeOperation='multiply';
    c.strokeStyle=mix?paint:color;
    c.lineWidth=size*weight;
    c.stroke(path);
    if(mix)c.globalCompositeOperation="source-over";
  }
  if(mode===8){
    // Length is measured in phase travelled, density in strokes per radian.
    // Speed can change without stretching every gap already in the trail.
    const voices=Array.from({length:3},(_,k)=>{
      const phase=random()*tau;
      const count=[72,62,56][k];
      const history=Array.from({length:count},(_,i)=>({
        phase:phase-i*(.047/2.1)*(k===1?-1:1),level:0,folds:k,weight:1,bend:0
      }));
      return {phase,history,offset:k*tau/3+phase*.25,credit:0,level:0,
        impulse:0,pluck:0,elapsed:1,drift:0,folds:k,bend:0,velocity:.4+k*.18,
        span:(.65-.09*k)*.8,density:27.3,sustain:0};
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
        // A pluck runs down the string, then across the neighbouring strokes.
        const travel=voice.elapsed*.9-u*.46;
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
        if(folds&&travel>-.2&&travel<1.2){
          const dx=xs[8]-xs[0],dy=ys[8]-ys[0];
          for(let j=0;j<folds;j++){
            const n=joints[j],d=travel-(k===1?8-n:n)/8;
            const displacement=voice.pluck*Math.max(0,1-16*d*d)**2*
              Math.min(1,s.folds-j)*Math.sin(n*Math.PI/8)*(1-u)*.105;
            xs[n]=Math.max(0,Math.min(1,xs[n]-dy*displacement));
            ys[n]=Math.max(0,Math.min(1,ys[n]+dx*displacement));
          }
        }
        const spread=smudge?11*u*u:0;
        const crowd=Math.min(1,Math.max(0,((s.density??21)-24)/24));
        const width=(1.45+(1.55-.4*k)*s.level+.75*(1-u))*s.weight*(1-.24*crowd);
        const opacity=(.64+.29*s.level)*(1-.31*crowd)/(1+.105*s.folds);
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
        c.strokeStyle=dynamic?(voice.paint??=pigmentFor(k,false,k===2)):colorful&&s.paint?s.paint:'black';
        c.stroke();
      }
    }
    return {canvas,preview:canvas,advance(a,speed,present=true){
      preparePaper(a);
      // Give each fan time to unfold while keeping audio envelopes on real time.
      const frameDt=Math.min(.12,Math.max(0,a.dt??1/60));
      const dt=frameDt*Math.min(4,Math.max(0,speed))*.3;
      const real=Math.min(.12,Math.max(0,a.analysisDt??frameDt));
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
        v.elapsed+=real;
        if(a.reducedMotion)v.pluck=0;
        else if(v.elapsed>.56&&Math.max(rise,beat*level)>.16){
          v.elapsed=0;v.pluck=Math.max(rise,beat*level);
        }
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
        const reach=(.48-.065*k+(1.62-.34*k)*v.sustain+
          (.75+.36*k)*accent+.57*v.level*sound.change+.32*v.level*swing)*.8;
        v.span+=(reach-v.span)*(-Math.expm1(-real/(reach>v.span?.115:.78)));
        const packing=21+v.sustain*(9+6*k)+13*presence[k]+
          13*v.level*(1-swing)+9*sound.high*v.level-16*accent;
        v.density+=(Math.max(10,packing)*(1.3+.8*v.level)-v.density)*(-Math.expm1(-real/(accent>.45?.06:.24)));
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
          if(colorful&&!dynamic)sample.paint=pigmentFor(++serial);
          v.history.unshift(sample);
        }
      });
      if(!present)return false;
      c.fillStyle='white';c.fillRect(0,0,W,H);
      if(colorful)c.globalCompositeOperation='multiply';
      voices.forEach(drawFan);
      if(colorful)c.globalCompositeOperation='source-over';
      c.globalAlpha=1;
      return true;
    }};
  }
  if(mode===7){
    // Integrate pitch along the pen's path. Only the new arc responds to
    // sound. Angles and radii stay bounded even across repeated passes.
    const pen={radius:15,angle:random()*tau,direction:1,bass:0,mid:0,high:0,passes:0,turns:0,wave:0,offset:0};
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
      let path=new Path2D(),turn=Math.floor(pen.turns);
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
        // A preview can cover several revolutions in one draw.
        const end=i===steps-1;
        if(end||(dynamic&&pen.turns+turns*(i+1)/steps>=turn+1)){
          if(colorful)paint=pigmentFor(dynamic?Math.floor(turn/5):pen.passes+1);
          if(pen.passes)line(path,width+2.5,'white');
          line(path,width);
          if(!end){turn++;path=new Path2D();path.moveTo(...point());}
        }
      }
      pen.turns+=turns;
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
        return inkCut(points,projection,mid).halves;
      });
    }
    return cells;
  }
  if(mode===2||mode===4){
    const mosaic=mode===2;
    const pens=Array(inkBandEdges.length-1).fill(null),averages=[];
    const slots=[],finished=[],families=[],techniques=inkTechniques.map(()=>[]);
    const ranks=[],layouts=[],fields=[],divisionModes=[],grounds=[];
    const startWipe=inkWipeLottery(seed);
    let eraser=null;
    let gestures=[],renewals=[],generation=-1,revisiting=false,untilDirect=20,untilBlur=4;
    const pick=list=>list.splice(Math.floor(random()*list.length),1)[0];

    function freshPage(){
      eraser=null;
      pens.fill(null);
      for(const list of [slots,finished,families,...techniques,ranks,layouts,fields,divisionModes,grounds,gestures,renewals]){
        list.length=0;
      }
      generation=-1;
      revisiting=false;
      untilDirect=20;
      untilBlur=4;
    }

    function newLayout(){
      generation++;
      if(mosaic){
        subdivide().forEach((vertices,i)=>{
          slots.push({...inkCell(vertices,generation),pair:Math.floor(i/2)});
        });
      }else{
        // Alternate two packings. The new figures can straddle old ones
        // while open space survives even after hours of drawing.
        const index=generation%2;
        if(!layouts[index]){
          const packing=layouts[index]=[];
          for(let i=0;i<600;i++){
            const x=random()*W,y=random()*H;
            let r=Math.min(133,x,W-x,y,H-y);
            for(const s of packing)r=Math.min(r,Math.hypot(s.x-x,s.y-y)-s.r-4);
            if(r>48)packing.push({x,y,r,box:[x-r,y-r,x+r,y+r]});
          }
        }
        for(const site of layouts[index])slots.push({...site,generation});
      }
    }

    function takeRegion(){
      // A slow or silent pen still owns its unfinished region. A new
      // partition may cross completed ink but never an active neighbour.
      for(let round=0;round<2;round++){
        if(!slots.length){
          revisiting=!revisiting&&finished.length>0;
          if(revisiting){
            const active=pens.filter(Boolean).map(p=>p.slot);
            slots.push(...inkRevisions(finished,active,mosaic,random));
          }else newLayout();
          finished.length=0;
        }
        const start=Math.floor(random()*slots.length);
        for(let i=0;i<slots.length;i++){
          const j=(i+start)%slots.length;
          const [l,t,r,b]=slots[j].box;
          if(pens.some(p=>{
            if(!p||p.slot.generation===generation)return false;
            const [x,y,u,v]=p.slot.box;
            return x<r&&u>l&&y<b&&v>t;
          }))continue;
          return slots.splice(j,1)[0];
        }
        // All remaining candidates touch resting hands. Leave their ink
        // alone and try another arrangement in the free parts of the page.
        slots.length=0;
      }
    }

    function chooseTechnique(slot){
      if(!families.length)families.push(...inkTechniques.keys());
      const group=pick(families),bag=techniques[group];
      if(!bag.length)bag.push(...inkTechniques[group]);
      // Introduce the long drawing on the first turn of its family.
      const style=generation===0&&!revisiting&&bag.at(-1).shape==='subdivide'?bag.pop():pick(bag);
      if(style!==slot.style)return style;
      // Even when a bag wraps, don't repeat the drawing we just removed.
      return pick(inkTechniques[group].filter(s=>s!==style));
    }

    function startPen(level,flags){
      let slot=takeRegion();
      if(!slot)return null;
      if(!ranks.length)ranks.push(0,1,2,3,4,5,6);
      const hand=inkHand(pick(ranks),random);
      if(!gestures.length)gestures=inkGestures.slice();
      const first=generation===0&&!revisiting,rebuild=!first&&!slot.style;
      // A dry finger needs existing pigment. Reserve it for completed,
      // unsplit drawings and skip every clearing and background pass.
      const blur=slot.style&&!slot.operation&&--untilBlur===0;
      if(blur)untilBlur=4+Math.floor(4*random());
      const style=blur?inkBlur:chooseTechnique(slot);
      // On a fresh sketch sheet, give the first fine drawing enough room.
      // Unclaimed sites in this packing never overlap an active sketch.
      if(first&&!mosaic&&style.shape==='subdivide'&&slot.r<90){
        const i=slots.findIndex(site=>site.r>=90);
        if(i>=0)[slot,slots[i]]=[slots[i],slot];
      }
      const dedicated=inkStudio.some(group=>group.includes(style))||blur;
      const gesture=style.shape==='gesture'?pick(gestures):null;
      const angle=style.angle??random()*tau;
      if(!slot.points){
        const n=[3,4,5,6,8,32][Math.floor(random()*6)],a=random()*tau;
        const size=(slot.r-3)*(.68+.32*level);
        slot.points=Array.from({length:n},(_,i)=>{
          const theta=a+i*tau/n,r=size*(.96+.08*jitter());
          return [r*cos(theta),r*sin(theta)];
        });
      }
      const stages=[];
      if(slot.divider)stages.push({divide:true,time:.2});
      if(blur)slot.tool='blur';
      else if(!first){
        if(!renewals.length)renewals=inkRenewals.slice();
        let tool=pick(renewals);
        // A new boundary needs a full preparation pass before the outline.
        if(rebuild&&['overpaint','repair','invert'].includes(tool))tool='rubber';
        if(tool==='overpaint'&&(slot.negative||style.negative||style.cross))tool='whiteBrush';
        if(slot.operation==='merge'||style.id==='blackScratches'||style.shape==='subdivide')tool='rubber';
        else if(flags&262144)tool='stump';
        else if(flags&131072)tool='ghost';
        else if(--untilDirect===0){
          tool='direct';
          untilDirect=16+Math.floor(9*random());
        }
        if(dedicated&&(tool==='invert'||tool==='overpaint'))tool='whiteBrush';
        slot.tool=tool;
        if(tool!=='direct'&&tool!=='overpaint'&&!(tool==='invert'&&!slot.negative)){
          stages.push({tool,rebuild,shape:tool==='rubber'?'rub':'wash',time:.36,gap:tool==='rubber'?17:23});
        }
      }
      if(first||rebuild)stages.push({outline:true,time:.21});
      const negative=slot.tool==='invert' ? !slot.negative : !!style.negative;
      const paint={...style,negative,phase:hand.swing};
      if(!dedicated&&style.shape!=='wash'&&!style.dots&&random()<.38){
        const options=style.width<3?['needle','hb','ink','quill','soft6b']:['marker','side','stump','soft','dry','hard'];
        paint.changeAt=.32+.43*random();
        paint.second=pick(options.filter(nib=>nib!==style.nib));
      }
      if(negative||style.shape==='wash'){
        if(!grounds.length)grounds.push(...inkGrounds);
        // Use the hand's random phase without changing the layout sequence.
        const ground=grounds.splice(Math.floor(hand.swing/tau*grounds.length),1)[0];
        if(negative)stages.push({shape:'wash',nib:'broad',gap:15,width:25,time:.28,ground,underprint:true,phase:hand.swing});
        else paint.ground=ground;
      }
      if(style.shape==='subdivide'){
        if(!divisionModes.length)divisionModes.push(...inkDivisionModes);
        stages.push({...paint,mode:pick(divisionModes),time:3.25});
      }else if(style.cross)stages.push({...paint,time:.5},{...paint,turn:style.cross,time:.5});
      else stages.push({...paint,time:.84});
      const total=stages.reduce((sum,s)=>sum+s.time,0);
      let start=0;
      for(const stage of stages){
        stage.start=start;
        start+=stage.time/total;
        stage.end=start;
      }
      stages.at(-1).end=1;
      const duration=(mosaic?4.65:3.9)*total;
      const pen={slot,style,negative:blur?slot.negative:negative,angle,gesture,stages,duration,hand,wait:0,progress:0,
        reverse:false,keepTop:random()>.5};
      startStage(pen);
      return pen;
    }

    function startStage(p){
      const stage=p.stage=p.stages.shift();
      p.rotation=p.angle+(stage.turn||0);
      const ca=cos(p.rotation),sa=sin(p.rotation);
      const points=p.points=p.slot.points.map(([x,y])=>[ca*x+sa*y,ca*y-sa*x]);
      const radius=Math.max(...points.map(([x,y])=>Math.hypot(x,y)));
      const boundary=offset=>polygon(points.map(([x,y])=>[x*(1+offset/radius),y*(1+offset/radius)]));
      // Erase right up to a new edge. Subsequent strokes protect its contour.
      p.path=boundary(stage.rebuild?0:-1.28);
      p.bleed=stage.id&&stage.nib!=='drag'&&!stage.negative&&stage.shape!=='wash'?boundary(1.8+2.5*p.hand.haste):null;
      const ys=points.map(v=>v[1]);
      p.top=Math.min(...ys);
      p.span=Math.max(...ys)-p.top;
      if(stage.shape==='subdivide'){
        stage.tree=inkDivisions(points,stage.mode,unit,Math.floor(random()*4294967296));
      }
      if(stage.shape==='scratch'){
        const xs=points.map(v=>v[0]);
        if(!fields.length)fields.push(...inkFields);
        const scale=Math.min(p.span,Math.max(...xs)-Math.min(...xs))*.5;
        stage.field={kind:pick(fields),x:0,y:0,scale:Math.max(24,scale)};
      }
      if(p.slot.tool==='repair'||stage.partial){
        if(p.keepTop)p.top+=p.span*.38;
        p.span*=.62;
      }
      p.run=null;
      if(stage.divide){
        const ends=p.slot.divider.map(([x,y])=>{
          x-=p.slot.x;y-=p.slot.y;
          return [ca*x+sa*y,ca*y-sa*x,0];
        });
        p.run=inkRun(ends,stage.start,stage.end);
      }
      if(stage.outline){
        const outline=[];
        for(let i=0;i<points.length;i++){
          const [x,y]=points[i],[u,v]=points[(i+1)%points.length];
          const steps=Math.ceil(Math.hypot(u-x,v-y)/8);
          for(let j=0;j<steps;j++){
            const t=j/steps,drift=j ? .3+1.25*p.hand.haste : 0;
            outline.push([x+(u-x)*t+jitter()*drift,y+(v-y)*t+jitter()*drift,0]);
          }
        }
        outline.push(outline[0]);
        p.run=inkRun(outline,stage.start,stage.end);
      }
      if(stage.nib==='drag'||['stump','drag','ghost'].includes(stage.tool))stage.sample=sampleGraphite(p);
    }

    // Sample only this region, once per visit, at the resolution of the
    // rubbing tool. A moving fingertip transfers small patches of this ink.
    function sampleGraphite(p){
      const radius=Math.ceil(Math.max(...p.points.map(([x,y])=>Math.hypot(x,y))))+64;
      const paper=document.createElement('canvas');
      const scale=p.stage.nib==='drag' ? .27 : p.stage.tool==='drag' ? .54 : .17;
      paper.width=paper.height=Math.ceil(2*radius*scale);
      const ctx=paper.getContext('2d');
      ctx.scale(scale,scale);
      ctx.translate(radius,radius);
      ctx.clip(p.path);
      ctx.rotate(-p.rotation);
      ctx.translate(-p.slot.x,-p.slot.y);
      ctx.drawImage(canvas,0,0,W,H);
      return {paper,radius,scale};
    }

    function nextPass(p,start,pitch,level){
      const s=p.stage;
      const broad=s.tool||s.shape==='wash';
      const size=mosaic?1:Math.min(1,p.slot.r/96);
      const gap=Math.max(2.4-1.15*pitch,s.gap*(broad?1.38-.88*pitch:1.55-1.13*pitch)*size);
      const span=s.end-s.start;
      const remaining=p.span*(s.end-start)/span;
      const end=remaining<1.38*gap?s.end:start+span*gap/p.span;
      const v=((start+end)*.5-s.start)/span;
      const y=p.top+p.span*v;
      let left=Infinity,right=-Infinity;
      for(let i=0;i<p.points.length;i++){
        const [ax,ay]=p.points[i],[bx,by]=p.points[(i+1)%p.points.length];
        if((ay>y)!==(by>y)){
          const x=ax+(bx-ax)*(y-ay)/(by-ay);
          left=Math.min(left,x);right=Math.max(right,x);
        }
        // Broad strokes also reach vertices near the end of a pass.
        if(broad&&Math.abs(ay-y)<=gap*.7){left=Math.min(left,ax);right=Math.max(right,ax);}
      }
      const haste=p.hand.haste;
      const slip=p.bleed&&random()<.012+.12*haste**2;
      if(broad){
        left-=gap*.7;right+=gap*.7;
      }else if(slip){
        if(random()<.5)left-=6;else right+=6;
      }else if(random()<.09*haste){
        // A rushed hand occasionally lifts a few millimetres early.
        right-=Math.min((right-left)*.19,2+random()*9);
      }
      if(p.reverse)[left,right]=[right,left];
      p.reverse=!p.reverse;
      const points=inkGuide(s,p.gesture,left,right,y,gap,v,random,level);
      if(!broad&&!s.dots&&s.shape!=='star'&&s.shape!=='scratch'&&random()<.06&&points.length>5){
        // Retrace a short section of the line with a slight displacement.
        const back=points.slice(-5,-1).reverse();
        for(const [x,y,h] of back)points.push([x,y+.6*jitter(),h]);
      }
      const run=inkRun(points,start,end);
      // All hatch marks and crossed passes share the region's ink.
      if(dynamic&&!s.tool&&!s.negative){
        if(!p.slot.paint){
          const id=++serial;
          p.slot.paint=pigmentFor(id,false,id%7===3);
        }
        run.paint=p.slot.paint;
      }
      run.slip=slip;
      run.nib=v>=s.changeAt?s.second:s.nib;
      run.flex=broad?0:.04+.19*haste;
      run.phase=tau*random();
      run.noise=Math.floor(run.phase*1e8);
      run.v=v;run.gap=gap;run.direction=right>left?1:-1;run.dab=0;
      run.spacing=(s.dots??8)*(.7+.3*gap/s.gap);
      run.dotted=s.shape==='gesture'&&p.gesture.dotted;
      if(p.slot.tool==='overpaint'){
        // A broad white nib leads the smaller one. Never retrace the
        // eraser over the fresh ink at the end of the previous frame.
        run.lead=inkRun([[left,y,0],[right,y,0]],start,end);
      }
      const hairs=inkNibs[run.nib]?.hairs;
      if(hairs){
        run.bristles=Array.from({length:hairs},(_,i)=>[(i+.8*jitter())/(hairs-1)-.5,random()]);
      }
      return run;
    }

    function drawPen(p,level,pitch,weight){
      while(p.stage){
        const s=p.stage;
        dry.save();
        dry.translate(p.slot.x,p.slot.y);
        dry.rotate(p.rotation);
        dry.strokeStyle='black';
        if(s.tree){
          dry.clip(p.path);
          const t=(p.progress-s.start)/(s.end-s.start);
          if(inkDrawDivisions(dry,s.tree,t,level,pitch,weight))p.progress=s.end;
          dry.restore();
          break;
        }
        const run=p.run??=nextPass(p,s.start,pitch,level);
        if(s.divide){
          const cut=inkSegment(run,p.progress,0);
          if(cut){
            dry.strokeStyle='white';
            inkLine(dry,cut,4+3*level);
            dry.strokeStyle='black';
            inkLine(dry,cut,1.15+2.2*level);
          }
        }else if(s.outline){
          const t=(p.progress-s.start)/(s.end-s.start);
          const tone=inkDepth(inkNibs.hb,level,t,0,p.hand.swing,p.angle);
          dry.globalAlpha=.39+.61*tone.opacity;
          dry.lineCap='butt';
          traceInk(dry,run,p.progress,0,(1.9+3.6*level)*weight*(.68+.54*p.hand.haste),false);
        }else{
          dry.clip(run.slip?p.bleed:p.path);
          const section=inkSegment(run,p.progress,.22+.86*level);
          if(section){
            if(s.nib==='drag')inkRub(dry,s,run,section,level);
            else if(s.tool){
              if(s.sample)inkRub(dry,s,run,section,level);
              dry.strokeStyle='white';
              dry.globalAlpha=s.tool==='ghost'?.7:s.sample?.23:s.tool==='whiteBrush'?.91:1;
              inkLine(dry,section,run.gap*(1.53+.32*level));
            }else{
              if(run.lead){
                const lead=inkSegment(run.lead,p.progress+.18*(run.end-run.start),0);
                if(lead){
                  dry.strokeStyle='white';
                  inkLine(dry,lead,run.gap*1.15);
                }
              }
              inkBrush(dry,s,run,section,level,weight);
            }
          }
        }
        dry.restore();
        if(p.progress<run.end)break;
        if(run.end<s.end)p.run=nextPass(p,run.end,pitch,level);
        else if(p.stages.length)startStage(p);
        else break;
        if(p.progress===run.end)break;
      }
    }

    return {canvas,preview:canvas,advance(a,speed){
      const dt=Math.min(.12,Math.max(0,a.dt??1/60))*Math.min(4,Math.max(0,speed));
      if(!dt)return false;
      // Age only the paper under a working tool, never the entire drawing.
      sound.update(a);
      dynamic=!!a.presetParams?.dynamicColor;
      const flags=a.presetParams?.model??0;
      let changed=false;
      const follow=-Math.expm1(-Math.min(.12,Math.max(0,a.analysisDt??a.dt??1/60))/.85);
      const bands=pens.map((_,k)=>{
        const band=inkPatternBand(sound,k);
        const fallback=k<2?a.bass:k<5?a.mid:a.treble;
        const peak=a.spectrum?.length?band.level:Math.min(1,Math.max(0,fallback||0));
        const mean=averages[k]??peak;
        averages[k]=mean+follow*(peak-mean);
        const onset=Math.min(1,Math.max(0,a.rhythm?.onset||0));
        const attack=a.reducedMotion?0:1.85*(peak-averages[k])+.24*peak*onset;
        const base=.65*peak+.35*Math.sqrt(peak);
        // Use raw peaks to stop at once on silence, even if the envelope is decaying.
        const active=a.spectrum?.length?band.raw:peak;
        band.level=active>.015 ? base+Math.max(-.68*base,Math.min(.72*(1-base),attack)) : 0;
        return band;
      });
      if(eraser){
        const pressure=Math.max(...bands.map(b=>b.level));
        if(!pressure)return false;
        const rate=a.reducedMotion?1:.8+.48*pressure;
        eraser.progress=Math.min(1,eraser.progress+Math.min(.028,dt*rate/9));
        inkErase(dry,eraser,eraser.progress);
        if(eraser.progress===1)freshPage();
        return true;
      }
      for(let k=0;k<pens.length;k++){
        const {level,pitch}=bands[k];
        if(!level)continue;
        const p=pens[k]??=startPen(level,flags);
        if(!p)continue;
        const step=inkStep(p,dt,level,a.rhythm?.onset||0,a.reducedMotion);
        if(!step)continue;
        const weight=flags&524288?1+level*(.22+1.5*pitch):1;
        p.progress=Math.min(1,p.stage.end,p.progress+step);
        drawPen(p,level,pitch,weight);
        changed=true;
        if(p.progress===1){
          p.slot.style=p.style;
          p.slot.negative=p.negative;
          if(p.slot.generation===generation)finished.push(p.slot);
          pens[k]=null;
          if(p.slot.generation>0&&startWipe()){
            eraser=inkEraser(W,H,random);
            break;
          }
        }
      }
      return changed;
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
          if(previous&&!colorful){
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
  let framesDrawn=0;
  let beatAge=Infinity,previousBass=0,previousBeat=0,beatImpulse=0;
  function startFrame(primary){
    const [x,y]=primary?[W/2,H/2]:site(245);
    const radius=primary?262:110+random()*78+45*pressure;
    const angle=tau/8+(primary?0:jitter()*.85);
    const inverted=!primary&&random()<.18;
    const frame={x,y,radius,angle,inverted,primary,inkId:framesDrawn++,direction:random()<.5?-1:1,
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
    if(dynamic)paint=f.ink??=pigmentFor(f.inkId,false,!f.primary&&f.inkId%4===1);
    else if(colorful)paint=f.paint??=pigmentFor(++serial);
    line(p,width,f.inverted?'white':'#101010');
    c.restore();
  }
  function finishFrameTurn(f,gap){
    // Place each corner exactly on the preceding side.
    f.angle+=f.direction*Math.atan2(gap,1-gap);
    f.radius*=Math.hypot(1-gap,gap);
    f.paint=null;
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
      // One load of paint covers the whole gesture, including stray bristles.
      const id=colorful?++serial:0;
      const pigment=dynamic?pigmentFor(id,white,id%6===3):
        colorful?(id%7===0?'white':pigmentFor(id)):white?'white':'black';
      const point=t=>[span*(2*t-1)+sin(t*12+phase)*120,
        180*sin(t*7+phase)+60*sin(t*16+phase)];
      const count=Math.ceil(span/5);
      let b=point(0),bristlePhase=0,untilStamp=0,lastBrush=-1;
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
        if(colorful)c.globalAlpha=.78;
        const d=Math.hypot(b[1]-a[1],b[0]-a[0]);
        const contrast=pigment==='white'?'#171719':'white';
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
      if(!active){
        active=gesture(energy);
        if(dynamic&&strings&&mode!==1)paint=pigmentFor(++serial,false,serial%5===3);
      }
      const part=active.next();
      if(part.done)active=null;
      else {
        if(dynamic&&mode===1)paint=pigmentFor(Math.floor(serial++/10));
        else if(colorful&&!dynamic&&mode!==3)paint=pigmentFor(++serial);
        stroke=part.value;return;
      }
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
