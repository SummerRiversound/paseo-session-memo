import type { PluginServerContext } from "@getpaseo/plugin/server";
import { startReminders } from "./server/reminders";
import { memoSettings, prefSettings } from "./shared/memos";

export default function contribute(server: PluginServerContext) {
  const memos = server.registerSettings(memoSettings);
  server.registerSettings(prefSettings);
  return startReminders(server, memos);
}
