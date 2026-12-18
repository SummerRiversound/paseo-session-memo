Session memo keeps a short to-do checklist for each workspace, for things to do later in that session.

- A card at the bottom of each chat lists the workspace's memos while it has any.
- A Memo pill above the composer opens the checklist; a row's arrow puts its text into the composer.
- A Session memos row in the sidebar opens every workspace's memos on one screen, with a link to each session. Memos of closed workspaces stay there until you clear them.
- Each workspace row in the sidebar shows its open memo count.

Memos are stored as plain JSON in this plugin's host-scope settings on the daemon and sync to every connected client. Nothing is sent elsewhere. Requires Paseo 0.21.3 or later.
