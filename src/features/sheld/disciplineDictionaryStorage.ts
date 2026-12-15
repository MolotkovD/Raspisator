import { DEFAULT_DISCIPLINE_COLOR, isDisciplineColor } from "./disciplineColor";
import {
  DISCIPLINE_DICTIONARY,
  normalizeKey,
  type DisciplineEntry,
} from "./disciplineTranslator";

const STORAGE_KEY = "rasp-auto-gen.discipline-dictionary";

export interface EditableDisciplineEntry extends DisciplineEntry {
  color: string;
}

export function defaultDisciplineDictionary(): EditableDisciplineEntry[] {
  return DISCIPLINE_DICTIONARY.map(({ canonical, variants }) => ({
    canonical,
    variants: [...variants],
    color: DEFAULT_DISCIPLINE_COLOR,
  }));
}

export function validateDisciplineDictionary(
  entries: readonly EditableDisciplineEntry[],
): string | null {
  const names = new Map<string, number>();
  for (const [index, { canonical, variants, color }] of entries.entries()) {
    if (!normalizeKey(canonical)) {
      return `Укажите полное название дисциплины в строке ${index + 1}.`;
    }
    if (!isDisciplineColor(color)) {
      return `Укажите цвет в формате #RRGGBB в строке ${index + 1}.`;
    }
    for (const name of [canonical, ...variants]) {
      const key = normalizeKey(name);
      if (!key) {
        const variant = name.trim();
        if (!variant) continue;
        return `Замените вариант написания «${variant}» в строке ${index + 1}: в нём нет символов, которые учитываются при поиске.`;
      }

      const owner = names.get(key);
      if (owner !== undefined && owner !== index) {
        return `Название «${name}» относится к разным дисциплинам (строки ${owner + 1} и ${index + 1}).`;
      }
      names.set(key, index);
    }
  }
  return null;
}

function isStoredEntry(entry: unknown): entry is EditableDisciplineEntry {
  return (
    typeof entry === "object" &&
    entry !== null &&
    "canonical" in entry &&
    typeof entry.canonical === "string" &&
    "variants" in entry &&
    Array.isArray(entry.variants) &&
    entry.variants.every((variant: unknown) => typeof variant === "string") &&
    "color" in entry &&
    typeof entry.color === "string"
  );
}

export function loadDisciplineDictionary(
  storage: Pick<Storage, "getItem">,
): EditableDisciplineEntry[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const entries: unknown = JSON.parse(raw);
      if (
        Array.isArray(entries) &&
        entries.every(isStoredEntry) &&
        validateDisciplineDictionary(entries) === null
      ) {
        return entries;
      }
    }
  } catch {
    // Недоступное хранилище и повреждённые данные заменяем исходным словарём.
  }
  return defaultDisciplineDictionary();
}

export function saveDisciplineDictionary(
  storage: Pick<Storage, "setItem">,
  entries: readonly EditableDisciplineEntry[],
): void {
  const error = validateDisciplineDictionary(entries);
  if (error !== null) throw new Error(error);
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
