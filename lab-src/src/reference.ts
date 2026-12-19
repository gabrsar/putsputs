import { baseDefaults, shapeDefaults, waveDefaults, type Address } from './preset';

export type Entry = { name: string; group: string; syntax: string; description: string; typical: string; example?: string; address: Address };
const frame = { tab: 'frame' } as const;
const pixel = { tab: 'pixel' } as const;
const shader = { tab: 'comp' } as const;
const inputs: [string, string, string, string][] = [
  ['time','Tempo do relógio da animação, em segundos.','≥ 0','rot = 0.02 * sin(time);'],
  ['frame','Contador de frames renderizados.','1, 2, 3…','rot = 0.02 * sin(frame * 0.05);'],
  ['fps','Taxa de renderização estimada pela engine.','30–120','q1 = fps;'],
  ['meshx','Quantidade de células na horizontal.','48','q1 = meshx;'],
  ['meshy','Quantidade de células na vertical.','36','q1 = meshy;'],
  ['aspectx','Fator horizontal de correção de aspecto.','1 ou maior','q1 = aspectx;'],
  ['aspecty','Fator vertical de correção de aspecto.','1 ou maior','q1 = aspecty;'],
  ['pixelsx','Largura da textura interna.','480–1100 px','q1 = pixelsx;'],
  ['pixelsy','Altura da textura interna.','300–1100 px','q1 = pixelsy;'],
  ['old_wave_mode','Modo da onda principal do preset anterior.','0–7','q1 = old_wave_mode;'],
];
const feedback: Record<string, [string, string, number]> = {
  zoom: ['Escala da imagem de feedback. Acima de 1, a imagem se expande.', '0.95–1.05', 1.02],
  decay: ['Fração de intensidade do frame anterior mantida pelo warp padrão.', '0.90–0.99', .94],
  rot: ['Rotação da amostragem de feedback em radianos.', '−0.1 a 0.1', .025],
  warp: ['Intensidade da deformação oscilatória interna.', '0–2', .2],
  zoomexp: ['Altera a dependência do zoom em relação ao raio.', '0.5–2', 1.1],
  cx: ['Centro horizontal da transformação.', '0–1', .45],
  cy: ['Centro vertical da transformação.', '0–1', .55],
  dx: ['Deslocamento horizontal do feedback por frame.', '−0.05 a 0.05', .01],
  dy: ['Deslocamento vertical do feedback por frame.', '−0.05 a 0.05', .01],
  sx: ['Escala horizontal da transformação.', '0.8–1.2', 1.05],
  sy: ['Escala vertical da transformação.', '0.8–1.2', 1.05],
  gammaadj: ['Multiplicador de brilho da composição padrão.', '1–2', 1.2],
  echo_zoom: ['Magnificação da cópia de eco na composição padrão.', '0.5–2', 1.1],
  echo_alpha: ['Opacidade da cópia de eco.', '0–1', .3],
  echo_orient: ['Orientação do eco, incluindo espelhamento horizontal e vertical.', '0–3', 1],
  wrap: ['Alterna entre repetir e prender as coordenadas de textura nas bordas.', '0 ou 1', 1],
  warpscale: ['Escala espacial das ondas internas do warp.', '0.5–4', 2],
  warpanimspeed: ['Multiplicador temporal do warp interno.', '0–3', .5],
  darken_center: ['Aplica escurecimento na região central.', '0 ou 1', 1],
  brighten: ['Ativa a curva de clareamento da composição padrão.', '0 ou 1', 1],
  darken: ['Ativa a curva de escurecimento da composição padrão.', '0 ou 1', 1],
  solarize: ['Ativa a curva de solarização da composição padrão.', '0 ou 1', 1],
  invert: ['Inverte as cores na composição padrão.', '0 ou 1', 1],
  fshader: ['Intensidade da coloração da composição padrão.', '0–1', .4],
  bmotionvectorson: ['Ativa o desenho de vetores de movimento. A opacidade é controlada por mv_a.', '0 ou 1', 1],
};
const other: Record<string, string> = {
  wave_mode: 'Modo geométrico da onda principal (0–7).', additivewave: 'Mesclagem aditiva da onda principal.',
  wave_dots: 'Desenha a onda principal em pontos.', wave_thick: 'Aumenta a espessura da onda principal.',
  wave_a: 'Opacidade da onda principal.', wave_scale: 'Ganho das amostras da onda principal.',
  wave_smoothing: 'Suavização das amostras da onda principal.', wave_mystery: 'Controle auxiliar cujo efeito depende do modo da onda.',
  modwavealphabyvolume: 'Ativa a modulação da opacidade pelo volume.', modwavealphastart: 'Volume de início da modulação de opacidade.',
  modwavealphaend: 'Volume de opacidade máxima na modulação.', wave_x: 'Posição horizontal da onda principal.',
  wave_y: 'Posição vertical da onda principal.', wave_brighten: 'Normaliza a intensidade da cor da onda principal.',
  mv_x: 'Número horizontal de vetores de movimento.', mv_y: 'Número vertical de vetores de movimento.',
  mv_dx: 'Deslocamento horizontal da grade de vetores.', mv_dy: 'Deslocamento vertical da grade de vetores.',
  mv_l: 'Escala do comprimento dos vetores.', b1ed: 'Escurecimento das bordas da primeira textura de blur.',
};
const channels: Record<string, string> = { r: 'vermelho', g: 'verde', b: 'azul', a: 'opacidade' };
function describeBase(name: string) {
  const [prefix, suffix] = name.split('_');
  if (other[name]) return other[name];
  if (/^b[123][nx]$/.test(name)) return `Limite ${name[2] === 'n' ? 'mínimo' : 'máximo'} do nível ${name[1]} de blur.`;
  const subject = ({ wave: 'onda principal', mv: 'vetores', ob: 'borda externa', ib: 'borda interna' })[prefix];
  return suffix === 'size' ? `Espessura relativa da ${subject}.` : `Canal ${channels[suffix]} de ${subject}.`;
}
const coordinates: [string, string, string, string][] = [
  ['x','Coordenada horizontal corrigida pelo aspecto.','Centro = 0.5','zoom = 1 + 0.04 * x;'],
  ['y','Coordenada vertical, crescente em direção ao topo.','Centro = 0.5','zoom = 1 + 0.04 * y;'],
  ['rad','Distância ao centro nas unidades da malha corrigida pelo aspecto.','Centro = 0','rot = 0.06 * sin(rad * 8);'],
  ['ang','Ângulo em radianos ao redor do centro.','−π a π','zoom = 1 + 0.03 * sin(ang * 6);'],
];
const functions: [string,string,string,string][] = [
  ['sin','x','Seno de um ângulo em radianos.','sin(time)'],
  ['cos','x','Cosseno de um ângulo em radianos.','cos(time)'],
  ['tan','x','Tangente em radianos. Evite as proximidades dos polos.','tan(0.3)'],
  ['asin','x','Arco seno para x entre −1 e 1.','asin(0.5)'],
  ['acos','x','Arco cosseno para x entre −1 e 1.','acos(0.5)'],
  ['atan','x','Arco tangente de x.','atan(1)'],
  ['atan2','y, x','Ângulo polar com seleção de quadrante.','atan2(1, 1)'],
  ['abs','x','Valor absoluto.','abs(-0.5)'], ['sqr','x','Quadrado de x.','sqr(0.5)'],
  ['sqrt','x','Raiz quadrada do valor absoluto.','sqrt(0.25)'],
  ['pow','x, y','Potência de expoente y.','pow(0.5, 2)'], ['exp','x','Exponencial na base e.','exp(-1)'],
  ['log','x','Logaritmo natural de um número positivo.','log(2)'], ['log10','x','Logaritmo decimal.','log10(100)'],
  ['min','a, b','Menor argumento.','min(bass, 2)'], ['max','a, b','Maior argumento.','max(bass, 1)'],
  ['floor','x','Inteiro arredondado para baixo.','floor(1.7)'], ['ceil','x','Inteiro arredondado para cima.','ceil(1.2)'],
  ['int','x','Parte inteira conforme a implementação de EEL.','int(1.7)'],
  ['sign','x','Sinal de x.','sign(-4)'],
  ['above','a, b','Retorna 1 se a > b, ou 0.','above(bass, 1.2)'],
  ['below','a, b','Retorna 1 se a < b, ou 0.','below(bass, 0.8)'],
  ['equal','a, b','Compara valores numéricos com a tolerância EEL.','equal(1, 1)'],
  ['if','cond, a, b','Avalia a alternativa selecionada pela condição.','if(above(bass, 1), 1, 0)'],
  ['bnot','x','Negação lógica numérica.','bnot(0)'], ['band','a, b','Conjunção lógica numérica.','band(1, 1)'],
  ['bor','a, b','Disjunção lógica numérica.','bor(1, 0)'],
  ['rand','max','Número pseudoaleatório abaixo de max. O comportamento depende da versão EEL.','rand(1)'],
  ['exec2','a, b','Avalia duas expressões em sequência.','exec2(q2 = 1, q2 + 1)'],
  ['exec3','a, b, c','Avalia três expressões em sequência.','exec3(q2 = 1, q3 = 2, q2 + q3)'],
  ['loop','n, expr','Executa uma expressão repetidamente. Use uma contagem pequena.','loop(3, q2 = q2 + 1)'],
  ['while','expr','Repete enquanto a expressão for verdadeira.','while((q2 = q2 + 1; below(q2, 3);))'],
  ['megabuf','index','Memória indexada do módulo EEL.','megabuf(10)'],
  ['gmegabuf','index','Segundo espaço de memória indexada do módulo.','gmegabuf(10)'],
  ['assign','destino, valor','Atribui valor a uma variável ou posição de memória.','assign(q2, 0.4)'],
  ['mod','a, b','Resto inteiro da divisão.','mod(7, 3)'],
  ['sigmoid','x, y','Curva sigmoide com inclinação controlada por y.','sigmoid(0.5, 1)'],
];
const layerHelp: Record<string,string> = {
  enabled: 'Ativa o slot.', sides: 'Número de lados do polígono.', additive: 'Ativa mesclagem aditiva.',
  thickoutline: 'Engrossa o contorno.', textured: 'Amostra a textura do feedback dentro da forma.',
  num_inst: 'Número de instâncias da mesma forma.', tex_zoom: 'Escala da textura da forma.',
  tex_ang: 'Rotação da textura em radianos.', x: 'Posição horizontal normalizada.', y: 'Posição vertical normalizada.',
  rad: 'Raio da forma.', ang: 'Rotação da forma em radianos.',
  samples: 'Quantidade de pontos da onda.', sep: 'Separação entre amostras dos canais.',
  scaling: 'Ganho das amostras.', smoothing: 'Suavização da onda.', spectrum: 'Lê amplitudes do espectro em vez de amostras temporais.',
  usedots: 'Desenha amostras como pontos.', thick: 'Aumenta a espessura da onda.',
};
const layerInputs: Entry[] = [
  { name: 'instance', syntax: 'instance', group: 'Formas · entrada', description: 'Índice da instância atual da forma.', typical: '0 até num_inst − 1', example: 'ang = instance * 0.5;', address: { tab: 'shapes', slot: 0, part: 'frame' } },
  ...(['sample','value1','value2','x','y','r','g','b','a'] as const).map((name): Entry => ({
    name, syntax: name, group: 'Ondas · por ponto',
    description: name === 'sample' ? 'Progresso normalizado na sequência de pontos.' : name.startsWith('value') ? 'Amostra do canal esquerdo (1) ou direito (2), temporal ou espectral.' : name === 'x' || name === 'y' ? 'Posição de saída do ponto no eixo indicado.' : `Canal de saída: ${channels[name as keyof typeof channels]}.`,
    typical: name.startsWith('value') ? 'Amostra dependente do sinal' : '0–1',
    example: name === 'x' || name === 'sample' ? 'x = sample;' : name === 'y' || name.startsWith('value') ? 'y = 0.5 + 0.25 * (value1 + value2);' : `${name} = 0.5 + 0.5 * sin(sample * 6.28);`,
    address: { tab: 'waves', slot: 0, part: 'point' },
  })),
];
const shaderEntries: [string,string,string,string][] = [
  ['uv','vec2','Coordenada de amostragem. No warp, já foi deformada pela malha.','ret = texture(sampler_main, uv).rgb;'],
  ['uv_orig','vec2','Coordenada original do fragmento, antes do deslocamento do warp.','ret = vec3(uv_orig, 0.0);'],
  ['ret','vec3','Cor RGB de saída preenchida pelo corpo GLSL.','ret = vec3(uv, 0.2);'],
  ['sampler_main','sampler2D','Textura de entrada do estágio. Feedback anterior no warp e cena atual no composite.','ret = texture(sampler_main, uv).rgb;'],
  ['resolution','vec2','Resolução do estágio em pixels.','ret = vec3(gl_FragCoord.xy / resolution, 0.0);'],
  ['vol','float','Média dos três níveis de áudio instantâneos.','ret = vec3(clamp(vol * 0.3, 0.0, 1.0));'],
  ['vol_att','float','Média dos três níveis com suavização temporal.','ret = vec3(clamp(vol_att * 0.3, 0.0, 1.0));'],
  ['time','float','Tempo de animação copiado do estado per-frame.','ret = vec3(0.5 + 0.5 * sin(time));'],
  ['texsize','vec4','Largura, altura e seus inversos para a textura principal.','ret = texture(sampler_main, uv + texsize.zw).rgb;'],
  ['hue_shader','vec3','Cor interpolada que o wrapper do composite disponibiliza.','ret = hue_shader;'],
  ['decay','float','Multiplicador de persistência enviado ao shader de warp.','ret = texture(sampler_main, uv).rgb * decay;'],
  ['texture','vec4 texture(sampler2D, vec2)','Amostra a textura nas coordenadas dadas.','ret = texture(sampler_main, uv).rgb;'],
  ['rad','float','Distância GLSL ao centro do fragmento.', 'ret = vec3(rad);'],
  ['ang','float','Ângulo no fragmento, calculado pelo wrapper GLSL.', 'ret = vec3(0.5 + 0.5 * sin(ang));'],
];
export const reference: Entry[] = [
  ...Object.entries(baseDefaults).filter(([name]) => name !== 'red_blue').map(([name, value]): Entry => ({
    name, syntax: `${name} = valor;`, group: feedback[name] ? 'Feedback' : 'Parâmetros',
    description: feedback[name]?.[0] ?? describeBase(name), typical: feedback[name]?.[1] ?? `Padrão: ${value}`,
    example: `${name} = ${feedback[name]?.[2] ?? value};`, address: feedback[name] && name !== 'bmotionvectorson' ? frame : { tab: 'base' },
  })),
  ...inputs.map(([name,description,typical,example]): Entry => ({ name, syntax:name, group:'Entradas', description, typical, example, address:frame })),
  ...['bass','mid','treb','bass_att','mid_att','treb_att'].map((name): Entry => ({
    name, syntax: name, group: 'Áudio',
    description: `Energia relativa dos ${name.startsWith('bass') ? 'graves' : name.startsWith('mid') ? 'médios' : 'agudos'}${name.endsWith('_att') ? ', com suavização temporal' : ' em relação à média de longo prazo'}.`,
    typical: 'Média próxima de 1; transientes podem superar 2.', example: `zoom = 1 + 0.02 * (${name} - 1);`, address: frame,
  })),
  ...coordinates.map(([name,description,typical,example]): Entry => ({ name, syntax:name, group:'Coordenadas', description, typical, example, address:pixel })),
  ...functions.map(([name,args,description,call]): Entry => ({name, syntax:`${name}(${args})`,group:'Funções EEL',description,typical:`Teste: ${call}`,example:`q1 = ${call};`,address:frame})),
  ...Array.from({length:32}, (_, i): Entry => ({
    name:`q${i + 1}`, syntax:`q${i + 1} = expressão;`, group:'Escopo e persistência',
    description:'Canal de passagem do init/per-frame para vértices, formas, ondas e shaders. O valor de init é restaurado antes do próximo per-frame.',
    typical:'Inicial: 0.', example:`q${i + 1} = sin(time);`, address:frame,
  })),
  ...Array.from({length:8}, (_, i): Entry => ({
    name:`t${i + 1}`, syntax:`t${i + 1} = expressão;`, group:'Escopo e persistência',
    description:'Canal local da forma ou onda, inicializado no init do próprio slot.',
    typical:'Inicial: 0.', example:`t${i + 1} = 0.12;\nrad = t${i + 1};`, address:{tab:'shapes',slot:0,part:'frame'},
  })),
  ...(['shapes', 'waves'] as const).flatMap(tab => Object.entries(tab === 'shapes' ? shapeDefaults : waveDefaults).map(([name, value]): Entry => ({
    name, syntax:`${name} = valor;`, group:tab === 'shapes' ? 'Formas · base' : 'Ondas · base',
    description:layerHelp[name] ?? `Canal ${channels[name.replace('border_', '').charAt(0)]}${name.endsWith('2') ? ' secundário' : name.startsWith('border_') ? ' do contorno' : ' principal'}.`,
    typical:`Padrão: ${value}.`, example:`${name} = ${name === 'enabled' ? 1 : value};`, address:{tab,slot:0,part:'base'},
  }))),
  ...layerInputs,
  ...shaderEntries.map(([name,syntax,description,example]): Entry => ({
    name,syntax,description,group:'GLSL',typical:name === 'resolution' ? 'Dimensões em pixels' : name === 'sampler_main' ? 'Textura de entrada' : 'Normalmente 0–1',
    example:`shader_body {\n  ${example}\n}`,address:name === 'decay' ? {tab:'warp'} : shader,
  })),
  { name:'Ciclo das equações', syntax:'Init → Per-frame → Per-pixel → Warp → Composite', group:'Guias',
    description:'Init executa ao carregar. Per-frame recalcula saídas para aquele frame. Per-pixel calcula a transformação em cada vértice da malha. O warp aplica feedback e recebe novas formas e ondas. Composite transforma a imagem exibida.',
    typical:'Por frame: uma chamada geral e 49 × 37 vértices com a malha padrão.', example:'zoom = 1 + 0.01 * sin(time);', address:pixel },
  { name:'Escopo e persistência', syntax:'contador = contador + 1;', group:'Guias',
    description:'Saídas conhecidas como zoom voltam à base antes de cada frame. Variáveis próprias persistem no pool EEL que as criou. Per-frame, vértices e cada forma/onda têm pools distintos. Use q1…q32 para transferir dados.',
    typical:'Variáveis novas começam em 0. Reaplicar o preset recria seus pools.', example:'contador = contador + 1;\nq1 = contador;', address:frame },
  { name:'MilkDrop, Butterchurn e GLSL', syntax:'EEL · HLSL · GLSL ES 3.00', group:'Guias',
    description:'MilkDrop 2 usa EEL e shaders HLSL. Butterchurn executa EEL em WASM e injeta o corpo do shader em GLSL ES 3.00 no WebGL2. Shaders HLSL importados passam por conversão. Texturas de disco arbitrárias, extensões MilkDrop 3, red_blue e monitor não têm suporte no Lab. GLSL fornece clamp, mix e smoothstep; o compilador EEL desta versão não reconhece essas funções.',
    typical:'JSON com EEL e GLSL; .milk sem shader para exportação.', example:'shader_body {\n  ret = texture(sampler_main, uv).rgb;\n}', address:shader },
];

export function entryFor(word: string, address: Address) {
  const candidates = reference.filter(item => item.name.toLowerCase() === word.toLowerCase());
  if (address.tab === 'warp' || address.tab === 'comp') return candidates.find(item => item.group === 'GLSL' && (item.name === 'decay' ? address.tab === 'warp' : item.name !== 'hue_shader' || address.tab === 'comp')) ?? candidates.find(item => item.group === 'Áudio' || /^q\d+$/.test(item.name));
  if (address.tab === 'pixel') return candidates.find(item => item.address.tab === 'pixel') ?? candidates[0];
  return candidates.find(item => item.address.tab === address.tab && item.address.part === address.part)
    ?? (address.tab === 'waves' || address.tab === 'shapes' ? candidates.find(item => item.address.tab === address.tab) : undefined)
    ?? candidates.find(item => !['Coordenadas','GLSL'].includes(item.group));
}
