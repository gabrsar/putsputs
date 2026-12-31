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
  ['local-forecast','Local Forecast',165.224,'USUAN1300010',undefined,false],
  ['the-descent','The Descent',191.765,'USUAN1200094',undefined,false],
  ['funkorama','Funkorama',201.456,'USUAN1100474',undefined,false],
  ["night-of-the-owl", "Night of the Owl", 233, "USUAN1100597",undefined,false]
 ];
 const macLeodTracks=Object.fromEntries(entries.map(([key,name,duration,isrc,genre,preview])=>[key,{
  name,duration,author,license,licenseUrl,genre,preview,
  source:`https://incompetech.com/music/royalty-free/index.html?isrc=${isrc}`,
  credit:`${name} — ${author} (incompetech.com) · ${license}`
 }]));
 window.PutsTracks={
  'pulso-v11':{
   name:'Pulso',genre:'Trilha original do PutsPuts',duration:76.190476,
   file:'./assets/audio/pulso-v11.flac',loop:true
  },
  'visual-huricane':{
   name:'See Your Music - Demo',duration:60.952381,
   file:'./assets/audio/visual-huricane.flac',loop:true
  },
  'neon-128':{
   name:'Neon 128',genre:'Synth-pop · 128 BPM',
   author:'Composição de Gabriel Saraiva',duration:60,file:'./assets/audio/neon-128.wav',loop:true
  },
  'neon-baile-128':{
   name:'Neon Baile 128',genre:'Funk · synth-pop · 128 BPM',
   author:'Composição de Gabriel Saraiva',duration:60,file:'./assets/audio/neon-baile-128.wav',loop:true
  },
  'fosforo-ignicao':{
   name:'Fósforo (Ignição)',genre:'Trilha original do PutsPuts',
   author:'Composição de Gabriel Saraiva',duration:64,file:'./assets/audio/fosforo-ignicao.mp3',loop:true
  },
  'sem-chao':{
   name:'Sem chão',genre:'Acid techno',duration:67.25,
   author:'PutsPuts · Sound',file:'./assets/audio/sem-chao.mp3'
  },
  'contramao':{
   name:'Contramão',genre:'Rave · breakbeat',duration:70.9,
   author:'PutsPuts · Sound',file:'./assets/audio/contramao.mp3'
  },
  'mau-contato':{
   name:'Mau contato',genre:'Eletrônica experimental',duration:61.2,
   author:'PutsPuts · Sound',file:'./assets/audio/mau-contato.mp3'
  },
  'ferrugem-eletrica':{
   name:'Ferrugem elétrica',genre:'Country blues · cyber bass',duration:70.56,
   author:'PutsPuts · Sound',file:'./assets/audio/ferrugem-eletrica.mp3'
  },
  'primeiro-contato':{
   name:'Primeiro contato',genre:'Ficção científica',duration:76.35,
   author:'PutsPuts · Sound',file:'./assets/audio/primeiro-contato.mp3'
  },
  'o-ultimo-degrau':{
   name:'O último degrau',genre:'Música de câmara',duration:74.99,
   author:'PutsPuts · Sound',file:'./assets/audio/o-ultimo-degrau.mp3'
  },
  'requiem-em-la-menor':{
   name:'Réquiem em Lã menor',genre:'Orquestral · eletrônica',duration:90,
   author:'PutsPuts · Sound',file:'./assets/audio/requiem-em-la-menor.mp3'
  },
  'fissao-em-la-menor':{
   name:'Fissão em Lã menor',genre:'Orquestral · cordas',duration:90,
   author:'PutsPuts · Sound',file:'./assets/audio/fissao-em-la-menor.mp3'
  },
  'grieg-mountain-king':{
   name:'Grieg · In the Hall of the Mountain King',genre:'Peer Gynt · Op. 46, IV',duration:144.768979,
   author:'Edvard Grieg · Redução do PutsPuts',
   license:'Obra em domínio público · amostras CC0',source:'https://imslp.org/wiki/Peer_Gynt_Suite_No.1,_Op.46_(Grieg,_Edvard)#IMSLP912194',
   credit:'Edvard Grieg · Execução virtual do PutsPuts com instrumentos VSCO 2 CE (CC0)',file:'./assets/audio/grieg-mountain-king.mp3'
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
 const sounds=[
  ['cafe','Café','M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M2 22h18M7 6Q5 4 7 2m5 4q-2-2 0-4'],
  ['bar','Bar','M2 5h20L12 15ZM7 10h10M12 15v7m-5 0h10M16 8l4-6'],
  ['office','Escritório','M3 21V4h12v17m0-12h6v12H2M7 8h1m3 0h.2M7 12h1m3 0h.2M8 21v-5h3v5'],
  ['train','Trem','M5 16V5q0-3 7-3t7 3v11q0 3-3 3H8q-3 0-3-3ZM5 6h14M5 12h14M12 6v6M8 15h1m6 0h1M8 19l-3 3m11-3 3 3'],
  ['rain','Chuva','M6 14a4 4 0 1 1 1-8 6 6 0 0 1 11 3 3 3 0 0 1 0 6M9 13l-2 6m7-6-3 9m7-4-1 3'],
  ['storm','Tempestade','M6 15a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 0 1 1 8M13 9l-5 7h4l-1 6 5-8h-4Z'],
  ['stream','Riacho','M3 4h12q8 2-2 6T12 21H3Q-1 17 9 13T8 6H3M17 16l4 4'],
  ['sea','Ondas do mar','M2 15Q6 9 10 15T18 15Q20 12 22 14M2 20Q6 14 10 20T18 20Q20 17 22 19M2 10Q9-2 18 6q-7-1-4 5'],
  ['birds','Passarinhos','M2 19q4-3 6-9l5-1a4 4 0 0 1 8-2l2 2-3 1q-2 11-18 9ZM7 16l6-4m4-5h.2M11 19l-1 3m5-4-1 3'],
  ['night','Grilos à noite','M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12ZM17 2v8m-4-4h8m-1 5v3m-1.5-1.5h3'],
  ['wind','Vento','M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M3 16h10a3 3 0 1 1-3 3'],
  ['boat','Barco','M12 2v13H3ZM15 6l6 9h-6ZM2 18h20l-4 4H6Z'],
  ['fire','Fogueira','M12 2c1 6-7 8-7 13a7 7 0 0 0 14 0c0-3-1-6-3-7l-1 4Q16 6 12 2ZM12 14q-6 7 0 8 6-1 0-8Z'],
  ['brown-noise','Ruído marrom','M2 12Q7 1 12 12T22 12'],
  ['pink-noise','Ruído rosa','M2 12Q4 2 7 12T12 12T17 12T22 12'],
  ['white-noise','Ruído branco','M2 12h2l2-7 2 14 2-12 2 10 2-14 2 18 2-14 2 5h2']
 ];
 window.PutsAmbiences=Object.fromEntries(sounds.map(([id,name,icon])=>[
  id,{name,icon,file:'./assets/audio/'+id+'.mp3?v='+(id==='cafe'?3:2)}
 ]));
})();
