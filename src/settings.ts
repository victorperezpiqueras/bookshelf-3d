/** The settings of the element: numeric attributes, with their limits. */
const SETTINGS = {
  /** How far the closed books lean to the left, in degrees. */
  lean: { fallback: 15, min: 0, max: 45 },
  /** How far the open book leans to the left, in degrees. */
  "open-lean": { fallback: 4, min: 0, max: 45 },
  /**
   * How far the open book turns around its spine, in degrees. At 90 its cover
   * faces the reader, and below that the spine still shows.
   */
  "open-turn": { fallback: 90, min: 0, max: 90 },
  /** How long a book takes to open or close, in milliseconds. */
  "turn-ms": { fallback: 1680, min: 0, max: Infinity },
} as const;

export type SettingName = keyof typeof SETTINGS;

export const SETTING_NAMES = Object.keys(SETTINGS) as SettingName[];

/** The value of a setting, or its default if it is missing or not a number. */
export function readSetting(element: Element, name: SettingName): number {
  const { fallback, min, max } = SETTINGS[name];
  const value = parseFloat(element.getAttribute(name) ?? "");
  return Number.isNaN(value) ? fallback : Math.min(Math.max(value, min), max);
}
