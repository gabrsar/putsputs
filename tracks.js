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
   name:'Visual Huricane',genre:'PutsPuts · 126 BPM',
   author:'Edição de Flower In A Hurricane · Justice, Tame Impala, SZA & King Gizzard & The Lizard Wizard',
   duration:60.95238095238,loop:true,file:'./assets/audio/visual-huricane.flac',
   license:'Todos os direitos reservados',source:'https://www.youtube.com/watch?v=JWxoRY7AFSw'
  },
  'hurricane-edit':{
   name:'Flower In A Hurricane · PutsPuts Edit',
   author:'Justice, Tame Impala, SZA & King Gizzard & The Lizard Wizard',
   duration:38.095238,license:'Todos os direitos reservados',
   source:'https://www.youtube.com/watch?v=JWxoRY7AFSw'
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

// Opt-in comparison for the local player and tutorial.
if (['localhost','127.0.0.1','[::1]'].includes(window.location?.hostname)) {
  const key = new URLSearchParams(window.location.search).get('track');
  const mixes = new Map([
    ['visual-huricane-camadas', 'Camadas'],
    ['visual-huricane-solos', 'Solos'],
    ['visual-huricane-pulso', 'Pulso'],
    ['visual-huricane-turbina', 'Turbina'],
    ['visual-huricane-encaixe', 'Encaixe'],
    ['visual-huricane-arranque', 'Arranque'],
    ['visual-huricane-impacto', 'Impacto'],
    ['visual-huricane-signature', 'Signature'],
    ['visual-huricane-bloom', 'Bloom (remix local)'],
    ['visual-huricane-base01', 'Base 01'],
    ['visual-huricane-motor', 'Motor (remix local)'],
    ['visual-huricane-continuo', 'Sweep contínuo']
  ]);
  if (mixes.has(key)) {
    window.PutsTracks[key] = {
      ...window.PutsTracks['visual-huricane'],
      ...(key === 'visual-huricane-solos' ? {
        author: window.PutsTracks['visual-huricane'].author + ' · Piano e violino da VSCO 2 CE (Simon Dalzell e Sam Gossner)'
      } : {}),
      ...(key === 'visual-huricane-base01' ? { duration: 8 * 4 * 60 / 126 } : {}),
      ...(key === 'visual-huricane-motor' ? { duration: 16 * 4 * 60 / 126 } : {}),
      ...(['visual-huricane-signature', 'visual-huricane-base01'].includes(key) ? {
        author: 'PutsPuts · composição original',
        license: 'Versão local para avaliação',
        source: ''
      } : {}),
      name: 'Visual Huricane - ' + mixes.get(key),
      file: './assets/audio/' + key + '.flac'
    };
    if (window.PutsOnboarding) window.PutsOnboarding.track = key;
  }
}
