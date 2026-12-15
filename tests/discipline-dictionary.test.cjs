const assert = require("node:assert/strict");
const { test } = require("node:test");

const compiled = "../node_modules/.cache/discipline-dictionary-tests/features/sheld";
const translator = require(`${compiled}/disciplineTranslator.js`);
const colors = require(`${compiled}/disciplineColor.js`);
const { buildDisciplineGroups } = require(`${compiled}/ShealdPage/utils/grouping.js`);
const { buildScheduleHtml } = require(`${compiled}/ShealdPage/utils/export.js`);

function getStorageApi() {
  const path = `${compiled}/disciplineDictionaryStorage.js`;
  let resolved;
  try {
    resolved = require.resolve(path);
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    assert.fail("disciplineDictionaryStorage must be compiled and available");
  }
  return require(resolved);
}

function makeStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function entry(canonical, variants = [], color = "#000000") {
  return { canonical, variants, color };
}

test("resolvers for different dictionaries do not reuse cached matches", () => {
  assert.equal(typeof translator.createDisciplineResolver, "function");
  const first = translator.createDisciplineResolver([entry("Первое название", ["ТСП"])]);
  const second = translator.createDisciplineResolver([entry("Второе название", ["ТСП"])]);

  assert.equal(first("ТСП"), "Первое название");
  assert.equal(second("ТСП"), "Второе название");
  assert.equal(first("ТСП"), "Первое название");
});

test("a new dictionary matches a raw name previously cached as unmatched", () => {
  assert.equal(typeof translator.createDisciplineResolver, "function");
  const empty = translator.createDisciplineResolver([]);
  const edited = translator.createDisciplineResolver([entry("Новое название", ["  ТСП  "])]);

  assert.equal(empty("ТСП"), "ТСП");
  assert.equal(edited("ТСП"), "Новое название");
});

test("dictionary resolver retains built-in normalized and similar-spelling matches", () => {
  assert.equal(typeof translator.createDisciplineResolver, "function");
  const resolveName = translator.createDisciplineResolver(translator.DISCIPLINE_DICTIONARY);

  assert.equal(resolveName("  вИм  "), "Вождение инженерных машин");
  assert.equal(resolveName("Воен.  топог-я"), "Военная топография");
  assert.equal(resolveName("Воен. топог-а"), "Военная топография");
});

test("dictionary resolver prefers a later exact match over an earlier similar spelling", () => {
  assert.equal(typeof translator.createDisciplineResolver, "function");
  const resolveName = translator.createDisciplineResolver([
    entry("Первое название", ["связь"]),
    entry("Второе название", ["связи"]),
  ]);
  assert.equal(resolveName("связи"), "Второе название");
});

function buildScheduleFixtures() {
  const data = [
    { hour: 1, dist: "ТСП", thema: { themaNumber: "1", zanatiaNumber: "2" }, place: "101", prepod: "Преподаватель", vzvod: 1 },
  ];
  const plans = {
    groupsByVzvod: new Map([[1, "plan"]]),
    plans: new Map([["plan", {
      id: "plan",
      name: "План",
      themes: new Map([
        ["Первое название|1", { themeName: "Первая тема", lessons: [{ zanatiaNumber: "2", lessonName: "Первое занятие" }] }],
        ["Второе название|1", { themeName: "Вторая тема", lessons: [{ zanatiaNumber: "2", lessonName: "Второе занятие" }] }],
      ]),
    }]]),
  };
  return [
    [entry("Первое название", ["ТСП"], "#123456")],
    [entry("Второе название", ["ТСП"], "#AB34EF")],
  ].map((dictionary) => buildDisciplineGroups(
    data,
    plans,
    translator.createDisciplineResolver(dictionary),
    colors.createDisciplineColorResolver(dictionary),
  ));
}

test("successive committed dictionaries determine grouping, plan labels, and group colors", () => {
  const actual = buildScheduleFixtures().map((groups) => groups.map(({ dist, color, themes }) => ({
    dist,
    color,
    themeName: themes[0]?.themeName,
    lessonName: themes[0]?.lessons[0]?.lessonName,
  })));
  assert.deepEqual(actual, [
    [{ dist: "Первое название", color: "#123456", themeName: "Первая тема", lessonName: "Первое занятие" }],
    [{ dist: "Второе название", color: "#AB34EF", themeName: "Вторая тема", lessonName: "Второе занятие" }],
  ]);
});

test("schedule HTML uses the grouped discipline's chosen border color", () => {
  const [first, second] = buildScheduleFixtures();
  assert.match(buildScheduleHtml(first, [1]), /border-bottom: 5px #123456 solid;[^>]*>Первое название<\/td>/);
  assert.match(buildScheduleHtml(second, [1]), /border-bottom: 5px #AB34EF solid;[^>]*>Второе название<\/td>/);
});

test("validation rejects a blank full name", () => {
  const { validateDisciplineDictionary } = getStorageApi();
  assert.ok(validateDisciplineDictionary([entry(" \t ")]));
});

for (const [kind, dictionary] of [
  ["canonical–canonical", [entry(" Связь  и медиа "), entry("СВЯЗЬ-и медиа")]],
  ["canonical–variant", [entry("Первая", ["Новая. связь"]), entry("новая связь")]],
  ["variant–variant", [entry("Первая", ["общ. связь"]), entry("Вторая", ["ОБЩ-связь"])]],
]) {
  test(`validation rejects cross-entry ${kind} collisions after normalization`, () => {
    const { validateDisciplineDictionary } = getStorageApi();
    assert.ok(validateDisciplineDictionary(dictionary));
  });
}

test("validation permits equivalent names and variants within one entry", () => {
  const { validateDisciplineDictionary } = getStorageApi();
  assert.equal(
    validateDisciplineDictionary([entry("Новая связь", ["новая-связь", "НС", "  нс  "])]),
    null,
  );
});

test("validation ignores blank variant lines across entries", () => {
  const { validateDisciplineDictionary } = getStorageApi();
  assert.equal(validateDisciplineDictionary([
    entry("Первая", ["", "  "]),
    entry("Вторая", ["\t"]),
  ]), null);
});

test("save rejects a punctuation-only variant with its row number and keeps the previous dictionary", () => {
  const { loadDisciplineDictionary, saveDisciplineDictionary } = getStorageApi();
  const storage = makeStorage();
  const original = [entry("Первая")];
  saveDisciplineDictionary(storage, original);

  assert.throws(
    () => saveDisciplineDictionary(storage, [...original, entry("Вторая", ["  ...  "])]),
    { message: /вариант.*«\.\.\.».*строке 2/i },
  );
  assert.deepEqual(loadDisciplineDictionary(storage), original);
});

test("load returns defaults when a stored variant consists only of ignored punctuation", () => {
  const { defaultDisciplineDictionary, loadDisciplineDictionary } = getStorageApi();
  const raw = JSON.stringify([entry("Первая"), entry("Вторая", [" —,() "])]);
  assert.deepEqual(
    loadDisciplineDictionary({ getItem: () => raw }),
    defaultDisciplineDictionary(),
  );
});

test("save and load round-trip full names, variants, and colors", () => {
  const { loadDisciplineDictionary, saveDisciplineDictionary } = getStorageApi();
  const storage = makeStorage();
  saveDisciplineDictionary(storage, [entry("Новая связь", ["НС", "Связь"], "#Ab34eF")]);

  assert.deepEqual(loadDisciplineDictionary(storage), [
    { canonical: "Новая связь", variants: ["НС", "Связь"], color: "#Ab34eF" },
  ]);
});

test("missing data returns a fresh deep copy of the built-in dictionary", () => {
  const { loadDisciplineDictionary } = getStorageApi();
  const storage = makeStorage();
  const expected = translator.DISCIPLINE_DICTIONARY.map(({ canonical, variants }) =>
    entry(canonical, [...variants]),
  );
  const first = loadDisciplineDictionary(storage);
  assert.deepEqual(first, expected);
  first[0].variants.push("Изменение");
  first[0].canonical = "Изменение";
  first.pop();
  assert.deepEqual(loadDisciplineDictionary(storage), expected);
  assert.ok(!translator.DISCIPLINE_DICTIONARY[0].variants.includes("Изменение"));
});

test("malformed JSON, wrong shape, and invalid stored names fall back to defaults", () => {
  const { defaultDisciplineDictionary, loadDisciplineDictionary } = getStorageApi();
  for (const raw of [
    "{broken",
    "null",
    "{}",
    "[null]",
    '[{"canonical":"Тест","variants":[1],"color":"#000000"}]',
    '[{"canonical":"Тест","variants":[]}]',
    JSON.stringify([entry(" ")]),
    JSON.stringify([entry("Новая связь"), entry("Другое название", ["новая-связь"])]),
  ]) {
    assert.deepEqual(loadDisciplineDictionary({ getItem: () => raw }), defaultDisciplineDictionary(), raw);
  }
});

test("a saved empty dictionary is loaded as empty, not as defaults", () => {
  const { loadDisciplineDictionary, saveDisciplineDictionary } = getStorageApi();
  const storage = makeStorage();
  saveDisciplineDictionary(storage, []);
  assert.deepEqual(loadDisciplineDictionary(storage), []);
});

test("a thrown read failure falls back to defaults", () => {
  const { defaultDisciplineDictionary, loadDisciplineDictionary } = getStorageApi();
  const storage = { getItem() { throw new Error("storage blocked"); } };
  assert.deepEqual(loadDisciplineDictionary(storage), defaultDisciplineDictionary());
});

test("save propagates the original write failure", () => {
  const { saveDisciplineDictionary } = getStorageApi();
  const failure = new Error("quota exceeded");
  const storage = { setItem() { throw failure; } };
  assert.throws(() => saveDisciplineDictionary(storage, [entry("Связь")]), (error) => error === failure);
});

test("default dictionary colors, unknown names, and missing colors resolve to black", () => {
  assert.equal(colors.DEFAULT_DISCIPLINE_COLOR, "#000000");
  assert.equal(typeof colors.createDisciplineColorResolver, "function");
  const { defaultDisciplineDictionary } = getStorageApi();
  const dictionary = defaultDisciplineDictionary();
  const resolveColor = colors.createDisciplineColorResolver([...dictionary, { canonical: "Без цвета" }]);
  for (const { canonical, color } of dictionary) {
    assert.equal(color, "#000000", canonical);
    assert.equal(resolveColor(canonical), "#000000", canonical);
  }
  assert.equal(resolveColor("Нет в словаре"), "#000000");
  assert.equal(resolveColor("Без цвета"), "#000000");
  assert.equal(resolveColor("constructor"), "#000000");
});

test("chosen color is scoped to its dictionary and exact resolved name", () => {
  assert.equal(typeof colors.createDisciplineColorResolver, "function");
  const resolveColor = colors.createDisciplineColorResolver([entry("Связь", ["СВ"], "#Ab34eF")]);
  const otherColor = colors.createDisciplineColorResolver([entry("Связь", [], "#123456")]);
  assert.equal(resolveColor("Связь"), "#Ab34eF");
  assert.equal(otherColor("Связь"), "#123456");
  assert.equal(resolveColor("связь"), "#000000");
  assert.equal(resolveColor("СВ"), "#000000");
});

test("invalid color strings are rejected on save and load and cannot reach a color lookup", () => {
  const { defaultDisciplineDictionary, loadDisciplineDictionary, saveDisciplineDictionary } = getStorageApi();
  const storage = makeStorage();
  const original = [entry("Связь", [], "#123456")];
  saveDisciplineDictionary(storage, original);

  for (const color of ["#123", "#12345678", "blue", "#zz3456", "#123456\n", "#123456; color: red"]) {
    const invalid = [entry("Связь", [], color)];
    assert.throws(() => saveDisciplineDictionary(storage, invalid), Error, color);
    assert.deepEqual(loadDisciplineDictionary(storage), original);
    assert.deepEqual(
      loadDisciplineDictionary({ getItem: () => JSON.stringify(invalid) }),
      defaultDisciplineDictionary(),
      color,
    );
    assert.equal(colors.createDisciplineColorResolver(invalid)("Связь"), "#000000", color);
  }
});

test("punctuation-only full names cannot be saved, loaded, or color an unresolved raw name", () => {
  const {
    defaultDisciplineDictionary, loadDisciplineDictionary, saveDisciplineDictionary,
    validateDisciplineDictionary,
  } = getStorageApi();
  const invalid = [entry("...", [], "#123456")];

  assert.ok(validateDisciplineDictionary(invalid));
  assert.throws(() => saveDisciplineDictionary(makeStorage(), invalid), Error);
  assert.deepEqual(
    loadDisciplineDictionary({ getItem: () => JSON.stringify(invalid) }),
    defaultDisciplineDictionary(),
  );

  const resolveName = translator.createDisciplineResolver(invalid);
  const resolveColor = colors.createDisciplineColorResolver(invalid);
  assert.equal(resolveName("..."), "...");
  assert.equal(resolveColor(resolveName("...")), "#000000");
});
