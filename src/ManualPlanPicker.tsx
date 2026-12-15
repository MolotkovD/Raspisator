import React, { useRef } from 'react';

interface ManualPlanPickerProps {
  onLoaded: (toml: string) => void;
}

export const ManualPlanPicker: React.FC<ManualPlanPickerProps> = ({
  onLoaded,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onLoaded(await file.text());
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.h1}>Загрузка планов</h1>
      <p style={styles.text}>
        Файл <code style={styles.code}>plans.js</code> не найден рядом с{' '}
        <code style={styles.code}>index.html</code>. Положи его рядом — и
        планы подхватятся автоматически при следующем запуске.
      </p>
      <p style={styles.text}>
        Либо выбери файл с планами вручную (поддерживается{' '}
        <code style={styles.code}>.toml</code> и{' '}
        <code style={styles.code}>.js</code> с{' '}
        <code style={styles.code}>window.__PLANS_TOML__</code>):
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".toml,.js,text/plain"
        onChange={handleChange}
        style={styles.input}
      />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  page: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: 24,
    maxWidth: 720,
    margin: '0 auto',
    color: '#1f2328',
  },
  h1: { margin: '0 0 12px', fontSize: 22, fontWeight: 600 },
  text: { margin: '8px 0', fontSize: 14, color: '#57606a', lineHeight: 1.5 },
  code: {
    background: '#f6f8fa',
    padding: '1px 5px',
    borderRadius: 4,
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: 13,
  },
  input: { marginTop: 12, fontSize: 13 },
};