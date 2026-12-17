(() => {
 const author='Kevin MacLeod';
 const license='CC BY 4.0';
 const licenseUrl='https://creativecommons.org/licenses/by/4.0/';
 const entries=[
  ['cipher','Cipher',231.262,'USUAN1100844','Eletrônica'],
  ['heroic-age','Heroic Age',97,'USUAN1100848','Épica · aventura',false],
  ['cool-rock','Cool Rock',209,'USUAN1100279','Rock',false],
  ['bossa-antigua','Bossa Antigua',283,'USUAN1700069','Bossa nova',false],
  ['itty-bitty-8-bit','Itty Bitty 8 Bit',194,'USUAN1100764','8-bit · keygen',false],
  ['easy-jam','Easy Jam',0,'USUAN1100245','Reggae suave',false],
  ['local-forecast','Local Forecast',165.224,'USUAN1300010'],
  ['the-descent','The Descent',191.765,'USUAN1200094'],
  ['funkorama','Funkorama',201.456,'USUAN1100474'],
  ["night-of-the-owl", "Night of the Owl", 233, "USUAN1100597"]
 ];
 const macLeodTracks=Object.fromEntries(entries.map(([key,name,duration,isrc,genre,preview])=>[key,{
  name,duration,author,license,licenseUrl,genre,preview,
  source:`https://incompetech.com/music/royalty-free/index.html?isrc=${isrc}`,
  credit:`${name} — ${author} (incompetech.com) · ${license}`
 }]));
 window.PutsTracks={
  'visual-huricane':{
   name:'See Your Music - Demo',duration:60.952381,
   file:'./assets/audio/visual-huricane.flac',loop:true
  },
  'fosforo-ignicao':{
   name:'Fósforo (Ignição)',genre:'Trilha original do PutsPuts',
   author:'ChatGPT',duration:64,file:'./assets/audio/fosforo-ignicao.mp3',loop:true
  },
  'see-sound':{
   name:'Twinkle Twinkle Little Star',translate:true,
   author:'Alan Sim · transcrição',duration:23.928163,preview:false,
   file:'./assets/audio/twinkle-little-star.ogg',
   license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',
   source:'./assets/audio/twinkle-little-star.txt'
  },
  'beethoven-five':{
   name:'Beethoven · 5ª Sinfonia (Allegro con brio)',
   author:'Skidmore College Orchestra',
   duration:500.115,
   license:'Domínio público',
   source:'https://commons.wikimedia.org/wiki/File:Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg'
  },
  'vivaldi-spring':{
   name:'Vivaldi · As Quatro Estações: Primavera (Allegro)',
   author:'John Harrison · Wichita State University Chamber Players',
   duration:215.28,
   license:'CC BY-SA 4.0 · obra em domínio público',
   licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
   source:'https://commons.wikimedia.org/wiki/File:Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga',
   credit:'Antonio Vivaldi · John Harrison (violino), Wichita State University Chamber Players (CC BY-SA 4.0)',
   file:'./assets/audio/vivaldi-spring.mp3',
   preview:false
  },
  'chopin-nocturne':{
   name:'Chopin · Noturno nº 2 em Mi bemol, Op. 9',
   author:'Frank Levy',
   duration:271,
   license:'Domínio público',
   source:'https://commons.wikimedia.org/wiki/File:Nocturne_in_E_flat_major,_Op._9_no._2.mp3',
   credit:'Frédéric Chopin · Frank Levy (gravação em domínio público)',
   file:'https://upload.wikimedia.org/wikipedia/commons/8/82/Nocturne_in_E_flat_major%2C_Op._9_no._2.mp3',
   preview:false
  },
  ...macLeodTracks
 };
})();
