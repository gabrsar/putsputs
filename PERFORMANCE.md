# Medir o PutsPuts

Use a raiz do projeto, o servidor oficial em http://localhost:7777/ e o Chrome. No Mac, use `make dev`. No Windows, use `./dev.ps1`. Os roteiros de navegador usam o Playwright de lab-src em perfis descartáveis. Eles não fazem parte do início do servidor.

## Relógios

O player e a captura mantêm os relógios das fontes. Em app.js, createAnalysisClock agenda a análise no máximo uma vez por prazo de 60 Hz. Um timer atende os intervalos entre apresentações. O desenho também pode atender um prazo vencido. Depois de um atraso, o próximo prazo fica no futuro. A pausa visual e uma aba oculta suspendem o timer.

A captura mono ao vivo, o nível RMS e o pico usam AudioWorklet quando disponível. Um buffer circular acompanha o tamanho da FFT. O processador publica até 60 janelas por segundo e recicla dois buffers. Se ambos estiverem ocupados, continua recebendo amostras e pula a publicação. A mesma lógica atende a janela auxiliar. Em caso de erro, ausência de suporte ou dados com mais de 50 ms, a página usa o AnalyserNode anterior.

A FFT e a leitura estéreo continuam nos analisadores nativos. A interface ainda agenda as leituras, a atualização dos grupos, o ritmo e a apresentação. Uma tarefa longa pode atrasar essas etapas. A análise de arquivos de prévia, o áudio sintético e a maioria dos presets JavaScript mantêm o caminho anterior. O código usa os buffers de áudio de forma síncrona. Copie os dados necessários se for usá-los em uma tarefa assíncrona. A cada leitura completa, a.analysisSequence aumenta e a.sampleTime registra o instante em segundos. Para manter a compatibilidade com o editor, cada preset recebe p, a, s. O máximo de onset entre apresentações e a última batida de cada grupo ficam disponíveis uma vez por quadro. Esses eventos podem ser agregados durante um bloqueio longo. Os dois lados de uma transição compartilham a leitura.

Use a.analysisDt e a.analysisTime para o tempo de apresentação sem escala. O movimento usa a.dt e a.time, já ajustados pelo ritmo, velocidade e preferências de movimento. Ao ignorar um upload por ausência de áudio novo, continue avançando simulação, feedback e histórico. Presets executados sem a.analysisSequence mantêm as atualizações a cada desenho.

## Qualidade e interpretação

Durante a abertura em Auto, `render-probe.js` aquece um shader fora da tela e mede três desenhos de 256 × 144 em um worker. A compilação inicial fica fora da amostra. Sem temporizador de GPU, o tempo de conclusão só sinaliza casos claramente lentos. A página continua carregando em paralelo e encerra o teste ao ocultar a aba ou quando o temporizador de 600 ms dispara.

`renderQuality.baseline` guarda na memória da página uma faixa de pixels para shaders e outra para óptica com múltiplas passagens. A primeira escala respeita os limites do preset, da tela e da memória. Se a medição ainda não chegou ou falhou, o Auto usa uma estimativa pelo aparelho. Se a própria execução do temporizador atrasar mais de 250 ms, o Auto reduz o orçamento das cenas iniciadas nos cinco segundos seguintes. Uma resposta tardia só afeta a próxima inicialização. Uma configuração estável da mesma variante e tela tem prioridade.

Quando esse orçamento reduz a escala inicial, `a.qualityReason` indica `calibrated` ou `estimate`. Uma estimativa por aparelho ou um limite inicial do preset não dispara o aviso de sobrecarga. Se a medição da GPU ou um travamento da interface exigir Q0 ou Q1, o app primeiro observa o visual em execução. A qualidade manual e as telas 2D continuam independentes da medição.

No Auto, render-quality.js observa intervalos completos em janelas de pelo menos 550 ms. O controlador ignora transições, biblioteca aberta, troca de modelo, aba oculta e intervalos inválidos. Uma cadência regular de 50 Hz recebe tolerância específica. O alvo usual é 60 FPS. No Wireframe, o controlador usa o custo de desenho para testar uma malha menor. Nos visuais com óptica adaptativa ele pode retirar primeiro um efeito caro. Sob pressão persistente reduz a escala interna, com piso usual de 25% por dimensão. Se o piso não bastar, testa 30 ou 24 FPS. A recuperação ocorre em etapas, com espera maior após sondagens malsucedidas.

Em GLSL, o Auto acompanha quantos quadros o worker realmente entregou em cada janela. Isso impede que um RAF rápido esconda um worker sobrecarregado. A leitura de FPS do worker acompanha imagens recebidas pelo navegador, sem medir a varredura do monitor.

O painel de diagnóstico exibe a escala relativa às dimensões CSS e o nível Q0 a Q3. Cada preset decide quais efeitos acompanha o nível. No console local, a.qualityReason identifica a última decisão e a.presentationLimit identifica o limite de emergência. Um valor zero indica que o controlador não pediu limite adicional. O custo em a.renderFrameMs cobre a submissão do desenho. a.gpuFrameMs só existe quando o renderer fornece uma medição. O Odyssey tem ainda uma escala interna de integração.

### Celulares e tablets

No Auto, o palco com ponteiro principal de toque e lado menor de até 900 px CSS começa em até 1,35× e 720 mil pixels. O limite após a recuperação é de 2× e 1,6 milhão de pixels, respeitando o DPR. Se o navegador informar até 4 GB de memória ou até 4 processadores lógicos, os limites iniciais passam a 1× e 450 mil pixels e os finais a 1,5× e 900 mil pixels. O piso é 0,5× para os visuais e 1× para telas com texto marcado como legível, dentro do orçamento de memória.

No Asas de Luz, o Auto em telas de toque com lado menor de até 550 px CSS usa 65 colunas em vez de 129. A malha é escolhida na criação da cena e mantém as 160 linhas e os 32 canais do mostrador durante a rotação.

Uma janela estável permite testar os efeitos completos antes de aumentar a resolução. Um host que ultrapassa 75 Hz recebe um alvo de 60 FPS. O Auto aceita a cadência regular de 30 Hz quando o renderer acompanha cada quadro e os tempos de CPU e GPU têm folga. Os controles manuais continuam independentes desse perfil.

Com o servidor oficial ativo, rode os testes separadamente. A emulação de toque e DPR usa a GPU do computador. Registre à parte medições em celulares reais.

```sh
node tests/mobile-browser.cjs
MOBILE=1 DPR=3 SIZE=390x844 MS=20000 WARM=1500 TRACE_QUALITY=1 node tests/performance-browser.cjs asas-de-luz terrain-history vfd shader-menger relativistic-odyssey
```

## Regressão

```sh
make test
node tests/experience-browser.cjs
node tests/continuity-browser.cjs
node tests/analog-rhythm-browser.cjs
node tests/vfd-camera-browser.cjs
node tests/vfd-browser.cjs
node tests/performance-browser.cjs all
node tests/performance-variants.cjs
node tests/performance-stress.cjs
node tests/performance-pressure.cjs
node tests/performance-visual.cjs
```

O teste de variantes percorre os botões disponíveis em sequência, sem enumerar todas as combinações. Aceita nomes sem extensão para repetir um visual. O teste de estresse faz 100 seleções rápidas, mede o estado depois de GC, confere pausa e biblioteca e aceita SOAK_MS para prolongar a sessão. O de pressão usa a limitação de CPU do Chrome, registra a recuperação e força perda do contexto WebGL do Dot Plane para testar o caminho Canvas. O teste visual compara quadros com seed fixa às fontes JS do HEAD local e grava imagens em .dev/performance. Execute antes do commit. Para GLSL e Zen siga tests/shader-render.md.

## Comparação em resolução fixa

Exemplo para shell POSIX. No PowerShell, configure as mesmas variáveis com `$env:SIZE` etc. Rode os cenários separadamente, com o mesmo aparelho e estado de energia.

```sh
SIZE=1920x1080 MS=30000 WARM=5000 RUNS=3 QUALITY=detail BASE_PRESETS=1 node tests/performance-browser.cjs terrain-history avs-dot-plane
SIZE=1920x1080 MS=30000 WARM=5000 RUNS=3 QUALITY=detail node tests/performance-browser.cjs terrain-history avs-dot-plane
SIZE=3840x2160 MS=30000 WARM=5000 QUALITY=auto node tests/performance-browser.cjs terrain-history shader-menger relativistic-odyssey analog-rhythm
SOAK_MS=900000 node tests/performance-stress.cjs
```

BASE_PRESETS=1 usa os presets JS nomeados do HEAD local e inclui wireframe.js para wireframe-orbital. O restante do app continua na versão de trabalho. Resultados por linha em JSON. As séries de quatro valores representam p50, p95, p99 e máximo.

| Campo | Leitura |
|---|---|
| commit | Milissegundos até a troca de função de desenho observada pelo Playwright. Inclui polling. |
| interval | Intervalo em ms entre chamadas de desenho. É uma aproximação da apresentação. |
| cpu | Duração em ms do callback de desenho. Inclui análise atendida no próprio callback e exclui trabalho do timer entre desenhos. |
| gpu | Tempo em ms informado pelo preset via query assíncrona. Nulo quando indisponível. |
| age | Tempo em ms desde a leitura mais recente até o retorno do desenho. Não inclui latência física de captura e monitor. |
| uploadBytes | Bytes de geometria enviados pelo Terrain. Zero para presets sem esse contador. |
| late | Quantidade de intervalos acima de 20,83 ms, para alvo de 60 Hz. |
| analysis | Quantidade de leituras no período de medição. |
| canvases | Tamanhos das superfícies de palco, inclusive hosts inativos. |

Registre o tier final, a escala, o viewport e os tempos de aquecimento. O modo detail fixa a resolução nativa, mas ainda pode simplificar efeitos. Confira o nível antes de atribuir o ganho a uma alteração de código. Descarte ensaios afetados por suspensão e registre as repetições. O áudio demo é temporal e pode ter fases diferentes entre execuções. Para comparações de pixels, use o roteiro de quadros determinísticos.

## Motor GLSL e galeria

O palco executa presets GLSL em stage-worker.js com OffscreenCanvas quando disponível. O código e os controles compilam no worker e cada cena tem no máximo um desenho em trânsito. Ao receber a imagem transferível, a página a apresenta com bitmaprenderer e pode usá-la nas transições. Entradas de áudio são escolhidas conforme os uniformes do shader. Uma espera pelo worker pode adicionar latência à imagem. Em caso de perda do worker o palco recria a cena com as configurações atuais no navegador. A simulação pode recomeçar. Edições GLSL inválidas deixam a cena anterior ativa. Use ?renderer=webgl para comparar com o caminho síncrono. Os presets que geram tinta no DOM permanecem no caminho síncrono.

O palco usa um contexto WebGL 2 para presets GLSL em cada caminho. Cada cena ativa recebe seu próprio programa, texturas de sinal e histórico. As duas cenas de uma transição podem alternar no mesmo contexto. O pós-processamento óptico compartilha os buffers temporários enquanto houver usuários. O último usuário libera esses buffers. O modo independente de ShaderStudio.compile continua disponível para o editor de presets JS e outros consumidores.

No caminho síncrono, ShaderStudio.stageStats() informa usuários, programas ociosos, caracteres de código em cache, acertos, faltas e descartes. O cache exige correspondência do código completo e conserva até cinco programas ociosos e 524288 caracteres no total. Em dispositivos que reportam até 4 GiB, os limites caem para dois programas e 131072 caracteres. Depois de 30 segundos sem usuários, o contexto é liberado. Em caso de perda do contexto, o palco tenta reaplicar o código em uso se ele ainda corresponder ao editor. Um rascunho pendente continua sob controle do usuário.

No Auto, o palco guarda até 64 perfis por sessão, separados por preset, código, modelo e escolhas discretas do shader. A escala e o nível de detalhe só entram no perfil depois de 1100 ms de janelas rápidas. A retomada exige a mesma área de desenho, a mesma densidade de tela e uma amostra com menos de dois minutos. O controlador descarta os limites emergenciais de FPS. O teto inicial de pixels vale na partida a frio. Ao voltar para uma cena conhecida, vale a escala estável mais recente dentro do orçamento atual.

A biblioteca usa WebP estático para cada preset distribuído, modelo e escolha discreta anotada no GLSL. Abertura, rolagem e passagem do mouse não iniciam p5, um segundo worker ou a compilação de um visual. Um IntersectionObserver limita a leitura das imagens à região próxima do painel. A escolha clicada é aplicada sem sorteio. Para visuais importados, a sessão guarda até 24 miniaturas copiadas do palco após a primeira reprodução.

### Verificação no Chrome

```sh
node tests/engine-device.cjs
node tests/engine-switch.cjs
node tests/engine-preview.cjs
node tests/engine-images.cjs --record-missing
node tests/engine-images.cjs
SIZE=3840x2160 WARM=1400 MS=3200 RUNS=2 node tests/performance-browser.cjs shader-menger shader-opal shader-space-grid
```

O roteiro de imagens grava apenas referências ausentes em .dev/engine-images com o caminho independente. Para comparar revisões, grave antes das alterações e compare no mesmo equipamento. Os oito quadros a 480 × 270 cobrem quatro presets sem acabamento óptico. O teste de dispositivo também compara pixels com acabamento, duas instâncias do mesmo código, alternância de cenas, descarte, cancelamento e erro de compilação. O teste da galeria verifica troca estática de variantes e ausência de download de código dos cartões em três configurações de suporte a workers.

Em engine-switch, ms vai do pedido de seleção ao retorno do primeiro desenho do preset. transitionMs acompanha a transição inteira. Esses tempos não medem a latência física do monitor. No Chrome local em M4 Pro, a mediana das 12 revisitas caiu de 52,8 para 30,55 ms. Nas quatro primeiras visitas, foi de 54,4 para 48,1 ms. São amostras curtas, com áudio demo e viewport de 1280 × 720.

## Verificação do P0

```sh
make test
node tests/p0-audio.cjs
node tests/p0-stage.cjs
node tests/performance-stress.cjs
SIZE=3840x2160 QUALITY=detail WARM=1400 MS=3200 RUNS=2 node tests/performance-browser.cjs shader-menger shader-opal shader-space-grid
SIZE=3840x2160 QUALITY=detail WARM=1400 MS=3200 RUNS=2 RENDERER=webgl node tests/performance-browser.cjs shader-menger shader-opal shader-space-grid
```

O teste de áudio usa um oscilador em um MediaStream sem saída para alto-falantes. Ele troca o tamanho da FFT, bloqueia a interface por 300 ms, verifica o descarte de janelas antigas, abre uma janela auxiliar descartável e simula uma falha de carregamento. O teste de palco confronta pixels transferidos com o WebGL local e verifica os controles, a fila de quadros, a troca de cenas, erros de compilação e falhas do worker. engine-switch e engine-preview fixam o palco em WebGL local para observar o contexto e o cache diretamente.

| Medida | Interpretação |
|---|---|
| CPU no painel | Submissão da cena na interface e custo de receber o bitmap quando aplicável |
| DSP e analysisCpu | Tempo na thread principal para atualizar a análise de áudio, fora do processador de áudio |
| Worker e worker | Tempo de preparação e submissão no worker, incluindo a transferência para ImageBitmap |
| GPU e gpu | Consulta assíncrona de tempo de GPU quando disponível, com amostragem a cada oito desenhos GLSL e descarte de consultas inválidas |
| fps e workerFps | Cadência de callbacks do host e cadência de imagens entregues pelo worker |
| a.audioBackend | Caminho atual da captura ao vivo, worklet ou analyser |
| a.workletSkipped | Janelas da captura local descartadas por falta de buffers livres |

Os tempos de CPU representam duração decorrida nos callbacks. Os diferentes processadores trabalham em paralelo. Os custos não são aditivos. As medições de GPU e worker são suavizadas e não incluem a latência física da tela.

## P1 — geometria, brilho e preparação

Terrain History e Wireframe Orbital usam o worker do palco com OffscreenCanvas quando o código corresponde à versão carregada da biblioteca. Edições JS continuam com a API local. O Terrain envia o histórico musical na preparação, mantém as linhas no worker e devolve apenas as linhas novas após o primeiro desenho. Wireframe agrega o arrasto enquanto aguarda um quadro e reutiliza os lotes de pontos, faces e segmentos. Use `?renderer=webgl` para forçar o caminho local. No teste de desempenho, compare `cpu` com `worker`, `workerFps` e `uploadBytes`. Transferir trabalho para o worker libera a interface e pode aumentar o tempo total de CPU.

O Auto pode alternar a atualização das duas camadas mais difusas de brilho HDR quando a medição de GPU supera 13,5 ms. Volta à taxa completa abaixo de 10 ms. A cena e as camadas próximas continuam em todos os quadros. Mudanças de cena, modelo, resolução e ataques musicais fortes invalidam a reutilização. O worker prepara no máximo um shader previsto por vez, no próximo evento do tutorial ou após permanência do ponteiro sobre uma prévia animada.

AVS Dot Plane, Dog Friendly, Retro Scope, Retro Aurora e Psychedelic Tunnel usam o host nativo de Canvas. O p5 continua disponível aos demais scripts.

```sh
node tests/p1-geometry.cjs
node tests/p1-bloom.cjs
SIZE=1920x1080 QUALITY=detail RUNS=2 WARM=1600 MS=3200 node tests/performance-browser.cjs terrain-history wireframe-orbital
SIZE=1920x1080 QUALITY=detail RUNS=2 WARM=1600 MS=3200 RENDERER=webgl node tests/performance-browser.cjs terrain-history wireframe-orbital
P1_WEBGPU=1 node tests/p1-webgpu.cjs
```

O teste de geometria compara imagens produzidas pelo mesmo código atual no worker e localmente. O roteiro performance-visual compara com o último commit, incluindo alterações artísticas. Nesta rodada os três modelos do Terrain ultrapassaram a tolerância contra o commit. Na etapa P1 os oito quadros de Terrain coincidiram entre os dois caminhos. A etapa P2 mantém a comparação com a montagem original da malha.

O protótipo WebGPU é isolado. Testa posições do Terrain, projeção de uma esfera de Wireframe e o cálculo de distância de Menger. Os tempos incluem sincronização com a fila em cada etapa. A referência JavaScript verifica a matemática. O cálculo de Menger em produção já roda na GPU. O ensaio não compara renderizadores completos nem mede uma troca de WebGL por WebGPU no palco.


## P2 — geometria residente e auditoria

O Terrain mantém posição horizontal, altura e luz de cada linha gravada em uma textura RGBA32F do WebGL 2. Um registro de 64 bytes por par de linhas controla profundidade, cor, transparência e espessura. As amostras novas e a região ainda sem histórico recebem atualizações. O cache reutiliza os espaços liberados, recebe dados novos ao mudar a largura do mundo e aceita até 512 linhas. O caminho de montagem na CPU continua disponível para falha de inicialização, histórico maior ou comparação com `a.terrainLegacy`.

O Wireframe Orbital mantém a projeção, a ordem por profundidade, o fundo e a óptica. No worker, um único desenho instanciado compõe as faces, os pontos e os segmentos da camada frontal. Traços com largura base inferior a 0,65 pixel físico continuam no Canvas. Se a camada WebGL falhar, o Canvas redesenha os mesmos lotes já no quadro atual. A versão local continua no Canvas. O contador de bytes inclui as operações explícitas de envio de geometria. O navegador gerencia internamente os envios do Canvas.

O Menger ignora o material metálico no modo diagrama. O Opal descarta raios fora da esfera de influência e avalia a coloração das dobras na superfície. Os dois usam multiplicações para algumas potências inteiras. A variação entre execuções em 4K foi maior que o ganho medido dos shaders.

### Como reproduzir

Com o servidor oficial ativo, rode as medições de desempenho separadamente para evitar disputa pela GPU.

```sh
make test
node tests/p1-geometry.cjs
node tests/p2-geometry.cjs
node tests/engine-images.cjs
node tests/performance-variants.cjs terrain-history wireframe-orbital shader-menger shader-opal
node tests/p2-catalog.cjs --frames 12 --output .dev/catalog.jsonl
SIZE=1920x1080 MS=3000 WARM=1600 QUALITY=detail RUNS=2 node tests/performance-browser.cjs terrain-history wireframe-orbital
SIZE=3840x2160 MS=3300 WARM=1600 QUALITY=detail RUNS=2 node tests/performance-browser.cjs shader-menger shader-opal terrain-history wireframe-orbital
```

A auditoria percorre as entradas de fábrica, inclusive as variantes agrupadas no menu. Usa a demonstração em 800 × 450, bloqueia captura e permite baixar apenas o p5.js indicado pelo aplicativo. Para retomar o mesmo arquivo, acrescente `--resume --retry-failed`. Use `--only terrain-history,wireframe-orbital` para inspecionar um subconjunto. Cada linha JSON registra a troca, o tempo do host e as entregas do worker. O campo `workerCpuMs` da auditoria usa a duração de cada entrega nova. O roteiro `performance-browser.cjs` usa a média móvel exibida no aplicativo. Essa amostra curta serve para detectar falhas e selecionar cenas para medições mais longas.

### Referência local

Chrome 159, Apple M4 Pro, qualidade Detalhe, duas passagens em 1080p. Cada intervalo mostra as medianas das duas passagens, em milissegundos por quadro.

| Cena e medição | Antes de P2 | Com P2 |
|---|---:|---:|
| Wireframe Orbital, worker | 7,25 a 7,33 | 2,57 a 3,43 |
| Terrain, worker | 1,48 a 1,91 | 1,15 a 1,23 |
| Terrain, GPU | 1,35 a 1,84 | 1,81 a 2,52 |

O Terrain economizou CPU e tráfego com algum custo adicional de GPU. Com 286 a 287 linhas e cache aquecido, o teste determinístico mediu 316 a 324 kB por quadro frente a 3,75 a 3,78 MB. A carga inicial e a mudança de proporção ficaram em 671 kB. O maior erro absoluto médio por canal foi inferior a 0,004 no Terrain e 0,98 no Wireframe em uma escala de 0 a 255. Os testes em 4K atingiram 60 FPS nas quatro cenas nesse equipamento. Máquinas com GPU integrada mais antiga ainda precisam de medição própria.

## P3 — Jardim, Picos orbitais, Túnel de íris e MilkDrop

No Jardim, uma textura RGBA8 de 256 × 32 pixels ocupa 32 KiB. As primeiras três faixas de 64 colunas indicam quais dos 28 galhos e 54 grupos de folhas ou flores podem tocar cada célula da árvore. A composição, a semente, os controles e a resolução invalidam esse índice. A última faixa acompanha as pétalas, as folhas em queda e as ondas a cada quadro. O shader preserva os testes finos e a ordem de pintura. Sem o índice, ele percorre os elementos diretamente.

Acima de 2,1 milhões de pixels internos, o controlador pode baixar a resolução da pintura usada no fundo e nos reflexos. A escala por eixo é 80% no nível 1 e 62,5% no nível 0. O papel, a água, as folhas em queda e os peixes continuam na resolução do passe final. O modo Detalhe mantém a saída em resolução nativa e também pode baixar o nível de efeitos sob carga.

Picos orbitais e Túnel de íris usam o worker do palco para as versões de fábrica. Edições no código continuam no host local. Picos envia 96 bandas já ajustadas pela curva de amplitude e reaproveita a paleta e as faces. O túnel acumula cliques, disparos e comandos de direção entre desenhos. As duas rotas usam OffscreenCanvas. O worker continua limitado a uma solicitação de quadro por cena.

No MilkDrop, os presets de fábrica com Butterchurn passam de 48 × 36 para 40 × 30 ou 32 × 24 nos dois níveis inferiores. A alteração da malha mantém o renderizador e o histórico de feedback. Presets locais, importados e EEL conservam as configurações originais. As amostras e as opções de renderização são reutilizadas.

### Resultados locais no Chrome 159 com Apple M4 Pro

| Cena e métrica | Antes | Depois |
|---|---:|---:|
| Jardim, saída 4K em Detalhe, FPS | 21,0 a 21,6 | 53,9 a 58,9 |
| Picos orbitais, CPU da interface em 1080p | 6,3 a 6,6 ms | 0,1 a 0,2 ms |
| Túnel de íris, CPU da interface em 1080p | 2,2 a 2,3 ms | 0,1 a 0,2 ms |

Cada intervalo cobre duas execuções. No Jardim, as medições finais terminaram no nível 0 com o fundo adaptado. Com o índice e a pintura em resolução integral, a cadência variou de 35 a 59 FPS entre rodadas. Os 34 quadros em resolução integral coincidiram com a referência sem índice. Nos dois quadros 4K com fundo reduzido, o erro médio por canal ficou em 0,125 e 0,169 na escala de 0 a 255.

A CPU do worker ficou em 6,52 a 6,69 ms nos Picos e 1,16 a 1,50 ms no Túnel. A interface ganhou tempo disponível, embora os Picos ainda exijam trabalho semelhante de CPU no total. A entrega assíncrona pode acrescentar um quadro de latência. As duas cenas mantiveram 60 FPS na interface. A redução de malha do MilkDrop funcionou nos testes de troca e recuperação, mas não mostrou ganho consistente de tempo nos dois presets medidos.

Em Auto, uma janela 4K manteve 60 FPS durante 5,5 segundos. A resolução interna subiu de 1280 × 720 para 1843 × 1037 durante a medição.

### Verificação

Execute em sequência, com o servidor oficial ativo e sem outros benchmarks na GPU.

```sh
make test
node tests/p3-garden.cjs
node tests/p3-geometry.cjs
node tests/p3-milkdrop.cjs
node tests/performance-variants.cjs wireframe-peaks shader-aperture-run milkdrop-sawtooth-grin-roam zen-pond-garden
node tests/p2-catalog.cjs --frames 10 --output .dev/p3-catalog.jsonl
SIZE=3840x2160 MS=3700 WARM=2100 QUALITY=detail RUNS=2 node tests/performance-browser.cjs zen-pond-garden
SIZE=1920x1080 MS=2700 WARM=1800 QUALITY=detail RUNS=2 node tests/performance-browser.cjs wireframe-peaks shader-aperture-run milkdrop-sawtooth-grin-roam
SIZE=1920x1080 MS=2500 WARM=1600 QUALITY=performance RUNS=2 node tests/performance-browser.cjs milkdrop-sawtooth-grin-roam milkdrop-witchcraft-reloaded
```


## P4 — retorno às cenas e latência

No diagnóstico, **Análise → imagem** mede o tempo entre a amostra de análise e a entrega do quadro ao palco. Na saída direta do worker, o fim da medição coincide com a transferência do bitmap ao canvas visível. Na composição 2D, coincide com a primeira cópia ao palco. No desenho local, usa o fim da chamada de desenho. A medição exclui captura de áudio, espera final da GPU, composição do navegador e varredura do monitor.

O roteiro de desempenho registra percentis 50, 95, 99 e máximo em milissegundos. `audioToImageMs` considera uma entrega por sequência de áudio. `workerDeliveryMs` começa no envio ao worker. `age` acompanha a amostra mais recente, que pode ser posterior à usada na imagem. Os Picos e o Orbital de fábrica apresentam o bitmap diretamente entre transições. Nas transições, a composição volta ao canvas 2D. Se vários quadros usarem o mesmo bloco de áudio, o shader no worker recebe os dados de áudio uma única vez. Movimento e eventos seguem o relógio de cada quadro.

### Decisões do Auto

- `a.renderBottleneck` indica se o maior custo medido está na interface, no worker ou na GPU. Sem uma medição conclusiva, o valor pode ser `unknown`. Em cenas com geometria adaptativa, o controlador reduz primeiro a malha sob carga de CPU. No menor nível, pode espaçar apresentações a 24 ou 30 FPS e voltar a testar a cadência livre.
- Com a GPU acima de 15 ms em Q3, o brilho HDR pode começar em um quarto da largura e altura. A cena mantém a resolução. O brilho volta a meia resolução ao chegar a 12 ms. Nos Picos, a camada de malha tem tetos de 0,8, 1,35 e 2 megapixels em Q0, Q1 e nos demais níveis.
- O orçamento estimado por cena é de 64 MiB em aparelhos que reportam até 2 GiB de memória, 128 MiB até 4 GiB e 256 MiB nos demais casos, inclusive quando o navegador omite esse dado. A estimativa aplica de 12 a 32 bytes por pixel interno conforme a cena. Recursos do navegador e do driver podem elevar o consumo real. A resolução manual permanece disponível. O Auto libera alvos grandes de pós-processamento após mais de 60 desenhos sem uso.
- Na sequência automática, a preparação considera a próxima escolha sem consumi-la. Com intervalo fixo, começa nos quatro segundos finais. Em modo dinâmico ou por música, pode começar após 1,5 segundo. O palco pula a preparação em pausa, em segundo plano, durante transições, com economia de dados ou sob carga elevada. A seleção relê o código editável. Nas trocas entre dois MilkDrops, a transição usa a última imagem do anterior e roda apenas a nova simulação.

### Resultados locais

Chrome 159, Apple M4 Pro, áudio de demonstração, qualidade Auto. As duas rodadas dos Picos em 1920 × 1080 duraram 3,7 segundos cada, após 1,6 segundo de aquecimento. A comparação usa a mesma instrumentação antes e depois da apresentação direta.

| Cena e medida | Antes | Depois |
| --- | ---: | ---: |
| Jardim em janela 4K, escala reaberta depois de validar 48% | 33,3% | 48% |
| Picos, análise até entrega p95 | 29,6–30,8 ms | 20,1–21,6 ms |
| Picos, FPS do worker | 60 | 60 |

O Jardim manteve 60 FPS em uma janela de 3840 × 2160 durante 6,5 segundos, com escala interna de 33,3% a 57,6%. A GPU p95 passou de 10,11 para 10,82 ms. Nos dois MilkDrops a CPU p95 ficou entre 2,5 e 2,6 ms, ante 2,2 a 2,6 ms. A segunda rodada passou a testar escalas maiores. Esses testes confirmam a retomada e a cadência, mas não demonstram redução geral de CPU ou GPU.

Em cinco shaders de 640 × 360, o maior erro médio por canal do brilho compacto foi 0,718 em 255. Após restaurar o brilho original, as imagens coincidiram. O teste de catálogo usa oito quadros por visual em 800 × 450 e verifica o carregamento. Para testar estabilidade em um dispositivo específico, prolongue as execuções e meça nesse dispositivo.

### Reprodução

```sh
make test
node tests/p0-stage.cjs
node tests/p1-bloom.cjs
node tests/p4-stage.cjs
node tests/performance-pressure.cjs
node tests/performance-variants.cjs shader-menger wireframe-peaks wireframe-orbital milkdrop-sawtooth-grin-roam zen-pond-garden
node tests/p2-catalog.cjs --frames 8 --output .dev/p4-catalog.jsonl
SIZE=1920x1080 MS=3700 WARM=1600 QUALITY=auto RUNS=2 node tests/performance-browser.cjs wireframe-peaks wireframe-orbital
SIZE=3840x2160 MS=6500 WARM=1500 QUALITY=auto RUNS=1 node tests/performance-browser.cjs zen-pond-garden
```


## Carregamento e galeria estática

### Onde o tempo era gasto

Ao abrir a biblioteca, o próprio palco passava a pedir 24 FPS. Uma rotina também escolhia uma animação a cada segundo. Em uma captura de 5,1 segundos, o Chrome abriu um worker de prévia e buscou cinco visuais sem seleção. Na abertura direta de Motion Study 01 a página pedia o Jardim japonês e construía 145 cartões escondidos. O rastreamento não indicou compilação simultânea de todo o catálogo.

### Mudanças

- O palco mantém a cadência habitual na galeria. Os cartões só existem com o painel aberto. Os controles rápidos e avançados usam as mesmas imagens. O navegador pode continuar decodificando imagens à medida que elas se aproximam da área visível.
- `preset-dependencies.js` carrega os auxiliares de Wireframe, VFD, Kaleido, MoGraph, tinta e Chladni quando o código os referencia. O núcleo compartilhado de VFD permanece disponível para os links. A seleção do Jardim japonês usa o fluxo normal. A leitura de locais salvos deixa a validação completa do código para o uso e mantém a validação de novas importações.
- Avançar pela ordem do catálogo prepara até três fontes em fila, uma por vez, com prioridade baixa. Voltar pode reutilizar as duas últimas fontes. Cada direção tem teto de 524288 caracteres. Até 4 GiB reportados, cada direção guarda uma fonte de até 131072 caracteres. O reaproveitamento expira em 30 segundos. O editor e o acompanhamento de arquivos continuam lendo a fonte atual. Links diretos e escolhas imprevisíveis não disparam uma fila de vizinhos.
- Em sequência, a fila segue a ordem de sorteio já decidida. Só a próxima escolha pode aquecer um programa no worker existente. Tarefas especulativas cedem a transições, pausa, economia de dados, falta de capacidade ou aba oculta. Trocar de seleção cancela leituras e compilações pendentes que perderam a validade. `presetLibrary.navigationStats()` informa os limites observados.
- A geração incremental identifica a fonte, parâmetros, auxiliares e o código de captura. O catálogo local tem 155 imagens principais, 604 opções de modelo e 150 escolhas GLSL individuais. As 754 imagens adicionais somam 5,49 MB em disco e são solicitadas conforme a navegação. O conjunto não inclui o produto cartesiano de efeitos, controles contínuos ou arquivos privados.
- A verificação de imagens identificou a lente Möbius sem camada em What Is the Matrix. Agora a lente isolada refrata a composição. O worker também envia FFT para os shaders que usam `iPulseTint` sem declarar `iAudio`. As 120 comparações local/worker em 40 arquivos tiveram diferença zero.

### Reprodução

Com o servidor oficial ativo, executar separadamente dos demais ensaios de GPU.

```sh
node tests/performance-gallery.cjs
node tests/preset-loading.cjs
node tests/engine-preview.cjs
node tests/p0-stage.cjs
node tests/performance-variants.cjs
node tests/p2-catalog.cjs --frames 8 --output .dev/catalogo-atual.jsonl
SOAK_MS=900000 node tests/performance-stress.cjs
SIZE=1920x1080 WARM=1300 MS=3000 node tests/performance-browser.cjs terrain-history fft-playground motion-study-01 cosmic-pop shader-saturn travessia shader-menger
SIZE=3840x2160 WARM=1500 MS=3000 node tests/performance-browser.cjs motion-study-01 cosmic-pop shader-menger
SIZE=1920x1080 QUALITY=detail WARM=1200 MS=2400 node tests/performance-browser.cjs motion-study-01 cosmic-pop shader-menger
```

### Medições no Chrome 159, Apple M4 Pro

Amostras em perfil de teste com áudio de demonstração, janela de 1920 × 1080, preset Motion Study 01. A cadência vem dos quadros concluídos no worker. O primeiro quadro é a primeira entrega observada pelo roteiro. As capturas de inicialização são individuais e variam com o cache e a carga da máquina.

| Medida | Antes | Após as mudanças |
|---|---:|---:|
| Requisições até a primeira entrega a frio | 79 | 69 |
| Bytes transferidos até a primeira entrega | 2.041.311 | 1.710.928 |
| Cartões com o painel fechado na partida | 145 | 0 |
| FPS com painel fechado | 59,9 | 60,0 |
| FPS com painel aberto | 22,9 | 59,9 |
| FPS durante a rolagem | 22,7 | 60,1 |
| Requisições de código de visuais ao abrir e rolar | 9 | 0 |
| Tarefas longas ao abrir e rolar | 5 | 0 |
| Bytes ao abrir, antes da rolagem | 1.603.317 | 499.112 |

Em 12 revisitas pelo caminho síncrono a mediana permaneceu em 32,1 ms. Nas quatro primeiras visitas passou de 48,8 para 48,5 ms. A principal melhora medida foi na biblioteca. As referências históricas de Opal e Space Grid já divergiam antes e conservam os mesmos valores em `engine-images`. A comparação do Terrain History com o último commit também ultrapassa o limiar de 1 em três modelos. O arquivo do terreno já tinha alterações locais e foi preservado. Não foram gravadas novas referências.

### Validação de catálogo e estabilidade

`make test` passou nos 366 testes. O teste de catálogo apresentou 155 visuais a 800 × 450. O teste de controles acionou 913 opções nesses visuais, sem erro ou substituição do renderizador. Uma sequência de 50 seleções, incluindo respostas de rede deliberadamente atrasadas, terminou no FFT Playground sem leituras pendentes. A compilação incremental seguinte reconheceu as 909 imagens existentes e não precisou renderizar novamente.

Depois de 100 trocas rápidas, o ensaio de 15 minutos registrou 30 amostras de cinco cenas alternadas a cada 30 segundos. Não houve erro. O heap JavaScript após coleta ficou entre 8,7 e 9,3 MiB nas primeiras e últimas amostras de cada cena, sem crescimento líquido por cena. Essas amostras não medem a memória do driver. A execução longa começou com as mudanças do palco e da biblioteca. O carregamento e os controles receberam testes separados na revisão final.

Após encerrar o ensaio longo, o Farol de Plasma em tela cheia entregou 59,9 FPS em 1920 × 1080 com supersampling automático de 1,44 e 60,0 FPS em 3840 × 2160 com escala 1. Em janela 4K, os três visuais Farol de Plasma, Cosmic Pop e Menger entregaram entre 59,8 e 59,9 FPS em escala 1. Não houve intervalos acima de 20,83 ms nas janelas de amostragem de três segundos. Os tempos de GPU p95 em 4K passaram de 5,37, 4,40 e 10,59 ms para 7,87, 8,10 e 11,27 ms, respectivamente. Essas amostras não demonstram redução geral do custo dos shaders. A GPU estava abaixo do orçamento de 16,67 ms nos três casos.

## Custo por quadro e aviso de qualidade

Use a cadência de quadros concluídos pelo worker para avaliar a entrega. O navegador pode chamar o desenho 60 vezes por segundo mesmo com um visual atrasado. Em 50 Hz regulares, o motor e a Odisseia mantêm o detalhe. Nos modos manuais a resolução escolhida permanece fixa e o motor só reduz os efeitos após uma janela de quadros completos.

O indicador no canto e o diagnóstico do painel consultam `renderQuality.reduction`. Há uma diferença entre o último ajuste registrado em `a.qualityReason` e um corte ainda ativo em resolução, efeitos, brilho ou cadência. A cena pode informar uma redução interna em `state.internalResolutionCut`. Deixe o sinal na instância do visual para evitar que uma transição afete o próximo. O aviso exige 1,5 s de redução e aguarda 3 s de recuperação. Pausa e aba oculta interrompem a contagem. Na primeira redução importante da página, o indicador explica por até 12 s por que o visual está mais leve. Isso inclui um limite de quadros, uma queda de pelo menos 25% em relação à escala anterior ou às dimensões CSS da tela, uma redução interna do visual, efeitos reduzidos a Q0 ou Q1 ou uma redução inicial para Q0 ou Q1 que persiste em execução. O aviso aguarda o fim do tutorial e da dica sobre telas grandes. Um toque fecha a mensagem e o indicador permite revê-la. Desmarcar **Mostrar aviso de qualidade reduzida** em Filtros oculta o indicador e a mensagem sem alterar o ajuste de qualidade. A preferência é local.

### Como medir

Com o servidor local em execução, rode uma medição por vez no Chrome. Confirme a GPU anunciada no início da saída. Uma suspensão invalida os tempos.

```sh
node --test tests/quality-notice.test.cjs tests/adaptive-quality.test.cjs tests/performance-clock.test.cjs tests/odyssey.test.cjs tests/fire-grid.test.cjs
node tests/quality-notice-browser.cjs
node tests/dither-previews-browser.cjs
node tests/fire-family-browser.cjs
node tests/performance-pressure.cjs
RENDERER=webgl node tests/performance-pressure.cjs
TRACE_QUALITY=1 SIZE=3840x2160 WARM=5000 MS=30000 RUNS=3 QUALITY=auto node tests/performance-browser.cjs shader-opal zen-pond-garden shader-menger relativistic-odyssey
SOAK_MS=900000 node tests/performance-stress.cjs
```

Os vetores de tempo trazem p50, p95, p99 e máximo em ms. CPU, GPU, análise e worker se sobrepõem. Compare cada série separadamente. Com `TRACE_QUALITY=1`, cada trecho de `qualityTimeline` começa em `at` ms e registra nível, escala do shader, redução ativa, limite de cadência e quantidade de chamadas de desenho. Para saber quanto tempo cada nível durou, use o início do trecho seguinte ou `elapsedMs`. Confira também o tamanho real das superfícies. A simulação de CPU no Chrome pode afetar pouco um worker separado.

### Economias e limites

- A resolução é reenviada ao shader quando muda. O acabamento configura as unidades de textura na criação do programa. Na cena mínima estável, a lente HDR passou de 26 para 19 escritas de uniformes por quadro, SDR de 7 para 5 e o caminho direto de 2 para 1. São contagens de chamadas.
- Na seleção de dither com duas paletas, reutilizar as amostras prontas eliminou 25.600 pinturas de pixel. Trocar a tinta ainda atualiza as prévias.
- O fogo mantém a simulação a 30 Hz e continua desenhando entre passos. Em 450 desenhos a 60 Hz, as três variantes enviaram 225 mapas de calor cada, com os mesmos dados do ensaio de referência. Recriar a textura exige um novo envio.
- No Orbital, os pontos da mesma banda reutilizam o movimento dessa banda. Em três pares de 16 s em 1080p, Q3, Chrome 159 no Apple M4 Pro, a mediana do p95 do worker passou de 3,76 para 3,63 ms. Na Escrita de Vento, depósitos sem cobertura dispensam o cálculo de pigmento. Em três pares de 30 s a mediana do p95 da GPU passou de 7,79 para 7,47 ms, com p50 praticamente igual. Compare novamente em outras GPUs antes de extrapolar.

## Segunda rodada de desempenho · 29/12/2026

Medições locais em Chrome 159 headless, ANGLE Metal e Apple M4 Pro. As contagens abaixo medem trabalho evitado. Para comparar FPS, mantenha o mesmo percurso, o mesmo sinal e as mesmas dimensões internas. Em Auto, separe a escala global, a qualidade da cena e a indicação de redução. Contar a última média móvel de GPU a cada desenho repetiria a mesma consulta.

### Repouso e controles

- A troca durante a pausa não pode depender da captura de uma cena que já parou de desenhar. O palco mostra uma imagem da nova seleção e aguarda o primeiro bitmap assíncrono quando necessário. Testar com `tests/pause-transition-browser.cjs`. Em Só áudio, a biblioteca deve publicar a escolha antes da apresentação mesmo sem o laço de desenho. Conferir `tests/discovery-browser.cjs`.

- Em Só áudio, o host mantém largura, altura e densidade lógicas para preparar a próxima cena. A superfície oculta fica em 1 × 1. Não faça captura de pausa ao girar o aparelho nesse modo. Restaure a superfície antes de sincronizar a qualidade da próxima cena. Uma superfície 3840 × 2160 em RGBA8 equivale a 31,64 MiB por cópia. A alocação física depende do navegador.
- Os brilhos dos controles param quando a interface se esconde. O palco e a prévia manual têm ciclos próprios. Ao atualizar o player, o aviso de captura e o indicador de sinal, só escreva em `hidden` quando o valor mudar. Os temporizadores continuam verificando a fonte e a recuperação.
- Com a interface já invisível, faixa local em reprodução e três pares em ordem alternada, a mediana do tempo de tarefas da página por 3,4 s passou de 193,5 para 9,0 ms. A contagem de recálculos de estilo passou de 204 para zero. Medição por diferença de `Performance.getMetrics` em perfil descartável. Não mede processos auxiliares, a saída de áudio ou energia do sistema.
- Verifique `node tests/sample-links-browser.cjs` e `node --test tests/audio-only-backing-store.test.cjs`. O catálogo deve aceitar o palco parado e exigir que os contadores de desenho e FFT permaneçam estáveis.

### Áudio e Pista do Reprise

- Em pulsos isolados iguais, a largura alternada de um e dois blocos pode favorecer a metade do andamento. Só desempate pelo pulso mais rápido quando a correlação dele for pelo menos 0,5 e houver seis ou mais picos isolados, estreitos, com variação de até 1,1 blocos no espaçamento e o menor pico com pelo menos 80% do maior. Contratempos fracos devem manter o andamento mais lento. Essa verificação percorre a janela existente na estimativa a cada meio segundo, sem novos buffers por quadro.
- O relógio de análise limita o passo dos envelopes a 100 ms. Se uma tarefa demora mais, mas a amostragem ainda é contínua (até 500 ms), a fase da batida usa o tempo decorrido fora desse limite. O áudio continuou tocando. Uma reinicialização usa o passo nominal e não recebe essa compensação. A confiança, as janelas, a frequência dos cálculos e o raio de encaixe do Reprise permanecem iguais. Ver `tests/rhythm-analysis.test.cjs` e `tests/reprise-alignment-browser.cjs`.

- Os coeficientes dos envelopes são comuns às bandas da mesma atualização. As 24 regiões do ritmo mantêm os índices e os pesos das interseções, na ordem de soma original. Uma banda desligada ainda entra no denominador. Limites, quantidade e ordem são verificados mesmo sem uma nova revisão do editor. O mapa ocupa espaço proporcional às interseções mais os limites das bandas. Sem grupos, permanece o caminho da FFT.
- Em 11 comparações locais com controle A/A, bandas, características e ritmo consumiram cerca de 18,1 e 13,4 ms por **1.440 atualizações**. Na Antese, percorrer potência e pico anterior por índice manteve a ordem numérica. A análise de 6 s de PCM sintético caiu de 33,4 para 27,2 ms. São ensaios dos cálculos, sem estimativa de FPS ou de latência de reprodução.
- No espectrograma de BPM, a grade básica com 288 linhas também tem de mostrar as batidas na posição correta. Cronometre a recuperação mesmo nesse nível. A espera começa em 4 s, dobra após uma recaída rápida e para em 32 s. O limite de cadência do host suspende a avaliação local. O worker ainda pode baixar o detalhe sem esperar o host. Confira o anel de 6 s em `tests/reprise-spectrum-browser.cjs` e a cadência em `tests/reprise-spectrum-recovery.test.cjs`.
- Na câmera da Pista, compartilhe o RGB da seção entre os contornos e preserve o alfa de cada traço. A qualidade local volta de 0 a 2 sem fechar a câmera. Cada etapa exige três janelas rápidas de 1,6 s, com média até 20,4 ms. Acima de 21 ms recua. Se falhar nas duas primeiras janelas da tentativa, dobra a espera até 18 janelas. Pausa e salto invalidam a janela em curso. Verifique `tests/reprise-route.test.cjs` e `tests/reprise-route-browser.cjs`.

### WebGL

- Na Odisseia, redimensionar o nível zero preserva o vínculo do framebuffer com a mesma textura RGBA16F. Anexe ao criar e consulte a completude quando aumentar a largura ou a altura em relação à última extensão verificada. Troca de formato, textura, nível ou contexto exige nova validação. Em seis pares locais de Auto 4K, a mediana da maior duração de CPU por desenho caiu de 70,8 para 2,9 ms. O ganho foi no bloqueio da interface. O FPS mediano não melhorou. Avalie com o canvas anexado à página para não acumular desenhos fora do compositor. Ver `tests/odyssey-resize-browser.cjs`.
- Os nove visuais Pista usam o último nível inteiro que cobre a amostra fracionária mais distante do brilho, respeitando o limite do tamanho da textura. Atualize esse limite junto com o último `veil`. Em 1080p a cadeia passou de 11 para 8 níveis. A densidade e a resolução são constantes até o próximo resize de cada programa. O teste `tests/pista-browser.cjs` consulta o limite e o armazenamento na textura real.
- O Laser recebe o framebuffer de desenho do acabamento. Um host antigo que chama a cena sem argumento ainda pode consultar o destino. Em 110 quadros de teste houve 94 consultas a menos, com as mesmas 90 cópias de persistência e os mesmos pixels. Os parâmetros estáveis do acabamento ficam no objeto dono do programa, inclusive quando o dispositivo é compartilhado.
- O avanço por banda e a textura de histórico guardam índices inteiros, recalculados quando muda o número de bins. O custo máximo adicional é de 576 e 1.024 bytes por programa que usa o respectivo recurso. O tempo do histórico e os dados enviados continuam independentes desses índices.
- Na Odisseia, a grade referencia corpos por ID sem compactação. Envie as linhas até o maior ID registrado, incluindo a sua linha, e omita o envio sem corpos. Só é seguro enquanto o shader acessar a tabela pela grade corrente. A tabela padrão passou de 64 para 36 KiB por atualização. Os dois históricos começam com filtro linear após resize. A pirâmide de cada um é criada quando recebe sua primeira imagem para a lente. O modo físico só lê o nível zero. Verifique `tests/odyssey.test.cjs`.
- A Fenolite gera a malha diretamente em `Float32Array` e `Uint32Array`. Cada vértice ocupa dez floats e a curvatura dos fios é aplicada antes do arredondamento. Os anéis ligados precisam ser adjacentes, completos e do mesmo tamanho. Os buffers crescem quando necessário e só a faixa ocupada vai para a GPU. O desenho retém contagens e limites, liberando a malha da CPU para coleta. O limite de anisotropia é consultado antes do primeiro envio. A cena anterior continua até o atlas e as três faces ficarem prontos. No percurso Reator → Fenolite Macro a 1920 × 1080, o maior intervalo mediano de callbacks nas 12 voltas quentes caiu de 129,15 para 38,95 ms. Confira `tests/fenolite.test.cjs` e `tests/fenolite-browser.cjs` ao mudar o circuito ou as texturas.
