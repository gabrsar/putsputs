const assert = require('node:assert/strict');
const {test} = require('node:test');
const {analyze, move, escape, hoverAt, attackPulse, constructionTime, ridePitch, supports, rideCamera, travelAt, railAt} = require('../reprise-route');
const {Analyzer, Profile} = require('../reprise-profile');
const {hannFFT} = require('../antese-analysis');

function profile(levels, rate = 48000) {
  const q = new Profile(rate, 'fixture', levels.length * 8);
  const rows = [];
  for (let i=0; i<levels.length*160; i++) {
    const power=10**(levels[Math.floor(i/160)]/10);
    rows.push({start:i/20,end:(i+1)/20,power,bass:.7*power,spectral:power,weighted:power*230,events:0});
  }
  q.append(rows);
  q.complete=true;
  return q;
}
test('the map and ride pulse at recorded attacks, not during silence or reduced motion',()=>{
  const ticks=[1,1.18,3];
  assert.equal(attackPulse([],5),0);
  assert.equal(attackPulse(ticks,.97),0);
  assert.equal(attackPulse(ticks,3),1);
  assert.ok(Math.abs(attackPulse(ticks,1.28)-Math.exp(-1.2))<1e-9);
  assert.equal(attackPulse(ticks,1.18),1,'seeking back lands on the earlier mark');
  assert.equal(attackPulse(ticks,1.18,true,false),0);
  assert.equal(attackPulse(ticks,1.18,false,true),0);
});
test('attack lights settle before the beat on climbs and drops and use a short measured preview live',()=>{
  const {padArrival}=require('../reprise-route');
  for(const speed of [.42,1.25,2.82]){
    const at=lead=>padArrival(speed*lead,lead,false);
    assert.equal(at(1.5),0);
    assert.equal(at(2/speed),0);
    const midway=at(Math.min(.75,1/speed));
    assert.ok(midway>0&&midway<1);
    assert.equal(at(.09),1);
    assert.equal(at(0),1);
    assert.equal(at(-.1),1);
    assert.equal(at(Math.min(.75,1/speed)),midway);
  }
  assert.equal(padArrival(.2,.15,true),0);
  assert.equal(padArrival(.1,.06,true),.5);
  assert.equal(padArrival(0,0,true),1);
});
test('mist clears with the musical preview and stays on the unresolved road',()=>{
  const {roadMist}=require('../reprise-route');
  for(const speed of [.42,1.25,2.82]){
    for(const live of [true,false]){
      const opacity=lead=>roadMist(speed*lead,lead,live,-5);
      assert.equal(opacity(-.2),0);
      assert.equal(opacity(0),0);
      assert.equal(opacity(1.5),1);
      let previous=0;
      for(let i=1;i<=90;i++){
        const value=opacity(i/60);
        assert.ok(value>=previous&&value<=1);
        previous=value;
      }
    }
  }
  assert.equal(roadMist(.25,.1,false,-2),0,'measured rest');
  assert.ok(roadMist(.25,.1,false,.24)>.7,'past the last sample');
  assert.equal(roadMist(.4,.2,true,-1),1,'outside the live preview');
});
test('three independent lanes keep isolated and simultaneous spectral peaks at their original times',()=>{
  const rate=48000;
  const samples=Float32Array.from({length:rate*3},(_,i)=>{
    const t=i/rate,pulse=x=>Math.max(0,1-Math.abs(t-x)/.14)**2;
    return [94,750,6000].reduce((v,hz,j)=>
      v+(.35*pulse(.4+j*.55)+.16*pulse(2.22))*Math.sin(2*Math.PI*hz*t),0);
  });
  const rows=new Analyzer(rate,hannFFT).push({samples,start:0},true);
  // A separate attack must remain visible even if no band peaks at that hop.
  rows[84].events=1;
  const q=new Profile(rate,'pcm',3);
  q.append(rows);
  const {lights,marks}=analyze(q).runs[0];
  const peaks=lights.filter(p=>p.band>=0);
  assert.deepEqual(peaks.map(p=>p.band),[0,1,2,0,1,2]);
  assert.deepEqual(lights.filter(p=>p.band<0).map(p=>p.t),marks);
  assert.ok(marks.includes((rows[84].start+rows[84].end)/2));
  for(let i=0;i<6;i++){
    assert.ok(Math.abs(peaks[i].t-(i<3?.4+i*.55:2.22))<.022);
    if(i<3)assert.ok(peaks[i].strength>peaks[i+3].strength);
  }
  const live=new Profile(rate,'live');
  for(let i=0;i<rows.length;i+=5){
    live.append(rows.slice(i,i+5));
    analyze(live);
  }
  assert.deepEqual(analyze(live).runs[0].lights,lights);
});
test('a sustained middle tone does not paint other lanes or keep retriggering',()=>{
  const rate=48000,q=new Profile(rate,'pcm',2);
  const samples=Float32Array.from({length:rate*2},(_,i)=>.35*Math.sin(2*Math.PI*750*i/rate));
  q.append(new Analyzer(rate,hannFFT).push({samples,start:0},true));
  const peaks=analyze(q).runs[0].lights.filter(p=>p.band>=0);
  assert.deepEqual(peaks.map(p=>p.band),[1]);
});
test('the same decoded profile always produces the same climbs, descents and sections',()=>{
  const q=profile([-12,-36,-12]);
  const road=analyze(q), {cells}=road.runs[0];
  assert.deepEqual(analyze(q),road);
  assert.deepEqual(road.parts.map(s=>s.start),[0,8,16]);
  assert.ok(cells[112].y<cells[72].y && cells[176].y>cells[144].y);
  assert.ok(cells[112].width<cells[176].width);
  assert.equal(road.parts[1].title,'Som mais leve');
  const state={model:road,index:0};
  move(state,-1);
  assert.equal(state.keyTime,20);
  assert.equal(state.pin,undefined);
});
test('silence and sustained sound stay flat and distinct, including a partial last hop',()=>{
  for(const amp of [0,.25]){
    const rate=48000, samples=Float32Array.from({length:rate*4+21},(_,i)=>amp*Math.cos(2*Math.PI*500*i/rate));
    const q=new Profile(rate,'fixture',samples.length/rate);
    q.append(new Analyzer(rate,hannFFT).push({samples,start:0},true));
    const {runs,parts}=analyze(q);
    assert.equal(parts.length,1);
    assert.equal(parts[0].title,amp?'Som contínuo':'Pausa no som');
    assert.deepEqual(runs[0].spins,[]);
    assert.ok(Math.abs(parts[0].end-q.duration)<1e-7);
    assert.ok(runs[0].cells.slice(6,-6).every(c=>Math.abs(c.y)<.03));
    if(!amp)assert.ok(runs[0].cells.every(c=>!c.heat&&!c.width&&!c.y));
  }
});
test('a wide hop counts once and missing audio stays disconnected',()=>{
  const q=profile([-16]);
  q.rows=[{...q.rows[0],start:0,end:.32,events:1},{...q.rows[1],start:2,end:3,events:0}];
  q.end=3;q.complete=false;
  const {parts,runs,available,end}=analyze(q);
  assert.equal(available,3);assert.equal(end,8);
  assert.deepEqual(runs.map(r=>r.marks),[[.16],[]]);
  assert.deepEqual(parts.map(p=>[p.start,p.end,p.hits]),[[0,.32,1],[2,3,0]]);
});
test('a bass dropout needs persistent low energy and audible attacks to earn its caption',()=>{
  const q=profile([-10,-21,-10]);
  q.rows.forEach((r,i)=>{
    r.events=Number(i%5===0);
    if(i>=160&&i<320){r.bass=r.power*.005;r.weighted=r.power*1500;}
  });
  const road=analyze(q);
  assert.match(road.parts[1].story,/graves quase somem/);
  assert.equal(road.parts[1].hits,32);
  assert.equal(road.parts[2].title,'Mais peso');
  assert.equal(road.runs[0].marks.length,96);
});
test('a live window has no predicted data and bounds the retained history',()=>{
  const q=profile(Array(10).fill(-12));
  q.duration=null;q.complete=false;
  const road=analyze(q);
  assert.ok(road.live);
  assert.equal(road.runs[0].start,35);
  assert.equal(road.runs[0].end,q.end);
  assert.equal(road.parts.at(-1).end,q.end);
});

test('a later peak and history eviction leave every retained cell unchanged',()=>{
  const q=new Profile(48000,'live');
  function append(from,to){
    const rows=[];
    for(let i=from*40;i<to*40;i++){
      const start=i/40,power=start>=50?.1:.004+.002*Math.sin(start*2);
      rows.push({start,end:(i+1)/40,power,bass:power*.5,spectral:power,weighted:power*610,events:i%10===0?1:0});
    }
    q.append(rows);
  }
  append(0,50);
  const track=m=>m.runs[0].cells.filter(c=>c.t>=20&&c.t<35)
    .map(({t,y,width,heat,hits,distance,speed,pitch,meter})=>[t,y,width,heat,hits,distance,speed,pitch,meter]);
  const before=track(analyze(q));
  assert.equal(before.length,120);
  append(50,60);
  const after=analyze(q);
  assert.deepEqual(track(after),before);
  assert.deepEqual(track(analyze({...q})),before,'different batch partitions give the same trajectory');
  assert.ok(after.runs[0].cells.every(c=>Math.abs(c.y)<=1.04));
});

test('live clock interpolates irregular PCM delivery, hands off to the camera and freezes on starvation',()=>{
  const {liveTime,cameraStart}=require('../reprise-route');
  const state={};
  let edge=0,previous=0,left=0;
  for(let frame=0;frame<3900;frame++){
    const now=frame/60;
    if(frame%8===0||frame%7===0)edge=now;
    const safe=Math.max(0,Math.floor(edge*8)/8-.0625);
    const t=liveTime(state,edge,safe,now*1000);
    assert.ok(t<=safe+1e-8&&t>=previous);
    if(now>1){
      assert.ok(t-previous>.015&&t-previous<.018,'no block-size jump or repeated position');
      assert.ok(Math.abs(now-t-.25)<.08);
    }
    const camera=cameraStart(t);
    assert.ok(camera>=left&&camera-left<.018);
    assert.ok(t-camera<=45);
    previous=t;left=camera;
  }
  assert.equal(liveTime(state,edge,edge,65000,true),previous);
  for(let i=0;i<60;i++)liveTime(state,edge,edge,65100+i*16);
  assert.equal(state.time,edge);
  assert.ok(liveTime(state,edge+1,edge+1,66100)-edge<.053);
  assert.ok(Math.abs(liveTime(state,127,126.9,127000)-126.75)<1e-6,'foreground after a long suspension');
  assert.equal(liveTime(state,.15,.0625,127200),0);
});

test('a live discontinuity closes the partial cell and starts a separate path',()=>{
  const q=new Profile(48000,'live');
  const row={power:.04,bass:.02,weighted:14,spectral:.04,events:1};
  q.append([{...row,start:0,end:.29}]);
  const first=analyze(q);
  assert.equal(first.runs[0].end,.25);
  q.append([{...row,start:.74,end:1.25}]);
  const {runs,parts}=analyze(q);
  assert.equal(runs.length,2);
  assert.equal(runs[0].end,.29);
  assert.equal(runs[1].start,.74);
  assert.equal(parts[0].end,.29);
  assert.equal(parts[1].start,.74);
  assert.deepEqual(runs.map(r=>r.marks.length),[1,1]);
});

test('coaster samples follow the route, live normals only use the past',()=>{
  const {ridePoint}=require('../reprise-route');
  const {runs:[run]}=analyze(profile([-12,-36,-12]));
  const p=ridePoint(run,9,true);
  assert.ok(ridePoint(run,11).y<ridePoint(run,9).y);
  assert.ok(ridePoint(run,3).w>ridePoint(run,10).w);
  const prefix={cells:run.cells.filter(c=>c.t<9.125)};
  assert.deepEqual(ridePoint(prefix,9,true),p);
  for(const t of [0,1,8,9,16,24]){
    const pos=ridePoint(run,t);
    assert.ok(Number.isFinite(pos.y)&&Number.isFinite(pos.w));
    assert.equal(pos.y,ridePoint(run,t).y);
  }
});

test('side meters ease up, release more slowly and stay in sync after seeking',()=>{
  const [run]=analyze(profile([-100,-6,-100])).runs;
  const meter=t=>railAt(run,travelAt(run,t)).meter;
  const peak=meter(15.9),first=meter(8.0625),falling=meter(16.0625);
  assert.equal(meter(4),0);
  assert.ok(peak>.7&&peak<1);
  assert.ok(first>0&&first<peak*.5);
  assert.ok(falling>peak*.7&&falling<peak);
  assert.ok(meter(19)<.001);
  assert.ok(Math.abs(meter(8)-first/2)<1e-8,'interpolates between audio cells');
  assert.equal(meter(8.0625),first);
});

test('distance, banking and inertia follow the music independently of replay cadence',()=>{
  const [run]=analyze(profile([-12,-36,-12])).runs;
  const climb=rideCamera(run,12),drop=rideCamera(run,17);
  assert.ok(climb.pitch<-.65&&drop.pitch>.65);
  assert.ok(climb.rush===0&&drop.rush>.9&&drop.eye.speed>climb.eye.speed*4);
  assert.ok(Math.abs(drop.roll)>.35&&drop.roll*drop.sway<0);
  const reduced=rideCamera(run,17,true);
  assert.equal(reduced.rush,0);
  assert.ok(Math.abs(reduced.roll)<.15&&reduced.distance===drop.distance);
  let last=rideCamera(run,0);
  for(let j=1;j<=24*60;j++){
    const t=j/60,c=rideCamera(run,t);
    assert.ok(c.distance>last.distance&&c.distance-last.distance<.05);
    assert.ok(Math.abs(railAt(run,travelAt(run,t)).t-t)<1e-8);
    assert.ok(Math.abs(c.pitch-last.pitch)<.065&&Math.abs(c.roll-last.roll)<.065);
    last=c;
  }
  assert.deepEqual(rideCamera(run,12),climb);
  assert.deepEqual(rideCamera(run,17),drop);
});

test('only sustained drops produce a complete roll, with a rest and a change of direction',()=>{
  const [run]=analyze(profile([-36,-12,-36,-12,-36,-12])).runs;
  assert.equal(run.spins.length,3);
  for(const [i,{mid,sign}] of run.spins.entries()){
    if(i){
      assert.ok(mid-run.spins[i-1].mid>=11);
      assert.equal(sign,-run.spins[i-1].sign);
    }
    const inverted=rideCamera(run,mid);
    assert.ok(inverted.eye.speed>2&&inverted.eye.pitch>.55);
    assert.ok(Math.abs(inverted.spin-sign*Math.PI)<1e-9);
    assert.equal(rideCamera(run,mid,true).spin,0);
    assert.equal(rideCamera(run,mid,true).distance,inverted.distance);
    let angle=0,prior=0;
    for(let j=-90;j<=90;j++){
      const theta=rideCamera(run,mid+j/60).spin,d=theta-prior;
      const step=Math.atan2(Math.sin(d),Math.cos(d));
      assert.ok(step*sign>=-1e-9&&Math.abs(step)<.07);
      angle+=step;prior=theta;
    }
    assert.ok(Math.abs(angle-sign*2*Math.PI)<1e-8);
    assert.deepEqual(rideCamera(run,mid),inverted,'seeking back reproduces the inversion');
  }
  const q=profile([-36,-36,-36]);
  Object.assign(q.rows[238],{events:1,power:.85,bass:.75,spectral:.85});
  assert.deepEqual(analyze(q).runs[0].spins,[],'a single attack is too short');
});

test('live rolls are scheduled from completed cells and survive later packets',()=>{
  const source=profile([-36,-12,-36,-12]),q=new Profile(48000,'live');
  q.append(source.rows.slice(0,180));
  assert.deepEqual(analyze(q).runs[0].spins,[]);
  q.append(source.rows.slice(180,220));
  const a=analyze(q).runs[0],first=a.spins[0];
  assert.ok(first&&first.mid>8&&first.mid<12);
  q.append(source.rows.slice(220));
  const b=analyze(q).runs[0];
  assert.equal(a.spins.length,1);
  assert.equal(b.spins.length,2);
  assert.deepEqual(b.spins[0],first);
  assert.deepEqual(rideCamera(a,10.5,false,true),rideCamera(b,10.5,false,true));
});

test('live camera uses only the recorded past and ignores future changes in grade',()=>{
  const q=profile([-12,-36,-12]);
  q.duration=null;
  const [run]=analyze(q).runs;
  const prefix={cells:run.cells.filter(c=>c.t<=7.9375)};
  assert.deepEqual(rideCamera(run,7.9375,false,true),rideCamera(prefix,7.9375,false,true));
});

test('coaster probes one level at a time after sustained headroom and backs off a failed probe',()=>{
  const {rideQuality}=require('../reprise-route');
  let now=0,t=0;
  const ride={quality:2};
  const run=(ms,n,step=ms/1000)=>{
    for(let i=0;i<n;i++)rideQuality(ride,now+=ms,t+=step);
    return ride.quality;
  };
  run(16,1);
  assert.equal(run(40,80),0);
  assert.equal(run(16,200),0);
  run(16,1,0); // A pause or seek interrupts the recovery window.
  assert.equal(run(16,200),0);
  assert.equal(run(16,100),1);
  assert.equal(run(40,40),0);
  assert.equal(run(16,300),0);
  assert.equal(run(16,300),1);
  assert.equal(run(16,300),2);
  assert.equal(run(20,160),2);
  assert.equal(run(40,1,14),2);
  assert.equal(run(40,60,0),2);
});
test('coaster holds the cheaper level near the threshold, then recovers in both 50 and 60 Hz',()=>{
  const {rideQuality}=require('../reprise-route');
  for(const hz of [50,60]){
    let now=0,t=0;
    const ride={quality:2};
    const run=(ms,n)=>{for(let i=0;i<n;i++)rideQuality(ride,now+=ms,t+=ms/1000);};
    run(1000/30,150);
    assert.equal(ride.quality,0);
    run(20.8,640);
    assert.equal(ride.quality,0);
    run(1000/hz,hz*16);
    assert.equal(ride.quality,2);
  }
});

test('coaster budget tolerates pauses and seeks and caps its detail reduction',()=>{
  const {rideQuality}=require('../reprise-route');
  let now=0,t=0;
  const ride={quality:2};
  const step=(ms,delta=ms/1000)=>rideQuality(ride,now+=ms,t+=delta);
  for(let i=0;i<120;i++)step(16.7);
  for(let i=0;i<60;i++)step(40,0);
  step(50,18);
  step(2000);
  assert.equal(ride.quality,2);
  for(let i=0;i<40;i++)step(40);
  assert.equal(ride.quality,1);
  for(let i=0;i<40;i++)step(40);
  assert.equal(ride.quality,0);
  for(let i=0;i<40;i++)step(40);
  assert.equal(ride.quality,0);
});

test('route previews stabilize at shared boundaries and escape returns to the fixed part',()=>{
  const {parts}=analyze(profile([-12,-36,-12]));
  const state={model:{parts},time:5,pin:3};
  assert.equal(hoverAt(parts,8.02,7.81,.12),7.81);
  assert.equal(hoverAt(parts,8.15,7.81,.12),8.15);
  assert.equal(hoverAt(parts,7.98,8.15,.12),8.15);
  assert.equal(hoverAt(parts,25,7.81,.12),null);
  move(state,1);
  assert.equal(state.keyTime,12);
  assert.equal(state.pin,3);
  state.preview=state.keyTime;
  assert.equal(escape(state,30,40),true);
  assert.equal(state.preview,null);
  assert.equal(state.pin,3);
  assert.equal(escape(state,30,40),true);
  assert.equal(state.pin,null);
  assert.equal(escape(state,30,40),false);
});

test('coaster formation follows media time and completes on a seek, loop or interaction',()=>{
  const ride={};
  assert.equal(constructionTime(ride,12,false),0);
  assert.equal(constructionTime(ride,12,true),0);
  assert.ok(Math.abs(constructionTime(ride,12.4,true)-.4)<1e-9);
  assert.ok(Math.abs(constructionTime(ride,12.4,false)-.4)<1e-9);
  assert.equal(constructionTime(ride,19,true),2.3);
  assert.equal(constructionTime(ride,0,true),2.3);
  assert.equal(constructionTime({},2,false,true),2.3);
});

test('pitches transition smoothly and arches are reserved for sustained musical contrasts',()=>{
  const road=analyze(profile([-12,-36,-12]));
  const [run]=road.runs;
  assert.deepEqual(supports(road.parts),[8,16]);
  assert.deepEqual(supports(analyze(profile([-12])).parts),[]);
  assert.equal(ridePitch(analyze(profile([-12])).runs[0],3,false),0);
  let previous=ridePitch(run,7,false);
  for(let t=7.02;t<10;t+=.02){
    const pitch=ridePitch(run,t,false);
    assert.ok(Math.abs(pitch)<.55&&Math.abs(pitch-previous)<.05);
    previous=pitch;
  }
});
