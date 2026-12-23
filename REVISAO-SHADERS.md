# PutsPuts • Revisão de imagem, música e desempenho

## Terceira rodada • gesto, material e duração

Dos 75 visuais autorais visíveis na biblioteca, 67 receberam ajustes e oito ficaram como referências. Saíram 61 opções de 40 visuais. A contagem considera os itens de modelo, incluindo efeitos combináveis. O Túnel sólido é um percurso do Túnel de íris. Os estilos globais e os controles contínuos ficam fora dessa conta.

[Mandala de tinta](http://localhost:7777/?preset=ink-mandala) abre uma segunda ponta nas pétalas, que se fecha nos vales. O gesto começa nos anéis externos e chega ao centro aos poucos. Em [Linhas dançantes](http://localhost:7777/?preset=zen-string-spiral&zen-model=65536), cada traço guarda a pressão e a curva dos extremos no momento em que nasce. Para comparar os dois, mantenha um acorde estável por 30 segundos e depois deixe o som cair.

### Critérios para a próxima revisão

- Manter escolhas que mudam o que se reconhece no palco, como a geometria, o percurso, a leitura do espectro ou a técnica de desenho. Quando duas opções só fixam extremos de uma mesma pincelada, deixar o gesto percorrer esse intervalo.
- Separar o tempo visual do tempo de áudio. Integrar velocidades com o relógio visual. Reservar o tempo de análise para ataques e decaimentos. Verificar também uma nota sustentada, silêncio, pausa e movimento reduzido.
- Gravar a tinta, a tensão ou a cor quando o trecho nasce. A música seguinte pode criar uma nova camada e iluminar o material. Preservar os valores e posições já registrados.
- Conferir as escolhas na interface, nos cartões e ao reabrir um ajuste. Manter os índices dos modelos restantes. Em Arte com fios, grafite suave e traço angular abrem Linhas e curvas. No Túnel de íris, as três ordens antigas abrem Parede musical. Outros efeitos aposentados deixam de ser forçados. Os bits ainda ativos continuam valendo.

### Famílias e pontos de entrada

Grupo | Mudanças que vale observar
---|---
[Tinta e Zen](https://github.com/gabrsar/putsputs/commit/c7e3a73) | Mandala e Linhas variam o pincel. Em Ondas harmônicas, fios finos e reflexo perolado se alternam nas dobras. Banho de cor mantém o campo liso.
[Óptica e ciência](https://github.com/gabrsar/putsputs/commit/8fd3e1b) | Maré deposita pigmento nas dobras. Estuário muda a faixa refletida. Corrente de fósforo comprime os pontos. Grade, Planos e Órbita flexionam malha, lâminas e aro. Menger desloca a luz nas cavidades e Opala torce as facetas. Chladni concentra areia nas bordas dos nós. Cóclea e Dueto variam nervuras e franjas.
[Luz e atmosfera](https://github.com/gabrsar/putsputs/commit/ecbe1f4) | A íris de Arrays flexiona em sequência. Jardim fractal movimenta a periferia. A abertura dos projetores e as ordens da difração respondem a sinais diferentes. O calor leva tempo para chegar às fagulhas. Deriva, Octogramas, Raios e Dobra alteram poeira, chanfros, reflexos da chuva e extensão dos rastros.
[Espelhos e desenho](https://github.com/gabrsar/putsputs/commit/6770a04) | Vitral, Seda, Líquido e Pintura exploram reflexo, tensão, contracorrente e secagem. Tear, Rosas, Infinity, Sismógrafo e Bordado guardam propriedades do gesto. Sound Waves ilumina cristas, Moiré comprime grupos de fios e Micélio engrossa o crescimento recente.
[Instrumentos e tapeçarias](https://github.com/gabrsar/putsputs/commit/47d3f57) | As quatro tapeçarias gravam brilho, trama ou densidade. O violão varia o reflexo sobre o metal. Nos três Retrô, observar o vidro, as linhas de varredura e a largura do vórtice. Os quatro AVS modulam lâminas, horizonte, fitas e fios.
[Percursos e reflexos](https://github.com/gabrsar/putsputs/commit/66e6ce8) | Íris alterna espectro, barras e forma de onda em uma única parede. Sólido prolonga os reflexos sobre o piso. Prismas grava o corte no esmalte. Ruínas desloca as cortinas de cada janela. A luz percorre as teclas da Cóclea 3D e a brisa fragmenta a aquarela do Jardim japonês.
[Tecidos, calor e líquidos](https://github.com/gabrsar/putsputs/commit/2fa98cf) | Jacquard comprime a trama e Veludo muda a luz rasante. Sirenes integra a velocidade. Braseiro retém calor. Pontos permanentes varia a absorção de tinta nova. Hyperdrive conserva o material de cada trecho. Nos Psicodélicos, acompanhar profundidade e torção. Vinho ondula, Negroni concentra a luz no vidro e Ruby mantém o movimento dos brinquedos.
[Geometria](https://github.com/gabrsar/putsputs/commit/781af20) | Em Arrays, os refletores se movem com a projeção de sombra fixa. Julia conduz luz pelos ramos. A Mandala mecânica do MoGraph alterna reflexos entre dentes. Em Picos, a cintilação fica no céu e cessa com movimento reduzido.

### Referências preservadas

Veja o Som e Histórico 3D priorizam a leitura do sinal. Analog Rhythm e VFD já articulam câmera, resposta mecânica e persistência do fósforo. Odyssey, Mergulho de Mandelbrot e Orbital já têm percursos ou transformações próprios. Terreno preserva o relevo e a cor das fileiras gravadas. A revisão não incluiu os itens ocultos, MilkDrop, Substrate, Corredor de luz ou as três adaptações de Nebular Afterglow.

### Verificação

A versão `781af20` passou nos 175 testes Node do repositório e na navegação pelos 197 botões disponíveis nos 40 visuais simplificados, em Chrome com áudio de demonstração. Braseiro ficou sem seletor de variantes. [Testes de pincel e restauração](tests/ink-phrases.test.cjs) e [testes de opções](tests/preset-options.test.cjs) cobrem as mudanças de configuração.

Nos 11 fragmentos de óptica e ciência, o ensaio 4K isolado no M4 Pro usou 12 amostras após aquecimento, com desenho e leitura de pixel. As medianas ficaram entre 0,7 e 8,7 ms. Menger passou de 8,1 para 8,7 ms e Opala de 7,2 para 7,5 ms. A medição exclui a composição do player e usa as otimizações que já estavam na árvore local. Falta validar sessões longas com música capturada e outros dispositivos.

## Segunda rodada • acabamento dos 13 shaders restantes com prefixo shader-

[Comparar os quadros de referência no servidor local](http://localhost:7777/work/audit-som/acabamento.html)

- Opala ganhou margem no enquadramento padrão, reflexos quentes nas facetas e compressão de altas luzes. Conferi também o quadro vertical em 540 × 960. Menger reutiliza a distância de interseção no cálculo da normal e recebe luz refletida nas cavidades. Horizonte de eventos tem filamentos suavizados e luz assimétrica no anel.
- Maré cromática filtra fibras muito finas e acumula pigmento nas dobras. Planos de som acompanha a crista mesmo quando o relevo se inverte. Grade de pressão reduz o contraste junto à fuga.
- Laser na fumaça ganhou lentes e resposta dos projetores superiores aos agudos. Difração de pista usa o panorama na posição das rosetas laterais. Octogramas tem reflexos frios e reutiliza cor e energia por célula.
- Fogo turbulento ganhou rastros curtos de brasa e Jardim fractal ganhou reflexos nas junções. Túnel de íris e Túnel sólido receberam acabamento nos painéis, frisos e medidores.

O teste no player passou pelos 13 arquivos via editor. No ensaio isolado em 3840 × 2160 com áudio sintético, as medianas ficaram em até 5 ms após aquecimento. O fogo variou de 3 para 4 ms de mediana e de 14 para 9 ms no percentil 95. A amostra curta não permite concluir uma melhoria de desempenho nesse caso. As prévias reduzidas de um único instante servem para comparar composição e cor, sem representar toda a resposta temporal.

## Primeira rodada implementada

Ajustes em 19 arquivos de preset e na preparação de programas do player. As fichas abaixo preservam o diagnóstico original, inclusive os tempos anteriores às mudanças.

Cena | Mediana anterior | Mediana após ajuste | Percentil 95 após ajuste
---|---:|---:|---:
Deriva estelar | 23 ms | 10 ms | 11 ms
Halo fractal | 14 ms | 7 ms | 8 ms
Corredor de luz | 14 ms | 12 ms | 15 ms

Comparação isolada na RTX 4070 Ti SUPER com saída 3840 × 2160, seed 1337 e sinal sintético, 64 quadros dos quais os 8 iniciais foram descartados. Este ensaio adicional usa um ataque no quadro 58 e novas medições de referência. O último quadro inclui a captura de uma prévia reduzida. A pequena diferença do Corredor pode variar entre execuções. A medição não garante a mesma taxa durante transições ou com todos os efeitos do player.

- **Deriva e Halo** limitam respectivamente o volume a cerca de 3,6 milhões de pixels e o campo de nuvens a 3,8 milhões mais margem. Na Deriva, o volume inclui estrelas locais e poeira. O céu distante, o planeta e o acabamento continuam na resolução de saída. No Halo o contorno segue na resolução de saída. Há caminho de passagem única sem alvo de ponto flutuante.
- **Corredor** encerra o percurso do raio quando nem a maior curva pode trazer os feixes de volta. **Neon District e Ruin Flight** iniciam a ligação do programa principal antes da troca e consultam KHR_parallel_shader_compile quando disponível. Sem a extensão, o navegador pode bloquear durante a consulta. As duas cenas foram carregadas pelo editor. A biblioteca permanece como estava.
- **Mandala** alterna a iluminação dos setores nos ataques de médios. **Afterglow** prolonga a cor nas regiões escuras durante a queda de cada faixa. **Halo** realça o contorno nos ataques agudos. **Raios e Dobra estelar** usam a tendência de energia para modular eventos. As marcações da trilha de trovões foram preservadas.
- **Estuário, Corrente de fósforo e Órbita espectral** ganharam defasagem no reflexo, persistência de brilho e filtragem das barras finas, respectivamente.
- **MilkDrop** recebeu ajustes seletivos em Atom Smasher, Sunflower Passion, Infinity, Leonardo, Glowsticks, Oozing Resistance e Rewop. Neste último, a onda contínua recuperou o motivo que aparecia preto no teste com pontos.

Os 19 arquivos renderizaram em sequência no player local pelo editor em Chrome headless com relógio de teste. Há seis verificações de regressão em [shader-polish.test.cjs](tests/shader-polish.test.cjs). Ainda falta avaliar sessões longas com música capturada e transições em diferentes GPUs.

## Prioridades da auditoria original

1. **Deriva estelar** foi o único caso com mediana acima de 16,7 ms. Para chegar a 60 FPS, cortar pelo menos 6,3 ms e ainda abrir espaço para o player. Comparar a mesma câmera e seed com e sem detalhe distante. Rejeitar a mudança se as estrelas próximas perderem brilho ou a poeira começar a piscar.
2. **Neon District e Ruin Flight** levaram 15.481 e 6.811 ms para o primeiro quadro na primeira execução observada. Na repetição no mesmo perfil, 221 e 215 ms. Medir criação de contexto, compilação e primeira apresentação separadamente antes de escolher uma solução. Manter a cena anterior visível até a próxima ficar pronta.
3. **Halo fractal e Corredor de luz** têm pouca folga para transições. No Corredor, 13 ms de mediana e picos de 17 ms após aquecimento. Testar com o acabamento global ativo antes de sacrificar detalhe.
4. **Direção musical**. Distinguir três gestos na família das nebulosas. Halo desenha o contorno, Mandala distribui acentos e Afterglow guarda a cauda. Usar a energia e a tendência de a.rhythm para mudanças longas. Usar analysisDt para envelopes, sem multiplicar de novo a velocidade do relógio. Como ponto de partida, testar ataques de 15–30 ms e quedas de 120–220 ms em luzes percussivas. Para movimento de câmera, começar com 0,5–1,5 s de suavização. Só sincronizar divisões de tempo com confiança suficiente.

## Como ler as fichas

105 arquivos locais, incluindo auxiliares e variantes fora do menu. Referências visuais das prévias locais disponíveis e quadros de teste. As intervenções são propostas. As prévias podem estar desatualizadas. O ensaio não inclui audição com faixas reais, avaliação contínua de todos os vídeos ou o acervo externo do MilkDrop.

**4K em ms** mostra mediana superior / máximo observado após aquecimento. Chrome headless, ANGLE D3D11, RTX 4070 Ti SUPER, saída solicitada de 3840 × 2160, escala 1, parâmetros padrão do código de teste. Tempo de draw até leitura síncrona de um pixel, arredondado a ms. Inclui espera e trabalho de CPU, sem composição completa do player. Valores abaixo de 1 indicam arredondamento a zero. É uma triagem curta, sem garantia de FPS. A resolução interna pode variar.

Entrada sintética com grave 0,65, médio 0,35 e agudo 0,25, espectro constante e seno para MilkDrop. JS em 16 quadros, descartados 4, e GLSL em 7, descartados 4. Julia, Halo, Corredor, Deriva, Neon District e Ruin Flight repetidos em 64 quadros, descartados 8. As fichas usam a repetição nesses casos.

## Resposta ao som

Diferença absoluta média RGB em 255 contra silêncio no mesmo instante, aos 2 s, 320 × 180, 6 passos por segundo, seed 1337, modelo 0, via tests/shader-render.html. Pulso inclui ritmo de 120 BPM. As demais colunas usam uma banda isolada no máximo. Uma alteração localizada pode ser expressiva e produzir número pequeno. Esta medida também inclui deslocamento da geometria e não mede latência, qualidade ou volume percebido.

Arquivo | Pulso | Grave | Médio | Agudo
---|---:|---:|---:|---:
shader-chromatic-tide.frag | 31,89 | 32,78 | 14,24 | 8,16
shader-electric-estuary.frag | 17,39 | 15,25 | 16,18 | 3,42
shader-event-horizon.frag | 11,72 | 12,98 | 8,35 | 0,86
shader-menger.frag | 30,31 | 34,25 | 25,57 | 9,85
shader-opal.frag | 32,90 | 32,47 | 14,37 | 2,86
shader-phosphor-current.frag | 46,77 | 33,52 | 8,38 | 14,93
shader-space-grid.frag | 40,87 | 26,01 | 23,53 | 9,34
shader-space-planes.frag | 30,92 | 23,29 | 13,86 | 16,70
shader-space-ring.frag | 24,70 | 17,87 | 9,89 | 6,74
zen-harmonics.frag | 7,08 | 9,22 | 7,49 | 2,53
zen-pond-garden.frag | 1,81 | 2,50 | 1,67 | 0,74
zen-string-spiral.frag | 8,17 | 8,36 | 7,07 | 5,25

## Shaders e Zen

Arquivo | 4K em ms | Identidade ou referência | Polimento a testar
---|---:|---|---
[shader-aperture-run.js](presets/shader-aperture-run.js) | 5 / 6 | Voo com painéis e mira|Marcar a passagem de portas pela frase. Poupar o centro de flashes e manter a câmera contínua nas bifurcações.
[shader-bulb-atlas.js](presets/shader-bulb-atlas.js) | 2 / 3 | Ilhas violetas com filamentos|Revelar as pontas pelo ataque dos médios. Manter o relevo central imóvel para o estéreo agir na periferia.
[shader-chromatic-tide.frag](presets/shader-chromatic-tide.frag) | <1 / 1 | Estratos quentes e frios|O grave já desloca muita cor. Dar ao médio uma faixa fina de pigmento entre as duas massas.
[shader-club-fog.js](presets/shader-club-fog.js) | 1 / 1 | Feixes no escuro|Mostrar melhor a origem dos projetores. Fazer o chimbal abrir um leque curto sem levantar o preto da fumaça.
[shader-electric-estuary.frag](presets/shader-electric-estuary.frag) | 1 / 1 | Margens de malha com reflexo|Grave e médio têm peso global parecido. Separar pela direção do movimento, com agudos só na crista da água.
[shader-event-horizon.frag](presets/shader-event-horizon.frag) | 1 / 1 | Disco granular curvado|O recorte preto organiza a cena. Deixar os agudos no limbo. Conferir aliasing das faixas antes de reduzir os 100 passos.
[shader-fire.js](presets/shader-fire.js) | 7 / 12 | Brasa volumétrica|Manter atraso entre base e ponta. Poupar amostras acima das chamas quando a densidade for insignificante.
[shader-fractal-halo.js](presets/shader-fractal-halo.js) | 14 / 18 | Halo com contorno espectral|Conter o branco nos encontros. O passe de nuvem já existe. Testar reduzir só sua resolução e manter o halo em 4K.
[shader-laser.js](presets/shader-laser.js) | 1 / 1 | Roseta de difração pontilhada|Dar ao estéreo uma pequena abertura entre ordens. Preservar os pontos escuros entre máximos.
[shader-luminous-corridor.js](presets/shader-luminous-corridor.js) | 13 / 17 | Barras convergentes no preto|O corte por distância e transmissão já existe. Testar passos mais largos longe das bordas e conferir se as barras finas sobrevivem.
[shader-menger.frag](presets/shader-menger.frag) | 2 / 2 | Labirinto de cubos|Acelerar pelo envelope lento. Usar médios nas faces internas. Testar parar subdivisões menores que um pixel antes de cortar os 76 passos.
[shader-nebula-drift.js](presets/shader-nebula-drift.js) | 23 / 23 | Estrelas em profundidade e nuvens vinho|Prioridade de custo. Medir isoladamente as até 12 camadas e o cálculo de impactos. Testar menos detalhe nas camadas distantes mantendo estrelas próximas e paralaxe.
[shader-nebula-mandala.js](presets/shader-nebula-mandala.js) | 2 / 2 | Simetria radial de nuvens|Dar à caixa um acento alternado nas pétalas. Alterar a simetria somente em transições longas.
[shader-nebular-afterglow.js](presets/shader-nebular-afterglow.js) | 9 / 10 | Nuvem com cauda cromática|Distinguir do Halo com uma cauda longa de cor após o ataque. Preservar o miolo pouco saturado.
[shader-neon-district.js](presets/shader-neon-district.js) | 8 / 9 | Rua com letreiros|Preparar o programa antes da troca quando possível. Evitar acender todas as fachadas no bumbo. Manter a fuga da rua escura.
[shader-octogram.js](presets/shader-octogram.js) | 4 / 6 | Polígonos vazados sobre preto|Separar planos por valor tonal e testar oito compassos com baixo constante sem acumular rotação.
[shader-opal.frag](presets/shader-opal.frag) | 2 / 3 | Cristal turquesa e lilás|O grave domina. Reservar os agudos a brilhos de aresta. Evitar que o cristal todo mude de escala nos pratos.
[shader-phosphor-current.frag](presets/shader-phosphor-current.frag) | <1 / 1 | Pontos de fósforo com contraste forte|Maior diferença global ao pulso neste ensaio. Testar queda curta de brilho nos pontos, sem apagar o intervalo preto.
[shader-ruin-flight.js](presets/shader-ruin-flight.js) | 10 / 11 | Voo urbano com feixes|Medir preparação junto com Neon District. Avaliar limite por distância no ramo de até 184 passos e preservar fachadas próximas.
[shader-space-grid.frag](presets/shader-space-grid.frag) | <1 / 1 | Piso ciano e teto rosa|Reduzir contraste só na fuga e filtrar a espessura pela largura do pixel. Manter a curvatura do grave no primeiro plano.
[shader-space-planes.frag](presets/shader-space-planes.frag) | 1 / 1 | Doze lâminas em perspectiva|No teste por blocos de FFT surgem degraus duros. Conferir com voz e sweep antes de suavizar. Preservar a separação das lâminas.
[shader-space-ring.frag](presets/shader-space-ring.frag) | 1 / 1 | Anel quente e frio|Testar sinal só à esquerda, só à direita e mono. Suavizar a emenda angular sem misturar os canais.
[shader-storm.js](presets/shader-storm.js) | 2 / 3 | Descargas sobre a paisagem|Reservar o raio principal para ataques raros. Usar agudos na chuva e deixar o reflexo desaparecer depois do céu.
[shader-tunnel.js](presets/shader-tunnel.js) | 1 / 4 | Corredor com memória espectral|Preservar o áudio gravado nos painéis. Usar a frase para antecipar uma bifurcação, mantendo a velocidade contínua.
[shader-warp-stars.js](presets/shader-warp-stars.js) | <1 / 1 | Estrelas em três distâncias|Manter as 18 próximas bem definidas. Reservar os eventos especiais para mudanças de seção e atenuar rastros no centro.
[terrain-history.js](presets/terrain-history.js) | 6 / 7 | Terreno neon com memória|Conservar geometria e cor das linhas gravadas. Concentrar o ataque na linha geradora. Verificar que o horizonte não tremula em 4K.
[zen-harmonics.frag](presets/zen-harmonics.frag) | <1 / 1 | Ondas em camadas|A pequena resposta é adequada. Separar as curvas por fase dos médios, sem aumentar amplitude geral.
[zen-pond-garden.frag](presets/zen-pond-garden.frag) | 9 / 9 | Lago em aquarela|A menor diferença global é coerente com a cena. Inspecionar ondulações perto da carpa e reflexos. Preservar o papel e o sol.
[zen-string-spiral.frag](presets/zen-string-spiral.frag) | 2 / 2 | Fios pretos sobre papel|Conservar o espaço negativo. Avaliar aos 3 minutos se os cruzamentos acumulam tinta. Manter a prévia móvel separada do traço permanente.

## Outros WebGL e ciência

Arquivo | 4K em ms | Identidade ou referência | Polimento a testar
---|---:|---|---
[aurora.js](presets/aurora.js) | 2 / 2 | Cortina verde e céu escuro|Abrir a cortina com energia sustentada. Deixar ataques curtos só nas pontas para o céu continuar imóvel.
[cloud-creatures.js](presets/cloud-creatures.js) | 1 / 1 | Volumes claros sobre azul|Dar ao estéreo uma deriva lenta das bordas. Preservar o branco das nuvens sem pulsar a exposição.
[couch-velvet-waves.js](presets/couch-velvet-waves.js) | <1 / 1 | Faixas de veludo terrosas|Separar a ondulação larga dos graves do brilho rasante dos médios. Vigiar serrilhado nas dobras.
[fft-playground.js](presets/fft-playground.js) | <1 / 4 | Linha branca em preto|Manter como referência de latência e silêncio. Comparar os ataques de cada preset com essa linha.
[fire-pilot.js](presets/fire-pilot.js) | <1 / 1 | Fogo em pixels|Preservar a grade inteira ao escalar. Fazer o grave alimentar a base e deixar a chama subir depois do ataque.
[fractal-julia.js](presets/fractal-julia.js) | 3 / 7 | Filigrana clara em fundo profundo|Conter o zoom nos ataques. Medir a saída antecipada nos dois laços de até 100 iterações antes de reduzir detalhe.
[hyperdrive.js](presets/hyperdrive.js) | 1 / 2 | Vórtice verde quase monocromático|Guardar a abertura do centro para mudanças de seção. Dar inércia à câmera quando o bumbo para.
[kaleido-pintura.js](presets/kaleido-pintura.js) | <1 / 1 | Pétalas com textura de tinta|Alternar grupos de pétalas por registro. Evitar que todas renovem a cor ao mesmo tempo.
[negroni-amber.js](presets/negroni-amber.js) | 3 / 4 | Retângulos de âmbar|Fazer o grave aproximar planos sem mudar o ângulo a cada batida. Vigiar o encontro das linhas no centro.
[organic-mycelium.js](presets/organic-mycelium.js) | <1 / 3 | Filamentos coloridos|Usar cada ataque como nascimento de um ramo. Limitar sobreposição mantendo os ramos antigos estáveis.
[prism-tunnel.js](presets/prism-tunnel.js) | 1 / 1 | Rosácea em perspectiva|Conservar a borda prismática. Alternar planos próximos e distantes por faixa em vez de girar tudo junto.
[see-sound.js](presets/see-sound.js) | <1 / 1 | Traço frio com patamar claro|Conferir resposta a tons sustentados. Manter os rótulos estáveis e a ponta da onda nítida.
[science-chladni.frag](presets/science-chladni.frag) | <1 / <1 | Nós de Chladni|Ao mudar os modos, conservar parte da areia anterior durante a transição para tornar a redistribuição legível.
[science-cochlea.frag](presets/science-cochlea.frag) | <1 / 1 | Espiral com nervuras|Validar o sentido da frequência com uma varredura. Atenuar as 76 divisões perto do centro se as voltas se fundirem.
[science-duet.frag](presets/science-duet.frag) | <1 / <1 | Interferência de duas fontes|A defasagem segue os médios. Suavizar essa entrada se as franjas saltarem e proteger as duas fontes da saturação.

## MilkDrop local

Arquivo | 4K em ms | Identidade ou referência | Polimento a testar
---|---:|---|---
[acid-wiring.js](presets/milkdrop-acid-wiring.js) | 2 / 2 | Pontos luminosos regulares|Variar a persistência por coluna com os médios, mantendo os pontos pequenos no silêncio.
[airhandler-kali-canvas-mix.js](presets/milkdrop-airhandler-kali-canvas-mix.js) | 2 / 2 | Dobras metálicas cor de cobre|Usar o grave para alargar a dobra e os agudos para um reflexo estreito. Proteger a textura do centro.
[alien-fish-pond.js](presets/milkdrop-alien-fish-pond.js) | 3 / 4 | Células translúcidas pastel|Distribuir o espectro entre células vizinhas. Guardar a borda preta mesmo no pico.
[alien-web-bouncer.js](presets/milkdrop-alien-web-bouncer.js) | 3 / 8 | Teia azul com eixo branco|Comprimir só o branco do eixo quando a caixa bate. Preservar a granulação lateral.
[area-51.js](presets/milkdrop-area-51.js) | 2 / 3 | Luas recortadas no preto|Marcar o baixo na distância entre os discos, sem clarear o espaço vazio.
[artificial-poles.js](presets/milkdrop-artificial-poles.js) | 3 / 3 | Órbita elétrica com núcleo rosa|Deixar o centro firme e alternar os arcos com a imagem estéreo. Reduzir partículas durante a sustentação.
[astral-projection.js](presets/milkdrop-astral-projection.js) | 2 / 3 | Simetria verde e vermelha|Fazer a coluna central responder à voz e as laterais à percussão. Limitar o contraste alternado.
[atom-smasher.js](presets/milkdrop-atom-smasher.js) | 3 / 3 | Explosão amarela|Reservar o amarelo quase branco para um ataque forte. Recuperar os raios verdes na cauda.
[blue-light-condition.js](presets/milkdrop-blue-light-condition.js) | 3 / 4 | Camadas magenta e azul|Separar planos por nitidez. Deixar o azul aparecer nos intervalos da voz.
[bouncing-balls-double-mindblob-neon.js](presets/milkdrop-bouncing-balls-double-mindblob-neon.js) | 5 / 5 | Contorno neon elástico|Atrasar levemente o segundo volume após o bumbo e preservar a continuidade da linha.
[cauldron-painterly-2.js](presets/milkdrop-cauldron-painterly-2.js) | 2 / 2 | Pincel ciano e coral|Encurtar o rastro em passagens densas para não fundir as duas tintas em branco.
[charisma.js](presets/milkdrop-charisma.js) | 2 / 2 | Arquitetura vertical discreta|Testar em monitor escuro. Usar médios para revelar um único plano próximo.
[chromatic-tide.js](presets/milkdrop-chromatic-tide.js) | 1 / 1 | Mistura cromática sem prévia local|Gerar referência com áudio antes de calibrar a persistência. Comparar com a Maré em GLSL para decidir se os dois têm papéis distintos.
[cubetrace-v2.js](presets/milkdrop-cubetrace-v2.js) | 2 / 2 | Arestas brancas e órbitas azuis|Manter a estrutura do cubo contínua e reservar os cortes de luz para a caixa.
[diamond-cutter-camille.js](presets/milkdrop-diamond-cutter-camille.js) | 6 / 6 | Facetas com franja colorida|Concentrar a dispersão nos vértices e deixar as faces descansar entre ataques.
[disco-mix-4.js](presets/milkdrop-disco-mix-4.js) | 2 / 2 | Diagonais rubi|Fazer o chimbal percorrer as linhas finas. Manter a inclinação independente dos picos.
[enterstate.js](presets/milkdrop-enterstate.js) | 2 / 8 | Oscilação horizontal no escuro|Preservar a leitura da onda. Reduzir o rastro quando o sinal volta ao centro.
[extreme-heat.js](presets/milkdrop-extreme-heat.js) | 4 / 5 | Coluna de brasa isolada|Dar ao bumbo a ignição e ao médio a altura. Proteger o preto nas laterais.
[fractal-bloom.js](presets/milkdrop-fractal-bloom.js) | 1 / 3 | Julia com até 36 iterações e sem prévia local|Conferir se os filamentos sobrevivem ao feedback antes de mexer no zoom.
[fractaldrop-triple-mix.js](presets/milkdrop-fractaldrop-triple-mix.js) | 2 / 2 | Trama dourada sobre marrom|Separar os três motivos por luminosidade. Destacar um por frase musical.
[ghost-city.js](presets/milkdrop-ghost-city.js) | 1 / 2 | Cidade em tons de pedra|Fazer o grave deslocar só a sombra próxima e manter a silhueta distante estável.
[glass-eddy.js](presets/milkdrop-glass-eddy.js) | 2 / 2 | Pincel branco circular|Recuperar transparência no miolo e separar a cabeça da cauda pelo ataque.
[glowsticks-v2-05-and-proton-lights.js](presets/milkdrop-glowsticks-v2-05-and-proton-lights.js) | 3 / 13 | Arcos saturados sobre branco|Suavizar o fundo claro para ler o rastro verde. Testar sequências rápidas de caixa.
[hurricane-nightmare-posterize-mix.js](presets/milkdrop-hurricane-nightmare-posterize-mix.js) | 1 / 2 | Crescente branco posterizado|Manter degraus gráficos e ajustar o limiar com histerese para evitar cintilação.
[infinity-2010-update.js](presets/milkdrop-infinity-2010-update.js) | 2 / 2 | Centro violeta muito discreto|Abrir um pouco os meios-tons do anel interno em volume baixo. Preservar o ponto central.
[infused-with-the-spiral.js](presets/milkdrop-infused-with-the-spiral.js) | 2 / 2 | Espiral de amarelo intenso|Limitar a soma no branco. Deixar os detalhes roxos reagirem à percussão aguda.
[jelly-showoff-parade.js](presets/milkdrop-jelly-showoff-parade.js) | 2 / 2 | Moldura de gelatina|Mover cada borda com um envelope diferente e amortecer a volta após a batida.
[leonardo-da-vincis-balloon.js](presets/milkdrop-leonardo-da-vincis-balloon.js) | 2 / 2 | Traço branco caligráfico|Variar espessura pela dinâmica da frase. Evitar acumular branco nas curvas fechadas.
[liquid-arrows.js](presets/milkdrop-liquid-arrows.js) | 1 / 1 | Setas douradas em cinza|Conservar o desenho limpo. Disparar uma seta curta por ataque e deixar a anterior desaparecer.
[magellans-nebula.js](presets/milkdrop-magellans-nebula.js) | 2 / 2 | Túnel de pontos vermelhos|Atenuar pontos perto da fuga para evitar moiré. Dar peso ao baixo na primeira fileira.
[mandala-chasers.js](presets/milkdrop-mandala-chasers.js) | 3 / 4 | Figuras espelhadas sobre preto|Clarear seletivamente a figura líder pelos médios. Manter a perseguição legível em mono.
[mandelbox-explorer.js](presets/milkdrop-mandelbox-explorer.js) | 2 / 3 | Relevo verde de baixo contraste|Separar planos pela névoa e estabilizar a câmera durante viradas rápidas.
[mandelbox-fire.js](presets/milkdrop-mandelbox-fire.js) | 2 / 2 | Fendas de lava|Conter a área vermelha contínua. Usar os ataques para abrir apenas fissuras próximas.
[mandelbox-stepper.js](presets/milkdrop-mandelbox-stepper.js) | 2 / 2 | Malha violeta escalonada|Quantizar mudanças de escala só com pulso confiável. Interpolar a volta ao movimento livre.
[mandelbulb-slideshow.js](presets/milkdrop-mandelbulb-slideshow.js) | 2 / 2 | Paisagem mineral ocre|Encadear vistas em finais de frase. Preservar o horizonte entre duas transições.
[mashup-431.js](presets/milkdrop-mashup-431.js) | 2 / 2 | Reflexos verdes em superfície escura|Dar velocidades distintas à massa e aos reflexos. Reduzir saturação quando ambos coincidem.
[mig-304.js](presets/milkdrop-mig-304.js) | 1 / 2 | Leque violeta|Deslocar o ponto de emissão pelo panorama suavizado e manter uma trilha curta nos ataques.
[mother-of-pearl.js](presets/milkdrop-mother-of-pearl.js) | 1 / 2 | Nácar com brilho fino|Preservar os cinzas. Usar agudos para mover o reflexo sem girar a superfície inteira.
[neon-mindblob-grafitti.js](presets/milkdrop-neon-mindblob-grafitti.js) | 4 / 10 | Células rosa e lilás|Fazer o grave comprimir juntas vizinhas e conferir se o contorno escuro permanece contínuo.
[oozing-resistance.js](presets/milkdrop-oozing-resistance.js) | 2 / 2 | Prévia quase preta|Testar partida a frio e retorno após silêncio antes de elevar exposição. Conferir a injeção inicial de cor.
[potion-of-spirits.js](presets/milkdrop-potion-of-spirits.js) | 2 / 3 | Ondas verde e ciano|Introduzir pausas na saturação pelo envelope lento. Reservar o verde mais vivo ao refrão.
[rewop.js](presets/milkdrop-rewop.js) | 2 / 2 | Prévia quase preta e disparos por banda|Verificar o primeiro disparo de cada limiar com entrada fraca. Registrar nova prévia após estabilizar.
[sawtooth-grin-roam.js](presets/milkdrop-sawtooth-grin-roam.js) | 6 / 8 | Duas serrilhas azuis|Manter o intervalo central e permitir pequenas diferenças de fase entre canais.
[skylight-stained-glass-majesty.js](presets/milkdrop-skylight-stained-glass-majesty.js) | 1 / 2 | Vitral esverdeado|Travar as divisões principais e mover a iluminação por trás do vidro com os médios.
[smashing-fractals-acid-etching.js](presets/milkdrop-smashing-fractals-acid-etching.js) | 2 / 2 | Disco rosa difuso|Usar um anel nítido no ataque para contrastar com a difusão e preservar o fundo.
[songflower-moss-posy.js](presets/milkdrop-songflower-moss-posy.js) | 2 / 2 | Vazio circular com margem violeta|Fazer a margem florescer pela sustentação harmônica, mantendo o miolo escuro.
[star-nova-v7b.js](presets/milkdrop-star-nova-v7b.js) | 3 / 7 | Estrela em moldura de cores chapadas|Subordinar a moldura ao disco e reduzir o branco do centro em trechos densos.
[star-ornament.js](presets/milkdrop-star-ornament.js) | 2 / 2 | Poliedro prateado|Acentuar só um vértice por transiente. Conservar os cinzas entre brilhos.
[sunflower-passion-enlightment-mix.js](presets/milkdrop-sunflower-passion-enlightment-mix.js) | 2 / 6 | Sementes brancas sobre preto|Reduzir a densidade onde os pontos se sobrepõem. Fazer uma onda radial por acento forte.
[swing-out-on-the-spiral.js](presets/milkdrop-swing-out-on-the-spiral.js) | 2 / 6 | Espiral fina lilás|Fazer a ponta responder antes da cauda. Cuidar da continuidade em resolução reduzida.
[the-bridge-of-khazad-dum.js](presets/milkdrop-the-bridge-of-khazad-dum.js) | 6 / 10 | Ponte contra céu de brasa|Manter os arcos em silhueta e pulsar o reflexo no chão. Evitar movimento de câmera por ataque.
[the-neverending-explosion-of-red-liquid-fire.js](presets/milkdrop-the-neverending-explosion-of-red-liquid-fire.js) | 2 / 2 | Nuvem rubi e azul|Deslocar o equilíbrio quente e frio pela tendência da frase. Preservar o vazio interno.
[thumb-drum.js](presets/milkdrop-thumb-drum.js) | 3 / 4 | Marcas claras sobre cinza|Destacar o primeiro ataque de um grupo com tamanho e deixar os demais menores.
[thumbdrum-tokamak.js](presets/milkdrop-thumbdrum-tokamak.js) | 3 / 5 | Turbilhão verde de alta frequência|Filtrar detalhes subpixel antes da realimentação. Testar fadiga em pratos contínuos.
[tokamak-witchery.js](presets/milkdrop-tokamak-witchery.js) | 3 / 12 | Arco violeta com coluna âmbar|Deixar a coluna marcar o grave e o arco responder ao médio sem competir no brilho.
[true-visionary-final-mix.js](presets/milkdrop-true-visionary-final-mix.js) | 2 / 2 | Túnel de anéis cinza|Reduzir contraste dos anéis próximos à fuga e reservar a cor para mudanças de harmonia percebida.
[unified-drag-2.js](presets/milkdrop-unified-drag-2.js) | 2 / 3 | Polígono rosa em camadas|Separar os planos pelo tempo de decaimento e manter a abertura central estável.
[vector-exp-1.js](presets/milkdrop-vector-exp-1.js) | 3 / 5 | Células claras com borda verde|Conter o branco das áreas grandes e animar as bordas com os agudos.
[what-is-the-matrix.js](presets/milkdrop-what-is-the-matrix.js) | 3 / 6 | Horizonte laranja com névoa|Guardar o clarão para ataques raros e deixar a névoa responder lentamente ao corpo da música.
[witchcraft-reloaded.js](presets/milkdrop-witchcraft-reloaded.js) | 5 / 12 | Fios orbitais no escuro|Escolher uma órbita líder por frase. Evitar a soma branca nos cruzamentos.
[wormhole-pillars-hall-of-shadows.js](presets/milkdrop-wormhole-pillars-hall-of-shadows.js) | 2 / 2 | Moldura quente com centro vazio|Usar o grave na profundidade das bordas e os médios na cor. Preservar o silêncio visual central.
