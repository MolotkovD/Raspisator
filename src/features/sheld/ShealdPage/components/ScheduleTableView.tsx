import React from 'react';
import type { DisciplineGroup } from '../types';
import { DisciplineRows } from './DisciplineRows';
import { styles } from '../styles';

interface ScheduleTableViewProps {
  disciplineGroups: DisciplineGroup[];
  vzvods: number[];
}

export const ScheduleTableView: React.FC<ScheduleTableViewProps> = ({
  disciplineGroups,
  vzvods,
}) => (
  <div style={styles.tableWrapper}>
    <table style={styles.table}>
      <thead>
        <tr>
          {vzvods.map((vzvod) => (
            <th key={vzvod} style={styles.th}>
              {vzvod} группа
            </th>
          ))}
          <th style={styles.th}>Тема и занятие</th>
          <th style={styles.th}>Места проведения</th>
          <th style={styles.th}>Преподаватели</th>
        </tr>
      </thead>
      <tbody>
        {disciplineGroups.map((group) => (
          <DisciplineRows key={group.dist} group={group} vzvods={vzvods} />
        ))}
      </tbody>
    </table>
  </div>
);