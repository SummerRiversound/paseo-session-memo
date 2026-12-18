Nota da sessão guarda notas para cada espaço de trabalho: o que lembrar, ou fazer depois, naquela sessão. Cada linha é uma nota ou uma tarefa, e as linhas aceitam Markdown em linha: negrito, itálico, código e links.

## Onde aparece

- **Pílula Nota** acima do campo de mensagem, ou ⌘⇧M em uma sessão (Ctrl+Shift+M no Windows e Linux): abre a nota da sessão sobre o chat em tamanho cheio, mesmo vazia, com o cursor na linha de adicionar; as mesmas teclas fecham. Digite uma linha e pressione Enter. Tab, ou começar a linha com `[ ] `, a transforma em tarefa. Ao passar o ponteiro sobre uma linha você pode editá-la, transformá-la em nota ou tarefa, colocá-la no prompt, definir um prazo ou excluí-la. Limpar feitas e Limpar tudo removem linhas de uma vez após um segundo toque. As teclas mudam em Configurações → Atalhos.
- **Cartão do chat** no fim de cada conversa: mostra a primeira linha e o progresso das tarefas. Toque para expandir.
- **Nota da sessão** na barra lateral: mostra a nota de cada espaço de trabalho como cartões, com busca e filtros para sessões com tarefas pendentes e sessões fechadas. Cada cartão abre sua sessão. Notas de espaços fechados ficam até você excluí-las.
- Cada linha de espaço de trabalho na barra lateral mostra quantas tarefas faltam.

## Prazos e lembretes

Uma tarefa pode ter um prazo por opções rápidas (em 30 minutos, em uma hora, hoje à noite, amanhã às 9:00) ou um horário digitado como 16:30. A linha do prazo fica âmbar no dia e vermelha quando passa. O sino liga um lembrete: no horário, o Paseo envia uma notificação que abre a sessão. Os lembretes são enviados pelo daemon enquanto ele está em execução; um prazo que passa com o daemon parado não é notificado depois. Silencie em Configurações → Notificações.

## Configurações

Configurações → Plugins → Nota da sessão define quanto linhas, caixas e contadores se animam: Desligada, Suave, Normal ou Viva. Com Reduzir movimento ligado no sistema, nada se mexe.

## Dados

As notas e a configuração de animação ficam em JSON simples nas configurações de host do plugin no daemon e são sincronizadas com todos os apps conectados. O plugin não envia nada a agentes nem a serviços externos; o texto só vai para o prompt quando você toca na seta. A interface está em inglês, coreano, japonês, chinês simplificado e tradicional, espanhol, português do Brasil, alemão e francês.

Requer Paseo 0.21.3 ou posterior.
