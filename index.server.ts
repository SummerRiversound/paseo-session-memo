import type { PluginServerContext } from "@getpaseo/plugin/server";
import { startReminders } from "./server/reminders";
import { serveWhenAI } from "./server/when-ai";
import { memoSettings, prefSettings } from "./shared/memos";

export default function contribute(server: PluginServerContext) {
  const memos = server.registerSettings(memoSettings);
  server.registerSettings(prefSettings);
  serveWhenAI(server);
  return startReminders(server, memos);
}
