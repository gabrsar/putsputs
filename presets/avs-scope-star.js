// @putsputs-full-resolution
// AVS OSCILLOSCOPE STAR / releitura de superscope com simetria.
/* global p, a, s */
const dt=Math.min(a.dt||1/60,.06),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const loud=strengths.length?Math.max(...strengths):0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const high=region(4000,22000);
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);


if(!s.ink){
 s.ink=p.createGraphics(w,h);s.ink.pixelDensity(a.pixelDensity??1);
 s.dispose=()=>s.ink.remove();
}
const g=s.ink;
if(g.width!==w||g.height!==h)g.resizeCanvas(w,h);
g.clear();g.resetMatrix();
g.translate(w/2,h/2);g.rotate(Math.sin(t*.29)*(a.presetParams?.starSway??.17));
g.noFill();g.colorMode(p.HSB,360,100,100,255);
const R=Math.hypot(w,h)*(a.presetParams?.starScale??0.41),waveform=a.waveform||[],n=waveform.length;
const energy=region(25,4000);
s.spacing??=.50;
const target=clamp(.53+high*.66-low*.63+(a.music?.trend??0)*.24);
s.spacing+=(target-s.spacing)*(1-Math.exp(-dt/.68));
const shapes=[5,7,4,9,6,8],palettes=[192,306,31,263,157];
const chapter=t*.16,step=Math.floor(chapter),fraction=chapter-step;
const blend=clamp((fraction-.52)/.48);
const morph=blend*blend*(3-2*blend);
// Keep the opening motif. Later phrases permute the four inner figures,
// always returning via eight to five points without an adjacent repeat.
function petalsAt(index){
 const cycle=Math.floor(index/6),slot=index%6;
 if(!cycle||slot===0||slot===5)return shapes[slot];
 const offset=(cycle+(a.seed??1337)%4)%4;
 return shapes[1+(offset+(cycle%2?5-slot:slot-1))%4];
}
const petals=petalsAt(step),nextPetals=petalsAt(step+1);
const startHue=palettes[step%palettes.length];
const turn=(palettes[(step+1)%palettes.length]-startHue+540)%360-180;
const hue=(startHue+turn*morph+360)%360;
const options=a.presetParams?.model??0;
const pitch=.15+.14*Math.sin(t*.27),yaw=t*(a.presetParams?.starLobeSpin??.22);
// All six strands see the same waveform, spectrum and petal envelope.
const profile=s.profile??=new Float64Array(721);
for(let j=0;j<=720;j++){
  const theta=j/720*Math.PI*2,u=j/720,v=u<=.5?u*2:2-u*2;
  const at=v*Math.max(0,n-1),i=Math.floor(at);
  const wave=(waveform[i]||0)*(1-at+i)+(waveform[i+1]||0)*(at-i);
  const position=v*Math.max(0,strengths.length-1),bin=Math.floor(position),f=position-bin;
  const note=valueAt(bin)*(1-f)+valueAt(bin+1)*f;
  const lobe=(1-morph)*Math.cos(theta*petals+yaw)+morph*Math.cos(theta*nextPetals+yaw);
  profile[j]=.49+lobe*((a.presetParams?.starLobeDepth??.16)+energy*.12)+wave*(a.presetParams?.starWaveGain??1)*(.29+high*.23)+note*.12;
}
for(let strand=5;strand>=0;strand--){
 const silk=.5+.5*Math.cos(t*.46-strand*.83);
 const alpha=(.20+energy*.80)*(strand===0?240:105-strand*8);
 g.stroke((hue+strand*18)%360,strand?84:38,strand?74+silk*15:100,alpha);
 g.strokeWeight(strand===0?1.9:.87+silk*.32);g.beginShape();
 for(let j=0;j<=720;j++){
  const theta=j/720*Math.PI*2;
  const radius=R*(profile[j]+strand*(.008+s.spacing*.030));
  // The second harmonic crosses the center twice. Twist each strand by its radius.
  const angle=theta+(options&2?(radius/R-.45)*1.35+strand*.075:0);
  const x=Math.cos(angle)*radius,y=options&1?Math.sin(2*angle)*radius*.64:Math.sin(angle)*radius;
  const perspective=1/(1+y/R*pitch+strand*(.015+s.spacing*.036));
  g.vertex(x*perspective,y*perspective*.84+strand*R*s.spacing*.018);
 }
 g.endShape(p.CLOSE);
}
window.avsCompositeFeedback(p,a,s,g,(a.presetParams?.starTrail??1.65),9,dt,.62,{rotation:.14+low*.30,x:.25+low*.14,y:.12+high*.16},true);
