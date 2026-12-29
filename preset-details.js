// Per-preset controls shown only in the advanced inspector. The shader source
// owns numeric limits for @slider parameters. Here we only describe those.
globalThis.PresetDetails=(()=>{
 const fields=new Map();
 function define(key,rows){
  fields.set(key,rows.map(([name,label,min,max,step,value,hint,group,unit,section,low,high,reason])=>{
   const field={name,label,min,max,step,value,hint,group,unit,detail:true,bounded:true};
   if(!section)return field;
   // Min/max at the beginning of the row are the musical range. Keep the
   // independent hard limits stable when the project changes its default.
   field.section=section;
   field.factoryValue=value;
   field.min=low;field.max=high;
   field.suggested={min,max};
   field.rotary=unit==='°';
   if(reason)field.hint+=' '+reason;
   if(high>=max*2&&step!==1){
    field.yolo={min:low<0?-max:low,max};
    field.suggestions=low<0?[-max,-max/2,0,value,max]:[min,value,(value+max)/2,max];
   }
   return field;
  }));
 }
 define('file:presets/analog-rhythm.js',[
  ["reelRate","Velocidade dos rolos",0,3.3,0.05,1.65,"Altera a velocidade com que os rolos giram em resposta à atividade da música.","motion"],
 ]);
 define('file:presets/asas-de-luz.js',[
  ["animationSpan","Duração da animação",0.25,20,0.25,1,"Multiplica a duração do ciclo. Em 4×, cada segundo da animação dura quatro segundos. A música mantém a velocidade.","motion","×","Tempo",0.05,100000,"O mínimo de 0,05× limita o avanço por quadro."],
  ["terrainOpen","Abertura do terreno",0.2,1.6,0.01,0.78,"Duração da revelação do histórico.","motion"," s","Tempo",0.001,78000.0,"O tempo precisa ser positivo."],
  ["waveTransit","Viagem dos pontos",0.12,0.75,0.005,0.34,"Tempo de convergência dos pontos até a linha geradora.","motion"," s","Tempo",0.001,34000.0,"O tempo precisa ser positivo."],
  ["bondTime","Formação da malha",0.35,2,0.01,1,"Ajusta o tempo de conexão das arestas e das faces.","motion","","Tempo",0.001,100000,"O tempo precisa ser positivo."],
  ["releaseSweep","Varredura da dissolução",0.5,1.25,0.01,1.12,"Tempo para o pulso alcançar o horizonte.","motion"," s","Tempo",0,1.4,"O último vértice precisa de tempo para se soltar antes do voo."],
  ["terrainCool","Resfriamento da malha",0.25,9,0.05,4,"Tempo para a passagem de ciano a violeta.","color"," s","Tempo",0.001,400000,"O tempo precisa ser positivo."],
  ["wingStrands","Fios das asas",12,80,1,40,"Quantidade de fios visíveis em cada asa.","shader","","Asas",2,160,"A seda usa até 160 fileiras e precisa de duas para abrir."],
  ["wingStretch","Amplitude das asas",0.2,1.6,0.01,1,"Abre ou comprime a seda luminosa.","motion","","Asas",-100000,100000,""],
  ["wingTwist","Torção das asas",0,2,0.01,1,"Enrola as dobras ao redor do eixo da asa.","motion","","Asas",-100000,100000,""],
  ["wingBass","Impulso do grave",0,2,0.02,1,"Controla a reação das dobras aos ataques.","sound","","Asas",-100000,100000,""],
  ["wingTreble","Torção dos agudos",0,2,0.02,1,"Controla o impulso que atravessa as asas nos agudos.","sound","","Asas",-100000,100000,""],
  ["wingSurge","Pulso de recolhimento",0,2,0.01,1,"Aperta as asas quando se recolhem.","motion","","Asas",-100000,100000,""],
  ["wingLight","Luz dos fios",0,2,0.01,1,"Intensidade dos fios antes da difusão.","shader","","Asas",-100000,100000,""],
  ["wingPersistence","Persistência das asas",0,0.5,0.005,0.14,"Tempo de decaimento do rastro luminoso. Zero desliga a memória.","motion"," s","Óptica das asas",0,14000.0,"Esta grandeza não pode ser negativa."],
  ["wingEcho","Luz do rastro",0,2,0.01,0.68,"Intensidade da persistência luminosa entre quadros.","shader","","Óptica das asas",-68000.0,68000.0,""],
  ["silkTwistSpan","Densidade das dobras",-9,9,0.01,5.4,"Junte as dobras ao longo da asa. Inverta o sinal para espelhar a torção.","motion","","Asas",-10000,10000,""],
  ["silkTwistSpeed","Velocidade das dobras",-4,4,0.01,1.81,"Controle o avanço da torção da raiz à ponta.","motion","","Asas",-10000,10000,""],
  ["silkWobble","Ritmo da assimetria",-3,3,0.01,1.3,"Alterne a inclinação entre as duas asas.","motion","","Asas",-10000,10000,""],
  ["silkRollAmplitude","Amplitude da onda",-0.5,0.5,0.001,0.225,"Faça a seda ondular mais alto sem alterar a abertura.","motion","","Asas",-10000,10000,""],
  ["silkRollCycles","Ondas por asa",-12,12,0.01,6.8,"Aproxime as cristas que percorrem cada asa.","motion","","Asas",-10000,10000,""],
  ["silkRollSpeed","Velocidade da onda",-5,5,0.01,1.52,"Inverta o deslocamento das cristas da seda.","motion","","Asas",-10000,10000,""],
  ["silkSway","Balanço lateral",-0.4,0.4,0.001,0.19,"Abra a diferença de altura entre as pontas.","motion","","Asas",-10000,10000,""],
  ["silkSwaySpeed","Ritmo do balanço",-3,3,0.01,1.14,"Cruze zero para parar e inverter o balanço.","motion","","Asas",-10000,10000,""],
  ["silkRipple","Ondulação da silhueta",-0.09,0.09,0.001,0.034,"Dê um contorno ondulado às pontas dos fios.","motion","","Asas",-10000,10000,""],
  ["silkRippleSpeed","Ritmo da silhueta",-3,3,0.01,0.68,"Mova a ondulação ao longo da borda da asa.","motion","","Asas",-10000,10000,""],
  ["wingNeon","Halo neon",0,2,0.01,0.83,"Realça a luz que escapa das dobras.","shader","","Óptica das asas",-83000.0,83000.0,""],
  ["wingStreak","Astigmatismo",0,2,0.01,0.81,"Intensidade dos reflexos alongados nas partes brilhantes.","shader","","Óptica das asas",-81000.0,81000.0,""],
  ["wingAngle","Ângulo dos reflexos",-180,180,1,-12,"Inclinação dos reflexos ópticos.","shader","°","Óptica das asas",-180,180,"Uma volta completa."],
  ["wingRadius","Raio dos reflexos",1,72,0.5,28,"Alcance da difusão direcional.","shader","","Óptica das asas",0,2800000,"Esta grandeza não pode ser negativa."],
  ["wingSplit","Dispersão cromática",0,2,0.01,0.64,"Separa as franjas ciano e violeta nas dobras.","color","","Óptica das asas",-64000.0,64000.0,""],
  ["wingExposure","Exposição das asas",0.2,2,0.01,1.05,"Controla a luz das asas antes de comprimir os realces.","color","","Óptica das asas",-105000.0,105000.0,""],
  ["terrainRate","Amostras por segundo",8.4,25.2,0.1,16.8,"Linhas de relevo gravadas por segundo.","sound"," Hz","Terreno",1,60,"A captura é limitada a 60 linhas/s para controlar o custo da reconstrução e a memória."],
  ["terrainBands","Bandas do terreno",14,96,1,56,"Divide o espectro em bandas logarítmicas.","sound","","Terreno",4,105,"A malha possui 105 colunas espectrais."],
  ["terrainGain","Ganho do espectro",0,2,0.01,1,"Ajusta a sensibilidade das novas cristas.","sound","","Terreno",-100000,100000,""],
  ["peakResponse","Resposta dos picos",0.1,1,0.01,0.28,"Controla quanto da altura nova substitui a anterior por amostra.","sound","","Terreno",0,1,"Fração da nova amostra no filtro."],
  ["terrainTravel","Avanço do terreno",0.1,0.8,0.002,0.362,"Distância percorrida por segundo.","motion","","Terreno",0,36200.0,"Esta grandeza não pode ser negativa."],
  ["terrainHeight","Altura do relevo",0,2,0.01,1,"Ajusta a altura das montanhas gravadas.","shader","","Terreno",-10,10,"Picos maiores podem cruzar a câmera e cobrir muitos pixels por triângulo."],
  ["terrainWidth","Largura do terreno",0.5,1.6,0.01,1,"Abre a malha para as laterais da tela.","shader","","Terreno",-100000,100000,""],
  ["terrainYaw","Desvio da perspectiva",-0.14,0.14,0.001,0.052,"Desloca o ponto de fuga lateralmente.","shader","","Terreno",-5200.0,5200.0,""],
  ["terrainHorizon","Horizonte",0.02,0.35,0.001,0.133,"Posição vertical do ponto de fuga.","shader","","Terreno",-13300.0,13300.0,""],
  ["fogStart","Início da névoa",0,0.95,0.01,0.46,"Fração do histórico em que a malha começa a sumir.","shader","","Névoa",0,1,"Posição normalizada no histórico."],
  ["fogStrength","Densidade da névoa",0,1,0.01,1,"Intensidade do desaparecimento ao fundo.","shader","","Névoa",0,1,"Fração da luz absorvida pela névoa."],
  ["waveSignal","Forma de onda",0,0.25,0.001,0.098,"Aplica o sinal de áudio aos pontos a caminho da linha.","sound","","Ondas",-9800.0,9800.0,""],
  ["waveHeight","Ondulação dos pontos",0,0.09,0.001,0.024,"Amplitude das duas ondas que colapsam na crista.","motion","","Ondas",-2400.0,2400.0,""],
  ["waveFrequency","Frequência das ondas",8,95,0.5,42,"Quantidade de oscilações ao longo da frente.","motion","","Ondas",-4200000,4200000,""],
  ["waveSpeed","Velocidade das ondas",0,45,0.25,16,"Velocidade das ondulações antes do colapso.","motion","","Ondas",-1600000,1600000,""],
  ["waveSpread","Separação das ondas",0,0.07,0.001,0.019,"Distância lateral entre os dois conjuntos de pontos.","motion","","Ondas",-1900.0,1900.0,""],
  ["waveReach","Alcance dos pontos",0,0.32,0.001,0.155,"Distância que os pontos percorrem antes de virar terreno.","motion","","Ondas",-15500.0,15500.0,""],
  ["waveLight","Luz das ondas",0,2,0.01,0.83,"Intensidade dos vértices em aproximação.","shader","","Ondas",-83000.0,83000.0,""],
  ["nodeHoldMin","Persistência mínima",1,12,1,3,"Menor duração do brilho após o colapso, em segmentos.","motion","","Vértices e malha",0,160,"O histórico contém 160 segmentos."],
  ["nodeHoldMax","Persistência máxima",1,18,1,6,"Maior duração do brilho após o colapso, em segmentos.","motion","","Vértices e malha",0,160,"O histórico contém 160 segmentos."],
  ["nodeRadius","Tamanho dos vértices",0.25,2,0.01,1,"Diâmetro dos pontos nas cristas recentes.","shader","","Vértices e malha",0,5,"Limita a sobreposição de milhares de pontos na GPU."],
  ["nodeLight","Brilho após o colapso",0,2,0.01,1.05,"Realça os pontos que acabaram de chegar à malha.","shader","","Vértices e malha",-105000.0,105000.0,""],
  ["wireLight","Brilho da malha",0,2,0.01,0.63,"Luminosidade das arestas do terreno.","shader","","Vértices e malha",-63000.0,63000.0,""],
  ["releaseLight","Pulso da dissolução",0,2,0.01,1,"Realce luminoso da frente de soltura.","shader","","Dissolução e glitter",-100000,100000,""],
  ["glitterSpeed","Velocidade do glitter",0.1,3,0.01,1.24,"Velocidade do fluxo da nuvem.","motion","","Dissolução e glitter",-124000.0,124000.0,""],
  ["glitterFreedom","Dispersão do glitter",0,2.5,0.01,1,"Liberdade individual de voo em torno do fluxo.","motion","","Dissolução e glitter",-100000,100000,""],
  ["glitterRadius","Tamanho do glitter",0.25,2,0.01,0.89,"Tamanho das partículas livres.","shader","","Dissolução e glitter",0,5,"Limita a sobreposição de milhares de partículas na GPU."],
  ["glitterLight","Luz do glitter",0,2,0.01,0.82,"Intensidade geral da nuvem.","shader","","Dissolução e glitter",-82000.0,82000.0,""],
  ["glitterGold","Dourado do glitter",0,2,0.01,1,"Realça a luz dourada da nuvem.","color","","Dissolução e glitter",-100000,100000,""],
  ["sparkDensity","Fração cintilante",0,0.6,0.005,0.13,"Fração das partículas que recebem lampejos individuais.","shader","","Cintilância",0,1,"Probabilidade de cintilação."],
  ["sparkSpeed","Velocidade dos reflexos",0.1,3,0.01,1,"Varia a frequência das cintilações.","motion","","Cintilância",-100000,100000,""],
  ["sparkLight","Brilho dos reflexos",0,3,0.01,1,"Intensidade dos lampejos da nuvem.","shader","","Cintilância",-100000,100000,""],
  ["sparkAccent","Cintilância musical",0,3,0.05,1.08,"Acentua os reflexos do glitter com os agudos.","sound","","Cintilância",-108000.0,108000.0,""],
 ]);
 // These four controls belong to this visual. Global audio reactivity and
 // the stage palette remain independent of the project reference.
 define('asas:common',[
  ["motion","Velocidade do preset",0.25,2,0.05,1,"Ajusta o relógio deste visual.","motion","×","Tempo",0.05,10,"O teto evita saltar ciclos ao reduzir a duração."],
  ["light","Luminosidade do preset",0.01,1.6,0.01,1,"Modula o brilho final.","color","×","Cor e luz",0,100000,"O filtro aceita luminosidade não negativa."],
  ["saturation","Saturação",0,1.8,0.05,1,"Ajusta a intensidade das cores.","color","×","Cor e luz",0,100000,"O filtro aceita saturação não negativa."],
  ["hue","Rotação de matiz",-180,180,5,0,"Gira as cores do visual.","color","°","Cor e luz",-180,180,"Uma volta completa."],
 ]);
 const asasCommon=fields.get('asas:common');
 for(const field of asasCommon)field.detail=false;
 function setAsasDefaults(values){
  for(const field of [...asasCommon,...fields.get('file:presets/asas-de-luz.js')]){
   const n=values?.[field.name];
   field.value=Number.isFinite(n)&&n>=field.min&&n<=field.max&&(field.step!==1||Number.isInteger(n))
    ?n:field.factoryValue;
  }
 }
 setAsasDefaults(globalThis.PutsAsasDefaults);
 // Keep authored values separate from frame samples. Only the oscillator
 // settings belong in undo, local storage and the project reference.
 const motionModes={sin:'sin',cos:'cos',iTime:'iTime',triangle:'Triangular',saw:'Serra',square:'Quadrada'};
 function createAsasMotion(values,record,style){
  return createMotion(values,record,style,[...asasCommon,...fields.get('file:presets/asas-de-luz.js')],true);
 }
 // Sample a single stable frame object. Keep the stored base, automatic
 // formulas and the controls themselves independent of the animation clock.
 const originalValues=new WeakMap();
 function createMotion(values,record,style,targets,opening=false,holdFields=[]){
  const byName=new Map(targets.map(f=>[f.name,f]));
  const frame={},empty={};
  let time=0,gridTime=0,gridElapsed=0,previous,mods=empty,names=[];
  originalValues.set(frame,values);
  function defaults(){return (opening&&globalThis.PutsAsasDefaults?.modulations)||empty;}
  function read(){
   const source=record.edits[style()]?.modulations??defaults();
   if(source===previous)return mods;
   previous=source;
   mods={};
   for(const [name,m] of Object.entries(source)){
    if(!byName.has(name)||!m||!Object.hasOwn(motionModes,m.mode))continue;
    if(![m.amplitude,m.period,m.phase].every(Number.isFinite)||Math.abs(m.amplitude)>1e7||
       m.period<.05||m.period>1e5||Math.abs(m.phase)>180)continue;
    mods[name]=m;
   }
   names=Object.keys(mods);
   return mods;
  }
  function replace(next){
   (record.edits[style()]??={}).modulations=next;
  }
  function set(name,m){
   const next={...read()};
   if(m)next[name]=m;
   else delete next[name];
   replace(next);
  }
  function matchesField(name,target=defaults()){
   const a=read()[name],b=target[name];
   return a===b||!!(a&&b&&a.mode===b.mode&&a.amplitude===b.amplitude&&a.period===b.period&&a.phase===b.phase);
  }
  function matches(target=empty){
   read();
   return names.length===Object.keys(target).length&&names.every(name=>matchesField(name,target));
  }
  let cue;
  const momentary=new Map(holdFields.map(f=>[f.name,f]));
  const factoryFrame={};
  function hold(name,v){
   const field=momentary.get(name)??byName.get(name);
   cue=field&&Number.isFinite(v)?{name,factory:field.factory,value:Math.max(field.min,Math.min(field.max,v))}:null;
  }
  function value(name){
   if(cue?.name===name)return cue.value;
   const m=read()[name],base=values[name];
   if(!m)return base;
   const t=name==='terrainBands'||name==='terrainRate'?gridTime:time;
   const f=byName.get(name),u=t/m.period+m.phase/360,x=u-Math.floor(u);
   let wave;
   switch(m.mode){
    case 'sin':wave=Math.sin(2*Math.PI*x);break;
    case 'cos':wave=Math.cos(2*Math.PI*x);break;
    case 'iTime':wave=u;break;
    case 'triangle':wave=1-4*Math.abs(x-.5);break;
    case 'saw':wave=2*x-1;break;
    case 'square':wave=x<.5?1:-1;break;
   }
   let v=base+wave*m.amplitude;
   if(f.rotary&&(v>f.max||v<f.min))v=((v-f.min)%360+360)%360+f.min;
   if(f.openMin||f.openMax)return ControlScale.constrain(f,v)??base;
   if(f.integer??(f.step===1))v=Math.round(v);
   return Math.min(f.max,Math.max(f.min,v));
  }
  function sample(dt,elapsed=dt){
   // Use the previous duration for this step, including when it is itself
   // animated. A frozen redraw evaluates edits at precisely the same time.
   const step=dt>0?dt/(opening?value('animationSpan'):1):0;
   time+=step;
   read();
   if(!names.length&&!cue)return values;
   // Changing the spectral grid replays the entire audio history. Sample
   // these two sources at 10 Hz, or immediately on an edit during pause.
   gridElapsed+=elapsed;
   if(gridElapsed>=.1||frame.modulations!==mods){
    gridTime=time;gridElapsed=0;
   }
   Object.assign(frame,values);
   if(opening){
    frame.modulations=mods;
    frame.animationStep=step;
   }
   for(const name of names)frame[name]=value(name);
   if(cue?.factory){
    frame.factory=Object.assign(factoryFrame,values.factory);
    frame.factory[cue.name]=cue.value;
   }else if(cue)frame[cue.name]=cue.value;
   return frame;
  }
  return {read,set,replace,matches,matchesField,defaults,value,sample,hold,accepts:name=>byName.has(name),canHold:name=>byName.has(name)||momentary.has(name)};
 }

 define('file:presets/frequencia-materia.js',[
  ["matterBass","Expansão da espiral",0,2,.05,1,"Abre os braços da espiral nos graves depois que a malha vira poeira.","sound","×"],
  ["matterSpark","Cintilação da poeira",0,2,.05,1,"Aumenta as faíscas nos agudos durante a dispersão dos pontos.","sound","×"],
 ]);
 define('file:presets/aurora.js',[
  ["curtainFold","Dobras das cortinas",0,2,.05,1,"Aprofunde as dobras para concentrar a luz em faixas sobre a serra.","shader","×"],
  ["lakeReflection","Reflexo no lago",0,3,.05,1,"Ilumina o reflexo abaixo da serra sem clarear o céu.","color","×"],
  ["curtainLight","Luz da aurora",0,2,0.05,1,"Clareia as cortinas e seu reflexo no lago.","shader"],
  ["curtainHeight","Altura das cortinas",0.5,1.75,0.05,1,"Estende ou comprime verticalmente as cortinas da aurora.","shader"],
 ]);
 define('file:presets/aurum-vivo.js',[
  ["goldenMist","Névoa",0,2,0.05,1,"Regula a névoa que cobre as árvores e pontes distantes.","filter","×"],
 ]);
 define('file:presets/avs-bass-spin.js',[
  ["bladeReach","Alcance das lâminas",0.3,0.9,0.01,0.66,"Amplia o alcance das pontas a partir do núcleo.","shader"],
  ["bassTorque","Impulso dos graves",0,3,0.05,1.8,"Determina quanto os graves aceleram o giro.","sound"],
  ["bladeHue","Matiz das lâminas",0,360,1,208,"Desloca o ponto de partida da paleta das lâminas.","color"],
 ]);
 define('file:presets/avs-dot-plane.js',[
  ["rippleSpeed","Velocidade da ondulação",0,5,0.05,2.4,"Ajusta a velocidade com que a ondulação percorre as fileiras.","motion"],
  ["rippleDepth","Profundidade da ondulação",0,125,1,66,"Ajusta a amplitude do movimento que deforma o plano.","shader"],
  ["planeHue","Matiz da fileira inicial",0,360,1,177,"Desloca o início do gradiente de cor das colunas.","color"],
  ["dotSize","Tamanho dos pontos",0.45,1.9,0.05,1,"Redimensiona os pontos nas variantes que exibem pontos.","shader"],
 ]);
 define('file:presets/avs-roto-feedback.js',[
  ["ribbonLifetime","Persistência das fitas",0.5,2,0.05,1,"Multiplica a duração dos rastros em cada variante.","filter"],
  ["ribbonWaveGain","Resposta da fita à onda",0,0.35,0.01,0.14,"Ajusta a deflexão das fitas pela forma de onda ao vivo.","sound"],
  ["rotoSwing","Amplitude de rotação",0,0.75,0.01,0.32,"Ajusta a amplitude do componente principal do giro oscilante.","motion"],
 ]);
 define('file:presets/avs-scope-star.js',[
  ["starWaveGain","Resposta à forma de onda",0,1.8,0.05,1,"Determina quanto a forma de onda deforma o raio da estrela.","sound"],
  ["starScale","Escala da estrela",0.2,0.6,0.01,0.41,"Ajusta o tamanho total das pétalas e das fitas.","shader"],
  ["starTrail","Persistência da estrela",0.2,4,0.05,1.65,"Ajusta quanto tempo os traços da estrela permanecem visíveis.","filter"],
 ]);
 define('file:presets/cloud-creatures.js',[
  ["cloudCoverage","Cobertura das nuvens",0,2,0.05,1,"Altera a opacidade das camadas de nuvens.","shader"],
  ["silverLining","Realce das bordas",0,2,0.05,1,"Altera quanto as bordas iluminadas refletem luz.","shader"],
  ["windPace","Velocidade do vento",0,2,0.05,1,"Altera a deriva das camadas de nuvens.","motion"],
 ]);
 define('file:presets/color-additive.js',[
  ["sirenRate","Ritmo das sirenes",0.35,1.2,0.05,1.0,"Regula a cadência com que as duas cores alternam.","motion"],
  ["sirenSpread","Dispersão da luz",0.5,1.55,0.05,1.0,"Altera o alcance das duas fontes grandes de luz colorida.","shader"],
 ]);
 define('file:presets/couch-jacquard.js',[
  ["weaveScale","Escala da trama",0.12,0.38,0.01,0.23,"Altera o tamanho dos chevrons e o espaçamento das faixas do tecido.","shader"],
  ["foldDepth","Amplitude das dobras",0,1.65,0.05,1.0,"Aumenta ou suaviza a ondulação que corre pelas faixas.","sound"],
 ]);
 define('file:presets/dog-friendly.js',[
  ["ambientPace","Velocidade do fundo",0.25,1.5,0.05,1.0,"Ajusta o ritmo dos pássaros distantes, das formigas e da luz de fundo.","motion"],
  ["poolLight","Luminosidade do fundo",0,1.4,0.05,1.0,"Aumenta a intensidade da mancha azul de luz sobre o piso.","color"],
 ]);
 define('file:presets/embroidery-hoop.js',[
  ["threadWidth","Espessura da linha",0.45,2,0.05,1.0,"Altera a espessura do fio costurado e do fio junto à agulha.","shader"],
 ]);
 define('file:presets/fft-playground.js',[
  ["traceWidth","Espessura da linha",0.15,4,0.05,0.65,"Aumenta a meia largura da linha branca em pixels.","shader"," px"],
  ["traceGain","Altura do espectro",0.1,3,0.05,1,"Amplifica a altura dos picos da FFT mantendo a base fixa.","sound","×"],
 ]);
 define('file:presets/fractal-julia.js',[
  ["fractalScale","Escala do fractal",0.55,1.6,0.05,1,"Amplia ou reduz o enquadramento das curvas e dos conjuntos.","shader"],
  ["audioZoom","Zoom musical",0,1.5,0.05,0.65,"Altera quanto a energia musical aproxima a câmera em Julia e Mandelbrot.","sound"],
  ["hilbertJitter","Deslocamento por frequência",0,100,1,50,"Cada frequência tem um lugar na curva. Em 0% a emissão fica no centro da subfaixa. Em 100% ela acompanha a frequência em todo o trecho.","sound","%"],
 ]);
 define('file:presets/pipes.js',[
  ["pipeRate","Crescimento",0.25,3,0.05,1,"Ajusta a velocidade de construção dos canos.","motion","×"],
  ["pipeBends","Frequência de curvas",0,1,0.05,0.35,"Aumenta a chance de virar a cada trecho livre.","shader"],
 ]);
 define('file:presets/frente-de-choque.js',[
  ["force","Força do impacto",0.2,2,0.05,1,"Ajusta a força com que cada batida desloca as gotas e levanta respingos.","sound","×"],
  ["propagation","Velocidade da onda",0.5,2,0.05,1,"Ajusta a velocidade de expansão da onda de pressão.","motion","×"],
  ["rainfall","Chuva",0,2,0.05,1,"Regula a quantidade de gotas que caem na cena.","shader","×"],
  ["condensation","Condensação",0,2,0.05,1,"Regula a intensidade da névoa de condensação.","shader","×"],
 ]);
 define('file:presets/guitar-resonance.js',[
  ["stringTravel","Amplitude das cordas",0.25,2.4,0.05,1.0,"Controla o quanto as cordas se desviam da posição de repouso.","sound"],
  ["stringDecay","Duração da ressonância",0.35,2.5,0.05,1.0,"Altera o tempo de vibração após um ataque ou dedilhado.","sound"],
 ]);
 define('file:presets/handdrawn-garden.js',[
  ["nibPressure","Espessura da caneta",0.35,2,0.05,1.0,"Altera a espessura dos traços sobre o papel.","shader"],
  ["penDeflection","Desvio da caneta",0,1.75,0.05,1.0,"Altera a amplitude dos arcos que a música faz a caneta desenhar.","sound"],
 ]);
 define('file:presets/hyperdrive.js',[
  ["wallLight","Luz das paredes",0,2,0.05,1,"Intensifica a luz das células e da passagem.","shader"],
  ["sourceGlow","Luz do ponto de fuga",0,2,0.05,1,"Realça o ponto luminoso à frente do túnel.","shader"],
 ]);
 define('file:presets/infinity-ribbon.js',[
  ["ribbonMemory","Persistência da tinta (s)",1,12,0.25,6.0,"Altera quanto tempo a tinta permanece na camada giratória.","motion"],
  ["historySpin","Giro do histórico",-2,2,0.05,1.0,"Controla o giro da tinta depositada. Valores negativos invertem o sentido.","motion"],
 ]);
 define('file:presets/kaleido-glass.js',[
  ["glassMemory","Persistência do vitral",0.25,2,0.05,1.0,"Altera o tempo de desaparecimento das peças registradas.","motion"],
  ["glassSpin","Amplitude da oscilação",0,2,0.05,1.0,"Altera o balanço do vitral ao redor do centro.","motion"],
  ["glassHalo","Intensidade do halo",0,0.8,0.01,0.68,"Ajusta a luminosidade difusa sobre o vidro.","filter"],
 ]);
 define('file:presets/kaleido-liquid.js',[
  ["flowRate","Velocidade da corrente",0,2,0.05,1.0,"Multiplica a velocidade do giro da tinta, incluindo a corrente invertida na variante.","motion"],
  ["foldScale","Escala das dobras",0.65,1.5,0.05,1.0,"Muda a extensão das dobras e das pétalas em relação ao centro.","shader"],
 ]);
 define('file:presets/kaleido-pintura.js',[
  ["paintFinish","Preenchimento",0,9,1,0,"Mantém o desenho original ou preenche as formas com pigmento sólido.","shader"],
  ["paintGround","Fundo",0,4,1,0,"Mude o papel sem perder os traços.","shader"],
  ["paintRed","Fundo · vermelho",0,255,1,30,"Canal vermelho do papel personalizado.","color"],
  ["paintGreen","Fundo · verde",0,255,1,38,"Canal verde do papel personalizado.","color"],
  ["paintBlue","Fundo · azul",0,255,1,55,"Canal azul do papel personalizado.","color"],
  ["mandalaTool","Instrumento",0,10,1,0,"Escolha como a ponta deposita pigmento em cada gesto.","shader"],
  ["mandalaOrder","Construção",0,9,1,0,"Define a ordem em que os gestos aparecem.","shader"],
  ["mandalaSymmetry","Simetria",0,9,1,0,"Distribui os gestos pela folha. Fixa mantém a orientação da obra.","shader"],
  ["mandalaMemory","Memória",0,10,1,0,"Long History e Super Long History sobrepõem voltas com secagem gradual. Permanente conserva as marcas até C.","motion"],
  ["mandalaDuration","Duração da obra",0,900,5,0,"Em Permanente, distribui os gestos pelo tempo escolhido. O silêncio pausa a contagem. Zero segue a música.","motion","s"],
  ["mandalaPressure","Pressão",0.1,2,0.05,1,"Controla a carga de tinta e a largura da ponta.","shader"],
  ["mandalaTipDrift","Variação do ponto de desenho",0,2,0.05,1,"Desloca suavemente o início de cada novo traço. Zero mantém a ponta fixa.","motion"],
  ["mandalaHand","Gesto à mão livre",0,2,0.05,0.25,"Irregularidade da linha depositada.","shader"],
  ["mandalaCorner","Angularidade",0,1,0.05,0,"Aproxima as curvas de segmentos retos.","shader"],
  ["mandalaPens","Pincéis simultâneos",1,6,1,3,"Quantas camadas podem crescer juntas. Use 1 para desenhar uma por vez.","shader"],
  ["mandalaSpace","Espaço entre motivos",0,0.6,0.02,0.08,"Deixa mais papel visível entre elementos.","shader"],
  ["mandalaDepth","Recursão",1,5,1,3,"Número de ramificações sucessivas.","shader"],
  ["mandalaScale","Escala da obra",0.4,1.1,0.01,1,"Ajusta a composição inteira na folha.","shader"],
  ["paintMood","Clima",0,2,1,0,"Zen desenha devagar. Fritar acelera as ondas, as cores e a resposta musical.","shader"],
  ["pigmentShift","Variação da cor da tinta",0,250,5,185.0,"Amplia a variação de cor da tinta conforme o timbre.","color"],
  ["rotationRate","Velocidade da rotação",0,2,0.05,1.0,"Regula a velocidade com que a pintura gira dentro dos espelhos.","motion"],
  ["dryingRate","Secagem da tinta",0.25,2,0.05,1.0,"Valores maiores apagam as marcas depositadas em menos tempo.","motion"],
  ["mandalaLayers","Camadas",3,12,1,6,"Distribui o desenho em faixas concêntricas.","shader"],
  ["mandalaSegments","Segmentos por volta",0,48,1,0,"Zero deixa cada camada escolher a sua divisão.","shader"],
  ["mandalaLength","Comprimento dos traços",0.15,1.5,0.05,1,"Regula o alcance dos traços dentro de cada faixa.","shader"],
  ["mandalaHistory","Histórico",0.05,20,0.05,6,"Janela máxima de memória. Os anéis internos guardam mais tempo.","motion","s"],
  ["mandalaArchive","Gravura permanente",0,1,1,0,"Conserva os traços até limpar com C.","motion"],
  ["mandalaDetail","Detalhe ornamental",1,6,1,3,"Número de fios, ecos e subdivisões.","shader"],
  ["mandalaAxes","Eixos de simetria",0,24,1,0,"Zero usa a simetria do modelo. S transforma a divisão dos próximos gestos.","shader"],
  ["mandalaWarp","Curvatura do gesto",0,1.5,0.05,1,"Regula o arco dos traços.","shader"],
  ["mandalaMorph","Velocidade do desenho",0.1,3,0.1,1,"Controla a evolução das formas e a troca de eixos.","motion"],
  ["mandalaDrift","Independência das camadas",0,1,0.05,0.65,"Desloca as fases e as rotações em sentidos alternados.","motion"],
  ["mandalaWidth","Espessura do traço",0.25,3,0.05,1,"Regula a pressão do pincel.","shader"],
  ["mandalaResponse","Resposta à música",0,2,0.05,1,"Regula o efeito do espectro na forma e na luz.","motion"],
  ["mandalaPalette","Paleta da mandala",0,9,1,0,"Escolha a família de pigmentos.","color"],
  ["mandalaSignal","O que cada segmento representa",0,5,1,0,"Alterne entre faixas, frequências, memória e ataques.","shader"],
 ]);
 const paintFields=fields.get('file:presets/kaleido-pintura.js');
 Object.assign(paintFields.find(f=>f.name==='paintFinish'),{detail:false,options:['Original','Sólida','Contorno','Alternada','Parcial','Hachura','Pontos','Aquarela','Gradiente','Musical']});
 Object.assign(paintFields.find(f=>f.name==='paintMood'),{detail:false,options:['Normal','Zen','Fritar']});
 Object.assign(paintFields.find(f=>f.name==='paintGround'),{detail:false,options:['Preto','Branco','Marfim','Papel','Personalizado']});
 for(const [name,options] of Object.entries({
  mandalaTool:['Do modelo','Caneta técnica','Esferográfica','Nanquim','Caligrafia','Pincel seco','Aquarela','Marcador','Pontilhismo','Areia','Luz'],
  mandalaOrder:['Do centro','De fora para dentro','Por setores','Por instrumentos','Por camadas','Simultânea','Espiral','Orgânica','Musical','Livre'],
  mandalaSymmetry:['Do modelo','Fixa','Espelhada','Bilateral','Quadrangular','Hexagonal','Octogonal','Espiral','Assimétrica','Livre'],
  mandalaMemory:['Renovar camadas','Instantânea','Rastro curto','Rastro longo','Secagem','Acumular','Permanente','Renovar regiões','Desconstruir','Long History','Super Long History'],
  mandalaArchive:['Desligada','Até limpar']
 }))paintFields.find(f=>f.name===name).options=options;
 paintFields.find(f=>f.name==='mandalaPalette').options=['Do modelo','Ouro antigo','Porcelana','Aurora','Jardim noturno','Fogo ritual','Bioluminescência','Monocromática','Espectral','Opala'];
 paintFields.find(f=>f.name==='mandalaSignal').options=['Do modelo','Banda por camada','Frequência por segmento','Histórico por ângulo','Ataques','Contraste entre frequências'];
 define('file:presets/kaleido-silk.js',[
  ["silkMemory","Persistência da seda (s)",0.08,1,0.02,0.36,"Altera o tempo em que as fibras luminosas permanecem no rastro.","motion"],
  ["silkOpening","Abertura da seda",0.4,1.8,0.05,1.0,"Altera o tamanho da abertura no centro do tecido espelhado.","shader"],
  ["silkHalo","Intensidade do halo",0,0.75,0.01,0.31,"Ajusta o brilho difuso que envolve as fibras.","filter"],
 ]);
 define('file:presets/mandelbrot-dive.js',[
  ["descentPace","Velocidade da queda",0.25,1.6,0.05,1,"Modula a descida ao longo do percurso e a pressão do vento.","motion"],
  ["turbulenceShake","Vibração da turbulência",0,2,0.05,1,"Altera a vibração da câmera durante a queda rápida.","motion"],
 ]);
 define('file:presets/moire-fluid.js',[
  ["phaseRate","Ritmo da metamorfose",0.1,1.5,0.05,0.65,"Regula a velocidade das ondulações que percorrem a grade.","motion"],
  ["blurStrength","Desfoque da trama",0,2,0.05,1.0,"Multiplica o desfoque suave que varia ao longo do tempo.","filter"],
  ["spacingScale","Espaçamento da trama",0.65,1.55,0.05,1.0,"Modifica a distância média entre linhas ou anéis.","shader"],
 ]);
 define('file:presets/negroni-amber.js',[
  ["glassSlosh","Balanço do líquido",0,2,0.05,1,"Ajusta quanto o áudio inclina e desloca as lâminas de vidro.","sound"],
  ["glassGrowth","Abertura das lâminas",0.9,2.5,0.01,1.65,"Altera a curva de crescimento das lâminas ao saírem da profundidade.","shader"],
  ["glassTint","Densidade da cor do vidro",0,0.8,0.01,0.36,"Ajusta o quanto as lâminas absorvem luz para realçar sua tonalidade.","color"],
 ]);
 define('file:presets/organic-mycelium.js',[
  ["rootSpeed","Velocidade dos filamentos",0.25,2,0.05,1,"Ajusta quanto as pontas avançam enquanto há sinal.","motion"],
  ["rootWidth","Espessura dos filamentos",0.35,1.4,0.05,1,"Ajusta a largura dos novos traços.","shader"],
 ]);
 define('file:presets/perlin-current.js',[
  ["veinWidth","Espessura dos veios",0.35,2.2,0.05,1.0,"Ajusta a espessura dos novos veios sem alterar as fissuras já pintadas.","shader"],
  ["washReach","Alcance da lavagem",0.35,2,0.05,1.0,"Estende as manchas minerais para os lados das novas fissuras.","shader"],
 ]);
 define('file:presets/permanent-points.js',[
  ["pigmentSize","Tamanho dos pontos",0.3,2.2,0.05,1.0,"Muda o tamanho dos novos pontos de pigmento.","shader"],
  ["chromaFringe","Intensidade das franjas",0,0.75,0.01,0.32,"Controla a intensidade das cópias coloridas sobre a tinta depositada.","color"],
 ]);
 define('file:presets/polar-loom.js',[
  ["loomSpin","Velocidade do tear",0,0.119,0.007,0.049,"Controla o giro do tear e o ritmo da oscilação no modelo Poente.","motion"],
  ["loomScale","Escala do tear",0.33,0.78,0.01,0.58,"Define o alcance da trama polar em relação ao centro.","shader"],
 ]);
 define('file:presets/polar-rose.js',[
  ["roseMemory","Memória das rosas",0.3,1.6,0.05,1.0,"Altera a duração dos anéis que se propagam nas variantes que os desenham.","motion"],
  ["roseScale","Escala das rosas",0.32,0.82,0.01,0.62,"Altera o tamanho das curvas, das nervuras e das centelhas.","shader"],
 ]);
 define('file:presets/psychedelic-liquid.js',[
  ["liquidRotation","Rotação do líquido",0,0.15,0.001,0.046,"Ajusta o giro contínuo dos contornos.","motion"],
  ["liquidTurbulence","Turbulência do líquido",0,2,0.05,1,"Modula a ondulação irregular dos contornos.","shader"],
  ["liquidHue","Matiz inicial do líquido",0,360,1,207,"Desloca o início da paleta sem alterar a deriva cromática.","color"],
  ["liquidTrail","Persistência do líquido",0.4,4,0.1,1.9,"Ajusta quanto tempo os quadros anteriores ficam visíveis na variante com rastro.","filter"],
 ]);
 define('file:presets/psychedelic-tunnel.js',[
  ["tunnelSpeed","Velocidade do túnel",0.02,0.2,0.001,0.083,"Ajusta a velocidade base de avanço pelos anéis.","motion"],
  ["tunnelTwist","Torção do túnel",0,2.5,0.01,1.22,"Altera a diferença de rotação entre a entrada e o fundo.","shader"],
  ["railHue","Matiz inicial dos trilhos",0,360,1,185,"Desloca o início da paleta dos trilhos luminosos.","color"],
 ]);
 define('file:presets/retro-scope.js',[
  ["scopeGain","Ganho do traço",0.35,1.8,0.05,1,"Amplia o traço no CRT, na bancada e no monitor de fase.","sound"],
  ["radarSweep","Velocidade do radar",0.1,0.8,0.01,0.4,"Ajusta o ritmo de varredura na variante Radar Beep.","motion"],
  ["radarEchoTime","Persistência do radar",0.4,1.8,0.05,1,"Multiplica o tempo de permanência dos ecos do Radar Beep.","filter"],
 ]);
 define('file:presets/retro-spectrum.js',[
  ["spectrumGain","Ganho das barras",0.25,3,0.01,1.24,"Aumenta a altura das barras e dos picos para o mesmo sinal.","sound"],
  ["barRelease","Queda das barras",0.25,5,0.05,2.5,"Ajusta a velocidade de retorno das barras após um pico de áudio.","motion"],
  ["phosphorFade","Queda do fósforo",0.15,2,0.01,0.88,"Ajusta a velocidade com que a imagem residual se apaga.","filter"],
 ]);
 define('file:presets/retro-vortex.js',[
  ["vortexSpin","Velocidade do vórtice",0,1,0.01,0.37,"Ajusta o giro dos traços em torno do centro.","motion"],
  ["waveDistortion","Deformação pela onda",0,0.45,0.01,0.22,"Ajusta a ondulação dos laços com a forma de onda.","sound"],
  ["vortexTrail","Persistência do vórtice",0.2,2.5,0.01,0.73,"Ajusta o tempo de rastro do vórtice.","filter"],
 ]);
 define('file:presets/science-cochlea-3d.js',[
  ["cochleaGain","Ganho do relevo coclear",0.2,3,0.05,1,"Aumenta a resposta do relevo da cóclea ao espectro.","sound"],
  ["cochleaOrbit","Velocidade da órbita",0,0.3,0.005,0.055,"Define a velocidade base de rotação da cena.","motion"],
  ["cochleaHistory","Intervalo entre camadas",0.1,0.5,0.005,0.165,"Define a duração representada pelas camadas sucessivas do histórico.","motion"],
 ]);
 define('file:presets/scope-bench.js',[
  ["scopeGain","Ganho vertical",0.35,1.8,0.05,1,"Ajusta a altura do traço em cada canal.","sound"],
  ["scopeTimebase","Duração da janela",0.35,2,0.05,1,"Ajusta o trecho exibido no eixo horizontal dentro da amostragem disponível.","shader"],
  ["glassBend","Curvatura do vidro",0,0.24,0.01,0.09,"Ajusta a curvatura do traço e da grade perto das bordas.","shader"],
 ]);
 define('file:presets/scope-phase.js',[
  ["phaseGain","Ganho do monitor de fase",0.35,1.8,0.01,0.88,"Ajusta a amplitude do traço dentro do mostrador.","sound"],
  ["phaseDelay","Defasagem do sinal mono",1,96,1,16,"Ajusta o atraso, em amostras, do segundo eixo quando só há um canal.","sound"],
  ["phaseGridSize","Tamanho do mostrador",0.25,0.5,0.005,0.445,"Redimensiona a grade circular e a área do traço.","shader"],
 ]);
 define('file:presets/see-sound.js',[
  ["riseTime","Tempo de subida (s)",0.006,0.09,0.003,0.018,"Valores menores fazem a linha subir mais rápido com ataques sonoros.","sound"],
  ["fallTime","Tempo de descida (s)",0.015,0.25,0.005,0.065,"Aumente para que a linha caia mais devagar depois de cada pico.","sound"],
  ["curveLift","Ganho de amplitude da linha",2,14,0.25,7.0,"Aumenta a altura da linha para a mesma intensidade sonora.","sound"],
 ]);
 define('file:presets/shader-aperture-run.js',[
  ["flightPace","Ritmo do percurso",0.35,1.6,0.01,0.86,"Altera a progressão do voo e o ritmo de chegada às passagens.","motion"],
  ["cameraShake","Vibração da câmera",0,2,0.05,1,"Muda a vibração da câmera na aproximação às passagens.","motion"],
 ]);
 define('file:presets/shader-arrays.js',[
  ["layerOffset","Torção entre camadas",-0.8,1.2,0.01,0.47,"Muda a defasagem angular de uma camada para a próxima.","shader"],
  ["layerFalloff","Escala entre camadas",0.65,0.9,0.005,0.815,"Altera a proporção de tamanho entre anéis sucessivos.","shader"],
 ]);
 define('file:presets/shader-bulb-atlas.js',[
  ["fractalLight","Luz do fractal",0,2,0.05,1,"Altera a emissão da matéria fractal sem mudar o campo estelar.","shader"],
  ["nebulaLight","Luz da nebulosa",0,2,0.05,1,"Altera o brilho das dobras coloridas atrás dos contornos.","shader"],
 ]);
 define('file:presets/shader-club-fog.js',[
  ["mistLight","Luz da névoa",0,2,0.05,1,"Altera quanto os feixes iluminam a névoa.","shader"],
  ["projectorOutput","Luz dos projetores",0,2,0.05,1,"Altera a intensidade das projeções ao longo do show.","shader"],
 ]);
 define('file:presets/shader-fire.js',[
  ["flameLight","Luz do fogo",0,2,0.05,1,"Ajusta a intensidade luminosa das chamas nos diferentes modos.","shader"],
  ["emberLight","Luz das fagulhas",0,2,0.05,1,"Realça ou apaga as partículas brilhantes que sobem.","shader"],
  ["flameTurbulence","Turbulência das chamas",0,2,0.05,1,"Altera o desvio lateral dos filamentos de fogo.","motion"],
  ["heatLoss","Perda de calor",0.35,2,0.05,1,"Controla a velocidade com que o fogo esfria durante a subida.","shader"],
  ["emberRate","Quantidade de brasas",0,2,0.05,1,"Altera a frequência com que novas brasas se desprendem.","shader"],
  ["emberFuel","Combustível das brasas",0,120,1,80,"Ajusta a intensidade de combustão na ausência de graves.","shader"],
  ["emberBass","Combustível pelos graves",0,255,1,175,"Ajusta quanto os graves intensificam a chama.","sound"],
 ]);
 define('file:presets/shader-laser.js',[
  ["rosetteLight","Luz dos contornos",0,2,0.05,1,"Altera o brilho do contorno principal e dos feixes laterais.","shader"],
  ["diffractionLight","Luz da difração",0,2,0.05,1,"Realça ou reduz os pontos de difração no interior da rosácea.","shader"],
 ]);
 define('file:presets/shader-luminous-corridor.js',[
  ["beamExposure","Luz dos feixes",0,2,0.05,1,"Altera a intensidade da luz integrada antes da compressão.","shader"],
  ["fogDepth","Atenuação da névoa",0.005,0.08,0.001,0.027,"Altera quanto a névoa apaga os feixes distantes.","shader"],
  ["corridorPace","Velocidade da travessia",0,2,0.05,1,"Altera a velocidade de avanço ao longo do corredor.","motion"],
 ]);
 define('file:presets/shader-nebula-drift.js',[
  ["bassSurge","Impulso dos graves",0,0.7,0.01,0.19,"Altera a aceleração do voo em passagens com graves sustentados.","sound"],
  ["lensBreath","Pulso da lente",0,0.12,0.005,0.035,"Aumenta ou suaviza a variação de abertura da lente durante o voo.","motion"],
 ]);
 define('file:presets/shader-nebula-family.js',[
  ["cloudLight","Luz do gás",0,2,0.05,1,"Altera o brilho do gás tanto na Mandala quanto no Fractal Halo.","shader"],
  ["haloLight","Luz do halo",0,2,0.05,1,"Realça ou reduz o brilho das dobras fractais nas duas variantes.","shader"],
 ]);
 define('file:presets/shader-neon-district.js',[
  ["cityExposure","Luz da cidade",0,2,0.05,1,"Altera a exposição da arquitetura e da rua.","shader"],
  ["neonLight","Luz das luminárias",0,2,0.05,1,"Altera a emissão de faróis, letreiros e luzes na composição.","shader"],
 ]);
 define('file:presets/shader-octogram.js',[
  ["inkDensity","Densidade da tinta",0,2,0.05,1,"Altera a presença das camadas de tinta no volume.","shader"],
  ["volumeLight","Luz do volume",0,2,0.05,1,"Altera a intensidade antes da compressão dos realces.","shader"],
 ]);
 define('file:presets/shader-saturn.js',[
  ["shadowLift","Compensação de sombras",0,2,0.05,1,"Clareia a câmera durante eclipses e trechos na sombra de Saturno.","color","×"],
 ]);
 define('file:presets/shader-storm.js',[
  ["flockTravel","Deslocamento da revoada",0,2,0.05,1,"Altera a velocidade de travessia das aves com Revoada ativada.","motion"],
  ["wingRate","Batida das asas",0,2,0.05,1,"Altera a velocidade das asas com Revoada ativada.","motion"],
 ]);
 define('file:presets/shader-warp-stars.js',[
  ["flareGain","Brilho das erupções",0,2,0.05,1,"Altera a força dos clarões produzidos pelas estrelas próximas.","shader"],
  ["warpPace","Velocidade estelar",0,2,0.05,1,"Altera o avanço pelo campo de estrelas.","motion"],
 ]);
 define('file:presets/sound-wave-field.js',[
  ["surfaceDepth","Relevo das ondas",0.25,1.8,0.05,1.0,"Controla o desnível da superfície desenhada pela interferência.","shader"],
  ["waveformDepth","Relevo da forma de onda",0,2,0.05,1.0,"Controla a ondulação fina desenhada pela forma de onda do áudio.","sound"],
  ["waveMemory","Persistência das ondas",0.25,2.2,0.05,1.0,"Altera por quanto tempo o eco da malha permanece no fundo.","motion"],
 ]);
 define('file:presets/spectral-stereo.js',[
  ["weaveMemory","Memória dos fios (s)",1.2,8.4,0.2,4.8,"Altera o tempo de viagem dos fios desde a fenda central.","motion"],
  ["sliceRelief","Relevo do espectro",0,0.2,0.005,0.105,"Controla o deslocamento de cada fio em resposta ao som.","sound"],
 ]);
 define('file:presets/spectral-weave.js',[
  ["ageFade","Desvanecimento dos fios",0.1,2.5,0.05,0.65,"Aumente para escurecer os fios conforme se afastam da linha de emissão.","motion"],
  ["meterLength","Alcance do medidor",0,1.3,0.05,1.0,"Ajusta o comprimento das barras junto à linha de emissão.","sound"],
 ]);
 define('file:presets/spectral-wow.js',[
  ["graphiteDelay","Atraso entre fios",0,12,0.5,5,"Separe os fios no tempo. Em zero, todos percorrem a mesma curva.","motion"," ms"],
  ["graphiteReflection","Reflexo nas pontas",0,60,1,24,"Ajuste a força da onda que volta invertida após um ataque grave.","sound","%"],
  ["fieldWidth","Largura da tapeçaria",0.55,0.98,0.01,0.94,"Altera a largura ocupada pelas linhas empilhadas.","shader"],
  ["traceRelief","Relevo das cristas",0.25,2.2,0.05,1.0,"Altera a altura dos picos nos traços da tapeçaria.","shader"],
 ]);
 define('file:presets/terrain-history.js',[
  ["starCount","Quantidade de estrelas",0,360,1,120,"Adicione estrelas sem deslocar as que já estão no céu. Em zero, restam as nebulosas e os meteoros.","shader"],
  ["starSize","Tamanho das estrelas",0.25,3,0.05,1,"Aumenta os pontos de luz sem alterar a quantidade.","shader","×"],
  ["skyDrift","Velocidade do céu",0,4,0.05,1,"Move estrelas e nebulosas sem alterar o terreno. Em zero o céu ainda cintila.","motion","×"],
  ["meteorTrail","Cauda dos meteoros",0.15,1.4,0.05,1,"Encurta ou prolonga o rastro quando uma batida forte dispara um meteoro.","filter","×"],
  ["nebulaGlow","Luz das nebulosas",0,5,0.05,1,"Realça as nuvens de luz atrás das estrelas ou apaga as nuvens em zero.","color","×"],
 ]);
 define('file:presets/travessia.js',[
  ["journeyZoom","Aproximação da cena",1,1.75,0.01,1,"Aproxime a câmera do caminho sem mudar o passo do viajante.","motion","×"],
  ["windForce","Força do vento",0,2,0.05,1,"Modula as rajadas da paisagem e o movimento do tecido.","motion","×"],
  ["edgeShade","Vinheta nas bordas",0,1,0.01,1,"Suaviza o escurecimento dos cantos. Em zero as bordas ficam livres.","filter"],
 ]);
 define('file:visual.js',[
  ["historyFov","Campo de visão",55,115,1,85,"Aumente para ver uma parte maior do histórico.","motion","°"],
  ["orbitSweep","Amplitude da órbita",0,85,.5,60,"Em zero a câmera para de balançar. Abra o ângulo para ver o histórico de lado.","motion","°"],
  ["orbitPeriod","Duração da órbita",8,90,1,26,"Um período maior deixa o passeio da câmera mais lento.","motion"," s"],
 ]);
 define('file:presets/wine-velvet.js',[
  ["velvetResponse","Resposta musical do veludo",0,0.6,0.01,0.1,"Aumenta a influência do áudio sobre as dobras e reflexos.","sound"],
  ["velvetTempo","Velocidade do veludo",0,0.6,0.01,0.19,"Regula a velocidade base de deslocamento do tecido.","motion"],
  ["velvetFolds","Amplitude das dobras",0,2,0.05,1,"Ajusta a profundidade das ondulações finas do tecido.","shader"],
 ]);
 define('file:presets/wireframe-orbital.js',[
  ["orbitalScale","Escala orbital",0.65,1.4,0.01,1,"Ajusta o tamanho projetado da forma.","shader"],
  ["reliefStrength","Relevo musical",0,2,0.05,1,"Amplifica a deformação da superfície em resposta ao espectro.","sound"],
  ["orbitalLineWidth","Espessura da malha",0.5,2,0.05,1,"Ajusta a espessura dos segmentos nas variantes que exibem linhas.","shader"],
 ]);
 define('file:presets/wireframe-peaks.js',[
  ["terrainOrbit","Velocidade da órbita",0,0.3,0.005,0.09,"Regula o giro da câmera quando a órbita está ativa.","motion"],
  ["peakElevation","Elevação dos picos",0.25,1.8,0.05,1,"Ajusta a altura da componente espectral do relevo.","sound"],
  ["terrainFieldOfView","Enquadramento do terreno",0.65,1.25,0.01,1,"Aproxima ou afasta o palco e a paisagem.","shader"],
 ]);
 fields.set('file:presets/fabrica.js',fields.get('file:presets/travessia.js'));
 define('file:presets/vfd.js',[
  ["tubePeakHold","Retenção dos picos",0,2,0.01,0.48,"Tempo que o indicador mantém o máximo nas placas com barras de pico.","sound"," s"],
  ["tubeRelease","Resposta na descida",0.25,3,0.05,1,"Alonga a queda das barras e da matriz de pontos depois de um ataque.","sound","×"],
 ]);
 // Axes overwritten by a bundled pixel equation have no visible effect.
 // Each row lists the active parameters, then those unlocked by an edit to
 // the wave, warp, echo or transform. Imported presets use live discovery.
 const profiles=[
  ['milkdrop-acid-wiring','wave_a','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-alien-fish-pond','dx dy rot sx sy warp wave_a zoom','cx cy warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-alien-web-bouncer','rot sx sy warp wave_a zoom','cx cy warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-area-51','rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-artificial-poles','cx cy decay dx dy echo_alpha gammaadj rot sx sy warp warpanimspeed warpscale wave_a zoom','echo_zoom wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-astral-projection','dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-atom-smasher','dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-blue-light-condition','cx cy decay dx dy echo_alpha echo_zoom gammaadj sx sy warp warpanimspeed warpscale wave_a','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-bouncing-balls-double-mindblob-neon','rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-cauldron-painterly-2','dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','cx cy'],
  ['milkdrop-charisma','cx dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','cy'],
  ['milkdrop-diamond-cutter-camille','dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-enterstate','cx sx sy wave_a','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-extreme-heat','cx cy dx sx sy wave_a','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-fractaldrop-triple-mix','dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','cx cy'],
  ['milkdrop-ghost-city','cx dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','cy wave_scale wave_smoothing wave_x'],
  ['milkdrop-glass-eddy','cx cy decay dx dy echo_alpha gammaadj rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','echo_zoom'],
  ['milkdrop-glowsticks-v2-05-and-proton-lights','decay dx dy echo_alpha gammaadj rot sx sy warp wave_a','cx cy echo_zoom warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-hurricane-nightmare-posterize-mix','cx cy decay dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom',''],
  ['milkdrop-infinity-2010-update','cx dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','cy'],
  ['milkdrop-infused-with-the-spiral','dx dy rot sx sy warp wave_a zoom','cx cy warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-jelly-showoff-parade','rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-leonardo-da-vincis-balloon','cx cy dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom',''],
  ['milkdrop-magellans-nebula','cx cy dx dy rot sx sy wave_a wave_scale wave_smoothing wave_x wave_y zoom',''],
  ['milkdrop-mandala-chasers','cx cy decay dx dy echo_alpha echo_zoom gammaadj sx warp warpanimspeed warpscale wave_a','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-mandelbox-explorer','cx sx sy',''],
  ['milkdrop-mashup-431','cx cy dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-mig-304','cx cy dx dy echo_alpha gammaadj rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing zoom','echo_zoom wave_x wave_y'],
  ['milkdrop-neon-mindblob-grafitti','rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-oozing-resistance','cx cy decay echo_alpha echo_zoom gammaadj sx sy warp wave_a','warpanimspeed warpscale wave_scale wave_x wave_y'],
  ['milkdrop-rewop','cx cy decay dx dy echo_alpha echo_zoom gammaadj sx sy warp wave_a wave_scale wave_smoothing wave_x wave_y zoom','warpanimspeed warpscale'],
  ['milkdrop-sawtooth-grin-roam','rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-skylight-stained-glass-majesty','decay dx dy echo_alpha gammaadj rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy echo_zoom wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-smashing-fractals-acid-etching','dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','cx cy'],
  ['milkdrop-songflower-moss-posy','decay dx dy echo_alpha echo_zoom gammaadj rot sx sy warp wave_a zoom','cx cy warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-sunflower-passion-enlightment-mix','wave_a','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-swing-out-on-the-spiral','rot sx sy warp wave_a zoom','cx cy warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-the-neverending-explosion-of-red-liquid-fire','cx dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-thumb-drum','cx cy rot sx sy warp warpanimspeed warpscale wave_a zoom','wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-tokamak-witchery','cx cy rot sx sy warp wave_a zoom','warpanimspeed warpscale wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-vector-exp-1','dx dy rot sx sy warp warpanimspeed warpscale wave_a zoom','cx cy wave_scale wave_smoothing wave_x wave_y'],
  ['milkdrop-what-is-the-matrix','dx dy rot sx sy warp warpanimspeed warpscale wave_a wave_scale wave_smoothing wave_x wave_y zoom','cx cy'],
  ['milkdrop-witchcraft-reloaded','wave_a','wave_scale wave_smoothing wave_x'],
  ['milkdrop-wormhole-pillars-hall-of-shadows','cx cy decay dx dy gammaadj sx sy warp wave_a wave_scale wave_smoothing wave_x wave_y zoom','warpanimspeed warpscale'],
 ];
 const milkFields=new Map(profiles.map(([slug,active,conditional])=>
  [slug,{active:new Set(active.split(' ')),conditional:new Set(conditional.split(' '))}]));
 function milkVisible(slug,key,edits){
  const profile=milkFields.get(slug);
  if(Object.hasOwn(edits,key)||Object.hasOwn(edits,'offset:'+key)||Object.hasOwn(edits,'factor:'+key))return true;
  const wave=key.startsWith('wave_')&&key!=='wave_a';
  const warp=key==='warpscale'||key==='warpanimspeed';
  if(wave&&edits.wave_a===0||warp&&edits.warp===0||key==='echo_zoom'&&edits.echo_alpha===0)return false;
  if(!profile||profile.active.has(key))return true;
  if(!profile.conditional.has(key))return false;
  if(wave)return edits.wave_a>0||edits['offset:wave_a']>0;
  if(warp)return !!edits.warp||!!edits['offset:warp'];
  if(key==='echo_zoom')return edits.echo_alpha>0||edits['offset:echo_alpha']>0;
  return !!edits.rot||!!edits['offset:rot']||['zoom','sx','sy'].some(k=>!!edits['offset:'+k]||edits[k]!=null&&edits[k]!==1);
 }
 const milkInput=[{name:'milkInput',label:'Ganho de entrada do MilkDrop',min:0,max:3,step:.05,value:1,
  hint:'Ajusta o sinal que alimenta as equações deste visual sem mudar o volume da música.',group:'sound',unit:'×',bounded:true,detail:true}];
 const uniforms=new Map([
  ["Detalhe",["Detalhe das árvores","Escolha de 0 a 2 para aumentar a ramificação e os detalhes da pintura.","shader",""]],
  ["bassScale",["Expansão nos graves","Aumenta a deformação da cena nos graves sem alterar a cor.","sound","×"]],
  ["coilSpin",["Giro da cóclea","Mude o sentido da rotação ou pare a espiral em zero.","motion"," rps"]],
  ["duetHeight",["Movimento das fontes","Regula a excursão vertical das duas fontes ao redor do eixo.","motion",""]],
  ["gridFade",["Vinheta da grade","Escurece as linhas que se aproximam das bordas.","filter",""]],
  ["gridFlow",["Avanço da grade","Escolha o sentido e a velocidade das linhas longitudinais.","motion",""]],
  ["lakeRipples",["Força das ondulações","Modula a distorção dos reflexos quando há ondulações na água.","motion","×"]],
  ["layerShear",["Deslocamento lateral","Inclina a pilha de planos para a esquerda ou para a direita.","shader",""]],
  ["layerSpread",["Separação dos planos","Abre ou comprime a pilha de faixas do espectro.","shader",""]],
  ["lookAhead",["Antecipação da curva","Direciona o olhar para mais longe na rota normal do fractal.","motion",""]],
  ["midSwing",["Balanço nos médios","Controla o deslocamento nos médios. Valores negativos invertem o sentido.","sound","×"]],
  ["floorSpill",["Luz no piso","Realce o reflexo junto aos pés dos arcos sem clarear o topo. O brilho ainda acompanha o grave.","color","×"]],
  ["opalSpectralGain",["Luz do fundo espectral","Realce os anéis atrás do cristal com o Fundo espectral ligado.","color","×"]],
  ["opalRise",["Elevação da órbita","Observe as facetas acima ou abaixo do centro do cristal.","motion",""]],
  ["orbitDrift",["Passeio do centro","Amplia a órbita do centro luminoso ou fixa o centro em zero.","motion","×"]],
  ["orbitStretch",["Compressão vertical","Aumente para achatar os arcos.","shader",""]],
  ["paperTexture",["Textura do papel","Realça ou suaviza o grão do papel sem alterar a tinta depositada.","filter","×"]],
  ["plateShine",["Reflexos na placa","Altera o reflexo do estúdio sobre a superfície em torno da areia.","filter","×"]],
  ["pulseColor",["Cor nas batidas","Mistura a cor da frequência dominante nas regiões iluminadas durante o ataque.","color",""]],
  ["rainFocus",["Oscilação do foco","Alterna o foco entre as camadas da chuva de glifos. Em zero o foco fica parado.","filter",""]],
  ["ringFlatten",["Achatamento do anel","Comprime o anel no eixo vertical. Em 1, a projeção é circular.","shader",""]],
  ["ringSwing",["Balanço do anel","Define até onde o anel oscila para cada lado.","motion",""]],
  ["sceneZoom",["Enquadramento","Aproxime a cena pelo centro ou abra o enquadramento.","motion","×"]],
  ["silkHue",["Fase da paleta","Escolha o ponto de partida do ciclo de cor da seda.","color","°"]],
  ["tableTilt",["Inclinação do bilhar","Gira a composição sem alterar a trajetória relativa das esferas.","shader","°"]],
  ["tideBend",["Ondas musicais","Controla quanto cada banda desloca as faixas de pigmento.","sound","×"]],
  ["towerHeight",["Altura da câmera","Olhe os andares da torre de cima ou do nível da rua.","motion",""]],
  ["towerOrbit",["Arco da câmera","Regula a amplitude do passeio lateral em torno da torre.","motion",""]],
  ["waterChop",["Ondas no reflexo","Altere a ondulação da água sem deformar o céu.","shader",""]],
  ["waterline",["Nível da água","Desloque a linha entre a margem e seu reflexo.","shader",""]],
 ]);
 // A fixed clock already shows the time in automatic mode. Keep the stored
 // choice when visiting a plate without a calendar or a second readout.
 function vfdReadout(model,mode){
  const plate=vfdPlate({model});
  if(plate&&globalThis.PutsVFD?.readoutModes)return globalThis.PutsVFD.readoutModes(plate).includes(mode)?mode:0;
  if(mode===3&&model>14)return 0;
  if(mode===2&&!['stereo','deck','cathedral','reactor','iso','orbital','aquarium','magnetic','tunnel','terrain'].includes(plate))return 0;
  return mode;
 }
 const vuFocus=['Escala do medidor','Agulha'];
 const analogFocus=[
  [],vuFocus,vuFocus,['Fósforo','Grade elétrica'],['Traço luminoso','Escala da tela'],
  ['Inscrições','Carretéis'],['Escala do medidor','Barras'],['Fósforo','Aro metálico'],
  ['Traço luminoso','Escala da tela']
 ];
 // Temporarily keep the app in glass-only mode without losing saved cabinet styles.
 const vfdHousing=false;
 function vfdPlate(o){
  const vfd=globalThis.PutsVFD;
  return (vfd?.variantSlots??vfd?.modelSlots??vfd?.models)?.[o.model??0];
 }
 // Only override the named layer slots. The numeric choices belong to the saved look.
 function focusLabels(slug,o){
  const plate=slug==='vfd'?vfdPlate(o):'';
  const [back,front]=slug==='analog-rhythm'?analogFocus[o.shot]??[]:
   vfdHousing&&plate==='deck'&&o.tubeInspect===5&&(!o.tubeCamera||o.tubeCalm)&&o.tubeFace!==6&&o.tubeControls!==0&&o.tubeRim!==0?['Inscrições','Face da tecla']:
   plate==='amber'?['Máscara LCD',null]:
   plate==='studio'||plate==='nocturne'?vuFocus:[];
  return {1:back,2:front};
 }
 // Only offer controls that the current path actually draws. Hiding an
 // inactive field leaves saved edits intact for when its parent is re-enabled.
 function visible(slug,name,o){
  if(slug==='motion-study-15'&&['uniform:trackPeriod2','uniform:trackGap'].includes(name))return o.model===1;
  if(slug==='kaleido-pintura'){
   const mandala=o.model>=64;
   if(['paintRed','paintGreen','paintBlue'].includes(name))return o.paintGround===4;
   if(name==='mandalaArchive')return false;
   if(name==='mandalaDuration')return mandala&&(o.mandalaMemory===6||o.mandalaArchive===1);
   if(name==='mandalaDepth')return o.model===8388608;
   if(name==='mandalaPens')return mandala&&o.mandalaOrder!==2&&o.mandalaOrder!==4;
   if(name.startsWith('mandala'))return mandala;
   if(name==='paintWetRingDepth'||name==='paintSplatterSize')return !mandala;
  }
  const model=o.model??0;
  if(globalThis.PutsPerformance?.visible(slug,name,o)===false)return false;
  if(slug==='shader-opal'&&(name==='uniform:opalSpectralGain'||name.startsWith('uniform:ring')))return !!(model&2);
  if(slug==='shader-aperture-run'&&(name==='flightPace'||name==='cameraShake'))return !(model&2048);
  if(name==='hue'||name==='saturation'){
   if(slug==='zen-string-spiral')return !!o.dynamicColor||!!(model&4194304);
   if(slug==='motion-study-02')return !!o.dynamicColor;
   if(slug==='spectral-wow')return model===1;
   if(slug==='milkdrop-thumb-drum')return !!(model&3);
  }
  switch(slug){
   case 'antese':
    if(name==='cycles')return model===7;
    break;
   case 'osc-afterimage':
    if(name==='scopeWaveform')return model!==1;
    break;
   case 'shader-nebula-family':
    if(name==='gasOrbitX'||name==='gasOrbitY')return model===2;
    break;
   case 'shader-fire':
    if(['flameTurbulence','heatLoss','emberRate'].includes(name))return !!(model&64);
    if(['emberFuel','emberBass'].includes(name))return !!(model&128);
    if(name==='emberLight')return !(model&128);
    break;
   // These history plots record real analysis time, independent of stage speed.
   case 'scope-bench':case 'scope-phase':case 'see-sound':
   case 'spectral-weave':return name!=='motion'&&(name!=='weaveCellHeight'||!(model&2)||!!(model&32));
   case 'spectral-stereo':return name!=='motion';
   case 'spectral-wow':return name!=='motion'||model===2;
   case 'fft-playground':return !['motion','saturation','hue'].includes(name);
   case 'milkdrop-mandelbox-explorer':return name!=='reactivity';
   case 'retro-scope':return name!=='motion'||!!(model&16)||!(model&9);
   case 'science-duet':
    if(name==='uniform:ganho')return o['uniform:Fontes']>0;
    if(name==='uniform:frequencia')return o['uniform:Fontes']!==2;
    break;
   case 'science-chladni':
    if(name==='uniform:Sintonia')return o['uniform:Escuta']===2;
    if(['uniform:Duracao','uniform:Ampliacao'].includes(name))return o['uniform:Camera']!==0;
    break;
   case 'zen-pond-garden':
    if(name==='uniform:Intensidade')return o['uniform:Filtro']>0;
    if(name==='uniform:Arvores')return o['uniform:Cenario']===1;
    break;
   case 'shader-menger':
    if(['uniform:desfoque','uniform:foco'].includes(name)&&model&8)return false;
    if(name==='uniform:lookAhead')return !(model&1);
    break;
   case 'fractal-julia':
    if(name==='delay')return (model&1020)>4&&(!(model&523264)||!!(model&16384));
    if(name==='audioZoom')return (model&1020)<=4&&!(model&523264);
    if(name==='hilbertJitter')return (model&1020)===64&&!(model&8192)&&(!(model&523264)||!!(model&32768));
    break;
   case 'analog-rhythm':
    if(name==='vuMask')return !o.shot||o.shot===1||o.shot===2;
    if(name==='analogInspect')return !!o.shot;
    if(o.shot&&o.analogInspect&&['still','duration','pan','blur','transition','activity','macro','orbit','panRange'].includes(name))return false;
    if(name==='focusDistance')return o.focalPlane===4;
    if(name==='mesh')return !o.shot||o.shot===3;
    if(name==='trail')return !o.shot||o.shot===4||o.shot===8;
    if(name==='reelRate')return !o.shot||o.shot===5;
    if(name==='duration')return !o.still&&o.activity!==0;
    if(['pan','blur','transition','activity','macro','orbit','panRange'].includes(name))return !o.still;
    break;
   case 'vfd':{
    const plate=vfdPlate(o);
    const board=!!globalThis.PutsVFD?.ledModels?.includes(plate);
    if(name.startsWith('led'))return board&&(name!=='ledDb'||o.ledTest===1);
    if(board&&(name.startsWith('tube')||name==='vuMask'||name==='motion'))return false;
    const frame=vfdHousing&&o.tubeFace!==6&&o.tubeRim>0;
    const moving=!!o.tubeCamera&&!o.tubeCalm;
    switch(name){
     case 'motion':return moving||['orbital','aquarium','magnetic','tunnel','fine'].includes(plate);
     case 'vuMask':return plate==='studio'||plate==='nocturne';
     case 'tubeInspect':return !moving;
     case 'tubeMagnify':return moving||!!o.tubeInspect;
     case 'tubeRoute':case 'tubeShot':return moving;
     case 'tubeBars':return model<2;
     case 'tubeInfo':return plate&&globalThis.PutsVFD?.readoutModes?globalThis.PutsVFD.readoutModes(plate).length>1:model<=14||['receiver','amber','tuner','wide','trilogy'].includes(plate);
     case 'tubePeakHold':return ['stereo','cathedral','prototype','studio','nocturne','tower','bank','duplex','silver','receiver','tuner','surround','wide','azure','prism','trilogy'].includes(plate);
     case 'tubeControls':return frame&&!!globalThis.PutsVFD?.panels?.[plate];
     case 'tubeFocusDistance':return o.tubeFocus===4;
     case 'tubeMesh':return !['amber','studio','nocturne'].includes(plate);
     case 'tubeInkSpread':return plate!=='amber';
     case 'tubeFace':return vfdHousing;
     case 'tubeRim':return vfdHousing&&o.tubeFace!==6;
     case 'tubeSDR':case 'tubeBoost':case 'tubeHDR':
      return (name==='tubeSDR'||!o.tubeSDR)&&!!globalThis.matchMedia?.('(dynamic-range: high)').matches&&!!globalThis.navigator?.gpu;
     case 'tubeAge':return !!o.tubeProfile||!!o.tubeWorn;
     case 'tubeFault':return !o.tubeCalm&&(!!o.tubeProfile||!!o.tubeLoose);
     case 'tubeVibration':return !o.tubeCalm&&!!o.tubeProfile;
     case 'tubeLoose':case 'tubeBurst':case 'tubeWave':return !o.tubeCalm;
     case 'tubeFX':return !o.tubeCalm&&(o.tubeProfile>=4||o.tubeBurst>0||o.tubeWave>0);
    }
    break;
   }
   case 'shader-saturn':{
    const trip=o.saturnTrip,ship=!model&&!!o.ship&&o.craftCamera!==4&&trip!==4;
    const rings=[1,3,4,5].includes(trip)||!trip&&o.route<=1;
    const scans=rings&&!model&&trip!==3&&o.musicMode===1;
    switch(name){
     case 'ringSpeed':return rings&&trip!==4;
     case 'ringDrive':return rings&&(trip===0||trip===1);
     case 'warp':return !model&&!trip&&!o.route;
     case 'saturnRaw':return trip===2||trip===5;
     case 'saturnNotes':return !model&&(trip===2||trip===5);
     case 'musicMode':return !model&&trip!==3;
     case 'scans':return scans;
     case 'scanStyle':case 'deepRate':return scans&&!!o.scans;
     case 'cameraShield':return rings&&!model&&trip!==3&&trip!==4&&o.iceDust>0;
     case 'vehicle':return ship;
     case 'headlight':return ship&&rings&&(o.vehicle===2||!o.vehicle&&trip!==3);
     case 'ship':return !model&&trip!==4&&o.craftCamera!==4;
     case 'visor':return !model;
     case 'targets':return !model&&o.visor>0&&o.visor!==3&&(
      !trip&&o.route!==1||trip===2&&!o.cassiniScene&&(!!o.craftCamera||o.visor===2)||trip===5&&o.visor===2);
     case 'rockDetail':case 'density':case 'fragments':case 'iceDust':case 'iceFog':return rings;
    }
   }
  }
  return true;
 }
 // The automatic fall starts with a skim. A manual flight path overrides both.
 function odysseyVisible(name,o){
  const route=o.flightPath||0,model=o.model??12;
  const cabin=o.cockpit===2||(!o.cockpit&&model===14);
  const physical=o.opticalFilter===1;
  switch(name){
   case 'mountains':case 'waves':return model===10;
   case 'oceanDistance':return model===10&&!route;
   case 'fallDuration':case 'holdEnd':return route===6||(!route&&model===9);
   case 'alertPulse':case 'gForce':return !route&&(model===8||model===9)&&(name!=='gForce'||!physical);
   case 'explosions':return !route&&model<9&&!physical;
   case 'glass':return cabin;
   case 'projectionLevel':return cabin&&o.visor!==0&&o.glass!==0;
   case 'hudLight':return o.visor!==0;
   case 'collimation':case 'jetLight':case 'strands':return o.jets!==0;
   case 'echo':case 'syncEcho':return !physical&&o.diskMusic!==0;
   case 'plasmaResponse':return o.diskMusic!==0;
   case 'adaptation':return !physical;
   default:return true;
  }
 }
 return {
  visible,odysseyVisible,vfdHousing,vfdReadout,focusLabels,setAsasDefaults,asasCommon,createAsasMotion,createMotion,originalValues,motionModes,
  fieldsFor:key=>fields.get(key)??(key.startsWith('file:presets/milkdrop-')&&key!=='file:presets/milkdrop-mandelbox-explorer.js'?milkInput:[]),
  milkVisible,
  describe(key,name){
   const row=uniforms.get(name);
   if(!row||!key.startsWith('file:presets/')||!key.endsWith('.frag'))return;
   const [label,hint,group,unit]=row;
   return {label,hint,group,unit,detail:true,bounded:true};
  }
 };
})();
