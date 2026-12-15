import React, { useState } from 'react';
import type { DisciplineGroup } from '../types';
import { buildScheduleHtml, buildScheduleTsv } from '../utils/export';
import { styles } from '../styles';

interface CopyScheduleButtonProps {
  disciplineGroups: DisciplineGroup[];
  vzvods: number[];
}

export const CopyScheduleButton: React.FC<CopyScheduleButtonProps> = ({
  disciplineGroups,
  vzvods,
}) => {
  const [status, setStatus] = useState('');

  const handleCopy = async () => {
    try {
      const html = buildScheduleHtml(disciplineGroups, vzvods);
      const tsv = buildScheduleTsv(disciplineGroups, vzvods);

      // Word/Docs возьмут HTML, Excel/Sheets — TSV.
      if (
        typeof ClipboardItem !== 'undefined' &&
        navigator.clipboard &&
        'write' in navigator.clipboard
      ) {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([tsv], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(tsv);
      }

      setStatus('Скопировано');
      setTimeout(() => setStatus(''), 2000);
    } catch {
      setStatus('Не удалось скопировать');
      setTimeout(() => setStatus(''), 2000);
    }
  };

  return (
    <>
      <button
        style={styles.btnPrimary}
        onClick={handleCopy}
        disabled={disciplineGroups.length === 0}
      >
        Копировать расписание
      </button>
      {status && <span style={styles.copyStatus}>{status}</span>}
    </>
  );
};