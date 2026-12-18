# paseo-session-memo

## Decisions

- 2026-12-18 — Keep the line model: each memo line is its own item (note or todo with due, reminder, indent), not one Markdown document per session. "줄 구조는 지금대로 유지할게요". Revisit only if line-editing bugs keep piling up or native editing breaks.
- 2026-12-18 — The memo pill and Mod+Shift+M unfold the chat card at the bottom of the chat, also when the memo is empty. No popover, no side-pane tab ("사이드바로 열리는건 내가 원하던 방향이 아니야", "왜 자꾸 이상한 팝오버여냐").
- 2026-12-18 — Unfolded, the chat card has no header row: its controls (progress, trash, overview, shortcut, fold) sit at the first line's end, since the header only repeated the first line ("펼치면 머리 줄을 첫 줄에 합쳐 주세요"). Folded, the header shows the first line as the summary. Clearing is a muted trash icon that turns into red clear-done / clear-all choices on the first press.
  - Exception for a narrow card (measured under 480px: a phone or a narrow pane): the controls get a row of their own above the lines, since at the first line's end they squeezed it into a 100px column. While the red clear choices show, the progress, overview and shortcut step aside so the choices fit (audit fix released in 0.3.3).
- 2026-12-18 — A chat embedded in another plugin's screen (Streams) has no composer pills, so an empty memo shows a Memo chip at the bottom of the conversation there, where the card appears; not in the composer's toolbar ("대화 맨 아래에 나오는 Streams 채팅 전용 메모 칩으로 진행해줘"). Agent tabs keep the pill only.
