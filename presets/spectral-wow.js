// @putsputs-native-host-v1
// Stack successive frequency profiles, masking older traces behind each crest.
const {width:w,height:h,drawingContext:c}=p;
const now=a.analysisTime??a.time;
const ribbons=a.presetParams?.model===1;
const rowCount=46;
const pointCount=97;
const sampleInterval=1/12;
const black='#0d0d0d';
const fieldWidth=w*(a.presetParams?.fieldWidth??.94);
const left=(w-fieldWidth)/2;
const top=h*.13;
const bottom=h*.95;
const spacing=(bottom-top)/(rowCount-1);
const relief=Math.min(h*.125,fieldWidth*.19)*(a.presetParams?.traceRelief??1);

function makeTrace(id,spectrum,binHz){
  const trace=new Float32Array(pointCount);
  const peaks=[
    [.37+.037*Math.sin(id*.39),.035,.51+.20*Math.sin(id*.69)],
    [.47+.050*Math.sin(id*.27),.049,.61+.28*Math.cos(id*.53)],
    [.61+.038*Math.cos(id*.41),.058,.29+.15*Math.sin(id*.83)]
  ];
  const scale=spectrum instanceof Uint8Array?1/255:1;
  const levels=new Float32Array(pointCount);
  for(let i=0;i<pointCount;i++){
    const x=i/(pointCount-1);
    const frequency=55*220**Math.min(1,Math.max(0,(x-.25)*2));
    const bin=Math.max(1,frequency/binHz);
    const index=Math.floor(bin);
    const low=spectrum?.[index]||0;
    const high=spectrum?.[index+1]??low;
    levels[i]=(low+(high-low)*(bin-index))*scale;
  }
  for(let i=0;i<pointCount;i++){
    const x=i/(pointCount-1);
    const envelope=Math.max(0,1-Math.abs(x-.5)/.32)**.85;
    let ridge=0;
    for(const [center,width,height] of peaks){
      ridge+=height*Math.exp(-(Math.abs((x-center)/width)**(a.presetParams?.wowRidgeProfile??1.65)));
    }
    const nearLeft=levels[Math.max(0,i-1)];
    const nearRight=levels[Math.min(pointCount-1,i+1)];
    const level=(nearLeft+2*levels[i]+nearRight)/4;
    trace[i]=envelope*(ridge*(.39+.26*level)+.60*level**1.6);
  }
  return {trace,ink:.5+.5*Math.sin(id*.039)};
}

const position=now/sampleInterval;
const slot=Math.floor(position);
const phase=position-slot;
const blend=phase*phase*(3-2*phase);
if(!s.rows||slot<s.slot){
  s.rows=Array.from({length:rowCount+1},(_,i)=>makeTrace(slot-rowCount+i,undefined,1));
  s.slot=slot;
}
if(slot>s.slot){
  const elapsed=Math.min(rowCount+1,slot-s.slot);
  s.rows.splice(0,elapsed);
  for(let id=slot-elapsed+1;id<=slot;id++){
    s.rows.push(makeTrace(id,a.spectrum,a.binHz||23.44));
  }
  s.slot=slot;
}

c.save();
c.fillStyle=black;
c.fillRect(0,0,w,h);
c.translate(left,top+spacing);
c.strokeStyle='#fff';
c.lineWidth=Math.max(1.2,Math.min(2.6,spacing*.20));
c.lineJoin='round';
c.lineCap='round';
for(let i=1;i<rowCount;i++,c.translate(0,spacing)){
  // The baseline stays fixed while the next profile takes over.
  const previous=s.rows[i];
  const next=s.rows[i+1];
  const line=new Path2D();
  line.moveTo(0,0);
  for(let point=1;point<pointCount;point++){
    const elevation=previous.trace[point]+(next.trace[point]-previous.trace[point])*blend;
    line.lineTo(point*fieldWidth/(pointCount-1),-elevation*relief);
  }
  const mask=new Path2D(line);
  mask.lineTo(fieldWidth,2);
  mask.lineTo(0,2);
  mask.closePath();

  const fade=Math.min(1,i/9);
  const age=rowCount-1-i;
  const brightness=.64+.36*Math.exp(-age/(a.presetParams?.wowGlintDecay??5));
  const ink=previous.ink+(next.ink-previous.ink)*blend;
  if(ribbons){
    const hue=192+age*2.6;
    const paint=c.createLinearGradient(0,-relief,0,4);
    paint.addColorStop(0,`hsla(${hue},85%,64%,${.54+.24*ink})`);
    paint.addColorStop(1,'hsla('+hue+',75%,44%,.025)');
    c.fillStyle=paint;c.globalAlpha=fade*(.47+.44*brightness);c.fill(mask);
    c.strokeStyle='hsl('+hue+',78%,73%)';
    c.globalAlpha=fade*brightness*.68;c.stroke(line);
  }else{
    c.globalAlpha=fade;c.fill(mask);
    c.globalAlpha=fade*brightness*(.93+.07*ink);c.stroke(line);
  }
}
c.restore();

const edgeShade=c.createLinearGradient(0,0,w,0);
edgeShade.addColorStop(0,'rgba(13,13,13,.86)');
edgeShade.addColorStop(.12,'rgba(13,13,13,0)');
edgeShade.addColorStop(.88,'rgba(13,13,13,0)');
edgeShade.addColorStop(1,'rgba(13,13,13,.86)');
c.save();
c.fillStyle=edgeShade;
c.fillRect(0,0,w,h);
c.restore();
