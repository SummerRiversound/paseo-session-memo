Note de session garde des notes pour chaque espace de travail : ce qu’il faut retenir, ou faire plus tard, dans cette session. Chaque ligne est une note ou une tâche, et les lignes acceptent le Markdown en ligne : gras, italique, code et liens.

## Où elle apparaît

- **Pastille Note** au-dessus du champ de message, ou ⌘⇧M dans une session (Ctrl+Maj+M sous Windows et Linux) : déplie la carte de note de la session en bas du chat, même vide, le curseur dans la ligne d’ajout ; un nouvel appui la replie. Tapez une ligne puis Entrée. Maj+Entrée passe à la ligne au sein d’une même ligne, et coller plusieurs lignes en ajoute une par ligne. Commencer la ligne par `[ ] ` en fait une tâche ; `# `, `## `, `### `, `1. ` et `> ` en font des titres, listes numérotées et citations, et `/` en début de ligne ou après une espace ouvre un menu de commandes : types de ligne et retrait, échéances (tapez `/15:30` ou `/demain 9` pour la vôtre), rappel activé ou non, fait, mettre dans le message et supprimer. Pendant l’édition d’une ligne, Entrée en crée une nouvelle juste en dessous, et avec le curseur en milieu de ligne la coupe à cet endroit. Tab et Maj+Tab indentent et désindentent. ⌃⌥1–3 en font un titre, ⌃⌥4 une tâche, ⌃⌥5 une note, ⌃⌥6 une liste numérotée et ⌃⌥7 une citation (Ctrl+Alt sous Windows et Linux), et ⌘↵ coche la tâche en cours de modification. Au survol d’une ligne, vous pouvez la modifier, en faire une note ou une tâche, la mettre dans le message, lui donner une échéance ou la supprimer. « Effacer les faites » et « Tout effacer » suppriment des lignes d’un coup après un second appui. Les touches se changent dans Réglages → Raccourcis.
- **Carte du chat** en bas de chaque conversation : affiche la première ligne et l’avancement des tâches. Touchez-la pour la déplier.
- **Note de session** dans la barre latérale : rassemble la note de chaque espace de travail sur un seul écran, en cartes par session ou en une liste de lignes. Un seul champ de recherche filtre tout : tapez des mots ou des filtres comme `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, avec `-` pour exclure ; il propose des filtres pendant la saisie. Les filtres s’affichent en puces que vous pouvez retirer ou ajouter depuis + Filtre. Triez par échéance, plus récentes, tâches restantes, avancement ou nom de session, et groupez par session, projet, jour d’échéance ou type. Aujourd’hui, En retard, Cette semaine et Tout sont des vues prêtes, et Enregistrer la vue garde les vôtres ; à côté figurent les projets et les sessions ouvertes ou fermées avec leur nombre. Les correspondances sont surlignées, chaque ligne ouvre sa session, et dans la liste de lignes ↑↓, Space, E, Entrée et / fonctionnent au clavier. Les notes des espaces fermés restent jusqu’à ce que vous les supprimiez.
- Chaque ligne d’espace de travail dans la barre latérale indique le nombre de tâches restantes.

## Échéances et rappels

Une tâche peut recevoir une échéance par choix rapide (dans 30 minutes, dans une heure, ce soir, demain à 9:00) ou une heure saisie comme 16:30. La ligne d’échéance devient ambrée le jour même et rouge une fois passée. La cloche à côté active un rappel : à l’heure dite, Paseo envoie une notification qui ouvre la session. Les rappels sont envoyés par le démon tant qu’il tourne ; une échéance dépassée pendant qu’il est arrêté n’est pas notifiée ensuite. Coupez-les dans Réglages → Notifications.

## Réglages

Réglages → Plugins → Note de session règle l’animation des lignes, cases et compteurs : Désactivée, Discrète, Normale ou Vive. Avec « Réduire les animations » activé dans le système, rien ne bouge.

## Données

Les notes, les vues enregistrées, les filtres de la vue d’ensemble et le réglage d’animation sont stockés en JSON simple dans les réglages d’hôte du plugin sur le démon et synchronisés avec toutes les applis connectées. Le plugin n’envoie rien aux agents ni à des services extérieurs ; le texte ne va dans le message que lorsque vous touchez sa flèche. L’interface est en anglais, coréen, japonais, chinois simplifié et traditionnel, espagnol, portugais du Brésil, allemand et français.

Nécessite Paseo 0.21.3 ou plus récent.
