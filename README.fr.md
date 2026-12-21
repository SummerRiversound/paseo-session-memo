# Note de session pour Paseo

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [Español](README.es.md) | [Português](README.pt-BR.md) | [Deutsch](README.de.md) | **Français**

Des notes et des tâches pour chaque espace de travail Paseo, avec du Markdown en ligne, des échéances et des rappels facultatifs. Elles s’affichent en bas du chat, s’ouvrent depuis le bouton Note au-dessus du champ de message et se retrouvent dans la barre latérale.

![La carte de note en bas d’un chat, le bouton Note au-dessus du champ de message et les compteurs de notes sur les lignes de la barre latérale](assets/card.png)

## Installation

```bash
paseo plugin add git:SummerRiversound/paseo-session-memo
```

Nécessite Paseo 0.21.3 ou plus récent. [OVERVIEW.fr.md](OVERVIEW.fr.md) décrit les écrans, l’endroit où les notes sont stockées et les limites.

## Développement

```bash
npm ci
npm run typecheck
npm test
paseo plugin install "$PWD"
```

## Soutien

Si ce plugin vous fait gagner du temps, vous pouvez [m'offrir un café](https://ko-fi.com/riversound) ☕ Merci !

<a href="https://ko-fi.com/riversound"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" height="36"></a>

## Licence

MIT
