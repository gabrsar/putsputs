// Degrau de amplitude já detectada, em unidades de 0 VU. A comparação
// normaliza o percurso e mantém os subpassos dos dois presets a cada quadro.
(function (V) {
 function bancada(calm=false){
  const signal=V.signals(), plate=V.plate(1);
  signal.setModel('studio');
  plate.segment([0,0,1,1],null,'mint',0);
  const hardware=V.hardware(plate.cells,1);
  const options={instrument:1,calm,age:0,instability:0,vibration:0,persistence:1};
  let angle=-.9, velocity=0, x=0, v=0;
  return (level,dt)=>{
   signal.update({level:level*V.referenceLevel},dt,1,calm);
   hardware.update(signal,dt,options);
   // Mesmo passo semi-implícito do Analog Rhythm. Conferido contra o
   // uniforme WebGL do preset em tests/instrumentos-browser.cjs.
   const n=Math.ceil(dt*160),h=dt/n;
   for(let i=0;i<n;i++){
    velocity+=h*(620*(1.8*signal.vu[0]-.9-angle)-36*velocity);
    angle=Math.max(-.93,Math.min(.93,angle+velocity*h));
   }
   // Referência escolhida para t99 = 300 ms e ultrapassagem de 1,25%.
   // Solução exata de x'' + 2ζω x' + ω²(x-u) = 0 para entrada constante.
   const w=13.51192, a=.81271698643*w, b=Math.sqrt(w*w-a*a);
   const y=x-level, decay=Math.exp(-a*dt), c=Math.cos(b*dt), s=Math.sin(b*dt)/b;
   x=level+decay*(y*c+(v+a*y)*s);
   v=decay*(v*c-(a*v+w*w*y)*s);
   if(x<0){x=v=0;}
   return [hardware.needles[0]/.75,(angle+.9)/1.35,x];
  };
 }
 function ensaio(duration=600,hz=60,calm=false){
  const tick=bancada(calm), rows=[[0,0,0,0]];
  const count=Math.round(1.4*hz);
  for(let i=1;i<=count;i++){
   rows.push([i*1000/hz,...tick(i<=Math.round(duration*hz/1000)?1:0,1/hz)]);
  }
  return rows;
 }
 V.ensaio=ensaio;
 V.bancada=bancada;
})(window.PutsVFD);
