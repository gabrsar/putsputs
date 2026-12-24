# PutsPuts | Revisão de experiência

Critério de design — preservar a tipografia, o humor, a paleta reativa e a presença do palco. Evitar imitar interfaces da Apple. Lab e shaders fora do escopo.

| Prioridade e reprodução | Impacto e causa | Ajuste aplicado | Estado |
|---|---|---|---|
| P1 • Sem preferência de cookies, abrir áudio ou tocar em Visuais a 390 × 844 | Aviso fixo intercepta escolhas | Reservar espaço e suspender o aviso durante o uso do painel | Corrigido e retestado |
| P1 • Abrir créditos de Substrate e pressionar → | Atalho do palco troca a obra e fecha os créditos | Isolar atalhos nos diálogos | Corrigido e retestado |
| P2 • Rolar 550 px na biblioteca e buscar a | A lista nova começa 550 px abaixo do início | Reiniciar rolagem ao mudar critérios | Corrigido e retestado |
| P2 • Abrir biblioteca em tela estreita | Foco imediato na busca pode abrir teclado e o filtro aparece cortado | Ajustar foco por dispositivo e largura | Corrigido e retestado |
| P2 • Tocar na fase de escuta do tutorial | Avanço antecipado depende de mouse ou tecla | Aceitar toque direto | Corrigido e retestado |
| P3 • Abrir créditos e clicar fora | Comportamento diferente de Sobre e Visuais | Uniformizar fechamento | Corrigido e retestado |
| P2 • Buscar ambar | A comparação literal excluía Âmbar | Ignorar acentuação latina na busca | Testado |
| P2 • Remover um de dois favoritos | A reconstrução devolvia o foco à busca | Manter foco no favorito adjacente | Testado |
| P2 • Alternar duas músicas locais e parar | Faltava identificar a linha atual | Marcar a faixa ativa e limpar ao parar | Testado |
| P2 • Abrir arquivo inválido e depois válido | O aviso podia persistir e o contador dizia 1 músicas | Limpar erro ao iniciar e mostrar contagem apenas para listas | Testado |
| P2 • Pressionar H nos créditos | Ocultação global ignorava o diálogo | Suspender atalho durante painéis e tutorial | Testado |
| P3 • Abrir painéis e diálogos principais | Entrada abrupta | Transição de opacidade de 140 ms, desativada com movimento reduzido | Revisão visual |
| P3 • Usar player local por toque | Alvos de 30 px | Ampliar para 38 px e aumentar a área do controle de posição | Chrome com toque emulado |

## Resultado da segunda passagem

O palco, as cores e a hierarquia de navegação foram preservados. A escolha de cookies continua disponível ao voltar do seletor, sem escolha automática. No celular, o aviso mantém a explicação, a ajuda e as duas respostas, omitindo a segunda frase promocional. A busca preserva o termo ao reabrir. No Chrome, Escape primeiro limpa uma busca preenchida e depois fecha a janela.

- O teste em Chrome com perfil descartável completou o tutorial por toque, voltou da escolha de áudio e retomou a etapa. Verificou créditos, busca, favoritos, reprodução local, erro e recuperação, Sobre, configurações, abertura e fechamento do modo festa e retorno do foco em tela cheia.
- A revisão adicional com mouse passou por pular tutorial, amostra, som, paleta personalizada, fixação, ocultação e troca rápida. Com o ponteiro fora dos controles, a opacidade do cabeçalho chegou a zero após 6,3 s. Sobre um botão ele permanece visível.
- O painel de áudio coube em 320 × 568, 390 × 844, 844 × 390, 1024 × 768, 1280 × 720 e 1920 × 1080. A biblioteca foi também inspecionada em 3840 × 2160.
- Com o servidor local ativo, executar `node tests/experience-browser.cjs` na raiz. A suíte `node --test tests/*.test.cjs` passou nos 171 casos. O teste de navegador usa o Playwright já instalado no projeto e abre somente o produto principal.

## Limites

Chrome com áudio de saída silenciado e interação por toque emulada. Não houve escuta crítica, teste físico em celular, autorização de microfone ou captura do sistema, validação de todas as rádios, compartilhamento externo, revisão completa de idiomas ou medição de FPS e latências em 4K. A captura em 4K verifica composição. Nenhuma mudança de direção artística ou publicação.
