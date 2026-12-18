import type { PluginServerContext } from "@getpaseo/plugin/server";
import { memoSettings } from "./shared/memos";

export default function contribute(server: PluginServerContext) {
  server.registerSettings(memoSettings);
  return () => {};
}
