# Paseo 工作階段備忘

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md) | **繁體中文** | [Español](README.es.md) | [Português](README.pt-BR.md) | [Deutsch](README.de.md) | [Français](README.fr.md)

為每個 Paseo 工作區記錄備忘和待辦，行內支援 Markdown，還可以設定截止時間和提醒。備忘顯示在聊天底部，可從輸入框上方的備忘按鈕開啟，並彙整在側邊欄中。

![聊天底部的備忘卡片、輸入框上方的備忘按鈕和側邊欄工作區列上的備忘數量](assets/card.png)

## 安裝

```bash
paseo plugin add git:SummerRiversound/paseo-session-memo
```

需要 Paseo 0.21.3 或更新版本。畫面、備忘的儲存位置和限制請見 [OVERVIEW.zh-TW.md](OVERVIEW.zh-TW.md)。

## 開發

```bash
npm ci
npm run typecheck
npm test
paseo plugin install "$PWD"
```

## 支持

如果這個外掛幫你節省了時間，可以[請我喝杯咖啡](https://ko-fi.com/riversound) ☕ 謝謝！

<a href="https://ko-fi.com/riversound"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" height="36"></a>

## 授權

MIT
