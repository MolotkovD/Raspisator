import { formatRange } from '../sheld/lessonRange';

// ===== Типы =====

export interface ParsedLesson {
  /** Нормализованный диапазон: "3", "3-6", "3,5-6". */
  number?: string;
  /** Полная исходная строка занятия, включая префикс. */
  name: string;
}

export interface ParsedTheme {
  number: number;
  name: string;
  lessons: ParsedLesson[];
}

export interface ParsedDiscipline {
  name: string;
  themes: ParsedTheme[];
}

export interface ParsedPlan {
  disciplines: ParsedDiscipline[];
}

export interface ParseError {
  line: number;
  text: string;
  reason: string;
}

export interface ParseResult {
  plan: ParsedPlan;
  errors: ParseError[];
}

// ===== Регулярки =====

const DISCIPLINE_RE = /^\s*[-•*+]\s*(.+?)\s*$/;
const THEME_RE = /^\s*Тема\s+(\d+)\s*[.:)\-–—]?\s*(.*?)\s*$/i;
const LESSON_PREFIX_RE = /^\s*Заняти(?:е|я)\s+/i;
const NUMBER_LIST_RE = /^(\d+(?:\s*(?:[-–—]|,|и)\s*\d+)*)/;

// ===== Разбор списка номеров =====

function parseLessonNumbers(s: string): number[] {
  const tokens = s.match(/\d+|[-–—]|,|и/gi) ?? [];
  const nums: number[] = [];
  let i = 0;

  while (i < tokens.length) {
    const tok = tokens[i];

    if (/^\d+$/.test(tok)) {
      const start = Number.parseInt(tok, 10);

      const isRange =
        i + 2 < tokens.length &&
        /^[-–—]$/.test(tokens[i + 1]) &&
        /^\d+$/.test(tokens[i + 2]);

      if (isRange) {
        const end = Number.parseInt(tokens[i + 2], 10);
        if (end >= start) {
          for (let n = start; n <= end; n += 1) nums.push(n);
        } else {
          for (let n = start; n >= end; n -= 1) nums.push(n);
        }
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

/** "Занятия 3-6. Введение" → { range: "3-6", name: "Введение" }. */
function parseLessonLine(
  line: string,
): { range: string; name: string } | null {
  const prefixMatch = /^\s*Заняти(?:е|я)\s+(.*)$/i.exec(line);
  if (!prefixMatch) return null;

  let rest = prefixMatch[1];

  const numMatch = NUMBER_LIST_RE.exec(rest);
  if (!numMatch) return null;

  const numbers = parseLessonNumbers(numMatch[1]);
  if (numbers.length === 0) return null;

  rest = rest.slice(numMatch[1].length);
  rest = rest.replace(/^\s*[.:)\-–—]\s*/, '').trim();

  return { range: formatRange(numbers), name: rest };
}

// ===== Парсер =====

export function parsePlan(text: string): ParseResult {
  const plan: ParsedPlan = { disciplines: [] };
  const errors: ParseError[] = [];

  let currentDiscipline: ParsedDiscipline | null = null;
  let currentTheme: ParsedTheme | null = null;

  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    // 1) Дисциплина
    const dMatch = DISCIPLINE_RE.exec(rawLine);
    if (dMatch) {
      const name = dMatch[1].trim();
      if (!name) {
        errors.push({
          line: i + 1,
          text: line,
          reason: 'Пустое имя дисциплины',
        });
        continue;
      }
      currentDiscipline = { name, themes: [] };
      plan.disciplines.push(currentDiscipline);
      currentTheme = null;
      continue;
    }

    // 2) Тема
    const tMatch = THEME_RE.exec(rawLine);
    if (tMatch) {
      if (!currentDiscipline) {
        errors.push({
          line: i + 1,
          text: line,
          reason: 'Тема без дисциплины (нет строки "- Название")',
        });
        continue;
      }
      currentTheme = {
        number: Number.parseInt(tMatch[1], 10),
        name: line,
        lessons: [],
      };
      currentDiscipline.themes.push(currentTheme);
      continue;
    }

    // 3) Занятие / Занятия
    if (LESSON_PREFIX_RE.test(rawLine)) {
      if (!currentTheme) {
        errors.push({
          line: i + 1,
          text: line,
          reason: 'Занятие без темы',
        });
        continue;
      }

      const parsed = parseLessonLine(rawLine);
      if (!parsed) {
        errors.push({
          line: i + 1,
          text: line,
          reason: 'Не удалось распознать номера занятий',
        });
        continue;
      }

      currentTheme.lessons.push({
        number: parsed.range,
        name: line,
      });
      continue;
    }

    errors.push({
      line: i + 1,
      text: line,
      reason: 'Не удалось распознать строку',
    });
  }

  return { plan, errors };
}