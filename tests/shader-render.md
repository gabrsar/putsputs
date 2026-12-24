# Regressão visual de shaders

Com o servidor oficial ativo (`./dev.ps1`), execute na raiz com Node e Chrome. Para outro caminho do Chrome defina `CHROME_PATH`.

```powershell
node tests/shader-render.cjs zen-string-spiral 0 render 0,8,60,180
node tests/shader-render.cjs zen-string-spiral 0 record 0,8,60,180
node tests/shader-render.cjs zen-string-spiral 0 check 0,8,60,180
node tests/shader-render.cjs zen-string-spiral 0 render 0,8,60,180 silent
```

Use o nome do arquivo .frag sem extensão e o valor numérico do modelo. Escolha segundos inteiros crescentes, separados por vírgulas. O último argumento seleciona pulse (padrão) ou silent.

* render exporta PNGs em work/shader-tests e mede luminância, contraste e diferença média entre instantes.
* record substitui as referências locais dos instantes solicitados. Revise os PNGs antes de atualizar o padrão.
* check compara os canais RGB com os arquivos .rgba locais. Falha se o erro absoluto médio ultrapassar 1 em 255. Uma referência ausente gera erro. Os arquivos .ref.png permitem inspeção lado a lado.
* O teste espera animação com pulse e contraste após o instante zero. Ajuste esses critérios para presets intencionalmente estáticos ou com abertura em preto.

O teste usa ShaderStudio, seed 1337, 480 × 270 e áudio sintético a 12 passos por segundo. Para folhas persistentes, avança todos os gestos e só apresenta os instantes pedidos. Os demais shaders desenham cada passo. O perfil isolado usa SwiftShader. Não use esses tempos como benchmark de GPU. Efeitos globais do player, captura real e interface ficam fora deste teste.

## Zen

Os modelos 0, 512, 1024, 2048, 4096, 8192 e 16384 correspondem a arcos, curvas, mosaico, pincel, rabiscos, quadros e cabos. A espiral anterior usa 32768.

A textura iInkSheet contém uma folha Canvas 2D com até 2560 pixels no lado maior. Em ink-sheet.js cada gerador de gesto grava uma pequena parcela e cede o controle com yield. Restaure o contexto antes de cada pausa. A folha guarda o resultado rasterizado e descarta a geometria concluída. Ao compor por muito tempo, use também tinta clara ou preenchimentos locais para preservar espaço negativo. A troca de desenho ou seed inicia outra folha.

Com pulse, o Zen também roda uma sequência de 60 passos em um segundo a 120 BPM antes das exportações. O teste exige movimento em pelo menos 50 transições. Em arcos, curvas e cabos compara a folha permanente a cada passo e exige alterações exclusivamente nos passos 30 e 60. A prévia inclui a vibração entre batidas. A contagem mede mudanças no desenho, não o desempenho da GPU.

### Mosaico à mão e Rabiscos

Use os modelos 1088 e 4160 para incluir a hachura diagonal. Cada ponta escuta uma das sete faixas. A amplitude altera o tamanho, a opacidade e a dureza da borda apenas no trecho que está sendo traçado. Uma pressão mais leve deposita menos tinta e suaviza a borda. Em Rabiscos, a primeira nota também define o tamanho do polígono. A frequência regula a distância entre as passadas e o número de voltas do pincel.

Cada ponta percorre o contorno uma vez e desenha o interior passada por passada. As 41 técnicas combinam gestos lentos de caligrafia, rabiscos rápidos, hachuras finas, pontilhado, carvão e cerdas secas. Cada área preta recebe um material até o fim do preenchimento. O spray deposita gotas, a espátula arrasta a massa e deixa frestas, o giz de cera forma riscos interrompidos e o carvão espalha grãos pela borda da passada. Sob os traços brancos, as passadas se sobrepõem mais para preservar o contraste. A densidade, a pressão e o espaço entre os riscos dão os tons de cinza.

O [Caderno de traços](http://localhost:7777/tests/ink-studio.html) deixa repetir as 19 amostras, individualmente ou em conjunto. As quatro últimas comparam os [preenchimentos pretos](http://localhost:7777/tests/ink-studio.html#pretos). Clique várias vezes nos micro-riscos para alternar entre pétalas, dunas, espirais, facetas, curvas de nível e esferas. A direção e a densidade dos riscos constroem a forma. As sombras recebem passadas adicionais. A linha fractal percorre uma curva de Koch e as estrelas variam de quatro a oito pontas. O disco espalha espuma em órbitas sucessivas. Compare os grãos de spray, giz de cera e carvão com a gravação a laser, o cinzel e o hidromarcador. O arrasto trabalha apenas com a tinta já depositada.

A amostra [Subdivisões](http://localhost:7777/tests/ink-studio.html#subdivisoes) alterna cortes ortogonais, paralelos, diagonais e mistos a cada toque. A ponta subdivide o mesmo polígono, com linhas mais finas a cada nível. Os agudos aproximam os cortes. A resolução, a área disponível e o limite de 20 níveis evitam acumular linhas indistinguíveis. A subdivisão permanece dentro do contorno, sob o controle da mesma faixa de frequência.

Ao revisitar a folha, uma ponta pode dividir o desenho em duas ou três partes. As novas regiões recebem traços independentes. A fusão apaga a divisória interna e cria um único contorno. No mosaico, as regiões vêm do mesmo polígono original. Em Rabiscos, a união atravessa o espaço entre duas formas próximas quando o caminho está livre.

A cada sete desenhos, as pontas sorteiam sete ritmos, do mais detalhista ao mais apressado, com variação contínua de até 20 vezes na velocidade de preenchimento. Cada gesto tem aceleração, pausas e pressão próprias. Compare a lapiseira ultrafina com o carvão, a pena e os pincéis de cerdas soltas. A ferramenta pode mudar entre passadas. Pequenas correções e riscos que ultrapassam o contorno são intencionais. A folha usa amostras fixas em quatro posições por pixel para suavizar os traços.

Depois de ocupar o espaço inicial, as pontas alternam novas formas com retoques em regiões concluídas. Em Mosaico à mão, uma nova divisão pode cortar várias células antigas. Em Rabiscos, dois conjuntos de posições se alternam e as formas variam para manter espaços em branco. Uma ponta parada ainda reserva sua região.

Para criar outro segmento, a ponta prepara a área com borracha, esfuminho, arrasto ou pincel branco, desenha o contorno e preenche o interior. Em cerca de uma a cada vinte intervenções, desenha direto sobre a tinta anterior. Ao reaproveitar o contorno, pode também repintar enquanto apaga, corrigir só uma parte, inverter claro e escuro ou deixar vestígios. Em silêncio a ponta para imediatamente, mesmo no meio de uma correção.

Após a primeira composição e seus retoques, cada segmento concluído na nova disposição tem 0,1% de chance de iniciar a limpeza completa. Uma borracha percorre a folha em dez passadas sobrepostas e para durante o silêncio. As pontas começam uma composição nova depois de apagar o último trecho. Para ver o gesto a qualquer momento, clique em **Apagar e recomeçar** no Caderno. O teste de navegador usa a semente interna 941 para conferir esse ciclo em tela horizontal e vertical.

Rode `node --test tests/ink-patterns.test.cjs` para conferir a continuidade dos traços, o isolamento das faixas e a reutilização das regiões. Com o servidor local ativo, `node tests/ink-patterns-browser.cjs` compara 1.200 quadros por modelo no Chrome. O teste verifica se a tinta clareou fora do caminho das ferramentas ou mudou no silêncio. Compare também `pulse`, `silent` e `sweep` em 0, 8, 60 e 180 segundos. A [galeria](http://localhost:7777/tests/mosaic-gallery.html) mostra os 57 movimentos de pincel com duas amplitudes.

### Varredura de frequência

`node tests/shader-render.cjs zen-string-spiral 1024 render 0,2,6,30 sweep`

A varredura sobe de 328 a 3610 Hz em dois segundos e retorna nos dois segundos seguintes. A amplitude e as médias das três faixas permanecem iguais às de um tom fixo de referência. O teste compara os pixels aos 2 e 6 segundos, primeiro sem filtro e depois com 1 bit, pontos, hachura e grão. Os números são contagens de diferenças acima de 12 no canal vermelho somadas nos dois instantes.

Para verificar todos os desenhos no PowerShell, use o servidor oficial e execute

```powershell
foreach ($model in 0,512,1024,2048,4096,8192,16384,256,1,2,4,8,32768) {
  node tests/shader-render.cjs zen-string-spiral $model render 0,2,6,30 sweep
  if ($LASTEXITCODE) { throw "Falha no modelo $model" }
}
```

### Pincel seco e efeitos do Zen

`node tests/shader-render.cjs zen-string-spiral 2048 render 0,2,4,6,8,10,12,14 brushes`

A cada dois segundos, uma frequência diferente domina uma segunda nota mais fraca. Em ordem crescente, os pincéis são faixa de tinta, cerdas secas, pente, espinha, losangos, contas e spray. O seletor usa os picos das 32 bandas com uma margem para evitar oscilações em empates.

No modelo 2048 com áudio pulse, o teste também alterna os cinco efeitos com o relógio parado e verifica a preservação do histórico. Os efeitos podem ser combinados somando os seguintes valores ao zen-model.

| Efeito | Valor |
| --- | --- |
| Apagar aos poucos | 131072 |
| Esfumar o fundo | 262144 |
| Espessura por frequência | 524288 |
| Carvão granulado | 1048576 |
| Hachura cruzada | 2097152 |

Em Mosaico à mão e Rabiscos, apagar e esfumar selecionam a ferramenta da próxima repintura. Nas demais folhas persistentes, apagar e esfumar alteram a tinta seca antes de receber novos traços. Desativar esses efeitos interrompe o envelhecimento e conserva o estado atual da folha. As variantes que reconstroem os fios a cada quadro simulam o efeito pela idade do fio. Carvão e hachura são acabamentos reversíveis.
