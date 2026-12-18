# Session memo for Paseo

Notes and todos for each Paseo workspace, with inline Markdown, optional due times and reminders. They show above the composer, at the bottom of the chat and in the sidebar.

![Session memo](assets/session.png)

## Install

```bash
paseo plugin add git:SummerRiversound/paseo-session-memo
```

Requires Paseo 0.21.3 or later. [OVERVIEW.md](OVERVIEW.md) describes the screens, where memos are stored and the limits.

## Develop

```bash
npm ci
npm run typecheck
npm test
paseo plugin install "$PWD"
```

## License

MIT
