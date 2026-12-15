import { normalizeKey } from "./disciplineTranslator";

export const DEFAULT_DISCIPLINE_COLOR = "#000000";

export function isDisciplineColor(color: unknown): color is string {
  return typeof color === "string" && /^#[\da-f]{6}$/i.test(color);
}

export function createDisciplineColorResolver(
  dictionary: readonly { canonical: string; color: string }[],
): (canonical: string) => string {
  const colors = new Map<string, string>();
  for (const { canonical, color } of dictionary) {
    if (normalizeKey(canonical) && isDisciplineColor(color)) {
      colors.set(canonical, color);
    }
  }
  return (canonical) => colors.get(canonical) ?? DEFAULT_DISCIPLINE_COLOR;
}
