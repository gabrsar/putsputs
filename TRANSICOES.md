# PutsPuts · Direção de continuidade audiovisual

## Prompt de trabalho

Atue como diretor de arte, motion designer e engenheiro de renderização em tempo real. Conduza o trabalho da investigação até a implementação, revisão em movimento e medição no aplicativo real. Leia AGENTS.md, preserve alterações locais e mantenha o palco em primeiro plano. Não publique.

Se os presets são palavras, a transição é o que torna o texto agradável de ler. A próxima cena deve parecer que já existia antes de chegarmos. A música continua durante toda a troca. O espectador precisa sentir prazer em descobrir a próxima forma.

### 1. Faça o destino chegar vivo

Registre uma linha de base. Siga a seleção pela biblioteca, compilação, apresentação, primeiro frame útil, estabilização e descarte. Inspecione app.js, visual-transition.js, preset-settings.js, shader-host.js, feedback-compositor.js, render-quality.js e os presets temporais. Diferencie tempo de carregamento, maturidade visual e custo por frame. Corrija primeiro as esperas e reinicializações visíveis.

Reconstrua o Terrain com histórico musical limitado e amostras datadas. Preserve cor e relevo das linhas gravadas. Quando o histórico acabar, complete o horizonte com relevo procedural coerente, sem inventar ataques musicais. Para partículas, rastros e feedback, escolha entre distribuição madura, reconstrução e simulação antecipada sob orçamento. Preserve a cena anterior durante a preparação. Respeite o silêncio e o minimalismo do FFT Playground.

### 2. Coreografe a passagem e as variações

Estude a continuidade de câmera do cinema, o morph de apresentações, a composição em camadas do After Effects e as passagens ao vivo de VJs. Prototipe dissolução perceptual, viagem de câmera, revelação por luz, fluxo orgânico e correspondência de formas. Compare o começo, o meio e a saída. Descarte efeitos que roubem a atenção, produzam flashes, bordas, cinza, duplicação confusa ou movimento gratuito.

Preserve estado, fase, câmera e memória quando possível. Anime matiz pelo percurso curto, escalas positivas de modo proporcional e controles contínuos com aceleração suave. Trate modos discretos com passagem visual. Ao interromper, retome da composição visível e termine exatamente nos valores escolhidos. Respeite movimento reduzido, controles manuais e preferências salvas.

### 3. Escolha com intenção

Use características de origem e destino, energia e confiança de a.rhythm. Dê espaço a passagens discretas, reserve movimentos de câmera a cenas compatíveis. Nunca segure um comando manual à espera do beat. Na ausência de pulso confiável use tempo contínuo. Evite roleta de efeitos e controles desnecessários.

### 4. Assista, meça, refine

Teste A→B→C, A→B→A, dez comandos rápidos, troca de modelo e estilo, redimensionamento, áudio interrompido, silêncio, música lenta e rápida, erro de compilação e recuperação. Inclua 2D, WebGL, partículas, feedback, Terrain e shaders pesados. Compare gravações sob condições equivalentes, em tempo real e quadro a quadro. Meça resposta, duração, P50/P95/P99/máximo, frames perdidos, luminosidade, memória e liberação de recursos. Busque 60 fps em 4K e registre resolução interna e limites reais. Documente resultados, decisões, testes reproduzíveis e pendências.

A pergunta de aprovação é se trocaríamos de preset com orgulho diante de milhares de pessoas e se o próprio instante da troca mereceria ser visto de novo.

## Registro da implementação local

O compositor em `visual-transition.js` prepara um passe mínimo de WebGL em tempo ocioso. A função `direction` escolhe a passagem a partir dos nomes das duas cenas. Presets com profundidade compatível recebem movimento de câmera em espaço de tela. Formas radiais podem abrir pelo centro. Um único cenário com profundidade favorece uma frente suave. Outras combinações usam dissolução. Interrupções e FFT priorizam discrição. O ritmo ajusta a duração em até 15% quando a confiança chega a 0,55. O comando começa sem aguardar a batida. Em telas grandes sob carga persistente, a origem pode atualizar em frames alternados. A composição WebGL tem teto de 2.073.600 pixels. A alternativa em Canvas 2D usa opacidade.

Para incluir outro preset, teste primeiro a dissolução padrão. Se houver eixo de profundidade ou simetria radial, avalie a inclusão em `direction` nas duas direções. Para preparação antecipada, use a diretiva `@putsputs-prepare-stage`, inicialize recursos com `s.preparing` sem desenhar no palco e forneça `s.dispose`. O vetor `a.visualHistory` contém até 290 amostras de análise em memória, sem gravação de áudio, com janela de 24 segundos de tempo visual. Leia as amostras em ordem sem alterar seus objetos. O Terrain reconstrói só as linhas e usa relevo procedural fixo no intervalo restante. O AVS Roto Feedback prepara dez contornos em resolução geométrica reduzida. Outros presets mantêm seus próprios mecanismos de inicialização.

As variações usam 780 ms, interpolação proporcional de velocidade e zoom e o arco curto de matiz. Modelos discretos usam a imagem anterior por 680 ms com aproximação de 3,2%. Uma interrupção incorpora a camada ainda visível. Os modos discretos internos de parâmetros mudam na metade da curva. Nenhum novo controle foi acrescentado.

### Medição de referência

Chrome local, perfil temporário, demo sintética, janela de medição do comando até o fim da passagem. Intervalos de requestAnimationFrame em ms. Cada coluna representa uma execução. A resolução é a do palco. A qualidade interna continua adaptativa.

| Destino em sequência | 960 × 540 antes, P95 / máx. | 960 × 540 depois, P95 / máx. | 3840 × 2160 depois, P95 / máx. |
| --- | --- | --- | --- |
| FFT Playground | 18 / 111 | 19 / 29 | 18 / 20 |
| Chromatic Tide | 17 / 30 | 19 / 20 | 18 / 20 |
| Terrain | 18 / 33 | 18 / 27 | 18 / 30 |
| Analog Rhythm | 17 / 96 | 18 / 40 | 18 / 38 |
| Terrain | 17 / 29 | 18 / 26 | 18 / 26 |

A mediana ficou em 17 ms. A amostra de cada passagem teve menos de 100 intervalos, portanto P99 pelo método de posição superior coincide com o máximo. Os picos variaram entre rodadas. Em uma execução anterior, o palco 4K chegou a 130 ms. Esses dados não garantem 60 fps em todas as máquinas. A prévia foi gravada separadamente e não serve para medir FPS.

Execute `node --test tests/*.test.cjs` e, com o servidor oficial ativo e o Chrome disponível, `node tests/continuity-browser.cjs`. Este último provoca um erro de compilação intencional em perfil temporário e alterna FFT, Prism Tunnel e Terrain. A memória registrada pelo DevTools cobre o heap e os buffers reportados pelo navegador. A alocação de GPU precisa de verificação separada.

A validação adicional incluiu troca rápida de dez cenas, redimensionamento, mudança de modelo interrompida, Calma → Viva → Original e pulsos sintéticos de 78 e 150 BPM. A confiança dos pulsos curtos ficou abaixo do limiar. O ajuste por BPM com confiança alta foi exercitado em teste unitário. Ainda cabe validar apresentações longas com repertório real, combinações não ensaiadas, fullscreen e hardware de menor capacidade.
