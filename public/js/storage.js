// =========================================================
// שמירה וטעינה של הנתונים
//
// בגרסת ההדגמה הנתונים נשמרים ב-localStorage: זיכרון קטן בתוך הדפדפן,
// שנשמר גם אחרי סגירת הדף, אבל רק במחשב ובדפדפן הזה.
// כל שאר הקוד שומר וטוען *רק* דרך הקובץ הזה. כשנעבור ל-Firebase,
// נחליף את מה שקורה כאן, ושאר האפליקציה לא תצטרך להשתנות.
// =========================================================

const STORAGE_KEY = 'ideabloom-demo';          // הפרויקט, התוצרים והמשובים
const LIBRARY_KEY = 'ideabloom-library';       // ספריית התבניות של המנחה

const Store = {

  // ---------- טעינה, שמירה ואיפוס ----------

  // טוען את הנתונים מהדפדפן. אם אין (או שהמבנה לא מוכר), מתחיל מנתוני ההדגמה.
  // נתונים במבנה הקודם (גרסה 1) מומרים למבנה החדש, כך שתוצרים שכבר נוצרו לא הולכים לאיבוד.
  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.schemaVersion === 1) {
        const upgraded = Store.upgradeFromV1(saved);
        Store.save(upgraded);
        return upgraded;
      }
      if (saved && saved.schemaVersion === DEMO_DATA.schemaVersion) return saved;
    } catch (error) {
      // הנתונים השמורים פגומים או שהדפדפן חוסם שמירה: ממשיכים עם נתוני ההדגמה
    }
    return Store.copy(DEMO_DATA);
  },

  // המרה ממבנה גרסה 1 (סבבים 1–4) לגרסה 2 (סבב 5):
  //   בקשת משוב: טקסט אחד   → רשימת שאלות
  //   משוב:      טקסט אחד   → הערה כללית (general)
  //   תגובה:     רשומה נפרדת → תגובה מתחת למשוב שלפניה
  //   session:   נוספים בעלת הפרויקט והעמית שאפשר לצפות בתורם
  upgradeFromV1(old) {
    const state = Store.copy(old);
    state.schemaVersion = 2;
    state.session = { ...Store.copy(DEMO_DATA.session), viewAs: 'owner' };

    state.feedbackThreads = old.feedbackThreads.map((thread) => {
      const upgraded = {
        id: thread.id,
        projectId: thread.projectId,
        target: thread.target,
        status: thread.status,
        request: thread.request ? {
          authorId: thread.request.authorId,
          createdAt: thread.request.createdAt,
          questions: [{ id: `${thread.id}-q1`, text: thread.request.text }],
        } : null,
        entries: [],
      };
      thread.entries.forEach((entry) => {
        const last = upgraded.entries[upgraded.entries.length - 1];
        if (entry.kind === 'reply' && last) {
          last.replies.push({ id: entry.id, authorId: entry.authorId, text: entry.text, createdAt: entry.createdAt });
        } else {
          upgraded.entries.push({
            id: entry.id, authorId: entry.authorId, createdAt: entry.createdAt,
            answers: [], general: entry.text, replies: [],
          });
        }
      });
      return upgraded;
    });
    return state;
  },

  // שומר את כל הנתונים. מחזיר false אם השמירה נכשלה (למשל אם הזיכרון מלא).
  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  },

  // מוחק את מה שנשמר בדפדפן וחוזר לנתוני ההדגמה
  reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (error) { /* אין מה למחוק */ }
    return Store.copy(DEMO_DATA);
  },

  // ---------- ספריית התבניות (של המנחה) ----------
  // נשמרת במפתח נפרד, כדי ש"איפוס ההדגמה" (פרויקט, תוצרים ומשובים)
  // לא ימחק את התבניות שהמנחה בנתה. הלוגיקה עצמה נמצאת ב-template-library.js.

  // מחזיר את הספרייה השמורה, או null אם עוד לא נשמרה (או שהיא פגומה)
  loadLibrary() {
    try {
      const saved = JSON.parse(localStorage.getItem(LIBRARY_KEY));
      if (saved && saved.schemaVersion === 1 && Array.isArray(saved.templates)) return saved;
    } catch (error) {
      // פגום או חסום: מתחילים מהמצב ההתחלתי
    }
    return null;
  },

  // שומר את הספרייה. מחזיר false אם השמירה נכשלה.
  saveLibrary(library) {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
      return true;
    } catch (error) {
      return false;
    }
  },

  // מוחק את הספרייה השמורה. בטעינה הבאה היא תיבנה מחדש מ-data/templates.js
  resetLibrary() {
    try { localStorage.removeItem(LIBRARY_KEY); } catch (error) { /* אין מה למחוק */ }
  },

  // ---------- כלי עזר ----------

  // עותק עצמאי של אובייקט, כדי ששינוי בעותק לא ישנה את המקור
  copy(value) {
    return JSON.parse(JSON.stringify(value));
  },

  // מזהה ייחודי חדש, למשל "note-lx3k9a-4f2"
  newId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  },

  now() {
    return new Date().toISOString();
  },

  // ---------- משתמשים ופרויקטים ----------

  getUser(state, userId) {
    return state.users.find((user) => user.id === userId);
  },

  getProject(state, projectId) {
    return state.projects.find((project) => project.id === projectId);
  },

  // הפרויקט שמוצג בהדגמה: הפרויקט של בעלת הפרויקט.
  // גם כשצופים בתור עמית, רואים את אותו פרויקט (כמו עמית שנכנס לפרויקט של חברה).
  getMyProject(state) {
    return state.projects.find((project) => project.ownerIds.includes(state.session.ownerUserId));
  },

  // האם המשתמש הנוכחי הוא מבעלי הפרויקט?
  isOwner(state, project) {
    return project.ownerIds.includes(state.session.userId);
  },

  // האם המשתמש הנוכחי יכול לערוך את הפרויקט? רק בעלי הפרויקט.
  canEdit(state, project) {
    return state.session.viewAs === 'owner' && Store.isOwner(state, project);
  },

  // מעבר בין "צפייה בתור בעלת הפרויקט" ל"צפייה בתור עמית" (רק בגרסת ההדגמה)
  setViewAs(state, mode) {
    state.session.viewAs = mode;
    state.session.userId = mode === 'owner' ? state.session.ownerUserId : state.session.peerUserId;
  },

  // ---------- תוצרים (עותקים אישיים של תבניות) ----------

  // יוצר תוצר חדש מתבנית מקור.
  // נשמרים בו: מזהה התבנית, מספר הגרסה, ועותק מלא של מבנה התבנית ברגע היצירה
  // (templateSnapshot). התוצר מוצג תמיד לפי העותק הזה, ולכן שינוי עתידי
  // בתבנית המקור לא פוגע בתוצרים שכבר נוצרו.
  //
  // content = מה שהסטודנטים כתבו. כל פריט בתוכו (פתק, שדה, תא) מקבל מזהה קבוע,
  // ויכול לשמור refs: רשימת הפניות לפריטים בתוצרים אחרים,
  // למשל { artifactId: 'a-...', itemId: 'note-...' }. בעתיד זה יאפשר
  // להשתמש בתוצרים משלבים קודמים (כמו נקודות הכאב ממסע הלקוח) בשלבים מתקדמים.
  createArtifact(state, projectId, template) {
    const artifact = {
      id: Store.newId('a'),
      projectId,
      stage: template.stage,
      templateId: template.id,
      templateVersion: template.version,
      templateSnapshot: Store.copy(template),
      content: {},
      createdBy: state.session.userId,
      createdAt: Store.now(),
      updatedAt: Store.now(),
    };
    state.artifacts.push(artifact);
    return artifact;
  },

  // ---------- המרחב החופשי של כל שלב ----------
  // פריט = פתק, טקסט, קישור או תמונה. השדות:
  //   type: 'note' | 'text' | 'link' | 'image'
  //   text (פתק וטקסט), title (טקסט וקישור), url (קישור), image + caption (תמונה)
  //   refs: הפניות לפריטים אחרים, לשימוש עתידי (ראו createArtifact)

  itemsFor(state, projectId, stage) {
    return state.workspaceItems.filter((i) => i.projectId === projectId && i.stage === stage);
  },

  addItem(state, projectId, stage, type, fields) {
    const item = {
      id: Store.newId(type),
      projectId,
      stage,
      type,
      ...fields,
      refs: [],
      createdBy: state.session.userId,
      createdAt: Store.now(),
      updatedAt: Store.now(),
    };
    state.workspaceItems.push(item);
    return item;
  },

  updateItem(state, itemId, fields) {
    const item = state.workspaceItems.find((i) => i.id === itemId);
    Object.assign(item, fields, { updatedAt: Store.now() });
    return item;
  },

  deleteItem(state, itemId) {
    state.workspaceItems = state.workspaceItems.filter((i) => i.id !== itemId);
  },

  getArtifact(state, artifactId) {
    return state.artifacts.find((a) => a.id === artifactId);
  },

  // העותק של הפרויקט מתבנית מסוימת (אם כבר נוצר)
  findArtifact(state, projectId, templateId) {
    return state.artifacts.find((a) => a.projectId === projectId && a.templateId === templateId);
  },

  // כמה תוצרים יש בשלב: תוצרי תבניות + פריטים במרחב החופשי
  countStageOutputs(state, projectId, stage) {
    const artifacts = state.artifacts.filter((a) => a.projectId === projectId && a.stage === stage).length;
    const items = state.workspaceItems.filter((i) => i.projectId === projectId && i.stage === stage).length;
    return artifacts + items;
  },
};
