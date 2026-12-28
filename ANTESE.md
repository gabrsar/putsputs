# Antese · Anatomia do som

Abra [Rhythm com Pulso](http://localhost:7777/?preset=antese&antese-model=0&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto) com o servidor de desenvolvimento ativo. Siga a banda entre as duas marcas de seleção. Durante os 1,65 s em que a flor se abre ou se fecha, cada célula continua recebendo as medições do áudio. Para examinar uma distribuição fixa, use `P`. Depois, no espectrograma, procure quando os níveis mais frequentes aconteceram.

**Uma pista em Pulso.** Na banda de 707,1 a 784,6 Hz, observe a região acima da linha vermelha de −35 dB. De 9 a 10 s, nenhuma das 94 janelas a alcança. No segundo seguinte, quatro de 94 chegam lá, com máximo de −31,75 dB em 10,976 s. Na flor, veja o marfim avançar para fora. Na coluna aberta, procure o depósito acima da linha. Em Varredura, ele aparece como um breve clarão entre as mesmas bordas. A contagem é do arquivo `pulso-v11.flac` decodificado a 48 kHz, começando na amostra zero. A grade de uma captura iniciada depois pode deslocar esse instante.

## Como investigar

- Passe o ponteiro para ver a medida e uma pista de interpretação. Ao sair, reaparece a seleção anterior. Clique ou toque para fixar e arraste para ajustar. Em Antese e Persistência, escolha o registro e o nível no próprio gráfico ou use o histograma lateral. As teclas `,` e `.` mudam a classe de nível ou de altura. Com o foco no instrumento, use `[` e `]` para mudar de banda. Toque em uma barra do histograma lateral para conferir o intervalo e a fração. Outro toque na mesma barra volta à classe mais frequente.
- `P` congela a leitura enquanto a análise continua. Use `P` novamente para voltar ao presente. `U` mostra o método. `Y` fixa ou libera a cena em Rhythm. Na tela, use os rótulos de congelamento, método e Rhythm. A pausa do player detém a reprodução. Durante a pausa é possível mudar a vista, a banda e o idioma sem avançar o relógio.
- Em Pontos e Balanço, toque no gráfico para fixar um centro de janela em `t₁`. A mira acompanha a observação até ela sair da memória. Repita o toque para liberá-la. O tempo `t` do rodapé continua indicando o centro mais recente da leitura. Nas fitas, o eixo horizontal é relativo à borda direita. Em Recorrência, toque no cruzamento de dois tempos para ler o cosseno e os perfis.
- A memória aceita de 16 a 64 s. Aumentá-la deixa espaço para observações futuras. Os filtros também ajustam o limiar de atividade, o halo e a referência das voltas. O halo atua depois da medição.
- Para comparar as vistas **no mesmo instante**, congele e use o seletor do próprio instrumento. Abrir outro link inicia uma sessão nova.

O foco inicial usa 48 janelas a partir da primeira com potência total acima de −90 dB. A escolha pondera diversidade de níveis, ocupação abaixo do piso, proximidade de 750 Hz, potência média e vitórias do pico. A escolha manual de frequência prevalece, inclusive quando se troca a fonte. A troca elimina as medições do trecho anterior.

Em Rhythm, a flor, as colunas e a Varredura têm pelo menos 8 s de leitura cada. Voltas tem 16 s, Recorrência tem 11 s e as demais têm 7 s. A contagem usa novos centros com sinal acima de −90 dB e desconta a dobra, a pausa e o congelamento. Passado o mínimo, o instrumento usa ataques e pulsos confiáveis da análise rítmica compartilhada, com até 2,5 s de espera adicional. O modo de movimento reduzido elimina a dobra, a ampliação animada e a deformação das células.

| Vista com Pulso e semente 1337 | Leitura |
| --- | --- |
| [Rhythm](http://localhost:7777/?preset=antese&antese-model=0&track=pulso-v11&preset-seed=1337) | Segue o sinal e abre com a flor, a distribuição cartesiana e o espectrograma. |
| [Antese](http://localhost:7777/?preset=antese&antese-model=1&track=pulso-v11&preset-seed=1337) | Cada raio é uma banda de frequência. A distância ao centro representa uma classe de nível. Os pontos acompanham a última janela. |
| [Persistência](http://localhost:7777/?preset=antese&antese-model=2&track=pulso-v11&preset-seed=1337) | As mesmas contagens, agora em colunas. Cada banda com dados soma 100%. |
| [Varredura](http://localhost:7777/?preset=antese&antese-model=3&track=pulso-v11&preset-seed=1337) | Tempo × frequência. A cor indica nível e as barras mostram o espectro atual. Os pontos ligam até dois máximos locais do histograma à régua de cor. |
| [Pontos](http://localhost:7777/?preset=antese&antese-model=4&track=pulso-v11&preset-seed=1337) | Máximos locais antes do agrupamento em bandas. A lista prioriza o pico tocado e a banda selecionada. Um ponto pode representar diversos máximos na mesma linha do desenho. |
| [Predomínio](http://localhost:7777/?preset=antese&antese-model=5&track=pulso-v11&preset-seed=1337) | Cada janela ativa vota na frequência do bin mais forte. As 40 classes têm a mesma largura em log₂ Hz. Empates favorecem o menor bin. |
| [Carta estelar](http://localhost:7777/?preset=antese&antese-model=6&track=pulso-v11&preset-seed=1337) | A malha conta janelas por centroide de potência e nível total. O anel assinala a observação atual. |
| [Voltas](http://localhost:7777/?preset=antese&antese-model=7&track=pulso-v11&preset-seed=1337) | Quatro segundos por volta ou quatro pulsos estimados. O modo por pulsos usa intervalos concluídos, com retorno a segundos quando perde a referência. |
| [Recorrência](http://localhost:7777/?preset=antese&antese-model=8&track=pulso-v11&preset-seed=1337) | Compare dois instantes tocando uma célula. Os perfis com norma unitária se comparam pelo cosseno, em blocos de 100 ms. |
| [Estatísticas da sessão](http://localhost:7777/?preset=antese&antese-model=9&track=pulso-v11&preset-seed=1337) | Compare dinâmica, predomínio estéreo, energia, ataques e pulsos em todo o PCM analisado. |
| [Balanço de potência](http://localhost:7777/?preset=antese&antese-model=10&track=pulso-v11&preset-seed=1337) | Cada coluna divide a soma de potências por faixa pela soma total do intervalo. A tabela compara a potência de uma janela com a energia do trecho. A curva inferior é o nível total. |
| [Relatório 95](http://localhost:7777/?preset=antese&antese-model=11&track=pulso-v11&preset-seed=1337) | A pizza da planilha mostra as parcelas de energia digital do período observado. Aparece ocasionalmente no ciclo automático. |
| [Grade de pulsos](http://localhost:7777/?preset=antese&antese-model=12&track=pulso-v11&preset-seed=1337) | Compare os pulsos estimados e a curva de nível para escolher uma entrada. |
| [Cromagrama](http://localhost:7777/?preset=antese&antese-model=13&track=pulso-v11&preset-seed=1337) | Compare a presença de cada classe de altura no tempo e sua participação no trecho. |
| [Sustentação](http://localhost:7777/?preset=antese&antese-model=14&track=pulso-v11&preset-seed=1337) | Escolha uma banda e compare o tempo ativo com a maior sequência acima do limiar. |
| [FFT aberta](http://localhost:7777/?preset=antese&antese-model=15&track=pulso-v11&preset-seed=1337) | Escolha um bin, veja a componente senoidal normalizada e compare os máximos por grupo. |

## Três experiências de escuta

### 12 · Grade de pulsos

Abra a [grade em Paper Night](http://localhost:7777/?preset=antese&antese-model=12&antese-palette=2&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto). Compare as entradas da curva de nível com as marcas de pulso. Se a curva crescer entre duas linhas, você encontrou um acento que merece uma escuta antes de alinhar a outra faixa. Uma queda no nível pode ajudar a escolher o ponto da transição. A leitura segue a ideia da [grade de DJ do Serato](https://support.serato.com/hc/en-us/articles/202856014-Beatgrids-in-Serato-DJ-Pro). Posição no tempo e intensidade são dimensões separadas, como nas [ferramentas de groove do Live](https://www.ableton.com/en/live-manual/12/using-grooves/).

A curva usa a potência das bandas analisadas. Cada linha vertical é um cruzamento estimado de fase entre dois centros medidos. O Antese exige confiança de fase acima de 0,52, confiança rítmica acima de 0,45 e avanço do relógio do áudio. Descarta cruzamentos duplicados muito próximos. Não preenche barras a partir de um BPM fixo. A contagem do trecho usa a memória disponível. A cumulativa começa com a conexão à fonte e reinicia com uma busca, troca de fonte ou de taxa.

Na parte inferior, a altura de um ponto mostra o intervalo entre dois pulsos em milissegundos. Uma falha de cobertura, pausa ou perda de confiança interrompe o cálculo. Os intervalos aceitos precisam superar 0,55 período estimado e podem chegar a 1,6 período. A linha tracejada marca a mediana. O visor calcula BPM como 60.000 dividido por essa mediana. A variação é a mediana dos desvios absolutos em relação à mediana e exige ao menos dois intervalos. Mínimo e máximo usam a mesma seleção. Por exemplo, 480, 500 e 520 ms dão 120 BPM e 20 ms de variação.

O estimador pode demorar para estabilizar ou seguir metade ou o dobro do pulso percebido. Uma linha marca a fase do analisador com a resolução do fluxo de áudio e da atualização visual. Ela não estabelece o primeiro tempo do compasso. A variação inclui incerteza do estimador e não mede diretamente a precisão de quem tocou. O sinal sintético da galeria não fornece uma referência rítmica válida.

### 13 · Cromagrama

Abra o [cromagrama em Scientific Article](http://localhost:7777/?preset=antese&antese-model=13&antese-palette=4&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto). Arraste pelas doze linhas. Procure uma classe que persista enquanto o arranjo muda de registro. Congele com H, mude para Pontos e procure quais parciais contribuem para aquela classe. Você pode ouvir uma mudança de timbre enquanto a altura fundamental se mantém. Essa leitura se apoia no [cromagrama descrito no FMP](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C3/C3S1_SpecLogFreq-Chromagram.html).

Para cada bin com centro de frequência f, o número de semitons é o inteiro mais próximo de `69 + 12 log₂(f/440)`. O resto da divisão por 12 identifica a classe, de C = 0 a B = 11. As oitavas equivalentes contribuem para a mesma linha. O cálculo usa o domínio de `max(260, Δf / (2^(1/12) − 1))` Hz até 4.186 Hz exclusivos, limitado por Nyquist. O piso evita separar classes quando há menos de um passo da FFT entre dois centros de semitom. Ainda existe espalhamento da janela de Hann. Essa escolha exclui fundamentais graves e pode realçar os harmônicos delas.

Em cada coluna, somam-se as potências lineares admitidas por classe e divide-se cada soma pelo total admitido. A cor usa a raiz quadrada dessa fração, com a mesma transformação nas marcas da legenda. Colunas sem potência ficam vazias. As barras laterais usam escala linear de 0 a 100% e as somas do trecho inteiro. Um segundo mais intenso pesa mais nesse resumo. A classe escolhida mostra a parcela agregada, e o ponteiro revela a parcela e os tempos da coluna local. Percussão, harmônicos e desvios de afinação interferem. A imagem por si só não determina acorde ou tonalidade.

### 14 · Sustentação

Abra [Sustentação em Paper Day](http://localhost:7777/?preset=antese&antese-model=14&antese-palette=1&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto). Arraste para os graves e compare o desenho com uma banda mais alta. A mesma ocupação pode resultar de uma nota pedal ou de uma sequência de ataques. Confira a maior sequência e o número de trechos, depois mude o limiar espectral para avaliar a estabilidade dessa leitura.

Para cada banda, uma janela válida fica ativa quando o nível em dB re 1 RMS é maior ou igual ao limiar. A cor indica a fração de janelas ativas na coluna de tempo. Dois trechos com 100 saltos ativos a 48 kHz ocupam 1,067 s. Se os 100 forem consecutivos, a maior sequência dura 1,067 s. Se forem dez grupos de dez separados por pausas, dura 0,107 s. A sequência atual termina na última janela medida e fica indisponível em uma lacuna. A ocupação divide o total de saltos ativos pelos saltos válidos. Uma lacuna corta a continuidade e fica fora do denominador.

**Uma passagem em Pulso.** No vídeo de demonstração, avance até 16,9 s. O centro mais recente está em 36,96 s da faixa. Nas 1.500 janelas até esse instante, a banda de 74,4 a 100,7 Hz alcança o limiar de −35 dB em 989 saltos. Isso dá 10,549 s de atividade, ou 65,9% do tempo observado. Os 39 trechos têm no máximo 2,123 s cada. Compare a continuidade com a faixa imediatamente abaixo. O contraste é uma pista sobre a articulação dos graves.

O resultado depende do limiar, da banda, da sobreposição das janelas e da memória. Uma sequência que atravessa a borda do trecho fica truncada. As durações estimam atividade no registro. A FFT mistura instrumentos e a largura de 85,33 ms a 48 kHz limita a localização de ataques e finais. Os milissegundos no visor mostram a aritmética dos saltos.

## 15 · FFT aberta

[Abra o espectro em Legacy Software](http://localhost:7777/?preset=antese&antese-model=15&antese-palette=5&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto). Experimente congelar com P e escolher uma região à direita. A linha superior mostra a potência de cada bin em dB re 1² com eixo logarítmico de frequência. Onde vários centros ocupam a mesma coluna de pixels, fica o maior valor. A lente separa 17 bins na escala de −90 a 0 dB. Arraste na lente ou use `[` e `]` para dar passos de um bin. O destaque acompanha a seleção.

A frequência central é `k × fs / 4096`. A nota e o desvio em cents referem-se a esse centro, na afinação temperada com Lá4 = 440 Hz. A identificação de uma nota tocada exigiria evidências adicionais. As componentes vêm da transformada do sinal após aplicar a janela Hann. Para bins internos, a contribuição em cada amostra n é `A × cos(2πkn/N + φ)`, com `A = 2|X[k]|/N` e `φ = arg X[k]`. Em DC e Nyquist o fator é 1. A é a amplitude de pico da componente janelada, sem compensar o ganho da janela. Um tom pode distribuir potência entre vários bins.

A curva exibe dois períodos com pico normalizado em um e fase relativa ao início da janela. A duração em ms aparece na legenda. As miniaturas também usam dois períodos cada, portanto suas larguras representam durações diferentes. Os números A e φ descrevem a componente selecionada. Para comparar níveis, use as potências. Os componentes complexos ficam guardados apenas para a última janela e o instantâneo congelado.

### Sete grupos de frequência

| Grupo | Intervalo em Hz |
| --- | ---: |
| Subgraves | 20–60 |
| Graves | 60–250 |
| Médios graves | 250–500 |
| Médios | 500–2.000 |
| Médios agudos | 2.000–4.000 |
| Presença | 4.000–6.000 |
| Brilho e ar | 6.000–20.000 |

Os nomes são uma convenção de leitura do instrumento. A fronteira pertence à faixa superior, com inclusão da última borda e corte em Nyquist. Na vista FFT aberta, cada linha escolhe o bin com maior potência no grupo. Nas vistas com bandas logarítmicas mais largas, o nome acompanha o centro geométrico e os limites impressos descrevem a banda medida. Balanço e Relatório 95 preservam três divisões mais amplas em 20, 250, 2.000 e 20.000 Hz.

### Ataques e pulsos

Os triângulos na Grade de pulsos são ataques estimados. Uma segunda FFT do PCM mono usa Hann de 1.024 amostras e passo de 256. Com 48 kHz, isso fornece 21,33 ms por janela, 5,33 ms por passo e espaçamento de 46,875 Hz. Ela localiza mudanças rápidas com menor resolução nos graves. Um grave pode espalhar seu ataque por grupos vizinhos. L e R em oposição de fase podem cancelar na mistura mono.

A medida adapta o [fluxo espectral positivo](https://essentia.upf.edu/reference/streaming_Flux.html). Para cada bin, o detector retém o crescimento de magnitude acima do máximo dos últimos 40 ms, arredondados para cima em passos de FFT. A norma L² desses crescimentos é comparada com o maior de três valores, 0,001, 5% da raiz da potência anterior e média móvel exponencial mais dois desvios padrão, com constante de 200 ms. A potência total deve se manter ou subir. Um máximo local é confirmado no passo seguinte e registrado no centro da janela. O intervalo mínimo é de 60 ms. A região de maior soma dos quadrados dos crescimentos recebe um voto. A formação da referência inicial e as interrupções deixam um trecho sem detecção.

Essa estimativa pode incluir mudanças de timbre e juntar ataques próximos. A contagem de pulsos usa o rastreador de ritmo compartilhado e possui outro significado.

## 09 · Estatísticas da sessão

[Abra o painel](http://localhost:7777/?preset=antese&antese-model=9&antese-palette=5&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto) ou use **Σ Estatísticas** no rodapé de outra vista. Passe o mouse ou toque em uma linha para consultar a definição. Em **Grupos de frequência**, compare as parcelas de energia mono e o número de ataques. A barra de energia vai de zero a 100%. A barra de ataques vai de zero à maior contagem entre grupos.

- A sessão começa ao abrir o Antese. Cada amostra válida conta uma vez, incluindo o silêncio. Pausas e lacunas ficam de fora. Repetições e trocas de faixa somam o tempo efetivamente examinado. O teste sintético tem sessão separada. Ao sair do visual ou recarregar a página, o acumulado se encerra.
- O tempo estéreo exige L e R disponíveis. Em blocos completos de 50 ms, uma diferença de RMS superior a 1 dB dá predomínio ao canal de maior nível. O equilíbrio inclui silêncio bilateral. As parcelas de energia ponderam os quadrados das amostras pela duração. Com energia estéreo nula, as parcelas ficam indefinidas.
- O pico digital usa o maior módulo entre as amostras de todos os canais disponíveis. O RMS usa a potência média dos canais integrada no tempo. O fator de crista expressa a razão pico/RMS em dB. Picos de nível são excursões que atingem −6 dBFS, com rearme abaixo de −12 dBFS. Uma onda periódica pode gerar muitas excursões. As ocorrências de picos espectrais somam os máximos proeminentes de cada janela, incluindo repetições.
- **Zerar** exige um segundo toque em até cinco segundos. O gráfico móvel, a seleção e a música são preservados. **Exportar .xls** baixa uma planilha Excel 97–2003 com números, unidades e métodos no idioma ativo. O arquivo inclui os sete grupos mesmo quando a tabela de dinâmica está aberta. Uma célula vazia representa uma medida indisponível. O nível do silêncio digital em dB é indicado por −∞.

## Esquemas de cores

Use **Esquema de cores** junto ao seletor de vista. Em telas estreitas, abra os ajustes. Ícaro + VFD mantém o halo. Paper Day usa papel quente e tinta escura. Paper Night tem fundo de carvão. P&B distingue as séries de potência com texturas. Scientific Article traz fundo claro e uma escala azul. Legacy Software veste as 15 vistas e o modo Rhythm com uma janela de planilha, barra de título azul-marinho, painéis em relevo e dicas amarelas. A troca conserva os valores, a janela, a seleção e a leitura congelada. O parâmetro `antese-palette` aceita os índices de 0 a 5. Legacy Software usa apresentação a até 30 fps, resolução próxima a 1024 × 768 com escala inteira e tipografia rasterizada em um bit. O navegador procura MS Sans Serif, Microsoft Sans Serif e Arial nessa ordem. Os links sem esse parâmetro abrem no VFD. As escalas seguem a respectiva transformação em todas as paletas.

[Abrir Rhythm em Legacy Software](http://localhost:7777/?preset=antese&antese-model=0&antese-palette=5&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto) · [Abrir Balanço de potência em Legacy Software](http://localhost:7777/?preset=antese&antese-model=10&antese-palette=5&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto)

[Comic Sans em Rhythm](http://localhost:7777/?preset=antese&antese-model=0&antese-palette=5&antese-comic=1&track=pulso-v11&preset-seed=1337&visual-speed=1&visual-brightness=1&render-quality=auto) é um efeito independente. Combine-o com qualquer paleta para trocar a tipografia dos 15 gráficos, das dicas, do método e dos seletores do Antese. Usa Comic Sans MS quando instalada. Em outros aparelhos, o projeto oferece [Comic Relief](https://fonts.google.com/specimen/Comic+Relief) em regular e negrito, com a [licença OFL](assets/fonts/comic-relief-OFL.txt). O navegador usa fontes do sistema para caracteres ausentes.

## Idioma

Os textos do instrumento seguem o idioma do PutsPuts. A troca funciona durante a reprodução, com uma leitura congelada e com o player em pausa. A formatação decimal acompanha o idioma. Mesmo em árabe, as escalas e as expressões matemáticas conservam a direção de leitura dos dados.

Para acrescentar inscrições ao gráfico, registre as mensagens em `i18n.js` e use `tr()` no momento do desenho. Guarde apenas a chave original nos estados da fonte e nas leituras congeladas.

## Prova dos 16 segundos

A 48 kHz, uma senoide de 750 Hz com pico 0,1 atravessa todo o trecho e as margens de análise. Outra de 3.000 Hz com pico 0,4 toca apenas em [8, 9) s. As fases iniciais são zero. Os centros das janelas seguem os múltiplos de 512 amostras em [0, 16) s. Cada janela inclui 2.048 amostras antes do centro e mais 2.048 a partir dele. As transições participam de todas as somas.

| Grandeza | Esperado | Medido |
| --- | ---: | ---: |
| Janelas válidas | 1.500 | 1.500 |
| Janelas em que 750 Hz lidera | 1.404 | 1.404 (93,60%) |
| Janelas em que 3.000 Hz lidera | 96 | 96 (6,40%) |
| Agudos na janela de índice 790 (8,4267 s) | 94,1176% | 94,1176% |
| Médios no trecho | ≈ 50% | 50,0030% |
| Agudos no trecho | ≈ 50% | 49,9967% |
| Graves no trecho | ≈ 0% | 0,00026% |

Durante o ataque, a amplitude de 3.000 Hz é quatro vezes a de 750 Hz. Sua potência é 16 vezes maior. Assim, os agudos ocupam 16/17 da potência naquele instante. Somados ao longo de um segundo, acumulam quase a mesma energia que os médios ao longo dos dezesseis. A pequena diferença vem das transições e do janelamento. A tolerância da prova é 0,05 ponto percentual.

| Controle independente | Esperado | Medido |
| --- | ---: | ---: |
| Dobro da amplitude sem saturação | +6,0206 dB | +6,0206 dB |
| Seno de 750 Hz, pico 0,1 até 8 s, classe [−24, −21) dB | 49–51% | 50,00% |
| Mesmo seno, pico 0,01 a partir de 8 s, classe [−45, −42) dB | 49–51% | 49,80% |
| Cosseno entre blocos iguais separados por 4 s | 1 | 1 |
| Mesmas amostras a 30 FPS e 0,25× e a 60 FPS e 2× | Registros idênticos | Idênticos |

O controle de dois níveis soma os bins de 250 Hz a 2 kHz. Nas 1.500 janelas, 750 estão na classe alta, 747 na baixa e três nas transições. A faixa mais estreita da flor, de 707,1 a 784,6 Hz, tem 749, 747 e quatro. A mudança abrupta espalha parte da potência para fora desse intervalo. As classes vazias entre os depósitos permanecem vazias.

## Medida e limites

A entrada ao vivo fornece PCM do Web Audio antes do ganho visual. Os canais L e R ficam disponíveis para as medidas de sessão quando a fonte é estéreo. O espectro usa a mistura mono. Em estéreo, a mistura é (L + R)/2. Canais em oposição de fase podem se cancelar. A prévia silenciosa de uma faixa local usa PCM decodificado a 48 kHz. O catálogo e a demonstração usam um teste sintético identificado. Uma fonte sem PCM acessível fica sinalizada. A captura auxiliar exige um emissor com suporte a PCM na mesma origem.

A FFT usa Hann periódica com N = 4.096 e salto de 512 amostras. A 48 kHz são 85,33 ms por janela, 10,67 ms por salto e 11,71875 Hz entre bins. A 44,1 kHz são 92,88 ms, 11,61 ms e 10,7666 Hz. Esse passo de frequência não garante que dois tons vizinhos possam ser separados. Um tom entre bins pode mudar o vencedor de Predomínio. O detector também pode unir dois picos que se cruzam.

A potência unilateral é `P[k] = c[k] |X[k]|² / (N Σ w²)`, com fator 1 em DC e Nyquist e 2 no interior. Para obter densidade por Hz, divida por `fs/N`. O RMS de uma banda é `√(Σ P[k])`. Seu nível é `10 log₁₀(Σ P[k] / 1²)` em dB relativos a 1 RMS digital. Quando o PCM contém só DC e Nyquist, o cálculo usa a distribuição exata da Hann entre cada extremo e seu vizinho. Isso evita que resíduos numéricos criem um centroide. O instrumento não mede pressão sonora no ambiente.

A hora de uma janela é seu índice central dividido pela taxa efetiva. Na captura, a origem é o primeiro bloco recebido e o primeiro centro fica em 2.048 amostras. Na prévia decodificada, a referência é a posição no arquivo. A prova com margens começa na amostra −2.048 para que o primeiro centro seja zero. A duração indicada ao lado de `N` soma os saltos válidos. Por isso 16,00 s de observações podem terminar em `t = 15,99 s`.

Somam-se potências pelo centro de cada bin em bandas fechadas à esquerda, abertas à direita, incluindo o limite final. O domínio vai de 20 Hz ao menor valor entre 20 kHz e Nyquist. Os cortes de Balanço e Relatório 95 ficam em 250 Hz e 2 kHz. A energia relativa vem da soma de potência linear multiplicada pelo salto em segundos. O centroide é `Σ f[k]P[k] / Σ P[k]` no domínio analisado.

Na flor e em Persistência, a cor representa a fração de janelas em cada classe de 3 dB pela curva fixa `log(1 + 500p) / log(501)`, também aplicada à legenda. As classes abaixo de −90 e a partir de 0 dB entram nas contagens. No espectrograma, quando há mais janelas do que pixels, cada coluna reduzida usa a média das potências lineares válidas em um grupo fixo de amostras. A detecção em Pontos exige pelo menos −75 dB por bin e 9 dB de proeminência em relação ao maior dos dois mínimos encontrados em até três bins por lado.

Na redução temporal, as colunas ficam ancoradas em grupos inteiros de saltos. Uma coluna completa só muda ao perder observações na borda. Em Pontos vence o maior pico detectado na linha do pixel, com preferência pelo centro mais antigo em empate. Em Balanço, a razão das somas preserva o peso dos ataques. A energia integrada considera todas as janelas válidas. No Relatório 95, cada setor usa a fração sem arredondamento. A legenda conserva as parcelas menores que 0,1%. Percentuais arredondados independentemente podem somar 99,9% ou 100,1%.

Janelas sobrepostas descrevem ocupação temporal estimada e não são observações independentes. Silêncio válido participa dos histogramas. Uma janela sem potência não tem centroide nem participação percentual. O visor distingue silêncio digital, potência fora do domínio, nível total abaixo de −90 dB, falha de cobertura e falta de fonte. Uma janela que intercepta amostras ausentes fica de fora. Ao retomar um arquivo pausado, os dados já medidos permanecem e as janelas que cruzariam a interrupção são descartadas. Uma busca, uma troca de fonte ou uma mudança de taxa separa os históricos.

Em Recorrência, os dois tempos indicam o início de blocos de 100 ms. Cada perfil soma potência por banda e é normalizado pela norma euclidiana. Blocos incompletos ou sem potência ficam mascarados. A partir de seis segundos completos, a sugestão compara os dois segundos mais recentes com perfis anteriores em passos de 100 ms, de 1 s até metade da memória, onde há dados. O atraso escolhido fica fixo. Um cosseno próximo de 1 indica semelhança de distribuição espectral, inclusive para dois tons contínuos de níveis diferentes. Voltas usa a fase estimada pelo host quando há confiança e intervalos completos.

## Reprodução dos testes

Na raiz do projeto, execute `node --test tests/antese-*.test.cjs`, `node tests/antese-instrument-browser.cjs` e `node tests/antese-visual-browser.cjs`. Com `./dev.sh` ativo em localhost na porta 7777, execute `node tests/antese-browser.cjs` e `node tests/antese-pcm-browser.cjs`. Os testes de captura usam sinais controlados, inclusive para simular microfone e origem auxiliar. O teste de espectro confere a FFT com uma DFT direta e a conservação da potência por Parseval. O teste do desenho verifica os votos, os setores, o cursor, a redução temporal, a matriz, a deformação e as inversões da flor com 16 s completos.
