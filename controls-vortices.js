// Bouncing Balls inputs bound to the JS pixel equations by putsPixelInputs.
globalThis.VortexFields=[
 {name:'vortexOpening',label:'Abertura dos vórtices',group:'shader',unit:' unid. da cena',
  value:.075,min:-.05,max:.25,step:.001,suggested:{min:.02,max:.15},openMin:true,openMax:true,
  hint:'Afasta os polos da torção em volta das bolas e alarga a área afetada. Zero junta os polos. Valores negativos amortecem a torção.'},
 {name:'vortexQ16Gain',label:'Ganho do primeiro vórtice',group:'shader',unit:'×',
  value:25,min:-125,max:125,step:.1,suggested:{min:-50,max:50},openMin:true,openMax:true,
  hint:'Muda a torção do rastro ao redor de uma das bolas em movimento. Zero apaga essa torção e valores negativos trocam seu sentido.'},
 {name:'vortexQ18Gain',label:'Ganho do segundo vórtice',group:'shader',unit:'×',
  value:25,min:-125,max:125,step:.1,suggested:{min:-50,max:50},openMin:true,openMax:true,
  hint:'Muda a torção do rastro ao redor da outra bola em movimento. Zero apaga essa torção e valores negativos trocam seu sentido.'}
];
