# paseo-session-memo

## Decisions

- 2026-12-18 — Keep the line model: each memo line is its own item (note or todo with due, reminder, indent), not one Markdown document per session. "줄 구조는 지금대로 유지할게요". Revisit only if line-editing bugs keep piling up or native editing breaks.
- 2026-12-18 — The memo pill and Mod+Shift+M unfold the chat card at the bottom of the chat, also when the memo is empty. No popover, no side-pane tab ("사이드바로 열리는건 내가 원하던 방향이 아니야", "왜 자꾸 이상한 팝오버여냐").
