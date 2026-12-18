Session memo keeps notes for each workspace: what to remember, or do later, in that session. Each line is a note or a todo, and lines take inline Markdown: bold, italic, code and links.

## Where it shows

- **Memo pill** above the composer, or ⌘⇧M in a session (Ctrl+Shift+M on Windows and Linux), unfolds the session's memo card at the bottom of the chat, even when it is empty, with the cursor in the add line; pressing it again folds the card. Type a line and press Enter. Shift+Enter adds a break within a line, and pasting several lines adds one line each. Starting a line with `[ ] ` makes it a todo; `# `, `## `, `### `, `1. ` and `> ` make headings, numbered lists and quotes, and `/` at the start of a line or after a space opens a command menu: line types and indent, a due time (Due… opens the due picker; `/15:30` or `/tomorrow 9` sets one directly), reminder on or off, done, put into the prompt, and delete. While editing a line, Enter makes a new line below it, and with the cursor mid-line it splits the line there. Tab and Shift+Tab indent and outdent. ⌃⌥1–3 make a heading, ⌃⌥4 a todo, ⌃⌥5 a note, ⌃⌥6 a numbered list and ⌃⌥7 a quote (Ctrl+Alt on Windows and Linux), and ⌘↵ checks off the todo being edited. Hover a line to edit it, turn it into a note or todo, put its text into the prompt, give it a due time, or delete it. Clear done and Clear all remove lines in one go after a second press. The keys can be changed in Settings → Shortcuts.
- **Chat card** at the bottom of each conversation shows the memo's first line and todo progress. Press it to unfold the lines.
- **Session memo** in the sidebar gathers every workspace's memo on one screen, as cards per session or as one list of lines. One search box filters everything: type words, or tokens such as `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, with `-` to exclude; it suggests tokens as you type. Filters show as chips you can remove or add from + Filter. Sort by due time, newest, todos left, progress or session name, and group by session, project, due day or kind. Today, Overdue, This week and All are ready-made views, and Save current view keeps your own; projects and live or closed sessions sit beside them with counts. Matches are highlighted, each line links to its session, and in the line list ↑↓, Space, E, Enter and / work from the keyboard. Memos of closed workspaces stay until you delete them.
- Each workspace row in the sidebar shows how many todos are left.

## Due times and reminders

A todo gets its due time in the due picker: open it from the clock on the line, by pressing the due time, or with Due… in the `/` menu, then type when in words, such as “tomorrow 3pm”, “in 2 hours”, “Friday evening” or “Dec 25”. The picker shows the date it understood and, when a time can mean more than one thing (“3” is 3 PM today or 3 AM tomorrow), the other readings below it. With nothing typed it suggests in an hour, this evening, tomorrow morning and next Monday, with a month calendar one step away. You can also write `@` and a time right in the line, as in “call Dana @tomorrow 3pm”: a small menu offers to make it the due time with a reminder, and an `@` that names no time, like `@here`, stays as written. A due time makes a note a todo. The due line turns amber on the day and red once it passes. The bell beside it turns a reminder on, at the due time or 10 minutes, an hour or a day before; the notification opens the session. Reminders are sent by the daemon while it is running; one whose time passes while it is stopped is not sent afterwards. Mute them under Settings → Notifications.

## Settings

Settings → Plugins → Session memo sets how much lines, checkboxes and counts animate: Off, Subtle, Normal or Lively. With the system's Reduce Motion on, nothing moves.

## Data

Memos, saved views, the overview's filters and the animation setting are stored as plain JSON in this plugin's host settings on the daemon and sync to every app connected to it. The plugin sends nothing to agents or outside services; text goes into a prompt only when you press its arrow. The interface is in English, Korean, Japanese, Simplified and Traditional Chinese, Spanish, Brazilian Portuguese, German and French.

Requires Paseo 0.21.3 or later.
