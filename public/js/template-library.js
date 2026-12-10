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

// שמות ותיאורים של תבניות המקור כפי שפורסמו ב-28.11.2026 (לפני הוספת התוכן הפדגוגי).
// משמשים רק כדי לזהות, בספרייה שנשמרה לפני כן, אם המנחה שינתה שם או תיאור.
// לא משנים את הרשימה הזו. שינויים בתבניות עושים ב-data/templates.js.
const LEGACY_BUILT_INS = {
  'my-idea':              { name: 'הרעיון שלי', description: 'הרעיון הראשוני, במילים שלכם' },
  'elevator-pitch':       { name: 'נאום המעלית', description: 'כתיבה חופשית שאפשר לעדכן לאורך הקורס' },
  'golden-questions':     { name: 'שלוש שאלות הזהב', description: 'What, Why, How: לחדד את הבעיה לפני שקופצים לפתרונות' },
  'lens-matrix':          { name: 'מטריצת העדשות', description: 'להסתכל על הבעיה מכמה כיוונים' },
  'interview-prep':       { name: 'הכנה לראיונות', description: 'למי פונים ומה שואלים' },
  'interview-synthesis':  { name: 'עיבוד ראיונות', description: 'מה שמענו, ומה למדנו מזה' },
  'personas':             { name: 'פרסונות', description: 'דמויות שמייצגות את המשתמשים' },
  'empathy-map':          { name: 'מפת אמפתיה', description: 'Thinks, Says, Feels, Does: להיכנס לנעליים של המשתמש' },
  'user-journey':         { name: 'מסע לקוח', description: 'User Journey: החוויה של המשתמש שלב אחרי שלב, ואיפה כואב' },
  'barriers-challenge':   { name: 'חסמים ואתגר סופי', description: 'לנסח מחדש את האתגר לאור החסמים' },
  'idea-collection':      { name: 'מרחב לאיסוף רעיונות', description: 'כל הרעיונות במקום אחד' },
  'ideas-to-pains':       { name: 'חיבור רעיונות לנקודות הכאב', description: 'איזה רעיון עונה על איזה קושי במסע המשתמש' },
  'peer-validation':      { name: 'תיקוף עמיתים', description: 'מה העמיתים חושבים על הרעיונות' },
  'idea-priority':        { name: 'מפת תיעדוף רעיונות', description: 'השפעה מול מאמץ' },
  'chosen-idea':          { name: 'תיאור הרעיון הנבחר', description: 'הרעיון שממשיכים איתו' },
  'solution-planning':    { name: 'מרכיבי תכנון הפתרון', description: 'MVP, Roadmap, גבולות גזרה, יכולות ותיעדוף, סיכונים ושאלות פתוחות' },
  'stakeholder-map':      { name: 'מפת בעלי עניין', description: 'Stakeholder Map: מי משפיע על הפתרון, ומה העמדה שלו' },
  'assumption-map':       { name: 'מפת הנחות', description: 'Assumption Map: מה אנחנו מניחים, ומה צריך לבדוק' },
  'sketch-wireframe':     { name: 'Sketch Wireframe', description: 'סקיצה ראשונה של המסכים' },
  'implementation-steps': { name: 'שלבי הטמעה', description: 'איך הפתרון ייכנס לשימוש' },
  'success-metrics':      { name: 'מדדי הצלחה', description: 'איך נדע שהצלחנו' },
  'project-poster':       { name: 'פוסטר הפרויקט', description: 'הפרויקט כולו בעמוד אחד' },
  'layout-example':       { name: 'דוגמה: פריסות ותמונה', description: 'תבנית לדוגמה עם שלוש פריסות שונות ורכיב תמונה או סקיצה' },
};

const Library = {

  // ---------- טעינה ושמירה ----------

  // טוען את הספרייה מהדפדפן, או בונה אותה מהמצב ההתחלתי.
  // אם תבניות המקור ב-data/templates.js התעדכנו, הספרייה מתעדכנת בזהירות
  // (ראו syncBuiltIns למטה) ונשמרת מיד, כדי שהעדכון יקרה פעם אחת בלבד.
  load() {
    const saved = Store.loadLibrary();
    const library = saved || Library.seed();
    const added = Library.addMissingBuiltIns(library);
    const synced = Library.syncBuiltIns(library);
    if (saved && (added || synced)) Library.save(library);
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
      // תצוגת הצגה של פוסטר (סבב 7ג): נשמרת רק בתבנית שיש לה כזו
      ...(template.poster ? { poster: template.poster } : {}),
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
      builtIn: Library.builtInStamp(template),   // מה כבר נלקח מתבנית המקור (ראו syncBuiltIns)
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
  // מחזיר כמה תבניות נוספו.
  addMissingBuiltIns(library) {
    let added = 0;
    TEMPLATES.forEach((template) => {
      if (Library.find(library, template.id)) return;
      const order = Library.inStage(library, template.stage).length;
      library.templates.push(Library.recordFromBuiltIn(template, order));
      added += 1;
    });
    return added;
  },

  // ---------- עדכון זהיר מתבניות המקור (data/templates.js) ----------
  //
  // כשמשנים תבנית מקור בקובץ (למשל מוסיפים תוכן לתבנית "בתכנון", או מעלים גרסה),
  // ספריות שכבר שמורות בדפדפנים מתעדכנות כך:
  //   1. תבנית שהמנחה לא נגעה בה מקבלת את התוכן החדש כגרסה חדשה שפורסמה.
  //   2. תבנית שהמנחה ערכה או פרסמה בעצמה לא משתנה. היא מקבלת סימון
  //      "יש עדכון מתבנית המקור", והמנחה מחליטה בספרייה אם לטעון אותו לטיוטה.
  //   3. סדר, שיוך לשלב ותבניות שהמנחה יצרה או שכפלה לא משתנים לעולם.
  //   4. הסתרה מהקובץ חלה רק אם המנחה לא שינתה בעצמה את ההסתרה של התבנית.
  //   5. גרסאות קודמות ותוצרים של סטודנטים לא משתנים (כל תוצר שומר עותק משלו).
  //
  // בכל רשומה נשמר record.builtIn: מה כבר נלקח מתבנית המקור (גרסה, סטטוס, הסתרה, שם ותיאור).
  // עדכון קורה רק כשהקובץ שונה ממה שכבר נלקח, ולכן טעינה חוזרת לא יוצרת גרסאות כפולות.
  // כלל לעבודה בקובץ: כל שינוי בתוכן של תבנית זמינה = מעלים את version ב-1.

  // מה נלקח מתבנית מקור
  builtInStamp(template) {
    return {
      version: template.version,
      status: template.status,
      hidden: Boolean(template.hidden),
      name: template.name,
      description: template.description || '',
    };
  },

  // ספרייה שנשמרה לפני שהיה record.builtIn (עד שלב פיתוח 3):
  // משחזרים מה נלקח אז מתבנית המקור, לפי מה שפורסם ב-28.11.2026
  legacyStamp(record) {
    const builtInVersions = record.published.filter((entry) => entry.publishedAt === null);
    const baseline = LEGACY_BUILT_INS[record.id] || {};
    return {
      version: builtInVersions.length ? builtInVersions[builtInVersions.length - 1].version : 1,
      status: builtInVersions.length ? 'ready' : 'planned',
      hidden: record.id === 'layout-example',
      name: baseline.name !== undefined ? baseline.name : record.draft.name,
      description: baseline.description !== undefined ? baseline.description : record.draft.description,
    };
  },

  // האם המנחה לא נגעה בתוכן של התבנית מאז שנלקח מתבנית המקור?
  untouchedSinceBuiltIn(record, stamp) {
    if (stamp.status === 'planned') {
      return record.published.length === 0 && record.draft.components.length === 0;
    }
    const latest = Library.latest(record);
    return Boolean(latest)
      && (latest.publishedAt === null || latest.fromBuiltIn === true)
      && latest.version === stamp.version
      && !Library.hasUnpublishedChanges(record);
  },

  // האם יש בקובץ תוכן חדש, שעוד לא נלקח?
  builtInHasNewContent(template, stamp) {
    if (template.status !== 'ready') return false;
    return stamp.status !== 'ready' || template.version > stamp.version;
  },

  // מעדכן את כל התבניות מהרשימה המקורית. מחזיר true אם משהו השתנה (וצריך לשמור).
  syncBuiltIns(library) {
    let changed = false;
    TEMPLATES.forEach((template) => {
      const record = Library.find(library, template.id);
      if (!record || record.origin.type !== 'built-in') return;
      if (!record.builtIn) {
        record.builtIn = Library.legacyStamp(record);
        changed = true;
      }
      if (Library.syncOne(record, template)) changed = true;
    });
    return changed;
  },

  syncOne(record, template) {
    const stamp = record.builtIn;
    let changed = false;

    // הסתרה: חלה רק אם המנחה לא שינתה בעצמה את ההסתרה
    const fileHidden = Boolean(template.hidden);
    if (fileHidden !== stamp.hidden) {
      if (record.hidden === stamp.hidden) record.hidden = fileHidden;
      stamp.hidden = fileHidden;
      changed = true;
    }

    const untouched = Library.untouchedSinceBuiltIn(record, stamp);
    // שם ותיאור שהמנחה שינתה נשמרים. אחרת לוקחים את החדשים מהקובץ.
    const keepName = record.draft.name !== stamp.name;
    const keepDescription = record.draft.description !== stamp.description;

    if (Library.builtInHasNewContent(template, stamp)) {
      if (untouched) {
        Library.publishBuiltIn(record, template, keepName, keepDescription);
        delete record.builtInUpdate;
      } else if (!record.builtInUpdate || record.builtInUpdate.version !== template.version) {
        // המנחה כבר עבדה על התבנית: לא נוגעים, רק מסמנים שיש עדכון
        record.builtInUpdate = { version: template.version, at: Store.now() };
      } else {
        return changed;
      }
      return true;
    }

    // תבנית שעדיין "בתכנון" בקובץ ובספרייה: מעדכנים שם ותיאור (אם המנחה לא שינתה אותם)
    if (template.status !== 'ready' && untouched
        && (template.name !== stamp.name || (template.description || '') !== stamp.description)) {
      if (!keepName) record.draft.name = template.name;
      if (!keepDescription) record.draft.description = template.description || '';
      stamp.name = template.name;
      stamp.description = template.description || '';
      return true;
    }
    return changed;
  },

  // התוכן החדש מהקובץ נכנס לטיוטה ומתפרסם כגרסה חדשה.
  // הגרסאות הקודמות נשארות, ותוצרים שנוצרו בהן ממשיכים לעבוד בהן.
  publishBuiltIn(record, template, keepName, keepDescription) {
    const content = Library.contentOf(template);
    if (keepName) content.name = record.draft.name;
    if (keepDescription) content.description = record.draft.description;
    const latest = Library.latest(record);
    const version = latest && latest.version >= template.version ? latest.version + 1 : template.version;
    record.draft = Store.copy(content);
    record.published.push({
      version,
      publishedAt: Store.now(),
      fromBuiltIn: true,          // פורסם אוטומטית מתבנית המקור, לא על ידי המנחה
      definition: { id: record.id, version, ...Store.copy(content) },
    });
    record.builtIn = { ...Library.builtInStamp(template), version, hidden: record.builtIn.hidden };
    record.updatedAt = Store.now();
  },

  // תבנית המקור כפי שהיא בקובץ עכשיו
  builtInSource(id) {
    return TEMPLATES.find((t) => t.id === id) || null;
  },

  // המנחה בחרה לטעון את העדכון מתבנית המקור לטיוטה.
  // שום דבר לא מתפרסם: היא בודקת בעורך ומפרסמת כשהיא רוצה.
  applyBuiltInUpdate(library, id) {
    const record = Library.find(library, id);
    const template = Library.builtInSource(id);
    if (!record || !template || !record.builtInUpdate) return false;
    record.draft = Library.contentOf(template);
    record.builtIn = { ...Library.builtInStamp(template), hidden: record.builtIn.hidden };
    delete record.builtInUpdate;
    record.updatedAt = Store.now();
    return true;
  },

  // המנחה בחרה להשאיר את התבנית כמו שהיא, בלי העדכון
  dismissBuiltInUpdate(library, id) {
    const record = Library.find(library, id);
    const template = Library.builtInSource(id);
    if (!record || !template || !record.builtInUpdate) return false;
    record.builtIn = { ...Library.builtInStamp(template), hidden: record.builtIn.hidden };
    delete record.builtInUpdate;
    record.updatedAt = Store.now();
    return true;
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
