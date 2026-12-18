import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { migrateFromV1 } from "./memo-ops";
import { GROUPS, SORTS } from "./query";

const item = z.object({
  id: z.string(),
  kind: z.enum(["note", "todo"]),
  text: z.string(),
  done: z.boolean(),
  due: z.string().optional(),
  remind: z.boolean().optional(),
  remindBefore: z.number().optional(),
  at: z.number().optional(),
  indent: z.number().optional(),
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
  // Fields added later carry defaults, so documents saved by older versions still load.
  schema: z.object({
    motion: z.enum(MOTION_LEVELS).default("normal"),
    overview: z
      .object({
        query: z.string().default(""),
        sort: z.enum(SORTS).default("due"),
        dir: z.enum(["asc", "desc"]).default("asc"),
        group: z.enum(GROUPS).default("session"),
        layout: z.enum(["cards", "lines"]).default("cards"),
        showDone: z.boolean().default(true),
        showClosed: z.boolean().default(true),
      })
      .prefault({}),
    views: z.array(z.object({ id: z.string(), name: z.string(), query: z.string() })).default([]),
  }),
});

export type PrefValues = z.output<typeof prefSettings.schema>;
export type Overview = PrefValues["overview"];
export type SavedView = PrefValues["views"][number];

export const DEFAULT_OVERVIEW: Overview = prefSettings.schema.parse({}).overview;
