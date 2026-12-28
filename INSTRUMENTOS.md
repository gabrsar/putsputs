# Quanto pesa a agulha do PutsPuts?

[Abrir a comparação](http://localhost:7777/instrumentos/#vu) · [Studio](http://localhost:7777/?preset=vfd&vfd-model=studio&vfd-camera=rithym&vfd-route=single) · [Nocturne](http://localhost:7777/?preset=vfd&vfd-model=nocturne&vfd-camera=rithym&vfd-route=single) · [Analog Rhythm](http://localhost:7777/?preset=analog-rhythm)

**Os três mostradores têm inércia. Todos respondem mais depressa que um VU de estúdio clássico.** A diferença mais visível aparece num toque curto. Na bancada, selecione 50 ms e arraste até 100 ms. O sinal já acabou. O Studio ainda chega a quase metade do percurso. A referência histórica percorre pouco mais de um quarto. O Analog Rhythm já fez a curva e está voltando.

Minha sugestão é conservar os movimentos atuais como opção rápida e experimentar a resposta de 300 ms nos dois instrumentos de estúdio. Para preservar os ataques curtos, usaria os LEDs de pico ao lado. A bancada permite julgar essa escolha sem alterar nenhum preset.

## O que foi medido

Degrau de silêncio a 0 VU, mantido por 600 ms e depois cortado. Entrada RMS já detectada, ganho unitário, 60 quadros/s, sem redução de movimento, aparelho já montado. 100% significa chegar à marca 0 VU. Ainda existe espaço até +3. Tempos arredondados ao primeiro quadro que cruza o limite.

| Movimento | 1º quadro | 10% | 50% | 90% | 99% | Máximo e instante | Volta a 1% após corte |
|---|---:|---:|---:|---:|---:|---:|---:|
| Studio e Nocturne | 5,6% | 33 ms | 83 ms | 150 ms | 183 ms | 102,98% aos 267 ms | 267 ms |
| Analog Rhythm | 9,9% | 33 ms | 67 ms | 117 ms | 150 ms | 102,46% aos 183 ms | 150 ms |
| Modelo de referência | 2,2% | 50 ms | 117 ms | 233 ms | 300 ms | 101,25% aos 400 ms | 300 ms |

Ao trocar o degrau por **50 ms**, os máximos foram 49,71% aos 100 ms, 53,62% aos 67 ms e 27,74% aos 100 ms, respectivamente. Os três continuam avançando depois do corte. Essa é uma forma simples de ver a inércia. O resultado descreve o mecanismo isolado. Uma rajada acústica real também passa pelo detector.

O [artigo de Chinn, Gannett e Morris](https://bh.hallikainen.org/uploads/harold/NewStandardVolumeIndicatorAndReferenceLevel.pdf#page=25) prescreve aplicar de repente uma senoide de 1 kHz que estabilize na marca 100, atingir 99 em 0,3 s e ultrapassar o alvo em 1 a 1,5%. **Os 300 ms são tempo de subida.** O ponteiro começa a acelerar assim que a corrente aparece. A volta de 300 ms, o pico de 1,25% e a forma intermediária da curva violeta são escolhas do nosso modelo. Não são três requisitos adicionais extraídos do artigo. A [IEC 60268-17](https://webstore.iec.ch/en/publication/1216) identifica a classe de indicadores eletromecânicos. Consultei o resumo público da IEC. Os valores numéricos acima vêm do artigo e da [folha do LM3916, figs. 20–22](https://media.digikey.com/pdf/Data%20Sheets/Texas%20Instruments%20PDFs/LM3916.pdf#page=14).

## Da corrente até a ponta

Uma bobina em campo magnético recebe torque da corrente. A mola se opõe ao deslocamento, o amortecimento se opõe à velocidade e a distribuição da massa determina o momento de inércia. Uma mesma quantidade de massa pesa muito mais na dinâmica se estiver perto da ponta. No modelo linear, a contribuição de uma massa pontual é m·r². A [aula sobre mecanismos de bobina móvel, seção de movimento](https://www.idc-online.com/technical_references/pdfs/electrical_engineering/Study_of_DC_-_AC_Measuring_Instruments.pdf#page=7) apresenta a equação.

```text
J θ″ + b θ′ + k θ = K i
θ″ = (k/J) (alvo − θ) − (b/J) θ′
```

A posição e a velocidade persistem entre quadros. Com a agulha parada, o erro inicial produz aceleração. Ao ganhar velocidade, o amortecimento cresce e a mola reduz o torque disponível. Há desaceleração antes de atingir a marca. A velocidade remanescente leva o ponteiro um pouco além. Só as razões k/J e b/J estão determinadas no código. Não dá para deduzir quantos gramas tem a agulha.

| Implementação | k/J em s⁻² | b/J em s⁻¹ | Consequência |
|---|---:|---:|---|
| [Studio e Nocturne](vfd-core.js#L521) | 400 ou 196 | 30,4 ou 21,28 | Troca assim que o alvo fica abaixo da posição, inclusive durante a ultrapassagem. Batentes em 0 e 1 anulam a velocidade. |
| VFD reduzido | 100 | 20 | Amortecimento crítico. No corte aos 600 ms ainda está em 98,16%. |
| [Analog Rhythm](presets/analog-rhythm.js#L839) | 620 | 36 | Mesmos coeficientes nos dois sentidos. No retorno, chega a −2,22% do percurso abaixo do repouso. Limita o ângulo a ±0,93 e conserva a velocidade. O repouso é −0,90. |
| [Referência da bancada](instrumentos/resposta.js) | 182,57 | 21,96 | Solução analítica com frequência natural de 2,15 Hz e amortecimento relativo 0,8127. Batente inferior no repouso. |

A distinção entre trocar pelo **erro** e trocar pela velocidade importa. No Studio, quando a agulha cruza a marca ainda subindo, a força de correção já enfraquece. Isso ajuda a explicar o excesso de quase 3%. No Analog, o recuo abaixo do repouso é um candidato a correção se o objetivo for um batente físico. O borrão depende da velocidade. O enquadramento tem sua própria suavização e não atrasa o ângulo.

Em [vfd-output.js](vfd-output.js#L295) o passo de montagem da placa vale no mínimo 48 ms. Pode adiantar a primeira pose se o painel abrir já com áudio. Os quadros seguintes têm teto de 100 ms no VFD e de 80 ms no Analog. O relógio é analysisDt, separado da velocidade artística da câmera, mas sujeito ao fator de movimento do player em [app.js](app.js#L1104). Uma travada longa não é integralmente recuperada. O integrador também influencia o resultado. A 30/60/120 quadros/s, o primeiro 99% foi 200/183/183 ms no Studio e 167/150/142 ms no Analog. Parte da diferença vem da resolução temporal de cada quadro. O pulso de 50 ms só ocupa um número inteiro de quadros a 60 e 120.

## Latência do sinal

No Chrome headless, gerei dez entradas de 1 kHz com 380 ms de duração a 48 kHz, sem saída audível, no relógio do AudioContext. Li o canal esquerdo com o [StereoAnalysis do app](stereo-analysis.js) a cada requestAnimationFrame e apliquei o RMS ao mesmo modelo da bancada, usando o tempo entre leituras. Dois ensaios de dez pulsos deram os seguintes intervalos.

| Evento após início programado | Mínimo–máximo |
|---|---:|
| Primeira leitura RMS acima de 0,0001 | 1–16 ms |
| Primeira leitura RMS ≥ 99% de 0,35 | 21–36 ms |
| Primeiro 99% do percurso do Studio | 179–198 ms |
| Primeiro 99% do percurso do Analog | 137–151 ms |

São números de execuções locais, sujeitos ao agendamento. As etapas se sobrepõem. Ao aplicar o valor recém-lido a todo o intervalo anterior, o integrador pode inclusive adiantar parte do ataque em até um quadro. A fase da senoide na janela também muda o RMS ligeiramente. A linha de 60 quadros/s da tabela anterior usa passos fixos. Aqui os passos variam. O teste observa estado calculado, sem medir a apresentação física do monitor, a latência de um microfone, Bluetooth ou a origem de captura remota.

- **Estéreo local.** O RMS usa as últimas 1.024 amostras, 21,33 ms a 48 kHz ou 23,22 ms a 44,1 kHz. Uma janela começa a acusar o sinal antes de estar cheia. A suavização espectral não é aplicada ao vetor temporal usado no RMS.
- **Sem canais estéreo disponíveis.** [O app](app.js#L933) usa a forma de onda, 2.048 amostras por padrão, 42,67 ms a 48 kHz. Há ganho visual com constantes de 50 ms e 1,2 s e um limitador. Isso pode mudar a leitura de sons fortes. O [worklet mono](analysis-worklet.js) publica em torno de 60 vezes por segundo. [O leitor](live-analysis.js) recorre ao analisador nativo quando o pacote passa de 50 ms. Não se deve somar essas janelas à via estéreo.
- **Captura em outra janela.** Há ida e volta de mensagens. [remote-audio.js](remote-audio.js#L126) reutiliza a última resposta por até 750 ms enquanto aguarda outra e tenta novamente após 500 ms se o pedido travar. Esses são limites para falhas. A duração usual depende do navegador e da origem.

## O que os manuais mudam no desenho

**VU de bobina móvel.** O [texto original, seções sobre retificação e escala](https://bh.hallikainen.org/uploads/harold/NewStandardVolumeIndicatorAndReferenceLevel.pdf#page=17) documenta ponte de óxido de cobre e um exemplar com resposta aproximada a |e| elevado a 1,5. O resistor externo de cerca de 3,6 kΩ participava do ajuste dinâmico. A escala de porcentagem seguia a tensão e 0 VU ficava próximo de 71% do arco. Em um circuito eletrônico simples, a média de onda completa multiplicada por π/(2√2) coincide com o RMS de uma senoide. Esse fator não torna o detector um RMS verdadeiro para música.

Hoje [o PutsPuts](vfd-core.js#L163) usa RMS relativo a **0,35** após os ganhos e interpola dB entre marcas equidistantes antes da mola. O zero fica em 75% do arco. −20 dB já cai no repouso. Numa escala proporcional à tensão, −20 dB ainda daria 10% do percurso até 0 VU. Para um modo histórico, faria a retificação e a dinâmica no domínio da amplitude e redesenharia junto as marcas, a posição de repouso e o acompanhamento da câmera. A referência violeta só isola a dinâmica.

**PPM e LEDs.** O [relatório BBC RD 1968/08](https://downloads.bbc.co.uk/rd/pubs/reports/1968-08.pdf#page=13) descreve um medidor que acusa cerca de 80% para uma rajada de 10 ms e retorna em cerca de três segundos. A [fig. 21 da TI](https://media.digikey.com/pdf/Data%20Sheets/Texas%20Instruments%20PDFs/LM3916.pdf#page=13) mostra outro perfil, DIN, com perda de 1 dB aos 10 ms e queda de 20 dB em 1,5 s. O [Analog Rhythm](presets/analog-rhythm.js#L665) aceita de imediato o pico disponível no quadro e decai cerca de 19,5 dB/s, com marcador separado por 560 ms. Vale identificar esse indicador como pico de amostra. O circuito detector define o movimento aparente de uma barra LED.

**VFD.** Nos [desenhos de fabricação da Noritake](https://www.noritake-elec.com/support/design-resources/custom-design/custom-vfd-glass), o filamento aquecido, a grade metálica fina e os ânodos revestidos de fósforo ocupam planos distintos. Para o processo convencional indicado, a largura mínima impressa é 0,18 mm em verde padrão e 0,20 mm nas outras cores. Em macro, eu preservaria a paralaxe da malha e o contorno do depósito mesmo quando a emissão apaga. O [guia de operação, figuras 8 e 9](https://www.noritake-elec.com/technology/general-technical-information/vfd-operation) recomenda repetir a varredura completa acima de 100 Hz e apagar entre grades tipicamente por 10–50 µs para evitar imagens fantasmas. A 60 quadros/s vale integrar o brilho pelo tempo aceso. Simular cada grade por quadro criaria cintilação falsa. No [motor atual](vfd-core.js#L103) há constantes artísticas de 12–20 ms para acender e 29–46 ms para apagar segmentos comuns, além da filtragem das bandas de 37/190 ms e retenção de pico de 480 ms. Registros digitais usam 4/2 ms. Essas escalas de tempo têm funções diferentes.

**Osciloscópio e monitor de fase.** O [manual de serviço do Tektronix 465, seções 2 e 3](https://w140.com/tekwiki/images/f/fb/070-1330-00.pdf#page=19) separa varredura horizontal, deflexão vertical e controle de intensidade Z. Em X/Y, o canal 1 dirige X e o 2 dirige Y. O [guia da Tektronix, figuras 6 e 7](https://download.tek.com/manual/070869001.pdf#page=11) mostra como estabilizar o início pelo disparo. Em [Analog Rhythm](presets/analog-rhythm.js#L588), a busca de cruzamento ascendente estabiliza a onda, o traço usa até 512 pontos e o rastro tem constante padrão de 48 ms. O monitor estéreo faz uma rotação para diferença e soma. Em mono usa uma cópia atrasada em 1 ms, exclusiva dessa visualização. Para aproximar um CRT, apagaria o feixe no retorno, acumularia luz onde ele demora mais e deixaria o fósforo decair em tempo real. A persistência pode manter a linha anterior visível sem atrasar o início da próxima.

## Fenolite no PutsPuts

[Placa](http://localhost:7777/?preset=vfd&vfd-model=fenolite) · [Macro](http://localhost:7777/?preset=vfd&vfd-model=fenolite-macro) · [Cobre](http://localhost:7777/?preset=vfd&vfd-model=fenolite-cobre) · [Estéreo](http://localhost:7777/?preset=vfd&vfd-model=fenolite-estereo)

Na biblioteca, abra **VFD** e escolha a variante **Fenolite**. Use **Vista** para alternar entre Placa, Macro, Cobre e Estéreo. Mova o ponteiro para inclinar. Em Macro, a câmera acompanha o ponteiro. Mantenha pressionado e arraste para mudar o ângulo mantendo o ponto de inspeção. Ampliação e Paralaxe controlam a distância e o ângulo. Em Fonte, selecione Teste manual e percorra os níveis de −21 a +5 dB. Volte a Áudio para acompanhar o player ou a captura do PutsPuts. Na frente, L fica à esquerda e R à direita. O vermelho fica no alto em qualquer formato de tela. Ao virar a placa sobre o eixo vertical para ver o cobre, os canais trocam de lado e o topo permanece no alto.

O [manual Velleman K4305, págs. 1 e 7](https://cdn.velleman.eu/downloads/0/manual_k4305.pdf#page=7) inspirou o formato de duas réguas. O [LM3916](https://media.digikey.com/pdf/Data%20Sheets/Texas%20Instruments%20PDFs/LM3916.pdf#page=4) tem dez saídas. Cada régua de **doze** é comandada por um microcontrolador na placa. Mantive os dez primeiros limiares e acrescentei +4 e +5 dB. Reservei os últimos dois para vermelho. A escala de doze posições é uma escolha deste preset.

| Posições por canal | Cor | Limiar em dB | Pico típico | Frequência óptica | Faixa de comprimento dominante |
|---|---|---|---:|---:|---:|
| 1–7 | Verde | −20, −10, −7, −5, −3, −1, 0 | 565 nm | 530,61 THz | 562–575 nm |
| 8–10 | Amarelo | +1, +2, +3 | 585 nm | 512,47 THz | 581–594 nm |
| 11–12 | Vermelho | +4, +5 | 635 nm | 472,11 THz | 612–630 nm |

As referências [Vishay TLHG5400, TLHY5400 e TLHR5400](https://www.vishay.com/docs/83012/tlhg540.pdf#page=2) dão os valores ópticos típicos a 10 mA e 25 °C. As frequências usam c/λ. As cores em tela aproximam a emissão. O encapsulamento virtual é mais translúcido que o componente difuso da folha de dados. As texturas geradas de resina e fenolite são aplicadas sobre geometria em milímetros. A reflexão, a paralaxe e o halo dependem da câmera. O deslocamento interno da fonte é uma aproximação óptica.

### Revisão adversarial do circuito

A [definição do circuito](fenolite-circuit.js) fornece os pontos de solda, trilhas, posições dos componentes e portas de saída ao [renderizador](fenolite.js) e aos [testes](tests/fenolite.test.cjs). A placa de face simples mede 108 mm de largura, 106 mm de altura e 1,6 mm de espessura. São duas colunas de LEDs de 5 mm, com passo vertical de 7,62 mm e 8,4 mm entre colunas. O chanfro do LED identifica o cátodo. O barramento central alimenta os ânodos.

Cada canal tem um [ATmega328P-PU em PDIP de 28 pinos](https://docs.arduino.cc/resources/datasheets/Atmel-42735-8-bit-AVR-Microcontroller-ATmega328-328P_Datasheet.pdf#page=14) com oscilador RC interno, sem cristal nem temporizador assíncrono nos pinos PB6 e PB7. O segundo CI gira 180° no plano. O programa inverte a ordem das saídas dele para que o nível cresça de baixo para cima nas duas colunas.

| Ligação | U1 e U2 |
|---|---|
| Alimentação de 5 V e terra | VCC no pino 7, GND em 8 e 22, 100 nF sob o CI entre 7 e 8 e reserva de 47 µF por canal |
| Alimentação analógica | AVCC no pino 20, com indutor de 10 µH em série e 100 nF para o terra |
| Referência | AVCC como referência do conversor e 100 nF de AREF (21) ao terra |
| Reset | 10 kΩ do pino 1 a +5 V |
| Entrada de linha | IN L ou IN R → 10 µF com positivo voltado ao ADC → ADC0 (23), polarizado a 2,5 V por dois resistores de 10 kΩ |
| Saídas, do verde inferior ao vermelho superior | U1 usa 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15. U2 usa essa ordem ao contrário |

O detector converte o nível do PutsPuts em bits para PORTD e PORTB. Cada pino em nível baixo fecha um ramo de +5 V → LED → 470 Ω → saída. As faixas do resistor são amarelo, violeta, marrom e dourado. O teste varre todos os 4.096 padrões de cada canal e confere separadamente quais bits de porta acendem cada LED. A reconstrução geométrica une somente os contatos que se tocam, depois compara os resultados às redes esperadas. São 190 pontos soldados e 78 redes, contando os terminais sem uso individualmente.

A revisão independente apontou o corte em 31,8 Hz com 1 µF e a alimentação analógica compartilhada diretamente com os LEDs. Com 10 µF e 5 kΩ equivalentes, o corte passa a aproximadamente 3,18 Hz para uma fonte de baixa impedância. O filtro LC fica no ramo de AVCC. Sob 5,25 V, com resistores de 470 Ω a −5% e quedas de tensão desprezadas, o limite calculado é 11,76 mA por LED e 82,4 mA para o grupo de sete saídas mais carregado. Consulte a [seção 32 de características elétricas, notas de corrente por grupo](https://docs.arduino.cc/resources/datasheets/Atmel-42735-8-bit-AVR-Microcontroller-ATmega328-328P_Datasheet.pdf#page=367).

A simulação cobre topologia, portas e resposta ao áudio. O sinal digital do PutsPuts já chega amostrado. O modelo não simula a resposta analógica dos capacitores e do indutor, ruído, saturação, quantização ou tempo de conversão do ADC. O projeto não inclui firmware gravável, filtro antialiasing para uma entrada física nem validação de bancada ou fabricação.

### Resposta do áudio

A barra acompanha o pico amostrado com decaimento de 4,2 s⁻¹. O ponto acompanha a média retificada com constantes de 29 e 145 ms. Ganho unitário e uma senoide de 1 kHz a 0,35 RMS levam ao sétimo LED. Uma onda quadrada de mesmo RMS acende apenas quatro LEDs na barra porque tem pico menor. A média retificada tolera 0,02 dB de erro de amostragem. O ganho padrão do preset é 1,4. A demonstração sintética interna recebe uma compensação de 2,35 por ter amplitude muito menor. A captura estéreo remota recebe o ganho global uma vez, como a local. Quando há somente um sinal mono, as duas fileiras repetem o mesmo nível. O modo manual ignora os ganhos.

## Repetir a verificação

Na raiz do visualizador, execute `./dev.sh`, depois `node scripts/medir-vu.cjs` e `node tests/instrumentos-browser.cjs`. O teste compara a equação de Analog Rhythm com o uniforme real da GPU, exercita pulsos no Web Audio e confere o redirecionamento da bancada. Para Fenolite, rode `node --test tests/fenolite.test.cjs` e `node tests/fenolite-browser.cjs`. O teste no Chrome verifica o catálogo, os quatro modelos, paralaxe em macro, áudio L/R, silêncio e os controles manuais. Para os instrumentos originais, rode `node --test tests/vfd-signals.test.cjs tests/vfd.test.cjs` e `node tests/analog-rhythm-browser.cjs`.
