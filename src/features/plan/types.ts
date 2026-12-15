export interface PlanDraft {
  key: string;
  id: string;
  name: string;
  vzvods: string;
  /** Плоский текст плана: "- Физика\nТема 1. …\nЗанятие 1. …" */
  text: string;
}