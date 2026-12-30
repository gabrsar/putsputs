# Por Dentro do Som · guia de escuta

[Ouvir See Your Music - Demo no PutsPuts](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1)

O nome público mudou de Reprise para **Por Dentro do Som**. Os links e os favoritos continuam usando o identificador `reprise`.

Copie a URL ou use **Compartilhar** para reabrir a aba com as escolhas fixadas. Por exemplo, [Estatísticas com a janela de 30 segundos e a medida Ataques](http://localhost:7777/?preset=reprise&reprise-tab=estatisticas&reprise-window=30&reprise-stat=8). A prévia ao passar o mouse e o avanço da música deixam o link intacto. Os arquivos locais e o áudio capturado ficam no dispositivo.

A primeira aba, **Do som ao shader**, acompanha o áudio da faixa ou da captura. A onda guarda o pico com sinal de cada grupo de oito amostras no bloco atual. A transformada rápida de Fourier (FFT) mede as frequências em uma janela maior centrada no mesmo bloco. As três ondas centrais ilustram o ritmo das oscilações. Siga as cores da FFT até o relevo. Os graves aparecem em rosa, os médios em azul-ciano e os agudos em amarelo-lima. A altura de cada uma acompanha a energia medida. O relevo reúne os últimos cinco segundos do espectro. No celular, siga a sequência de cima para baixo. Você pode ir direto a qualquer aba.

Antes de tocar, a prévia mostra um trecho já analisado da faixa. Durante a reprodução, experimente ouvir os graves e depois os agudos. A linha fina da **Onda** mostra a entrada. A linha colorida mostra a saída do filtro de escuta, antes dos efeitos do Estúdio. A entrada e a faixa filtrada se sobrepõem no mesmo eixo de tempo e na mesma escala. Para cada traço, a imagem preserva o pico de maior módulo entre os dois canais a cada oito amostras. O áudio continua em estéreo. Para examinar os lados separadamente, abra **Estéreo**. Ao inspecionar uma crista antiga, você vê o nível naquele instante e ouve a banda no momento atual. A captura sem retorno permite examinar a energia do sinal.

**Estatísticas** compara o intervalo escolhido com a faixa decodificada completa ou com até 60 segundos contínuos da captura. Selecione uma medida para ver o diagrama. **Estúdio** mostra a entrada e a saída antes do volume do player. Espectro, Ritmo, Estéreo, BPM e Estatísticas continuam analisando a entrada original durante a edição.

## Como ler as escalas

As setas indicam para onde o valor cresce. Na escala **linear**, distâncias iguais representam diferenças iguais. Em **Hz (log)**, cada oitava ocupa o mesmo espaço. De 110 a 220 Hz e de 220 a 440 Hz, a frequência dobra. Em **dB** e **dBFS**, a própria unidade já é logarítmica. As divisões são uniformes em decibéis e cada aumento de 10 dB multiplica a potência por dez.

No espectrograma de **BPM**, **Log** e **Linear** mudam o eixo de frequência. O tempo continua linear. A opacidade é proporcional ao quadrado do nível em dBFS depois de normalizado entre −82 e −14 dBFS. Em **Estatísticas → Limite de 85%**, a curva azul mostra o nível em dBFS e a verde mostra a porcentagem acumulada em escala linear.

O símbolo **≈** indica uma estimativa arredondada. A 48 kHz, a FFT separa frequências em passos de cerca de 12 Hz e o detector avalia os ataques a cada 21 ms. A tela mostra o pico espectral e o centroide em passos de 10 Hz e os intervalos entre ataques em passos de 10 ms. A análise conserva os valores originais.

## Pista

[Abra a Pista na demonstração](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1&reprise-tab=pista). Entre **Ritmo** e **Estéreo**, a fita mostra o percurso da música. O tempo avança da esquerda para a direita. Siga a luz para ver onde você está. Nas passagens calmas a pista tende a subir e esfriar. Quando a música ganha força, a descida esquenta. A largura acompanha o peso dos graves. Os traços claros marcam os sons que começam. Quando vários caem sobre o mesmo pixel, aparece um só.

A legenda aparece dentro do gráfico ao passar o mouse, focar o gráfico pelo teclado ou tocar em um trecho. O azul acompanha as subidas mais calmas e o vermelho, as descidas mais intensas. A faixa se alarga com os graves. Os traços claros marcam os ataques e o ponto de luz indica onde a música está tocando.

Passe o ponteiro sobre a curva ou deslize o dedo para examinar outra passagem. A música e a câmera seguem o ponto de reprodução. Ao sair ou levantar o dedo, volta a seleção anterior. Clique, toque ou pressione Enter para fixar. Com o gráfico em foco, ← e → percorrem os trechos. **Ouvir trecho** começa a reprodução na passagem escolhida. **Acompanhar** solta a seleção e volta à leitura automática. Esc desfaz primeiro a prévia e depois a seleção. Na demo, procure a passagem perto de 18 s em que os graves quase somem.

**Montanha-russa** divide a Pista entre o gráfico e uma câmera em primeira pessoa. Em telas verticais, a câmera fica acima do gráfico. Desligue o botão para ver só o gráfico. Use **Tela cheia** (ícone de expandir no celular) para ocupar todo o visual com a montanha-russa. **Voltar à Pista** ou Esc recupera a visão anterior e o trecho fixado.

[Abra a montanha-russa em tela cheia com a faixa de demonstração](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&track=visual-huricane&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1&reprise-tab=pista&reprise-view=full). Experimente a subida perto dos 28 s e a queda logo depois dos 30 s. Nas descidas, a câmera acelera e o campo de visão se abre. Nas subidas, ela desacelera. A inclinação lateral acompanha as curvas com um leve atraso. A velocidade da música permanece igual. A posição da câmera é calculada pelo tempo de reprodução, inclusive ao pausar e ao pular para outro ponto.

Nas quedas mais intensas, arcos azuis anunciam uma espiral de 360°. Na demonstração, os giros passam pelo ponto de inversão perto de 12,6 s e 32,9 s. O céu envolve os trilhos em todas as direções. O sol e a lua ajudam a acompanhar o giro.

Em arquivos, a Pista procura pouco mais de dois segundos seguidos de descida rápida e intensa. Quando há um ataque próximo, o centro do giro coincide com ele. Os giros alternam de lado, com pelo menos 11 s entre os centros no mesmo percurso. Ao vivo, a câmera aguarda 875 ms de queda intensa antes de programar a manobra, usando apenas o som já recebido.

As subidas, descidas, cores e largura dos trilhos vêm do mesmo perfil da música. O ponto de luz, o rastro e os contornos da curva aparecem também nos trilhos, tanto na visão dupla quanto em tela cheia. A cada ataque, uma linha clara atravessa a estrada e o ponto pulsa quando ela passa por ele.

Uma nuvem de partículas cobre o chão adiante. À medida que a pista se aproxima, a névoa se dissipa e revela as marcações da música. Os painéis coloridos marcam picos de energia nas mesmas três faixas da aba Ritmo. À esquerda ficam os graves em rosa, no centro os médios em azul e à direita os agudos em verde-limão. Cada faixa responde ao seu próprio nível recente. As três podem acender juntas. Nos arquivos, os arcos dourados destacam mudanças de trecho. As curvas laterais e os demais arcos são cenográficos. Ao vivo, os trilhos prolongam a inclinação recente até o horizonte. Não há análise adicional nem atraso extra no som.

A visão dupla começa desligada com movimento reduzido ou sem espaço suficiente. Com movimento reduzido, abrir a câmera mantém as curvas e a inclinação mais suaves e desativa os giros e os rastros de velocidade. Se a média ultrapassar 21 ms por quadro durante 1,6 s, o desenho reduz os detalhes distantes em até duas etapas e mantém a câmera aberta. Quando sobra tempo para desenhar, o detalhe volta uma etapa por vez, sem precisar fechar a câmera. Cada subida exige três janelas de 1,6 s com média de até 20,4 ms por quadro. Se a tentativa pesar demais, a pista recua e espera mais antes de tentar de novo. Pausar ou mudar de posição interrompe a contagem da janela.

### Como a música vira um percurso

`RepriseRoute.analyze(profile)` lê o perfil da entrada original em células de 125 ms, pondera potência por duração e conta os ataques pelo centro de cada bloco. A altura é uma escolha visual inspirada no [princípio descrito por Dylan Fitterer](https://arstechnica.com/gaming/2008/03/catching-waveforms-audiosurf-creator-dylan-speaks/). O som fica no tempo original durante todo o percurso.

- Para construir a inclinação, a Pista combina o nível em dBFS, o nível dos graves com piso 18 dB abaixo do total e a taxa de ataques limitada a oito por segundo. Os pesos são 0,53, 0,21 e 0,85, respectivamente. Essa pontuação é relativa à própria gravação. Use as medidas de **Estatísticas** para consultar os valores físicos.
- Em arquivos, onze células suavizam a intensidade. As cores usam os percentis 8 e 92 das células audíveis, com amplitude mínima de seis pontos. A inclinação integra a diferença em relação à tendência local e à média do trecho contínuo. Três células dão o detalhe curto e a largura. Abaixo de −72 dBFS o percurso fica plano.
- A divisão usa [contraste entre janelas vizinhas](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C4/C4S4_NoveltySegmentation.html) de 1,75 s. Compara nível, fração de graves, centroide e taxa de ataques. Mantém as mudanças mais fortes separadas por pelo menos 2,5 s quando há contexto suficiente. As frases descrevem essas diferenças. O mesmo andamento pode acomodar mais sons curtos.
- Em arquivos, a pista aparece assim que a análise termina. O desenho usa uma escala única para a faixa e o marcador segue o relógio do player, inclusive depois de uma busca.
- Ao vivo, a régua cobre 45 s desde a abertura. A área vazia se preenche e o enquadramento passa a acompanhar a música. Cada célula fechada guarda sua forma e sua cor. A intensidade usa até seis células recentes e a largura usa duas. A referência acompanha os últimos sons com constante de tempo de 12 s. A altura responde à diferença entre a intensidade e essa referência com constante de 2,4 s. As legendas podem levar mais tempo para confirmar uma mudança.
- A captura reserva 250 ms de histórico já analisado para desenhar o movimento entre os blocos. Esse atraso visual se soma ao tempo de análise e transporte. O áudio segue sem atraso adicional. Lacunas separam os percursos. Só o player local permite ouvir trechos anteriores. O microfone permanece sem retorno nos alto-falantes.

Para conferir a leitura, use `node --test tests/reprise-route.test.cjs` e, com o servidor local em execução, `node tests/reprise-route-browser.cjs`.

## Explorar o painel

Em **Do som ao shader**, aponte para **Graves**, **Médios** ou **Agudos** para ouvir a região inteira. Para ouvir uma faixa mais estreita, percorra a base do relevo ou aponte para uma crista. A FFT realça a região correspondente e escurece as outras duas. O foco revela a legenda junto ao gráfico. Clique ou toque para fixar. Ao explorar outra faixa com o ponteiro ou arrastar o dedo, você ouve uma prévia. Saia ou solte para voltar à escolha anterior. Para encerrar, escolha **Ouvir tudo** ou pressione Esc. Com o relevo em foco, use ← e → para percorrer as bandas e Enter para fixar.

Quando a música recomeça, a aba, a seleção, o foco e os efeitos ficam como estavam. Os últimos segundos da volta anterior permanecem visíveis até que novas medições ocupem esse espaço.

Quando a prévia estiver sem som, use **▶ Tocar exemplo**. Clique no olho no canto superior para mostrar os controles. **Sua música** abre o seletor de áudio do player. Para recolher os controles, clique no olho de novo ou pressione H. No Espectro, escolha **Voz** e compare **Isolar banda** com **Ouvir tudo**. O intervalo também pode conter guitarras, pratos e outras fontes. A escuta usa filtros de borda gradual. O gráfico continua medindo a entrada original.

No **Espectro**, passe sobre **Bumbo**, **Caixa**, **Voz** ou **Brilho** para ouvir a região com o player ativo. Aponte para uma crista ou barra para medir e ouvir só a banda destacada, inclusive com zoom. Ao sair, a escuta anterior volta. Clique para aproximar a banda e suas vizinhas nos dois gráficos. Um novo clique no gráfico ou no fundo devolve a escala inteira. Com a sonda selecionada, ← e → percorrem as faixas. A seta do tempo aponta para o passado. A altura mostra o nível e a frequência cresce para a direita.

A escala do relevo e a lente compartilham o mesmo mapeamento de frequências. A sonda considera a interpolação da malha e a primeira crista visível. As barras agrupam cerca de meia oitava e respeitam a resolução da FFT. A análise conserva as bandas originais. Abaixo de −100 dBFS de potência na banda, o perfil omite as proporções, o centroide e o limite de 85%. O nível RMS e o pico continuam descrevendo o sinal de entrada.

O sublinhado pontilhado indica onde há uma explicação. Passe o ponteiro sobre a palavra ou unidade. Você pode entrar no quadro para ler o texto e abrir o termo relacionado. O quadro que aparece mostra um exemplo ilustrativo. Use **?** para escurecer o restante da interface e explorar os termos em destaque sem acionar os controles. Na tela sensível ao toque, toque em **?**, escolha a palavra, feche a explicação e saia com **×**.

Em **Ritmo**, a pizza mostra como a energia dos últimos cinco segundos se divide entre graves, médios e agudos. A faixa colorida mostra como a proporção mudou ao longo desse tempo, com o presente à direita. Em silêncio, o anel permanece vazio. Passe o ponteiro sobre os traços ou sobre o subwoofer, o falante de banda larga ou o tweeter para ouvir, respectivamente, graves (32–250 Hz), médios (250–2.048 Hz) ou agudos (2.048–16.384 Hz). Os filtros de quarta ordem atenuam gradualmente as frequências vizinhas. A comparação usa o sinal original. Ao sair, os efeitos do Estúdio voltam. No celular, toque uma vez para isolar e outra para soltar.

Em **Estéreo**, inicie o exemplo com **▶ Estéreo** ou **▶ Mono** se o painel estiver silencioso. Passe o ponteiro sobre E ou D ao lado da cabeça para ouvir só esse canal. Ao sair, a escuta anterior volta, inclusive se você tiver selecionado Mono. Os dois gráficos também permitem comparar os canais. Clique ou toque na faixa para fixar a escuta e outra vez para soltá-la. Deslize para experimentar outro canal temporariamente.

| Seleção | Lado esquerdo | Lado direito |
|---|---|---|
| Estéreo | E | D |
| Ponteiro em E | E | silêncio |
| Ponteiro em D | silêncio | D |
| Ponteiro em Diferença | (E − D) / 2 | (E − D) / 2 |
| Ponteiro em ▶ Mono ou botão Mono | (E + D) / 2 | (E + D) / 2 |

Os modos de inspeção usam a entrada original. Sair com o ponteiro restaura a seleção anterior. A referência estéreo e as comparações usam a mesma entrada. Os efeitos do Estúdio ficam suspensos durante a comparação e voltam ao sair do capítulo. A troca usa uma transição de 25 ms. O gráfico continua mostrando a entrada para permitir comparação. A captura externa fica fora dos alto-falantes. [Referência de soma e diferença dos canais](https://hermandong.com/teaching/pat204_504_fall2024/lecture21_recording_panning_balancing.pdf#page=9).

## O que ouvir no espectro?

Escolha **Graves** para procurar o peso do bumbo, **Médios** para acompanhar a voz ou **Agudos** para ouvir o brilho dos pratos. Com **Isolar banda** ligado, alterne entre as três regiões e compare com **Ouvir tudo**. Outros instrumentos que ocupam a mesma região também passam pelo filtro.

## Tempo de análise em Estatísticas

No celular, escolha **Níveis**, **Energia** ou **Estéreo** e toque em uma medida. As curvas de nível comparam o pico com o RMS. O gráfico de frequências situa o centroide ou acompanha a soma da energia até o limite de 85%. As medidas de graves, médios e agudos usam o mesmo anel de Ritmo para o período escolhido. Em Estatísticas, o centro do anel mostra a porcentagem da faixa de frequências selecionada.

Escolha **5 s** ou **30 s** para acompanhar os últimos segundos. **Analisado** indica quanto áudio já entrou na coluna verde. Quando a barra enche, cada novo bloco substitui o mais antigo.

**Acumulado** vai do início da faixa até a posição atual. Ao vivo, **Histórico** usa o trecho contínuo disponível em resolução integral. Uma interrupção na captura ou a compactação de dados antigos pode encurtá-lo.

## Como ler as explicações

[Entrar com a fonte atual](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337). Na abertura, a primeira interação pode ativar a reprodução local. A frase sob o desenho acompanha a seleção. A seta ↗ abre a medida relacionada em Estatísticas. Selecione a aba anterior para retomar a cena. A página mantém a medida selecionada enquanto a faixa toca.

Em **Estéreo**, cada alto-falante ao lado da cabeça acompanha a cor e a intensidade do canal ouvido. O ponto entre E e D mostra o balanço de potência dos canais. A posição usa (D² − E²)/(D² + E²), com os quadrados integrados ao longo de cada janela. O rastro guarda cerca de um segundo. O ponto não estima a posição física de um instrumento. Experimente comparar com a faixa amarela. Um som que vai da esquerda para a direita pode ter a mesma proporção de diferença nos dois extremos.

**Estatísticas → Diferença** mostra a fração da potência que se perde ao calcular a média dos canais. A linha pontilhada usa todo o intervalo medido. A curva contínua usa janelas curtas, de aproximadamente 250 ms, renovadas a cada 50 ms nos limites dos blocos de áudio. O ponto luminoso mostra o maior valor local. Um pico durante um som fraco pode representar uma fração grande de uma potência pequena. **Soma mono** acompanha a fração que permanece. **Correlação** marca o mínimo local e permite distinguir uma inversão breve de uma tendência persistente. Veja a [referência de correlação do iZotope Insight](https://help.izotope.com/docs/izotope-insight-help.pdf#page=31).

O visualizador descreve o efeito mensurável e mostra hipóteses de escuta. A distribuição de fontes, reflexões e atrasos entre os canais pode alterar a impressão de espaço. Esses mesmos indícios admitem várias causas. [Exemplos de panorama, atraso e reverberação](https://izotope.com/community/blog/6-tips-for-widening-the-stereo-image-of-a-mix).

Os critérios abaixo orientam apenas a escolha das legendas. Foram definidos para esta interface e não são limites universais de qualidade de uma mixagem.

- Uma troca de lado exige pelo menos 12 janelas úteis e pelo menos quatro em cada direção com potência aproximadamente duas vezes maior em um canal.
- Uma variação destacada na diferença requer pelo menos 12 janelas úteis e uma distância de 15 pontos percentuais ou mais entre os percentis 10 e 90 da fração de Side.
- Trechos abaixo de −80 dBFS ou mais de 40 dB abaixo da potência média do trecho ficam em branco. A ausência de um canal impede o cálculo da correlação.
- A curva acompanha o sinal. A frase espera um padrão persistir por 440 ms e permanece pelo menos 2,1 s durante reprodução contínua. Trocar de leitura ou avançar a reprodução reinicia a seleção. Com movimento reduzido, o desenho entra diretamente e o rastro do balanço fica oculto.

## Três experiências de escuta

1. **Onde está o peso da batida?** Em Espectro, selecione Bumbo e compare a região ampliada com o espectro completo. Procure o ataque em Ritmo. Volte ao Estúdio e corte a banda de 64 Hz. Compare com **Ouvir original**. Um baixo na mesma região também muda. As [referências para bateria](https://izotope.com/community/blog/how-to-eq-drums) e [presença da voz](https://izotope.com/community/blog/how-to-eq-vocals) são pistas de escuta. Os limites em cobre são escolhas didáticas da Reprise.
2. **Qual alto-falante toca cada faixa?** Em Ritmo, passe sobre os três alto-falantes. O subwoofer reforça os graves profundos e o tweeter reproduz os agudos. Um falante comum de banda larga dá conta dos médios e de boa parte das outras faixas, com menos força nos extremos. As divisões do gráfico são ilustrativas. Os cortes variam conforme o [projeto da caixa de som](https://blog.teufelaudio.com/good-things-come-threes-loudspeaker-driver-configurations-explained/).
3. **Por que o estádio soa mais distante?** No Estúdio, abra **Ambiente e efeitos** e compare Seco, Arena e Estádio em um trecho com pausas. No **Equalizador**, com **Mostrar entrada e saída** ativo, a saída violeta pode continuar depois de a entrada ciano cair. Os tempos são parâmetros sintéticos. A curva mostra o sinal medido.

## Qualidade digital

A lupa acompanha a posição da música na forma de onda, inclusive ao avançar ou voltar com o player em pausa. Clique ou toque na onda para fixar um ponto e abrir **Amostras e bits**. Use **Soltar lupa** ou Esc para voltar à posição atual. As hastes externas representam os picos e a parte interna mostra o maior RMS de bloco em cada coluna. A taxa média inclui o cabeçalho do arquivo. O pico é medido no PCM decodificado antes dos efeitos.

Em **Amostras e bits**, escolha **Faixa** para ver a música nos dois gráficos. Em **Exemplos**, os tons de 1, 2 e 3 kHz mostram como a mesma frequência é representada por amostras e por níveis de volume. A lupa continua mostrando a música.

Para ouvir como a redução da taxa ou da resolução afeta a música, use os controles abaixo dos gráficos. Passe sobre uma opção para comparar e clique ou toque para manter o ajuste. **Voltar à faixa** fecha a explicação. **Ouvir original** suspende os ajustes. A taxa do player e a precisão interna em Float32 podem ser diferentes das informações do arquivo.

| Pulso | Medição |
|---|---|
| Arquivo local | FLAC, 44.100 amostras/s por canal, 24 bits, dois canais |
| Taxa média do arquivo | 14.497.327 bytes × 8 ÷ (3.360.000 quadros ÷ 44.100 Hz) ≈ 1.522.219 bps, incluindo o cabeçalho |
| Análise | 48.000 amostras/s por canal depois da [decodificação para a taxa do contexto](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData) |
| Player | Taxa do grafo de áudio do navegador. O sistema e a interface de áudio podem fazer outra conversão depois da saída |
| Teste a 24 kHz e 16 bits | 24.000 × 16 × 2 = 768.000 bps de PCM equivalente |
| Teste a 8 kHz e 8 bits | 8.000 × 8 × 2 = 128.000 bps de PCM equivalente |

Na leitura **15,87 s → 0,5 ms**, o primeiro valor indica onde começa o bloco na música e o segundo indica a duração do detalhe. Em 48 kHz, a análise avança 1.024 amostras por vez, cerca de 21 ms. Fixar a lupa mantém a mesma resolução. Dentro do recorte, o intervalo entre amostras é calculado pela taxa selecionada.

**kHz** conta milhares de amostras por segundo por canal. A lupa amplia os primeiros 0,5 ms de um bloco. Em 48 kHz, o recorte contém 24 amostras e o limite de Nyquist fica em 24 kHz. Em 24 kHz, são 12 amostras e o limite cai para 12 kHz. Se a fonte já tem largura de banda menor, aumentar a taxa não recupera detalhes. [Amostragem e representação do áudio](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_concepts)

**bits** controla os níveis disponíveis para representar cada amostra. Para ouvir a diferença, mantenha a taxa do player e alterne entre 16 e 8 bits. Observe o ruído particularmente nos trechos fracos. A quantização inteira usa arredondamento, saturação nos extremos e nenhum dither. **Float 32** deixa o processamento em ponto flutuante. **bps** é a quantidade de bits por segundo. O painel calcula um equivalente PCM estéreo a partir dos controles. O arquivo permanece intacto e a escuta não emula a compressão de um codec com perdas.

Com a música tocando, mantenha Float32, reduza para 24 kHz e depois para 8 kHz. Observe as marcas de amostragem e compare com **Ouvir original**. O desenho da escada é esquemático. A quantidade real de níveis de PCM inteiro é 2 elevado ao número de bits.

A redução é feita no AudioWorklet após o solo, o EQ e o ambiente. O visualizador usa interpolação sinc com janela Blackman, tabela de fases, filtragem antes da redução e nova interpolação na taxa de saída. A [filtragem polifásica](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.resample_poly.html) reduz o rebatimento de frequências. Há um pequeno atraso de filtragem. A comparação original contorna todos os efeitos e retorna ao fluxo original após a rampa de transição. A rota de captura externa continua sem retorno.

Os cabeçalhos FLAC e WAV fornecem os parâmetros de origem quando disponíveis. Para outros arquivos decodificáveis, o tamanho e a duração permitem estimar a taxa média, sem presumir a profundidade de bits original. Microfone, transmissões ou entradas sem arquivo podem ficar sem esses metadados.

## Estéreo e relógio

Em **Intensidade**, os últimos cinco segundos descem até o presente. No gráfico da FFT, os graves ficam embaixo e os agudos no topo. Cada lado cresce a partir do centro. A linha amarela se desloca para o canal mais forte em escala linear. A largura da região amarela é proporcional à raiz quadrada da fração de potência da diferença (E − D)/2. Passe sobre o centro para ouvir essa diferença. **Mono** mostra apenas a soma (E + D)/2, em branco. Uma gravação de canal único já aparece em branco.

Somamos ou subtraímos os coeficientes complexos das FFTs de 4.096 amostras antes de calcular a potência. Assim, canais idênticos silenciam Diff e canais opostos silenciam a soma mono. Cada barra reúne a potência dos componentes em uma faixa de frequência. Onde a resolução da FFT é menor que a da régua, juntamos faixas vazias a uma vizinha. Cada componente entra uma vez. A média usa até 250 ms, ponderando os blocos pelo tempo dentro da janela. A barra de porcentagem mono usa até cinco segundos de sinal no tempo.

O mostrador de BPM usa a análise de ritmo compartilhada. A confiança é uma pontuação de regularidade, sem calibração probabilística. Uma estimativa estável acima de 40% de confiança fixa o valor central. A leitura variável aparece em cobre abaixo do valor central quando se afasta pelo menos 0,65 BPM. O traço sob a nova leitura acompanha sua persistência. Depois de dois a três segundos de estabilidade, o número central é atualizado no próprio lugar. Sinais fracos ou silêncio interrompem a candidatura e preservam o último valor fixado. Enquanto a primeira estimativa se forma, o centro exibe **Analisando…**. O círculo aparece gradualmente e pulsa de acordo com a fase da batida.

O indicador compara estimativas dos últimos três segundos com as dos seis segundos anteriores. Para indicar aceleração, desaceleração ou estabilidade, o detector exige pelo menos três medições confiáveis em cada período. Até lá, a tendência é incerta.

[Abra o espectrograma de BPM na demonstração](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&track=visual-huricane&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1&reprise-tab=bpm). A primeira imagem usa as medições disponíveis. O detalhamento é calculado em segundo plano apenas para o trecho visível e uma pequena margem. Ao trocar de escala ou pular para outro trecho, a música continua enquanto a imagem ganha definição.

A 48 kHz o modo mais detalhado avança 64 amostras por coluna, até 750 medições por segundo e 1.536 linhas de frequência. São janelas sobrepostas. Para separar as notas graves, a FFT usa 8.192 amostras em arquivos e 4.096 ao vivo. Nos agudos, usa 2.048 em Log e 4.096 em Linear. A visualização combina as janelas gradualmente. A largura da janela determina o detalhe que a análise consegue distinguir. A grade se adapta ao tamanho do gráfico e diminui se a análise ou o desenho atrasar. Se a cadência voltar a ficar estável, o gráfico recupera a definição um nível por vez. A primeira tentativa requer quatro segundos de folga. Uma tentativa malsucedida aumenta a espera até o máximo de 32 segundos. A pausa e os limites de FPS impostos pelo Auto suspendem essa contagem.

No espectrograma de cinco segundos, o tempo avança para a direita e a frequência cresce de baixo para cima. A intensidade da cor representa a potência das bandas do áudio original. Cada triângulo marca uma batida estimada pelo relógio do círculo. A ponta acompanha o centro do bloco de 1.024 amostras do ataque mais próximo, se estiver a até 17% do período e no máximo 55 ms da estimativa. O espaçamento diminui quando o pulso acelera. As marcas anteriores preservam a posição original quando o BPM muda. Ao pular na faixa, a marcação recomeça.

Batidas por segundo = BPM ÷ 60. Milissegundos por batida = 60.000 ÷ BPM. As três leituras usam a mesma estimativa antes do arredondamento.

## As 13 medidas

| Medida | Pergunta que ajuda a responder | Como ler |
|---|---|---|
| Nível RMS | O trecho ficou mais forte? | Em dBFS, 10 log₁₀ da potência média entre canais. A sensação de volume também depende do espectro e do tempo. [RMS na mixagem](https://izotope.com/community/blog/rms-levels) |
| Pico | Quão perto do teto digital chegou uma amostra? | Máximo absoluto entre canais em dBFS. Picos entre amostras podem ser mais altos. |
| Fator de crista | O golpe sobressai ao corpo do som? | Pico menos RMS em dB. Um estalo isolado já pode elevar o resultado. Compare janelas semelhantes. [Fator de crista](https://izotope.com/community/blog/what-is-crest-factor) |
| Centroide | Para onde se deslocou o peso espectral? | Média em Hz ponderada pela potência. Pode subir porque entrou um prato ou porque saiu o baixo. [Centroide espectral](https://essentia.upf.edu/reference/std_Centroid.html) |
| Limite de 85% | Até que frequência se acumula a maior parte da potência? | Borda superior da primeira banda que atinge 85% do total analisado. O resultado avança em degraus de ⅛ de oitava. [Rolloff](https://essentia.upf.edu/reference/std_RollOff.html) |
| Graves | Quanto da potência está na base? | 32 a 250 Hz. Bumbo e baixo podem dividir essa faixa. |
| Médios | Quanto há no corpo harmônico? | 250 a 2.048 Hz. Inclui parciais de fontes diversas. |
| Agudos | Quanto há na região de brilho? | 2.048 a 16.384 Hz. A fração também sobe quando outra região perde potência. |
| Ataques | A música ficou mais movimentada? | Eventos estimados por segundo. A [novidade espectral](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C6/C6S1_NoveltySpectral.html) pode incluir mudanças tímbricas. |
| Intervalo | Qual é a distância típica entre ataques? | Mediana dos intervalos sucessivos em ms. Requer dois ataques. Uma virada pode encurtá-la com BPM estável. |
| Correlação | As formas dos canais se parecem? | Produto interno normalizado, sem atraso e sem subtrair a média. Vai de −1 a +1 e fica indefinido com um canal mudo. Zero não garante independência. |
| Diferença | Que parcela da potência está em Side? | Potência de (L − R)/2 dividida pela média das potências de L e R. Um canal sozinho já dá 50%. [Mid e Side](https://izotope.com/community/blog/what-is-midside-processing) |
| Soma mono | Quanto se perde ao ouvir em mono? | 10 log₁₀ da fração retida pela média (L + R)/2. Canais iguais dão 0 dB, um único ativo dá −3,01 dB e canais iguais em oposição dão −∞. |

Em estéreo, as porcentagens indicam a energia preservada em mono e a energia da diferença. Os traços de intensidade mostram o RMS por canal de −66 a 0 dBFS. A correlação e a retenção usam os canais fornecidos pelo navegador. Uma fonte mono não fornece evidência sobre largura estéreo.

## O que os desenhos medem

- **Espectro** reúne até 64 fatias de 78,125 ms, com o presente à frente. A altura é uma representação suavizada da potência por banda. O topo é −6 dBFS. O piso de −78 dBFS revela sons fracos e comprime diferenças visuais entre picos. O de −48 dBFS amplia essas diferenças e esconde o que está abaixo. A frequência aparece em escala logarítmica, inclusive no recorte ampliado. Ampliar a figura preserva a resolução original da FFT.
- **Referências** usam os centros das frequências discretas antes do agrupamento visual. Bumbo abrange 48–112 Hz, caixa 144–320 Hz, presença vocal 1.000–4.100 Hz e brilho 5.500–12.200 Hz. Os intervalos incluem o limite inferior e excluem o superior. As porcentagens espectrais têm como denominador a potência de 32 a 16.384 Hz, limitada por Nyquist. O espalhamento da janela pode levar potência para bandas vizinhas.
- **Ritmo** mostra três envelopes entre −72 e 0 dBFS. O detector usa fluxo espectral positivo com compressão logarítmica, Hann de 1.024 amostras com 50% de sobreposição, máximo local e limiar adaptativo. Os riscos são estimativas nos centros dos blocos. **BPM** usa o relógio compartilhado de `rhythm-analysis.js`. A busca de periodicidade usa até 6,5 s, com suavização temporal. Atualizamos o BPM com confiança acima de 0,4 e usamos a fase desse mesmo relógio para animar o círculo. A confiança é uma pontuação interna. [Rastreamento de pulsos](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C6/C6S3_BeatTracking.html) e detecção de ataques respondem a perguntas diferentes. O tempo pode ser interpretado em dobro ou pela metade.
- **Estúdio** usa prateleiras em 32 Hz e 16 kHz e oito filtros de pico em 64, 125, 250, 500, 1.000, 2.000, 4.000 e 8.000 Hz, de −12 a +12 dB. Com **Evitar saturação** ativo, a compensação atenua o maior reforço estimado pela [resposta combinada](https://developer.mozilla.org/en-US/docs/Web/API/BiquadFilterNode/getFrequencyResponse) em 256 pontos. Ela não iguala a sonoridade nem garante ausência de picos. Os medidores usam FFT Blackman de 4.096 amostras, potência média de dois canais e a mesma escala visual. Cada curva é medida no grafo local. Ganho geral e alto-falantes ficam depois da medição.

O **Estúdio** abre nos **Perfis de som**. Experimente **Mais graves** para dar peso à batida ou **Realçar a voz** para entender melhor as palavras. **Neutro**, **Rock**, **Pop** e **Jazz** completam as opções. Trocar de perfil muda as dez bandas do equalizador e mantém o ambiente e os efeitos.

Depois de um ajuste, alterne entre **Original** e **Ajustado**. Se escolher outro perfil enquanto ouve o original, selecione **Ajustado** para ouvir a mudança. **Desfazer** recupera a edição anterior, inclusive depois de **Zerar tudo**. Cada arraste conta como uma edição. O histórico vale para esta visita ao Estúdio e para a fonte de áudio atual.

Abra o **Equalizador** para ajustar uma faixa. Arraste um ponto para cima para reforçá-la ou para baixo para suavizá-la. Um toque sem arrastar apenas consulta a banda. A escala da esquerda mostra o ganho solicitado, de −12 a +12 dB. Em 0 dB, aquele controle fica neutro.

Ative **Mostrar entrada e saída** para sobrepor o sinal original (ciano tracejado) e o resultado dos ajustes (violeta contínuo) ao equalizador. A curva de ganho em cobre usa a escala da esquerda em dB. As duas medições usam a escala da direita, de −72 a 0 dBFS. Para comparar os níveis sem mudar o ganho, selecione o valor da frequência na base do gráfico. A diferença medida na faixa selecionada inclui os filtros vizinhos, a compensação e os outros efeitos ativos.

**Evitar saturação** começa ligado. A linha verde-limão e as setas indicam a redução aplicada à música inteira, mesmo com os medidores ocultos. Quando a redução passa de 12 dB, a escala da esquerda se estende para baixo. Em 0 dB de compensação, a marca desaparece. Com a proteção desligada, o Estúdio mantém o ganho sem compensar e corta os picos que passam de 0 dBFS antes do volume do player. Isso pode causar distorção. **Zerar tudo** reativa a proteção.

No máximo, os reforços se somam onde os filtros se sobrepõem. Com a proteção ligada, a música pode até ficar mais baixa. No mínimo, os cortes também se somam e reduzem bastante o nível sem silenciar o áudio. **Neutro** zera apenas os ganhos.

Abra **Ambiente e efeitos** para escolher um espaço e combinar efeitos. Eco adiciona três cópias a 260, 520 e 780 ms com ganhos de 38%, 20% e 10%. Passa-baixas aplica um filtro de segunda ordem a 1,8 kHz após o eco. Abafado reduz os agudos a partir de 650 Hz. Telefone combina um passa-altas em 350 Hz e um passa-baixas em 3,4 kHz. Os efeitos podem ser combinados entre si e com o ambiente.

Os ambientes usam [convolução](https://developer.mozilla.org/en-US/docs/Web/API/ConvolverNode) com reflexões e ruído estéreo de decaimento exponencial, seguida de passa-baixas no retorno. A duração é a da cauda gerada. Uma sala real requer medição própria. Com a proteção ligada na via processada, uma curva suave a partir de 0,94 FS atenua picos próximos ao limite digital. Pode acrescentar harmônicos aos trechos fortes. O original e as comparações de canais permanecem fora dessa curva. A proteção de amostras não é uma medição de pico verdadeiro.

| Ambiente | Pré-atraso | Cauda | Corte no retorno | Ganho do retorno |
|---|---:|---:|---:|---:|
| Sala | 12 ms | 0,65 s | 7.600 Hz | 24% |
| Arena | 38 ms | 1,90 s | 5.100 Hz | 36% |
| Estádio | 92 ms | 3,10 s | 3.400 Hz | 44% |

## Perfil e limites

Arquivos locais e exemplos de até 12 minutos e 100 MB declarados são decodificados a 48 kHz em um perfil progressivo mono ou estéreo. A prévia usa seu próprio relógio. A abertura usa o perfil do arquivo selecionado, inclusive na prévia silenciosa da demonstração. Nas demais fontes, a Reprise usa PCM contínuo quando disponível. Lacunas interrompem a janela. Nenhum microfone ou captura externa é monitorado nos alto-falantes.

`RepriseProfile.anatomy(profile, RepriseProfile.observedTime(profile, tempo), 5)` retorna as medidas recentes. `RepriseProfile.statistics(profile.rows)` resume um arquivo completo. `profile.query(início, fim, quantidade)` fornece agregados para outros visuais. A FFT Hann de 4.096 amostras avança 1.024 por vez. A janela centrada e a confirmação de ataques exigem recuo de 2.560 amostras, 53,33 ms a 48 kHz. O PCM ao vivo já tem esse recuo, além do transporte e de lotes de três blocos. Essa conta não mede latência acústica.

Com o palco em foco, use ↑ ↓ e Enter para percorrer ações, ← → para mudar de leitura ou ajustar o ganho selecionado no Estúdio e Esc para voltar. Uma seleção nova de fonte encerra a escuta anterior. As verificações automatizadas ficam em `tests/reprise-profile.test.cjs`, `tests/reprise-format.test.cjs`, `tests/reprise-sample-browser.cjs`, `tests/reprise-audio-browser.cjs` e `tests/reprise-browser.cjs`.


Em **?**, as setas percorrem as explicações e Enter abre o termo relacionado. A lista de botões acessíveis acompanha o modo atual. As verificações de ajuda, seleção de crista, escuta e integração ficam em `tests/reprise-guide.cjs`, `tests/reprise-pick.test.cjs`, `tests/reprise-bands-browser.cjs` e `tests/reprise-analytics-browser.cjs`.
