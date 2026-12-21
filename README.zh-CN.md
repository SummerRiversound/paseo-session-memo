# Paseo 会话备忘

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md) | **简体中文** | [繁體中文](README.zh-TW.md) | [Español](README.es.md) | [Português](README.pt-BR.md) | [Deutsch](README.de.md) | [Français](README.fr.md)

为每个 Paseo 工作区记录备忘和待办，行内支持 Markdown，还可以设置截止时间和提醒。备忘显示在聊天底部，可从输入框上方的备忘按钮打开，并汇总在侧边栏中。

![聊天底部的备忘卡片、输入框上方的备忘按钮和侧边栏工作区行上的备忘数量](assets/card-zh-CN.png)

## 安装

```bash
paseo plugin add git:SummerRiversound/paseo-session-memo
```

需要 Paseo 0.21.3 或更高版本。界面、备忘的存储位置和限制见 [OVERVIEW.zh-CN.md](OVERVIEW.zh-CN.md)。

## 开发

```bash
npm ci
npm run typecheck
npm test
paseo plugin install "$PWD"
```

## 支持

如果这个插件帮你节省了时间，可以[请我喝杯咖啡](https://ko-fi.com/riversound) ☕ 谢谢！

<a href="https://ko-fi.com/riversound"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" height="36"></a>

## 许可证

MIT
