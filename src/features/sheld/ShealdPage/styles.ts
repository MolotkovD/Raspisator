import type { CSSProperties } from 'react';

export const styles: Record<string, CSSProperties> = {
  page: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: 24,
    maxWidth: 1400,
    margin: '0 auto',
    color: '#1f2328',
  },
  header: { marginBottom: 24 },
  h1: { margin: 0, fontSize: 24, fontWeight: 600 },
  subtitle: { margin: '4px 0 0', color: '#57606a', fontSize: 14 },

  section: { marginBottom: 20 },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  btnPrimary: {
    padding: '6px 14px',
    border: '1px solid #0969da',
    borderRadius: 6,
    background: '#0969da',
    color: '#fff',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  copyStatus: { fontSize: 12, color: '#1a7f37' },

  tableWrapper: {
    border: '1px solid #d0d7de',
    borderRadius: 8,
    overflow: 'auto',
    background: '#fff',
  },
  table: {
    borderCollapse: 'collapse' as const,
    width: '100%',
    fontSize: 13,
  },
  th: {
    borderBottom: '1px solid #d0d7de',
    borderRight: '1px solid #d0d7de',
    padding: '8px 10px',
    background: '#f6f8fa',
    textAlign: 'left' as const,
    fontWeight: 600,
    fontSize: 12,
    color: '#57606a',
    whiteSpace: 'nowrap' as const,
  },
  td: {
    borderBottom: '1px solid #d0d7de',
    borderRight: '1px solid #d0d7de',
    padding: '8px 10px',
    verticalAlign: 'top' as const,
    whiteSpace: 'pre-line' as const,
  },
  disciplineHeader: {
    borderBottom: '1px solid #d0d7de',
    borderRight: '1px solid #d0d7de',
    padding: '8px 10px',
    background: '#f6f8fa',
    fontWeight: 600,
    textAlign: 'center' as const,
    verticalAlign: 'top' as const,
  },
  disciplineHeaderCell: {
    borderBottom: '1px solid #d0d7de',
    borderRight: '1px solid #d0d7de',
    padding: '8px 10px',
    background: '#f6f8fa',
  },
  themeHeader: {
    borderBottom: '1px solid #d0d7de',
    borderRight: '1px solid #d0d7de',
    padding: '8px 10px',
    fontWeight: 500,
    color: 'black',
    verticalAlign: 'top' as const,
  },
  themeHeaderCell: {
    borderBottom: '1px solid #d0d7de',
    borderRight: '1px solid #d0d7de',
    padding: '8px 10px',
  },
};