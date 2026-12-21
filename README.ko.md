# Paseo용 세션 메모

[English](README.md) | **한국어** | [日本語](README.ja.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [Español](README.es.md) | [Português](README.pt-BR.md) | [Deutsch](README.de.md) | [Français](README.fr.md)

Paseo 워크스페이스마다 메모와 할 일을 남깁니다. 줄 안에 마크다운을 쓰고 마감 시각과 알림을 붙일 수 있습니다. 메모는 채팅 맨 아래에 보이고, 입력창 위 메모 버튼으로 열며, 사이드바에 모입니다.

![채팅 맨 아래의 메모 카드, 입력창 위 메모 버튼, 사이드바 워크스페이스 줄의 메모 개수](assets/card-ko.png)

## 설치

```bash
paseo plugin add git:SummerRiversound/paseo-session-memo
```

Paseo 0.21.3 이상이 필요합니다. 화면, 메모가 저장되는 곳, 제약은 [OVERVIEW.ko.md](OVERVIEW.ko.md)에 있습니다.

## 개발

```bash
npm ci
npm run typecheck
npm test
paseo plugin install "$PWD"
```

## 후원

이 플러그인이 도움이 됐다면 [커피 한 잔](https://ko-fi.com/riversound)으로 응원해 주실 수 있어요 ☕ 고맙습니다!

<a href="https://ko-fi.com/riversound"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" height="36"></a>

## 라이선스

MIT
