// ===== База дисциплин =====

export interface DisciplineEntry {
  /** Полное (каноническое) название, которое пойдёт в расписание. */
  canonical: string;
  /** Известные сокращения и варианты написания. Пополняй по мере надобности. */
  variants: string[];
}

export const DISCIPLINE_DICTIONARY: DisciplineEntry[] = [
  { canonical: "Вождение инженерных машин", variants: ["вим", "ВИМ"] },
  {
    canonical: "Военная топография",
    variants: ["Воен. топог-я", "Воен.  топог-я"],
  },
  {
    canonical: "Общевоинские уставы",
    variants: ["Общ. уставы", "Общ.  уставы", "Общ.уставы"],
  },
  { canonical: "Тактико-специальная подготовка", variants: ["ТСП"] },
  { canonical: "Техническая подготовка", variants: ["Техн. п-ка"] },
  { canonical: "Военно-медицинская подготовка", variants: ["Воен. мед. п-ка"] },
  { canonical: "Подготовка по связи", variants: ["П-ка по связ."] },
  { canonical: "Устройство автомобильных кранов", variants: ["Устр-во АК"] },
  { canonical: "Водообеспечение", variants: ["Водообеспеч-е"] },
  {
    canonical: "Практическая работа на автомобильном кране",
    variants: ["Пр.раб. на АК"],
  },
  {
    canonical: "Организация работ на автомобильных кранах",
    variants: ["Орг.раб.на АК"],
  },

{canonical: "Эксплуатация и обслуживание автомобильных кранов", variants: ["Экс. и обсл. АК"]}  
];

// ===== Нормализация строк =====

/** Приводим строку к «сравнимому» виду: нижний регистр, без точек/дефисов/лишних пробелов. */
export const normalizeKey = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[.\-–—,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// ===== Левенштейн =====

const levenshtein = (a: string, b: string): number => {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1, // удаление
        curr[j - 1] + 1, // вставка
        prev[j - 1] + cost, // замена
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[n];
};

/** Допустимое число правок в зависимости от длины входной строки. */
const maxEditsFor = (len: number): number => (len <= 3 ? 0 : len <= 6 ? 1 : 2);

// ===== Публичный API =====

interface TranslateResult {
  canonical: string;
  matched: string;
  distance: number;
  isExact: boolean;
}

/**
 * Пытается сопоставить входное название дисциплины с каноническим.
 * 1) сначала ищет точное совпадение по нормализованной форме,
 * 2) затем — ближайшее по Левенштейну с ограничениями по длине/ratio.
 * Возвращает null, если ничего похожего не найдено.
 */
function translateFromDictionary(
  dictionary: readonly DisciplineEntry[],
  input: string,
  maxRatio = 0.5,
): TranslateResult | null {
  const key = normalizeKey(input);
  if (!key) return null;

  // 1) Точное совпадение
  for (const entry of dictionary) {
    for (const candidate of [entry.canonical, ...entry.variants]) {
      if (normalizeKey(candidate) === key) {
        return {
          canonical: entry.canonical,
          matched: candidate,
          distance: 0,
          isExact: true,
        };
      }
    }
  }

  // 2) Нечёткое совпадение
  const maxEdits = maxEditsFor(key.length);
  let best: TranslateResult | null = null;

  for (const entry of dictionary) {
    for (const candidate of [entry.canonical, ...entry.variants]) {
      const cKey = normalizeKey(candidate);
      if (!cKey) continue;

      const dist = levenshtein(key, cKey);
      if (dist > maxEdits) continue;

      const ratio = dist / Math.max(key.length, cKey.length);
      if (ratio > maxRatio) continue;

      if (
        !best ||
        dist < best.distance ||
        (dist === best.distance &&
          cKey.length > normalizeKey(best.matched).length)
      ) {
        best = {
          canonical: entry.canonical,
          matched: candidate,
          distance: dist,
          isExact: false,
        };
      }
    }
  }

  return best;
}

// ===== Кэш + удобная обёртка =====

/** Возвращает каноническое название; если не нашли — возвращает исходное как есть. */
export function createDisciplineResolver(
  dictionary: readonly DisciplineEntry[],
): (raw: string) => string {
  const cache = new Map<string, string>();
  return (raw) => {
    const cached = cache.get(raw);
    if (cached !== undefined) return cached;

    const resolved = translateFromDictionary(dictionary, raw)?.canonical ?? raw;
    cache.set(raw, resolved);
    return resolved;
  };
}
