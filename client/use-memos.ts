import { useSettings } from "@getpaseo/plugin/client";
import { useToast } from "@getpaseo/plugin/client/ui";
import type { Memos } from "../shared/memo-ops";
import { memoSettings } from "../shared/memos";
import { useT } from "./messages";

// The one write path every surface uses. A save against a stale revision (another device saved
// first) is rejected by the host; we reload and tell the user instead of overwriting.
export function useMemos() {
  const settings = useSettings(memoSettings);
  const toast = useToast();
  const { t } = useT();
  const ready = settings.status === "ready" ? settings : null;

  async function update(edit: (memos: Memos) => Memos) {
    if (!ready) return;
    const ok = await ready.save({ ...ready.values, memos: edit(ready.values.memos) }, ready.revision);
    if (!ok) {
      toast.show(t("saveConflict"), { variant: "warning" });
      await settings.reload();
    }
  }

  return {
    status: settings.status,
    error: "error" in settings ? settings.error : null,
    memos: ready?.values.memos ?? null,
    update,
  };
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
