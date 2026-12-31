# Ateliê · como as obras são reconstruídas

A IA analisou as reproduções e recortes locais na preparação do preset. O resultado dessa leitura está nas regiões, direções, prioridades e dependências de `plan`. A execução é local e determinística para a mesma sequência de entradas. Nenhum modelo roda no navegador. A ordem de cada gesto é uma hipótese visual, mesmo quando se conhece a ordem de algumas camadas. [Painting Many Pasts](https://caml.csail.mit.edu/2020/04/25/painting/) discute essa ambiguidade. Consulte [SOURCES.md](SOURCES.md) para as reproduções.

## Evidências e interpretações

| Obra e fonte | Base documental | Decisão da simulação |
|---|---|---|
| [Noite Estrelada, MoMA](https://www.moma.org/collection/works/79802) | Halos concêntricos, contraste de azuis e amarelos e [tinta espessa](https://www.moma.org/magazine/articles/1206) | Centros anotados, cerdas com luz lateral e percursos independentes no céu, cipreste, serra e aldeia |
| [Mona Lisa, estudo de fluorescência de raios X](https://www.cafamuseum.org/en/exhibit/newsdetail/2265) | Construção das sombras por veladuras | Sobreposição translúcida de gestos suaves, com atenção ao olhar e às mãos |
| [Grande Onda, Met](https://www.metmuseum.org/essays/hokusai-great-wave) | Impressão com índigo e azul da Prússia e sobreimpressão | Cinco operações aproximadas de impressão por áreas de pressão. Reserva do papel nas luzes. O número de operações é uma escolha gráfica |
| [O Grito, Nasjonalmuseet](https://www.nasjonalmuseet.no/globalassets/dokumenter/ford2021_article_munch-oct-combined.pdf) | Suporte de cartão e técnica mista da versão de 1893 | Fundo ocre, gestos compridos e secos, contraste entre a ponte e o fiorde |
| [Nascimento de Vênus, Uffizi](https://www.uffizi.it/en/artworks/birth-of-venus) | Têmpera sobre tela e personagens | Concha radial e mechas seguindo a curvatura local |
| [Moça com Brinco de Pérola, Mauritshuis](https://www.mauritshuis.nl/en/our-collection/stories/the-girl-our-most-famous-painting) | Fundo, pele, casaco, gola, turbante e pérola em sequência | Dependências estritas, com duração, direção e carga variáveis dentro de cada região |
| [Abaporu, MALBA](https://coleccion.malba.org.ar/Detail/objects/201) | Óleo sobre tela de Tarsila do Amaral, 1928 | Curvas longas na figura, passadas verticais no cacto e círculos concêntricos no sol |
| [O Beijo, Belvedere](https://sammlung.belvedere.at/objects/6678/der-kuss-liebespaar) | Óleo, ouro e tinta de bronze | Reflexos nas formas geométricas e marcas curtas para os ornamentos |
| [Criação de Adão, Museus Vaticanos](https://www.museivaticani.va/content/museivaticani/en/collezioni/musei/cappella-sistina/volta/storie-centrali/creazione-di-adamo.html) | Afresco | Fundo mineral, grupos de figuras e encontro das mãos depois da modelagem dos braços |
| [American Gothic, Art Institute of Chicago](https://www.artic.edu/artworks/6565/american-gothic) | Óleo sobre painel de fibra | Verticais na casa, nos trajes e na forquilha, detalhes próprios para os óculos |

## Estudos, correções e direção musical

O [roteiro de implementação](ROTEIRO.md) define a interpretação visual. Os desenhos iniciais são invenções para a animação. Os moldes, preparados com auxílio de IA, estão em `atelier-studio.js`. Há quatro variantes de estudo por obra, combinadas com perturbações de posição, pressão e repetição. Os contornos auxiliares vêm de cadeias de gradientes e as hachuras de uma malha de luminosidade e direção. O preset carrega esses dados de cada arquivo `.study`. Para regenerá-los, execute `python3 scripts/atelier-graphite.py` com Pillow e NumPy.

Cada obra tem quatro inícios possíveis. A mão pode partir de um eixo, do espaço vazio, de uma sombra ou do cenário. No relógio de 1×, as mudanças acontecem perto de 16, 38, 72, 115, 133 e 148 segundos de áudio ativo. O artista mede volumes, experimenta formas, desenha e hachura. Quando volta às linhas, pode atenuar ou conservar uma hipótese. As primeiras aguadas se sobrepõem ao fim do estudo e a tinta ganha corpo aos 169 s. Na xilogravura preservamos as reservas do papel e entramos diretamente nas matrizes aos 148 s.

As direções em `atelier-studio.js` definem cor do traço, pressão, repetição, etapas do estudo, largura e comprimento da pincelada, opacidade e brilho. A música continua modulando o trabalho dentro dessas escolhas. A `Noite Estrelada` usa marcas azuis quebradas e tinta mais encorpada. A `Mona Lisa` e a `Moça com Brinco de Pérola` constroem sombras em camadas terrosas e suaves. A `Grande Onda` prepara os contornos e as áreas reservadas antes das matrizes. `O Grito` usa um estudo escuro, seco e mais largo. Em `O Nascimento de Vênus` prevalecem as linhas precisas e a têmpera discreta. `O Beijo` organiza o ocre em blocos e acende os detalhes metálicos. `A Criação de Adão` usa um estudo avermelhado e tinta de brilho mineral. `American Gothic` emprega linhas firmes, variações contidas e acentos terrosos.

O estudo do `Abaporu` usa contornos firmes e poucas linhas de construção. Planos de azul, verde, ocre e terra entram em passadas longas dentro das silhuetas. As formas ganham volume na tinta e as transições se concentram nas curvas do corpo e do cacto. Os gestos do estudo interpretam as formas da obra e a descrição do [MALBA](https://coleccion.malba.org.ar/Detail/objects/201).

A pintura ocupa a área disponível durante a criação. Na contemplação, uma moldura recobre as bordas, o vidro recebe um reflexo fixo e a ficha apresenta título, artista, data e acesso à Wikipédia por link e QR code.

O motor reutiliza `avsShaderAudio`, `a.features`, `a.rhythm` e `a.music`. A resposta rápida decide a insistência na linha e a pressão. A energia sustentada e o brilho controlam esfuminho e hachura. A tendência e os ataques escolhem quando abrir uma nova passagem. A câmera espera o momento de entrar e percorre um motivo sem perseguir cada batida. Os gestos fora da tela, exceto pela margem de 2,4% do lado menor, aguardam a volta da câmera. A música continua tocando.

O contorno do lápis vai e volta com variações de pressão. As hachuras se agrupam pelos mesmos motivos da partitura de tinta. Dentro de cada motivo, o grafite se espalha a partir de uma sombra forte. Na xilogravura, cujas matrizes se sobrepõem, o estudo usa uma divisão aproximada entre céu, onda e barcos.

### Contornos e motivos musicais

O gerador de grafite calcula o gradiente da luminosidade, seleciona os máximos na direção normal à borda e liga os pontos ao longo da tangente. O gerador da partitura lê essas curvas, suaviza e reamostra as mais longas a intervalos de cerca de quatro pixels. As regiões desenhadas à mão identificam o assunto de cada curva. Os valores de cor vêm do lado mais escuro da borda na reprodução local.

Após os meios-tons, a mão volta às linhas mais descritivas de cada motivo. No detalhe, cada sequência percorre uma curva, preenche os planos vizinhos, modela as pequenas diferenças de cor e repassa a mesma curva em sentido inverso com a ponta mais fina. O preenchimento segue faixas paralelas à borda mais próxima. Longe dela, segue a direção geral para evitar saltos em cada curva apertada. Na xilogravura, as impressões de índigo e cor mantêm a ordem das matrizes e seguem os contornos dentro de cada uma.

| Faixa aproximada | Noite Estrelada | Mona Lisa | Grande Onda |
|---|---|---|---|
| 25–120 Hz | Cipreste | Vestido | Crista da onda |
| 120–400 Hz | Serra e aldeia | Paisagem | Mar |
| 400–1.200 Hz | Céu | Véu, cabelos e colo | Céu |
| 1.200–3.500 Hz | Corrente e espiral maior | Rosto | Barcos |
| 3.500–7.000 Hz | Lua, campanário, espiral menor e alguns astros | Olhar e sorriso | Monte Fuji |
| 7.000–22.000 Hz | Demais astros | Mãos | Espuma |

Em *Abaporu*, as seis vozes seguem, dos graves aos agudos, a perna e o pé, o tronco e a colina, o céu, o cacto, o sol e os detalhes da mão e da cabeça. O desenho pode reconsiderar o comprimento do pé, a inclinação da cabeça, uma haste do cacto ou a altura do sol.

A intensidade da faixa favorece seu motivo entre os que podem receber tinta. Os tempos de espera evitam que uma faixa ausente deixe buracos. A câmera pode suspender uma curva, mas a próxima amostra permanece a mesma até que ela volte ao enquadramento.

### Ataques em passagens densas

Uma cauda de som contínuo pode manter o sinal de ataque alto por vários segundos. O Ateliê procura aumentos recentes no fluxo espectral, na distribuição das bandas e no envelope de ataque. O limiar acompanha a média e o desvio absoluto recentes. Uma pulsação de fase confiável facilita a entrada, mas a previsão sozinha não cria uma pincelada. O nível do áudio modula a força. Assim, uma entrada suave pode levar a mão a outro assunto sem deixar a mesma marca de uma entrada forte.

O impulso acelera por instantes o relógio do gesto. O movimento seguinte compensa a diferença gradualmente, preservando os tempos da obra. Para conferir, o teste de navegador mantém o envelope de graves alto e sobrepõe seis ataques. Verifica se os seis recebem impulso, se a mão acelera nesses momentos e se uma entrada fraca tem resposta mais leve. Também compara as primeiras hachuras do cipreste e do céu com a mesma semente.

O histórico compara pequenas sequências de quatro ataques por distância temporal relativa, acento e distribuição espectral. Uma volta provável favorece o motivo ouvido antes. Se o pincel passou do ponto na primeira vez, a mão encurta o gesto ao reconhecer a passagem. A semelhança rítmica pode ocorrer entre melodias diferentes.

### Reparos

O grafite, a borracha e as aguadas compartilham o mesmo papel. A borracha trabalha numa pegada oval. Atinge todas as linhas expostas sob pressão e respeita os lugares onde já houve depósito de tinta. Na passagem à cor, `atelier-material.js` lê essa superfície e mantém os pixels, a altura e o tempo de contato. Nove feixes de cerdas trocam cor com a matéria úmida. A carga se renova ao longo da viagem. A trama, a fibra ou o reboco permanecem presos ao suporte. A xilogravura tem contato por matriz e pressão de impressão.

Durante um ataque, a mão pode exceder a extensão planejada. O pigmento atravessa a borda. A fila guarda a trajetória, a área afetada e quando retornar. Se outra camada já cobriu a falha, o artista pode seguir em frente. Caso contrário arrasta tinta vizinha, cobre e redesenha. Detalhes atingidos por uma passagem larga entram na fila espacial para nova execução. Separadamente, durante a cor, a mão pode tentar outro contorno e reintegrá-lo à composição. Cada intervenção deixa um resultado no bitmap.

## Reprodução e limites

Na raiz do repositório, gere primeiro os estudos com `python3 scripts/atelier-graphite.py` e depois as dez partituras com `python3 scripts/atelier-score.py`. Ambos usam Pillow e NumPy. Um ou mais índices de 0 a 9 permitem regeneração parcial. Com o servidor oficial ativo, execute `node tests/atelier-browser.cjs`. Defina ATELIER_FRAMES com o caminho de uma pasta existente para guardar amostras. Use ATELIER_STRESS=1 para executar todos os quadros em formato vertical na velocidade 10×.

Execute também `node tests/atelier-material-browser.cjs` para verificar a interseção de linhas, a proteção por tinta, o transporte de cor úmida, a direção do pincel e a independência da subdivisão temporal.

Cada `.score` contém um tamanho de cabeçalho de 32 bits, JSON UTF-8 e registros de 12 bytes em little-endian. Cada sequência em `runs` indica região, etapa e quantidade de marcas. Sequências de detalhe guardam também a faixa, o comprimento do traçado inicial em amostras e a quantidade de marcas de preenchimento. Cada registro guarda centro, ângulo, curvatura, comprimento, largura e índice da mistura. As regiões são anotações aproximadas. Os contornos orientam o planejamento. Traços largos podem cobrir detalhes vizinhos. O motor registra as marcas atingidas e volta a pintá-las depois, seguindo o áudio. O preset não carrega os arquivos WebP.

O gerador estima cores-base e pares em quartos de mistura. Usa uma aproximação de Kubelka-Munk para camadas opacas com três canais de refletância, inspirada em [Practical Pigment Mixing](https://scrtwpns.com/mixbox/). As receitas representam equivalentes visuais. Fotografias não determinam composição química, proporções históricas ou camadas ocultas. Veladuras usam transparência, a tinta residual depende de distância e tempo, e o relevo é simulado por estrias e luz. Não há modelo físico de fluidos ou secagem química.

As bandas de 25, 120, 400, 1200, 3500, 7000 e 22000 Hz delimitam seis vozes. O preset usa a energia relativa recente por banda, ataques, confiança de fase, centro espectral, andamento integrado, tendência e balanço estéreo disponível. A ligação entre cada voz e sua região é uma decisão artística. O relógio não avança a pintura em pausa. Em silêncio, a câmera e os traços ficam congelados no ponto em que estavam. A superfície de trabalho mantém o aspecto da obra e até 1600 pixels no lado maior, mesmo em um palco 4K.


## Câmera e duração

A pintura dura 100 min em 0,1×, 20 min em 0,5×, 600 s em 1×, 300 s em 2×, 120 s em 5× e 60 s em 10×. Os tempos contam apenas o áudio ativo. Os últimos contornos, meios-tons e luzes aparecem em plano aberto. Uma mudança de velocidade afeta o trabalho restante. Em 2× já se reduzem os acentos mais agudos e parte dos microdetalhes. Em 5× e 10× o rascunho pula etapas, as pinceladas se alargam e alguns excessos ficam na tela.

Ao levantar o pincel, a superfície e as modulações da imagem param por mais oito segundos. Silêncio dentro de uma faixa em reprodução conta para a espera. A folha começa a virar com áudio ativo e a próxima obra pronta. A dobra dura dois segundos e revela o novo suporte na sua proporção, com um vestígio discreto do anterior. Com movimento reduzido, o plano fica aberto e a troca é direta. Pausar o player suspende também a espera e a virada.

O seletor permite seguir a sequência ou escolher uma obra e acompanhar outra variante no próximo ciclo. A última escolha manual prevalece, mesmo durante uma pausa ou uma troca de página.
