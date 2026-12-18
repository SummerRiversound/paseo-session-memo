import assert from "node:assert/strict";
import { test } from "node:test";
import { toolsOnOwnRow } from "../client/card-layout.ts";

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
