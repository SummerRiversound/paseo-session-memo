import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { migrateFromV1 } from "./memo-ops";

const item = z.object({
  id: z.string(),
  kind: z.enum(["note", "todo"]),
  text: z.string(),
  done: z.boolean(),
  due: z.string().optional(),
  remind: z.boolean().optional(),
});

// One host-scope document shared by every connected client of the daemon.
export const memoSettings = defineSettings({
  id: "memos",
  scope: "host",
  version: 2,
  schema: z.object({ memos: z.record(z.string(), z.array(item)).default({}) }),
  migrate: (values, fromVersion) => (fromVersion < 2 ? migrateFromV1(values) : values),
});

export const MOTION_LEVELS = ["off", "subtle", "normal", "lively"] as const;
export type MotionLevel = (typeof MOTION_LEVELS)[number];

export const prefSettings = defineSettings({
  id: "prefs",
  scope: "host",
  version: 1,
  schema: z.object({ motion: z.enum(MOTION_LEVELS).default("normal") }),
});
