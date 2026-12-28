// node scripts/medir-vu.cjs   —   ensaio após detecção, ganho unitário.
global.window=global;
require('../vfd-core.js');
require('../instrumentos/resposta.js');
const V=window.PutsVFD;
for(const hz of [30,60,120]){
 const up=V.ensaio(600,hz), short=V.ensaio(50,hz);
 const slow=V.ensaio(600,hz,true);
 const data=[], burstMs=Math.round(50*hz/1000)*1000/hz;
 for(const [k,name] of ['Studio','Analog','Referência','Studio reduzido'].entries()){
  const j=k===3?1:k+1, rows=k===3?slow:up;
  const rise=rows.slice(0,.6*hz+1),fall=rows.slice(.6*hz);
  const ms=(list,fn)=>list.find(row=>fn(row[j]))?.[0]-list[0][0];
  const peak=list=>list.reduce((a,b)=>a[j]>b[j]?a:b);
  const pct=x=>+(x*100).toFixed(2);
  const burst=peak(k===3?V.ensaio(50,hz,true):short);
  data.push({hz,name,t10:Math.round(ms(rise,x=>x>=.1)),t50:Math.round(ms(rise,x=>x>=.5)),t90:Math.round(ms(rise,x=>x>=.9)),t99:Math.round(ms(rise,x=>x>=.99))||">600",max:pct(peak(rise)[j]),tMax:Math.round(peak(rise)[0]),t1fall:Math.round(ms(fall,x=>x<=.01)),min:pct(Math.min(...fall.map(r=>r[j]))),burstMs:+burstMs.toFixed(1),burst:pct(burst[j]),tBurst:Math.round(burst[0])});
 }
 console.table(data);
}
