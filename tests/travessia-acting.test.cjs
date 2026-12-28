// The production solver is probed before painting so tests run without a DOM.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/travessia.js'),'utf8');
const frame=new Function('p','a','s',src.slice(0,src.indexOf('const mode=cut?.mode'))+
 'return {id,fight,job,hipX,hipTurn,hipY,near,far,nearKnee,farKnee,nearArm,farArm,ankle,thigh,shin,humerus,forearm,position,headY,runHeight,offsetY,cartX,cartY,ropeHand,packet,parcelX,parcelY,push,pull,stepRate,folded,resting,actor,acting,run,walk,pant};');
const profiles=['male','female','neutral','alien'];
function tick(s,journey,fps=60){
 const dt=fps?1/fps:0;
 return frame({width:1600,height:900},{seed:1337,dt,analysisDt:dt,rhythm:{speed:1},presetParams:{journey}},s);
}
const eq=(x,y,label)=>assert.ok(Math.abs(x-y)<1e-5,label+' '+x+' / '+y);
const dist=(x,y,u,v)=>Math.hypot(x-u,y-v);
test('Anatomy, grips and joint lengths hold through all 16 performances on all four profiles',()=>{
 for(const character of profiles)for(const performance of ['slow','walk','jog','run','contemplate','despair','pull','push','carry','think','fear','escape','recover','tired','stumble','relief','second','sprint']){
  const pace=['slow','walk','jog','run','sprint'].includes(performance)?performance:'music';
  const action=pace==='music'?performance:'auto';
  const world=({pull:'orbita',push:'neon',carry:'dobras'})[action]||'abissal';
  const journey={world,character,travel:'hold',action,pace},s={};
  let last,fold=0;
  for(let i=0;i<24*(action==='escape'?16:action==='recover'?12:8);i++){
   const k=tick(s,journey,24);
   assert.ok(Number.isFinite(k.headY)&&k.position>=(last??-Infinity));
   last=k.position;fold=Math.max(fold,k.folded);
   for(const side of [1,-1]){
    const arm=side===1?k.nearArm:k.farArm;
    const [x,y]=side===1?k.nearKnee:k.farKnee;
    const foot=k.ankle(side===1?k.near:k.far);
    eq(dist(x,y,k.hipX+side*k.hipTurn,k.hipY),k.thigh,'thigh '+character+' '+performance);
    eq(dist(x,y,foot.x,foot.y),k.shin,'shin');
    eq(dist(arm.sx,arm.sy,arm.ex,arm.ey),k.humerus,'arm');
    eq(dist(arm.ex,arm.ey,arm.hx,arm.hy),k.forearm,'forearm');
    if(k.folded>.93){
     const along=side===1?.59:.56;
     eq(arm.hx,(k.hipX+side*k.hipTurn)*(1-along)+x*along+6,'braced x '+character);
     eq(arm.hy,k.hipY*(1-along)+y*along-6,'braced y '+character);
    }
    if(action==='carry'){
     assert.equal(k.packet,1);
     eq(arm.hx,k.parcelX+(side===1?10:22),'parcel x');
     eq(arm.hy,k.parcelY+(side===1?17:11),'parcel y');
    }
    if(k.push){
     eq(arm.hx,k.cartX+(side===1?0:5),'bar x');
     eq(arm.hy,k.cartY-(side===1?0:6),'bar y');
    }
    if(k.pull&&side===1){
     eq(arm.hx,k.ropeHand[0],'rope x');eq(arm.hy,k.ropeHand[1],'rope y');
    }
   }
  }
  assert.equal(s.actor.character,character);
  if(action==='recover'||action==='escape'||action==='second')assert.ok(fold>.85,performance);
 }
});
test('Flight and forward speed increase across gaits at 24, 30, 60 and 120 Hz',()=>{
 for(const fps of [24,30,60,120]){
  let previous=0,air=-1;
  for(const pace of ['walk','jog','run','sprint']){
   const journey={world:'abissal',travel:'hold',pace},s={};
   let start,k,flight=0;
   for(let i=0;i<=fps*7;i++){
    k=tick(s,journey,fps);
    if(i===3*fps)start=k.position;
    if(i<=3*fps)continue;
    if(Math.min(k.near.clearance,k.far.clearance)>1)flight++;
    if(pace==='run'||pace==='sprint'){
     assert.ok(Math.abs(k.hipY-k.runHeight-k.offsetY)<.02,'pelvis clamped at landing');
     assert.ok(k.near.x<60&&k.far.x<60);
    }
   }
   const speed=(k.position-start)/4;
   assert.ok(speed>previous+65&&speed<610);
   if(pace==='run')assert.ok(speed>400&&speed<445);
   if(pace==='walk')assert.equal(flight,0);
   assert.ok(flight>air);
   previous=speed;air=flight;
  }
 }
});
test('Breathing, hands and clothing freeze during recovery. Effort survives cuts and interruption',()=>{
 const journey={world:'abissal',travel:'hold',character:'female',action:'escape'},s={};
 let k;
 for(let i=0;i<650;i++)k=tick(s,journey);
 assert.ok(k.folded>.8&&k.walk.rest);
 const before=JSON.stringify([k.nearArm,k.farArm,s.silk,s.hem,s.breath,s.actor]);
 for(let i=0;i<12;i++)k=tick(s,journey,0);
 assert.equal(JSON.stringify([k.nearArm,k.farArm,s.silk,s.hem,s.breath,s.actor]),before);
 const fatigue=k.actor.fatigue;
 assert.ok(fatigue>.2);
 journey.action='auto';journey.pace='sprint';journey.world='jade';
 k=tick(s,journey);
 assert.ok(Math.abs(k.actor.fatigue-fatigue)<.01&&!s.walk.rest);
 for(let i=0;i<120;i++)k=tick(s,journey);
 assert.equal(s.chapters[s.world][0],'jade');
 assert.ok(k.actor.fatigue>fatigue&&k.run>.98);
});

test('Factory roles keep their own props, hand contacts and pace during attack waves',()=>{
 const jobs={push:'push',pull:'pull',carry:'parcel',auto:'free',recover:'free'};
 for(const character of profiles)for(const [action,job] of Object.entries(jobs)){
  const s={},journey={character,action,pace:'walk',world:'jade',travel:'shuffle'};
  const presetParams={journey,factory:{attacks:2,events:0}};
  let active=0,rest=0;
  for(let i=0;i<240;i++){
   const k=frame({width:1280,height:720},{dt:1/30,presetParams,mouse:{clicked:true}},s);
   assert.equal(k.id,'fabrica');assert.equal(k.job,job);assert.equal(k.actor.character,character);
   assert.ok(!s.cut);
   if(k.folded>.92)rest++;
   if(!k.fight||k.fight.lift<.9)continue;
   active++;
   assert.equal(k.fight.mounted,action!=='auto');
   const hand=k.nearArm;
   if(k.push){
    eq(hand.hx,k.cartX,'handle x');eq(hand.hy,k.cartY,'handle y');
    eq(k.farArm.hx,k.cartX+5,'second handle x');
   }
   if(k.pull){
    eq(hand.hx,k.ropeHand[0],'tow x');eq(hand.hy,k.ropeHand[1],'tow y');
   }
   if(k.packet){
    eq(hand.hx,k.parcelX+10,'case x');eq(hand.hy,k.parcelY+17,'case y');
   }
  }
  assert.ok(active>10);
  if(action==='recover')assert.ok(rest>10);
 }
});


// Reproduce the host clock, including the music multiplier and manual speed.
function factoryTick(s,journey={},signal={},factory={},speed=1){
 const dt=1/30;
 return frame({width:1600,height:900},{seed:1337,analysisDt:dt,...signal,
  dt:dt*(signal.rhythm?.speed??1)*speed,presetParams:{factory,journey:{world:'fabrica',travel:'hold',...journey}}},s);
}
test('Factory keeps identical feet, hands, camera and breathing across changes in music',()=>{
 for(const [pace,action='auto',plant={}] of [[undefined],['music'],['walk'],['slow'],['jog'],['run'],['sprint'],
  ['walk','recover'],['walk','carry'],['music','auto',null]]){
  const quiet={},loud={},journey={pace,action,character:'female'};
  for(let i=0;i<360;i++){
   const hit=i%12===0,fast=i>70&&i<265;
   const signal={bass:hit?1:fast?.86:.1,mid:fast?.96:.18,treble:hit?.44:.03,
    rhythm:{speed:fast?1.55:.63,confidence:1,phaseConfidence:.95,bpm:fast?183:73,beatPhase:i%12/12,
     onset:+hit,beatPulse:+hit,energy:+fast}};
   const a=factoryTick(quiet,journey,{},plant),b=factoryTick(loud,journey,signal,plant);
   if(action==='auto')assert.equal(b.walk.pace.mode,pace&&pace!=='music'?pace:'walk');
   assert.equal(a.acting,b.acting);
   for(const key of ['position','stepRate','hipY','headY','pant'])eq(a[key],b[key],key);
   for(const key of ['near','far','nearArm','farArm'])for(const k of Object.keys(a[key]))eq(a[key][k],b[key][k],key+'.'+k);
   eq(quiet.distance,loud.distance,'road');
  }
  assert.ok(loud.works.sound.serial>1);
 }
 const slow={},fast={};
 for(let i=0;i<120;i++){factoryTick(slow);factoryTick(fast,{},{},{},1.5);}
 assert.ok(fast.lastPosition>slow.lastPosition*1.3);
});
test('Factory scenery needs audible attacks, honors controls and rests between events',()=>{
 const state={},hit={bass:.97,treble:.47,rhythm:{beatPulse:1,onset:.92}};
 const tick=(audio,speed=1)=>factoryTick(state,{},audio,{},speed);
 tick({rhythm:{beatPulse:1}});
 const fx=state.works.sound;
 assert.ok(fx.star<0&&fx.volley<0&&fx.gust<0);
 tick(hit);
 assert.equal(fx.serial,1);
 assert.ok(fx.star>0&&fx.volley>0&&fx.flash>.9);
 assert.equal(fx.bursts.length,1);
 const soft={};
 factoryTick(soft,{},{bass:.16});
 assert.ok(soft.works.sound.bursts[0].count<fx.bursts[0].count);
 const paused=structuredClone(fx);
 tick({},0);assert.deepEqual(fx,paused);
 for(let i=0;i<360;i++)tick(hit);
 assert.equal(fx.serial,1);
 assert.equal(fx.star,paused.star);
 assert.equal(fx.bursts.length,0);
 assert.ok(fx.heat>.8&&fx.shine>.75&&fx.wind===0);
 for(let i=0;i<120;i++)tick({});
 assert.ok(fx.heat<.01&&fx.shine<.01&&fx.flash<.01);
 tick(hit);tick({});
 assert.ok(fx.star>paused.star&&fx.volley>paused.volley&&fx.wind>0);
 for(const [controls,reducedMotion] of [[{events:0,attacks:0},false],[{},true]]){
  const s={};
  factoryTick(s,{traveler:'0'},{...hit,reducedMotion},controls);
  const muted=s.works.sound;
  assert.equal(muted.bursts.length,0);
  assert.ok(muted.heat>0&&muted.star<0&&muted.gust<0&&muted.volley<0);
 }
});
