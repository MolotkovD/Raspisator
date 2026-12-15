import React, { useMemo } from 'react';
import type { PlansConfig } from '../studyPlans';
import type { RashRowDTO } from './types';
import { buildDisciplineGroups, getVzvods } from './utils/grouping';
import { ScheduleTableView } from './components/ScheduleTableView';
import { CopyScheduleButton } from './components/CopyScheduleButton';
import { styles } from './styles';

export interface ShealdPageProps {
  data: RashRowDTO[];
  plans: PlansConfig;
  resolveDisciplineName: (raw: string) => string;
  resolveDisciplineColor: (canonical: string) => string;
}

export const ShealdPage: React.FC<ShealdPageProps> = ({
  data,
  plans,
  resolveDisciplineName,
  resolveDisciplineColor,
}) => {
  const vzvods = useMemo(() => getVzvods(data), [data]);
  const disciplineGroups = useMemo(
    () => buildDisciplineGroups(data, plans, resolveDisciplineName, resolveDisciplineColor),
    [data, plans, resolveDisciplineName, resolveDisciplineColor],
  );

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.headerRow}>
          <div>
            <h1 style={styles.h1}>Расписание</h1>
            <p style={styles.subtitle}>
              Сводная таблица по группам: часы, темы, места проведения и
              преподаватели.
            </p>
          </div>
          <div style={styles.headerActions}>
            <CopyScheduleButton
              disciplineGroups={disciplineGroups}
              vzvods={vzvods}
            />
          </div>
        </div>
      </header>

      <section style={styles.section}>
        <ScheduleTableView
          disciplineGroups={disciplineGroups}
          vzvods={vzvods}
        />
      </section>
    </div>
  );
};
