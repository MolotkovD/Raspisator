


export class RashRowRaw {
  // Регулярное выражение для извлечения номера темы и занятия из строки темы.
  private static readonly THEMA_REGEX = /т(?<numTheme>\d+)\/?з?(?<numZan>.+)?/;

  // Комбинированная регулярка для разбора трех возможных форматов записи.
  // Каждый формат описан отдельной строкой для наглядности.
  private static readonly ROW_PATTERNS = [
    // Формат 1: час \t "дисциплина тема (может содержать перенос строки) \n место" \t преподаватель
    '^(?<hour1>\\d\\d?)\\t"(?<disct1>.+)\\s+(?<tema1>т[^\\r\\n]*)\\r?\\n(?<place1>[^"]+)"\\t(?<prepod1>.+)$',
    // Формат 2: час \t "дисциплина тема" \n место \t преподаватель
    '^(?<hour2>\\d\\d?)\\t"(?<disct2>.+)\\s+(?<tema2>т[^"]*)"\\r?\\n(?<place2>[^\\t]+)\\t(?<prepod2>.+)$',
    // Формат 3: час \t дисциплина тема место \t преподаватель (без кавычек)
    '^(?<hour3>\\d\\d?)\\t(?<disct3>.+)\\s+(?<tema3>т\\S+)\\s+(?<place3>[^\\t]+)\\t(?<prepod3>.+)$',
  ].join('|');

  private static readonly COMBINED_REGEX = new RegExp(
    RashRowRaw.ROW_PATTERNS,
    'gm'
  );

  private static getThemaCord(st: string = ''): ThemaCords | undefined {
  const match = RashRowRaw.THEMA_REGEX.exec(st);
  if (!match?.groups) return undefined;

  const themaNumber = match.groups.numTheme

  const raw = match.groups.numZan?.trim();
  return {
    themaNumber,
    zanatiaNumber: raw && raw.length > 0 ? raw : undefined,
  };
}

  constructor(
    public readonly hour: number,
    public readonly dist: string,
    public readonly thema: ThemaCords,
    public readonly place: string,
    public readonly prepod: string,
    public readonly vzvod: number,
  ) {}


  public toDTO(): RashRowDTO {
    return {
      hour: this.hour,
      dist: this.dist,
      thema: this.thema,
      place: this.place,
      prepod: this.prepod,
      vzvod: this.vzvod,
    };
  }

  static fromDTO(dto: RashRowDTO): RashRowRaw {
    return new RashRowRaw(
      dto.hour,
      dto.dist,
      dto.thema,
      dto.place,
      dto.prepod,
      dto.vzvod,
    );
  }

  /**
   * Разбирает входную строку с расписанием на массив объектов RashRowRaw.
   * Поддерживаются три формата записи (см. ROW_PATTERNS).
   * @param str Исходный текст расписания.
   * @returns Массив успешно разобранных строк.
   */
  static fromString(str: string): RashRowRaw[] {
    const result: RashRowRaw[] = [];
    const regex = RashRowRaw.COMBINED_REGEX;

    let lastHour = 0;
    let lastVzvod = 1;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(str)) !== null) {
      // Предотвращение бесконечного цикла при совпадении нулевой длины
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
      }

      const groups = match.groups;
      if (!groups) continue;

      let hour: number;
      let disct: string;
      let tema: string;
      let place: string;
      let prepod: string;

      // Определяем, какой из трех форматов совпал, по наличию соответствующих групп.
      if (groups.hour1) {
        hour = Number.parseInt(groups.hour1, 10);
        disct = groups.disct1.trim();
        tema = groups.tema1.trim();
        place = groups.place1.trim();
        prepod = groups.prepod1.trim();
      } else if (groups.hour2) {
        hour = Number.parseInt(groups.hour2, 10);
        disct = groups.disct2.trim();
        tema = groups.tema2.trim();
        place = groups.place2.trim();
        prepod = groups.prepod2.trim();
      } else if (groups.hour3) {
        hour = Number.parseInt(groups.hour3, 10);
        disct = groups.disct3.trim();
        tema = groups.tema3.trim();
        place = groups.place3.trim();
        prepod = groups.prepod3.trim();
      } else {
        continue;
      }


      // Пропускаем записи с некорректным часом
      if (Number.isNaN(hour)) continue;

      // Определение номера взвода: если час стал меньше предыдущего, значит начался новый взвод.
      if (lastHour > hour) {
        lastVzvod++;
      }
      lastHour = hour;

      result.push(new RashRowRaw(hour, disct, this.getThemaCord(tema)!, place, prepod, lastVzvod));
    }

    return result;
  }

  public stringInfo() {
    return (
      `${this.hour} -> ${this.dist} ${this.vzvod}
      `
    )
  }
}

export type Specialiry = string

export interface ThemaCords {
  themaNumber: string;
  zanatiaNumber?: string;
}

export interface FullThemaCords {
  cords: ThemaCords;
  special: Specialiry;
}


export interface RashRowDTO {
  hour: number;
  dist: string;
  thema: ThemaCords;
  place: string;
  prepod: string;
  vzvod: number;
}

