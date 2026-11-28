// =========================================================
// ספריית הכלים והתבניות
//
// כאן נמצאת הלוגיקה של הספרייה: מה הסטטוס של כל תבנית, אילו תבניות
// מוצגות לסטודנטים בכל שלב, ובאיזה סדר. השמירה עצמה עוברת דרך storage.js.
//
// בפעם הראשונה הספרייה נבנית מ-data/templates.js ("המצב ההתחלתי").
// מאותו רגע היא נשמרת בדפדפן, והמנחה יכולה לשנות אותה בלי לגעת בקוד.
//
// כל תבנית בספרייה ("רשומה") בנויה משלושה חלקים נפרדים:
//   פרטי ניהול   stage, order, hidden: מתעדכנים מיד (שלב, מקום בסדר, מוסתרת)
//   draft        הטיוטה: מה שהמנחה עורכת עכשיו. הסטודנטים לא רואים אותה.
//                { name, description, guidance, components }
//   published    רשימת הגרסאות שפורסמו. כל גרסה היא עותק מלא וקבוע:
//                [{ version, publishedAt, definition }]
//                הסטודנטים יוצרים עותק תמיד מהגרסה האחרונה ברשימה.
//
// תוצרים של סטודנטים שומרים עותק משלהם של הגרסה שבה נוצרו (templateSnapshot),
// ולכן שום שינוי כאן לא משנה או מוחק תוצרים קיימים.
// =========================================================

const Library = {

  // ---------- טעינה ושמירה ----------

  // טוען את הספרייה מהדפדפן, או בונה אותה מהמצב ההתחלתי
  load() {
    const library = Store.loadLibrary() || Library.seed();
    Library.addMissingBuiltIns(library);
    return library;
  },

  save(library) {
    library.updatedAt = Store.now();
    return Store.saveLibrary(library);
  },

  // מחזיר את הספרייה למצב ההתחלתי (data/templates.js)
  reset() {
    Store.resetLibrary();
    return Library.seed();
  },

  // ---------- בניית הספרייה מהמצב ההתחלתי ----------

  // החלקים בתבנית שנכנסים לטיוטה ולגרסאות (התוכן הפדגוגי של התבנית)
  // שאלות מנחות ריקות לא נכנסות, והנחיות ריקות לגמרי נשמרות כ-null
  contentOf(template) {
    const g = template.guidance;
    const questions = g && g.questions ? g.questions.map((q) => q.trim()).filter(Boolean) : [];
    const intro = g && g.intro ? g.intro.trim() : '';
    // הפריסה (rows) מסודרת ב-template-layout.js. תבנית בלי פריסות נשמרת בלי rows.
    return Layout.normalize(Store.copy({
      name: (template.name || '').trim(),
      description: (template.description || '').trim(),
      guidance: intro || questions.length ? { intro, questions } : null,
      components: template.components || [],
      rows: template.rows,
    }));
  },

  // רשומה אחת בספרייה, מתבנית בקובץ data/templates.js
  recordFromBuiltIn(template, order) {
    // הטיוטה והגרסה שפורסמה הן שני עותקים נפרדים (contentOf יוצר עותק חדש בכל קריאה),
    // כדי שעריכת הטיוטה לא תשנה בטעות את הגרסה שפורסמה
    const content = Library.contentOf(template);
    return {
      id: template.id,
      stage: template.stage,
      order,
      hidden: Boolean(template.hidden),
      origin: { type: 'built-in' },     // 'built-in' = מהרשימה המקורית · 'new' = חדשה · 'duplicate' = שכפול
      draft: Library.contentOf(template),
      // תבנית 'ready' נחשבת כאילו כבר פורסמה, בגרסה שכתובה בקובץ.
      // תבנית 'planned' עוד לא פורסמה, ומופיעה לסטודנטים בשמה בלבד.
      published: template.status === 'ready'
        ? [{ version: template.version, publishedAt: null, definition: { id: template.id, version: template.version, ...content } }]
        : [],
      createdAt: Store.now(),
      updatedAt: Store.now(),
    };
  },

  seed() {
    const library = {
      schemaVersion: 1,
      cohortId: null,    // לשימוש עתידי: ספרייה נפרדת לכל מחזור
      templates: [],
      updatedAt: Store.now(),
    };
    Library.addMissingBuiltIns(library);
    return library;
  },

  // תבנית שנוספה לקובץ data/templates.js אחרי שהספרייה כבר נשמרה,
  // נכנסת לספרייה בסוף השלב שלה. תבניות קיימות לא משתנות.
  addMissingBuiltIns(library) {
    TEMPLATES.forEach((template) => {
      if (Library.find(library, template.id)) return;
      const order = Library.inStage(library, template.stage).length;
      library.templates.push(Library.recordFromBuiltIn(template, order));
    });
  },

  // ---------- שאלות על הספרייה ----------

  find(library, id) {
    return library.templates.find((t) => t.id === id);
  },

  // כל הרשומות בשלב, לפי הסדר (כולל מוסתרות)
  inStage(library, stageId) {
    return library.templates
      .filter((t) => t.stage === stageId)
      .sort((a, b) => a.order - b.order);
  },

  // הגרסה האחרונה שפורסמה (או null)
  latest(record) {
    return record.published.length ? record.published[record.published.length - 1] : null;
  },

  // האם יש בטיוטה שינויים שעוד לא פורסמו?
  hasUnpublishedChanges(record) {
    const latest = Library.latest(record);
    if (!latest) return false;
    return JSON.stringify(Library.contentOf(record.draft)) !== JSON.stringify(Library.contentOf(latest.definition));
  },

  // הסטטוס של תבנית:
  //   'planned'  בתכנון: שם בלבד, עוד בלי רכיבים
  //   'draft'    טיוטה: יש רכיבים, אבל עוד לא פורסמה
  //   'ready'    זמינה לסטודנטים
  //   'changed'  זמינה, ויש בטיוטה שינויים שעוד לא פורסמו
  // הסתרה היא סימון נפרד (record.hidden), שמוצג לצד הסטטוס.
  statusOf(record) {
    if (Library.latest(record)) return Library.hasUnpublishedChanges(record) ? 'changed' : 'ready';
    return record.draft.components.length ? 'draft' : 'planned';
  },

  // השם שמוצג: של הגרסה שפורסמה, ואם אין, של הטיוטה
  displayName(record) {
    const latest = Library.latest(record);
    return (latest ? latest.definition : record.draft).name;
  },

  // ---------- מה הסטודנטים רואים ----------

  // התבנית כפי שהסטודנטים רואים אותה, באותו מבנה שהיה ב-data/templates.js,
  // כך ששאר הקוד (יצירת תוצר, רשימת התבניות) ממשיך לעבוד כמו קודם.
  studentTemplate(record) {
    const latest = Library.latest(record);
    if (!latest) {
      return { id: record.id, stage: record.stage, status: 'planned',
               name: record.draft.name, description: record.draft.description };
    }
    return { ...Store.copy(latest.definition), stage: record.stage, version: latest.version, status: 'ready' };
  },

  // האם הסטודנטים רואים את התבנית ברשימת השלב?
  //   תבנית מוסתרת: לא.
  //   תבנית חדשה או משוכפלת: רק אחרי הפרסום הראשון.
  //   תבנית מהרשימה המקורית שעוד לא פורסמה: כן, עם הכפתור "בקרוב".
  visibleToStudents(record) {
    if (record.hidden) return false;
    return Boolean(Library.latest(record)) || record.origin.type === 'built-in';
  },

  // התבניות שמוצגות לסטודנטים בשלב, לפי הסדר
  forStage(library, stageId) {
    return Library.inStage(library, stageId)
      .filter(Library.visibleToStudents)
      .map(Library.studentTemplate);
  },

  // ---------- פעולות ניהול (מתעדכנות מיד, בלי פרסום) ----------

  // מסדר מחדש את מספרי הסדר בשלב: 0, 1, 2...
  renumber(library, stageId) {
    Library.inStage(library, stageId).forEach((t, index) => { t.order = index; });
  },

  // הזזה למעלה (direction = -1) או למטה (+1) בתוך השלב
  move(library, id, direction) {
    const record = Library.find(library, id);
    const list = Library.inStage(library, record.stage);
    const index = list.indexOf(record);
    const other = list[index + direction];
    if (!other) return false;
    [record.order, other.order] = [other.order, record.order];
    record.updatedAt = Store.now();
    Library.renumber(library, record.stage);
    return true;
  },

  // שיוך לשלב אחר. התבנית עוברת לסוף השלב החדש.
  // תוצרים שכבר נוצרו נשארים בשלב שבו נוצרו (artifact.stage לא משתנה).
  setStage(library, id, stageId) {
    const record = Library.find(library, id);
    if (record.stage === stageId) return false;
    const oldStage = record.stage;
    record.order = Library.inStage(library, stageId).length;
    record.stage = stageId;
    record.updatedAt = Store.now();
    Library.renumber(library, oldStage);
    return true;
  },

  // ---------- יצירה ושכפול ----------

  // רשומה חדשה בסוף השלב. התבנית מתחילה כטיוטה, בלי גרסה שפורסמה.
  addRecord(library, stage, draft, origin) {
    const record = {
      id: Store.newId('t'),          // מזהה קבוע וייחודי, לא משתנה לעולם
      stage,
      order: Library.inStage(library, stage).length,
      hidden: false,
      origin,
      draft,
      published: [],
      createdAt: Store.now(),
      updatedAt: Store.now(),
    };
    library.templates.push(record);
    return record;
  },

  // תבנית חדשה וריקה
  createNew(library, name, stage) {
    return Library.addRecord(library, stage,
      { name, description: '', guidance: null, components: [] },
      { type: 'new' });
  },

  // שכפול: תבנית חדשה ועצמאית, עם מזהה משלה, מהטיוטה העדכנית של המקור.
  // מזהי הרכיבים נשמרים, כי התוכן של כל תוצר נשמר בנפרד בתוך התוצר.
  // המקור לא משתנה, ושינוי עתידי בו לא ישפיע על העותק.
  duplicate(library, sourceId) {
    const source = Library.find(library, sourceId);
    const draft = Library.contentOf(source.draft);
    draft.name = `${draft.name} (עותק)`;
    return Library.addRecord(library, source.stage, draft, { type: 'duplicate', from: source.id });
  },

  // ---------- טיוטה ופרסום ----------

  // מה חסר כדי שאפשר יהיה לפרסם (רשימה ריקה = אפשר לפרסם)
  publishProblems(record) {
    const problems = [];
    if (!record.draft.name.trim()) problems.push('לתבנית צריך להיות שם.');
    if (!record.draft.components.length) problems.push('בתבנית צריך להיות לפחות רכיב אחד.');
    if (Library.latest(record) && !Library.hasUnpublishedChanges(record)) problems.push('אין שינויים חדשים לפרסם.');
    return problems;
  },

  // פרסום: הטיוטה הופכת לגרסה חדשה וקבועה. מחזיר את הגרסה החדשה.
  // הגרסאות הקודמות נשארות ברשימה, ותוצרים שנוצרו בהן לא משתנים.
  publish(library, id) {
    const record = Library.find(library, id);
    const latest = Library.latest(record);
    const version = latest ? latest.version + 1 : 1;
    const entry = {
      version,
      publishedAt: Store.now(),
      definition: { id: record.id, version, ...Library.contentOf(record.draft) },
    };
    record.published.push(entry);
    record.draft = Library.contentOf(record.draft);   // הטיוטה מתנקה משאלות ריקות
    record.updatedAt = Store.now();
    return entry;
  },

  // ביטול השינויים בטיוטה: חוזרים לגרסה האחרונה שפורסמה
  discardDraft(library, id) {
    const record = Library.find(library, id);
    const latest = Library.latest(record);
    if (!latest) return false;
    record.draft = Library.contentOf(latest.definition);
    record.updatedAt = Store.now();
    return true;
  },

  // הסתרה או החזרה לשימוש. תבנית מוסתרת לא מופיעה ליצירת עותק חדש,
  // אבל תוצרים שכבר נוצרו ממנה נשארים במקומם.
  setHidden(library, id, hidden) {
    const record = Library.find(library, id);
    record.hidden = hidden;
    record.updatedAt = Store.now();
  },
};
