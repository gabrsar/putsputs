# Reprise · guia de escuta

[Ouvir See Your Music - Demo no PutsPuts](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337)

A primeira aba, **Do som ao shader**, mostra um exemplo animado com três ondas de 110, 220 e 440 Hz. A soma das três aparece à esquerda. A [transformada rápida de Fourier (FFT)](https://pt.wikipedia.org/wiki/Transformada_r%C3%A1pida_de_Fourier) permite medir quanto de cada frequência existe em um trecho do sinal. As três ondas se separam na ilustração e cada uma produz um pico no shader. A altura varia com a força de cada componente. No celular, siga a sequência de cima para baixo. Escolha **Explorar** para abrir o Espectro ou passe diretamente à aba que quiser. Cada aba permanece aberta até você mudar de leitura.

**Estatísticas** compara o intervalo escolhido com a faixa decodificada completa ou com até 60 segundos contínuos da captura. Selecione uma medida para ver o diagrama. **Estúdio** mostra a entrada e a saída antes do volume do player. Espectro, Ritmo, Estéreo, BPM e Estatísticas continuam analisando a entrada original durante a edição.

## Explorar o painel

Quando a prévia estiver sem som, use **▶ Tocar exemplo**. Clique no olho no canto inferior para mostrar os controles. **Sua música** abre o seletor de áudio do player. Para recolher os controles, clique no olho de novo ou pressione H. No Espectro, escolha **Voz** e compare **Isolar banda** com **Ouvir tudo**. O intervalo também pode conter guitarras, pratos e outras fontes. A escuta usa filtros de borda gradual. O gráfico continua medindo a entrada original.

Passe sobre **Bumbo**, **Caixa**, **Voz** ou **Brilho** no relevo para ouvir temporariamente a região com o player ativo. Ao sair dela, a escuta anterior volta. Aponte para uma crista ou barra para medir o intervalo e clique para aproximar a região e suas vizinhas nos dois gráficos. Um novo clique no gráfico, um clique no fundo ou Esc devolve a escala inteira. Com a sonda selecionada, ← e → percorrem as faixas. A seta do tempo aponta para o passado. A altura mostra o nível e a frequência cresce para a direita.

A escala do relevo e a lente compartilham o mesmo mapeamento de frequências. A sonda considera a interpolação da malha e a primeira crista visível. As barras agrupam cerca de meia oitava e respeitam a resolução da FFT. A análise conserva as bandas originais. Abaixo de −100 dBFS de potência na banda, o perfil omite as proporções, o centroide e o limite de 85%. O nível RMS e o pico continuam descrevendo o sinal de entrada.

O sublinhado fino indica onde há uma explicação. Passe o ponteiro sobre a palavra ou unidade. Você pode entrar no quadro para ler o texto e abrir o termo relacionado. O quadro que aparece mostra um exemplo ilustrativo. Use **?** para escurecer o restante da interface e explorar os termos em destaque sem acionar os controles. Na tela sensível ao toque, toque em **?**, escolha a palavra, feche a explicação e saia com **×**.

Em **Ritmo**, passe o ponteiro sobre o subwoofer, o falante de banda larga ou o tweeter para ouvir, respectivamente, graves (32–250 Hz), médios (250–2.048 Hz) ou agudos (2.048–16.384 Hz). Os filtros de quarta ordem atenuam gradualmente as frequências vizinhas. A comparação usa o sinal original. Ao sair, os efeitos do Estúdio voltam. No celular, toque uma vez para isolar e outra para soltar.

Em **Estéreo**, inicie o exemplo com **▶ Estéreo** ou **▶ Mono** se o painel estiver silencioso. Passe o ponteiro sobre uma das caixas ao lado da cabeça para ouvir só esse canal. Ao sair, a escuta anterior volta, inclusive se você tiver selecionado Mono. Os dois gráficos também permitem comparar os canais. Em telas de toque, toque na faixa para fixar a escuta e outra vez para soltá-la.

| Seleção | Lado esquerdo | Lado direito |
|---|---|---|
| Estéreo | E | D |
| Ponteiro em E | E | silêncio |
| Ponteiro em D | silêncio | D |
| Ponteiro em Diff | (E − D) / 2 | (E − D) / 2 |
| Ponteiro em ▶ Mono ou botão Mono | (E + D) / 2 | (E + D) / 2 |

Os modos de inspeção usam a entrada original. Sair com o ponteiro restaura a seleção anterior. A referência estéreo e as comparações usam a mesma entrada. Os efeitos do Estúdio ficam suspensos durante a comparação e voltam ao sair do capítulo. A troca usa uma transição de 25 ms. O gráfico continua mostrando a entrada para permitir comparação. A captura externa fica fora dos alto-falantes. [Referência de soma e diferença dos canais](https://hermandong.com/teaching/pat204_504_fall2024/lecture21_recording_panning_balancing.pdf#page=9).

## Por que a régua de frequência começa em oitavas?

No **Espectro**, toque em **Três Lás** para alternar entre as réguas. Pause a música para acompanhar o mesmo pico. A troca move as frequências na tela e preserva o áudio e a energia medida. Os três Lás são referências para comparar distâncias. A régua de exemplo amplia só o trecho de 110 a 440 Hz.

| Salto entre Lás | Frequência adicionada | Razão | Distância musical |
|---|---:|---:|---|
| 110 → 220 Hz | 110 Hz | ×2 | 1 oitava |
| 220 → 440 Hz | 220 Hz | ×2 | 1 oitava |

**Oitavas** distribui de 32 a 16.384 Hz em nove espaços iguais. A posição é proporcional a log₂(f / 32). Cada dobra anda uma casa, o que facilita comparar [intervalos musicais](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C3/C3S1_SpecLogFreq-Chromagram.html). **Linear** distribui a mesma região por diferença em hertz. O segundo salto ocupa o dobro da largura do primeiro. Isso dá mais espaço aos agudos e comprime os graves. **Graves** amplia as primeiras quatro oitavas até 512 Hz. Nenhuma dessas réguas acrescenta resolução à análise.

## Tempo de análise em Estatísticas

Escolha **5 s** ou **30 s** para acompanhar os últimos segundos. **Analisado** indica quanto áudio já entrou na coluna verde. Quando a barra enche, cada novo bloco substitui o mais antigo.

**Acumulado** vai do início da faixa até a posição atual. Ao vivo, **Histórico** usa o trecho contínuo disponível em resolução integral. Uma interrupção na captura ou a compactação de dados antigos pode encurtá-lo.

## Como ler as explicações

[Entrar com a fonte atual](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337). Na abertura sem áudio local, confira o nome do exemplo no cabeçalho. A frase sob o desenho acompanha a seleção. A seta ↗ abre a medida relacionada em Estatísticas. Selecione a aba anterior para retomar a cena. A página mantém a medida selecionada enquanto a faixa toca.

Em **Estéreo**, cada alto-falante ao lado da cabeça acompanha a cor e a intensidade do canal ouvido. O ponto entre E e D mostra o balanço de potência dos canais. A posição usa (D² − E²)/(D² + E²), com os quadrados integrados ao longo de cada janela. O rastro guarda cerca de um segundo. O ponto não estima a posição física de um instrumento. Experimente comparar com a faixa em cobre. Um som que vai da esquerda para a direita pode ter a mesma proporção de diferença nos dois extremos.

**Estatísticas → Diferença** mostra a fração da potência que se perde ao calcular a média dos canais. A linha pontilhada usa todo o intervalo medido. A curva contínua usa janelas curtas, de aproximadamente 250 ms, renovadas a cada 50 ms nos limites dos blocos de áudio. O ponto luminoso mostra o maior valor local. Um pico durante um som fraco pode representar uma fração grande de uma potência pequena. **Soma mono** acompanha a fração que permanece. **Correlação** marca o mínimo local e permite distinguir uma inversão breve de uma tendência persistente. Veja a [referência de correlação do iZotope Insight](https://help.izotope.com/docs/izotope-insight-help.pdf#page=31).

A Reprise descreve o efeito mensurável e mostra hipóteses de escuta. A distribuição de fontes, reflexões e atrasos entre os canais pode alterar a impressão de espaço. Esses mesmos indícios admitem várias causas. [Exemplos de panorama, atraso e reverberação](https://izotope.com/community/blog/6-tips-for-widening-the-stereo-image-of-a-mix).

Os critérios abaixo orientam apenas a escolha das legendas. Foram definidos para esta interface e não são limites universais de qualidade de uma mixagem.

- Uma troca de lado exige pelo menos 12 janelas úteis e pelo menos quatro em cada direção com potência aproximadamente duas vezes maior em um canal.
- Uma variação destacada na diferença requer pelo menos 12 janelas úteis e uma distância de 15 pontos percentuais ou mais entre os percentis 10 e 90 da fração de Side.
- Trechos abaixo de −80 dBFS ou mais de 40 dB abaixo da potência média do trecho ficam em branco. A ausência de um canal impede o cálculo da correlação.
- A curva acompanha o sinal. A frase espera um padrão persistir por 440 ms e permanece pelo menos 2,1 s durante reprodução contínua. Trocar de leitura ou avançar a reprodução reinicia a seleção. Com movimento reduzido, o desenho entra diretamente e o rastro do balanço fica oculto.

## Três experiências de escuta

1. **Onde está o peso da batida?** Em Espectro, selecione Bumbo e alterne entre Oitavas, Linear e Graves. Procure o ataque em Ritmo. Volte ao Estúdio e corte a banda de 64 Hz. Compare com **Ouvir original**. Um baixo na mesma região também muda. As [referências para bateria](https://izotope.com/community/blog/how-to-eq-drums) e [presença da voz](https://izotope.com/community/blog/how-to-eq-vocals) são pistas de escuta. Os limites em cobre são escolhas didáticas da Reprise.
2. **Qual alto-falante toca cada faixa?** Em Ritmo, passe sobre os três alto-falantes. O subwoofer reforça os graves profundos e o tweeter reproduz os agudos. Um falante comum de banda larga dá conta dos médios e de boa parte das outras faixas, com menos força nos extremos. As divisões do gráfico são ilustrativas. Os cortes variam conforme o [projeto da caixa de som](https://blog.teufelaudio.com/good-things-come-threes-loudspeaker-driver-configurations-explained/).
3. **Por que o estádio soa mais distante?** No Estúdio, compare Seco, Arena e Estádio em um trecho com pausas. A saída em cobre pode continuar depois de a entrada verde cair. A área entre as curvas destaca essa diferença. Os tempos são parâmetros sintéticos. A curva mostra o sinal medido.

## Qualidade digital

O mapa compara exemplos em dois eixos. A amostragem conta as leituras por segundo de cada canal. A resolução em bits determina quantos níveis de amplitude um PCM inteiro pode registrar. Passe o ponteiro por um ponto ou nome para ouvir uma prévia, clique ou toque para manter a escolha. O player limita a taxa efetivamente reproduzida. Uma fonte que já perdeu detalhes não os recupera.

O [CD de áudio](https://www.loc.gov/preservation/digital/formats/fdd/fdd000011.shtml) usa PCM estéreo de 44,1 kHz e 16 bits. Para DVD, usamos um exemplo de 48 kHz e 16 bits. Fita e som ao vivo não têm amostragem ou resolução digital próprias. O mapa mostra exemplos de digitalização, com banda limitada na fita e uma gravação de 48 kHz e 24 bits no show.

Em MP3 e streaming, as coordenadas são **simulações de escuta em PCM**. O filtro aproxima a perda de agudos e não reproduz artefatos de codecs específicos. A taxa de dados é independente dessas coordenadas. O tamanho estimado de três minutos usa 128 kb/s no exemplo MP3 e [96, 160 ou 320 kb/s no streaming](https://support.spotify.com/us/article/audio-quality/). Multiplique a taxa em bits/s por 180 e divida por 8 milhões para obter MB decimais. No PCM estéreo, a taxa em bits/s é a amostragem multiplicada pela resolução e por dois.

| Pulso | Medição |
|---|---|
| Arquivo local | FLAC, 44.100 amostras/s por canal, 24 bits, dois canais |
| Taxa média do arquivo | 14.497.327 bytes × 8 ÷ (3.360.000 quadros ÷ 44.100 Hz) ≈ 1.522.219 bps, incluindo o cabeçalho |
| Análise | 48.000 amostras/s por canal depois da [decodificação para a taxa do contexto](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData) |
| Player | Taxa do grafo de áudio do navegador. O sistema e a interface de áudio podem fazer outra conversão depois da saída |
| Teste a 24 kHz e 16 bits | 24.000 × 16 × 2 = 768.000 bps de PCM equivalente |
| Teste a 8 kHz e 8 bits | 8.000 × 8 × 2 = 128.000 bps de PCM equivalente |

**kHz** conta milhares de amostras por segundo por canal. A régua de 1 ms mostra a densidade nominal de amostras. Com 48 kHz há 48 amostras por milissegundo e o limite de Nyquist fica em 24 kHz. Com 24 kHz, são 24 amostras e o limite cai para 12 kHz. Se a fonte já tem largura de banda menor, aumentar a taxa não recupera detalhes. [Amostragem e representação do áudio](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_concepts)

**bits** controla os níveis disponíveis para representar cada amostra. Para ouvir a diferença, mantenha a taxa do player e alterne entre 16 e 8 bits. Observe o ruído particularmente nos trechos fracos. A quantização inteira usa arredondamento, saturação nos extremos e nenhum dither. **Float 32** deixa o processamento em ponto flutuante. **bps** é a quantidade de bits por segundo. O painel calcula um equivalente PCM estéreo a partir dos controles. O arquivo permanece intacto e a escuta não emula a compressão de um codec com perdas.

Com a música tocando, mantenha Float32, reduza para 24 kHz e depois para 8 kHz. Observe as marcas de amostragem e compare com **Ouvir original**. O desenho da escada é esquemático. A quantidade real de níveis de PCM inteiro é 2 elevado ao número de bits.

A redução é feita no AudioWorklet após o solo, o EQ e o ambiente. A Reprise usa interpolação sinc com janela Blackman, tabela de fases, filtragem antes da redução e nova interpolação na taxa de saída. A [filtragem polifásica](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.resample_poly.html) reduz o rebatimento de frequências. Há um pequeno atraso de filtragem. A comparação original contorna todos os efeitos e retorna ao fluxo original após a rampa de transição. A rota de captura externa continua sem retorno.

Os cabeçalhos FLAC e WAV fornecem os parâmetros de origem quando disponíveis. Para outros arquivos decodificáveis, o tamanho e a duração permitem estimar a taxa média, sem presumir a profundidade de bits original. Microfone, transmissões ou entradas sem arquivo podem ficar sem esses metadados.

## Estéreo e relógio

**Intensidade** mostra cinco segundos de nível RMS e **Frequência** reúne os últimos 250 ms. A esquerda cresce acima da régua, a direita abaixo. O deslocamento da marca de cobre aponta para o lado mais forte. A espessura cresce com a participação da diferença (E − D)/2. Canais de mesma intensidade e fases opostas podem manter a marca no centro e produzir uma diferença forte. Passe sobre o centro para ouvi-la ou use Mono para comparar com (E + D)/2.

Somamos ou subtraímos os coeficientes complexos das FFTs de 4.096 amostras antes de calcular a potência. Assim, canais idênticos silenciam Diff e canais opostos silenciam a soma mono. Cada barra reúne a potência dos componentes em uma faixa de frequência. Onde a resolução da FFT é menor que a da régua, juntamos faixas vazias a uma vizinha. Cada componente entra uma vez. A média usa até 250 ms, ponderando os blocos pelo tempo dentro da janela. A barra de porcentagem mono usa até cinco segundos de sinal no tempo.

O mostrador de BPM usa a análise de ritmo compartilhada. A confiança é uma pontuação de regularidade, sem calibração probabilística. Uma estimativa estável acima de 40% de confiança fixa o valor central. A leitura variável aparece em cobre abaixo do valor central quando se afasta pelo menos 0,65 BPM. O traço sob a nova leitura acompanha sua persistência. Depois de dois a três segundos de estabilidade, o número central é atualizado no próprio lugar. Sinais fracos ou silêncio interrompem a candidatura e preservam o último valor fixado. Enquanto a primeira estimativa se forma, o centro exibe **Analisando…**. O círculo aparece gradualmente e pulsa de acordo com a fase da batida.

O indicador compara estimativas dos últimos três segundos com as dos seis segundos anteriores. Para indicar aceleração, desaceleração ou estabilidade, o detector exige pelo menos três medições confiáveis em cada período. Até lá, a tendência é incerta.

No espectrograma de cinco segundos, o tempo avança para a direita e a frequência cresce de baixo para cima. A intensidade da cor representa a potência das bandas do áudio original. Cada linha vertical clara marca uma batida estimada pelo mesmo relógio que anima o círculo. O espaçamento diminui quando o pulso acelera. As marcas anteriores preservam a posição original quando o BPM muda. Ao pular na faixa, a marcação recomeça.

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

Em estéreo, a barra verde representa a fração retida e a parte em cobre representa a diferença. Os traços de intensidade mostram o RMS por canal de −66 a 0 dBFS. A correlação e a retenção usam os canais fornecidos pelo navegador. Uma fonte mono não fornece evidência sobre largura estéreo.

## O que os desenhos medem

- **Espectro** reúne até 64 fatias de 78,125 ms, com o presente à frente. A altura é uma representação suavizada da potência por banda. O topo é −6 dBFS. O piso de −78 dBFS revela sons fracos e comprime diferenças visuais entre picos. O de −48 dBFS amplia essas diferenças e esconde o que está abaixo. Oitavas distribui igualmente razões de frequência, Linear distribui igualmente hertz, Graves recorta 32–512 Hz. Ampliar a figura preserva a resolução original da FFT.
- **Referências** usam os centros das frequências discretas antes do agrupamento visual. Bumbo abrange 48–112 Hz, caixa 144–320 Hz, presença vocal 1.000–4.100 Hz e brilho 5.500–12.200 Hz. Os intervalos incluem o limite inferior e excluem o superior. As porcentagens espectrais têm como denominador a potência de 32 a 16.384 Hz, limitada por Nyquist. O espalhamento da janela pode levar potência para bandas vizinhas.
- **Ritmo** mostra três envelopes entre −72 e 0 dBFS. O detector usa fluxo espectral positivo com compressão logarítmica, Hann de 1.024 amostras com 50% de sobreposição, máximo local e limiar adaptativo. Os riscos são estimativas nos centros dos blocos. **BPM** usa o relógio compartilhado de `rhythm-analysis.js`. A busca de periodicidade usa até 6,5 s, com suavização temporal. Atualizamos o BPM com confiança acima de 0,4 e usamos a fase desse mesmo relógio para animar o círculo. A confiança é uma pontuação interna. [Rastreamento de pulsos](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C6/C6S3_BeatTracking.html) e detecção de ataques respondem a perguntas diferentes. O tempo pode ser interpretado em dobro ou pela metade.
- **Estúdio** usa prateleiras em 32 Hz e 16 kHz e oito filtros de pico em 64, 125, 250, 500, 1.000, 2.000, 4.000 e 8.000 Hz, de −12 a +12 dB. A compensação atenua o maior reforço estimado pela [resposta combinada](https://developer.mozilla.org/en-US/docs/Web/API/BiquadFilterNode/getFrequencyResponse) em 256 pontos. Ela não iguala a sonoridade nem garante ausência de picos. Os medidores usam FFT Blackman de 4.096 amostras, potência média de dois canais e a mesma escala visual. Cada curva é medida no grafo local. Ganho geral e alto-falantes ficam depois da medição.

Em **Estúdio**, Neutro, Rock, Bass, Pop, Voz e Jazz aplicam curvas de referência. Os pontos se movem até os ganhos indicados em dB. Arraste-os verticalmente no gráfico para mudar a curva. O eixo de ±12 dB vale para os ganhos do EQ. Os traços de entrada e saída mostram o espectro medido de −72 a 0 dBFS. A área colorida separa as duas curvas. A diferença em dB na banda selecionada inclui a compensação de ganho e os efeitos ativos. Eco adiciona três cópias a 260, 520 e 780 ms com ganhos de 38%, 20% e 10%. Passa-baixas aplica um filtro de segunda ordem a 1,8 kHz após o eco. Abafado reduz os agudos a partir de 650 Hz. Telefone combina um passa-altas em 350 Hz e um passa-baixas em 3,4 kHz. Os efeitos podem ser combinados entre si e com o ambiente.

Os ambientes usam [convolução](https://developer.mozilla.org/en-US/docs/Web/API/ConvolverNode) com reflexões e ruído estéreo de decaimento exponencial, seguida de passa-baixas no retorno. A duração é a da cauda gerada. Uma sala real requer medição própria. Na via processada, uma curva suave a partir de 0,94 FS atenua picos próximos ao limite digital. Pode acrescentar harmônicos aos trechos fortes. O original e as comparações de canais permanecem fora dessa curva. A proteção de amostras não é uma medição de pico verdadeiro.

| Ambiente | Pré-atraso | Cauda | Corte no retorno | Ganho do retorno |
|---|---:|---:|---:|---:|
| Sala | 12 ms | 0,65 s | 7.600 Hz | 24% |
| Arena | 38 ms | 1,90 s | 5.100 Hz | 36% |
| Estádio | 92 ms | 3,10 s | 3.400 Hz | 44% |

## Perfil e limites

Arquivos locais e exemplos de até 12 minutos e 100 MB declarados são decodificados a 48 kHz em um perfil progressivo mono ou estéreo. A prévia usa seu próprio relógio. Na abertura sintética, o exemplo identificado usa o arquivo local de demonstração. Nas demais fontes, a Reprise usa PCM contínuo quando disponível. Lacunas interrompem a janela. Nenhum microfone ou captura externa é monitorado nos alto-falantes.

`RepriseProfile.anatomy(profile, RepriseProfile.observedTime(profile, tempo), 5)` retorna as medidas recentes. `RepriseProfile.statistics(profile.rows)` resume um arquivo completo. `profile.query(início, fim, quantidade)` fornece agregados para outros visuais. A FFT Hann de 4.096 amostras avança 1.024 por vez. A janela centrada e a confirmação de ataques exigem recuo de 2.560 amostras, 53,33 ms a 48 kHz. O PCM ao vivo já tem esse recuo, além do transporte e de lotes de três blocos. Essa conta não mede latência acústica.

Com o palco em foco, use ↑ ↓ e Enter para percorrer ações, ← → para mudar de leitura ou ajustar o ganho selecionado no Estúdio e Esc para voltar. Uma seleção nova de fonte encerra a escuta anterior. As verificações automatizadas ficam em `tests/reprise-profile.test.cjs`, `tests/reprise-format.test.cjs`, `tests/reprise-sample-browser.cjs`, `tests/reprise-audio-browser.cjs` e `tests/reprise-browser.cjs`.


Em **?**, as setas percorrem as explicações e Enter abre o termo relacionado. A lista de botões acessíveis acompanha o modo atual. As verificações de ajuda, seleção de crista, escuta e integração ficam em `tests/reprise-guide.cjs`, `tests/reprise-pick.test.cjs`, `tests/reprise-bands-browser.cjs` e `tests/reprise-analytics-browser.cjs`.
