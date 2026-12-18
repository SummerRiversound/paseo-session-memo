import { useSettings } from "@getpaseo/plugin/client";
import { Loading, SettingsCard, SettingsSection, SettingsSelect } from "@getpaseo/plugin/client/ui";
import { Text } from "react-native";
import { type MotionLevel, prefSettings } from "../shared/memos";
import { useT } from "./messages";

export function DisplaySettings() {
  const { t } = useT();
  const prefs = useSettings(prefSettings);
  if (prefs.status === "loading") return <Loading />;
  if (prefs.status !== "ready") return <Text>{t("loadFailed", { error: prefs.error })}</Text>;
  const options: { label: string; value: MotionLevel }[] = [
    { label: t("motionOff"), value: "off" },
    { label: t("motionSubtle"), value: "subtle" },
    { label: t("motionNormal"), value: "normal" },
    { label: t("motionLively"), value: "lively" },
  ];
  return (
    <SettingsSection title={t("settings")}>
      <SettingsCard>
        <SettingsSelect
          label={t("motion")}
          hint={t("motionHint")}
          value={prefs.values.motion}
          options={options}
          error={prefs.saveError}
          disabled={prefs.saving}
          onValueChange={(motion) => void prefs.save({ ...prefs.values, motion }, prefs.revision)}
        />
      </SettingsCard>
    </SettingsSection>
  );
}
