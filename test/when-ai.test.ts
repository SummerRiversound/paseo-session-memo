import assert from "node:assert/strict";
import { test } from "node:test";
import { localIso, pickModel, readWhenAnswer, whenPrompt } from "../shared/when-ai.ts";

const NOW = new Date("2026-12-18T01:07:00.000Z");

test("now is given as wall-clock time with the zone's offset", () => {
  assert.equal(localIso(NOW, "Asia/Seoul"), "2026-12-18T10:07:00+09:00");
  assert.equal(localIso(NOW, "UTC"), "2026-12-18T01:07:00+00:00");
  assert.equal(localIso(NOW, "America/New_York"), "2026-12-17T20:07:00-05:00");
});

test("the prompt carries now, the zone and the text between markers", () => {
  const p = whenPrompt({ text: "after the standup", now: NOW.toISOString(), timeZone: "Asia/Seoul", locale: "ko" });
  assert.match(p, /Now is 2026-12-18T10:07:00\+09:00 \(Asia\/Seoul\)/);
  assert.match(p, /<<<\nafter the standup\n>>>$/);
  assert.match(whenPrompt({ text: "x", now: NOW.toISOString(), timeZone: "Not/AZone", locale: "en" }), /\(UTC\)/, "unknown zone falls back to UTC");
});

test("an answer is accepted only as JSON with an offset ISO time near now", () => {
  assert.deepEqual(readWhenAnswer('{"iso":"2026-12-19T15:00:00+09:00","note":"tomorrow"}', NOW), new Date("2026-12-19T06:00:00Z"));
  assert.deepEqual(readWhenAnswer('Here: ```json\n{"iso":"2026-12-19T06:00:00Z"}\n```', NOW), new Date("2026-12-19T06:00:00Z"));
  assert.equal(readWhenAnswer('{"iso":null,"note":"no time"}', NOW), null);
  assert.equal(readWhenAnswer('{"iso":"2026-12-19T15:00:00"}', NOW), null, "no offset");
  assert.equal(readWhenAnswer('{"iso":"tomorrow"}', NOW), null);
  assert.equal(readWhenAnswer('{"iso":"2040-01-01T00:00:00Z"}', NOW), null, "too far");
  assert.equal(readWhenAnswer('{"iso":"2026-13-40T00:00:00Z"}', NOW), null, "not a date");
  assert.equal(readWhenAnswer("not json", NOW), null);
  assert.equal(readWhenAnswer(null, NOW), null);
});

test("the agent runs on a ready provider, preferring Claude and a small model", () => {
  const models = [
    { id: "opus", label: "Opus", isDefault: true },
    { id: "haiku", label: "Haiku" },
  ];
  assert.equal(
    pickModel([
      { provider: "codex", status: "ready", models: [{ id: "gpt", isDefault: true }] },
      { provider: "claude", status: "ready", models },
    ]),
    "claude/haiku",
  );
  assert.equal(pickModel([{ provider: "claude", status: "error", models }, { provider: "x", status: "ready", models: [{ id: "m1", isDefault: true }] }]), "x/m1");
  assert.equal(pickModel([{ provider: "claude", status: "ready", enabled: false, models }]), null);
  assert.equal(pickModel([{ provider: "x", status: "ready", models: [{ id: "big" }, { id: "dflt", isDefault: true }] }]), "x/dflt");
  assert.equal(pickModel([]), null);
});
