import React from 'react';
import type { DisciplineGroup } from '../types';
import { countDisciplineRows } from '../utils/grouping';
import { lessonLabel, themeLabel } from '../utils/labels';
import { mergeHoursToTime } from '../utils/time';
import { styles } from '../styles';

interface DisciplineRowsProps {
  group: DisciplineGroup;
  vzvods: number[];
}

export const DisciplineRows: React.FC<DisciplineRowsProps> = ({
  group,
  vzvods,
}) => {
  const totalRows = countDisciplineRows(group);
  const rows: React.ReactNode[] = [];

  // Строка-заголовок дисциплины. Места и преподаватели объявлены здесь
  // с rowSpan, чтобы покрыть и заголовок, и все строки ниже.
  rows.push(
    <tr key="__header">
      {vzvods.map((v) => (
        <td key={v} style={styles.disciplineHeaderCell} />
      ))}
      <td style={{...styles.disciplineHeader, borderBottom: `5px ${group.color} solid`}}>{group.dist}</td>
      <td rowSpan={totalRows + 1} style={styles.td}>
        {group.places.join(', ')}
      </td>
      <td rowSpan={totalRows + 1} style={styles.td}>
        {group.teachers.join(', ')}
      </td>
    </tr>,
  );

  for (const theme of group.themes) {
    const numbered = theme.lessons.filter((l) => l.zanatiaNumber != null);
    const themeOnly = theme.lessons.filter((l) => l.zanatiaNumber == null);

    // Строки «только тема» (без занятия) — часы прямо в строке темы.
    for (const lesson of themeOnly) {
      rows.push(
        <tr key={`t${theme.key}-only`}>
          {vzvods.map((v) => (
            <td key={v} style={styles.td}>
              {mergeHoursToTime(lesson.groups[v] ?? [])}
            </td>
          ))}
          <td style={styles.td}>{themeLabel(theme)}</td>
        </tr>,
      );
    }

    if (numbered.length > 0) {
      rows.push(
        <tr key={`t${theme.key}-h`}>
          {vzvods.map((v) => (
            <td key={v} style={styles.themeHeaderCell} />
          ))}
          <td style={styles.themeHeader}>{themeLabel(theme)}</td>
        </tr>,
      );

      for (const lesson of numbered) {
        rows.push(
          <tr key={`t${theme.key}-l${lesson.key}`}>
            {vzvods.map((v) => (
              <td key={v} style={styles.td}>
                {mergeHoursToTime(lesson.groups[v] ?? [])}
              </td>
            ))}
            <td style={styles.td}>{lessonLabel(lesson)}</td>
          </tr>,
        );
      }
    }
  }

  return <>{rows}</>;
};
