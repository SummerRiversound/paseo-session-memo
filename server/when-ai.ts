import type { PluginServerContext } from "@getpaseo/plugin/server";
import { parseWhenAI } from "../shared/rpc";
import { pickModel, readWhenAnswer, WHEN_SCHEMA, whenPrompt } from "../shared/when-ai";

const TIMEOUT = 30_000;

// One background agent per request, archived when it finishes. The user's text is never logged.
export function serveWhenAI(server: PluginServerContext) {
  server.handle(parseWhenAI, async (input, { paseo }) => {
    const provider = pickModel((await paseo.providers.snapshot()).entries);
    if (!provider) return { iso: null };
    const agent = await paseo.workspaces.ref(input.workspaceId).agents.create({
      config: { provider },
      title: "Read a due time",
      prompt: whenPrompt(input),
      outputSchema: WHEN_SCHEMA as unknown as Record<string, unknown>,
      background: true,
      autoArchive: true,
    });
    const result = await agent.waitForFinish(TIMEOUT);
    if (result.status !== "idle") {
      console.log(`[session-memo] due reading by AI ended: ${result.status}`);
      // Timed out or stuck on a permission: stop it rather than leave it running.
      if (result.status !== "error") await agent.archive().catch(() => {});
      return { iso: null };
    }
    return { iso: readWhenAnswer(result.lastMessage, new Date(input.now))?.toISOString() ?? null };
  });
}
