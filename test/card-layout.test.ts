import assert from "node:assert/strict";
import { test } from "node:test";
import { footerView, toolsOnOwnRow } from "../client/card-layout.ts";

test("on a phone-width card the controls take their own row above the lines", () => {
  assert.equal(toolsOnOwnRow(366, true), true);
  assert.equal(toolsOnOwnRow(366, false), true);
});

test("on a wide card the controls sit at the first line's end", () => {
  assert.equal(toolsOnOwnRow(640, false), false);
  assert.equal(toolsOnOwnRow(640, true), false);
});

test("before the card is measured, a compact layout starts with the controls on their own row", () => {
  assert.equal(toolsOnOwnRow(0, true), true);
  assert.equal(toolsOnOwnRow(0, false), false);
});

test("a chat with memos shows the card, in a tab or embedded", () => {
  for (const tabFocused of [true, false]) {
    assert.equal(footerView({ lines: 1, open: false, tabFocused, live: true }), "card");
    assert.equal(footerView({ lines: 1, open: true, tabFocused, live: true }), "card");
  }
});

test("an empty memo opened by the pill or the chip shows the card", () => {
  assert.equal(footerView({ lines: 0, open: true, tabFocused: true, live: true }), "card");
  assert.equal(footerView({ lines: 0, open: true, tabFocused: false, live: true }), "card");
});

test("an empty memo leaves agent tabs to the pill and gives embedded chats a chip", () => {
  assert.equal(footerView({ lines: 0, open: false, tabFocused: true, live: true }), null);
  assert.equal(footerView({ lines: 0, open: false, tabFocused: false, live: true }), "chip");
});

test("an archived agent's chat gets no chip for an empty memo", () => {
  assert.equal(footerView({ lines: 0, open: false, tabFocused: false, live: false }), null);
});
