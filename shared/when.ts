// Due times typed in words: "tomorrow 3pm", "금요일 저녁 7시", "in 2 hours", "12/25". Korean and English
// fully; the other app languages by clock times, today/tomorrow words and weekday names.
// All calendar maths is in the local time zone of the device or daemon.

export interface When {
  /** The most likely moment; a past one only when nothing future fits. */
  best: Date | null;
  /** Other readings, most likely first, at most 3, all in the future while `best` is. */
  alternatives: Date[];
  /** [start, end) of the recognised words in the text, in order. */
  spans: [number, number][];
}

/** "Tomorrow" in the app languages. */
export const TOMORROW = ["tomorrow", "tmr", "tmrw", "내일", "明日", "明天", "mañana", "manana", "amanhã", "amanha", "morgen", "demain"];
const TODAY = ["today", "오늘", "今日", "今天", "hoy", "hoje", "heute", "aujourd'hui", "aujourd hui"];
const DAY_AFTER = ["day after tomorrow", "내일모레", "내일 모레", "모레", "明後日", "あさって", "后天", "後天", "pasado mañana", "pasado manana", "depois de amanhã", "depois de amanha", "übermorgen", "uebermorgen", "après-demain", "apres-demain"];

// Sunday = 0. Latin names for es, pt, de, fr and en.
const WEEKDAYS: Record<string, number> = {
  sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tues: 2, tue: 2, wednesday: 3, wed: 3, thursday: 4, thurs: 4, thur: 4, thu: 4, friday: 5, fri: 5, saturday: 6, sat: 6,
  domingo: 0, lunes: 1, martes: 2, miércoles: 3, miercoles: 3, jueves: 4, viernes: 5, sábado: 6, sabado: 6,
  "segunda-feira": 1, segunda: 1, "terça-feira": 2, terça: 2, terca: 2, "quarta-feira": 3, quarta: 3, "quinta-feira": 4, quinta: 4, "sexta-feira": 5, sexta: 5,
  sonntag: 0, montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6, sonnabend: 6,
  dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6,
};
const KO_DAYS = "일월화수목금토";
const JA_DAYS = "日月火水木金土";
const ZH_DAYS = "日一二三四五六";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";

// Korean native numbers, as in "한 시간 뒤" or "세 시".
const KNUM: Record<string, number> = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12 };
const EN_NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

type Mer = "am" | "pm";
interface Period {
  mer: Mer;
  /** Am or pm said outright (오후, 午後), not implied by a time of day (저녁, evening). */
  hard?: boolean;
  /** The time it means on its own. */
  h: number;
}
const PERIODS: Record<string, Period> = {
  오전: { mer: "am", hard: true, h: 9 }, 오후: { mer: "pm", hard: true, h: 15 },
  아침: { mer: "am", h: 9 }, 새벽: { mer: "am", h: 6 }, 점심: { mer: "pm", h: 12 }, 낮: { mer: "pm", h: 12 }, 저녁: { mer: "pm", h: 18 }, 밤: { mer: "pm", h: 21 },
  morning: { mer: "am", h: 9 }, afternoon: { mer: "pm", h: 15 }, evening: { mer: "pm", h: 18 }, night: { mer: "pm", h: 21 },
  午前: { mer: "am", hard: true, h: 9 }, 午後: { mer: "pm", hard: true, h: 15 }, 上午: { mer: "am", hard: true, h: 9 }, 下午: { mer: "pm", hard: true, h: 15 },
  朝: { mer: "am", h: 9 }, 早上: { mer: "am", h: 9 }, 中午: { mer: "pm", h: 12 }, 夕方: { mer: "pm", h: 18 }, 晚上: { mer: "pm", h: 20 }, 夜: { mer: "pm", h: 21 },
};

type DatePart =
  | { offset: number; keepClock?: boolean }
  | { weekday: number; week?: 0 | 1 }
  | { month: number; day: number; year?: number }
  | { day: number };

interface Parts {
  date?: DatePart;
  /** "in 2 hours": a moment counted from now. */
  minutes?: number;
  hour?: number;
  minute?: number;
  /** The hour reads one way only: 13-23, 0, "09:00", "14h". */
  fixed?: boolean;
  /** Written as h:mm, which reads as on a 24-hour clock first. */
  colon?: boolean;
  /** am/pm written after the number. */
  mer?: Mer;
  period?: Period;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const alt = (words: string[]) => [...words].sort((a, b) => b.length - a.length).map(esc).join("|");
// Not glued to a letter or digit before; Latin words also not glued after (Korean takes particles: 내일까지).
const B = "(?<![\\p{L}\\d])";
const E = "(?![a-zà-ÿ])";
const num = (s: string) => KNUM[s] ?? EN_NUM[s] ?? Number(s);

const UNIT: Record<string, number> = {};
for (const u of ["m", "min", "mins", "minute", "minutes", "분", "分"]) UNIT[u] = 1;
for (const u of ["h", "hr", "hrs", "hour", "hours", "시간", "時間", "小时", "小時", "个小时", "個小時"]) UNIT[u] = 60;
for (const u of ["d", "day", "days", "일", "日", "天"]) UNIT[u] = 1440;
for (const u of ["w", "wk", "wks", "week", "weeks", "주", "週間", "周", "週"]) UNIT[u] = 10080;

/** Sums "1 hour 30 min", "2시간 반", "half an hour" into minutes. */
function duration(text: string): number {
  let total = 0;
  const re = new RegExp(`(half an?|\\d+(?:\\.\\d+)?|${alt(Object.keys(KNUM))}|${alt(Object.keys(EN_NUM))})\\s*(${alt(Object.keys(UNIT))})(\\s*반)?`, "gu");
  for (const m of text.matchAll(re)) {
    const n = m[1].startsWith("half") ? 0.5 : num(m[1]);
    total += n * UNIT[m[2]] + (m[3] ? UNIT[m[2]] / 2 : 0);
  }
  return total;
}

function relative(p: Parts, text: string) {
  if (p.minutes !== undefined || p.date) return false;
  const mins = duration(text);
  if (!mins) return false;
  // Whole days keep the clock (and take a typed time); hours and minutes count from now.
  if (mins % 1440 === 0) p.date = { offset: mins / 1440, keepClock: true };
  else p.minutes = mins;
  return true;
}

function setTime(p: Parts, h: number, m: number, extra: Partial<Parts> = {}) {
  if (p.hour !== undefined || h > 23 || m > 59) return false;
  Object.assign(p, { hour: h, minute: m, fixed: h > 12 || h === 0, ...extra });
  return true;
}

type Rule = [RegExp, (m: RegExpMatchArray, p: Parts) => boolean];

function rules(locale: string): Rule[] {
  const dayFirst = /^(es|pt|de|fr)/i.test(locale);
  const n = `(?:half an?|\\d+(?:\\.\\d+)?|${alt(Object.keys(EN_NUM))})`;
  const enUnit = "(?:minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|wks?|w)";
  const r = (src: string) => new RegExp(src, "gu");
  const date = (p: Parts, d: DatePart) => (p.date ? false : ((p.date = d), true));
  return [
    // 2027-01-05
    [r(`${B}(\\d{4})-(\\d{1,2})-(\\d{1,2})(?!\\d)`), (m, p) => date(p, { year: +m[1], month: +m[2], day: +m[3] })],
    // Relative: 30분 뒤, 2시간 반 후, 한 시간 뒤, 3일 뒤, 2時間後, in 2 hours, in 1 hour 30 min, 3 days from now.
    [r(`${B}((?:(?:\\d+|${alt(Object.keys(KNUM))})\\s*(?:주|일|시간|분)(?:\\s*반)?\\s*)+)(?:뒤|후|있다가|이따가?)`), (m, p) => relative(p, m[1])],
    [r(`${B}((?:\\d+\\s*(?:分|時間|小时|小時|个小时|個小時|日|天|週間|周|週)\\s*)+)(?:後|后|以后|以後)`), (m, p) => relative(p, m[1])],
    [r(`${B}in\\s+((?:${n}\\s*${enUnit}${E}(?:\\s*(?:and\\s+)?)?)+)`), (m, p) => relative(p, m[1])],
    [r(`${B}((?:${n}\\s*${enUnit}${E}\\s*)+)(?:later|from now)${E}`), (m, p) => relative(p, m[1])],
    // 12월 25일, 12月25日
    [r(`${B}(\\d{1,2})\\s*[월月]\\s*(\\d{1,2})\\s*[일日号號]?`), (m, p) => date(p, { month: +m[1], day: +m[2] })],
    // 12/25 (25/12 in day-first languages), 25.12.
    [
      r(`${B}(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?(?![\\d/])`),
      (m, p) => {
        let [a, b] = [+m[1], +m[2]];
        if (dayFirst ? b <= 12 && a > 0 : a > 12) [a, b] = [b, a];
        const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : undefined;
        return date(p, { month: a, day: b, ...(y ? { year: y } : {}) });
      },
    ],
    [r(`${B}(\\d{1,2})\\.(\\d{1,2})\\.(?!\\d)`), (m, p) => date(p, { month: +m[2], day: +m[1] })],
    // Dec 25, 25 Dec, 25th of December
    [r(`${B}${MONTH}\\s*(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)`), (m, p) => date(p, { month: MONTHS.indexOf(m[1].slice(0, 3)) + 1, day: +m[2] })],
    [r(`${B}(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?${MONTH}${E}`), (m, p) => date(p, { month: MONTHS.indexOf(m[2].slice(0, 3)) + 1, day: +m[1] })],
    // 25일, 25日, the 25th
    [r(`${B}(\\d{1,2})\\s*[일日号號]`), (m, p) => date(p, { day: +m[1] })],
    [r(`${B}(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)${E}`), (m, p) => date(p, { day: +m[1] })],
    // Day words, longest first.
    [r(`${B}(?:${alt(DAY_AFTER)})${E}`), (_, p) => date(p, { offset: 2 })],
    [r(`${B}글피`), (_, p) => date(p, { offset: 3 })],
    [r(`${B}(?:${alt(TOMORROW)})${E}`), (_, p) => date(p, { offset: 1 })],
    [r(`${B}tonight${E}`), (_, p) => date(p, { offset: 0 }) && ((p.period ??= PERIODS.night), true)],
    [r(`${B}(?:${alt(TODAY)})${E}`), (_, p) => date(p, { offset: 0 })],
    // Weekdays: 다음 주 금요일, 이번 주 월요일, 금욜, next friday, 来週金曜日, 星期五, vendredi.
    [
      r(`${B}(?:(이번|다음|담|다다음)\\s*주\\s*)?([${KO_DAYS}])(?:요일|욜)`),
      (m, p) => date(p, { weekday: KO_DAYS.indexOf(m[2]), ...(m[1] ? { week: m[1] === "이번" ? 0 : 1 } : {}) }),
    ],
    [r(`${B}(다음|담)\\s*주`), (_, p) => date(p, { weekday: 1, week: 1 })],
    [r(`${B}(?:(this|next|coming)\\s+)?(${alt(Object.keys(WEEKDAYS))})${E}`), (m, p) => date(p, { weekday: WEEKDAYS[m[2]], ...(m[1] === "next" ? { week: 1 } : {}) })],
    [r(`${B}next\\s+week${E}`), (_, p) => date(p, { weekday: 1, week: 1 })],
    [r(`(来週|今週)?\\s*([${JA_DAYS}])曜日?`), (m, p) => date(p, { weekday: JA_DAYS.indexOf(m[2]), ...(m[1] ? { week: m[1] === "来週" ? 1 : 0 } : {}) })],
    [r(`(下|这|這|本)?\\s*(?:星期|礼拜|禮拜|周|週)([${ZH_DAYS}天])`), (m, p) => date(p, { weekday: m[2] === "天" ? 0 : ZH_DAYS.indexOf(m[2]), ...(m[1] ? { week: m[1] === "下" ? 1 : 0 } : {}) })],
    // Noon and midnight are times; the other periods set am/pm and a time of their own.
    [r(`${B}(?:정오|noon|midday|正午)${E}`), (_, p) => setTime(p, 12, 0, { fixed: true })],
    [r(`${B}(?:자정|midnight|午前0時)${E}`), (_, p) => setTime(p, 0, 0, { fixed: true })],
    [r(`${B}(?:this\\s+)?(${alt(Object.keys(PERIODS))})${E}`), (m, p) => (p.period ? false : ((p.period = PERIODS[m[1]]), true))],
    // 15:30, 3:30 pm
    [
      r(`${B}(\\d{1,2}):(\\d{2})(?!\\d)(?:\\s*([ap])\\.?m\\.?(?![a-z]))?`),
      (m, p) => setTime(p, +m[1], +m[2], m[3] ? { mer: m[3] === "a" ? "am" : "pm", fixed: false } : { colon: true, fixed: +m[1] > 12 || m[1].startsWith("0") }),
    ],
    // 3pm, 3 a.m.
    [r(`${B}(\\d{1,2})\\s*([ap])\\.?m\\.?(?![a-z])`), (m, p) => +m[1] <= 12 && setTime(p, +m[1], 0, { mer: m[2] === "a" ? "am" : "pm", fixed: false })],
    // 3시, 3시 30분, 3시 반, 세 시, 9時半, 9点30分
    [
      r(`${B}(\\d{1,2}|${alt(Object.keys(KNUM))})\\s*(?:시(?!간)|時(?!間)|点|點)(?:\\s*(?:(\\d{1,2})\\s*(?:분|分)|(반|半)))?`),
      (m, p) => setTime(p, num(m[1]), m[3] ? 30 : +(m[2] ?? 0)),
    ],
    // 14h30, 9 Uhr: 24-hour clocks.
    [r(`${B}(\\d{1,2})\\s*(?:h|uhr)(?:\\s*(\\d{2}))?(?![a-z\\d])`), (m, p) => setTime(p, +m[1], +(m[2] ?? 0), { fixed: true })],
    // A bare hour: "at 3", "tomorrow 9".
    [r(`${B}(\\d{1,2})(?![\\d:/.]|\\p{L})`), (m, p) => setTime(p, +m[1], 0)],
  ];
}

const atDay = (base: Date, offset: number, h = 0, m = 0) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, h, m);
const valid = (y: number, mo: number, d: number) => new Date(y, mo - 1, d).getMonth() === mo - 1;

/** The days a date part can mean, with a preference (1 for the plain reading). */
function days(p: Parts, now: Date): { day: Date; pref: number }[] | null {
  const d = p.date;
  if (!d) return null;
  if ("offset" in d) return [{ day: atDay(now, d.offset), pref: 1 }];
  if ("weekday" in d) {
    const ahead = (d.weekday - now.getDay() + 7) % 7;
    if (d.week === undefined) return [{ day: atDay(now, ahead), pref: 1 }, { day: atDay(now, ahead + 7), pref: 0 }];
    // This and next week run Monday to Sunday.
    const monday = -((now.getDay() + 6) % 7);
    const inWeek = monday + ((d.weekday + 6) % 7) + 7 * d.week;
    // "next friday" also often means the coming one.
    return inWeek !== ahead && d.week === 1 ? [{ day: atDay(now, inWeek), pref: 1 }, { day: atDay(now, ahead), pref: 0 }] : [{ day: atDay(now, inWeek), pref: 1 }];
  }
  const today = atDay(now, 0);
  if ("month" in d) {
    let y = d.year ?? now.getFullYear();
    if (d.year === undefined && new Date(y, d.month - 1, d.day) < today) y++;
    return valid(y, d.month, d.day) ? [{ day: new Date(y, d.month - 1, d.day), pref: 1 }] : [];
  }
  // A day of the month: this month's, else the next month that has it.
  for (let i = 0; i < 13; i++) {
    const y = now.getFullYear() + Math.floor((now.getMonth() + i) / 12);
    const mo = ((now.getMonth() + i) % 12) + 1;
    if (valid(y, mo, d.day) && new Date(y, mo - 1, d.day) >= today) return [{ day: new Date(y, mo - 1, d.day), pref: 1 }];
  }
  return [];
}

const to24 = (h: number, mer: Mer) => (mer === "pm" ? (h < 12 ? h + 12 : h) : h === 12 ? 0 : h);
const flip = (m: Mer): Mer => (m === "am" ? "pm" : "am");

/** The clock times the parts can mean, as [hour, minute, preference (2 for the likely one)]. */
function times(p: Parts): [number, number, number][] | null {
  if (p.hour === undefined) return p.period ? [[p.period.h, 0, 2]] : null;
  const h = p.hour;
  const m = p.minute ?? 0;
  if (p.fixed) return [[h, m, 2]];
  if (p.mer) return [[to24(h, p.mer), m, 2]];
  if (p.period) return p.period.hard ? [[to24(h, p.period.mer), m, 2]] : [[to24(h, p.period.mer), m, 2], [to24(h, flip(p.period.mer)), m, 0]];
  // With a day named, the daytime reading first (내일 3시 is 3 PM, tomorrow 9 is 9 AM). Without one,
  // 9:30 reads as morning first and a bare 9 or 9시 is whichever comes next.
  const day: Mer = h >= 1 && h <= 6 ? "pm" : "am";
  const first: Mer | null = p.date ? day : p.colon ? "am" : null;
  return [[to24(h, first ?? "am"), m, first ? 2 : 0], [to24(h, flip(first ?? "am")), m, 0]];
}

export function parseWhen(text: string, now: Date, locale = "en"): When {
  const p: Parts = {};
  const spans: [number, number][] = [];
  let work = text.toLowerCase();
  // Lower-casing a few letters changes the length; then indexes would not line up with the text.
  if (work.length !== text.length) work = text;
  const hhmm = /^\s*(\d{1,2})(\d{2})\s*$/.exec(work);
  if (hhmm && setTime(p, +hhmm[1], +hhmm[2], { colon: true, fixed: +hhmm[1] > 12 || hhmm[1].startsWith("0") })) {
    spans.push([text.search(/\d/), text.trimEnd().length]);
  } else {
    for (const [re, apply] of rules(locale)) {
      for (const m of [...work.matchAll(re)]) {
        if (!apply(m, p)) continue;
        const s = m.index! + m[0].length - m[0].trimStart().length;
        const e = m.index! + m[0].trimEnd().length;
        spans.push([s, e]);
        // Masked, so later rules do not read the same words again.
        work = work.slice(0, s) + " ".repeat(m[0].length) + work.slice(s + m[0].length);
      }
    }
  }
  spans.sort((a, b) => a[0] - b[0]);

  const minute = Math.floor(now.getTime() / 60_000) * 60_000;
  if (p.minutes !== undefined) return { best: new Date(minute + p.minutes * 60_000), alternatives: [], spans };

  const ds = days(p, now);
  let ts = times(p);
  if (!ds && !ts) return { best: null, alternatives: [], spans };
  if (!ts) {
    const d = p.date!;
    // A day alone: 9:00, the end of the day for today, the same clock for "in 3 days".
    ts = "offset" in d && d.keepClock ? [[now.getHours(), now.getMinutes(), 2]] : "offset" in d && d.offset === 0 ? [[18, 0, 2]] : [[9, 0, 2]];
  }
  const dayList = ds ?? [{ day: atDay(now, 0), pref: 1 }, { day: atDay(now, 1), pref: 1 }];

  const seen = new Set<number>();
  const all = dayList
    .flatMap(({ day, pref }) => ts.map(([h, m, tp]) => ({ at: atDay(day, 0, h, m), score: pref + tp })))
    .filter(({ at }) => !seen.has(at.getTime()) && seen.add(at.getTime()))
    .sort((a, b) => {
      const fa = a.at.getTime() > now.getTime();
      const fb = b.at.getTime() > now.getTime();
      return fa !== fb ? (fa ? -1 : 1) : b.score - a.score || a.at.getTime() - b.at.getTime();
    })
    .map((c) => c.at);
  const best = all[0] ?? null;
  const future = best !== null && best.getTime() > now.getTime();
  const alternatives = all.slice(1).filter((d) => !future || d.getTime() > now.getTime()).slice(0, 3);
  return { best, alternatives, spans };
}

export type Suggestion = "in1h" | "evening" | "tomorrow" | "nextMonday";

/** What the picker offers before anything is typed. */
export function suggestions(now: Date): { key: Suggestion; at: Date }[] {
  const out: { key: Suggestion; at: Date }[] = [{ key: "in1h", at: new Date(Math.floor(now.getTime() / 60_000) * 60_000 + 3_600_000) }];
  const evening = atDay(now, 0, 18);
  // Not when this evening is past or within the hour.
  if (evening.getTime() - now.getTime() > 3_600_000) out.push({ key: "evening", at: evening });
  out.push({ key: "tomorrow", at: atDay(now, 1, 9) });
  out.push({ key: "nextMonday", at: atDay(now, 7 - ((now.getDay() + 6) % 7), 9) });
  return out;
}
