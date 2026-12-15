import type { RashRowDTO } from '../../../ddd/Core/DataBlock';

export interface LessonRow {
  key: string;
  zanatiaNumber?: string;
  lessonName?: string;
  groups: Record<number, number[]>;
}

export interface ThemeBlock {
  key: string;
  themaNumber: string;
  themeName?: string;
  lessons: LessonRow[];
}

export interface DisciplineGroup {
  dist: string;
  color: string;
  themes: ThemeBlock[];
  places: string[];
  teachers: string[];
}

export interface TimeSlot {
  start: string;
  end: string;
}

// Ре-экспорт, чтобы остальные файлы модуля не тянули DataBlock напрямую.
export type { RashRowDTO };
