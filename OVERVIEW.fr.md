Note de session garde des notes pour chaque espace de travail : ce qu’il faut retenir, ou faire plus tard, dans cette session. Chaque ligne est une note ou une tâche avec du Markdown en ligne (gras, italique, code et liens), et une tâche peut avoir une échéance et un rappel.

## Où elle apparaît

- **Bouton Note** au-dessus du champ de message, ou ⌘⇧M dans une session (Ctrl+Maj+M sous Windows et Linux) : déplie la carte de note de la session en bas du chat, le curseur dans la ligne d’ajout, même quand la note est vide. Tapez une ligne puis Entrée. Un nouvel appui replie la carte et remet le curseur dans le message.
- **Carte du chat** : dès que la note d’un espace de travail a des lignes, ses conversations affichent la carte en bas du chat, repliée sur la première ligne et l’avancement des tâches. Touchez-la pour la déplier. Au survol d’une ligne, vous pouvez la modifier, en faire une note ou une tâche, la mettre dans le message, lui donner une échéance ou la supprimer. La corbeille à côté de l’avancement supprime des lignes d’un coup : touchez-la, puis choisissez « Effacer les faites » ou « Tout effacer ». Dans un chat affiché dans l’écran d’un autre plugin, comme Streams, il n’y a pas de bouton Note au-dessus du message : une note vide affiche donc un bouton Note en bas du chat, qui déplie la carte. Le raccourci ne fonctionne que dans les onglets d’agent.
- **Note de session** dans la barre latérale : rassemble la note de chaque espace de travail sur un seul écran, en cartes par session ou en une liste de lignes. Un seul champ de recherche filtre tout : tapez des mots ou des filtres comme `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, avec `-` pour exclure. Il propose des filtres pendant la saisie, et les filtres s’affichent en puces que vous pouvez retirer ou ajouter depuis + Filtre. Triez par échéance, plus récentes, tâches restantes, avancement ou nom de session, et groupez par session, projet, jour d’échéance ou type. Aujourd’hui, En retard, Cette semaine et Tout sont des vues prêtes, et Enregistrer la vue garde les vôtres. Les notes des espaces fermés restent jusqu’à ce que vous les supprimiez.
- **Lignes d’espace de travail** dans la barre latérale : elles indiquent combien de lignes compte la note et, tant que des tâches restent ouvertes, combien il en reste.

## Clavier

- Pendant l’édition d’une ligne, Entrée en crée une nouvelle juste en dessous ; avec le curseur en milieu de ligne, elle la coupe à cet endroit. Maj+Entrée passe à la ligne au sein d’une même ligne, et coller plusieurs lignes en ajoute une par ligne.
- Commencer la ligne par `[ ] ` en fait une tâche ; `# `, `## `, `### `, `1. ` et `> ` en font des titres, listes numérotées et citations.
- `/` en début de ligne ou après une espace ouvre un menu de commandes : types de ligne et retrait, échéance (Échéance… ouvre le sélecteur, `/15:30` ou `/demain 9` la fixent directement), rappel activé ou non, fait, mettre dans le message et supprimer.
- Tab et Maj+Tab indentent et désindentent. ⌃⌥1–3 en font un titre, ⌃⌥4 une tâche, ⌃⌥5 une note, ⌃⌥6 une liste numérotée et ⌃⌥7 une citation (Ctrl+Alt sous Windows et Linux), et ⌘↵ coche la tâche en cours de modification.
- Dans la liste de lignes de l’écran Note de session, ↑↓, Space, Entrée, E et / fonctionnent au clavier.
- Les touches se changent dans Réglages → Raccourcis.

## Échéances et rappels

L’échéance d’une tâche se choisit dans le sélecteur d’échéance : ouvrez-le avec l’horloge de la ligne, en touchant l’échéance ou avec Échéance… dans le menu `/`, puis tapez quand, par exemple « demain 15h », « vendredi 18:00 » ou « 25/12 » ; les tournures anglaises et coréennes comme « in 2 hours » marchent aussi. Le sélecteur affiche la date comprise et, quand une heure peut se lire de plusieurs façons (« 3 », c’est 15h aujourd’hui ou 3h demain), les autres lectures en dessous. Sans saisie, il propose dans une heure, ce soir, demain matin et lundi prochain, avec un calendrier du mois à portée de main. Quand il ne comprend pas, Demander à l’IA confie les mots à un agent en arrière-plan de cet espace de travail, qui répond par une heure marquée IA ; il ne tourne que si vous appuyez. Vous pouvez aussi écrire `@` et une heure dans la ligne même, comme « appeler Anne @demain 15h » : un petit menu propose d’en faire l’échéance avec rappel, et un `@` qui ne désigne pas une heure, comme `@here`, reste tel quel. Une échéance fait d’une note une tâche. La ligne d’échéance devient ambrée le jour même et rouge une fois passée. La cloche à côté active un rappel, à l’heure ou 10 minutes, une heure ou un jour avant ; la notification ouvre la session. Les rappels sont envoyés par le démon tant qu’il tourne ; un rappel dont l’heure passe pendant qu’il est arrêté n’est pas envoyé ensuite. Coupez-les dans Réglages → Notifications.

## Réglages

Réglages → Plugins → Note de session règle l’animation des lignes, cases et compteurs : Désactivée, Discrète, Normale ou Vive. Avec « Réduire les animations » activé dans le système, rien ne bouge.

## Données

Les notes, les vues enregistrées, les filtres de la vue d’ensemble et le réglage d’animation sont stockés en JSON simple dans les réglages d’hôte du plugin sur le démon et synchronisés avec toutes les applis connectées. Le plugin n’envoie rien de lui-même. Seulement quand vous choisissez Demander à l’IA dans le sélecteur d’échéance, d’un clic ou avec Entrée quand il est en surbrillance, les mots tapés, l’heure actuelle avec son fuseau horaire et la langue de l’appli vont à un agent en arrière-plan de cet espace de travail. Cet agent tourne sur un petit modèle d’un fournisseur installé, comme Claude ou Codex : les mots parviennent donc à ce fournisseur comme n’importe quel prompt d’agent, et l’agent est archivé une fois terminé. Le texte d’une ligne ne va dans le message que lorsque vous touchez sa flèche. L’interface est en anglais, coréen, japonais, chinois simplifié et traditionnel, espagnol, portugais du Brésil, allemand et français.

Nécessite Paseo 0.21.3 ou plus récent.
