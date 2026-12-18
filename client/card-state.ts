import { useSyncExternalStore } from "react";

// The pill and the chat card are separate contributions, so the card's unfolded state lives here.
// Value per agent tab: absent = folded, 0 = unfolded, >0 = unfolded and focus the add line.
const unfolded = new Map<string, number>();
const listeners = new Set<() => void>();
let seq = 0;

function set(agentId: string, value: number | undefined) {
  if (value === undefined) unfolded.delete(agentId);
  else unfolded.set(agentId, value);
  listeners.forEach((l) => l());
}

/** Pill and shortcut: unfold with the cursor in the add line, or fold if already open. */
export const toggleCard = (agentId: string) => set(agentId, unfolded.has(agentId) ? undefined : ++seq);
/** The card's own header: fold or unfold without moving focus. */
export const setCardOpen = (agentId: string, open: boolean) => set(agentId, open ? 0 : undefined);

export function useCard(agentId: string) {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => unfolded.get(agentId),
  );
}
