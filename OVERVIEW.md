Session memo keeps notes for each workspace: lines you want to remember later in that session. Any line can be a plain note or a todo, and lines support inline Markdown (bold, italic, code, links).

- A Memo pill above the composer opens the session's memo. Add a line with Enter; Tab (or starting a line with "[ ] ") makes it a todo. A line's arrow puts its text into the composer.
- A one-line card at the bottom of each chat shows the memo's first line and todo progress; press it to unfold the lines.
- A Session memos row in the sidebar opens every workspace's memo as cards, with search, a "todos left" filter and a link to each session. Memos of closed workspaces stay there until you clear them.
- Each workspace row in the sidebar shows its open todo count.

Checking, adding, removing and finishing todos animate with springs and small bursts; with Reduce Motion on, changes apply without motion.

Memos are stored as plain JSON in this plugin's host-scope settings on the daemon and sync to every connected client. Nothing is sent elsewhere. Requires Paseo 0.21.3 or later.
