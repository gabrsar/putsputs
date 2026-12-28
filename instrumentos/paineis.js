'use strict';
const $=s=>document.querySelector(s),canvas=$('canvas'),g=canvas.getContext('2d',{alpha:false});
const W=1560,H=600;
canvas.width=2340;canvas.height=900;g.scale(1.5,1.5);
const bg=g.createLinearGradient(0,0,0,H);
bg.addColorStop(0,'#15171a');bg.addColorStop(1,'#060709');
const [title,info,status]=['Percurso até 0 VU','A linha pontilhada mostra o sinal já detectado. Arraste a régua para medir a posição a cada instante.','60 quadros/s  /  reprodução a ¼ da velocidade · 100% = 0 VU'];
$('#name').textContent=title;$('#info').textContent=info;$('#status').textContent=status;
canvas.setAttribute('aria-label',title+'. '+info);
const duration=$('#duration');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,clock=0,prev=0,rows;
function trace(){
 const small=canvas.clientWidth<670;
 const left=small?190:112,right=small?1440:1512,top=56,base=small?490:515;
 const x=ms=>left+(right-left)*ms/1400,y=v=>base-(base-top)*v;
 const line=(a,b,c,d,color,width=1)=>{
  g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.strokeStyle=color;g.lineWidth=width;g.stroke();
 };
 const label=(v,a,b)=>{g.fillStyle='#c6c7cc';g.fillText(v,a,b)};
 g.font=small?'46px monospace':'25px monospace';g.textAlign='right';
 for(let i=0;i<=4;i+=small?2:1){
  const h=y(i/4);line(left,h,x(1400),h,'#434449');label(i*25+'%',left-15,h+7);
 }
 g.textAlign='center';
 for(let i=0;i<=1400;i+=small?350:200){
  line(x(i),top,x(i),base,'#323438');label(i||'0 ms',x(i),small?572:564);
 }
 g.setLineDash([8,9]);
 line(left,base,left,top,'#eee',2);line(left,top,x(+duration.value),top,'#eee',2);
 line(x(+duration.value),top,x(+duration.value),base,'#eee',2);
 line(x(+duration.value),base,x(1400),base,'#eee',2);g.setLineDash([]);
 const colors=['','#63e3c0','#ff9c65','#c4afff'];
 const i=Math.round(clock*.06),row=rows[i];
 line(x(row[0]),29,x(row[0]),base+15,'#ffffff8a',2);
 for(let k=1;k<=3;k++){
  g.beginPath();for(const r of rows)g.lineTo(x(r[0]),y(r[k]));
  g.strokeStyle=colors[k];g.lineWidth=4;g.stroke();
  g.beginPath();g.arc(x(row[0]),y(row[k]),8,0,Math.PI*2);g.fillStyle=colors[k];g.fill();
 }
 $('output').textContent=Math.round(row[0])+' ms';
 document.querySelectorAll('.legend b').forEach((v,i)=>{
  v.textContent=(100*row[i+1]).toFixed(1).replace('.',',')+'%';
 });
}
function render(){
 g.fillStyle=bg;g.fillRect(0,0,W,H);trace();
}
function pause(value){
 paused=value;$('#pause').textContent=value?'Retomar':'Pausar';
}
function resetTrace(){
 clock=0;$('#scrub').value=0;rows=PutsVFD.ensaio(+duration.value);
}
function animate(now){
 const dt=prev?Math.min(.12,(now-prev)/1000):0;prev=now;
 if(!paused){clock=(clock+250*dt)%1400;$('#scrub').value=clock;render()}
 requestAnimationFrame(animate);
}
duration.onchange=()=>{resetTrace();pause(false);render()};
$('#pause').onclick=()=>pause(!paused);
$('#scrub').oninput=e=>{pause(true);clock=+e.target.value;render()};
addEventListener('resize',render);
addEventListener('keydown',e=>{
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();pause(!paused)}
});
resetTrace();pause(paused);render();requestAnimationFrame(animate);
