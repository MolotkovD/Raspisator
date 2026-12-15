import type { ParsedPlan } from "./planParser";

// ===== Экранирование =====

function escapeToml(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");
}

// ===== Генерация блока одного плана =====

export interface PlanToTomlOptions {
  /** id плана, например "physics" */
  id: string;
  /** Человеческое имя, по умолчанию = id */
  name?: string;
  /** Отступ (по умолчанию два пробела, для читаемости) */
  indent?: string;
}

export function planToToml(
  plan: ParsedPlan,
  options: PlanToTomlOptions,
): string {
  const { id, name, indent = "  " } = options;
  const lines: string[] = [];

  lines.push(`[plans.${id}]`);
  lines.push(`name = "${escapeToml(name ?? id)}"`);
  lines.push("");

  for (const discipline of plan.disciplines) {
    lines.push(`[[plans.${id}.disciplines]]`);
    lines.push(`name = "${escapeToml(discipline.name)}"`);
    lines.push("");

    for (const theme of discipline.themes) {
      lines.push(`${indent}[[plans.${id}.disciplines.themes]]`);
      lines.push(`${indent}number = ${theme.number}`);
      lines.push(`${indent}name = "${escapeToml(theme.name)}"`);
      if (theme.name) {
        lines.push(`${indent}source = "${escapeToml(theme.name)}"`);
      }

      if (theme.lessons.length === 0) {
        lines.push("");
        continue;
      }

      lines.push("");

      for (const lesson of theme.lessons) {
  lines.push(
    `${indent}${indent}[[plans.${id}.disciplines.themes.lessons]]`,
  );
  if (lesson.number != null && lesson.number !== '') {
    lines.push(`${indent}${indent}number = "${escapeToml(lesson.number)}"`);
  }
  lines.push(`${indent}${indent}name = "${escapeToml(lesson.name)}"`);
  lines.push('');
}
    }
  }

  // убираем лишние пустые строки в конце
  return (
    lines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trimEnd() + "\n"
  );
}

// ===== Генерация полного конфига =====

export interface PlanInput {
  id: string;
  name?: string;
  plan: ParsedPlan;
  /** Номера взводов, которым назначен этот план */
  vzvods?: number[];
}

/**
 * Собирает единый TOML-файл:
 *  - один блок [groups] (если хотя бы у одного плана указаны взводы);
 *  - по одному [plans.<id>] блоку на каждый план.
 */
export function buildPlansConfig(plans: PlanInput[]): string {
  const groupLines: { vzvod: number; id: string }[] = [];

  for (const p of plans) {
    for (const v of p.vzvods ?? []) {
      groupLines.push({ vzvod: v, id: p.id });
    }
  }

  groupLines.sort((a, b) => a.vzvod - b.vzvod);

  const sections: string[] = [];

  if (groupLines.length > 0) {
    sections.push("[groups]");
    for (const g of groupLines) sections.push(`${g.vzvod} = "${g.id}"`);
    sections.push("");
  }

  for (const p of plans) {
    sections.push(planToToml(p.plan, { id: p.id, name: p.name }));
  }

  return (
    sections
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trimEnd() + "\n"
  );
}
