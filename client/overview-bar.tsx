import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { type Ref, type RefObject, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import type { Overview } from "../shared/memos";
import {
  acceptSuggestion,
  filterLines,
  GROUPS,
  hasToken,
  type Line,
  parseQuery,
  removeToken,
  serializeQuery,
  SORTS,
  suggest,
  type Token,
  toggleToken,
} from "../shared/query";
import { useT } from "./messages";
import { MenuHeader, MenuItem } from "./menu";
import { Squish } from "./motion";
import { ENUM_TOKENS, chipLabel, fieldLabel, GROUP_LABEL, SORT_LABEL, valueLabel } from "./query-labels";
import { bare } from "./styles";

const web = Platform.OS === "web";
const MONO = Platform.select({ web: "ui-monospace, SFMono-Regular, Menlo, monospace", ios: "Menlo", default: "monospace" });
const sm = (t: PluginTheme) => t.fontSize?.sm ?? 12;

/** Toolbar button that anchors a menu; `anchorRef` is measured when it opens. */
export function MenuButton({ theme, icon, label, open, anchorRef, onPress }: { theme: PluginTheme; icon: string; label: string; open: boolean; anchorRef: Ref<View>; onPress(): void }) {
  const c = theme.colors;
  return (
    <View ref={anchorRef} collapsable={false}>
      <Squish
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: c.border, backgroundColor: open ? c.surface2 : c.surface1 }}
      >
        <Icon name={icon} size={13} color={c.foregroundMuted} />
        <Text style={{ color: c.foreground, fontSize: sm(theme) }}>{label}</Text>
      </Squish>
    </View>
  );
}

export function LayoutToggle({ theme, value, onChange }: { theme: PluginTheme; value: Overview["layout"]; onChange(v: Overview["layout"]): void }) {
  const { t } = useT();
  const c = theme.colors;
  const seg = (v: Overview["layout"], label: string) => (
    <Pressable
      key={v}
      accessibilityRole="radio"
      accessibilityState={{ selected: value === v }}
      onPress={() => onChange(v)}
      style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 5, backgroundColor: value === v ? c.surface2 : "transparent" }}
    >
      <Text style={{ color: value === v ? c.foreground : c.foregroundMuted, fontSize: sm(theme) }}>{label}</Text>
    </Pressable>
  );
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row", padding: 2, borderRadius: 7, backgroundColor: c.surface1 }}>
      {seg("cards", t("layoutCards"))}
      {seg("lines", t("layoutLines"))}
    </View>
  );
}

/** A small accent `key:value` badge, as tokens are written. */
function TokenText({ theme, text }: { theme: PluginTheme; text: string }) {
  return (
    <Text style={{ fontFamily: MONO, fontSize: sm(theme), color: theme.colors.accent, backgroundColor: theme.colors.surface1, borderRadius: 4, paddingHorizontal: 5 }}>
      {text}
    </Text>
  );
}

/**
 * The query as typed. Recognised tokens show as chips in the row below (FilterChips); while the
 * last word is a token prefix, completions list under the box (↑↓, Enter or Tab, Esc).
 */
export function SearchBox({
  theme,
  value,
  onChange,
  inputRef,
  projects,
}: {
  theme: PluginTheme;
  value: string;
  onChange(q: string): void;
  inputRef: RefObject<TextInput | null>;
  projects: readonly string[];
}) {
  const { t } = useT();
  const c = theme.colors;
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [pick, setPick] = useState(0);
  const list = focused && !dismissed ? suggest(value, projects) : [];
  const at = Math.min(pick, Math.max(list.length - 1, 0));

  function change(q: string) {
    setDismissed(false);
    setPick(0);
    onChange(q);
  }
  const accept = (token: string) => change(acceptSuggestion(value, token));

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, backgroundColor: c.surface1, paddingHorizontal: 10 }}>
        <Icon name="Search" size={14} color={c.foregroundMuted} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={change}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => !web && list.length && accept(list[at])}
          onKeyPress={(e) => {
            const key = e.nativeEvent.key;
            if (key === "Escape") return list.length ? setDismissed(true) : inputRef.current?.blur();
            if (!list.length) return;
            if (key === "ArrowDown" || key === "ArrowUp") {
              e.preventDefault();
              setPick((at + (key === "ArrowDown" ? 1 : list.length - 1)) % list.length);
            } else if (key === "Enter" || key === "Tab") {
              e.preventDefault();
              accept(list[at]);
            }
          }}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={t("searchPlaceholder")}
          placeholderTextColor={c.foregroundMuted}
          accessibilityLabel={t("kbSearch")}
          style={[bare, { flex: 1, paddingVertical: 8, color: c.foreground, fontSize: theme.fontSize?.base ?? 14 }]}
        />
        {web && !focused ? (
          <Text style={{ color: c.foregroundMuted, fontSize: sm(theme) - 1, borderWidth: 1, borderColor: c.border, borderRadius: 4, paddingHorizontal: 5 }}>/</Text>
        ) : null}
      </View>
      {list.length ? (
        <View accessibilityRole="menu" style={{ marginTop: 6, maxWidth: 420, padding: 6, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface2 }}>
          <MenuHeader theme={theme} label={t("searchSyntax")} />
          {list.map((token, i) => {
            const tok = parseQuery(token)[0];
            const desc = tok.value ? valueLabel(t, tok.key, tok.value) : fieldLabel(t, tok.key);
            return (
              <Pressable
                key={token}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: i === at }}
                // Keeps focus in the box on web, so the press does not blur it first.
                onPressIn={(e) => web && e.preventDefault()}
                onPress={() => accept(token)}
                style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, backgroundColor: i === at ? c.surface1 : "transparent" }}
              >
                <TokenText theme={theme} text={token} />
                <Text numberOfLines={1} style={{ flex: 1, color: c.foreground, fontSize: sm(theme) }}>{desc}</Text>
                {i === at && web ? <Text style={{ color: c.foregroundMuted, fontSize: sm(theme) - 1 }}>↵</Text> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/** One removable chip per recognised token, then "+ Filter" and "Clear filters". */
export function FilterChips({
  theme,
  query,
  onChange,
  filterOpen,
  filterRef,
  onOpenFilter,
}: {
  theme: PluginTheme;
  query: string;
  onChange(q: string): void;
  filterOpen: boolean;
  filterRef: Ref<View>;
  onOpenFilter(): void;
}) {
  const { t } = useT();
  const c = theme.colors;
  const tokens = parseQuery(query).filter((x) => x.value !== "");
  const chip = { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: 1 };
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
      {tokens.map((tok, i) => (
        <Squish
          key={`${i}:${tok.key}:${tok.value}`}
          accessibilityRole="button"
          accessibilityHint={t("remove")}
          onPress={() => onChange(serializeQuery(removeToken(parseQuery(query), tok)))}
          style={[chip, { borderColor: c.foregroundMuted, backgroundColor: c.surface2 }]}
        >
          <Text style={{ color: c.foreground, fontSize: sm(theme) }}>{chipLabel(t, tok)}</Text>
          <Icon name="X" size={11} color={c.foregroundMuted} />
        </Squish>
      ))}
      <View ref={filterRef} collapsable={false}>
        <Squish accessibilityRole="button" accessibilityState={{ expanded: filterOpen }} onPress={onOpenFilter} style={[chip, { borderColor: c.border }]}>
          <Icon name="Plus" size={11} color={c.foregroundMuted} />
          <Text style={{ color: c.foregroundMuted, fontSize: sm(theme) }}>{t("addFilter")}</Text>
        </Squish>
      </View>
      {tokens.length ? (
        <Squish accessibilityRole="button" onPress={() => onChange("")} hitSlop={6} style={{ paddingHorizontal: 6 }}>
          <Text style={{ color: c.foregroundMuted, fontSize: sm(theme) }}>{t("clearFilters")}</Text>
        </Squish>
      ) : null}
    </View>
  );
}

export function SortMenu({ theme, overview, onChange }: { theme: PluginTheme; overview: Overview; onChange(p: Partial<Overview>): void }) {
  const { t } = useT();
  return (
    <>
      {SORTS.map((s) => (
        <MenuItem key={s} theme={theme} label={t(SORT_LABEL[s])} checked={overview.sort === s} onPress={() => onChange({ sort: s })} />
      ))}
      <MenuHeader theme={theme} label={t("direction")} />
      <MenuItem theme={theme} icon="ArrowUp" label={t("sortAsc")} checked={overview.dir === "asc"} onPress={() => onChange({ dir: "asc" })} />
      <MenuItem theme={theme} icon="ArrowDown" label={t("sortDesc")} checked={overview.dir === "desc"} onPress={() => onChange({ dir: "desc" })} />
    </>
  );
}

export function DisplayMenu({ theme, overview, onChange }: { theme: PluginTheme; overview: Overview; onChange(p: Partial<Overview>): void }) {
  const { t } = useT();
  return (
    <>
      <MenuHeader theme={theme} label={t("groupBy")} />
      {GROUPS.map((g) => (
        <MenuItem key={g} theme={theme} label={t(GROUP_LABEL[g])} checked={overview.group === g} onPress={() => onChange({ group: g })} />
      ))}
      <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 4 }} />
      <MenuItem theme={theme} label={t("showDone")} checked={overview.showDone} onPress={() => onChange({ showDone: !overview.showDone })} />
      <MenuItem theme={theme} label={t("showClosed")} checked={overview.showClosed} onPress={() => onChange({ showClosed: !overview.showClosed })} />
    </>
  );
}

type Field = (typeof ENUM_TOKENS)[number][0] | "project";

/** Two levels: a field, then its values with how many lines each matches. */
export function FilterMenu({
  theme,
  query,
  all,
  now,
  projects,
  onChange,
}: {
  theme: PluginTheme;
  query: string;
  all: readonly Line[];
  now: Date;
  projects: readonly string[];
  onChange(q: string): void;
}) {
  const { t } = useT();
  const c = theme.colors;
  const [field, setField] = useState<Field | null>(null);
  const fields: Field[] = [...ENUM_TOKENS.map(([k]) => k), ...(projects.length ? (["project"] as const) : [])];
  if (!field) {
    return (
      <>
        {fields.map((f) => (
          <MenuItem key={f} theme={theme} label={fieldLabel(t, f)} trailing={<Icon name="ChevronRight" size={13} color={c.foregroundMuted} />} onPress={() => setField(f)} />
        ))}
      </>
    );
  }
  const tokens = parseQuery(query);
  const values = field === "project" ? projects : (ENUM_TOKENS.find(([k]) => k === field)?.[1] ?? []);
  return (
    <>
      <MenuItem theme={theme} icon="ChevronLeft" label={t("back")} onPress={() => setField(null)} />
      <MenuHeader theme={theme} label={fieldLabel(t, field)} />
      {values.map((v) => {
        const tok: Token = { key: field, value: v, neg: false };
        const n = filterLines(all, [tok], now).length;
        return (
          <MenuItem
            key={v}
            theme={theme}
            label={valueLabel(t, field, v)}
            checked={hasToken(tokens, tok)}
            trailing={<Text style={{ color: c.foregroundMuted, fontSize: sm(theme), fontVariant: ["tabular-nums"] }}>{n}</Text>}
            onPress={() => onChange(serializeQuery(toggleToken(tokens, tok)))}
          />
        );
      })}
    </>
  );
}
