import { HOUR_TO_TIME } from '../constants';

function formatRange(startHour: number, endHour: number): string {
  const start = HOUR_TO_TIME[startHour]?.start ?? '?';
  const end = HOUR_TO_TIME[endHour]?.end ?? '?';
  const hours =
    startHour === endHour ? `${startHour}` : `${startHour}-${endHour}`;
  return `${start}-${end}\n(${hours} час)`;
}

/**
 * Склеивает учебные часы в диапазоны и преобразует каждый
 * в реальное время с подписью учебных часов.
 * Несколько диапазонов объединяются через ", ".
 *
 *   [1]       -> "9:00-9:50\n(1 час)"
 *   [1, 2]    -> "9:00-10:45\n(1-2 час)"
 *   [5, 6, 7] -> "12:50-17:00\n(5-7 час)"
 *   [1, 3]    -> "9:00-9:50\n(1 час), 10:55-11:45\n(3 час)"
 */
export function mergeHoursToTime(hours: number[]): string {
  const unique = Array.from(new Set(hours)).sort((a, b) => a - b);
  if (unique.length === 0) return '';

  const ranges: string[] = [];
  let start = unique[0];
  let end = unique[0];

  for (let i = 1; i < unique.length; i += 1) {
    const current = unique[i];
    if (current === end + 1) {
      end = current;
    } else {
      ranges.push(formatRange(start, end));
      start = current;
      end = current;
    }
  }
  ranges.push(formatRange(start, end));

  return ranges.join(', ');
}