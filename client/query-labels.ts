// Human words for query tokens, sorts and group keys. The query module returns keys only.
import { ENUM_VALUES, type Group, type Key, type Sort, type Token } from "../shared/query";
import type { T } from "./messages";

const FIELD = {
  is: "fieldIs",
  due: "fieldDue",
  created: "fieldCreated",
  project: "fieldProject",
  session: "fieldSession",
  text: "fieldText",
} as const;

const VALUE = {
  "is:todo": "vIsTodo",
  "is:done": "vIsDone",
  "is:note": "vIsNote",
  "is:closed": "vIsClosed",
  "is:live": "vIsLive",
  "due:today": "vDueToday",
  "due:overdue": "vDueOverdue",
  "due:week": "vDueWeek",
  "due:none": "vDueNone",
  "due:any": "vDueAny",
  "created:today": "vCreatedToday",
  "created:week": "vCreatedWeek",
} as const;

export const SORT_LABEL = {
  due: "sortDue",
  recent: "sortRecent",
  openCount: "sortOpenCount",
  progress: "sortProgress",
  name: "sortName",
  manual: "sortManual",
} as const satisfies Record<Sort, string>;

export const GROUP_LABEL = {
  session: "groupSession",
  project: "groupProject",
  due: "groupDue",
  kind: "groupKind",
  none: "groupNone",
} as const satisfies Record<Group, string>;

export const fieldLabel = (t: T, key: Key | "text") => t(FIELD[key]);

export function valueLabel(t: T, key: Key | "text", value: string) {
  const k = `${key}:${value}` as keyof typeof VALUE;
  return k in VALUE ? t(VALUE[k]) : value;
}

/** "Status = Todo", or "Not Done" for a negated token. */
export function chipLabel(t: T, tok: Token) {
  const value = valueLabel(t, tok.key, tok.value);
  return tok.neg ? t("chipNot", { value }) : t("chip", { field: fieldLabel(t, tok.key), value });
}

/** Every `key:value` a user can pick from a menu, by field. */
export const ENUM_TOKENS = Object.entries(ENUM_VALUES) as [keyof typeof ENUM_VALUES, readonly string[]][];

export function groupLabel(t: T, locale: string, group: Group, key: string, sessionName: (id: string) => string) {
  if (group === "session") return sessionName(key);
  if (group === "project") return key || t("noProject");
  if (group === "kind") return t(key === "note" ? "vIsNote" : key === "done" ? "vIsDone" : "vIsTodo");
  if (group === "due") {
    if (key.startsWith("day:")) {
      const [y, m, d] = key.slice(4).split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: "long" });
    }
    const due = { overdue: "vDueOverdue", today: "vDueToday", tomorrow: "gTomorrow", later: "gLater", none: "vDueNone" } as const;
    return t(due[key as keyof typeof due] ?? "gLater");
  }
  return "";
}
