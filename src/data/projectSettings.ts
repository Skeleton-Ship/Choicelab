import {
  AppearanceSettings,
  EndingSettings,
  ExportingSettings,
  ProjectSettingKey,
  ProjectSettingValue,
  ProjectSettings,
} from "../typings";
import { BooleanProjectSettingName } from "./settingsDefs";

const APPEARANCE_PREFIX = "appearance.";
const EXPORTING_PREFIX = "exporting.";
const ENDING_PREFIX = "ending.";

type ParsedKey =
  | { group: "appearance"; name: keyof AppearanceSettings }
  | { group: "exporting"; name: keyof ExportingSettings }
  | { group: "ending"; name: keyof EndingSettings }
  | { group: "general"; name: BooleanProjectSettingName };

function parseKey(key: ProjectSettingKey): ParsedKey {
  if (key.startsWith(APPEARANCE_PREFIX)) {
    return {
      group: "appearance",
      name: key.slice(APPEARANCE_PREFIX.length) as keyof AppearanceSettings,
    };
  }
  if (key.startsWith(EXPORTING_PREFIX)) {
    return {
      group: "exporting",
      name: key.slice(EXPORTING_PREFIX.length) as keyof ExportingSettings,
    };
  }
  if (key.startsWith(ENDING_PREFIX)) {
    return {
      group: "ending",
      name: key.slice(ENDING_PREFIX.length) as keyof EndingSettings,
    };
  }
  return { group: "general", name: key as BooleanProjectSettingName };
}

export function getProjectSetting<K extends ProjectSettingKey>(
  settings: ProjectSettings,
  key: K
): ProjectSettingValue<K> {
  const parsed = parseKey(key);
  const value =
    parsed.group === "appearance"
      ? settings.appearance[parsed.name]
      : parsed.group === "exporting"
        ? settings.exporting[parsed.name]
        : parsed.group === "ending"
          ? settings.ending[parsed.name]
          : settings[parsed.name];
  return value as ProjectSettingValue<K>;
}

export function setProjectSetting<K extends ProjectSettingKey>(
  settings: ProjectSettings,
  key: K,
  value: ProjectSettingValue<K>
): void {
  const parsed = parseKey(key);
  if (parsed.group === "appearance") {
    (settings.appearance as Record<keyof AppearanceSettings, unknown>)[
      parsed.name
    ] = value;
  } else if (parsed.group === "exporting") {
    (settings.exporting as Record<keyof ExportingSettings, unknown>)[
      parsed.name
    ] = value;
  } else if (parsed.group === "ending") {
    (settings.ending as Record<keyof EndingSettings, unknown>)[parsed.name] =
      value;
  } else {
    (settings as Record<BooleanProjectSettingName, unknown>)[parsed.name] =
      value;
  }
}

/** Whether two setting values are the same */
export function settingValuesEqual(
  a: ProjectSettingValue,
  b: ProjectSettingValue
): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * The key and value for setting one appearance property. (TypeScript can't
 * match a generic appearance property to its setting key on its own.)
 */
export function appearanceSetting<K extends keyof AppearanceSettings>(
  name: K,
  value: AppearanceSettings[K]
): { key: ProjectSettingKey; value: ProjectSettingValue } {
  return { key: `${APPEARANCE_PREFIX}${name}` as ProjectSettingKey, value };
}
