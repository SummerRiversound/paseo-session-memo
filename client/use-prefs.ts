import { useSettings } from "@getpaseo/plugin/client";
import { useToast } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_OVERVIEW, type Overview, type PrefValues, prefSettings, type SavedView } from "../shared/memos";
import { useT } from "./messages";

/**
 * The overview's screen state and saved views. The state lives here first so typing stays instant,
 * and is saved after `delay` ms (0 = now). Every save spreads the whole document, so the animation
 * setting and the other fields survive. A stale revision reloads, as `useMemos` does.
 */
export function useOverviewPrefs() {
  const prefs = useSettings(prefSettings);
  const toast = useToast();
  const { t } = useT();
  const latest = useRef(prefs);
  latest.current = prefs;
  const ready = prefs.status === "ready" ? prefs : null;
  const [local, setLocal] = useState<Overview | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Overview | null>(null);

  useEffect(() => {
    if (ready && !local) setLocal(ready.values.overview);
  }, [ready, local]);

  async function save(edit: (p: PrefValues) => PrefValues) {
    const cur = latest.current;
    if (cur.status !== "ready") return;
    const ok = await cur.save(edit(cur.values), cur.revision);
    if (!ok) {
      toast.show(t("viewConflict"), { variant: "warning" });
      await latest.current.reload();
    }
  }

  function flush() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = pending.current;
    pending.current = null;
    if (next) void save((p) => ({ ...p, overview: next }));
  }
  useEffect(() => flush, []);

  function setOverview(patch: Partial<Overview>, delay = 0) {
    const base = pending.current ?? local ?? ready?.values.overview ?? DEFAULT_OVERVIEW;
    const next = { ...base, ...patch };
    setLocal(next);
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    if (delay) timer.current = setTimeout(flush, delay);
    else flush();
  }

  // Folds a pending screen-state save into this one, so the two do not race on one revision.
  function setViews(edit: (views: SavedView[]) => SavedView[]) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = pending.current;
    pending.current = null;
    return save((p) => ({ ...p, overview: next ?? p.overview, views: edit(p.views) }));
  }

  return {
    status: prefs.status,
    overview: local ?? ready?.values.overview ?? DEFAULT_OVERVIEW,
    views: ready?.values.views ?? [],
    setOverview,
    setViews,
  };
}
