// Extra inspector fields have stable keys and keep the source defaults.
// min/max are the first visible rail ends. Only closed ends are constraints.
globalThis.SceneControls=(()=>{
 const bySlug=new Map(),metadata=new Map();
 const opal='shader-opal';
 function optics(key,label,min,max,hint,options={}){
  metadata.set('uniform:'+key,{label,hint,group:'shader',detail:true,bounded:true,
   suggested:{min,max},openMin:true,openMax:true,...options});
 }
 const positive={openMin:false,reason:'A escala precisa ser positiva.'};
 const emission={openMin:false,reason:'A intensidade parte de zero.'};
 optics('ringDensity','Densidade dos anéis',10,85,'Aproxime os anéis aumentando a frequência radial. Em zero restam raios.');
 optics('ringSpeed','Velocidade dos anéis',-2,2,'Cruze zero para inverter a viagem entre o cristal e a borda.');
 optics('ringTwist','Torção dos anéis',-8,8,'Mude o desvio angular. Em zero os círculos ficam concêntricos.');
 optics('ringProfile','Nitidez dos anéis',1,14,'Aumente para deixar as faixas mais finas.',positive);
 optics('ringFloor','Luz em silêncio',0,.1,'Regule a luz de fundo que sobra entre batidas.',emission);
 optics('ringResponse','Pulso dos anéis',0,1,'Amplifique a resposta de cada arco à sua frequência.',emission);
 optics('orbitBob','Balanço vertical',-.45,.45,'Ajuste o quanto a câmera sobe e desce em relação ao cristal.');
 optics('bobSpeed','Ritmo do balanço',-.6,.6,'Em zero a câmera mantém a altura escolhida.');
 optics('orbitTilt','Inclinação da câmera',-.32,.32,'Incline o horizonte durante a órbita.',{unit:' rad'});
 optics('orbitPulse','Aproximação nos graves',-.32,.32,'Um valor negativo afasta a câmera na batida.');
 optics('filmDepth','Espessura da película',150,750,'Desloque as cores refletidas nas facetas.',{...positive,unit:' nm'});
 optics('filmWave','Ondulação da película',-180,180,'Controle a variação da camada de cor entre as facetas.',{unit:' nm'});
 optics('shinePower','Concentração do brilho',2,65,'Aumente para reduzir o ponto de luz refletido.',positive);
 optics('lightSpin','Giro da luz',-1,1,'Inverta o caminho do reflexo em torno do cristal.');
 optics('lightPitch','Altura da luz',-1,1,'Ilumine as faces inferiores com valores negativos.');
 optics('mistDecay','Queda da névoa',25,150,'Diminua para afastar a névoa da superfície.',positive);
 optics('twistMovement','Torção automática',-.2,.2,'Controle o giro das dobras que independe da música.');
 optics('twistMids','Torção nos médios',-.15,.15,'Observe as pontas do cristal nas notas médias.');
 optics('ringFadeStart','Início dos anéis',0,.4,'Aumente o espaço livre em torno do centro.',emission);
 optics('ringFadeSpan','Transição dos anéis',.05,.8,'Aumente para revelar as faixas aos poucos.',positive);
 optics('ringBin','Primeira frequência',0,.015,'Desloque a primeira amostra do espectro. Zero fixa todos os ângulos nos graves.',emission);
 optics('ringOctaves','Extensão do espectro',2,11,'Espalhe mais oitavas ao longo dos anéis. O sinal muda o sentido da leitura.');
 optics('twistSpeed','Velocidade da torção',-1,1,'Mude o ritmo da dobra principal.');
 optics('twistAccent','Torção secundária',-.1,.1,'Em zero resta o balanço principal.');
 optics('twistAccentRate','Ritmo secundário',-1.6,1.6,'Combine dois ritmos nas pontas das facetas.');
 optics('twistBass','Dobra pelo som',-.35,.35,'Mude a abertura instantânea das faces na música.');
 optics('orbitTiltRate','Ritmo da inclinação',-1,1,'Acelere o balanço que inclina a câmera.');
 optics('orbitBalance','Inclinação pelo som',-.25,.25,'A câmera inclina para lados opostos conforme predominam graves ou médios.');
 optics('orbitRange','Distância da câmera',1.2,3,'Aproxime o cristal. Perto demais, a câmera entra nele.',positive);
 optics('orbitRangeSwing','Avanço e recuo',-.6,.6,'Aumente a distância percorrida pela câmera a cada ciclo.');
 optics('orbitRangeRate','Ritmo do avanço',-1,1,'Em zero a distância deixa de oscilar.');
 optics('lightMids','Giro pelos médios',-2,2,'Mude o desvio da luz com as notas médias.');
 optics('lightBass','Altura pelos graves',-1,1,'Faça os graves erguerem ou abaixarem a luz principal.');
 optics('filmPitch','Ondas verticais',-12,12,'Aproxime as faixas de cor na vertical.');
 optics('filmYaw','Ondas horizontais',-12,12,'Aproxime as faixas de cor na horizontal.');
 optics('filmFold','Ondas nas dobras',-22,22,'Curve o arco-íris acompanhando o relevo das faces.');
 optics('filmSharpness','Foco do prisma',12,700,'Concentre a reflexão em uma faixa estreita.',emission);
 optics('haloX','Órbita horizontal do halo',-.75,.75,'Desloque a mancha que acompanha os graves para os lados.');
 optics('haloY','Órbita vertical do halo',-.75,.75,'Aumente o sobe e desce da luz de fundo.');
 optics('haloFalloff','Concentração do halo',1,32,'Aumente para concentrar o brilho pulsante em uma área menor.',emission);
 const aurora=[];
 function northern(name,label,value,min,max,step,low,high,hint,options={}){
  aurora.push({name,label,hint,group:'shader',value,min,max,step,suggested:{min:low,max:high},
   openMin:true,openMax:true,...options});
 }
 northern('lakeRipple','Ondulação do lago',.0025,-.06,.06,.0001,-.012,.012,'Mude o desvio horizontal do reflexo. Em zero a água fica lisa.');
 northern('lakeFrequency','Frequência das ondas',180,-900,900,1,30,320,'Aproxime as linhas na água. Cruze zero para inverter a onda.',{integer:false});
 northern('galaxyPosition','Altura da Via Láctea',.42,-3,3,.01,-.7,.9,'Desça a faixa de poeira em direção ao lago.');
 northern('galaxyTilt','Inclinação da Via Láctea',.12,-5,5,.01,-1,1,'Inverta a diagonal do céu cruzando zero.');
 northern('galaxyWidth','Largura da Via Láctea',.27,.001,4,.01,.04,.6,'Aumente para espalhar a faixa de poeira.',positive);
 northern('waveDensity','Frequência das curvas',.56,-6,6,.01,-1.5,1.5,'Aproxime as grandes ondulações do tecido.');
 northern('waveDepthShift','Desvio entre camadas',.69,-6,6,.01,-2,2,'Diferencie a posição das dobras da frente e de trás.');
 northern('waveSecondary','Curva secundária',.29,-5,5,.01,-1,1,'Enrole as dobras maiores em uma segunda onda.');
 northern('waveSecondarySpeed','Ritmo da curva secundária',.20,-5,5,.01,-1,1,'Em zero a segunda curva para enquanto o vento continua.');
 northern('waveSecondaryGain','Força da curva secundária',1.5,-12,12,.01,-3,3,'Diminua para desfazer as curvas menores.');
 northern('fiberPitch','Frequência da trama',7,-36,36,.1,-14,14,'Ajuste a ondulação fina que acompanha o vento.');
 northern('ridgeScale','Frequência das montanhas',2.3,-20,20,.05,-6,6,'Aproxime os picos na linha do horizonte.');
 northern('ridgeHeight','Altura das montanhas',.075,0,.55,.001,.01,.2,'Eleve o relevo que encobre a base das cortinas.',{openMin:false,openMax:true,reason:'O recorte do céu começa acima do nível da água.'});
 northern('ridgeDetail','Detalhe da encosta',7.2,-60,60,.1,-20,20,'Aproxime as pequenas saliências do relevo.');
 northern('ridgeTexture','Relevo da encosta',.022,0,.22,.001,0,.08,'Acentue as saliências menores do horizonte.',{openMin:false,openMax:true,reason:'O recorte do céu começa acima do nível da água.'});
 northern('lakeMirror','Posição do reflexo',-1.30,-3,1,.005,-1.7,-1.05,'Escolha que parte do céu aparece refletida na água.');
 northern('edgeShade','Sombra nos cantos',.18,-2,1,.01,0,.65,'Use valores negativos para iluminar os cantos.',{openMin:true,openMax:false,reason:'Acima de 1 a cor se torna negativa antes da correção de gama.'});
 northern('lakeSpeed','Velocidade das ondas',.18,-10,10,.01,-2,2,'Inverta a direção das ondas cruzando zero.');
 northern('windSpeed','Velocidade do vento',.28,-4,4,.01,-1,1,'Arraste para mudar o sentido do vento nas cortinas.');
 northern('windPulse','Vento musical',.18,-3,3,.01,-.6,.6,'Desloque as dobras com a frase musical.');
 northern('foldWidth','Definição das dobras',18,.5,100,.5,6,36,'Intensifique os vincos para estreitar as lâminas de luz.',positive);
 northern('fiberFrequency','Densidade dos fios',53,0,320,.5,12,96,'Aproxime os fios dentro das cortinas.');
 northern('fiberBend','Curvatura dos fios',2.6,-25,25,.1,-7,7,'Faça os fios acompanharem as dobras.');
 northern('fiberContrast','Contraste dos fios',.45,0,1,.01,.1,.8,'Em zero a lâmina perde as listras.',{openMin:false,openMax:false,reason:'Proporção entre luz contínua e fios.'});
 northern('attackRise','Ataque dos reflexos',.22,.001,5,.005,.04,.6,'Aumente para acender a borda prateada mais devagar.',{...positive,unit:' s'});
 northern('attackDecay','Decaimento do pulso',.8,0,10,.01,.15,2.5,'Quanto maior, mais rápido o brilho se apaga.',{openMin:false,reason:'Uma taxa negativa faria a luz crescer sem parar.'});
 northern('attackTravel','Deslocamento do pulso',2.1,-15,15,.05,-5,5,'Inverta a viagem da luz ao longo da base.');
 northern('heightBase','Altura em silêncio',.72,.01,5,.01,.25,1.5,'Altere a altura antes da resposta à música.',positive);
 northern('heightEnergy','Altura por energia',.8,0,6,.01,.1,1.6,'Aumente a subida das cortinas nas partes fortes.',emission);
 northern('heightNote','Altura por nota',.56,0,6,.01,.1,1.3,'Aumente a subida de cada faixa do espectro.',emission);
 northern('starDensity','Densidade das estrelas',.012,0,1,.001,0,.05,'Revele mais estrelas sem alterar a aurora.',{openMin:false,openMax:false,reason:'Probabilidade por célula do céu.'});
 northern('starTwinkle','Cintilação das estrelas',.13,0,.5,.01,.01,.3,'Em zero o céu mantém o brilho constante.',{openMin:false,openMax:false,reason:'O brilho mínimo é 1 menos duas vezes a amplitude.'});
 northern('starRate','Ritmo das estrelas',.2,-6,6,.01,-1,1,'Acelere ou congele a oscilação da luz no céu.');
 northern('silverWidth','Nitidez da borda',34,0,180,.5,8,72,'Concentre a luz prateada junto à base.',positive);
 northern('silverEnergy','Luz por nota',.6,0,5,.01,0,1.4,'Acenda a borda com a energia de cada nota.',emission);
 northern('silverAttack','Luz por ataque',.72,0,5,.01,0,1.6,'Realce os pulsos curtos na linha prateada.',emission);
 for(const [prefix,colorGroup,rgb] of [['ringTint','Cor dos anéis'],['opalSky','Cor do céu'],['opalEdge','Borda do cristal'],
  ['opalMist','Cor da névoa'],['halo','Cor do halo'],
  ['auroraBase','Base das cortinas',[.025,.64,.36]],['auroraCrown','Coroa das cortinas',[.30,.095,.48]],['auroraHem','Borda prateada',[.16,.63,.48]],
  ['skyLow','Céu no horizonte',[.002,.006,.017]],['skyHigh','Topo do céu',[.008,.018,.045]],['galaxy','Via Láctea',[.017,.019,.038]],['land','Terra e lago',[.002,.005,.009]]]){
  for(const [i,channel] of [...'rgb'].entries()){
   const label=colorGroup+' · '+channel.toUpperCase(),name=prefix+(prefix==='halo'?['Red','Green','Blue'][i]:channel.toUpperCase());
   const options={...emission,channel,colorGroup,animate:false};
   const hint='Regule a luz do canal '+['vermelho','verde','azul'][i]+'. Acima de 1, intensifique a emissão.';
   if(rgb)northern(name,label,rgb[i],0,4,.001,0,1,hint,options);
   else optics(name,label,0,1,hint,options);
  }
 }
 bySlug.set('aurora',aurora);
 const scalar=(name,label,value,step,lo,hi,hint,positiveOnly=false)=>({
  name,label,value,group:'shader',step,min:positiveOnly?.001:lo-(hi-lo),max:hi+(hi-lo),suggested:{min:lo,max:hi},
  hint,openMin:!positiveOnly,openMax:true,reason:positiveOnly?'A duração ou escala precisa ser positiva.':''
 });
 bySlug.set('visual',[
  scalar('historyWidth','Largura no horizonte',.30,.01,.05,1,'Ajuste a largura das faixas mais antigas.',true),
  scalar('historyFade','Dissolução da cauda',4,.1,1,10,'Alongue o desaparecimento das linhas mais antigas.',true),
  scalar('historyElevation','Posição do horizonte',.12,.01,-.3,.35,'Mova a trilha para cima ou para baixo.')
 ]);
 bySlug.set('wireframe-orbital',[
  scalar('orbitYawSpeed','Giro automático',1,.01,-2,2,'Inverta o giro da figura antes de posicioná-la à mão.'),
  scalar('orbitPitchDepth','Balanço automático',.13,.01,-.6,.6,'Aumente a inclinação na órbita automática.'),
  scalar('orbitPitchRate','Frequência do balanço',.37,.01,-1,1,'Reduza até zero para nivelar a órbita.')
 ]);
 bySlug.set('shader-club-fog',[
  scalar('scanCruise','Velocidade dos feixes',2.72,.01,-5,6,'Regule o movimento contínuo dos feixes. Cruze zero para inverter o percurso.'),
  scalar('scanEnergy','Impulso pela energia',2.94,.01,-5,7,'Observe a resposta dos feixes nos trechos intensos.'),
  scalar('scanPitch','Desvio pelo tom',2.35,.01,-5,6,'Mude a contribuição da altura das notas para a varredura.'),
  scalar('scanFlux','Impulso pelo ataque',2.5,.01,-5,7,'Acelere a passagem dos feixes quando surgem novos sons.')
 ]);
 bySlug.set('vfd',[
  scalar('tubeAttackTime','Ataque das barras',.037,.001,.005,.2,'Diminua para que as barras subam logo no ataque da música.',true),
  scalar('tubePeakFall','Queda dos picos',.44,.01,.08,1.4,'Acelere a descida das marcas após a retenção.',true)
 ]);
 bySlug.set('shader-nebula-family',[
  scalar('gasFlowRate','Movimento do gás',1,.01,-2,2,'Inverta o relógio da névoa nas duas variantes.'),
  scalar('gasOrbitX','Órbita horizontal',.28,.01,-.65,.65,'Alargue o percurso lateral da câmera no halo.'),
  scalar('gasOrbitY','Órbita vertical',.22,.01,-.65,.65,'Alargue o percurso vertical da câmera no halo.')
 ]);
 const more={
  curtainHeight:[.8,1.6,.01,4,false,true,'A altura divide a distância usada para atenuar a luz.'],
  curtainLight:[0,2,0,4,false,true,emission.reason],
  curtainFold:[.25,1.6,-3,4,true,true],
  lakeReflection:[0,2,0,6,false,true,emission.reason],
  'uniform:opalSpectralGain':[0,2,0,5,false,true,emission.reason],
  'uniform:opalRise':[-.35,.85,-2,2,true,true],
  'uniform:dobra':[.1,.48,-.8,1,true,true],
  vortexGain:[0,2,-4,4,true,true]
 };
 function fields(slug){
  return [...bySlug.get(slug)??[],...globalThis.NativeControls?.[slug==='fabrica'?'travessia':slug]??[],
   ...globalThis.MilkPixelControls?.[slug]??[],
   ...(slug==='milkdrop-bouncing-balls-double-mindblob-neon'?globalThis.VortexFields??[]:[])];
 }
 // Signed phase coefficients have no preferred direction. Preserve zero
 // on gains, while divisors need a strictly positive lower bound.
 const signed=new Set(('skyDrift phaseRate historySpin rotationRate mandalaSpin coilSpin glassSpin loomSpin terrainOrbit rippleSpeed vortexSpin liquidRotation tunnelSpeed tunnelTwist windPace bassTorque pipeRate layerOffset layerShear midSwing ringSwing operaTwist gridFlow sirenRate giro orbita dobra velocidade orbitDrift towerOrbit waveDistortion flowRate chromaFringe').split(' '));
 const divisors=new Set(('sceneZoom spacingScale zoom escala journeyZoom mandalaScale fractalScale waveformDepth orbitalScale weaveScale fieldWidth phaseGridSize scopeTimebase riseTime fallTime ribbonLifetime orbitPeriod loomScale roseScale starScale').split(' '));
 const gains=new Set(('bassScale pulseColor floorSpill sceneZoom milkInput light saturation reactivity motion traceWidth traceGain nibPressure skyDrift starSize nebulaGlow starWaveGain audioZoom bladeReach lineGain rootWidth phaseGain spectrumGain scopeGain coilSpin paperTexture lakeRipples rosetteLight diffractionLight flameLight emberLight cityExposure neonLight inkDensity volumeLight projectorOutput mistLight projectorOutput beamExposure cloudLight haloLight flareGain wallLight sourceGlow starTrail silkHalo glassHalo plateShine waveDepth audioAmount layerSpread tubeBacklight tubeGain silverLining bassSurge twist foldScale meterLength veinWidth stringTravel ringSwing foldDepth dotSize matterSpark matterBass glassSlosh goldenMist waveMemory glassGrowth waveformDepth orbitalLineWidth peakElevation ribbonWaveGain mistDecay surfaceDepth warpPace').split(' '));
 function range(slug,field){
  if(field.suggested||field.options||field.labels||field.effectSwitch||field.simulationHint||field.factory||field.section)return field;
  const {name,min,max,step,value}=field,k=name.replace(/^uniform:/,'');
  if(!(max>min)||!Number.isFinite(value))return field;
  const integral=field.integer??(step===1);
  const cyclic=field.rotary||((field.unit==='°'||/hue$/i.test(k))&&max-min===360);
  const free=globalThis.ControlScale?.free(field);
  if(!integral&&!cyclic&&(signed.has(k)||divisors.has(k)||gains.has(k)||free)){
   const span=max-min;
   const openMin=!divisors.has(k)&&(signed.has(k)||min<0||free&&!gains.has(k));
   const lower=openMin?min-span:divisors.has(k)&&min>0?Math.min(min,.001):Math.min(0,min);
   // Keep authored limits intact for old style interpolation and quick UI.
   return {...field,suggested:{min,max},rail:{min:lower,max:max+span*2},openMin,openMax:true,
    reason:openMin?'':lower>0?'A escala precisa ser positiva.':'O mínimo é zero.'};
  }
  if(cyclic||max-min<=step*3)return field;
  // Structured counts and coupled simulations retain their physical bounds.
  const inset=Math.floor((max-min)/step*.12)*step;
  const anchor=globalThis.PutsPerformance?.profileFor(slug)?.accent?.[name];
  const center=Number.isFinite(anchor)?anchor:value;
  return {...field,suggested:{min:Math.min(value,center,+(min+inset).toPrecision(9)),max:Math.max(value,center,+(max-inset).toPrecision(9))}};
 }
 function decorate(slug,field){
  const name=field.name;
  const extras=(slug===opal&&metadata.get(name))||globalThis.FragmentControls?.[slug]?.[name];
  if(extras){
   const folder=slug!==opal?undefined:name.startsWith('uniform:ring')?'Fundo espectral':
    /:(orbit|bob)/.test(name)?'Câmera':/:(twist|film)/.test(name)?'Facetas':'Luz e cor';
   return {...field,detail:true,bounded:true,folder,...extras};
  }
  if(slug==='aurora'&&field.detail){
   field={...field,folder:name.startsWith('lake')?'Lago':/^(ridge|land)/.test(name)?'Horizonte':/^(star|sky|galaxy)/.test(name)?'Céu e estrelas':
    /^(attack|silver)/.test(name)?'Reflexos':name.startsWith('aurora')?'Cores das cortinas':'Cortinas'};
  }
  const row=more[name];
  if(row&&(slug===opal||slug==='aurora'||name==='vortexGain')){
   const [lo,hi,min,max,openMin,openMax,reason]=row;
   return {...field,folder:name==='uniform:opalSpectralGain'?'Fundo espectral':field.folder,suggested:{min:lo,max:hi},min,max,openMin,openMax,reason,bounded:true};
  }
  if(!field.detail&&!name.startsWith('uniform:'))return field;
  return range(slug,field);
 }
 const axes={'milk:dx':'milk:dy','milk:cx':'milk:cy','milk:sx':'milk:sy','milk:wave_x':'milk:wave_y'};
 const partner=name=>axes[name]??(/[a-z]X$/.test(name)?name.slice(0,-1)+'Y':null);
 return {fields,decorate,range,partner};
})();
