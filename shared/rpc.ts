import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

/** Reads a due time the rules do not understand with a background agent in the workspace; iso is null when it could not. */
export const parseWhenAI = defineRpc({
  name: "parseWhenAI",
  input: z.object({
    text: z.string().min(1).max(200),
    now: z.string(),
    timeZone: z.string().max(64),
    locale: z.string().max(16),
    workspaceId: z.string().min(1),
  }),
  output: z.object({ iso: z.string().nullable() }),
});
