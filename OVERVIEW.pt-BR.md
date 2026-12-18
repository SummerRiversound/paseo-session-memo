Nota da sessão guarda notas para cada espaço de trabalho: o que lembrar, ou fazer depois, naquela sessão. Cada linha é uma nota ou uma tarefa, e as linhas aceitam Markdown em linha: negrito, itálico, código e links.

## Onde aparece

- **Pílula Nota** acima do campo de mensagem, ou ⌘⇧M em uma sessão (Ctrl+Shift+M no Windows e Linux): abre o cartão de nota da sessão no fim do chat, mesmo vazio, com o cursor na linha de adicionar; outro toque o recolhe. Digite uma linha e pressione Enter. Shift+Enter quebra a linha sem criar outra, e colar várias linhas adiciona uma para cada. Começar a linha com `[ ] ` a transforma em tarefa; `# `, `## `, `### `, `1. ` e `> ` criam títulos, listas numeradas e citações, e `/` no início da linha ou depois de um espaço abre um menu de comandos: tipos de linha e recuo, prazos (digite `/15:30` ou `/amanhã 9` para um seu), lembrete ligado ou desligado, feita, colocar no prompt e excluir. Ao editar uma linha, Enter cria uma nova logo abaixo, e com o cursor no meio da linha ela é dividida ali. Tab e Shift+Tab recuam e desfazem o recuo. ⌃⌥1–3 criam um título, ⌃⌥4 uma tarefa, ⌃⌥5 uma nota, ⌃⌥6 uma lista numerada e ⌃⌥7 uma citação (Ctrl+Alt no Windows e Linux), e ⌘↵ marca como feita a tarefa em edição. Ao passar o ponteiro sobre uma linha você pode editá-la, transformá-la em nota ou tarefa, colocá-la no prompt, definir um prazo ou excluí-la. Limpar feitas e Limpar tudo removem linhas de uma vez após um segundo toque. As teclas mudam em Configurações → Atalhos.
- **Cartão do chat** no fim de cada conversa: mostra a primeira linha e o progresso das tarefas. Toque para expandir.
- **Nota da sessão** na barra lateral: reúne a nota de cada espaço de trabalho em uma tela, como cartões por sessão ou como uma lista de linhas. Uma só caixa de busca filtra tudo: digite palavras ou filtros como `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, com `-` para excluir; enquanto você digita, ela sugere filtros. Os filtros aparecem como chips que você pode remover ou adicionar em + Filtro. Ordene por prazo, mais recentes, pendências, progresso ou nome da sessão, e agrupe por sessão, projeto, dia do prazo ou tipo. Hoje, Atrasadas, Esta semana e Todas são visualizações prontas, e Salvar visualização atual guarda as suas; ao lado ficam os projetos e as sessões abertas ou fechadas com a contagem. As correspondências ficam destacadas, cada linha abre sua sessão e na lista de linhas funcionam ↑↓, Space, E, Enter e /. Notas de espaços fechados ficam até você excluí-las.
- Cada linha de espaço de trabalho na barra lateral mostra quantas tarefas faltam.

## Prazos e lembretes

Uma tarefa pode ter um prazo por opções rápidas (em 30 minutos, em uma hora, hoje à noite, amanhã às 9:00) ou um horário digitado como 16:30. A linha do prazo fica âmbar no dia e vermelha quando passa. O sino liga um lembrete: no horário, o Paseo envia uma notificação que abre a sessão. Os lembretes são enviados pelo daemon enquanto ele está em execução; um prazo que passa com o daemon parado não é notificado depois. Silencie em Configurações → Notificações.

## Configurações

Configurações → Plugins → Nota da sessão define quanto linhas, caixas e contadores se animam: Desligada, Suave, Normal ou Viva. Com Reduzir movimento ligado no sistema, nada se mexe.

## Dados

As notas, as visualizações salvas, os filtros da visão geral e a configuração de animação ficam em JSON simples nas configurações de host do plugin no daemon e são sincronizadas com todos os apps conectados. O plugin não envia nada a agentes nem a serviços externos; o texto só vai para o prompt quando você toca na seta. A interface está em inglês, coreano, japonês, chinês simplificado e tradicional, espanhol, português do Brasil, alemão e francês.

Requer Paseo 0.21.3 ou posterior.
