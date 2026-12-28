# Travessia

## Movimento

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

A caminhada usa as tomadas 07_01 e 07_04 da [CMU Graphics Lab](https://mocap.cs.cmu.edu/), em [BVH convertido por Bruce Hahne](https://github.com/una-dinosauria/cmu-mocap). Usei cinemática direta na hierarquia BVH, projeção no plano de deslocamento e 32 amostras por ciclo entre os quadros 59–187 e 54–232, após retirar a pose de calibração. As curvas no preset representam rotação do pé, quadril, ombros, braço e antebraço, elevação e deslocamento da pelve, inclinação do tronco e movimento da cabeça. Para os dois últimos sinais, medi os ângulos entre quadril e pescoço e entre pescoço e cabeça e retirei a média de cada ciclo. O apoio e a trajetória final das botas são ajustados pelo código para cada passada e carga.

Em **Filtros → Ritmo do viajante**, **Seguir a música** usa os últimos dois segundos de áudio e compara a intensidade com o histórico recente. O viajante encurta o passo e observa a paisagem em trechos calmos. Nos trechos intensos, ele se inclina e corre. A corrida é procedural, com impulso na ponta do pé, fase aérea e aterrissagem. A carga reduz a amplitude da passada.

Em **Filtros**, combine **Personagem**, **Ritmo do viajante** e **Atuação**. A escolha acompanha o viajante nas trocas de cenário. **Somente paisagem** desativa os três controles e guarda a combinação.

| Parâmetro | Escolhas |
|---|---|
| `character` | Masculino (`male`, padrão), Feminino (`female`), Neutro (`neutral`) e Alien (`alien`) |
| `pace` | Seguir a música (`music`, padrão), passeio (`slow`), caminhada (`walk`), trote (`jog`), corrida (`run`) e fuga máxima (`sprint`) |
| `action` | Automática (`auto`, padrão), contemplação (`contemplate`), pensativo (`think`), medo (`fear`), desespero (`despair`), fuga (`escape`), puxar (`pull`), empurrar (`push`), carregar (`carry`), recuperar o fôlego (`recover`), caminhada exausta (`tired`), recuperar o equilíbrio (`stumble`), alívio (`relief`) e segundo fôlego (`second`) |

Para manter uma marcha contínua sem áudio, escolha **Atuação → Automática** e fixe o ritmo. Uma atuação que inclui mudança de passo assume o andamento durante sua sequência. Por exemplo, **Fuga** repete uma sequência de 16 segundos que inclui hesitação, disparada, frenagem e recuperação. **Fuga máxima** sustenta a velocidade de disparada com as mãos livres. O peso da carga limita a velocidade. O fôlego se recupera aos poucos, inclusive entre paisagens.

- [Corrida livre no Observatório](http://localhost:7777/?preset=travessia&world=abissal&travel=hold&traveler=1&character=male&action=auto&pace=run&preset-seed=1337&render-quality=detail)
- [Da fuga à recuperação](http://localhost:7777/?preset=travessia&world=abissal&travel=hold&traveler=1&character=female&action=escape&pace=run&preset-seed=1337&render-quality=detail)
- [Alien recuperando o fôlego](http://localhost:7777/?preset=travessia&world=abissal&travel=hold&traveler=1&character=alien&action=recover&pace=walk&preset-seed=1337&render-quality=detail)
- [Encomenda nos braços na Cidade de Papel](http://localhost:7777/?preset=travessia&world=dobras&travel=hold&traveler=1&character=neutral&action=carry&pace=walk&preset-seed=1337&render-quality=detail)

Em Dobras, **Carregando** coloca uma encomenda nos braços. Na Fábrica o viajante leva uma caixa de peças. Nos demais mundos essa escolha traz a mochila. Na atuação automática, Órbita e Frente usam tração, Neon usa o carrinho, Forja e Dunas usam mochila. O figurino varia por mundo, semente e volta. A física do tecido usa o vento, a velocidade do corpo e o comprimento livre da peça. O desenho principal e seu reflexo compartilham a mesma pose.

Para verificar o movimento, rode `node --test tests/travessia.test.cjs tests/travessia-acting.test.cjs`. Para verificar desenho e controles no Chrome, rode `./dev.sh && node tests/travessia-browser.cjs`.

## THE FACTORY MUST GROW como preset independente

O preset `fabrica` usa a mesma animação da Travessia. Em **Filtros**, selecione o personagem, o ritmo e a atuação. O painel **Fábrica** mantém os seis ajustes industriais. A escolha do viajante fica salva separadamente em cada preset. No link da Fábrica, `traveler`, `character`, `pace` e `action` acompanham os parâmetros `factory-*`. A câmera permanece na fábrica e a viagem entre paisagens fica disponível na Travessia.

Na Fábrica, a música anima o cenário e o viajante começa em **Caminhada**. Isso vale também para a etapa da Fábrica na Travessia e para links antigos com `pace=music`. O piso, a carga e as atuações escolhidas, como fuga e recuperação de fôlego, ainda influenciam os passos. O ajuste de velocidade visual continua disponível.

Nas oficinas, a esteira superior leva as placas do forno à montadora e a inferior retira o produto. Duas placas de ferro rendem uma [engrenagem](https://wiki.factorio.com/Iron_gear_wheel), uma de ferro rende duas [barras](https://wiki.factorio.com/Iron_stick) e uma de cobre rende dois [cabos](https://wiki.factorio.com/Copper_cable). O mostrador acima da máquina identifica a receita. As luzes na entrada indicam quantas placas já chegaram para o lote.

Os subgraves aceleram as máquinas. Os graves acendem as fornalhas, os agudos iluminam as montadoras e as batidas enviam pulsos pelos cabos. Acentos mais fortes podem trazer estrelas cadentes, rajadas de vento, folhas e rajadas das metralhadoras. As torres laser sustentam o feixe até o impacto. Desative os eventos e os ataques nos controles da Fábrica para manter só a iluminação e o movimento ambiente.

- [Caminhada com cenário musical](http://localhost:7777/?preset=fabrica&traveler=1&character=female&pace=walk&action=auto&preset-seed=1337&render-quality=detail)
- [Fuga e recuperação](http://localhost:7777/?preset=fabrica&traveler=1&character=female&pace=run&action=escape&preset-seed=1337&render-quality=detail)
- [Trote com equipamento de trabalho](http://localhost:7777/?preset=fabrica&traveler=1&character=male&pace=jog&action=auto&preset-seed=1337&render-quality=detail)
- [Empurrando o carrinho com tanques](http://localhost:7777/?preset=fabrica&traveler=1&character=alien&pace=walk&action=push&preset-seed=1337&render-quality=detail)
- [Carregando uma caixa de peças](http://localhost:7777/?preset=fabrica&traveler=1&character=neutral&pace=walk&action=carry&preset-seed=1337&render-quality=detail)

**Puxando** prende o reboque ao arnês. Durante uma atuação ou uma tarefa com carga, a defesa usa um suporte articulado para manter as mãos livres para o gesto ou a pega. Em **Automática**, o engenheiro continua usando o equipamento de defesa com as mãos. Para testar a passagem de nível, as ondas de ataque, os distritos e os controles, rode `./dev.sh && node tests/fabrica-browser.cjs`.

## Viajar e escolher uma paisagem

Em **Configurações completas → Preset atual**, escolha a paisagem e a presença do viajante. O modo automático percorre os doze mundos. **Permanecer** suspende as trocas automáticas. **Aleatório** evita repetir o mundo atual. Em **Sequência personalizada**, use as setas para ordenar a lista e × para retirar uma parada. Um clique no cenário avança manualmente, mesmo com tempo infinito.

[Abrir na fábrica](http://localhost:7777/?preset=travessia&world=fabrica&render-quality=detail) · [Montanhas chinesas sem personagem](http://localhost:7777/?preset=travessia&world=jade&travel=hold&traveler=0&render-quality=detail)

O link compartilhado leva a paisagem atual, o modo, a duração, a ordem, a opção de exibir o viajante, o personagem, o ritmo, a atuação e a semente. A reprodução da música e o histórico já percorrido ficam na sessão local.

## As três paisagens da V7

[Percorrer só as novas paisagens](http://localhost:7777/?preset=travessia&world=salina&travel=custom&journey-route=salina%2Cabissal%2Cdobras&stay=30&traveler=1&preset-seed=1337&render-quality=detail)

- **Maré de vidro** (`salina`) usa uma imagem intermediária redesenhada a cada quadro. A reflexão começa na linha d’água. O vento distorce a imagem e os ataques deixam ondas que decaem por 2,8 segundos. A energia registrada ao entrar numa região influencia a extensão das vilas e dos depósitos de sal.
- **Observatório abissal** (`abissal`) separa o ritmo lento da cauda da baleia do movimento dos cardumes. A densidade do recife fica registrada no espaço. A luz e a contração dos animais continuam respondendo ao som.
- **Cidade de papel** (`dobras`) distribui oito regiões do espectro entre as janelas. O histórico define o tamanho e a ocupação das casas. A roda e o trem integram velocidade ao longo do tempo, mantendo a posição quando o volume muda.

As três paisagens reutilizam a caminhada livre e os controles da Travessia. Para manter proporções e velocidades distintas, cada uma tem uma superfície própria e posiciona os apoios nas coordenadas da camada correspondente. As verificações de pixels das faixas de terreno se aplicam aos nove mundos da V6. Nas três adições, confira também os contatos do percurso e as versões com e sem pessoa.

## V8 · Variações dentro de cada paisagem

Na salina, o perfil de erosão determina a silhueta, a altura dos vãos e o acúmulo de pedras. Arcos, agulhas, passagens duplas e paredões se alternam ao longo da margem. As formações saem do cache depois de cruzar o quadro. O primeiro plano é uma faixa contínua de sal com bordas em níveis diferentes.

No observatório, a baleia completa a passagem antes de trocar de direção e profundidade. A curva do mergulho inclina o corpo e alterna propulsão e deslize. A defasagem entre os vinte segmentos da cauda transmite o movimento até a nadadeira sem alongar a coluna. Em modo de diagnóstico, `state.audit.whale` expõe a posição, escala, direção, fase e intensidade do impulso.

Na cidade, seis desenhos de fachada recebem a largura disponível entre os lotes vizinhos. As lojas, oficinas, sobrados e o cinema compartilham o mesmo sistema de iluminação por frequência. O coreto ocupa dois lotes do jardim.

## Paisagens procedurais

O Canvas 2D gera o relevo, a vegetação, as construções, as nuvens e as máquinas. O preset acumula quatro amostras musicais por segundo em um buffer circular de três minutos. As janelas de 2, 9, 35 e 150 segundos modulam a densidade local, os detalhes, o relevo e o clima regional.

Quando um trecho entra na área de geração, cada camada registra os valores musicais daquele ponto. Trechos adjacentes compartilham as amostras da borda. O relevo visível mantém a forma enquanto a música continua movendo água, vento, luz e partículas. Trechos que ficaram para trás saem da memória. A mesma semente fixa a distribuição de referência. A faixa, o ritmo da viagem e a volta influenciam o resultado final.

## Continuidade e diagnóstico

Cada camada de paralaxe tem seu próprio perfil de terreno. A base de um elemento precisa usar as mesmas coordenadas e a mesma velocidade do terreno que o sustenta. A silhueta da encosta cobre a parte enterrada das raízes e fundações. A ponte de Jade inclui as duas margens, os acessos e os pilares. A linha d’água recorta a estrutura e serve de referência para o reflexo e as ondas. As rochas de Dunas fazem parte do perfil contínuo do relevo.

Ao adicionar um elemento, defina os ambientes compatíveis, o tipo de superfície, os apoios necessários e o espaço ocupado pelo conjunto. Planeje a entrada e a saída considerando a extensão completa de galhos, cabos, sombras e acessos. Se faltar apoio ou contexto, omita o conjunto. Registre os apoios em `contact` ou na lista de apoios da faixa de terreno. Use a mesma semente local na margem compartilhada de duas faixas.

[Inspecionar Jade no Chrome](http://localhost:7777/?preset=travessia&world=jade&travel=hold&preset-seed=1337&travessia-debug=1) ou acrescente `&travessia-debug=1` à URL da Travessia e recarregue. As linhas coloridas mostram os perfis das camadas, as emendas e a linha d’água. Os marcadores indicam os contatos registrados. O painel mostra o mundo, a semente numérica interna, a distância, os apoios e os alertas. O aplicativo converte o texto de `preset-seed` em um número, por isso é melhor guardar a URL completa e uma captura ao relatar um problema.

O diagnóstico registra até 64 ocorrências em `state.audit.errors`. Verifica geometria inválida, bases sem contato, restrições de ambiente declaradas, mudanças de velocidade e entradas ou saídas no interior do quadro. A análise temporal compara quadros próximos da mesma viagem e resolução. Ela cobre os elementos instrumentados. Ainda é preciso conferir visualmente a composição, o movimento e o contraste entre as bases e o chão.

Com o servidor local em execução, rode `node tests/travessia-browser.cjs` para percorrer os doze mundos no Chrome em três proporções de tela. O teste também lê os pixels das faixas de terreno para detectar lacunas abaixo da superfície. Os testes de geometria e movimento rodam separadamente com `node --test tests/travessia.test.cjs`.

## Pinturas da versão anterior

Os arquivos WebP desta pasta ficam como registro da direção de arte da V3. A animação atual independe deles.

As oito pinturas distantes foram produzidas com a ferramenta integrada ImageGen e convertidas em WebP. A composição em tempo real acrescenta profundidade, objetos, personagem, partículas, iluminação e cortes.

Os sete primeiros pedidos começam com o texto abaixo. O deserto usa um pedido independente.

Create an ORIGINAL ultra-wide landscape 2.35:1 establishing matte painting for a cinematic lateral tracking shot, intended to be the VERY DISTANT background behind a human traveler in a moving music visualizer. Full bleed single environment plate. No letterboxing, no type, no borders, no UI, no humans, no character, no image of a walker, no animals. Broadside landscape seen from the side. Forms recede into evocative atmosphere. In the lower middle have a large relatively LIGHT luminous hazy expanse at 65%-80% height so an animated dark foreground figure can be composited there. Do not show immediate foreground, no close up objects, no roads or paths converging to vanishing point. Refined impeccably art-directed high-end cinematic environmental concept art with sense of colossal scale and quiet sublime melancholy, intricate weathered textures, elegant shapes, realistic light scattering, volumetric light and a 35mm film quality finish. Strong graphic composition.

### bruma.webp

Strictly black and white monochrome silver. Vast eerie haunted temperate woodland, immense old bare gnarled branches and giant tree trunk silhouettes framing only the extreme left and right, silvery bright shafts of soft moonlight glowing through layers of white mist and countless tall thin trees in the distance. An eerie empty forgotten rope footbridge suspended in the far distance across a mist chasm. Desaturated luminous negative space. Minimalist poetic psychological horror, dense atmospheric perspective and fine grain.

### bosque.webp

A vast magical bioluminescent old growth fantasy forest grotto at night. A magnificent glowing pale turquoise willow with flowing branches and tendrils of light on the right third high above a cascade of thin waterfalls. Enormous twisting luminous trees, subtle violet foliage, sparkling cyan light glimmering through blue mist. Brilliant shaft of moonlight over a mirror-like lake stretching across the lower third. Mystical saturated sapphire, aquamarine and indigo with rare amber sparks. Rich high fantasy artistry.

### forja.webp

Eastern European industrial dystopia across a flooded river at burning amber sunset. Vast rusting steel truss bridges and concrete monolithic industrial structures, one needle-like brutalist sci-fi tower with tilted sections in the left third disappearing into low striated smoke. Suspended cables draping from pylons, scaffolding and glowing slits of orange light. Hot dusty solar disc on the right behind smog. Complex, grounded, believable construction, monumental scale. Smoky atmospheric sepia ochre, dark oxidized metal and pale gold light.

### jade.webp

Lyrical landscape of ancient China, a layer of pale mist on a jade lake with reflections across the lower quarter, distant steep karst peaks resembling Guilin rising from layered clouds and a multi-tiered Chinese timber pagoda upon a cliff on the right third with a sinuous Great Wall climbing a ridge. A coral red sun, graceful cloud ribbons and an immense soft pastel peach and pale teal sky, touches of vermilion autumn maples, golden hour. Realistic atmospheric detail with the exquisite composition of traditional Chinese landscape painting.

### frente.webp

Broken windswept coastline in a futuristic sci-fi war at dawn. A very large grounded and tilted derelict military dropship, only the skeletal hull and exposed ribs, silhouetted on the left across a broad reflective tidal flat, with distant columnar black smoke, tiny embers, dark sea stacks and crumbling sea fortresses on the right. A break of brilliant molten amber and white light on the low horizon under apocalyptic slate-blue stormclouds. Grim realistic weather, ocean spray and scorched bronze. No active battle or people.

### orbita.webp

Stark pristine posthuman science fiction at daybreak, a gargantuan broken pale white orbital ring arcing above a razor sharp range of high snowbound glacial peaks, with one minimal abandoned aerodynamic white observation station balanced on a tall narrow pylon on the right third, a few tiny futuristic wind turbines in the valley. Low ice fog over snow fields. Beautifully photographed stark bright winter wilderness on a remote planet. Arctic porcelain white, deep muted blue sky and soft warm sunlight, strong sense of distance.

### neon.webp

Immense cyberpunk metropolis seen from across a wide canal, strictly side view, rain at midnight. Dense layered and richly detailed high rise silhouettes with luminous windows, overhead skybridges, cables, suspended railways, bands of electric cyan and magenta neon, endless tiny glowing lights, luminous turquoise mist above water. Long beautiful neon reflections on rain-rippled black water occupy lower quarter. Very deep indigo upper sky and cobalt fog, high contrast, expensive cinematic mood. No text, no readable signs, no billboards with people.

### dunas.webp

An original cinematic 2.35:1 ultra-wide full bleed single distant environment matte painting for a tracking shot, broadside landscape. No humans, characters, text, letters, borders or letterboxing, no immediate foreground. Extreme dunes and sandstone mesas in an epic burnt crimson Mars-like desert, colossal ruined ancient arched aqueduct straddling a distant eroded red canyon off to one side. A brilliant warm sunset on the right shines through the dust and turns distant sand into luminous amber haze. Barren desert, haunting sense of ancient lost civilization. Dramatic atmospheric perspective, sophisticated cinematic realism, fine details. Luminous light mist in the lower third to allow an animated person to be composited against it later. No path.
