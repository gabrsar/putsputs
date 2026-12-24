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

## Implementação local

integrations.js usa o GTM-PJ3JHMZ6 de produção e comandos gtag de evento com send_to G-CX70ZVEJPF. O contêiner público já inicializa a tag Google. Não criar uma segunda tag por evento sem conferir o DebugView. Isso pode duplicar contagens. O clique PayPal não confirma doação.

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
| Apoiar | donation_click | Reaproveitar o push existente com provider paypal. Verificar uma ocorrência por clique. |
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
