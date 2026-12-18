import type { PluginServerContext, PluginSettings } from "@getpaseo/plugin/server";
import { remindersDue } from "../shared/due";
import type { memoSettings } from "../shared/memos";

const TICK = 20_000;

// Sends one notification when a reminded todo's reminder time (its due time, or minutes before it)
// passes while the daemon runs.
// shortcut: a due time that passes while the daemon is stopped is not notified afterwards;
// persist a "notified" mark if missed reminders ever need catching up.
export function startReminders(server: PluginServerContext, settings: PluginSettings<typeof memoSettings.schema>) {
  let last = Date.now();
  let busy = false;

  async function tick() {
    if (busy) return;
    busy = true;
    const now = Date.now();
    try {
      const state = await settings.read();
      if (state.status !== "ready") return;
      const memos = state.values.memos;
      const due = remindersDue(memos, last, now);
      if (due.length === 0) return;
      for (const { workspaceId, item } of due) {
        const at = new Date(item.due!).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
        const result = await server.notifications.send({
          title: item.text.split("\n")[0].slice(0, 160),
          // The daemon does not know the app's language, so the body is the due time alone.
          body: `⏰ ${at}`,
          key: `due:${item.id}:${item.due}:${item.remindBefore ?? 0}`,
          open: { type: "workspace", workspaceId },
        });
        if (result.status !== "sent") console.log(`[session-memo] reminder ${item.id}: ${result.status}`);
      }
    } catch (error) {
      console.error("[session-memo] reminder check failed", error);
    } finally {
      last = now;
      busy = false;
    }
  }

  const timer = setInterval(() => void tick(), TICK);
  return () => clearInterval(timer);
}

