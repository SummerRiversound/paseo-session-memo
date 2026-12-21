# Paseo 用セッションメモ

[English](README.md) | [한국어](README.ko.md) | **日本語** | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [Español](README.es.md) | [Português](README.pt-BR.md) | [Deutsch](README.de.md) | [Français](README.fr.md)

Paseo のワークスペースごとにメモと ToDo を残します。行の中で Markdown を使え、期限と通知も付けられます。メモはチャットの一番下に表示され、入力欄の上のメモボタンから開き、サイドバーにまとまります。

![チャットの一番下のメモカード、入力欄の上のメモボタン、サイドバーのワークスペース行のメモ件数](assets/card.png)

## インストール

```bash
paseo plugin add git:SummerRiversound/paseo-session-memo
```

Paseo 0.21.3 以降が必要です。画面、メモの保存場所、制限は [OVERVIEW.ja.md](OVERVIEW.ja.md) にあります。

## 開発

```bash
npm ci
npm run typecheck
npm test
paseo plugin install "$PWD"
```

## サポート

このプラグインが役に立ったら、[コーヒーを一杯](https://ko-fi.com/riversound)おごっていただけるとうれしいです ☕ ありがとうございます！

<a href="https://ko-fi.com/riversound"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" height="36"></a>

## ライセンス

MIT
