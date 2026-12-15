/* eslint-disable @typescript-eslint/no-explicit-any */
import { parse as parseToml } from 'smol-toml';
import type { PlanDraft } from './types';

const makeKey = (): string => Math.random().toString(36).slice(2);

// ===== plans.js → TOML =====

/**
 * Извлекает TOML из содержимого plans.js.
 * Поддерживает три варианта записи:
 *   window.__PLANS_TOML__ = `...`;    (backtick)
 *   window.__PLANS_TOML__ = "...";    (JSON-строка)
 *   window.__PLANS_TOML__ = '...';    (одинарные кавычки)
 *
 * Возвращает null, если ни один шаблон не подошёл.
 */
export function extractTomlFromPlansJs(content: string): string | null {
  // Убираем BOM в начале файла — иначе «window» не матчится по началу.
  const src = content.replace(/^\uFEFF/, '');

  // 1) Backtick-вариант
  const backtickRe = /window\.__PLANS_TOML__\s*=\s*`([\s\S]*?)`/;
  const backtickMatch = backtickRe.exec(src);
  if (backtickMatch) return backtickMatch[1];

  // 2) Двойные кавычки (то, что делает JSON.stringify)
  const doubleRe = /window\.__PLANS_TOML__\s*=\s*"((?:[^"\\]|\\.)*)"/;
  const doubleMatch = doubleRe.exec(src);
  if (doubleMatch) {
    try {
      return JSON.parse(`"${doubleMatch[1]}"`);
    } catch {
      return null;
    }
  }

  // 3) Одинарные кавычки
  const singleRe = /window\.__PLANS_TOML__\s*=\s*'((?:[^'\\]|\\.)*)'/;
  const singleMatch = singleRe.exec(src);
  if (singleMatch) {
    return singleMatch[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
  }

  return null;
}

// ===== TOML plan → плоский текст =====

function themeLine(theme: any): string {
  const name = String(theme.name ?? '').trim();
  if (/^Тема\s+\d+/i.test(name)) return name;
  return `Тема ${theme.number}. ${name}`.trim();
}

function lessonLine(lesson: any): string {
  const name = String(lesson.name ?? '').trim();
  if (/^Заняти(?:е|я)\s+\d+/i.test(name)) return name;
  if (lesson.number != null) {
    return `Занятие ${lesson.number}. ${name}`.trim();
  }
  return name;
}

function planToText(planData: any): string {
  const lines: string[] = [];

  for (const disc of planData.disciplines ?? []) {
    lines.push(`- ${disc.name}`);
    for (const theme of disc.themes ?? []) {
      lines.push(themeLine(theme));
      for (const lesson of theme.lessons ?? []) {
        lines.push(lessonLine(lesson));
      }
    }
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

// ===== TOML config → PlanDraft[] =====

export function plansTomlToDrafts(toml: string): PlanDraft[] {
  const raw = parseToml(toml) as any;

  const groups: Record<string, string> = raw.groups ?? {};
  const plans: Record<string, any> = raw.plans ?? {};

  const planToVzvods = new Map<string, number[]>();
  for (const [vzvodStr, planId] of Object.entries(groups)) {
    const v = Number(vzvodStr);
    if (Number.isNaN(v)) continue;
    const list = planToVzvods.get(planId) ?? [];
    list.push(v);
    planToVzvods.set(planId, list);
  }

  const drafts: PlanDraft[] = [];

  for (const [id, planData] of Object.entries<any>(plans)) {
    const vzvods = (planToVzvods.get(id) ?? [])
      .sort((a, b) => a - b)
      .join(', ');

    drafts.push({
      key: makeKey(),
      id,
      name: planData.name ?? id,
      vzvods,
      text: planToText(planData),
    });
  }

  return drafts;
}

// ===== Файл → PlanDraft[] (главная точка входа) =====

/**
 * Разбирает содержимое выбранного пользователем файла.
 *  - Если это JS с обёрткой `window.__PLANS_TOML__` — извлекаем TOML.
 *  - Если это «чистый» TOML — парсим как есть.
 *
 * Если файл похож на JS-обёртку, но TOML извлечь не удалось —
 * бросаем понятную ошибку вместо тихого провала.
 */
export function draftsFromFileContent(
  content: string,
  filename: string,
): PlanDraft[] {
  const lower = filename.toLowerCase();
  const looksLikeJs =
    lower.endsWith('.js') || content.includes('__PLANS_TOML__');

  let toml: string;

  if (looksLikeJs) {
    const extracted = extractTomlFromPlansJs(content);
    if (!extracted) {
      throw new Error(
        'Не удалось извлечь TOML из файла. Ожидается строка вида ' +
          'window.__PLANS_TOML__ = "..." (в кавычках, апострофах или backtick-ах).',
      );
    }
    toml = extracted;
  } else {
    toml = content;
  }

  return plansTomlToDrafts(toml);
}

// ===== Генератор plans.js (для скачивания) =====

export function buildPlansJsFile(toml: string): string {
  return `window.__PLANS_TOML__ = ${JSON.stringify(toml)};\n`;
}