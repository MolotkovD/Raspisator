/* eslint-disable @typescript-eslint/no-explicit-any */
import { parse as parseToml } from 'smol-toml';
import { normalizeRange, rangesMatch } from './lessonRange';

export interface PlanLesson {
  zanatiaNumber?: string; // нормализованный "3-6" или undefined
  lessonName?: string;
}

export interface PlanTheme {
  themeName: string;
  lessons: PlanLesson[];
}

export interface StudyPlan {
  id: string;
  name: string;
  /** Ключ — `${discipline}|${themaNumber}`. */
  themes: Map<string, PlanTheme>;
}

export interface PlansConfig {
  groupsByVzvod: Map<number, string>;
  plans: Map<string, StudyPlan>;
}

const themeKey = (discipline: string, themaNumber: string): string =>
  `${discipline}|${themaNumber}`;

/** Из "Тема 3. Занятия 4-7." вытащить "4-7". */
function extractEmbeddedRange(s: string | undefined): string | undefined {
  if (!s) return undefined;
  const m = /Заняти(?:е|я)\s+([\d\s,;и\-\u2013\u2014]+)/i.exec(s);
  if (!m) return undefined;
  const norm = normalizeRange(m[1]);
  return norm || undefined;
}

export function loadPlansConfig(toml: string): PlansConfig {
  const raw = parseToml(toml) as any;

  const groupsByVzvod = new Map<number, string>();
  for (const [vzvod, planId] of Object.entries<any>(raw.groups ?? {})) {
    groupsByVzvod.set(Number(vzvod), String(planId));
  }

  const plans = new Map<string, StudyPlan>();

  for (const [planId, planData] of Object.entries<any>(raw.plans ?? {})) {
    const themes = new Map<string, PlanTheme>();

    for (const discipline of planData.disciplines ?? []) {
      const disciplineName: string = discipline.name;

      for (const theme of discipline.themes ?? []) {
        const themaNumber = String(theme.number);
        const themeName = String(theme.name);
        const rawLessons: any[] = theme.lessons ?? [];

        const lessons: PlanLesson[] = [];

        if (rawLessons.length === 0) {
          // Тема без явных занятий. Если в имени есть встроенный
          // диапазон ("Занятия 4-7") — создаём одно занятие с ним.
          const embedded = extractEmbeddedRange(themeName);
          if (embedded) {
            lessons.push({ zanatiaNumber: embedded, lessonName: themeName });
          }
        } else {
          for (const raw of rawLessons) {
            const lessonName =
              raw.name != null ? String(raw.name) : undefined;

            let zanatiaNumber: string | undefined;
            if (raw.number != null) {
              zanatiaNumber = normalizeRange(String(raw.number));
            } else {
              zanatiaNumber = extractEmbeddedRange(lessonName);
            }

            lessons.push({ zanatiaNumber, lessonName });
          }
        }

        themes.set(themeKey(disciplineName, themaNumber), {
          themeName,
          lessons,
        });
      }
    }

    plans.set(planId, {
      id: planId,
      name: planData.name ?? planId,
      themes,
    });
  }

  return { groupsByVzvod, plans };
}

export function resolveNames(
  config: PlansConfig,
  vzvod: number,
  discipline: string,
  themaNumber: string,
  zanatiaNumber?: string,
): { themeName?: string; lessonName?: string } {
  const planId = config.groupsByVzvod.get(vzvod);
  if (!planId) return {};

  const plan = config.plans.get(planId);
  if (!plan) return {};

  const theme = plan.themes.get(themeKey(discipline, themaNumber));
  if (!theme) return {};

  // Явные занятия: ищем первое, чей диапазон пересекается с запросом.
  for (const lesson of theme.lessons) {
    if (rangesMatch(lesson.zanatiaNumber, zanatiaNumber)) {
      return { themeName: theme.themeName, lessonName: lesson.lessonName };
    }
  }

  // Тема без занятий — только если у запроса нет номера.
  if (!zanatiaNumber && theme.lessons.length === 0) {
    return { themeName: theme.themeName, lessonName: undefined };
  }

  return {};
}