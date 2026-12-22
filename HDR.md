# HDR no PutsPuts

Revisão de código dos 50 presets com GLSL ou renderização WebGL própria além do VFD, e dos 61 arquivos MilkDrop. Inclui os ocultos. Os demais desenhos 2D, rascunhos locais e código de terceiros fora do catálogo não entram na contagem. A mudança de saída desta rodada se limita ao VFD.

## Primeiro piloto

Começaria com Laser e Opala. Ambos já fornecem luz antes da compressão, com picos fortes em áreas pequenas. O Laser testa emissão direta e a Opala testa reflexos, profundidade e cor. Em seguida usaria Grade para limitar áreas luminosas extensas e Odyssey para validar exposição temporal. Uma conversão que clareie o fundo, a névoa ou as legendas junto com os emissores deve ser rejeitada.

## Medição da cena

Com o servidor local ativo, rode `node tests/hdr-probe.cjs` usando o Playwright do lab-src. Chrome, qualidade 3, 512 × 288, modelo 0, três trechos sintéticos consecutivos de 30 quadros a 60 Hz. O teste lê o primeiro alvo RGBA16F de shader-finish.js antes da lente. Cada coluna de pico traz o maior canal RGB do último quadro do trecho. Área é a porcentagem de pixels com algum canal acima de 1 no terceiro quadro amostrado. A escala é própria de cada shader. Esses valores não medem nits, luminância percebida ou recorte efetivo da tela. Tempo e sinal variam juntos. Outros modelos e momentos podem ter picos diferentes.

Arquivo | Fraco | Médio | Forte | Área | Ajuste artístico
---|---:|---:|---:|---:|---
[shader-bulb-atlas.js](presets/shader-bulb-atlas.js) | 1.033 | 1.194 | 1.451 | 0.679% | Concentrar brilho nas arestas do fractal e manter legíveis as cavidades.
[shader-club-fog.js](presets/shader-club-fog.js) | 1.347 | 1.62 | 3.359 | 1.617% | Separar projetores da névoa. Deixar o volume difuso abaixo do branco.
[shader-laser.js](presets/shader-laser.js) | 1.403 | 3.164 | 4.973 | 1.729% | Priorizar o eixo fino do feixe. Reduzir a energia do halo quando o núcleo ficar intenso.
[shader-menger.frag](presets/shader-menger.frag) | 0.748 | 1.057 | 0.993 | 0% | Criar luz especular nas quinas antes de aumentar o pico. A base atual quase não ultrapassa 1.
[shader-octogram.js](presets/shader-octogram.js) | 0.62 | 0.835 | 1.078 | 0.039% | Separar os cruzamentos dos traços. Manter o desenho contínuo confortável.
[shader-opal.frag](presets/shader-opal.frag) | 2.111 | 2.48 | 3.369 | 2.302% | Preservar os reflexos nas facetas e o círculo de confusão no alfa. Comprimir por pico RGB.
[shader-space-grid.frag](presets/shader-space-grid.frag) | 0.924 | 3.125 | 4.875 | 10.971% | Reservar a faixa alta para cruzamentos. Reduzir a concentração de linhas no horizonte.
[shader-space-planes.frag](presets/shader-space-planes.frag) | 1.152 | 2.258 | 3.797 | 9.068% | Separar cristas de planos sobrepostos e limitar a soma em profundidade.
[shader-space-ring.frag](presets/shader-space-ring.frag) | 2.486 | 2.926 | 3.412 | 11.517% | Priorizar fontes pontuais no anel e reduzir o ganho nas superfícies largas.
[shader-tunnel.js](presets/shader-tunnel.js) | 1.595 | 1.741 | 1.279 | 0.413% | Realçar frisos e pontos de fuga. Compor indicadores depois da lente em branco de referência.
## Mudanças de infraestrutura

1. Extrair a apresentação WebGPU do VFD para uma saída comum. Manter detecção de tela, confirmação de modo estendido, preparação antecipada e retorno ao SDR. A ponte atual codifica até 8 em 8 bits por canal antes de decodificar em WGSL. Avaliar faixas em gradientes escuros e o custo da cópia antes de reutilizá-la em 4K. Para cenas com névoa, preferir composição e apresentação no mesmo dispositivo em float.
2. Em shader-finish.js separar a soma de cena, espalhamento e halo da função displayColor. Preservar as curvas SDR atuais. Para HDR, calibrar os meios-tons por perfil e aplicar uma única curva suave ao pico RGB, seguida da transferência sRGB estendida. Evitar comprimir cada canal de forma independente. A lente existente só roda na qualidade 3 com suporte float. Separar a escolha da saída do custo da lente para que a qualidade adaptativa não alterne o brilho.
3. Em shader-studio.js ampliar o registro @optics além dos cinco fragmentos atuais. No caminho comum, substituir o alvo RGBA8 de acabamento por RGBA16F onde houver radiância. Cada shader precisa entregar cor linear antes de clamp, gamma ou 1-exp. Um alvo float posterior não recupera informação já perdida. Texturas de áudio, índices e máscaras podem continuar inteiras.
4. Rever visual-transition.js, que copia imagens de canvas para texturas de bytes. Fazer a transição em luz linear antes da apresentação ou reduzir gradualmente a margem até SDR durante a troca. Conferir também filtros CSS de brilho e matiz, tela cheia, troca de monitor, perda de dispositivo e redução de flashes.

## Outros 40 presets

A tabela é uma revisão estática. As recomendações descrevem trabalho futuro. Em arquivos com composição aditiva, acumular luz em float antes de apresentar. Em desenhos de pigmento, preservar o branco do suporte.

Arquivo | Tratamento recomendado
---|---
[arrays.js](presets/arrays.js) | Separar reflexos do metal, iluminação difusa e neblina antes de pow.
[aurora.js](presets/aurora.js) | Usar a energia das cortinas antes da exponencial. Limitar o céu iluminado.
[cloud-creatures.js](presets/cloud-creatures.js) | Retirar o recorte do céu apenas para a luz nas bordas das nuvens.
[couch-velvet-waves.js](presets/couch-velvet-waves.js) | Separar o brilho rasante das fibras antes da raiz e do clamp.
[fft-playground.js](presets/fft-playground.js) | Manter a linha branca de referência e o fundo preto.
[fire-pilot.js](presets/fire-pilot.js) | Modificar a paleta em fire-pilot.js para destacar as brasas. Preservar o campo inteiro da simulação.
[fractal-julia.js](presets/fractal-julia.js) | Preservar tinta e opacidade. Reservar emissão para contornos em modos luminosos.
[hyperdrive.js](presets/hyperdrive.js) | RGBA16F armazena dados das pistas. Criar alvo de luz próprio antes da exponencial.
[kaleido-pintura.js](presets/kaleido-pintura.js) | Tratar a textura de papel como refletância. Manter SDR por padrão.
[mandelbrot-dive.js](presets/mandelbrot-dive.js) | Acumular as passagens de brilho em float. Proteger a leitura do centro durante o mergulho.
[mograph.js](presets/mograph.js) | Em mograph.js separar reflexo de borda, transparência do vidro e neblina.
[negroni-amber.js](presets/negroni-amber.js) | Extrair reflexos do vidro antes do clamp de film. Preservar a cor âmbar do líquido.
[organic-mycelium.js](presets/organic-mycelium.js) | A mistura ONE_MINUS_SRC_COLOR pressupõe valores limitados. Separar emissão aditiva de cobertura.
[prism-tunnel.js](presets/prism-tunnel.js) | Levar as cores anteriores à exponencial para a saída comum. Controlar a soma no centro.
[relativistic-odyssey.js](presets/relativistic-odyssey.js) | Usar os alvos float de exposição e disco. Rever cópias RGB8 do sinal, visor e ecos. Limitar alertas ao branco de referência.
[science-chladni.frag](presets/science-chladni.frag) | Manter a placa fosca e elevar só pontos especulares dos grãos.
[science-cochlea-3d.js](presets/science-cochlea-3d.js) | Separar iluminação do material e crista de ativação. Manter escala legível.
[science-cochlea.frag](presets/science-cochlea.frag) | Reservar brilho às bandas mais ativas. Preservar diferenças entre canais.
[science-duet.frag](presets/science-duet.frag) | Usar a soma anterior à exponencial. Testar coincidências dos dois sinais.
[see-sound.js](presets/see-sound.js) | Compor marcas sobre fundo difuso e preservar a leitura das formas.
[shader-aperture-run.js](presets/shader-aperture-run.js) | Acumular segmentos translúcidos em float e separar medidores da luz do túnel.
[shader-arrays.js](presets/shader-arrays.js) | Reter c antes da exponencial. Realçar reflexos locais em vez de todas as cópias.
[shader-chromatic-tide.frag](presets/shader-chromatic-tide.frag) | Separar o termo de brilho da tinta. Preservar o contraste das fibras.
[shader-electric-estuary.frag](presets/shader-electric-estuary.frag) | Distinguir luz da margem e fundo. Elevar só veios do fluxo.
[shader-fire.js](presets/shader-fire.js) | Usar light antes da exponencial. Conter a área quente e manter o vermelho das bordas.
[shader-fractal-halo.js](presets/shader-fractal-halo.js) | Rever finishLight após o alvo float. Separar núcleo do halo de baixa frequência.
[shader-luminous-corridor.js](presets/shader-luminous-corridor.js) | Conservar light antes da curva por variante. Limitar a soma junto à fuga.
[shader-nebula-drift.js](presets/shader-nebula-drift.js) | Preservar campos float até a graduação final. Reservar intensidade às estrelas.
[shader-nebula-mandala.js](presets/shader-nebula-mandala.js) | Separar picos de simetria do campo float antes de finishLight.
[shader-nebular-afterglow.js](presets/shader-nebular-afterglow.js) | Desacoplar persistência e saída em finishLight. Verificar acúmulo após silêncio.
[shader-neon-district.js](presets/shader-neon-district.js) | Separar lâmpadas da base antes da mistura screen e preservar fachadas escuras.
[shader-phosphor-current.frag](presets/shader-phosphor-current.frag) | Separar trilha e núcleo emissivo antes do framebuffer padrão.
[shader-ruin-flight.js](presets/shader-ruin-flight.js) | Compor lâmpadas em luz linear e manter ruínas e atmosfera em baixa exposição.
[shader-storm.js](presets/shader-storm.js) | Substituir o intermediário RGBA8 de cor. Limitar área e duração dos relâmpagos, sobretudo no modo reduzido.
[shader-warp-stars.js](presets/shader-warp-stars.js) | Somar estrelas em float antes da exponencial por sprite. Conter as caudas longas.
[sound-wave-field.js](presets/sound-wave-field.js) | Preservar alfa como cobertura. Adicionar luz separada só nas interseções.
[terrain-history.js](presets/terrain-history.js) | Separar céu, malha e linha geradora. Somar estrelas em float sem reiluminar linhas antigas.
[zen-harmonics.frag](presets/zen-harmonics.frag) | Manter a superfície pintada em branco difuso. Baixo retorno.
[zen-pond-garden.frag](presets/zen-pond-garden.frag) | Preservar pigmento e papel. Usar picos apenas em reflexos da água se houver máscara dedicada.
[zen-string-spiral.frag](presets/zen-string-spiral.frag) | Preservar contraste de papel e grafite. Evitar elevar o fundo branco.

## MilkDrop

Os 61 adaptadores passam pelo motor de milkdrop.js. Manter o feedback original em sua faixa de trabalho para preservar decaimento, cor e estabilidade. Criar uma saída separada antes do recorte do composite do Butterchurn. Nos casos com composite personalizado, inspecionar a última operação antes de escolher uma máscara de emissão. Nos demais, começar pela saída padrão do motor. Validar cada preset em silêncio e após 60 segundos de sinal sustentado. O inventário abaixo registra a presença de código próprio nos campos serializados. Não mede a faixa luminosa de cada animação.

Preset | Warp próprio | Composite próprio
---|---|---
[acid-wiring](presets/milkdrop-acid-wiring.js) | sim | sim
[airhandler-kali-canvas-mix](presets/milkdrop-airhandler-kali-canvas-mix.js) | sim | sim
[alien-fish-pond](presets/milkdrop-alien-fish-pond.js) | sim | sim
[alien-web-bouncer](presets/milkdrop-alien-web-bouncer.js) | sim | sim
[area-51](presets/milkdrop-area-51.js) | sim | sim
[artificial-poles](presets/milkdrop-artificial-poles.js) | — | —
[astral-projection](presets/milkdrop-astral-projection.js) | sim | sim
[atom-smasher](presets/milkdrop-atom-smasher.js) | sim | sim
[blue-light-condition](presets/milkdrop-blue-light-condition.js) | — | —
[bouncing-balls-double-mindblob-neon](presets/milkdrop-bouncing-balls-double-mindblob-neon.js) | sim | sim
[cauldron-painterly-2](presets/milkdrop-cauldron-painterly-2.js) | sim | sim
[charisma](presets/milkdrop-charisma.js) | sim | sim
[chromatic-tide](presets/milkdrop-chromatic-tide.js) | — | —
[cubetrace-v2](presets/milkdrop-cubetrace-v2.js) | — | —
[diamond-cutter-camille](presets/milkdrop-diamond-cutter-camille.js) | sim | sim
[disco-mix-4](presets/milkdrop-disco-mix-4.js) | sim | sim
[enterstate](presets/milkdrop-enterstate.js) | sim | sim
[extreme-heat](presets/milkdrop-extreme-heat.js) | sim | sim
[fractal-bloom](presets/milkdrop-fractal-bloom.js) | — | —
[fractaldrop-triple-mix](presets/milkdrop-fractaldrop-triple-mix.js) | sim | sim
[ghost-city](presets/milkdrop-ghost-city.js) | sim | sim
[glass-eddy](presets/milkdrop-glass-eddy.js) | — | —
[glowsticks-v2-05-and-proton-lights](presets/milkdrop-glowsticks-v2-05-and-proton-lights.js) | — | —
[hurricane-nightmare-posterize-mix](presets/milkdrop-hurricane-nightmare-posterize-mix.js) | — | sim
[infinity-2010-update](presets/milkdrop-infinity-2010-update.js) | sim | sim
[infused-with-the-spiral](presets/milkdrop-infused-with-the-spiral.js) | sim | sim
[jelly-showoff-parade](presets/milkdrop-jelly-showoff-parade.js) | sim | sim
[leonardo-da-vincis-balloon](presets/milkdrop-leonardo-da-vincis-balloon.js) | sim | sim
[liquid-arrows](presets/milkdrop-liquid-arrows.js) | sim | sim
[magellans-nebula](presets/milkdrop-magellans-nebula.js) | sim | sim
[mandala-chasers](presets/milkdrop-mandala-chasers.js) | — | —
[mandelbox-explorer](presets/milkdrop-mandelbox-explorer.js) | sim | sim
[mandelbox-fire](presets/milkdrop-mandelbox-fire.js) | sim | sim
[mandelbox-stepper](presets/milkdrop-mandelbox-stepper.js) | sim | sim
[mandelbulb-slideshow](presets/milkdrop-mandelbulb-slideshow.js) | sim | sim
[mashup-431](presets/milkdrop-mashup-431.js) | sim | sim
[mig-304](presets/milkdrop-mig-304.js) | sim | —
[mother-of-pearl](presets/milkdrop-mother-of-pearl.js) | sim | sim
[neon-mindblob-grafitti](presets/milkdrop-neon-mindblob-grafitti.js) | sim | sim
[oozing-resistance](presets/milkdrop-oozing-resistance.js) | — | —
[potion-of-spirits](presets/milkdrop-potion-of-spirits.js) | — | —
[rewop](presets/milkdrop-rewop.js) | — | —
[sawtooth-grin-roam](presets/milkdrop-sawtooth-grin-roam.js) | sim | sim
[skylight-stained-glass-majesty](presets/milkdrop-skylight-stained-glass-majesty.js) | — | —
[smashing-fractals-acid-etching](presets/milkdrop-smashing-fractals-acid-etching.js) | sim | sim
[songflower-moss-posy](presets/milkdrop-songflower-moss-posy.js) | — | —
[star-nova-v7b](presets/milkdrop-star-nova-v7b.js) | sim | sim
[star-ornament](presets/milkdrop-star-ornament.js) | — | —
[sunflower-passion-enlightment-mix](presets/milkdrop-sunflower-passion-enlightment-mix.js) | sim | sim
[swing-out-on-the-spiral](presets/milkdrop-swing-out-on-the-spiral.js) | sim | sim
[the-bridge-of-khazad-dum](presets/milkdrop-the-bridge-of-khazad-dum.js) | sim | sim
[the-neverending-explosion-of-red-liquid-fire](presets/milkdrop-the-neverending-explosion-of-red-liquid-fire.js) | sim | sim
[thumb-drum](presets/milkdrop-thumb-drum.js) | sim | sim
[thumbdrum-tokamak](presets/milkdrop-thumbdrum-tokamak.js) | sim | sim
[tokamak-witchery](presets/milkdrop-tokamak-witchery.js) | sim | sim
[true-visionary-final-mix](presets/milkdrop-true-visionary-final-mix.js) | sim | sim
[unified-drag-2](presets/milkdrop-unified-drag-2.js) | — | —
[vector-exp-1](presets/milkdrop-vector-exp-1.js) | sim | sim
[what-is-the-matrix](presets/milkdrop-what-is-the-matrix.js) | sim | sim
[witchcraft-reloaded](presets/milkdrop-witchcraft-reloaded.js) | sim | sim
[wormhole-pillars-hall-of-shadows](presets/milkdrop-wormhole-pillars-hall-of-shadows.js) | — | —

## Critérios de aprovação

Comparar o mesmo instante com seed fixa em SDR e HDR. Medir picos, percentis 95 e 99,9, área acima do branco e brilho médio antes e depois da lente. Conferir detalhe, matiz e conforto em cenas escuras, flashes e transições. Verificar em tela HDR física com branco de referência e filtros neutros. Repetir em 1440p e 4K, incluindo custo de transferência, memória e tempo de quadro. Nenhuma medição interna confirma brilho físico.
