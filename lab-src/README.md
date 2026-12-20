# MilkDrop Lab

Ambiente local para escrever presets MilkDrop e experimentar com EEL, feedback, áudio e GLSL. A interface e os exercícios estão em português. As abas usam os nomes dos blocos do preset.

## Executar no PutsPuts

Abra [MilkDrop Lab](http://localhost:7777/lab/) no servidor local do PutsPuts. O site usa o build estático em `lab/`. Para atualizar o build após editar as fontes em `lab-src/`, execute `npm ci --prefix lab-src` e `make lab` na raiz do PutsPuts.

Os presets com uma versão válida ficam na biblioteca MilkDrop do PutsPuts, no mesmo navegador. **Exportar → Preparar publicação** grava uma cópia validada no catálogo estático `presets/lab-catalog.js`. A versão pronta para publicação tem o link `/?preset=lab-<id>`. Para carregar no novo endereço um preset salvo no Lab antigo da porta 7778, exporte seu JSON no Lab antigo e importe-o em **Importar**.

Execute `npm --prefix lab-src test` para os testes unitários. Com o servidor local do PutsPuts em execução, use `npm --prefix lab-src run test:browser` após instalar o Chromium do Playwright. Para usar o Chrome instalado, defina `MILKDROP_CHROME_CHANNEL=chrome`.

## Experimentar

### Encontrar fórmulas

Em **Referência → Documentação**, use **EEL** para as equações e **GLSL** para os shaders. **Variáveis** reúne parâmetros, entradas de áudio e registradores. A busca percorre todos os grupos e aceita termos sem acento, como `angulo` e `distorcao`. Passe o cursor sobre uma função no catálogo, no editor ou na equação de um bloco para conferir a sintaxe, a explicação e uma chamada de exemplo. As curvas em miniatura ilustram o formato da função em uma faixa de entrada, com escala própria para cada desenho.

### Compor com blocos

1. Selecione **Blocos → Por frame** e adicione **Zoom nos graves** e **Giro suave**. Com **Ao vivo** ligado, ajuste os controles e acompanhe o preview. Em **Manual**, clique em **Aplicar**.
2. Escolha o parâmetro de saída no topo do bloco. **Sinal** fornece a entrada, **Curva** a transforma e **Intensidade** escala o resultado. **Somar** acrescenta esse resultado ao valor atual, **Multiplicar** usa o fator 1 + resultado e **Definir** substitui o valor.
3. Arraste pela alça ou use as setas para mudar a ordem. Use o botão de energia para desligar um efeito temporariamente. Em **Na malha**, experimente **Anéis** para aplicar uma transformação por vértice.
4. Clique em um nome na equação para abrir a documentação ou use **Ver código** para editar a página EEL. Cada bloco é uma linha com o comentário `// @bloco`. O Lab lê essas linhas do próprio rascunho, inclusive após recarregar ou importar o JSON. Remover o marcador ou escrever uma expressão fora dos padrões disponíveis mantém a linha como código livre. As demais equações, formas, ondas e shaders continuam acessíveis em **Abas** e **Página única**.

### Outros controles

- Arraste as divisórias para dimensionar os painéis. Use **Painéis** no topo para alternar sua visibilidade e abrir o histórico ou os exercícios. O botão de maximizar deixa o preview ocupar toda a área de trabalho.
- O editor atualiza o preview após 480 ms em **Ao vivo**. Use **Aplicar**, **Cmd+Enter** ou **Ctrl+Enter** no modo manual. Em caso de erro, a última versão válida continua no preview. A lista de erros volta à aba correspondente e o Monaco marca a linha.
- No menu **Ações do código**, os botões **Copiar todo o código**, **Copiar como Markdown** e **Salvar código como texto** usam o rascunho completo, incluindo blocos recolhidos. O texto inclui divisórias para as seções e os slots. A opção Markdown copia o texto dentro de um bloco de código. Para exportar um preset importável, use o menu **Exportar**.
- **Página única** reúne o código em uma página rolável com uma divisória por seção. Clique no cabeçalho para recolher ou expandir cada seção, slot ou bloco. **Expandir seções** abre as oito seções principais e **Recolher tudo** volta à visão geral. As abas e a página única compartilham o mesmo rascunho.
- Passe o cursor sobre um literal numérico para ajustar seu slider ou digitar um valor exato. **Restaurar** recupera o texto original da interação. Sobre uma função com alternativas compatíveis, passe o cursor pelos botões para experimentar no render. Sair da lista restaura o preset que estava renderizando. Clique para trocar o nome no código. Em modo Manual, clique em **Aplicar** para aplicar a edição ao preview. **Modular valor…** envolve uma constante EEL em uma expressão com seno ou um nível de áudio. Os controles funcionam em Abas e Página única. Use **Alt+Enter** (Option+Enter no Mac) com o cursor sobre o token para acessá-los pelo teclado. O ícone de sliders desativa a interação por hover. No modo ao vivo, o preview recebe alterações durante o arraste e confirma a versão final ao soltar. A manipulação direta do código se inspira nos [sliders do Strudel](https://live.strudel.cc/reference/#slider).
- Use os slots de shapes e waves para editar os parâmetros base e cada bloco de equações. O botão de chaves formata o bloco atual. O autocomplete e as dicas do Monaco usam a referência local.
- Os blocos de parâmetros base exibem em verde-água os padrões herdados do Butterchurn. Clique em uma linha para inserir o parâmetro no preset e selecionar seu valor. Apague a atribuição para voltar ao padrão herdado. **Com valor** filtra a lista de parâmetros definidos e herdados. **Aplicar neutros** ajusta os valores do bloco base aberto, inclusive os herdados, para escalas unitárias, efeitos opcionais desligados e centros em 0.5. Formas e ondas personalizadas começam desligadas com geometria válida. Use Cmd+Z ou Ctrl+Z para desfazer.
- Clique em um token reconhecido para abrir sua referência. Os exemplos usam a aba correspondente. Exemplos EEL são adicionados ao bloco, parâmetros base são atualizados pelo nome e exemplos GLSL substituem o shader atual.
- **Inspecionar** mostra o estado per-frame lido da engine e permite acompanhar variáveis próprias do pool. Os sliders alteram os parâmetros base. Uma equação do preset pode substituí-los em tempo de execução.
- **Limpar feedback** limpa os buffers ping-pong, o buffer de saída e as texturas de blur. **Reiniciar** volta o relógio a zero e recria os pools EEL do preset aplicado. Velocidade escala o relógio da animação. Uma equação que usa `frame` ou avanço fixo por atualização continua dependendo da taxa de renderização.
- A sobreposição da malha mostra as coordenadas UV que a engine calculou para os 49 × 37 vértices. A resolução e o FPS exibidos são medidos na renderização atual.
- Use **Gráficos de áudio** para abrir ou recolher a forma de onda e o espectro. O áudio sintético gera amostras PCM silenciosas para análise. Arquivos locais tocam pelo navegador, com opção de silenciar a saída. O microfone requer permissão e é usado apenas para análise, sem monitoração no alto-falante. A simulação manual injeta `bass`, `mid` e `treb` antes das equações e disponibiliza amostras derivadas para as ondas. Os níveis `*_att` são suavizados. Os gráficos atualizam até 30 vezes por segundo sem refazer a interface do editor. Ao pausar o preview, a análise permanece no último frame de áudio processado.
- A trilha contém 14 exercícios. Carregar o preset inicial ou a solução cria um novo preset local. As soluções ficam recolhidas ao abrir a respectiva aula.
- O rascunho, o preset selecionado e até 30 revisões aplicadas por preset são armazenados em `localStorage`. Durante a edição, as mudanças são agrupadas em um salvamento a cada 5 segundos. Ao sair da página ou trocar de aba do navegador, o Lab grava o que estiver pendente. O histórico pode restaurar uma revisão, e o JSON serve como cópia portátil.

## Compatibilidade e fontes

A engine está fixada em **Butterchurn 3.0.0-beta.5**, commit `63e587a7ba3093382e456cce4538e70babcd7197`, e o compilador em **eel-wasm 0.0.16**. O Lab usa o caminho EEL/WASM para as equações gerais, quatro formas e quatro ondas. A validação EEL usa o mesmo compilador. A validação GLSL consulta o status de compilação e vinculação dos programas construídos pelo Butterchurn, mapeando as linhas do shader de volta para a aba. O adaptador usa detalhes privados dessa versão para diagnóstico GLSL, inspeção, relógio, simulação de bandas, feedback e malha. Ao atualizar o Butterchurn, valide esses pontos com os testes de integração. [API e código do Butterchurn](https://github.com/jberg/butterchurn/tree/63e587a7ba3093382e456cce4538e70babcd7197) · [Compilador eel-wasm](https://github.com/captbaritone/eel-wasm)

As equações per-pixel são chamadas por **vértice** da malha. Warp e composite são executados por fragmento. O warp lê o feedback anterior. Composite aplica a transformação final para exibição. O MilkDrop 2 original usa HLSL e o Butterchurn monta wrappers GLSL ES 3.00 sobre WebGL2. Passe dados pelos registradores `q1` a `q32` e mantenha acumuladores em variáveis próprias de cada pool. `monitor`, `red_blue`, extensões MilkDrop 3 e texturas externas de disco não são implementados pelo Lab. O inspetor lê valores globais do frame e do pool per-frame. A interface não oferece inspeção de invocações individuais de vértice, forma, ponto ou fragmento. [Guia de autoria do MilkDrop 2, de Ryan Geiss](https://www.geisswerks.com/hosted/milkdrop2/milkdrop_preset_authoring.html)

O JSON exportado usa `baseVals`, `init_eqs_eel`, `frame_eqs_eel`, `pixel_eqs_eel`, `shapes`, `waves`, `warp` e `comp`. A importação aceita este formato e arquivos do conversor antigo que incluem os blocos originais de EEL em `presetParts`. JSON que contém somente equações já traduzidas para JavaScript requer o arquivo .milk original ou uma exportação EEL. Scripts JS importados não são executados.

A conversão de .milk cobre os parâmetros reconhecidos pelo Butterchurn, equações numeradas de MilkDrop 1/2, shapes, waves e shaders HLSL que o conversor local consegue traduzir. Preserve o arquivo original se ele incluir metadados ou recursos específicos de outra engine. A exportação .milk é oferecida para presets com os dois shaders vazios. Use JSON para gravar shaders GLSL. [Formato e conversor de Jordan Berg](https://github.com/jberg/milkdrop-preset-converter)
