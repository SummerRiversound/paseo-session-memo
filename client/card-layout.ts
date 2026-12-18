/** Below this width the unfolded chat card's first line would be squeezed by its controls. */
export const OWN_ROW_BELOW = 480;

/**
 * Whether the unfolded chat card's controls get their own row above the lines instead of sitting at
 * the first line's end: on a narrow card (a phone, a narrow pane), or before it is measured on a compact layout.
 */
export function toolsOnOwnRow(cardWidth: number, compact: boolean) {
  return cardWidth > 0 ? cardWidth < OWN_ROW_BELOW : compact;
}
