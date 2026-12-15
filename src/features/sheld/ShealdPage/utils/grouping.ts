import { type PlansConfig, resolveNames } from "../../studyPlans";
import type { DisciplineGroup, RashRowDTO, ThemeBlock } from "../types";

export function getVzvods(data: RashRowDTO[]): number[] {
  return Array.from(new Set(data.map((row) => row.vzvod))).sort(
    (a, b) => a - b,
  );
}

export function getDisciplineMinHour(group: DisciplineGroup): number {
  let min = Infinity;
  for (const theme of group.themes) {
    for (const lesson of theme.lessons) {
      for (const hours of Object.values(lesson.groups)) {
        for (const h of hours) if (h < min) min = h;
      }
    }
  }
  return min;
}

/** Число <tr>-строк (без строки-заголовка дисциплины). */
export function countDisciplineRows(group: DisciplineGroup): number {
  let n = 0;
  for (const theme of group.themes) {
    const numbered = theme.lessons.filter((l) => l.zanatiaNumber != null);
    const themeOnly = theme.lessons.filter((l) => l.zanatiaNumber == null);

    n += themeOnly.length;
    if (numbered.length > 0) n += 1 + numbered.length;
  }
  return n;
}

export function buildDisciplineGroups(
  data: RashRowDTO[],
  plans: PlansConfig,
  resolveDisciplineName: (raw: string) => string,
  resolveDisciplineColor: (canonical: string) => string,
): DisciplineGroup[] {
  const distMap = new Map<string, Map<string, ThemeBlock>>();
  const distPlaces = new Map<string, Set<string>>();
  const distTeachers = new Map<string, Set<string>>();

  for (const row of data) {
    const dist = resolveDisciplineName(row.dist);

    const { themeName, lessonName } = resolveNames(
      plans,
      row.vzvod,
      dist,
      row.thema.themaNumber,
      row.thema.zanatiaNumber,
    );

    const themeKey = `${row.thema.themaNumber}|${themeName ?? ""}`;

    const lessonKey = lessonName
      ? `n:${lessonName}`
      : row.thema.zanatiaNumber != null
        ? `i:${row.thema.zanatiaNumber}`
        : "__theme__";

    let themes = distMap.get(dist);
    if (!themes) {
      themes = new Map();
      distMap.set(dist, themes);
    }

    let theme = themes.get(themeKey);
    if (!theme) {
      theme = {
        key: themeKey,
        themaNumber: row.thema.themaNumber,
        themeName,
        lessons: [],
      };
      themes.set(themeKey, theme);
    }

    let lesson = theme.lessons.find((l) => l.key === lessonKey);
    if (!lesson) {
      lesson = {
        key: lessonKey,
        zanatiaNumber: row.thema.zanatiaNumber,
        lessonName,
        groups: {},
      };
      theme.lessons.push(lesson);
    } else {
      // Если встретился меньший номер для того же имени — берём его как основной.
      const cur = row.thema.zanatiaNumber;
      const prev = lesson.zanatiaNumber;
      if (
        cur != null &&
        (prev == null || Number.parseInt(cur, 10) < Number.parseInt(prev, 10))
      ) {
        lesson.zanatiaNumber = cur;
      }
    }

    if (!lesson.groups[row.vzvod]) lesson.groups[row.vzvod] = [];
    lesson.groups[row.vzvod].push(row.hour);

    let places = distPlaces.get(dist);
    if (!places) {
      places = new Set();
      distPlaces.set(dist, places);
    }
    places.add(row.place);

    let teachers = distTeachers.get(dist);
    if (!teachers) {
      teachers = new Set();
      distTeachers.set(dist, teachers);
    }
    teachers.add(row.prepod);
  }

  const result: DisciplineGroup[] = [];

  for (const [dist, themesMap] of distMap) {
    const themes = Array.from(themesMap.values());

    for (const theme of themes) {
      theme.lessons.sort((a, b) => {
        const aNum = parseInt(a.zanatiaNumber ?? "-1");
        const bNum = parseInt(b.zanatiaNumber ?? "-1");
        if (aNum !== bNum) return aNum - bNum;
        return (a.lessonName ?? "").localeCompare(b.lessonName ?? "", "ru");
      });
    }

    themes.sort((a, b) => {
      if (a.themaNumber !== b.themaNumber) {
        return parseInt(a.themaNumber) - parseInt(b.themaNumber);
      }
      return (a.themeName ?? "").localeCompare(b.themeName ?? "", "ru");
    });

    result.push({
      dist,
      color: resolveDisciplineColor(dist),
      themes,
      places: Array.from(distPlaces.get(dist) ?? []),
      teachers: Array.from(distTeachers.get(dist) ?? []),
    });
  }

  result.sort((a, b) => {
    const minA = getDisciplineMinHour(a);
    const minB = getDisciplineMinHour(b);
    if (minA !== minB) return minA - minB;
    return a.dist.localeCompare(b.dist, "ru");
  });

  return result;
}
