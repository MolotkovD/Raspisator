import { useEffect, useRef, useState } from "react";
import { DEFAULT_DISCIPLINE_COLOR } from "../sheld/disciplineColor";
import {
  defaultDisciplineDictionary,
  validateDisciplineDictionary,
  type EditableDisciplineEntry,
} from "../sheld/disciplineDictionaryStorage";
import "./DisciplineDictionaryEditor.css";

interface DisciplineDictionaryEditorProps {
  dictionary: readonly EditableDisciplineEntry[];
  onSave: (entries: EditableDisciplineEntry[]) => void;
  onCancel: () => void;
}

interface DraftRow {
  id: number;
  canonical: string;
  variantsText: string;
  color: string;
}

function toDraftRow({ canonical, variants, color }: EditableDisciplineEntry, id: number): DraftRow {
  return { id, canonical, variantsText: variants.join("\n"), color };
}

export function DisciplineDictionaryEditor({
  dictionary,
  onSave,
  onCancel,
}: DisciplineDictionaryEditorProps) {
  const [rows, setRows] = useState(() => dictionary.map(toDraftRow));
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(dictionary.length);
  const lastNameInput = useRef<HTMLInputElement>(null);
  const focusNewRow = useRef(false);

  useEffect(() => {
    if (focusNewRow.current) {
      focusNewRow.current = false;
      lastNameInput.current?.focus();
    }
  }, [rows.length]);

  const updateRow = (id: number, patch: Partial<Omit<DraftRow, "id">>) => {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
    setError(null);
  };

  const addRow = () => {
    const row = toDraftRow(
      { canonical: "", variants: [], color: DEFAULT_DISCIPLINE_COLOR },
      nextId.current++,
    );
    focusNewRow.current = true;
    setRows((current) => [...current, row]);
    setError(null);
  };

  const removeRow = (id: number) => {
    setRows((current) => current.filter((row) => row.id !== id));
    setError(null);
  };

  const reset = () => {
    if (!window.confirm(
      "Заменить текущие правки исходным словарём? Изменения вступят в силу только после сохранения.",
    )) return;

    setRows(defaultDisciplineDictionary().map((entry) => toDraftRow(entry, nextId.current++)));
    setError(null);
  };

  const save = () => {
    const entries = rows.map(({ canonical, variantsText, color }) => ({
      canonical: canonical.trim(),
      variants: variantsText.split("\n").map((variant) => variant.trim()).filter(Boolean),
      color,
    }));
    const validationError = validateDisciplineDictionary(entries);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      onSave(entries);
    } catch (err) {
      const reason = err instanceof Error ? err.message : typeof err === "string" ? err : "";
      setError(reason
        ? `Не удалось сохранить словарь: ${reason}`
        : "Не удалось сохранить словарь. Проверьте, доступно ли хранилище браузера.");
    }
  };

  return (
    <main className="discipline-editor">
      <header className="discipline-editor__header">
        <h1>Словарь дисциплин</h1>
        <p>Указывайте по одному варианту написания на строку.</p>
        <p>
          Темы и занятия берутся из учебного плана только при точном совпадении полного названия.
          При переименовании проверьте название в плане.
        </p>
      </header>

      <div className="discipline-editor__toolbar">
        <div className="discipline-editor__actions">
          <div className="discipline-editor__action-group">
            <button type="button" onClick={addRow}>Добавить дисциплину</button>
            <button type="button" onClick={reset}>Восстановить исходный словарь</button>
          </div>
          <div className="discipline-editor__action-group">
            <button type="button" onClick={onCancel}>Отмена</button>
            <button type="button" className="discipline-editor__save" onClick={save}>Сохранить</button>
          </div>
        </div>
        {error && <p role="alert" className="discipline-editor__error">{error}</p>}
      </div>

      {rows.length === 0 ? (
        <p className="discipline-editor__empty">Словарь пуст. Добавьте дисциплину или восстановите исходный словарь.</p>
      ) : (
        <ol className="discipline-editor__rows">
          {rows.map(({ id, canonical, variantsText, color }, index) => (
            <li key={id}>
              <div className="discipline-editor__row">
                <label>
                  Полное название
                  <input
                    type="text"
                    ref={index === rows.length - 1 ? lastNameInput : undefined}
                    value={canonical}
                    onChange={(event) => updateRow(id, { canonical: event.target.value })}
                  />
                </label>
                <label>
                  Варианты написания
                  <textarea
                    rows={3}
                    value={variantsText}
                    onChange={(event) => updateRow(id, { variantsText: event.target.value })}
                  />
                </label>
                <div className="discipline-editor__color">
                  <label>
                    Цвет
                    <input
                      type="color"
                      value={color}
                      onChange={(event) => updateRow(id, { color: event.target.value })}
                    />
                  </label>
                  <span aria-hidden="true">{color}</span>
                </div>
                <button
                  type="button"
                  className="discipline-editor__remove"
                  aria-label={`Удалить запись ${index + 1}`}
                  onClick={() => removeRow(id)}
                >
                  Удалить
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
