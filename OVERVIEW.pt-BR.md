Nota da sessão guarda notas para cada espaço de trabalho: o que lembrar, ou fazer depois, naquela sessão. Cada linha é uma nota ou uma tarefa com Markdown em linha (negrito, itálico, código e links), e uma tarefa pode ter prazo e lembrete.

## Onde aparece

- **Botão Nota** acima do campo de mensagem, ou ⌘⇧M em uma sessão (Ctrl+Shift+M no Windows e Linux): abre o cartão de nota da sessão no fim do chat com o cursor na linha de adicionar, mesmo quando a nota está vazia. Digite uma linha e pressione Enter. Outro toque recolhe o cartão e devolve o cursor ao prompt.
- **Cartão do chat**: assim que a nota de um espaço de trabalho tem linhas, as conversas dele mostram o cartão no fim do chat, recolhido na primeira linha e no progresso das tarefas. Toque para expandir. Ao passar o ponteiro sobre uma linha você pode editá-la, transformá-la em nota ou tarefa, colocá-la no prompt, definir um prazo ou excluí-la. A lixeira ao lado do progresso remove linhas de uma vez: toque nela e escolha Limpar feitas ou Limpar tudo. Em um chat exibido dentro da tela de outro plugin, como o Streams, não há botão Nota, então uma nota vazia mostra um botão Nota no fim do chat; toque nele para expandir o cartão. O atalho só funciona nas abas de agentes.
- **Nota da sessão** na barra lateral: reúne a nota de cada espaço de trabalho em uma tela, como cartões por sessão ou como uma lista de linhas. Uma só caixa de busca filtra tudo: digite palavras ou filtros como `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, com `-` para excluir. Enquanto você digita, ela sugere filtros, e os filtros aparecem como chips que você pode remover ou adicionar em + Filtro. Ordene por prazo, mais recentes, pendências, progresso ou nome da sessão, e agrupe por sessão, projeto, dia do prazo ou tipo. Hoje, Atrasadas, Esta semana e Todas são visualizações prontas, e Salvar visualização atual guarda as suas. Notas de espaços fechados ficam até você excluí-las.
- **Linhas de espaço de trabalho** na barra lateral: mostram quantas linhas a nota tem e, enquanto houver tarefas abertas, quantas faltam.

## Teclado

- Ao editar uma linha, Enter cria uma nova logo abaixo; com o cursor no meio da linha, ela é dividida ali. Shift+Enter quebra a linha sem criar outra, e colar várias linhas adiciona uma para cada.
- Começar a linha com `[ ] ` a transforma em tarefa; `# `, `## `, `### `, `1. ` e `> ` criam títulos, listas numeradas e citações.
- `/` no início da linha ou depois de um espaço abre um menu de comandos: tipos de linha e recuo, prazo (Prazo… abre o seletor; `/15:30` ou `/amanhã 9` definem um direto), lembrete ligado ou desligado, feita, colocar no prompt e excluir.
- Tab e Shift+Tab recuam e desfazem o recuo. ⌃⌥1–3 criam um título, ⌃⌥4 uma tarefa, ⌃⌥5 uma nota, ⌃⌥6 uma lista numerada e ⌃⌥7 uma citação (Ctrl+Alt no Windows e Linux), e ⌘↵ marca como feita a tarefa em edição.
- Na lista de linhas da tela Nota da sessão funcionam ↑↓, Space, E, Enter e /.
- As teclas mudam em Configurações → Atalhos.

## Prazos e lembretes

O prazo de uma tarefa é escolhido no seletor de prazo: abra pelo relógio da linha, tocando no horário do prazo ou com Prazo… no menu `/`, e escreva quando, como “amanhã 15:00”, “sexta 18:00” ou “25/12”; frases em inglês e coreano como “in 2 hours” também funcionam. O seletor mostra a data que entendeu e, quando um horário pode ter mais de um sentido (“3” é 15:00 hoje ou 3:00 amanhã), as outras leituras logo abaixo. Sem nada digitado, sugere em uma hora, hoje à noite, amanhã de manhã e segunda que vem, com um calendário do mês a um toque. Quando não entende as palavras, Pedir para a IA ler as passa a um agente em segundo plano deste espaço de trabalho, que responde com um horário marcado como IA; só roda quando você toca. Você também pode escrever `@` e um horário na própria linha, como “ligar para Ana @amanhã 15:00”: um pequeno menu oferece transformá-lo no prazo com lembrete, e um `@` que não indica horário, como `@here`, fica como está. Um prazo transforma uma nota em tarefa. A linha do prazo fica âmbar no dia e vermelha quando passa. O sino liga um lembrete, na hora ou 10 minutos, uma hora ou um dia antes; a notificação abre a sessão. Os lembretes são enviados pelo daemon enquanto ele está em execução; um lembrete cujo horário passa com o daemon parado não é enviado depois. Silencie em Configurações → Notificações.

## Configurações

Configurações → Plugins → Nota da sessão define quanto linhas, caixas e contadores se animam: Desligada, Suave, Normal ou Viva. Com Reduzir movimento ligado no sistema, nada se mexe.

## Dados

As notas, as visualizações salvas, os filtros da visão geral e a configuração de animação ficam em JSON simples nas configurações de host do plugin no daemon e são sincronizadas com todos os apps conectados. O plugin não envia nada por conta própria. Só quando você escolhe Pedir para a IA ler no seletor de prazo, com um clique ou pressionando Enter enquanto ele está destacado, as palavras digitadas, a hora atual com o fuso horário e o idioma do app vão para um agente em segundo plano deste espaço de trabalho. Esse agente roda em um modelo pequeno de um provedor instalado, como Claude ou Codex, então as palavras chegam a esse provedor como qualquer prompt de agente, e ele é arquivado ao terminar. O texto de uma linha só vai para o prompt quando você toca na seta dela. A interface está em inglês, coreano, japonês, chinês simplificado e tradicional, espanhol, português do Brasil, alemão e francês.

Requer Paseo 0.21.3 ou posterior.
