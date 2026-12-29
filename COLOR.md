# Cor do palco

A saída comum de ShaderStudio e drawFinishedShader usa as primárias sRGB. Aumentar a precisão não muda a paleta para Display P3. Luz linear só entra na óptica quando o programa já oferece esse contrato. Nos demais programas, o RGB é tratado como cor de exibição. O acabamento mantém a curva original em SDR, com ruído espacial fixo de até meio nível na quantização de 8 bits. Na saída estendida, limita suavemente os excessos e aproveita os destaques anteriores à compressão da óptica. Uma fonte que já cortou os destaques não recupera a radiância original.

## O que entra automaticamente

- GLSL ES 3.00 com uma saída simples `out vec4` recebe o acabamento na escrita final. O editor conserva o texto do usuário. Passes de dados, profundidade no alfa e buffers intermediários não recebem dithering. Programas fora desse contrato mantêm o caminho próprio.
- Nos renderizadores JS, use um contexto WebGL 2 com alfa disponível, saída final opaca e `a.drawFinishedShader(surface,w,h,a,name)` para o acabamento existente. Para uma apresentação direta, chame `a.presentWebGL(canvas)`. A troca de formato do WebGL exige alfa disponível. Uma composição com transparência deve manter o alfa de destino quando ele representa um fundo opaco.
- Canvas 2D e p5 podem obter backing store float16 na criação quando há indicação de alta precisão e memória suficiente. A transferência continua SDR. As transições, miniaturas e gravações usam a faixa SDR. Os renderizadores independentes, inclusive o feedback MilkDrop, precisam preservar luz na origem para oferecer HDR.
- O modo automático observa a indicação de alcance dinâmico da tela a cada desenho. Para HDR, confirma uma transferência de teste RGBA16F até uma textura WebGPU rgba16float com toneMapping extended. O teste lê um pixel na inicialização. O caminho normal faz uma cópia GPU por imagem nova em HDR. Falta de suporte, qualidade mínima ou orçamento insuficiente preservam a apresentação SDR. O modo de 2D é escolhido apenas ao criar o contexto.
- Na apresentação em 16 bits, o navegador e o sistema escolhem como enviar a imagem ao painel. O diagnóstico não determina quantos bits atravessam a conexão nem quantos nits a tela reproduz.

## Diagnóstico e testes

Use `StageColor.diagnostics()` no console do palco. `extended` indica que o canvas WebGPU estendido está em uso. `highRange` informa a resposta do navegador à media query. `physicalBits` permanece desconhecido. Para comparar no mesmo preset, acrescente `&color=sdr`, `&color=compat`, `&color=float` ou `&color=hdr` ao link. O último permite testar a transferência mesmo em monitor SDR. Nenhuma opção ignora a falta de suporte. O modo compat desliga a precisão adicional do acabamento e o novo dithering, mantendo a óptica preexistente.

Com o servidor oficial ativo, execute separadamente:

```sh
node tests/stage-color-browser.cjs
node tests/color-catalog.cjs compat
node tests/color-catalog.cjs after
node tests/color-catalog.cjs extended
STAGE_COLOR=hdr SIZE=3840x2160 node tests/performance-browser.cjs shader-menger shader-laser motion-study-01
```

A auditoria percorre as entradas locais de presetLibrary, incluindo aliases. Grava quadros SDR e medidas em .dev/color-audit. A medição extended lê o buffer de saída WebGL diretamente nos programas gerenciados. O teste de navegador verifica separadamente o canvas WebGPU, as rampas, o redimensionamento, a troca de monitor simulada e a recuperação de contexto. Para validação física, compare o mesmo sinal e seed com e sem HDR em uma tela calibrada. Observe o brilho relativo dos destaques, tons médios, pretos e estabilidade durante trocas de preset.

Referências técnicas em [WebGL drawingBufferStorage](https://registry.khronos.org/webgl/specs/latest/1.0/) e [WebGPU canvas tone mapping](https://developer.chrome.com/blog/new-in-webgpu-129).
