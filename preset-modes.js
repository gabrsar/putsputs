// Shared IDs are permanent. Local IDs belong to a preset, including in shared links.
const PresetModes=(()=>{
 const styleIds=['original','calm','vivid','night','prismatic'];
 const palettes=['original','dynamic','sepia','gray','dither','night','custom'];
 // Per-scene night exposure, then optional five-point sRGB palette.
 // The latter runs only on presentation, never on the history or feedback texture.
 const night={
  'analog-rhythm':[.43,'000000 21150f 50321e 80542e b88751'],
  'antese':[.53,'000000 08201f 12453f 237268 69a99a'],
  'asas-de-luz':[.53,'000000 071c19 10473c 237965 69b49a'],
  'aurora':[.68,'000000 0a1921 123c3b 256b5b 6ba394'],
  'aurum-vivo':[.53,'000000 19212a 3d4650 74675a b49a74'],
  'avs-bass-spin':[.43,'000000 29132f 59305c 905078 c48b9d'],
  'avs-dot-plane':[.43,'000000 1b1231 412568 70449c aa82c4'],
  'avs-roto-feedback':[.32],
  'avs-scope-star':[.32,'000000 101d35 294773 4f79a5 93aec6'],
  'cais-de-uma-lasca':[.32,'000000 1c2328 41494a 716d5f aba38a'],
  'cloud-creatures':[.32,'000000 172637 354b60 687d8b a0adb0'],
  'color-additive':[.53],
  'cosmic-pop':[.32,'000000 261743 554074 8e6393 d69cb2'],
  'couch-jacquard':[.32,'000000 252a23 4f5543 82795e b2a080'],
  'dog-friendly':[.68,'000000 101d38 273b67 526389 a09b9a'],
  'embroidery-hoop':[.32],
  'fabrica':[.43,'000000 202625 484c44 7b7460 b1a284'],
  'fft-playground':[.43],
  'fractal-julia':[.43,'000000 0d2424 20504c 478078 95b4a8'],
  'frente-de-choque':[.43,'000000 1a221a 3c4a37 697963 a1ae94'],
  'frequencia-materia':[.43,'000000 09211e 164c42 318575 83bcaa'],
  'guitar-resonance':[.43,'000000 251b17 513c2c 826343 b3956b'],
  'handdrawn-garden':[.32],
  'hyperdrive':[.43,'000000 102724 25534e 4c8178 90b4a9'],
  'infinity-ribbon':[.53],
  'kaleido-glass':[.43],
  'kaleido-liquid':[.43],
  'kaleido-pintura':[.43],
  'kaleido-silk':[.32,'000000 1c1734 443562 735d8b a99ab5'],
  'mandelbrot-dive':[.43,'000000 111a32 273b69 5565a0 a3a1c8'],
  'milkdrop-acid-wiring':[.32,'000000 201b0b 49401a 796b32 b7a65d'],
  'milkdrop-alien-fish-pond':[.32,'000000 092016 164831 28734e 65ad7a'],
  'milkdrop-alien-web-bouncer':[.32,'000000 0c1b2a 1d405a 396c89 83a7bd'],
  'milkdrop-area-51':[.32,'000000 081e20 124743 28756d 70b2a6'],
  'milkdrop-artificial-poles':[.32,'000000 081e20 124743 28756d 70b2a6'],
  'milkdrop-astral-projection':[.43,'000000 1b1d0d 3c4220 68703a a0a76c'],
  'milkdrop-atom-smasher':[.32,'000000 260e09 592014 903d21 cb7543'],
  'milkdrop-blue-light-condition':[.32,'000000 1b1026 3d2851 6b4a7c a984b4'],
  'milkdrop-bouncing-balls-double-mindblob-neon':[.32,'000000 1e1025 462447 784273 ad7ba4'],
  'milkdrop-cauldron-painterly-2':[.43,'000000 24121c 512a3e 84506a bd8b9e'],
  'milkdrop-charisma':[.53,'000000 0a2026 194851 31737d 79b1b6'],
  'milkdrop-diamond-cutter-camille':[.43],
  'milkdrop-enterstate':[.53,'000000 0a2026 194851 31737d 79b1b6'],
  'milkdrop-extreme-heat':[.53,'000000 260e09 592014 903d21 cb7543'],
  'milkdrop-fractaldrop-triple-mix':[.43,'000000 1b1d0d 3c4220 68703a a0a76c'],
  'milkdrop-ghost-city':[.32,'000000 211611 4d3021 7d5034 b98b61'],
  'milkdrop-glass-eddy':[.32,'000000 0c1b2a 1d405a 396c89 83a7bd'],
  'milkdrop-glowsticks-v2-05-and-proton-lights':[.32,'000000 0a152d 1b315c 34548d 7692bb'],
  'milkdrop-harmonic-lissajous-attractor':[.32,'000000 1b1026 3d2851 6b4a7c a984b4'],
  'milkdrop-hurricane-nightmare-posterize-mix':[.32],
  'milkdrop-infinity-2010-update':[.68,'000000 1b1d0d 3c4220 68703a a0a76c'],
  'milkdrop-infused-with-the-spiral':[.32,'000000 24121c 512a3e 84506a bd8b9e'],
  'milkdrop-jelly-showoff-parade':[.32,'000000 1e1025 462447 784273 ad7ba4'],
  'milkdrop-leonardo-da-vincis-balloon':[.32,'000000 081e20 124743 28756d 70b2a6'],
  'milkdrop-lissajous-equilibrio':[.43,'000000 1b1026 3d2851 6b4a7c a984b4'],
  'milkdrop-magellans-nebula':[.58,'000000 5a1920 9b3633 c4694e efa978'],
  'milkdrop-mandala-chasers':[.53,'000000 0a152d 1b315c 34548d 7692bb'],
  'milkdrop-mandelbox-explorer':[.53,'000000 081e20 124743 28756d 70b2a6'],
  'milkdrop-mashup-431':[.32,'000000 211611 4d3021 7d5034 b98b61'],
  'milkdrop-mig-304':[.43,'000000 1b1026 3d2851 6b4a7c a984b4'],
  'milkdrop-neon-mindblob-grafitti':[.32,'000000 1e1025 462447 784273 ad7ba4'],
  'milkdrop-oozing-resistance':[.32,'000000 24121c 512a3e 84506a bd8b9e'],
  'milkdrop-rewop':[.68],
  'milkdrop-sawtooth-grin-roam':[.68,'000000 0a152d 1b315c 34548d 7692bb'],
  'milkdrop-skylight-stained-glass-majesty':[.32,'000000 0c1b2a 1d405a 396c89 83a7bd'],
  'milkdrop-smashing-fractals-acid-etching':[.43,'000000 081e20 124743 28756d 70b2a6'],
  'milkdrop-songflower-moss-posy':[.5,'000000 152e68 2755a2 5886c2 a2c7ed'],
  'milkdrop-sunflower-passion-enlightment-mix':[.32],
  'milkdrop-swing-out-on-the-spiral':[.53,'000000 24121c 512a3e 84506a bd8b9e'],
  'milkdrop-the-neverending-explosion-of-red-liquid-fire':[.53,'000000 1e1025 462447 784273 ad7ba4'],
  'milkdrop-thumb-drum':[.43],
  'milkdrop-tokamak-witchery':[.53,'000000 1b1026 3d2851 6b4a7c a984b4'],
  'milkdrop-vector-exp-1':[.32,'000000 24121c 512a3e 84506a bd8b9e'],
  'milkdrop-what-is-the-matrix':[.32,'000000 260e09 592014 903d21 cb7543'],
  'milkdrop-witchcraft-reloaded':[.43,'000000 1b1026 3d2851 6b4a7c a984b4'],
  'milkdrop-wormhole-pillars-hall-of-shadows':[.32,'000000 211611 4d3021 7d5034 b98b61'],
  'moire-fluid':[.68,'000000 121428 2b3150 525a7d 9296b1'],
  'motion-studies':[.43,'000000 211820 49343a 805c58 bd9990'],
  'motion-study-05':[.43,'000000 201922 49353c 805d5e bb9995'],
  'motion-study-06':[.32,'000000 211a10 513419 91602c d1a25c'],
  'motion-study-08':[.32],
  'motion-study-11':[.43,'000000 092628 145455 328687 80bcb7'],
  'motion-study-13':[.32,'000000 10251d 246046 448b77 91c5aa'],
  'motion-study-14':[.32,'000000 1e1633 4a3063 806395 bdacce'],
  'motion-study-15':[.53,'000000 24101f 522543 864d70 bd96ad'],
  'motion-study-22':[.43,'000000 191831 383660 666993 a8acd0'],
  'motion-study-25':[.32,'000000 281a0c 5d3c17 966728 d0a45e'],
  'motion-study-26':[.43,'000000 1a1c25 414652 777e8b b5bdc8'],
  'motion-study-27':[.43,'000000 0b1a31 193d69 346e9b 86adc8'],
  'negroni-amber':[.43,'000000 29150d 60301b 9a552c d39864'],
  'organic-mycelium':[.32,'000000 0d2028 245052 528681 a0bfad'],
  'osc-afterimage':[.53],
  'perlin-current':[.68],
  'permanent-points':[.68,'000000 241027 54244f 8b5480 c399b8'],
  'pipes':[.53,'000000 171b29 353e54 68718b abb3c5'],
  'pista-avesso':[.43,'000000 171b2c 38445e 707995 b3b6c1'],
  'pista-dizima':[.53,'000000 10241f 285344 568777 9cbca8'],
  'pista-febre':[.53,'000000 241a24 513a48 89685e c6a387'],
  'pista-limiar':[.53,'000000 1d112b 472758 75518d ad91bd'],
  'pista-nadir':[.43,'000000 152321 37534e 678982 a8c1b4'],
  'pista-paralaxe':[.43,'000000 281719 5a3635 96645e c9a29a'],
  'pista-polifase':[.53,'000000 201b29 493e50 806d78 bdada7'],
  'pista-pressagio':[.43,'000000 2a1513 623127 9a5a45 d19a7e'],
  'pista-quorum':[.53,'000000 241b17 514237 866f5b bda68d'],
  'polar-loom':[.68,'000000 17152f 38335e 656395 aaa6c8'],
  'polar-rose':[.53,'000000 151c31 30445f 5d7795 a2b4c8'],
  'psychedelic-liquid':[.43,'000000 211431 4d3062 82558f ba9ac1'],
  'psychedelic-tunnel':[.53,'000000 211334 4c2c6a 80569a b99bc9'],
  'quinta-fundicao':[.32,'000000 24240f 50511e 838334 bbbc76'],
  'reator':[.53],
  'relativistic-odyssey':[.68,'000000 241a1a 563d31 906b4c c6a47c'],
  'reprise':[.43],
  'retro-scope':[.53,'000000 0b2028 19505a 39838c 89bac0'],
  'retro-spectrum':[.43,'000000 132315 315630 609054 a4c493'],
  'retro-vortex':[.43,'000000 211725 503648 87636b c49fa2'],
  'science-chladni':[.53,'000000 20212c 564037 906844 c69e6b'],
  'science-cochlea':[.43,'000000 0d2b28 225441 548158 a3b576'],
  'science-cochlea-3d':[.32,'000000 122534 255269 528098 92bac2'],
  'science-duet':[.43,'000000 14213e 384979 846592 d59ba0'],
  'scope-bench':[.53,'000000 072a22 10503d 238367 87cbaa'],
  'scope-phase':[.53,'000000 2d1709 593014 88562c cea36b'],
  'shader-aperture-run':[.43,'000000 142533 335268 668099 c5b99e'],
  'shader-arrays':[.43,'000000 152644 274f74 657e9d dbb98d'],
  'shader-bulb-atlas':[.53,'000000 241644 56386a 86658c e9bf8e'],
  'shader-chromatic-tide':[.43,'000000 1b1e43 3c3867 794e70 b27c73'],
  'shader-club-fog':[.68,'000000 241857 473e8c 506ea1 72c4cf'],
  'shader-electric-estuary':[.68,'000000 102a3b 26536c 668193 d8a699'],
  'shader-fire':[.43,'000000 441008 852608 b64e14 e8a64a'],
  'shader-laser':[.53,'000000 301349 732f81 a76496 e1a8cf'],
  'shader-luminous-corridor':[.53,'000000 172445 433b79 7465aa b9a6d8'],
  'shader-menger':[.43,'000000 0d2030 243e51 48627a 9a957e'],
  'shader-nebula-drift':[.43,'000000 1d2038 484368 826682 d3a39d'],
  'shader-nebula-family':[.43,'000000 181443 43346c 894e71 d68d6e'],
  'shader-neon-district':[.53,'000000 161c39 343569 81508a d997af'],
  'shader-octogram':[.68,'000000 301749 613a72 94619c d3a8c9'],
  'shader-opal':[.43,'000000 19152f 353158 595c8d a3bacb'],
  'shader-phosphor-current':[.53,'000000 082d34 10585c 378285 9fc6aa'],
  'shader-saturn':[.32,'000000 171727 383441 755a51 b99370'],
  'shader-space-grid':[.53,'000000 181b48 3a417a 526dae 72bacf'],
  'shader-space-planes':[.43,'000000 1e1944 334b6c 39817d 9bcfba'],
  'shader-space-ring':[.43,'000000 102834 25545b 807253 d7ab77'],
  'shader-storm':[.53,'000000 181e3b 334973 677da1 b6cee9'],
  'shader-warp-stars':[.68,'000000 223354 496091 819ac0 c8d6ee'],
  'sound-wave-field':[.53,'000000 211945 4f3a74 854f85 cc92b8'],
  'spectral-stereo':[.43,'000000 10243c 2a4a76 78679c e4aac1'],
  'spectral-weave':[.68,'000000 1d283a 385265 658485 c0b98d'],
  'spectral-wow':[.43,'000000 151e29 34434b 596865 9eaa93'],
  'terrain-history':[.43,'000000 0a1c46 154876 4680a9 9ecfe4'],
  'travessia':[.32,'000000 0e1423 222e48 424e69 887d78'],
  'vfd':[.53,'000000 072723 114d40 2a795f 75b993'],
  'wine-velvet':[.53,'000000 351020 6b2536 a35155 d28a72'],
  'wireframe-orbital':[.43,'000000 151c3b 244472 397b98 83bcbe'],
  'wireframe-peaks':[.32,'000000 0d1e32 153d4b 25625f 85a999'],
  'zen-harmonics':[.53,'000000 262338 4c4863 7e6a80 bca1a5'],
  'zen-line-atlas':[.32,'000000 14252b 354d51 736859 c09e78'],
  'zen-pond-garden':[.32,'000000 142039 273957 475671 948580'],
  'zen-string-spiral':[.32]
 };
 const bank={
  'shader-fire':{
   colors:{sulfur:{label:'Enxofre',stops:'000008 252098 097ed9 10e4d1 e9ffbb'}},
   styles:{
    night:{common:[.55,.46,.95,0,.75],shape:0,native:{flameLight:.75,emberLight:1.45}},
    embers:{label:'Braseiro',common:[.55,.82,1.1,-10,.85],shape:0,native:{flameLight:.6,emberLight:1.95},
     icon:'M12 2Q14 8 18 10Q24 18 12 22Q2 20 5 11L9 14Q8 8 12 2ZM12 14L10 19H14Z'}
   }
  },
  'shader-luminous-corridor':{styles:{
   calm:{common:[.55,.84,.8,0,.65],shape:0,native:{beamExposure:1.15,fogDepth:.022}}
  }},
  'scope-bench':{
   colors:{amber:{label:'Fósforo âmbar',native:1,swatch:'190e02 68370d f99b2e fff1c7'}},
   styles:{vivid:{common:[1,1.04,1.1,0,1.35],shape:0,native:{scopeGain:1.3}}}
  },
  'shader-space-grid':{
   colors:{solar:{label:'Vento solar',native:1,swatch:'021629 16e9ad ff731c ffe595'}},
   styles:{calm:{common:[.5,.8,.85,0,.6],shape:0,native:{'uniform:gridRippleSpeed':1.2,'uniform:gridHorizonSwell':.015}}}
  },
  'terrain-history':{
   colors:{dawn:{label:'Alvorada',native:1,swatch:'381866 a1387c fe6948 ffba37'}},
   styles:{
    night:{common:[.6,.39,.9,0,.85],shape:0,native:{starSize:1.2,nebulaGlow:.45,lineGain:1.5}},
    relief:{label:'Relevo',common:[.85,1,1.1,0,1.2],shape:0,native:{starCount:0,nebulaGlow:0,skyDrift:0,lineGain:1.95},
     icon:'M2 18L8 8L12 13L16 5L22 18ZM3 21H21'}
   }
  },
  'zen-string-spiral':{colors:{blueprint:{label:'Cianotipia',stops:'f4fafa b1d9ef 4988bb 16427e 061b46'}}},
  'zen-pond-garden':{colors:{ink:{label:'Nanquim',stops:'090d13 252c30 7b7e76 d0caba fff3d9'}}},
  'shader-opal':{colors:{jade:{label:'Jade',stops:'010908 043127 0b7656 4cc486 e2ffdd'}}},
  'shader-nebula-drift':{colors:{infrared:{label:'Infravermelho',stops:'030009 5a0737 c42e35 f9953f fff5ae'}}},
  'shader-saturn':{colors:{ice:{label:'Gelo',stops:'020713 233969 528bba 9adaeb fffffb'}}},
  'wireframe-peaks':{colors:{elevation:{label:'Hipsometria',stops:'01132c 007775 8fb858 bd7244 fff7ee'}}},
  'kaleido-liquid':{colors:{mercury:{label:'Mercúrio',stops:'050914 304054 e5eef5 667082 fffbeb'}}},
  'vfd':{colors:{amber:{label:'Fósforo âmbar',stops:'000000 673005 c76809 ffad31 fff0bc'}}},
  'spectral-wow':{colors:{gray:false}},
  'fft-playground':{colors:{gray:false}}
 };
 function resolve(key,base){
  const slug=key.replace(/^file:presets\//,'').replace(/\.(js|frag)$/,'');
  const profile=bank[slug]??{};
  const colors=new Map(palettes.map(id=>[id,{}]));
  const [exposure,stops]=night[slug]??[];
  if(stops)colors.set('night',{stops});
  for(const [id,def] of Object.entries(profile.colors??{}))colors.set(id,def?{...def}:{hidden:true});
  for(const def of colors.values()){
   const samples=def.stops??def.swatch;
   if(samples)def.gradient='linear-gradient(125deg,#'+samples.split(' ').join(',#')+')';
   if(def.stops){
    const list=def.stops.split(' ').map(hex=>parseInt(hex,16));
    def.table=[16,8,0].flatMap(shift=>list.map(n=>((n>>shift)&255)/255));
   }
  }
  const styles=base.map((item,index)=>{
   const id=styleIds[index],patch=profile.styles?.[id];
   // Preserve local materials, stroke widths and simulated motion at low light.
   const dark=id==='night'&&exposure?{common:[.55,exposure,.85,0,.75],shape:0,calibrated:true}:null;
   return {...item,...dark,...patch,id,hidden:patch===false};
  });
  for(const [id,item] of Object.entries(profile.styles??{})){
   if(!styleIds.includes(id))styles.push({...base[0],...item,id,local:true,
    level:item.level?slug+'-'+id:undefined});
  }
  function styleIndex(value){
   const index=styles.findIndex((s,i)=>!s.hidden&&(s.id===value||(!s.local&&String(i)===String(value))));
   return index<0?0:index;
  }
  return {colors,styles,styleIndex};
 }
 return {resolve,palettes};
})();
