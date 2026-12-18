import assert from "node:assert/strict";
import { test } from "node:test";
import { parseWhen, suggestions } from "../shared/when.ts";

// Local times, so the tests hold in any time zone. 2026-12-18 is a Friday.
const at = (d: number, h: number, m = 0, mo = 11, y = 2026) => new Date(y, mo, d, h, m);
const NOW = at(18, 10, 7);
const best = (text: string, now = NOW, locale = "en") => parseWhen(text, now, locale).best;
const all = (text: string, now = NOW) => {
  const r = parseWhen(text, now);
  return [r.best, ...r.alternatives];
};

test("Korean day words with a time", () => {
  assert.deepEqual(best("내일 오후 3시"), at(19, 15));
  assert.deepEqual(best("내일 9시"), at(19, 9));
  assert.deepEqual(best("내일9시"), at(19, 9));
  assert.deepEqual(best("모레 아침"), at(20, 9));
  assert.deepEqual(best("글피 저녁"), at(21, 18));
  assert.deepEqual(best("오늘 밤"), at(18, 21));
  assert.deepEqual(best("오늘밤 11시"), at(18, 23));
  assert.deepEqual(best("오후 3시 반"), at(18, 15, 30));
  assert.deepEqual(best("3시 30분"), at(18, 15, 30));
  assert.deepEqual(best("내일 점심"), at(19, 12));
  assert.deepEqual(best("세 시"), at(18, 15));
  // With a day named, a bare hour reads as daytime.
  assert.deepEqual(all("내일 3시"), [at(19, 15), at(19, 3)]);
  assert.deepEqual(best("tomorrow 8"), at(19, 8));
});

test("English day words with a time, in either order", () => {
  assert.deepEqual(best("tomorrow at 9"), at(19, 9));
  assert.deepEqual(best("9am tomorrow"), at(19, 9));
  assert.deepEqual(best("tomorrow 3:30 pm"), at(19, 15, 30));
  assert.deepEqual(best("tonight"), at(18, 21));
  assert.deepEqual(best("tomorrow noon"), at(19, 12));
  assert.deepEqual(best("midnight"), at(19, 0));
  assert.deepEqual(best("day after tomorrow 8pm"), at(20, 20));
  assert.deepEqual(best("this evening"), at(18, 18));
  assert.deepEqual(best("today"), at(18, 18));
});

test("weekdays: the coming one, this week's and next week's", () => {
  // Friday morning: Friday evening is today, Friday morning has passed.
  assert.deepEqual(all("금요일 저녁 7시"), [at(18, 19), at(25, 19), at(25, 7)]);
  assert.deepEqual(best("friday 7pm"), at(18, 19));
  assert.deepEqual(best("월요일"), at(21, 9));
  assert.deepEqual(best("다음 주 월요일 10시"), at(21, 10));
  assert.deepEqual(best("다음 주 금요일"), at(25, 9));
  assert.deepEqual(best("next friday"), at(25, 9));
  assert.deepEqual(best("이번 주 토요일"), at(19, 9));
  assert.deepEqual(best("금욜까지"), at(25, 9), "this Friday 9:00 has passed, so next Friday");
  assert.deepEqual(best("next week"), at(21, 9));
});

test("a week boundary: on Sunday next week starts tomorrow", () => {
  const sunday = at(20, 20);
  assert.deepEqual(best("다음 주 월요일", sunday), at(21, 9));
  assert.deepEqual(best("monday", sunday), at(21, 9));
  // This week (Monday to Sunday) is over except today.
  assert.equal(best("이번 주 금요일", sunday)!.getTime() < sunday.getTime(), true, "past, as said");
  assert.deepEqual(best("sunday 9pm", sunday), at(20, 21));
});

test("relative times count from now", () => {
  assert.deepEqual(best("in 2 hours"), at(18, 12, 7));
  assert.deepEqual(best("2시간 뒤"), at(18, 12, 7));
  assert.deepEqual(best("30분 후"), at(18, 10, 37));
  assert.deepEqual(best("한 시간 뒤"), at(18, 11, 7));
  assert.deepEqual(best("1시간 반 뒤"), at(18, 11, 37));
  assert.deepEqual(best("in 1 hour 30 min"), at(18, 11, 37));
  assert.deepEqual(best("in half an hour"), at(18, 10, 37));
  assert.deepEqual(best("3일 뒤"), at(21, 10, 7));
  assert.deepEqual(best("in 3 days"), at(21, 10, 7));
  assert.deepEqual(best("3일 뒤 오후 2시"), at(21, 14));
  assert.deepEqual(best("2 hours from now"), at(18, 12, 7));
  assert.deepEqual(best("2時間後"), at(18, 12, 7));
});

test("dates, rolling over to next month or next year", () => {
  assert.deepEqual(best("12/25"), at(25, 9));
  assert.deepEqual(best("Dec 25 3pm"), at(25, 15));
  assert.deepEqual(best("25 dec"), at(25, 9));
  assert.deepEqual(best("12월 25일 오후 2시"), at(25, 14));
  assert.deepEqual(best("1/5"), at(5, 9, 0, 0, 2027));
  assert.deepEqual(best("12/1"), at(1, 9, 0, 11, 2027), "already past this year");
  assert.deepEqual(best("25일"), at(25, 9));
  assert.deepEqual(best("3일"), at(3, 9, 0, 0, 2027), "past this month");
  assert.deepEqual(best("31일", at(5, 10, 0, 1)), at(31, 9, 0, 2), "February has no 31st");
  assert.deepEqual(best("2027-01-05 14:00"), at(5, 14, 0, 0, 2027));
  assert.deepEqual(best("25/12", NOW, "fr"), at(25, 9));
  assert.equal(best("2/30"), null);
});

test("a bare hour is the nearest future one, with the other readings after it", () => {
  assert.deepEqual(all("3시"), [at(18, 15), at(19, 3), at(19, 15)]);
  assert.deepEqual(all("3"), [at(18, 15), at(19, 3), at(19, 15)]);
  // 9:30 reads as morning first, so tomorrow's.
  assert.deepEqual(best("9:30"), at(19, 9, 30));
  assert.deepEqual(best("15:30"), at(18, 15, 30));
  assert.deepEqual(best("9:05", at(18, 14)), at(19, 9, 5));
  assert.deepEqual(best("0930"), at(19, 9, 30));
  assert.deepEqual(best("오늘 9시"), at(18, 21), "today 9 AM has passed");
});

test("past readings never come first while a future one exists", () => {
  const r = parseWhen("오늘 9시", NOW);
  assert.equal(r.alternatives.every((d) => d > NOW), true);
  assert.equal(r.best! > NOW, true);
});

test("filler words and particles are ignored", () => {
  assert.deepEqual(best("내일까지"), at(19, 9));
  assert.deepEqual(best("금요일 저녁 7시 전에"), at(18, 19));
  assert.deepEqual(best("by tomorrow 5pm"), at(19, 17));
  assert.deepEqual(best("on friday at 8pm"), at(18, 20));
  assert.deepEqual(best("3시에"), at(18, 15));
});

test("the other app languages: clock times, today and tomorrow, weekdays", () => {
  assert.deepEqual(best("demain 14:30", NOW, "fr"), at(19, 14, 30));
  assert.deepEqual(best("明日 9時", NOW, "ja"), at(19, 9));
  assert.deepEqual(best("明天 下午3点", NOW, "zh-CN"), at(19, 15));
  assert.deepEqual(best("mañana 9:00", NOW, "es"), at(19, 9));
  assert.deepEqual(best("amanhã 14h", NOW, "pt-BR"), at(19, 14));
  assert.deepEqual(best("morgen 9 Uhr", NOW, "de"), at(19, 9));
  assert.deepEqual(best("lundi", NOW, "fr"), at(21, 9));
  assert.deepEqual(best("montag 10:00", NOW, "de"), at(21, 10));
  assert.deepEqual(best("viernes 18:00", NOW, "es"), at(18, 18));
  assert.deepEqual(best("月曜日", NOW, "ja"), at(21, 9));
  assert.deepEqual(best("星期一", NOW, "zh-CN"), at(21, 9));
  assert.deepEqual(best("hoy 20:00", NOW, "es"), at(18, 20));
});

test("text without a time is not a due", () => {
  for (const s of ["", "다나", "here", "todo", "회의 준비", "h1", "1.", "see src/foo"]) assert.equal(best(s), null, s);
});

test("spans cover the recognised words only", () => {
  const text = "금요일 저녁 7시 전에";
  const { spans } = parseWhen(text, NOW);
  assert.deepEqual(spans.map(([s, e]) => text.slice(s, e)), ["금요일", "저녁", "7시"]);
  const t2 = "call bob tomorrow at 9";
  assert.deepEqual(parseWhen(t2, NOW).spans.map(([s, e]) => t2.slice(s, e)), ["tomorrow", "9"]);
});

test("suggestions follow the clock", () => {
  assert.deepEqual(suggestions(NOW).map((s) => [s.key, s.at]), [
    ["in1h", at(18, 11, 7)],
    ["evening", at(18, 18)],
    ["tomorrow", at(19, 9)],
    ["nextMonday", at(21, 9)],
  ]);
  assert.equal(suggestions(at(18, 17, 30)).some((s) => s.key === "evening"), false, "too close to evening");
  assert.deepEqual(suggestions(at(20, 10)).at(-1)!.at, at(21, 9), "on Sunday next Monday is tomorrow");
});
