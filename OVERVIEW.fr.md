Note de session garde des notes pour chaque espace de travail : ce qu’il faut retenir, ou faire plus tard, dans cette session. Chaque ligne est une note ou une tâche, et les lignes acceptent le Markdown en ligne : gras, italique, code et liens.

## Où elle apparaît

- **Pastille Note** au-dessus du champ de message, ou ⌘⇧M dans une session (Ctrl+Maj+M sous Windows et Linux) : ouvre la note de la session au-dessus du chat en grand, même vide, le curseur dans la ligne d’ajout ; les mêmes touches la ferment. Tapez une ligne puis Entrée. Tab, ou commencer la ligne par `[ ] `, en fait une tâche. Au survol d’une ligne, vous pouvez la modifier, en faire une note ou une tâche, la mettre dans le message, lui donner une échéance ou la supprimer. « Effacer les faites » et « Tout effacer » suppriment des lignes d’un coup après un second appui. Les touches se changent dans Réglages → Raccourcis.
- **Carte du chat** en bas de chaque conversation : affiche la première ligne et l’avancement des tâches. Touchez-la pour la déplier.
- **Note de session** dans la barre latérale : affiche la note de chaque espace de travail sous forme de cartes, avec recherche et filtres pour les sessions avec tâches restantes et les sessions fermées. Chaque carte ouvre sa session. Les notes des espaces fermés restent jusqu’à ce que vous les supprimiez.
- Chaque ligne d’espace de travail dans la barre latérale indique le nombre de tâches restantes.

## Échéances et rappels

Une tâche peut recevoir une échéance par choix rapide (dans 30 minutes, dans une heure, ce soir, demain à 9:00) ou une heure saisie comme 16:30. La ligne d’échéance devient ambrée le jour même et rouge une fois passée. La cloche à côté active un rappel : à l’heure dite, Paseo envoie une notification qui ouvre la session. Les rappels sont envoyés par le démon tant qu’il tourne ; une échéance dépassée pendant qu’il est arrêté n’est pas notifiée ensuite. Coupez-les dans Réglages → Notifications.

## Réglages

Réglages → Plugins → Note de session règle l’animation des lignes, cases et compteurs : Désactivée, Discrète, Normale ou Vive. Avec « Réduire les animations » activé dans le système, rien ne bouge.

## Données

Les notes et le réglage d’animation sont stockés en JSON simple dans les réglages d’hôte du plugin sur le démon et synchronisés avec toutes les applis connectées. Le plugin n’envoie rien aux agents ni à des services extérieurs ; le texte ne va dans le message que lorsque vous touchez sa flèche. L’interface est en anglais, coréen, japonais, chinois simplifié et traditionnel, espagnol, portugais du Brésil, allemand et français.

Nécessite Paseo 0.21.3 ou plus récent.
