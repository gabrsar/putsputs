# PutsPuts — uso, satisfação e erros

## Auditoria de 23 de dezembro de 2026

A conta **PutsPuts 421484575** usa a propriedade **PutsPuts 570872699**, fluxo web 16573175033 e destino `G-CX70ZVEJPF`. O ID confere com o contêiner público. Em [Definições personalizadas](https://analytics.google.com/analytics/web/#/a421484575p570872699/admin/customdefinitions/hub), foram conferidas 12 dimensões de evento e 3 métricas. A medição otimizada mantém os carregamentos de página. A opção de gerar pageviews por mudança no histórico foi desligada porque `replaceState` reflete o preset e os ajustes.

No [relatório de eventos](https://analytics.google.com/analytics/web/#/a421484575p570872699/reports/explorer?params=_u..nav%3Dmaui&ruid=top-events,business-objectives,examine-user-behavior&collectionId=business-objectives&r=top-events), de 25 de novembro a 22 de dezembro de 2026, houve 6.142 eventos e 106 usuários totais. O relatório agrega versões diferentes do app.

| Evento | Ocorrências | Usuários totais |
|---|---:|---:|
| page_view | 1.615 | 105 |
| session_start | 149 | 104 |
| app_ready | 95 | 60 |
| visual_select | 974 | 61 |
| visual_ready | 951 | 60 |
| visual_end | 916 | 52 |
| audio_request | 152 | 56 |
| audio_live | 87 | 52 |
| experience_active | 54 | 34 |
| favorite_change | 4 | 3 |
| feedback_shown | 2 | 2 |
| visual_share | 2 | 2 |
| app_error | 43 | 15 |

Não houve `feedback_answer` no relatório. As quatro mudanças de favorito podem incluir remoções. O histórico agregado não permite recuperar o saldo nem o tempo por shader. A diferença de 35 entre inícios e encerramentos não identifica a causa nem prova perda de eventos. Exposições podem atravessar a janela do relatório ou ser interrompidas.

## Como analisar os visuais

Em Explorar, use uma tabela de formato livre com **Visual ou shader** nas linhas. Filtre o nome do evento conforme a pergunta. Use a mesma janela e versão para comparar os visuais. Os [campos de evento](https://support.google.com/analytics/answer/14239696?hl=pt-BR) e [métricas](https://support.google.com/analytics/answer/14239619?hl=pt-BR) podem levar de 24 a 48 horas após cadastro e envio para aparecer. A nova métrica `active_seconds` depende da publicação do código.

| Pergunta | Filtro e leitura |
|---|---|
| Quais visuais chegaram ao palco? | `visual_ready`, contagem de eventos e usuários. Separe a origem da seleção. `resume` marca retorno à aba ou fim da introdução. |
| Quanto tempo ficaram visíveis? | `visual_end` com `in_tutorial=0`. Some **Tempo visível do visual**. Divida pela contagem do mesmo evento para a média por intervalo encerrado. |
| Quanto tempo tiveram áudio? | No mesmo filtro, some **Tempo ativo com áudio**. A razão entre tempo ativo e visível mede a fração do intervalo com sinal. |
| Quais ganharam estrelas? | `favorite_change` por **Resultado da ação**. Mostre `added` e `removed` separados. A diferença é a variação observada, sem informar quantos favoritos ainda estão salvos. `radio_favorite_change` é independente. |
| As pessoas curtiram? | `feedback_answer` com `yes` dividido pelo total de respostas. Mostre também respostas por `feedback_shown`. Sem respostas, a taxa fica indefinida. |
| Quem alcançou os marcos? | `experience_active` por **Marco de uso em segundos**. Compare 30 e 120 separadamente. Somá-los superestima o tempo. |
| Onde há falhas? | `app_error` por **Código do erro**, **Versão do app** e visual. Use usuários afetados e contagens. |

As dimensões são `visual_id`, `result`, `selection_kind`, `audio_kind`, `error_code`, `measurement_mode`, `entry_kind`, `build_id`, `fps_band`, `width_band`, `in_tutorial` e `seconds`. As métricas são `visible_seconds` e `active_seconds` em segundos, além de `wait_ms` em milissegundos.

## Tempo por shader, variação, efeito e fonte

Para ordenar os shaders por tempo, use `usage_slice` e some `duration_seconds`. Para calcular a permanência média, use intervalos completos. Uma pessoa que mantém o mesmo shader e troca o áudio gera dois trechos e uma exposição. **Filtre sempre um evento por vez**. Somar os três eventos novos ou misturá-los com `visual_end` multiplica o tempo.

| Evento | Quando é enviado | O que representa |
|---|---|---|
| `visual_end` | Troca de visual, mudança de fase do tutorial, ocultação, saída ou parada | Exposição original com `visible_seconds` e `active_seconds`. Acrescenta `duration_band` e `end_reason`. Para uso normal filtre `in_tutorial=0`. |
| `usage_slice` | Mudança de modelo, variante principal, estilo, fonte ou forma de início, fim da exposição ou a cada 120 s de configuração estável | Trecho exclusivo de tempo por `visual_id`, `variant_id`, `model_id`, `style_id`, `audio_kind` e suas origens. |
| `effect_slice` | Mesmos limites e também quando o próprio interruptor muda ou deixa de estar disponível | Trecho de um único `effect_id`. Para tempo ligado filtre `effect_state=on`. Para tempo disponível inclua também `off`. Dois efeitos podem cobrir os mesmos segundos. |
| `usage_end` | Fim de um uso contínuo | Uma utilização por item de `use_kind`, com seu ID, origem, duração e motivo do encerramento. Os envios periódicos não criam utilizações. A fonte pode atravessar vários shaders e recebe `visual_id=all`. |

Cada evento novo usa três métricas em segundos. `duration_seconds` mede o tempo com aba visível desde a apresentação. `signal_seconds` mede tempo com sinal de áudio elegível. `quiet_seconds` inclui pausa, silêncio, mudo e ausência de áudio efetivo. A biblioteca e lacunas de renderização acima de 1 s podem deixar tempo sem classificação. Para analisar apenas silêncio com uma fonte selecionada, exclua `audio_kind=none`. Uma prévia de áudio não inicia uso de uma nova fonte. O tutorial fica fora dos três eventos. Cada aba tem seu relógio.

O modelo usa os índices das linhas exclusivas, por exemplo `m1.2`, sem os bits dos efeitos. A variante é a escolha principal do palco. Um ID como `m1_por_do_sol` identifica uma posição do catálogo e seu nome de referência. `fx5_chuva` identifica o quinto interruptor codificado na máscara de shader-storm. Outros interruptores usam a chave fixa do parâmetro. Agrupe sempre por shader antes de comparar esses IDs. Escolhas discretas secundárias de campos têm seus próprios intervalos `choice`. O estilo global recebe `original`, `calm`, `vivid`, `night` ou `prismatic`. Presets sem seletor usam `default` nos trechos. Cópias editadas ou importadas ficam sem identificação de controles. Sliders, sementes, passagens de mouse, modulações internas e valores de código editado não geram categorias.

O player distingue `mic`, `system`, `local`, `radio`, `ambient`, `example` e `none`. Uma música de exemplo iniciada automaticamente aparece como `example` com início `auto`. A classificação anterior de `audio_request` e `audio_live` pode conter `auto`. Uma tentativa frustrada não prova uma conexão. O relógio acompanha o estado observado no palco, inclusive durante uma pausa. A troca de uma faixa por outra da mesma categoria e forma de início só separa usos se o app observar uma interrupção. Nenhum evento identifica a faixa, estação, arquivo, dispositivo ou usuário.

### Cadastro no GA4

1. Abra [Definições personalizadas do PutsPuts](https://analytics.google.com/analytics/web/#/a421484575p570872699/admin/customdefinitions/hub) na propriedade 570872699. Compare os **parâmetros** existentes antes de criar qualquer campo. Reutilize `visual_id`, `selection_kind`, `audio_kind`, `build_id`, `measurement_mode`, `in_tutorial`, `visible_seconds` e `active_seconds`.
2. Em **Dimensões personalizadas → Criar dimensão personalizada**, escolha escopo **Evento**. Use cada parâmetro da tabela uma única vez, com a grafia exata. Não cadastre os valores individuais.
3. Em **Métricas personalizadas → Criar métrica personalizada**, use escopo **Evento** e unidade **Segundos** para as últimas três linhas. Consulte as [definições e cotas do GA4](https://support.google.com/analytics/answer/14240153?hl=pt-BR). A tag existente já envia os eventos.
4. Após publicação autorizada, valide os eventos no DebugView e confira o processamento em Explorar. Restrinja a análise às versões instrumentadas. Os novos campos não recuperam períodos anteriores.

| Parâmetro | Nome sugerido | Leitura |
|---|---|---|
| `variant_id` | Variante do palco | Escolha principal |
| `model_id` | Modelo do visual | Linhas exclusivas, sem efeitos |
| `style_id` | Estilo do palco | Estilo confirmado |
| `choice_id` | Opção secundária | Campo e valor de catálogo |
| `effect_id` | Efeito do visual | Interruptor individual |
| `effect_state` | Estado do efeito | `on` ou `off` |
| `audio_start_kind` | Início do áudio | `manual`, `auto`, `restore` ou `none` |
| `variant_origin` | Origem da variante | Origem inicial, sorteio `random` ou alteração no palco |
| `use_kind` | Tipo de uso | `variant`, `model`, `style`, `choice`, `effect` ou `audio` |
| `use_origin` | Origem do uso | No efeito, `manual` indica ativação direta, `indirect` indica alteração decorrente de outro controle. Separe `initial`, `link`, `random` e `resume`. |
| `duration_band` | Faixa de permanência | Limites inferiores inclusivos de 0, 10, 30, 60, 120, 300 e 600 segundos |
| `end_reason` | Motivo do encerramento | Distingue troca, desativação, desconexão, ocultação, saída, parada e consolidação periódica |
| `duration_seconds` | Duração de uso | Métrica de tempo visível |
| `signal_seconds` | Uso com sinal | Métrica de tempo com sinal |
| `quiet_seconds` | Uso sem sinal ou pausado | Métrica de tempo sem sinal elegível |

### Explorações de formato livre

Em **Explorar → Formato livre**, importe Nome do evento, Usuários totais, Contagem de eventos, as dimensões relevantes e as métricas de tempo. Use uma guia por filtro abaixo, ordene por duração decrescente e compare janelas e versões equivalentes. Para percentuais e médias, calcule as razões dos totais filtrados em uma exportação quando necessário. Usuários totais deduplicam dentro do recorte disponível. Evite somar usuários de linhas distintas.

| Pergunta | Filtro, linhas e cálculo |
|---|---|
| Ranking de shaders | `visual_end`, fora do tutorial, linhas por visual. Média = soma de `visible_seconds` / contagem de eventos. Compare com `active_seconds`. |
| Variantes, estilos e modelos | `usage_end`, um único `use_kind` por guia. Linhas por visual e ID correspondente. Média = soma de `duration_seconds` / contagem. Repita para `choice`. |
| Efeitos | `effect_slice`, linhas por visual e efeito, colunas por estado. Percentual ligado = segundos on / (segundos on + segundos off). Para ativações diretas use contagem de `usage_end` com `use_kind=effect` e `use_origin=manual`. |
| Fontes | `usage_end` com `use_kind=audio`, linhas por fonte e início. Compare duração, sinal, silêncio, usuários e média por uso. Para trocas filtre `end_reason=source` e exclua a linha de origem `none`. Veja desconexões separadamente. |
| Shader × fonte | `usage_slice`, linhas por visual, colunas por fonte. Participação = duração da célula / duração da linha. |
| Shader × variante × efeito × fonte | `effect_slice` com `effect_state=on`, linhas por visual, variante e efeito, colunas por fonte. Filtre o modelo e o estilo conforme necessário. |
| Permanência e saída rápida | `visual_end` ou `usage_end` de uma categoria. Distribua contagens por faixa. Para ≥30 s some as faixas a partir de `c_30_59`. Para abandono em menos de 10 s filtre `a_under_10` e separe troca voluntária de ocultação. |
| Manual × automático | `usage_slice` por `selection_kind`, `variant_origin` e `audio_start_kind`. Separe a home, links, sequência e retornos. |
| Proporção com áudio | `usage_slice`. Divida a soma de sinal pela duração visível. Repita para silêncio. Use a diferença para identificar tempo sem amostras válidas. |
| Evolução | Use Data, Ano e semana ou Ano e mês nas linhas. Os segundos são atribuídos ao envio. Para totais em janelas curtas prefira os trechos. |

O limite periódico reduz perdas de tempo em sessões longas. Se o navegador descartar uma página antes do encerramento, a última fração e a informação de uso completo podem faltar. Os trechos são arredondados para milissegundos. A precisão das mudanças depende da cadência de apresentação. O modo sem cookies limita comparações por usuário.

**Regressão** — `node --test tests/integrations.test.cjs` simula 60 s com duas variantes de 30 s, dois efeitos de 40 e 20 s sobrepostos, rádio por 45 s e microfone por 15 s. Deve haver um único `visual_end` de 60 s. Com o servidor oficial ativo, `node tests/analytics-browser.cjs` intercepta a tag e valida também a chuva inicial, a ativação manual, as trocas de estilo e um microfone sintético.


## Implementação local

integrations.js usa o GTM-PJ3JHMZ6 de produção e comandos gtag de evento com send_to G-CX70ZVEJPF. O contêiner público já inicializa a tag Google. Não criar uma segunda tag por evento sem conferir o DebugView. Isso pode duplicar contagens.

No [Consent Mode avançado](https://developers.google.com/tag-platform/security/concepts/consent-mode), a configuração inicial nega armazenamento de Analytics e publicidade. Antes da escolha, o Google pode receber pings sem cookies de medição. Não equivale a anonimato nem garante relatórios individuais ou funis completos. O aviso continua após a introdução. Recusar desativa o destino, interrompe eventos, remove os cookies GA padrão e guarda a preferência local. Não há reenvio de lote nem exclusão retroativa. O aceite permite cookies de Analytics. Localhost não envia eventos.

O primeiro quadro apresentado inicia a contagem local e `visual_ready`. A troca de qualidade do mesmo preset mantém o intervalo. A troca de visual, a mudança de fase do tutorial e a ocultação da aba encerram o intervalo. O relógio monotônico mede a exposição inclusive em pausa e com a biblioteca sobreposta. Uma página suspensa pode ser descartada sem entregar seu último evento. A contagem de áudio ativo exige quadros com sinal, exclui prévias, tutorial, biblioteca e intervalos entre quadros acima de 1 s. O sinal não prova que a pessoa ouviu o áudio. O primeiro `audio_live` exige 2 s contínuos.

O painel pessoal usa armazenamento local mesmo com Analytics recusado. Visitas são carregamentos. Tempo de uso é o tempo com a aba visível, inclusive antes do primeiro quadro. O tempo de escuta pode incluir reprodução em segundo plano. Cada aba acumula seus próprios incrementos. Uma sessão do GA4 pode conter várias visitas locais. O Lab independente não envia esses eventos.

## Conferência antes de publicar

- Rode `node scripts/project.cjs test`. Com o servidor do projeto ativo, rode `node tests/analytics-browser.cjs`. A verificação usa um perfil isolado, simula a origem de produção apenas no script do teste e intercepta as saídas externas. Para conferir o transporte, use `PUTS_TEST_GTM` com o caminho de um arquivo temporário contendo o script público do contêiner. Verifique um carregamento, duas mudanças de favorito, uma troca e o tempo do visual anterior.
- Após publicar, confira os primeiros dados da nova versão. Use `build_id` para separar a mudança de metodologia. Compare usuários recorrentes com `measurement_mode=cookies`. O filtro de referência de busca preserva apenas origens conhecidas, sem caminho nem termos de pesquisa. Fontes fora da lista podem aparecer como diretas.
- A home e o Lab têm canônicas próprias e constam no sitemap. Os presets compartilham a canônica da home. A captura auxiliar usa `noindex`. As imagens sociais atuais são miniaturas de 384 × 216. Para uma prévia mais nítida, exporte imagens dedicadas em alta resolução.

## Mapa de referência e extensões

O quadro descreve os critérios de produto. A correlação de tentativas interrompidas, o resultado do editor e um painel persistente ainda são extensões propostas.
| Momento | Evento | Critério e ponto de integração |
|---|---|---|
| Entrada mensurável | app_ready | No primeiro quadro com medição permitida. Classificar entrada como home, preset ou lab, sem URL bruta. Marcar se a medição começou tarde. |
| Tutorial | tutorial_begin, tutorial_step, tutorial_complete, tutorial_skip | onboarding.js, etapas welcome, listening, visual, music e done. Separar o botão de pular antes de finish. Conclusão só na saída final. |
| Explorar visuais | visual_select, visual_ready | studio-ui.js e preset-library.js para intenção. app.js para primeiro quadro bem-sucedido da revisão atual. Separar inicial, link, manual e automático. avs-preset-loaded sozinho não prova renderização. |
| Escolher som | audio_picker_open, audio_request | studio-ui.js, player.js e app.js. Separar exemplo, rádio, arquivo local, ambiente, microfone e compartilhamento. Distinguir prévia, tutorial, restauração e escolha manual. |
| Compartilhar áudio | capture_result com opened, connected e ended | remote-audio.js e capture-host.js. Distinguir abertura, conexão, sem faixa de áudio, bloqueio de popup, indisponibilidade, cancelamento ou recusa, interrupção e reconexão. NotAllowedError não distingue recusa de cancelamento. |
| Ouvir e visualizar | audio_live, experience_active | Confirmar sinal sustentado no analisador comum por 2 s. Uma vez por tentativa. Contar 30 e 120 s acumulados com página visível, sinal e quadros apresentados, uma vez por marco por carregamento. Excluir tutorial e prévias. Sinal não prova que alguém ouviu. |
| Personalizar | favorite_change, fullscreen_change, mix_change, editor_apply | studio-ui.js, player.js e app.js. Registrar estado efetivo, tipo de favorito e resultado da aplicação. Evitar eventos por movimento de slider. |
| Compartilhar visual | visual_share | preset-links.js. Distinguir API resolvida, cópia confirmada, cópia manual oferecida, cancelamento e falha. Nenhum comprova abertura pelo destinatário. |
| Opinião | feedback_answer | Opcional, pergunta discreta “Curtiu o visual?” com sim ou não. Registrar também feedback_shown. Uma oferta por carregamento, sem interromper tela cheia. |

## Diagnóstico

- Enviar app_error com área, etapa, código estável, versão e impacto. Exemplos incluem shader_compile, context_lost, radio_timeout, local_read, capture_stalled e storage_quota. Separar erro de código editado de falha em preset oficial. Tratar cancelamentos como resultados.
- Cobrir os catch de carregamento, compilação assíncrona, desenho, mídia e armazenamento, além de error, unhandledrejection e perda de contexto WebGL. Deduplicar por código, área e preset durante 60 s, limitar a 10 por carregamento. Nunca emitir por quadro. Falha de telemetria não pode parar o palco.
- Na captura auxiliar, comunicar apenas o resultado categórico pelo canal existente para a página principal. Tratar o resultado antes do descarte de estados inativos em remote-audio.js. Evitar segunda sessão e duplicação por múltiplas abas. Não enviar amostras. Na captura direta, usar o mesmo vocabulário.
- Para desempenho, uma amostra agregada por visual após estabilização, com faixas de FPS e resolução em aba visível. Comparar por dispositivo. Não concluir que silêncio ou aba oculta indicam defeito.

## Painel semanal

1. Ativação — sessões com visual pronto e sinal fora da introdução / sessões com app_ready. Separar escolha manual de reprodução automática. Mostrar também tempo mediano da solicitação ao sinal entre sucessos.
2. Áudio — tentativas com sinal em até 30 s / solicitações por fonte. Mostrar recusas, falhas e ausência de resultado separadas. Calcular o resultado uma vez no cliente, cancelando a tentativa ao trocar de fonte. Não classificar saída sem resposta como erro.
3. Visuais — por preset oficial, sessões com favorito adicionado / sessões com exposição manual e tempo visível por exposição. Separar o padrão da home. Complementar com compartilhamento e tela cheia.
4. Retenção — sessões ativadas que chegam a 120 s / ativadas e usuários ativados que voltam em até sete dias / usuários ativados com janela completa. Cookies apagados ou mudança de dispositivo limitam a leitura.
5. Qualidade — sessões com erro impeditivo / sessões observadas, por versão, navegador e fonte. Para falhas anteriores a app_ready conferir também sessões com início medido. Falhas anteriores à coleta ficam de fora.
6. Satisfação declarada — sim / respostas e respostas / ofertas. Duração e retorno são indícios. Com pouco volume, exibir contagens junto das taxas e analisar também 28 dias.

## Implantação sugerida

1. Conferir propriedade, fluxo Web, histórico, eventos derivados e [retenção](https://support.google.com/analytics/answer/7667196?hl=pt-BR). Avaliar 14 meses para explorações. Começar com GA4 padrão e GTM existentes, sem servidor adicional.
2. Preservar o filtro de parâmetros. Não enviar áudio, FFT, nomes de arquivos, URLs de estações, código, texto de erros ou IDs privados.
3. Testar recusa, aceite, revogação, retorno, localhost sem rede de analytics, troca rápida, áudio sem sinal, popup bloqueado e erro repetido. Validar com coletor simulado local, depois GTM Preview e GA4 DebugView em ambiente autorizado. Conferir relatórios após processamento.
4. Se os códigos não bastarem para reproduzir falhas, avaliar [PostHog Error Tracking](https://posthog.com/pricing), com 100 mil exceções gratuitas por mês na consulta. Desligar replay e autocaptura, revisar sanitização de pilhas e contexto e respeitar a mesma escolha de privacidade. Não duplicar analytics de produto.

## Diagnóstico no Sentry

O projeto [putsputs-web](https://putsputs.sentry.io/issues/) recebe erros do app principal. Filtre por ambiente `production`, versão `putsputs@<chave de app.js>`, `visual_id`, `audio_kind` e `error_code`. O [primeiro teste](https://putsputs.sentry.io/issues/7914732859/) pertence a `development`. A função testSentry existiu apenas na resposta interceptada pelo navegador de teste.

O SDK de navegador 11.29.0 fica em vendor e só carrega no primeiro erro após aceite. A recusa impede novos envios e descarta capturas pendentes antes do transporte. São no máximo dez ocorrências por carregamento, com intervalo de 60 s por visual e código. Não há replay, tracing ou logs de console. As mensagens são reduzidas a categorias. Quando há exceção original, o filtro preserva as posições de arquivos JS do app. Falhas categóricas sem exceção indicam o ponto de notificação. O código do app é servido sem minificação e dispensa mapas de origem. Código criado dinamicamente e bibliotecas externas podem ficar sem quadros identificáveis.

Execute `node tests/sentry-browser.cjs` com o servidor local ativo para validar a filtragem sem enviar eventos. Na publicação normal pelo GitHub Pages, inclua error-monitor.js, o SDK e sua licença, as alterações de integração e os arquivos de interface. O DSN é público. Nunca inclua credenciais da CLI no site.

### Como investigar um incidente

1. Filtre por `error_code`, `reason`, `renderer`, versão e visual. Em `diagnosis`, `glsl_line` indica a linha do programa que chegou ao compilador. O pré-processamento pode deslocar a numeração em relação ao editor. `unspecified` significa que não foi possível identificar a causa com segurança.
2. Confira `recovery`. `fallback` indica que o app pôde manter ou recuperar o desenho anterior, com nível warning. `stopped` indica que a falha deixou o palco sem função de desenho, com nível fatal. `retrying` indica tentativa de recuperação, sem garantir sucesso. Os demais casos ficam como `unknown`. Ambos usam nível error.
3. Veja em `rendering` o visual que estava no palco, a variante, o modelo, a qualidade, a escala, a faixa aproximada de pixels renderizados, tela cheia, transição e as últimas medidas disponíveis de FPS e tempos de CPU e GPU. Se `scope` for `previous_or_custom_stage`, o estado do palco pode ser diferente do visual que falhou. O limite de textura é uma faixa de capacidade, não identifica uma placa nem mede memória livre. Campos ausentes indicam leitura indisponível.
4. Leia os breadcrumbs em ordem. São até 12 ações categóricas na memória da aba, apagadas ao revogar consentimento. Evite inferir uma causa só pela ordem das ações. Reproduza o problema na mesma versão antes de fechar o incidente.

O projeto privado putsputs-web tem a remoção de endereços IP e os filtros padrão do Sentry habilitados. O transporte omite referenciador e credenciais. A classificação não envia mensagens brutas do driver, nomes de símbolos GLSL, conteúdo do editor nem identificadores de hardware. A conexão HTTPS continua necessária para entregar o relatório.

Execute também `node tests/sentry-stage.cjs`. Ele compara intervalos de animação, provoca falha de compilação em um perfil isolado, verifica a continuidade do visual anterior e intercepta os relatórios localmente. A comparação é uma amostra curta, sujeita à taxa de atualização do monitor.

## Por Dentro do Som · Reprise

### Unidade e entrada

Cada `reprise_open` conta uma apresentação do preset original fora do tutorial. Uma sessão do GA4 pode conter várias visitas. Miniaturas, cópias editadas e prévias do tutorial ficam de fora. Use `visual_select` para trocas solicitadas e `visual_ready` para apresentações globais. A primeira abertura direta pode não ter uma seleção anterior. Os eventos globais `audio_request`, `audio_live`, `audio_picker_open`, `fullscreen_change` e `tutorial_*` continuam independentes. Não some as duas famílias.

Filtre `visual_id=reprise`, versão instrumentada, mesmo período e mesmo modo de consentimento. `entry_view=pulse_full` marca a primeira entrada por link com os 12 parâmetros públicos do cenário [Pulso em tela cheia](http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&track=pulso-v11&reprise-tab=pista&reprise-view=full&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1). A ordem e parâmetros adicionais não interferem. As demais entradas recebem `other`. O código compara localmente os parâmetros da carga inicial. Não identifica quem compartilhou o link nem a origem da divulgação.

### Contrato do coletor

Todos os eventos abaixo têm prefixo `reprise_`. Um gesto pertence à aba de origem. A exibição seguinte pertence ao destino. O estado transitório `loading` é permitido na abertura. Antes desta mudança a Pista em tela cheia parava em `open/loading`. Agora a prévia silenciosa chega a `chapter/route`, `mode/full` automático e `ready`, sem clique ou movimento fictício.

| Evento | Quando contar | Parâmetros e interpretação |
|---|---|---|
| `open` | Uma vez por exposição | `selection_kind` registra a origem conhecida. `result=first/return` vale dentro do documento desde a última recusa. |
| `chapter` | Primeira aba e mudança apresentada | `chapter_id`, `result=first/revisit` na visita, `action_kind=manual/automatic`. |
| `ready` | Dados disponíveis na aba ou novo perfil utilizável | `wait_ms` desde a abertura em tempo corrido. Na Pista exige percurso calculado. Não indica som ou fim de toda análise. |
| `mode`, `mode_end` | Início e fim de `route_mode=full/split/graph` | Entrada ou layout automático e gestos manuais separados. O encerramento informa `active_seconds`, `fps_band`, `quality_band`, incluindo redução de detalhes da Montanha-russa. |
| `action` | Gesto reconhecido | `feature_id`, `result`, `action_kind`, `first_use` por recurso na visita. Somente a primeira ação leva `wait_ms`, inclusive se for hover. |
| `milestone` | Uma vez por valor na visita | `manual` inclui controles. `explore` exclui navegação, controles gerais e mudança de modo. `route_motion` exige avanço do tempo da Pista. `wait_ms` usa tempo ativo. |
| `step` | Primeira conclusão de cada etapa em ordem | `result` e `wait_ms` ativos. O progresso pertence à visita e sobrevive à troca de abas. |
| `transport` | Estado inicial, troca de fonte, mudança de estado ou volta observada | `audio_kind`, `play_state` e `result`. `source` inclui troca de elemento. `resume` exige pausa observada. `loop` estima passagem do último meio segundo para o primeiro em mídia cíclica. Uma busca manual nessa fronteira pode se parecer com um loop. |
| `playback` | Desfecho de um pedido da Pista | `route_example` ou `route_listen`, `wait_ms` corridos. `started` para início e `seeked` para reposicionamento na mídia atual. Exigem player ativo e avanço perto do destino após a busca. `failed`, `timeout` após 8 s observados ou `interrupted` se substituído ou encerrado. Não comprova que alguém ouviu. |
| `error`, `recovery` | Falha e recuperação observável | `error_code` categórico, no máximo um erro por código a cada 60 s na visita. Só há recuperação com falha registrada. Uma ação ineficaz isolada não tem recuperação inferida. |
| `chapter_end` | Saída da aba ou fim da visita | `active_seconds`, `chapter_use=waiting/viewed/explored`. Exploração requer uma ação de conteúdo após prontidão. |
| `end` | Troca, parada ou saída observada | `result=switch/stopped/pagehide`, `last_step`, `active_seconds`, `effect_use=none/tried/compared`, `fps_band` e `quality_band`. |

O tempo ativo soma intervalos de desenho de até 1 s com foco, sem biblioteca, tutorial, pausa visual, redesenho congelado ou suspensão de qualidade. Uma prévia silenciosa em execução pode acumular tempo. A leitura em pausa mantém os gestos e interrompe o relógio ativo. Ocultar a página suspende a visita. O descarte sem `pagehide` pode perder o fim. A duração da aba inclui preparação. Os modos começam quando o percurso aparece. Nunca some modo, aba e visita entre si.

A faixa de FPS é `short` abaixo de 2 s, `low` abaixo de 30 FPS, `medium` abaixo de 55 e `high` a partir de 55. A qualidade fica `manual` ou `reduced` quando a condição predomina, `mixed` com redução ocasional e `stable` no restante.

### Matriz de interações

As linhas indicam o estado ou gesto observado e o resultado de `reprise_action`. A ação registra a escolha. Quando houver confirmação separada, use o evento de confirmação. Botões nativos e canvas compartilham o despachante. Ações discretas são preservadas. Sondas, teclas repetidas da Pista e EQ contínuo agrupam alterações do mesmo recurso durante 400 ms. A passagem pelo gráfico precisa ficar 500 ms na região para contar como exploração por hover. A troca de aba descarrega o gesto pendente.

| Área | Gesto e resultado | Verificação |
|---|---|---|
| Navegação | Abrir aba → `chapter`, `intro`, `stats`, `studio`, `info`. Confirmar em `reprise_chapter`. | Chrome, nove abas |
| Pista cheia | Voltar pelo botão ou Esc → `route_mode=back/escape`. Abrir → `full`. | Chrome, link direto |
| Pista no gráfico | Alternar Montanha-russa → `route_mode=split/graph`. Layout automático só gera modo. | Chrome e Node |
| Pista em inspeção | Apontar ou usar setas → `route_part=preview/inspect`. Fixar, trocar e soltar → `pin/change/release`. Acompanhar ou Esc → `follow/dismiss`. | Chrome, toque, teclado e Node |
| Legenda | Alternar → `route_legend=width/attacks/slope`. | Despachante da Pista |
| Reprodução | Prévia → `route_example=request`. Trecho atual ou fixado → `route_listen=request/selected`. Conferir `reprise_playback`. Captura ao vivo não oferece busca. | Chrome e Node, falha e recuperação |
| Do som ao shader · `intro` | Faixa, crista e restauração → `intro_band`. Tocar ou ativar som → `example/sound`. | Node e Chrome |
| Espectro · `spectrum` | Região, sonda, zoom, isolamento e contraste → `region/probe/zoom/isolate/contrast`. | Chrome e Node |
| Ritmo · `attacks` | Selecionar ou soltar alto-falante → `speaker`. | Node |
| Estéreo · `stereo` | Canal, mono, retorno ou inspeção sem escuta → `stereo/stereo_probe`. | Node |
| BPM · `tempo` | Log ou linear → `tempo_scale`. | Node |
| Qualidade digital · `info` | Abrir detalhes, lupa, tons e varredura → `quality_detail/lens/tone/sweep`. Alterar taxa ou bits → `rate/bits`. | Chrome e Node |
| Estúdio · `studio` | Painel, perfil, EQ, medidores e proteção → `studio_view/eq_profile/eq_*/io_band/measure_io/prevent_clip`. | Chrome e Node |
| Efeitos | Ambiente, filtros, original e restauração → `room/echo/lowpass/muffle/phone/bypass/effects`. Uma comparação requer efeito experimentado e bypass. | Chrome e Node |
| Estatísticas · `stats` | Grupo, medida, intervalo e explicação → `metric_group/metric/window/explain`. | Chrome e Node |
| Ajuda e controles | Mostrar e ocultar, ajuda, termo e saída contextual → `controls/help/term/escape`. | Chrome, seis idiomas e Node |

### Relatórios reproduzíveis

Em Explorar, use contagem de eventos com filtro de nome e linhas por `result`, aba ou modo. Compare janelas de sete dias com a mesma versão. Marque a fronteira do período, pois uma visita pode atravessá-la. Segmente por consentimento e evite tratar eventos sem cookies como pessoas identificadas.

| Pergunta | Cálculo |
|---|---|
| De 100 entradas diretas, quantas avançam? | Filtre `entry_view=pulse_full`. Para cada etapa, multiplique por 100 a contagem de `step` dividida por `open`. Ordem fechada de `motion` em tela cheia, `graph` por retorno manual, `pin`, `played` do trecho selecionado e `other_chapter` manual. A diferença entre etapas é perda observada. Use `end.last_step` somente para saídas conhecidas. |
| Quanto demora a exploração? | Soma de `wait_ms` em `milestone/explore` dividida pela contagem desses eventos. Informe também a fração de aberturas que chegaram lá. |
| Qual aba gera ação? | Por aba, `chapter_end/explored` dividido por encerramentos `viewed + explored`, filtrando `chapter_use`. Conte intervalos de aba, incluindo revisitas. Exiba `waiting` à parte. |
| Quantos comparam efeitos? | Em `end`, `compared / (tried + compared)` por visita encerrada. |
| A reprodução funciona? | Sucessos `started + seeked` sobre desfechos de `playback` por recurso. Separe interrupções e indisponibilidade. Para recuperação, divida `recovery` por `error` do mesmo código, com a ressalva da limitação de frequência. |
| Há associação entre desempenho e saída? | Por `fps_band` e `quality_band`, conte `end` por `last_step` sobre todos os encerramentos da faixa. Separe `short`. A distribuição não demonstra causalidade. |

Exemplo simulado com três entradas diretas em três documentos. A primeira e a segunda pertencem à mesma sessão. A primeira completa o percurso, a segunda para após voltar ao gráfico e a terceira chega à seleção sem encerramento observado. Os totais em ordem são 3, 3, 2, 1 e 1 para três aberturas, ou 100%, 100%, 66,7%, 33,3% e 33,3%. Há dois encerramentos conhecidos e uma visita sem desfecho. O coletor valida a ordem localmente antes de emitir cada etapa. Somar cliques independentes não permite refazer esse cálculo.

### Validação e publicação

Rode `node scripts/project.cjs test` e, com `./dev.sh`, `node tests/reprise-analytics-browser.cjs --route`. Omitir `--route` acrescenta o tutorial e seis idiomas. Confira também `tests/analytics-browser.cjs` e `tests/reprise-route-browser.cjs`. No teste instrumentado, o navegador simula a origem, substitui o GTM por uma resposta vazia e intercepta destinos externos. O resultado local comprova os comandos na `dataLayer`. Localhost normal continua sem envio. Não há nova tag ou identificador persistente.

Após autorização para publicar, valide no GTM Preview e no GA4 DebugView uma cópia única de cada evento, inclusive recusa e revogação. Confira as dimensões de evento disponíveis antes de cadastrar `entry_view`, `chapter_id`, `route_mode`, `feature_id`, `action_kind`, `first_use`, `chapter_use`, `play_state`, `last_step`, `effect_use` e `quality_band`. Reutilize as métricas e dimensões existentes. Só os relatórios processados confirmam a disponibilidade final dos campos.
