# PutsPuts — uso, satisfação e erros

## Implementação local

integrations.js usa o GTM-PJ3JHMZ6 de produção e comandos gtag de evento com send_to G-CX70ZVEJPF. O contêiner público já inicializa a tag Google. Não criar uma segunda tag por evento sem conferir o DebugView. Isso pode duplicar contagens. O clique PayPal não confirma doação.

No [Consent Mode avançado](https://developers.google.com/tag-platform/security/concepts/consent-mode), a configuração inicial nega armazenamento de Analytics e publicidade. Antes da escolha, o Google pode receber pings sem cookies de medição. Não equivale a anonimato nem garante relatórios individuais ou funis completos. O aviso continua após a introdução. Recusar desativa o destino, interrompe eventos, remove os cookies GA padrão e guarda a preferência local. Não há reenvio de lote nem exclusão retroativa. O aceite permite cookies de Analytics. Localhost não envia eventos.

O evento app_ready exige o primeiro quadro válido. visual_end inclui visible_seconds por exposição. visual_performance usa faixas de FPS e largura após 10 s de desenho fora do tutorial e da biblioteca. audio_live precisa de 2 s de sinal fora do tutorial e inclui wait_ms quando a tentativa foi identificada. experience_active usa seconds 30 e 120, uma vez por carregamento. A pergunta aparece no máximo uma vez por carregamento ao abrir a biblioteca após 30 s ativos e 10 s no visual, fora da tela cheia. Os limites de erros também valem por carregamento. A captura auxiliar informa resultados categóricos à janela principal.

## Conferência antes de publicar

- No GA4, verificar o fluxo Web, o clique de saída e a opção de page_view por histórico. preset-links.js usa replaceState para presets e ajustes. Conferir duplicatas e URLs em [medição otimizada](https://support.google.com/analytics/answer/9216061?hl=pt-BR). Validar mesmo com o endereço base configurado no código.
- Em DebugView e Tag Assistant validar envio único, consentimento, rede após recusa, cookies e restrições regionais. Conferir se o tratamento antes da escolha é adequado ao público. Nenhuma mudança no painel ou publicação foi feita.
- Cadastrar dimensões de evento visual_id, audio_kind, result, error_code, measurement_mode, entry_kind, selection_kind, build_id, fps_band, width_band e in_tutorial. Métricas numéricas seconds, visible_seconds e wait_ms. build_id usa a chave de cache de app.js após DOMContentLoaded e a de integrations.js durante a inicialização.
- Separar sessões com cookies para medir retornos. Comparar coortes pequenas exibindo contagens. Não há replay, PostHog nem coleta de pilhas. O Lab independente não foi instrumentado.

## Mapa de referência e extensões

O quadro descreve os critérios de produto. Ainda faltam a classificação completa de origem manual versus automática, a correlação de tentativas interrompidas, o resultado do editor e um painel configurado na propriedade.
| Momento | Evento | Critério e ponto de integração |
|---|---|---|
| Entrada mensurável | app_ready | Uma vez quando a interface estiver pronta e houver aceite. Classificar entrada como home, preset ou lab, sem URL bruta. Marcar se a medição começou tarde. |
| Tutorial | tutorial_begin, tutorial_step, tutorial_complete, tutorial_skip | onboarding.js, etapas welcome, listening, visual, music e done. Separar o botão de pular antes de finish. Conclusão só na saída final. |
| Explorar visuais | visual_select, visual_ready | studio-ui.js e preset-library.js para intenção. app.js para primeiro quadro bem-sucedido da revisão atual. Separar inicial, link, manual e automático. avs-preset-loaded sozinho não prova renderização. |
| Escolher som | audio_picker_open, audio_request | studio-ui.js, player.js e app.js. Separar exemplo, rádio, arquivo local, ambiente, microfone e compartilhamento. Distinguir prévia, tutorial, restauração e escolha manual. |
| Compartilhar áudio | capture_result com opened, connected e ended | remote-audio.js e capture-host.js. Distinguir abertura, conexão, sem faixa de áudio, bloqueio de popup, indisponibilidade, cancelamento ou recusa, interrupção e reconexão. NotAllowedError não distingue recusa de cancelamento. |
| Ouvir e visualizar | audio_live, experience_active | Confirmar sinal sustentado no analisador comum por 2 s. Uma vez por tentativa. Contar 30 e 120 s acumulados com página visível, sinal e quadros apresentados, uma vez por marco por sessão. Excluir tutorial e prévias. Sinal não prova que alguém ouviu. |
| Personalizar | favorite_change, fullscreen_change, mix_change, editor_apply | studio-ui.js, player.js e app.js. Registrar estado efetivo, tipo de favorito e resultado da aplicação. Evitar eventos por movimento de slider. |
| Compartilhar visual | visual_share | preset-links.js. Distinguir API resolvida, cópia confirmada, cópia manual oferecida, cancelamento e falha. Nenhum comprova abertura pelo destinatário. |
| Apoiar | donation_click | Reaproveitar o push existente com provider paypal. Verificar uma ocorrência por clique. |
| Opinião | feedback_answer | Opcional, pergunta discreta “Curtiu o visual?” com sim ou não. Registrar também feedback_shown. Uma oferta por carregamento, sem interromper tela cheia. |

## Diagnóstico

- Enviar app_error com área, etapa, código estável, versão e impacto. Exemplos incluem shader_compile, context_lost, radio_timeout, local_read, capture_stalled e storage_quota. Separar erro de código editado de falha em preset oficial. Tratar cancelamentos como resultados.
- Cobrir os catch de carregamento, compilação assíncrona, desenho, mídia e armazenamento, além de error, unhandledrejection e perda de contexto WebGL. Deduplicar por código, área e preset durante 60 s, limitar a 10 por sessão. Nunca emitir por quadro. Falha de telemetria não pode parar o palco.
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
