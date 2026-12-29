# Cor e estilo de cada visual

O menu **Cor** escolhe a paleta. O menu **Modo** ajusta o estilo, que pode mudar o movimento, a luz, a reação à música e parâmetros da própria cena. Resolução, precisão de cor, iluminação global e HDR continuam independentes.

- [Fogo com Enxofre e Braseiro](http://localhost:7777/?preset=shader-fire&preset-seed=1337&stage-palette=sulfur&stage-style=embers)
- [Terreno em Alvorada e Relevo](http://localhost:7777/?preset=terrain-history&preset-seed=1337&stage-palette=dawn&stage-style=relief)
- [Grade com Vento solar](http://localhost:7777/?preset=shader-space-grid&preset-seed=1337&stage-palette=solar&stage-style=0)
- [Desenho em cianotipia](http://localhost:7777/?preset=zen-string-spiral&zen-model=2048&preset-seed=1337&stage-palette=blueprint&stage-style=0)

## Como acrescentar um modo

Em `preset-modes.js`, declare uma entrada em `bank` com o nome do arquivo sem extensão. O exemplo abaixo usa um nome fictício. Adicione as traduções dos rótulos em `i18n.js`.

```js
'meu-visual':{
 colors:{
  night:{stops:'000000 122334 274d65 387c99 93cadd'},
  copper:{label:'Cobre',stops:'000000 432412 9b4b27 dc945f fff0c8'},
  spectrum:{label:'Espectro',native:1,swatch:'221342 512fb8 04bfd9 f5ee94'},
  gray:false
 },
 styles:{
  calm:{common:[.6,.85,.95,0,.7],shape:0},
  echo:{label:'Eco',common:[.8,1,.9,0,1],shape:0,
   native:{trailLength:.65},icon:'M2 12Q12 2 22 12Q12 22 2 12Z'}
 }
}
```

- Uma chave ausente mantém a definição comum. Uma chave existente altera só o visual em questão. Use `false` para ocultar uma opção incompatível. Preserve o Original como ponto de retorno.
- Use IDs estáveis em letras minúsculas, números e hífens. Não reordene estilos já publicados, pois os ajustes manuais usam a posição do estilo. Os links mantêm os números de 0 a 4 para os estilos globais e usam o ID para os exclusivos. A escolha local fica no registro do preset. Ao escolher novamente um modo comum, o visual volta a seguir a preferência compartilhada.
- `stops` contém cinco amostras sRGB hexadecimais, sem cerquilha, nas luminâncias 0%, 25%, 50%, 75% e 100%. A curva é aplicada na apresentação. Os dados intermediários, os desenhos acumulados e as texturas de feedback ficam intactos.
- Para pintar na origem, use um número inteiro positivo em `native` e uma amostra em `swatch`. O JavaScript recebe `a.presetParams.paletteMode`. Em GLSL, declare `uniform int iPaletteMode` para o ID ou `uniform float iPaletteMix` para interpolar de 0 a 1 quando houver uma paleta nativa. O valor 0 mantém o visual padrão. A paleta nativa substitui o filtro comum. Evite gravar pigmentos durante uma prévia.
- No estilo, `common` define velocidade, luminosidade, saturação, matiz em graus e resposta à música. `shape:0` preserva os parâmetros de geometria. `native` mapeia nomes de campos ou `uniform:Nome` para novos valores de referência. Ajustes manuais prevalecem. Para um estilo local com intensidade, use `level:true`.
- A tabela `night` associa cada cena ao ganho do estilo Noturna e, opcionalmente, à curva da paleta Noturno. O ganho é aplicado após a cor. Desenhos com fundo variável podem conservar a inversão por modelo de `paperLevel` em `preset-settings.js`.

## Validação

Inicie o servidor oficial com `bash dev.sh`. Execute os testes separadamente.

```sh
node tests/preset-modes-browser.cjs
node tests/dynamic-color-browser.cjs
node tests/dither-previews-browser.cjs
node tests/settings-levels-browser.cjs
node tests/preset-modes-catalog.cjs
```

O último comando aceita uma expressão regular de nomes. Gera em `.dev/color-audit/modes/` um JSON por entrada com os IDs na ordem da captura, uma grade WebP com estilos nas linhas e paletas nas colunas, e seis amostras temporais por estilo. A sequência usa seed 1337 e sinal sintético com silêncio, ataque, sustentação e retomada. A grade usa o renderizador de prévias e os filtros do palco. Ela permite comparar cores, mas não mede fluidez nem reproduz todas as variantes internas ou uma tela HDR física. Para testar transições e estado persistido, use também o visual aberto no Chrome.
