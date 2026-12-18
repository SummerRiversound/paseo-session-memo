import assert from "node:assert/strict";
import { test } from "node:test";
import { place } from "../client/place.ts";

const win = { width: 1000, height: 800 };
const panel = { width: 264, height: 240 };

test("the popover opens below its line when it fits there", () => {
  assert.deepEqual(place({ x: 100, y: 100, width: 300, height: 40 }, panel, win), { side: "below", left: 100, top: 144 });
});

test("with no room below, the popover opens above its line", () => {
  assert.deepEqual(place({ x: 100, y: 700, width: 300, height: 40 }, panel, win), { side: "above", left: 100, top: 456 });
});

test("once above, the popover stays above while it fits there, even when it would now fit below", () => {
  const line = { x: 100, y: 500, width: 300, height: 40 };
  assert.equal(place(line, { width: 264, height: 100 }, win).side, "below");
  assert.equal(place(line, { width: 264, height: 100 }, win, "above").side, "above");
  assert.equal(place({ ...line, y: 60 }, panel, win, "above").side, "below");
});

test("the popover stays 8px inside the window's right and left edges", () => {
  assert.equal(place({ x: 900, y: 100, width: 80, height: 20 }, panel, win).left, 1000 - 8 - 264);
  assert.equal(place({ x: -20, y: 100, width: 80, height: 20 }, panel, win).left, 8);
});

test("in a window too small for it, the popover sticks to the top-left margin", () => {
  assert.deepEqual(place({ x: 50, y: 60, width: 100, height: 20 }, panel, { width: 200, height: 150 }), { side: "above", left: 8, top: 8 });
});
