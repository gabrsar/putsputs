# Como tocar e configurar um visual

Abra [Opala](http://localhost:7777/?preset=shader-opal&controls=1). Na aba **Shader**, a seção **Ao vivo** traz uma dica e os controles escolhidos para o visual. No celular, role dentro do painel para ver o restante. Em Asas de luz, a dica e os botões ficam na seção **Asas**.

- **Segure** com o dedo, o mouse ou a tecla Enter ou Espaço. Solte para retomar o valor ou a animação sem gravar a mudança. Use um botão de cada vez. Na Opala, experimente Dobra para abrir as pontas e Cintilação para acender as facetas. O número indica o valor temporário. Quando aparece uma soma no MilkDrop, ela acompanha o resultado da fórmula a cada quadro.
- O histórico da imagem continua avançando. Na [Fábrica](http://localhost:7777/?preset=fabrica&controls=1), solte Eventos raros para restaurar a frequência anterior. Um evento já disparado termina naturalmente.
- Na [Catedral Infinita](http://localhost:7777/?preset=motion-study-27&controls=1), segure Luz no piso e observe a base dos arcos. Em [Bouncing Balls](http://localhost:7777/?preset=milkdrop-bouncing-balls-double-mindblob-neon&controls=1), compare Força dos vórtices em zero e em 1,75×. Em [Histórico 3D](http://localhost:7777/?preset=visual&controls=1), segure Amplitude da órbita para estabilizar a câmera sem parar o histórico.
- Para uma mudança duradoura, arraste o controle, escolha uma marca ou digite um valor. Use Shift para ajustar com precisão. Um giro completo usa um dial quando o campo é angular. Se o controle mostrar uma faixa de exploração, vá devagar nas pontas.
- Em campos com movimento, experimente uma onda senoidal. A amplitude regula a distância ao valor de base, o período regula o tempo de uma volta e a fase desloca seu começo. Volte a **Fixo** para ouvir a música com o ajuste original do controle. A modulação usa o relógio visual.
- No [Vórtice de vidro](http://localhost:7777/?preset=milkdrop-glass-eddy&controls=1), escolha **Somar** na Rotação e experimente +0,01. A fórmula continua variando. **Fixar** substitui o resultado por um número. **Fórmula** devolve o parâmetro à equação do preset. Aumente a Persistência aos poucos para alongar o rastro. A prévia de pontos indica quanto da luz anterior ainda resta.
- Alguns controles só têm efeito sob certas condições. Na Opala, ligue **Fundo espectral** antes de procurar a luz dos anéis na aba de luz. No VFD, a expansão do depósito aparece melhor em uma aproximação das letras da placa.

## Adicionar um visual

1. Registre o visual pelos meios habituais da biblioteca, do editor ou do Lab. O painel é montado por `PresetSettings.bind` e `ControlStudio`. Em GLSL, declare os controles junto à fonte. Os quatro números são mínimo, máximo, passo e padrão.

   ```glsl
   uniform float tinta; // @slider 0 1 0.01 0.2
   ```

   Use o valor no cálculo da imagem. Para alternativas discretas use `@choices` conforme o [guia do editor](README.md#shaders-glsl-editáveis). Em MilkDrop, o motor lê os parâmetros disponíveis após as equações. Em JS, forneça campos declarados e leia os números em `a.presetParams`. Código JS arbitrário só expõe os campos conhecidos do aplicativo.

2. Escolha a ordem da primeira seção e escreva a dica nos seis idiomas. Para um visual distribuído, acrescente uma linha a `profiles` em [dj-presets.js](dj-presets.js) e, se necessário, propriedades ao objeto `performance` no mesmo arquivo. Cada linha tem o formato `[id, accent, tip]`. A ordem das chaves de `accent` define a ordem dos botões. Por exemplo, `{"uniform:tinta": 0.8}` cria um gesto para a tinta. O registro é único. O módulo [dj-controls.js](dj-controls.js) também oferece o mesmo contrato para uma extensão carregada antes de abrir o preset.

   ```js
   // Exemplo de extensão JS. Use os textos localizados do próprio visual.
   PutsPerformance.register('meu-visual', {
     lead: ['raio'],
     tip: [ptBR, en, zhCN, hi, es, ar],
     fields: [{
       name: 'raio', label: 'Raio', group: 'shader', unit: '×',
       min: 0, max: 3, step: 0.05, value: 1,
       hint: 'Abra o círculo até tocar as bordas.',
       suggestions: [0, 0.5, 1, 1.5, 3], animate: true
     }],
     accent: {raio: 1.5}
   })
   // No desenho do preset, use por exemplo 120 * (a.presetParams.raio ?? 1).
   ```

   O identificador de `file:presets/meu-visual.js` é `meu-visual`. Chaves locais conservam o prefixo, como `local:test-js`. Um GLSL usaria `lead: ['uniform:tinta']` e poderia declarar `controls: {'uniform:tinta': {suggestions: [0, 0.2, 0.6, 1]}}` para enriquecer o campo existente. Em MilkDrop, use por exemplo `lead: ['milk:rot', 'milk:decay', 'milkInput']`. Cada destaque elegível recebe um botão temporário. Em `accent`, escolha um valor na faixa musical de cada campo. Atribua `0` explicitamente para interromper um movimento. Um gesto de pressão pode alterar uma contagem sem ativar a modulação contínua.

   Para somar à fórmula de rotação, use `accent: {'milk:rot': {delta: 0.018}}`. Para inverter o giro, use `{invert: 0.018}` nessa mesma chave. O valor de referência entra quando o giro está parado. Em um preset JS com equações MilkDrop, `"putsScales": {"vortexGain":["q16","q18"]}` associa um campo registrado a dois registradores usados pelas equações de pixel. O padrão de ganho é 1. Verifique os usos dos registradores no preset antes de associá-los. Consulte o exemplo de [Bouncing Balls](presets/milkdrop-bouncing-balls-double-mindblob-neon.js).

3. Para visibilidade condicional simples, use `when: {raio: {model: 2}}`. As condições em um mesmo objeto precisam valer ao mesmo tempo. Use `animate: false` em operações caras, discretas ou que recriem recursos. As faixas sugeridas, os limites técnicos, a escala, as dicas e o consumo precisam corresponder ao desenho. Preserve o valor original e as chaves salvas. Confira o efeito também em silêncio e em movimento.
4. Uma importação sem perfil recebe destaques automáticos a partir dos campos disponíveis. A descoberta permite testar imediatamente. A revisão artística é registrada ao fornecer o perfil completo. Importações particulares ficam fora da auditoria da biblioteca distribuída.

## Validar

Na raiz do repositório, com Google Chrome e as dependências do Lab instaladas, execute os comandos abaixo. Os testes do navegador usam um perfil temporário.

```sh
./dev.sh
node scripts/audit-controls.cjs
make test
node tests/dj-controls-browser.cjs
node tests/advanced-controls-browser.cjs
node tests/advanced-effects-browser.cjs --original shader-opal
node tests/advanced-effects-browser.cjs --scene=opal shader-opal
node tests/advanced-effects-browser.cjs --milk --legacy milkdrop-glass-eddy
node tests/advanced-effects-browser.cjs --scene=arches motion-study-27
node tests/advanced-effects-browser.cjs --scene=orbit visual
node tests/advanced-effects-browser.cjs --scene=vortices --milk milkdrop-bouncing-balls-double-mindblob-neon
node tests/vfd-macro-browser.cjs
```

Para gerar um inventário em JSON, passe o caminho de saída como argumento de `scripts/audit-controls.cjs`. O comando compara os registros da biblioteca com os perfis, procura nomes repetidos, intervalos inválidos, dependências ausentes, textos incompletos e indícios de consumidores ausentes. A busca por nome é uma triagem. Confirme o efeito por imagem. Os estados de MilkDrop indicam elegibilidade e podem ser restringidos pela composição e pelo quadro atual.

O teste `dj-controls-browser.cjs` cria exemplos inéditos de GLSL, JS e MilkDrop em memória, verifica a edição, o retorno ao padrão, a persistência e o isolamento. O teste `advanced-controls-browser.cjs` percorre o catálogo. Use `--variants --compare`, `--choices` ou `--activated` com `advanced-effects-browser.cjs` para explorar modelos e condições. Uma opção automática pode coincidir com uma opção fixa no primeiro quadro. Repita com outra fase ou semente.
