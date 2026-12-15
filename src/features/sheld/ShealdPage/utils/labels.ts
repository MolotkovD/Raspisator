import type { LessonRow, ThemeBlock } from '../types';

export function themeLabel(theme: ThemeBlock): string {
  return theme.themeName ?? `Тема ${theme.themaNumber}`;
}

export function lessonLabel(lesson: LessonRow): string {
  if (lesson.lessonName) return lesson.lessonName;
  if (lesson.zanatiaNumber != null) return `Занятие ${lesson.zanatiaNumber}`;
  return '';
}