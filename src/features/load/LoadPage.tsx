import { useContext, useEffect, useRef, useState, type MouseEvent } from "react";
import { RashRowRaw } from "../../ddd/Core/DataBlock";
import { useParserWorker } from "./useParserWorker";
import { useDebouncedValue } from "./useDebouncedValue";
import styles from "./LoadPage.module.css";
import { PageStateContext, RashRowMatrixContext, StatePage } from "../../App";

const PARSE_DEBOUNCE_MS = 300;

const THEMA_COLORS = {
  even: "#f8fafc",
  odd: "#fff",
};

interface GridProps {
  data: RashRowRaw[];
}

function Grid({ data }: GridProps) {
  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table} aria-label="Таблица расчасовки">
        <thead>
          <tr>
            <th scope="col">Час</th>
            <th scope="col">Дисциплина</th>
            <th scope="col">Тема</th>
            <th scope="col">Место</th>
            <th scope="col">Препод</th>
            <th scope="col">Взвод</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr
              key={`${row.hour}-${row.dist}-${row.thema}-${index}`}
              className={styles.row}
              style={{
                backgroundColor:
                  row.vzvod % 2 === 0 ? THEMA_COLORS.even : THEMA_COLORS.odd,
              }}
            >
              <td>{row.hour}</td>
              <td>{row.dist}</td>
              <td>{`Тема ${row.thema.themaNumber} - Занятие ${row.thema.zanatiaNumber}`}</td>
              <td>{row.place}</td>
              <td>{row.prepod}</td>
              <td>{row.vzvod}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface LoadPageProps {
  onOpenDisciplineDictionary?: () => void;
}

function LoadPage({ onOpenDisciplineDictionary }: LoadPageProps) {
  const [, setRashRows] = useContext(RashRowMatrixContext);
  const [, setPage] = useContext(PageStateContext);
  
  const [inputText, setInputText] = useState("");
  const [dataGrid, setDataGrid] = useState<RashRowRaw[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { parse, isParsing } = useParserWorker();
  const debouncedText = useDebouncedValue(inputText, PARSE_DEBOUNCE_MS);

  // Токен для отбрасывания устаревших ответов — на случай гонки
  const latestRequestRef = useRef(0);

  useEffect(() => {
    setRashRows(dataGrid.map(v => v.toDTO()));
  }, [dataGrid, setRashRows])

  useEffect(() => {
    const trimmed = debouncedText.trim();
    if (!trimmed) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDataGrid([]);
      setError(null);
      return;
    }

    const token = ++latestRequestRef.current;

    parse(debouncedText)
      .then((rows) => {
        if (token !== latestRequestRef.current) return; // пришёл старый ответ
        setDataGrid(rows);
        setError(rows.length === 0 ? "Не удалось распознать ни одной строки." : null);
      })
      .catch((err: string) => {
        if (token !== latestRequestRef.current) return;
        setDataGrid([]);
        setError(err);
      });
  }, [debouncedText, parse]);

  const handleApprove = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setPage(StatePage.parseData)
  };

  const handleClear = () => {
    setInputText("");
    setDataGrid([]);
    setError(null);
  };

  const showEmptyHint =
    inputText.trim().length > 0 &&
    debouncedText.trim().length === 0;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Загрузка расчасовки</h1>
        <p className={styles.subtitle}>
          Вставьте текст расчасовки в поле ниже — он будет автоматически распознан
          и отображён в таблице.
        </p>
      </header>

      <section className={styles.inputSection}>
        <textarea
          id="mainText"
          className={styles.textarea}
          value={inputText}
          placeholder={'Ctrl+V'}
          onChange={(e) => setInputText(e.target.value)}
          rows={10}
          aria-label="Введите текст расчасовки"
        />

        <div className={styles.actions} style={onOpenDisciplineDictionary ? { flexWrap: "wrap" } : undefined}>
          {isParsing && <span className={styles.status}>Разбор…</span>}
          <button
            onClick={handleClear}
            className={`${styles.button} ${styles.secondary}`}
            disabled={!inputText && !dataGrid.length && !error}
          >
            Очистить
          </button>

          <button
          onClick={(e) => {
            e.preventDefault()
            setPage(StatePage.settingPage)
          }}
          className={`${styles.button} ${styles.secondary}`}
          >
            Настроить план
          </button>
          {onOpenDisciplineDictionary && (
            <button
              type="button"
              onClick={onOpenDisciplineDictionary}
              className={`${styles.button} ${styles.secondary}`}
            >
              Словарь дисциплин
            </button>
          )}
        </div>
      </section>

      {error && <div className={styles.error}>{error}</div>}
      {showEmptyHint && <div className={styles.info}>Подождите, идёт набор текста…</div>}

      {dataGrid.length > 0 && (
        <>
          <div className={styles.info}>
            Распознано строк: <strong>{dataGrid.length}</strong>
          </div>
          <Grid data={dataGrid} />
        </>
      )}

      {dataGrid.length > 0 && (
        <footer className={styles.footer}>
          <p>Разрешите приступить к построению расписания по данной расчасовке?</p>
          <button
            onClick={handleApprove}
            className={`${styles.button} ${styles.primary}`}
          >
            Разрешаю
          </button>
        </footer>
      )}
    </main>
  );
}

export default LoadPage;
