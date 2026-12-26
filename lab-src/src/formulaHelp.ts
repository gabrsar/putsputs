import { localEntry, type Entry } from './reference';
import { translate } from './i18n';
import { referenceText } from './referenceText';

// Illustrative plots, sampled over a useful input range and scaled to fit the thumbnail.
const curves:Record<string,(x:number)=>number> = {
  sin:x=>Math.sin((x+1)*Math.PI), cos:x=>Math.cos((x+1)*Math.PI), tan:x=>Math.tan(x*1.35),
  asin:Math.asin, acos:Math.acos, atan:Math.atan, abs:Math.abs, sqr:x=>x*x,
  sqrt:x=>Math.sqrt(x+1), exp:x=>Math.exp(x*2), log:x=>Math.log(x+1.05),
  log2:x=>Math.log2(x+1.05), log10:x=>Math.log10(x+1.05), exp2:x=>2**(x*3),
  floor:x=>Math.floor(x*2.8), int:x=>Math.floor(x*2.8), ceil:x=>Math.ceil(x*2.8),
  sign:Math.sign, sigmoid:x=>1/(1+Math.exp(-6*x)), fract:x=>x*2-Math.floor(x*2),
  step:x=>Number(x>=0), smoothstep:x=>.5+.75*x-.25*x**3, clamp:x=>Math.min(.5,Math.max(-.5,x)),
  min:x=>Math.min(.3,x), max:x=>Math.max(-.3,x), above:x=>Number(x>0), below:x=>Number(x<0),
};
export function curvePath(item:Entry) {
  const fn=item.name==='sqrt' && item.address.tab==='frame' ? (x:number)=>Math.sqrt(Math.abs(x)) : curves[item.name];
  if(!fn) return '';
  const values=Array.from({length:81},(_,i)=>fn(i/40-1));
  const lo=Math.min(...values), scale=24/(Math.max(...values)-lo);
  return values.map((v,i)=>(i?'L':'M')+i+' '+(28-(v-lo)*scale).toFixed(1)).join('');
}

export function showHelp(root:HTMLElement,item:Entry) {
  const localized = localEntry(item);
  root.replaceChildren();
  root.className='formula-help';
  const title=document.createElement('strong');
  title.dir = 'auto';
  title.textContent=localized.syntax;
  const text=document.createElement('p');
  text.textContent=localized.description;
  const sample=document.createElement('code');
  sample.dir = item.call ? 'ltr' : 'auto';
  sample.textContent=localized.call ?? localized.typical;
  const path=curvePath(item);
  if(path) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','-2 0 84 32');
    svg.setAttribute('aria-hidden','true');
    const grid=document.createElementNS(ns,'path');
    grid.setAttribute('class','formula-grid');
    grid.setAttribute('d','M0 4H80 M0 16H80 M0 28H80 M0 4V28 M20 4V28 M40 4V28 M60 4V28 M80 4V28');
    const line=document.createElementNS(ns,'path');
    line.setAttribute('class','formula-curve');
    line.setAttribute('d',path);
    line.setAttribute('pathLength','1');
    svg.append(grid,line);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const cursor=document.createElementNS(ns,'circle');
      cursor.setAttribute('class','formula-cursor');
      cursor.setAttribute('r','1.9');
      const motion=document.createElementNS(ns,'animateMotion');
      motion.setAttribute('path',path);
      motion.setAttribute('dur','3.8s');
      motion.setAttribute('calcMode','paced');
      motion.setAttribute('repeatCount','indefinite');
      cursor.append(motion);
      svg.append(cursor);
    }
    const chart=document.createElement('div');
    chart.className='formula-chart';
    chart.append(svg);
    const axes=document.createElement('span');
    axes.textContent=translate(referenceText.group.axes);
    chart.append(axes);
    root.append(title,chart);
  }
  else root.append(title);
  root.append(text,sample);
}
