import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

const item = z.object({ id: z.string(), text: z.string(), done: z.boolean() });

// One host-scope document shared by every connected client of the daemon.
export const memoSettings = defineSettings({
  id: "memos",
  scope: "host",
  version: 1,
  schema: z.object({ memos: z.record(z.string(), z.array(item)).default({}) }),
});
