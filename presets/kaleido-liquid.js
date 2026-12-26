// @element-color 169
// Caleidoscópio · mandala líquida — A música conduz a mutação entre espelhos líquidos e pétalas.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height;
const {mutation=1,trail=1,glow=1,model=0}=a.presetParams??{};
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const value=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const region=(lo,hi)=>{let sum=0,n=0;bands.forEach((g,i)=>{if(g.low<hi&&g.high>lo){sum+=strengths[i];n++;}});return sum/Math.max(1,n);};
const low=region(25,250),mid=region(250,4000),high=region(4000,22000),loud=Math.max(0,...strengths);
const trend=a.music?.trend||0;
const audioDt=Math.min(.08,Math.max(0,a.analysisDt??dt));
s.current=(s.current??0)+(Math.max(-1,Math.min(1,trend))-(s.current??0))*(1-Math.exp(-audioDt/.58));
const undertow=a.reducedMotion?0:Math.max(0,-s.current);
const wave=u=>{const v=a.waveform||[];return v.length?v[Math.min(v.length-1,Math.floor(clamp(u)*v.length))]||0:0;};
const weather=Math.max(0,Math.sin(t*(a.presetParams?.weatherPace??.11)+(a.seed||1337)*.001));
const layer=key=>{
 s.layers??={};let g=s.layers[key];
 if(!g){g=s.layers[key]=p.createGraphics(w,h);g.pixelDensity(a.pixelDensity??1);g.clear();s.dispose=()=>{for(const v of Object.values(s.layers))v.remove();};}
 if(g.width!==w||g.height!==h)g.resizeCanvas(w,h);
 return g;
};
const fresh=()=>{const g=layer('ink');g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.RGB,255);return g;};
const present=(g,ttl=.7,bloom=4)=>{
 const trail=layer('history');trail.resetMatrix();trail.blendMode(p.BLEND);trail.colorMode(p.RGB,255);
 const c=trail.drawingContext;c.save();try{c.setTransform(trail.pixelDensity(),0,0,trail.pixelDensity(),0,0);c.globalCompositeOperation='copy';c.filter='blur(.35px)';c.drawImage(trail.canvas,0,0,w,h);}finally{c.restore();}
 trail.background(3,6,12,255*(1-Math.exp(-dt/ttl)));window.avsDecayHistory?.(trail,dt);trail.image(g,0,0,w,h);
 p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.background(3,6,12);p.imageMode(p.CORNER);
 const ctx=p.drawingContext;ctx.save();try{p.image(trail,0,0,w,h);if(glow>0){ctx.globalCompositeOperation='lighter';ctx.filter='blur('+bloom+'px)';ctx.globalAlpha=Math.min(1,.135*glow);ctx.drawImage(trail.canvas,0,0,w,h);}}finally{ctx.restore();}
};
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

s.mutationPhase=(s.mutationPhase??0)+dt*mutation*(.13+low*.21);
const target=(model&1)?0:(model&2)?1:clamp(.5+.7*Math.sin(s.mutationPhase)+mid*.16);
s.petalMix=(s.petalMix??0)+(target-(s.petalMix??0))*(1-Math.exp(-dt/(a.presetParams?.petalTransition??.45)));
// As viradas da frase invertem gradualmente a corrente da tinta.
s.flowAngle=((s.flowAngle??t*.08)+dt*(a.presetParams?.flowRate??1)*(model&4?-.18:.08-.21*undertow))%(Math.PI*2);
const g=fresh();g.translate(w/2,h/2);g.rotate(s.flowAngle);g.colorMode(p.HSB,360,100,100,255);g.noFill();
const radius=Math.hypot(w,h)*(.60+low*.04+loud*.02)*(a.presetParams?.foldScale??1);
const shared={...window.avsFoldPulse(a,s,low),elementHue:a.elementHue,radius,time:t,value,mids:mid,highs:high,wave,silk:false,petals:s.petalMix};
if(s.petalMix<.995)window.avsNestedKaleido(g,p,{...shared,count:8,frameAlpha:(1-s.petalMix)*Math.min(1,dt*60)});
if(s.petalMix>.005)window.avsNestedKaleido(g,p,{...shared,count:12,frameAlpha:s.petalMix*Math.min(1,dt*60)});
present(g,Math.max(.001,(.24+weather*.32)*trail*(model&8?1.65:1+.48*undertow)),5+high*3+(model&8?5:0));
