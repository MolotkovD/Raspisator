import type { DisciplineGroup } from '../types';
import { countDisciplineRows } from './grouping';
import { lessonLabel, themeLabel } from './labels';
import { mergeHoursToTime } from './time';

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** <td> с мягкими переносами внутри одной ячейки (для Excel). */
const sameCellTd = (s: string): string =>
  `<td style="mso-data-placement:same-cell">${escapeHtml(s).replace(
    /\n/g,
    '<br style="mso-data-placement:same-cell"/>',
  )}</td>`;
    

/** HTML-представление таблицы (для вставки в Word / Google Docs). */
/** HTML-представление таблицы без оформления (для вставки в Word). */
export function buildScheduleHtml(
  disciplineGroups: DisciplineGroup[],
  vzvods: number[],
): string {
  const parts: string[] = [];

  parts.push('<table>');
  
  parts.push('<tbody>');
  // parts.push('<thead><tr>');
  // for (const v of vzvods) parts.push(`<th>${v} группа</th>`);
  // parts.push('<th>Тема и занятие</th>');
  // parts.push('<th>Места проведения</th>');
  // parts.push('<th>Преподаватели</th>');
  // parts.push('</tr></thead><tbody>');

  for (const group of disciplineGroups) {
    const totalRows = countDisciplineRows(group);

    parts.push('<tr>');
    for (let i = 0; i < vzvods.length; i += 1) parts.push('<td></td>');
    parts.push(`<td style='border-bottom: 5px ${group.color} solid; text-align: center;'>${escapeHtml(group.dist)}</td>`);
    parts.push(
      `<td rowspan="${totalRows + 1}">${escapeHtml(
        group.places.join(', '),
      )}</td>`,
    );
    parts.push(
      `<td rowspan="${totalRows + 1}">${escapeHtml(
        group.teachers.join(', '),
      )}</td>`,
    );
    parts.push('</tr>');

    for (const theme of group.themes) {
      const numbered = theme.lessons.filter((l) => l.zanatiaNumber != null);
      const themeOnly = theme.lessons.filter((l) => l.zanatiaNumber == null);

      for (const lesson of themeOnly) {
        parts.push('<tr>');
        for (const v of vzvods) {
          parts.push(sameCellTd(mergeHoursToTime(lesson.groups[v] ?? [])));
        }
        parts.push(`<td>${escapeHtml(themeLabel(theme))}</td>`);
        parts.push('</tr>');
      }

      if (numbered.length > 0) {
        parts.push('<tr>');
        for (let i = 0; i < vzvods.length; i += 1) parts.push('<td></td>');
        parts.push(`<td>${escapeHtml(themeLabel(theme))}</td>`);
        parts.push('</tr>');

        for (const lesson of numbered) {
          parts.push('<tr>');
          for (const v of vzvods) {
            parts.push(sameCellTd(mergeHoursToTime(lesson.groups[v] ?? [])));
          }
          parts.push(`<td>${escapeHtml(lessonLabel(lesson))}</td>`);
          parts.push('</tr>');
        }
      }
    }
  }

  parts.push('</tbody></table>');
  return parts.join('');
}

/** TSV-представление (для вставки в Excel / Google Sheets). */
export function buildScheduleTsv(
  disciplineGroups: DisciplineGroup[],
  vzvods: number[],
): string {
  const rows: string[][] = [];

  const header = [
    ...vzvods.map((v) => `${v} группа`),
    'Тема и занятие',
    'Места проведения',
    'Преподаватели',
  ];
  rows.push(header);

  for (const group of disciplineGroups) {
    const places = group.places.join(', ');
    const teachers = group.teachers.join(', ');

    const discRow: string[] = new Array(vzvods.length).fill('');
    discRow.push(group.dist);
    discRow.push(places);
    discRow.push(teachers);
    rows.push(discRow);

    for (const theme of group.themes) {
      const numbered = theme.lessons.filter((l) => l.zanatiaNumber != null);
      const themeOnly = theme.lessons.filter((l) => l.zanatiaNumber == null);

      for (const lesson of themeOnly) {
        const r: string[] = vzvods.map((v) =>
          mergeHoursToTime(lesson.groups[v] ?? []).replace(/\n/g, ' '),
        );
        r.push(themeLabel(theme));
        r.push('');
        r.push('');
        rows.push(r);
      }

      if (numbered.length > 0) {
        const themeRow: string[] = new Array(vzvods.length).fill('');
        themeRow.push(themeLabel(theme));
        themeRow.push('');
        themeRow.push('');
        rows.push(themeRow);

        for (const lesson of numbered) {
          const r: string[] = vzvods.map((v) =>
            mergeHoursToTime(lesson.groups[v] ?? []).replace(/\n/g, ' '),
          );
          r.push(lessonLabel(lesson));
          r.push('');
          r.push('');
          rows.push(r);
        }
      }
    }
  }

  return rows.map((r) => r.join('\t')).join('\n');
}
