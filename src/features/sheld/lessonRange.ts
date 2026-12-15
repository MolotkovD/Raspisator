/**
 * Номер занятия хранится как строка в оригинальном виде
 * ("3-6", "3", "3,4,5"). Модуль даёт утилиты для сравнения.
 */

/** "3-6" → [3,4,5,6]; "3, 5-6" → [3,5,6]; "3" → [3]. */
export function parseRange(s: string | undefined): number[] {
  if (!s) return [];
  const nums: number[] = [];
  const tokens = s.match(/\d+|[-\u2013\u2014]/g) ?? [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (/^\d+$/.test(t)) {
      const start = Number.parseInt(t, 10);
      if (
        i + 2 < tokens.length &&
        /^[-\u2013\u2014]$/.test(tokens[i + 1]) &&
        /^\d+$/.test(tokens[i + 2])
      ) {
        const end = Number.parseInt(tokens[i + 2], 10);
        if (end >= start) for (let n = start; n <= end; n += 1) nums.push(n);
        else for (let n = start; n >= end; n -= 1) nums.push(n);
        i += 3;
      } else {
        nums.push(start);
        i += 1;
      }
    } else {
      i += 1;
    }
  }
  return nums;
}

/** [3,4,5,6] → "3-6"; [3,5,6] → "3,5-6"; [] → "". */
export function formatRange(nums: number[]): string {
  const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
  if (unique.length === 0) return '';

  const ranges: string[] = [];
  let start = unique[0];
  let end = unique[0];

  for (let i = 1; i < unique.length; i += 1) {
    if (unique[i] === end + 1) {
      end = unique[i];
    } else {
      ranges.push(start === end ? String(start) : `${start}-${end}`);
      start = unique[i];
      end = unique[i];
    }
  }
  ranges.push(start === end ? String(start) : `${start}-${end}`);

  return ranges.join(',');
}

/** Нормализует "3,4,5,6" → "3-6"; "3" → "3". */
export function normalizeRange(s: string | undefined): string {
  return formatRange(parseRange(s));
}

/** Пересекаются ли два диапазона. Пустой совпадает только с пустым. */
export function rangesMatch(
  a: string | undefined,
  b: string | undefined,
): boolean {
  const setA = new Set(parseRange(a));
  const setB = new Set(parseRange(b));

  if (setA.size === 0 && setB.size === 0) return true;
  for (const n of setB) if (setA.has(n)) return true;
  return false;
}