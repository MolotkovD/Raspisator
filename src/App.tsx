/* eslint-disable react-refresh/only-export-components */
import React, { useEffect, useMemo, useState, createContext } from 'react';
import { loadPlansConfig, type PlansConfig } from './features/sheld/studyPlans';
import { loadPlansToml } from './loadPlans';
import { ManualPlanPicker } from './ManualPlanPicker';
import LoadPage from './features/load/LoadPage';
import type { RashRowDTO } from './ddd/Core/DataBlock';
import { ScheduleTable } from './features/sheld/ShealdPage';
import { PlanEditorPage } from './features/plan/PlanEditorPage';
import { DisciplineDictionaryEditor } from './features/discipline/DisciplineDictionaryEditor';
import { createDisciplineColorResolver } from './features/sheld/disciplineColor';
import {
  defaultDisciplineDictionary,
  loadDisciplineDictionary,
  saveDisciplineDictionary,
  type EditableDisciplineEntry,
} from './features/sheld/disciplineDictionaryStorage';
import { createDisciplineResolver } from './features/sheld/disciplineTranslator';

export enum StatePage {
  loadFile,
  settingPage,
  parseData,
}

export const PageStateContext = createContext<
  [StatePage, React.Dispatch<React.SetStateAction<StatePage>>]
>([StatePage.loadFile, () => {}]);


export const RashRowMatrixContext = createContext<
  [RashRowDTO[], React.Dispatch<React.SetStateAction<RashRowDTO[]>>]
>([[], () => {}]);

function loadInitialDictionary() {
  try {
    return loadDisciplineDictionary(window.localStorage);
  } catch {
    // Даже доступ к window.localStorage может быть запрещён.
    return defaultDisciplineDictionary();
  }
}

function App() {
  const [pageState, setPageState] = useState<StatePage>(StatePage.loadFile);
  const [rashRows, setRashRows] = useState<RashRowDTO[]>([]);
  const [dictionary, setDictionary] = useState(loadInitialDictionary);
  const [editingDictionary, setEditingDictionary] = useState(false);
  const resolveDisciplineName = useMemo(() => createDisciplineResolver(dictionary), [dictionary]);
  const resolveDisciplineColor = useMemo(() => createDisciplineColorResolver(dictionary), [dictionary]);

  const commitDictionary = (entries: EditableDisciplineEntry[]) => {
    saveDisciplineDictionary(window.localStorage, entries);
    setDictionary(entries);
    setEditingDictionary(false);
  };

  // null  — ещё грузим
  // false — plans.js не найден, нужен ручной выбор
  // PlansConfig — успех
  const [plans, setPlans] = useState<PlansConfig | null | false>(null);

  useEffect(() => {
    (async () => {
      const toml = await loadPlansToml();
      if (toml) {
        setPlans(loadPlansConfig(toml));
      } else {
        setPlans(false);
      }
    })();
  }, []);

  // Пока планы не загружены — ждём
  if (plans === null) {
    return <div style={{ padding: 24, fontSize: 14 }}>Загрузка планов…</div>;
  }

  // plans.js не найден — ручной выбор
  if (plans === false) {
    return (
      <ManualPlanPicker
        onLoaded={(toml) => setPlans(loadPlansConfig(toml))}
      />
    );
  }

  return (
    <RashRowMatrixContext.Provider value={[rashRows, setRashRows]}>
      <PageStateContext.Provider value={[pageState, setPageState]}>
        {pageState === StatePage.loadFile && (
          <>
            <div hidden={editingDictionary}>
              <LoadPage onOpenDisciplineDictionary={() => setEditingDictionary(true)} />
            </div>
            {editingDictionary && (
              <DisciplineDictionaryEditor
                dictionary={dictionary}
                onSave={commitDictionary}
                onCancel={() => setEditingDictionary(false)}
              />
            )}
          </>
        )}
        {pageState === StatePage.parseData && (
          <ScheduleTable
            data={rashRows}
            plans={plans}
            resolveDisciplineName={resolveDisciplineName}
            resolveDisciplineColor={resolveDisciplineColor}
          />
        )}
        {pageState === StatePage.settingPage && <PlanEditorPage />}
      </PageStateContext.Provider>
    </RashRowMatrixContext.Provider>
  );
}

export default App;
