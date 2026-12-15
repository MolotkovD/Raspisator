import React, { useMemo, useRef, useState } from "react";
import { parsePlan, type ParsedPlan, type ParseError } from "./planParser";
import { buildPlansConfig, planToToml } from "./planToToml";
import { draftsFromFileContent, buildPlansJsFile } from "./planFromToml";
import type { PlanDraft } from "./types";

// ===== Внутреннее состояние одного плана в редакторе =====
const makeEmptyDraft = (): PlanDraft => ({
  key: Math.random().toString(36).slice(2),
  id: "",
  name: "",
  vzvods: "",
  text: "",
});

const parseVzvods = (s: string): number[] =>
  s
    .split(/[,\s]+/)
    .map((x) => Number.parseInt(x, 10))
    .filter((n) => !Number.isNaN(n));

// ===== Компонент =====

export const PlanEditorPage: React.FC = () => {
  const [drafts, setDrafts] = useState<PlanDraft[]>([makeEmptyDraft()]);
  const [activeKey, setActiveKey] = useState<string>(drafts[0].key);
  const [copyStatus, setCopyStatus] = useState<string>("");

  const active = drafts.find((d) => d.key === activeKey) ?? drafts[0];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string>("");
  const [noticeKind, setNoticeKind] = useState<"success" | "error">("success");

  const showNotice = (text: string, kind: "success" | "error" = "success") => {
    setNotice(text);
    setNoticeKind(kind);
    setTimeout(() => setNotice(""), 3000);
  };
  // Парсим каждый план на каждом рендере (тексты небольшие)
  const parsed = useMemo(() => {
    const result: Record<
      string,
      { plan: ParsedPlan; errors: ParseError[]; toml: string }
    > = {};
    for (const d of drafts) {
      const { plan, errors } = parsePlan(d.text);
      const toml = d.id
        ? planToToml(plan, { id: d.id, name: d.name || d.id })
        : "";
      result[d.key] = { plan, errors, toml };
    }
    return result;
  }, [drafts]);

  // Итоговый конфиг по всем планам
  const fullConfig = useMemo(() => {
    const valid = drafts
      .filter((d) => d.id.trim().length > 0)
      .map((d) => ({
        id: d.id.trim(),
        name: d.name.trim() || d.id.trim(),
        plan: parsed[d.key].plan,
        vzvods: parseVzvods(d.vzvods),
      }));

    if (valid.length === 0) return "";
    return buildPlansConfig(valid);
  }, [drafts, parsed]);

  // ===== Действия =====

  const updateDraft = (key: string, patch: Partial<PlanDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...patch } : d)),
    );
  };

  const addDraft = () => {
    const d = makeEmptyDraft();
    setDrafts((prev) => [...prev, d]);
    setActiveKey(d.key);
  };

  const removeDraft = (key: string) => {
    setDrafts((prev) => {
      const next = prev.filter((d) => d.key !== key);
      const safe = next.length > 0 ? next : [makeEmptyDraft()];
      if (!safe.some((d) => d.key === activeKey)) {
        setActiveKey(safe[0].key);
      }
      return safe;
    });
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Сброс — чтобы повторный выбор того же файла снова вызвал onChange
    e.target.value = "";
    if (!file) return;

    try {
      const content = await file.text();
      const loaded = draftsFromFileContent(content, file.name);

      if (loaded.length === 0) {
        showNotice("В файле не найдено ни одного плана", "error");
        return;
      }

      const hasContent = drafts.some(
        (d) => d.id || d.name || d.text.trim() || d.vzvods.trim(),
      );
      if (hasContent) {
        const ok = window.confirm(
          "Текущие планы будут заменены загруженными. Продолжить?",
        );
        if (!ok) return;
      }

      setDrafts(loaded);
      setActiveKey(loaded[0].key);
      showNotice(`Загружено планов: ${loaded.length}`);
    } catch (err) {
      showNotice(
        `Ошибка загрузки: ${err instanceof Error ? err.message : "неизвестно"}`,
        "error",
      );
    }
  };

  const downloadPlansJs = () => {
    if (!fullConfig) return;
    const body = buildPlansJsFile(fullConfig);
    const blob = new Blob([body], {
      type: "application/javascript;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plans.js";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(`Скопировано: ${label}`);
      setTimeout(() => setCopyStatus(""), 2000);
    } catch {
      setCopyStatus("Не удалось скопировать");
      setTimeout(() => setCopyStatus(""), 2000);
    }
  };

  const download = (text: string, filename: string) => {
    const body = `window.__PLANS_TOML__ = ${JSON.stringify(text)};\n`;
    const blob = new Blob([body], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeParsed = parsed[active.key];

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        {notice && (
          <div
            style={{
              ...styles.notice,
              ...(noticeKind === "error"
                ? styles.noticeError
                : styles.noticeSuccess),
            }}
          >
            {notice}
          </div>
        )}
        <h1 style={styles.h1}>Редактор учебных планов</h1>
        <p style={styles.subtitle}>
          Вставь текст вида «- Дисциплина / Тема 1. … / Занятие 1. …» — получишь
          готовый TOML-конфиг.
        </p>
      </header>

      <div style={styles.layout}>
        {/* ===== Левая панель: список планов ===== */}
        <aside style={styles.sidebar}>
          <div style={styles.sidebarHeader}>
            <span style={styles.sidebarTitle}>Планы</span>
            <div style={styles.btnRow}>
              <button style={styles.btnSmall} onClick={handleLoadClick}>
                Загрузить
              </button>
              <button style={styles.btnSmall} onClick={addDraft}>
                + Добавить
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".js,.toml,application/javascript,text/plain"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />

          <ul style={styles.planList}>
            {drafts.map((d) => {
              const hasErrors = parsed[d.key].errors.length > 0;
              const isActive = d.key === activeKey;
              return (
                <li
                  key={d.key}
                  style={{
                    ...styles.planItem,
                    ...(isActive ? styles.planItemActive : {}),
                  }}
                  onClick={() => setActiveKey(d.key)}
                >
                  <div style={styles.planItemMain}>
                    <div style={styles.planItemTitle}>
                      {d.name || d.id || "(без имени)"}
                    </div>
                    <div style={styles.planItemSub}>
                      {d.id ? `id: ${d.id}` : "id не задан"}
                      {hasErrors && (
                        <span style={styles.errorBadge}>
                          {parsed[d.key].errors.length}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    style={styles.btnIcon}
                    title="Удалить"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeDraft(d.key);
                    }}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* ===== Правая панель: редактор активного плана ===== */}
        <main style={styles.main}>
          <section style={styles.section}>
            <div style={styles.row}>
              <label style={styles.field}>
                <span style={styles.label}>ID плана</span>
                <input
                  style={styles.input}
                  value={active.id}
                  placeholder="physics"
                  onChange={(e) =>
                    updateDraft(active.key, { id: e.target.value })
                  }
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>Название</span>
                <input
                  style={styles.input}
                  value={active.name}
                  placeholder="План физиков"
                  onChange={(e) =>
                    updateDraft(active.key, { name: e.target.value })
                  }
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>Взводы</span>
                <input
                  style={styles.input}
                  value={active.vzvods}
                  placeholder="1, 2"
                  onChange={(e) =>
                    updateDraft(active.key, { vzvods: e.target.value })
                  }
                />
              </label>
            </div>
          </section>

          <section style={styles.section}>
            <div style={styles.rowBetween}>
              <span style={styles.label}>Исходный текст плана</span>
              <button
                style={styles.btnSmall}
                onClick={() =>
                  updateDraft(active.key, {
                    text: `- Физика
Тема 1. Физика основа
Занятие 1. Когда появилась
Занятие 2. Главные лица
Тема 2. Для чего
Занятие 1. Когда появилась
Занятие 2. Главные лица
`,
                  })
                }
              >
                Вставить пример
              </button>
            </div>
            <textarea
              style={styles.textarea}
              value={active.text}
              spellCheck={false}
              onChange={(e) =>
                updateDraft(active.key, { text: e.target.value })
              }
              placeholder={`- Физика
Тема 1. Физика основа
Занятие 1. Когда появилась
Занятие 2. Главные лица
...`}
            />
          </section>

          {/* Ошибки парсинга */}
          {activeParsed.errors.length > 0 && (
            <section style={{ ...styles.section, ...styles.sectionError }}>
              <div style={styles.label}>Ошибки парсинга</div>
              <ul style={styles.errorList}>
                {activeParsed.errors.map((e, idx) => (
                  <li key={idx} style={styles.errorItem}>
                    <strong>стр. {e.line}:</strong> {e.reason}{" "}
                    <code style={styles.code}>{e.text}</code>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Структура плана (предпросмотр) */}
          <section style={styles.section}>
            <div style={styles.label}>Разобранная структура</div>
            <div style={styles.structure}>
              {activeParsed.plan.disciplines.length === 0 && (
                <em style={styles.muted}>Пока ничего не разобрано</em>
              )}
              {activeParsed.plan.disciplines.map((d, di) => (
                <div key={di} style={styles.discBlock}>
                  <div style={styles.discTitle}>{d.name}</div>
                  {d.themes.map((t, ti) => (
                    <div key={ti} style={styles.themeBlock}>
                      <div style={styles.themeTitle}>
                        {t.name ? `${t.name}` : ""}
                      </div>
                      <ul style={styles.lessonList}>
                        {t.lessons.length === 0 && (
                          <li style={styles.muted}>
                            (без занятий — только тема)
                          </li>
                        )}
                        {t.lessons.map((l, li) => (
                          <li key={li} style={styles.lessonItem}>
                            {l.name ? `${l.name}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* TOML активного плана */}
          <section style={styles.section}>
            <div style={styles.rowBetween}>
              <span style={styles.label}>TOML этого плана</span>
              <div style={styles.btnRow}>
                <button
                  style={styles.btnSmall}
                  disabled={!activeParsed.toml}
                  onClick={() =>
                    copy(activeParsed.toml, active.name || active.id)
                  }
                >
                  Копировать
                </button>
                <button
                  style={styles.btnSmall}
                  disabled={!activeParsed.toml}
                  onClick={() =>
                    download(activeParsed.toml, `${active.id || "plan"}.toml`)
                  }
                >
                  Скачать
                </button>
              </div>
            </div>
            <pre style={styles.pre}>
              {activeParsed.toml || "— задай ID, чтобы сгенерировать TOML —"}
            </pre>
          </section>
        </main>
      </div>

      {/* ===== Полный конфиг ===== */}
      <section style={styles.fullConfigSection}>
        <div style={styles.rowBetween}>
          <span style={styles.label}>
            Итоговый TOML по всем планам (с блоком [groups])
          </span>
          
            <div style={styles.btnRow}>
              <button
                style={styles.btnSmall}
                disabled={!fullConfig}
                onClick={() => copy(fullConfig, "полный конфиг")}
              >
                Копировать
              </button>
              <button
                style={styles.btnSmall}
                disabled={!fullConfig}
                onClick={() => download(fullConfig, "plans.toml")}
              >
                Скачать plans.toml
              </button>
              <button
                style={styles.btnSmall}
                disabled={!fullConfig}
                onClick={downloadPlansJs}
              >
                Скачать plans.js
              </button>
            
          </div>
        </div>
        <pre style={styles.pre}>
          {fullConfig || "— добавь хотя бы один план с ID —"}
        </pre>
        {copyStatus && <div style={styles.copyStatus}>{copyStatus}</div>}
      </section>
    </div>
  );
};

// ===== Стили =====

const styles: Record<string, React.CSSProperties> = {
  notice: {
    marginBottom: 16,
    padding: "8px 12px",
    borderRadius: 6,
    fontSize: 13,
  },
  noticeSuccess: {
    background: "#dafbe1",
    border: "1px solid #a7f3c0",
    color: "#1a7f37",
  },
  noticeError: {
    background: "#fff5f5",
    border: "1px solid #ff8182",
    color: "#cf222e",
  },
  page: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: 24,
    maxWidth: 1400,
    margin: "0 auto",
    color: "#1f2328",
  },
  header: { marginBottom: 24 },
  h1: { margin: 0, fontSize: 24, fontWeight: 600 },
  subtitle: { margin: "4px 0 0", color: "#57606a", fontSize: 14 },

  layout: {
    display: "grid",
    gridTemplateColumns: "260px 1fr",
    gap: 20,
    alignItems: "flex-start",
  },

  // === Sidebar ===
  sidebar: {
    border: "1px solid #d0d7de",
    borderRadius: 8,
    background: "#f6f8fa",
    padding: 12,
    position: "sticky",
    top: 24,
  },
  sidebarHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sidebarTitle: { fontWeight: 600, fontSize: 14 },
  planList: { listStyle: "none", padding: 0, margin: 0 },
  planItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "8px 10px",
    borderRadius: 6,
    cursor: "pointer",
    marginBottom: 4,
    background: "transparent",
    transition: "background 0.15s",
  },
  planItemActive: { background: "#fff", boxShadow: "0 0 0 1px #0969da" },
  planItemMain: { minWidth: 0, flex: 1 },
  planItemTitle: {
    fontWeight: 500,
    fontSize: 13,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  planItemSub: { fontSize: 11, color: "#57606a", marginTop: 2 },
  errorBadge: {
    marginLeft: 6,
    background: "#cf222e",
    color: "#fff",
    borderRadius: 8,
    padding: "0 6px",
    fontSize: 10,
  },
  btnIcon: {
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontSize: 18,
    color: "#57606a",
    padding: "0 4px",
  },

  // === Main ===
  main: { minWidth: 0 },
  section: { marginBottom: 20 },
  sectionError: {
    border: "1px solid #ff8182",
    background: "#fff5f5",
    borderRadius: 8,
    padding: 12,
  },

  row: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    gap: 12,
  },
  rowBetween: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  btnRow: { display: "flex", gap: 6 },

  field: { display: "flex", flexDirection: "column", gap: 4 },
  label: { fontSize: 12, fontWeight: 500, color: "#57606a" },
  input: {
    padding: "6px 8px",
    border: "1px solid #d0d7de",
    borderRadius: 6,
    fontSize: 13,
    fontFamily: "inherit",
    outline: "none",
  },
  textarea: {
    width: "100%",
    minHeight: 200,
    padding: 10,
    border: "1px solid #d0d7de",
    borderRadius: 6,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 13,
    lineHeight: 1.5,
    resize: "vertical",
    outline: "none",
    boxSizing: "border-box",
  },

  // === Structure ===
  structure: {
    border: "1px solid #d0d7de",
    borderRadius: 6,
    padding: 12,
    background: "#f6f8fa",
    maxHeight: 320,
    overflowY: "auto",
    fontSize: 13,
  },
  discBlock: { marginBottom: 12 },
  discTitle: { fontWeight: 600, marginBottom: 6 },
  themeBlock: { marginLeft: 12, marginBottom: 8 },
  themeTitle: { fontWeight: 500, color: "#0969da" },
  lessonList: { listStyle: "none", padding: 0, margin: "4px 0 0 12px" },
  lessonItem: { color: "#1f2328", padding: "2px 0" },
  muted: { color: "#57606a", fontSize: 12 },

  // === Pre ===
  pre: {
    margin: 0,
    padding: 12,
    border: "1px solid #d0d7de",
    borderRadius: 6,
    background: "#0d1117",
    color: "#e6edf3",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 12,
    lineHeight: 1.5,
    overflowX: "auto",
    whiteSpace: "pre",
    maxHeight: 480,
    overflowY: "auto",
  },

  // === Full config ===
  fullConfigSection: {
    marginTop: 32,
    paddingTop: 24,
    borderTop: "1px solid #d0d7de",
  },
  copyStatus: {
    marginTop: 8,
    fontSize: 12,
    color: "#1a7f37",
  },

  // === Buttons ===
  btnSmall: {
    padding: "4px 10px",
    border: "1px solid #d0d7de",
    borderRadius: 6,
    background: "#fff",
    fontSize: 12,
    cursor: "pointer",
    fontFamily: "inherit",
  },

  // === Errors ===
  errorList: { padding: 0, margin: 0, listStyle: "none" },
  errorItem: {
    fontSize: 12,
    padding: "4px 0",
    color: "#cf222e",
  },
  code: {
    background: "#fff0f0",
    padding: "1px 4px",
    borderRadius: 3,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
};
