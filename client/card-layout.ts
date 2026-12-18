/** Below this width the unfolded chat card's first line would be squeezed by its controls. */
export const OWN_ROW_BELOW = 480;

/**
 * Whether the unfolded chat card's controls get their own row above the lines instead of sitting at
 * the first line's end: on a narrow card (a phone, a narrow pane), or before it is measured on a compact layout.
 */
export function toolsOnOwnRow(cardWidth: number, compact: boolean) {
  return cardWidth > 0 ? cardWidth < OWN_ROW_BELOW : compact;
}

/**
 * What the memo shows at the bottom of a chat. An empty, folded memo shows nothing in an agent tab, where
 * the Memo pill opens it, and a chip in a chat embedded in a plugin screen, which has no pills.
 * shortcut: Paseo does not tell a footer where its chat is, so "no agent tab has focus" stands for
 * "embedded" and a tab beside a focused file or terminal shows the chip too; upgrade when the SDK says.
 */
export function footerView({ lines, open, tabFocused, live }: { lines: number; open: boolean; tabFocused: boolean; live: boolean }) {
  if (lines || open) return "card";
  return live && !tabFocused ? "chip" : null;
}
