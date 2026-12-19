import { emptyPreset, type Preset, type Address } from './preset';

const dot = (): Preset => {
  const p = emptyPreset();
  p.shapes[0].baseVals = { enabled: 1, sides: 32, x: .64, y: .5, rad: .045, r: .45, g: 1, b: .15, a: .9, r2: .08, g2: .4, b2: .16, a2: .5 };
  return p;
};
const moving = () => {
  const p = dot();
  p.shapes[0].frame_eqs_eel = 'x = 0.5 + 0.23 * cos(time * 2);\ny = 0.5 + 0.23 * sin(time * 2);';
  return p;
};
function patch(preset: Preset, update: Partial<Preset>) { return { ...preset, ...update }; }
type Lesson = { title: string; theory: string; goal: string; start: () => Preset; solve: (p: Preset) => Preset; address: Address };
export const lessons: Lesson[] = [
  { title:'Preset vazio e parâmetros básicos', theory:'A cena começa em preto. A onda principal é uma fonte de geometria do MilkDrop.', goal:'Aumente wave_a para exibir uma linha verde que acompanha o gerador sintético.', start:emptyPreset, solve:p=>patch(p,{baseVals:{...p.baseVals,wave_a:1,wave_mode:7,wave_r:.3,wave_g:1,wave_b:.2}}), address:{tab:'base'} },
  { title:'Decay e persistência', theory:'O warp padrão multiplica o feedback por decay a cada passagem.', goal:'Aumente decay para 0.985 e compare o comprimento do rastro do ponto.', start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,decay:.985}}), address:{tab:'base'} },
  { title:'Zoom e feedback', theory:'Zoom acima de 1 faz a imagem anterior se expandir a cada frame.', goal:'Faça o rastro se expandir para fora, mantendo o ponto em órbita.', start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,zoom:1.035,decay:.975}}), address:{tab:'base'} },
  { title:'Rotação e translação', theory:'rot gira o feedback; dx e dy transladam a amostragem.', goal:'Crie uma espiral deslocada para o lado com rot e dx.', start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,rot:.036,dx:.008,decay:.98}}), address:{tab:'base'} },
  { title:'Custom shapes', theory:'Cada slot desenha um polígono com cor central, periférica e de contorno.', goal:'Ative um hexágono grande com contorno e preenchimento translúcidos.', start:emptyPreset, solve:p=>{p.shapes[0].baseVals={enabled:1,sides:6,rad:.26,r:.2,g:.8,b:.2,a:.45,border_a:.8};return p;}, address:{tab:'shapes',slot:0,part:'base'} },
  { title:'Ondas e osciloscópios', theory:'Por ponto, sample indica a posição e value1/value2 carregam as amostras dos canais.', goal:'Distribua as amostras horizontalmente e desloque sua altura com value1.', start:()=>{const p=emptyPreset();p.waves[0].baseVals={enabled:1,samples:256,r:.5,g:1,b:.15,a:1};return p;}, solve:p=>{p.waves[0].point_eqs_eel='x = 0.12 + sample * 0.76;\ny = 0.5 + value1 * 0.4;';return p;}, address:{tab:'waves',slot:0,part:'point'} },
  { title:'Funções trigonométricas', theory:'Seno e cosseno com uma mesma fase produzem uma órbita parametrizada.', goal:'Anime a posição do ponto em um círculo ao redor do centro.', start:dot, solve:()=>moving(), address:{tab:'shapes',slot:0,part:'frame'} },
  { title:'Coordenadas polares', theory:'rad mede distância ao centro; ang mede direção na malha.', goal:'Alterne zoom de acordo com o ângulo para obter seis raios de deformação.', start:moving, solve:p=>patch(p,{pixel_eqs_eel:'zoom = 1.02 + 0.035 * sin(ang * 6) * rad;'}), address:{tab:'pixel'} },
  { title:'Equações per-frame', theory:'O bloco per-frame calcula uma única transformação base a cada atualização.', goal:'Faça a direção de rotação alternar suavemente ao longo do tempo.', start:moving, solve:p=>patch(p,{frame_eqs_eel:'rot = 0.035 * sin(time);\ndecay = 0.975;'}), address:{tab:'frame'} },
  { title:'Equações per-pixel', theory:'As saídas de cada vértice são interpoladas para formar a amostragem de feedback.', goal:'Use a distância ao centro para fazer os rastros externos girarem mais.', start:moving, solve:p=>patch(p,{pixel_eqs_eel:'rot = 0.1 * rad;\nzoom = 1.025;',baseVals:{...p.baseVals,decay:.98}}), address:{tab:'pixel'} },
  { title:'Variáveis persistentes', theory:'Um acumulador próprio pode durar entre frames; q1 transmite o valor calculado.', goal:'Incremente fase e envie q1 à forma para animar sua posição.', start:()=>patch(dot(),{init_eqs_eel:'fase = 0;'}), solve:p=>{p.frame_eqs_eel='fase = fase + 0.05;\nq1 = fase;';p.shapes[0].frame_eqs_eel='x = 0.5 + 0.2 * cos(q1);\ny = 0.5 + 0.2 * sin(q1);';return p;}, address:{tab:'frame'} },
  { title:'Reatividade sonora', theory:'Os níveis de áudio são relativos a uma média. O modo manual permite repetir o mesmo estímulo.', goal:'Faça o raio crescer com bass e compare com a versão suavizada bass_att.', start:dot, solve:p=>{p.shapes[0].frame_eqs_eel='rad = 0.045 + 0.04 * min(bass, 3);';return p;}, address:{tab:'shapes',slot:0,part:'frame'} },
  { title:'Warp e composite shaders', theory:'Warp altera o histórico. Composite colore a imagem final, depois de desenhar as formas.', goal:'Implemente o warp padrão e aplique uma tonalidade violeta somente na saída.', start:moving, solve:p=>patch(p,{warp:'shader_body {\n  ret = texture(sampler_main, uv).rgb * decay;\n}',comp:'shader_body {\n  vec3 src = texture(sampler_main, uv).rgb;\n  ret = vec3(max(src.r, src.g * 0.55), src.g * 0.35, max(src.b, src.g));\n}'}), address:{tab:'comp'} },
  { title:'Fractais e feedback não linear', theory:'Dobrar coordenadas de amostragem faz cópias espelhadas que se repetem a cada frame.', goal:'Dobre os dois eixos e misture duas escalas para criar ecos ramificados.', start:moving, solve:p=>patch(p,{warp:'shader_body {\n  vec2 fold = abs(uv_orig - 0.5);\n  vec3 a = texture(sampler_main, fract(fold * 1.86 + 0.06)).rgb;\n  vec3 b = texture(sampler_main, fract(fold * 2.41 + 0.12)).rgb;\n  ret = max(a * 0.92, b * 0.74);\n}'}), address:{tab:'warp'} },
];
