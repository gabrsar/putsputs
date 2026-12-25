# PutsPuts · estudo de aparelhos e prompt de direção

## Leitura das 16 fotos

A numeração segue a ordem dos anexos. As interpretações são originais. Os nomes curtos identificam as placas no PutsPuts. Os links abrem o servidor local.

| Foto | O que vale preservar | Interpretação implementada |
|---|---|---|
| 1 | Aiwa com dois planos que se curvam em sentidos opostos | [Prism 70](http://localhost:7777/?preset=vfd&vfd-model=prism) com espectro curvo e dois arcos de nível |
| 2 | Dois módulos, um em leque e outro com análise central | [Fan 78](http://localhost:7777/?preset=vfd&vfd-model=fan) e [Dual 88](http://localhost:7777/?preset=vfd&vfd-model=duplex) |
| 3 | Escalas em arco com raios estreitos | [Silver 80](http://localhost:7777/?preset=vfd&vfd-model=silver) com retenção de pico |
| 4 | Detalhe do mesmo Aiwa da foto 1, com trilhas azuis e zonas de pico | [Prism 70](http://localhost:7777/?preset=vfd&vfd-model=prism) com picos destacados sobre as colunas azuis |
| 5 | Perspectiva dupla, como teto e piso em torno de uma linha de texto | [Prism 70](http://localhost:7777/?preset=vfd&vfd-model=prism) reúne a legenda em matriz e os bancos de EQ e DSP |
| 6 | Cinco colunas verde-limão com linhas finas | [Mini 5](http://localhost:7777/?preset=vfd&vfd-model=five) |
| 7 | Receiver JVC largo, com três áreas de leitura em âmbar | [RX 90](http://localhost:7777/?preset=vfd&vfd-model=receiver) |
| 8 | JVC compacto com cristal líquido e luz lateral | [UX 46](http://localhost:7777/?preset=vfd&vfd-model=amber) com máscara escura sobre difusor |
| 9 | Sintonizador verde com escala linear fina e visor numérico | [Quartz 50](http://localhost:7777/?preset=vfd&vfd-model=tuner) |
| 10 | Disco de canais separado do analisador | [DSP 90](http://localhost:7777/?preset=vfd&vfd-model=surround) |
| 11 | Kenwood com barras em perspectiva e texto de pontos | [Prism 70](http://localhost:7777/?preset=vfd&vfd-model=prism) |
| 12 | Pioneer preto largo com alfanuméricos, matriz azul e indicador âmbar | [DIN 80](http://localhost:7777/?preset=vfd&vfd-model=wide) |
| 13 | Pioneer vermelho com setas diagonais e setores radiais | [Red X](http://localhost:7777/?preset=vfd&vfd-model=crimson) |
| 14 | Analisador azul com régua e leitura de banda larga separada | [Blue 14](http://localhost:7777/?preset=vfd&vfd-model=azure) com 14 bandas em vez das 12 da foto |
| 15 e 16 | O mesmo aparelho visto de dois ângulos, com tubo verde e medidores laterais | [Scope 76](http://localhost:7777/?preset=vfd&vfd-model=scope) com traço XY e dois leques |

[Torre](http://localhost:7777/?preset=vfd&vfd-model=tower) mede L/R. [Torre 10](http://localhost:7777/?preset=vfd&vfd-model=bank) distribui as frequências em dez colunas. [Studio](http://localhost:7777/?preset=vfd&vfd-model=studio) e [Nocturne](http://localhost:7777/?preset=vfd&vfd-model=nocturne) compartilham o mecanismo de VU com mostradores claro e escuro.

## Prompt reutilizável

> Atue como designer industrial de áudio doméstico japonês, engenheiro de instrumentação e artista técnico. Inspecione o PutsPuts em execução, as 16 fotos e os arquivos vfd-core.js, vfd-plates.js, vfd-optics.js, vfd-output.js e preset-settings.js. Compare as placas existentes com a tabela acima. Registre quais diferenças vêm da geometria, do movimento, da óptica e da informação exibida. Agrupe fotos do mesmo equipamento. Preserve as decisões que tornam cada aparelho reconhecível em miniatura.
>
> Escolha três lacunas com impacto perceptível, implemente uma solução para cada uma e mostre comparações visuais. Investigue primeiro estes cruzamentos ainda em aberto.
>
> 1. Combine o tubo XY da Scope 76 com os dois movimentos mecânicos do Studio. Use um único sinal estéreo para os três instrumentos. Compare mono, canais em oposição e silêncio. A persistência do traço deve cair suavemente enquanto os ponteiros voltam ao batente.
> 2. Combine o LCD do UX 46 com a geometria de cinco bandas do Mini 5. Modele ângulo de leitura, contraste de polarização, tempo de resposta com temperatura e lâmpadas laterais com envelhecimento independente. No escuro, teste a leitura com as lâmpadas desligadas.
> 3. Combine a curvatura do Prism 70 com a escala do Blue 14. Preserve a legibilidade dos rótulos e diferencie nível atual, pico retido e memória espectral. Explore uma segunda fileira que indique a energia média dos últimos segundos.
>
> Use marcas de escala coerentes com o sinal que as alimenta. Evite simular estações, números de faixas e funções inexistentes. Quando houver relógio, integre os dígitos à composição. Use a matriz para metadados. Evite marcas comerciais, interfaces flutuantes e movimentos de câmera. Preserve o preto, a carcaça discreta, a luz indireta e a intensidade do fósforo. Diferencie material impresso, tinta, metal, vidro, LCD e emissão. Mantenha os efeitos opcionais, as paletas, os links antigos, o modo de movimento reduzido e os níveis de zoom fixos e o sorteio de níveis intermediários.
>
> Reaproveite a análise de áudio e o compositor compartilhado. Faça testes com áudio sintético e semente fixa. Inspecione as placas a 25%, 50% e 100%, em silêncio e sob carga. Verifique trocas, telas estreitas, tela cheia, SDR e a disponibilidade real de HDR. Meça o custo em 1440p e 4K. Entregue código funcional, testes, imagens comparáveis e uma lista honesta das aproximações físicas.
