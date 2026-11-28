// =========================================================
// הגדרות התבניות וכלי העבודה ("תבניות המקור")
//
// הקובץ הזה מתאר רק *מה* יש בכל תבנית. הקוד שמציג אותה נמצא בתיקייה js/.
// כדי לשנות שם, תיאור או שיוך לשלב, משנים כאן בלבד.
//
// השדות של כל תבנית:
//   id          מזהה ייחודי באנגלית. לא משנים אחרי שנוצרו תוצרים.
//   version     מספר גרסה. מעלים ב-1 בכל שינוי במבנה (רכיבים, כותרות).
//               תוצר שכבר נוצר שומר עותק של המבנה שלו, ולא נפגע מהשינוי.
//   name        שם התבנית כפי שיופיע לסטודנטים
//   stage       מספר השלב (1–6) שאליו התבנית משויכת
//   description תיאור קצר
//   status      'planned' = מופיעה בשמה בלבד · 'ready' = אפשר לעבוד בה
//   guidance    הנחיות ושאלות מנחות: { intro: 'פתיח', questions: ['שאלה', ...] }
//   components  רשימת הרכיבים שמרכיבים את התבנית, לפי הסדר שבו יוצגו.
//   rows        (לא חובה) פריסה: שורות, ולכל שורה פריסה ומזהי הרכיבים שבה. ראו js/template-layout.js
//   hidden      (לא חובה) true = התבנית נכנסת לספרייה מוסתרת מהסטודנטים
//
// מאז שלב פיתוח 3, הקובץ הזה הוא רק "המצב ההתחלתי" של ספריית הכלים.
// את התבניות עצמן עורכים בספרייה (admin.html). תבנית חדשה שמוסיפים כאן
// נכנסת לספרייה אוטומטית. תבנית שכבר בספרייה לא מתעדכנת מכאן.
//
// סוגי הרכיבים (type), והשדות של כל אחד:
//   'freeText'  אזור כתיבה חופשית          title, prompt, placeholder
//   'notes'     לוח פתקים                   title, prompt
//   'fields'    שאלות מנחות ושדות למילוי    title, prompt, fields: [{ id, label, placeholder }]
//   'matrix'    מטריצה מחולקת לאזורים       title, prompt, areas: [{ id, title, subtitle }],
//               בכל אזור יש פתקים.           center  (לא חובה): שדה שמוצג במרכז המטריצה
//                                            axes    (לא חובה): תוויות צירים { top, bottom, start, end }
//                                            movable (לא חובה): true = אפשר להעביר פתקים בין אזורים
//   'table'     טבלת עבודה, פתקים בכל תא    title, prompt, columns: [{ id, placeholder }],
//                                            rows: [{ id, title, subtitle }],
//                                            painPoints (לא חובה): true = אפשר לסמן נקודות כאב
//               הסטודנטים יכולים לשנות את כותרות העמודות בעותק שלהם.
//   בכל רכיב עם פתקים אפשר להוסיף notePlaceholder: טקסט עזר בפתק ריק.
//   (רכיב העלאת תמונות, 'upload', ייבנה כשתהיה תבנית שצריכה אותו)
//
// לכל רכיב יש id קבוע. התוכן שהסטודנטים כותבים נשמר לפי ה-id הזה,
// ולכן לא משנים id של רכיב קיים. מותר לשנות כותרות, הנחיות ושאלות.
// =========================================================

const TEMPLATES = [
  // ---------- שלב 1 ----------
  { id: 'my-idea',        version: 1, stage: 1, status: 'planned', name: 'הרעיון שלי',  description: 'הרעיון הראשוני, במילים שלכם' },
  { id: 'elevator-pitch', version: 1, stage: 1, status: 'planned', name: 'נאום המעלית', description: 'כתיבה חופשית שאפשר לעדכן לאורך הקורס' },

  // ---------- שלב 2 ----------
  {
    id: 'golden-questions',
    version: 1,
    stage: 2,
    status: 'ready',
    name: 'שלוש שאלות הזהב',
    description: 'What, Why, How: לחדד את הבעיה לפני שקופצים לפתרונות',
    guidance: {
      intro: 'שלוש שאלות שעוזרות להבין את הבעיה לעומק. מתחילים ב-What, ממשיכים ל-Why, ורק בסוף עוברים ל-How. אין צורך לבחור פתרון בשלב הזה.',
      questions: [
        'What: מה הבעיה או ההזדמנות? את מי היא מעסיקה, ומתי היא מופיעה?',
        'Why: למה זה חשוב? מה קורה היום כשהבעיה לא נפתרת? למה דווקא עכשיו?',
        'How: איך אפשר להתמודד עם זה? אילו כיוונים ראשונים עולים?',
        'האם מישהו מחוץ לצוות יבין את הבעיה מהתיאור שלכם?',
      ],
    },
    components: [
      { id: 'what', type: 'freeText', title: 'What – מה?', prompt: 'מה הבעיה שאנחנו רוצים לפתור? תארו אותה במילים פשוטות.', placeholder: 'הבעיה היא ש...' },
      { id: 'why',  type: 'notes',    title: 'Why – למה?', prompt: 'למה הבעיה חשובה? פתק לכל סיבה.' },
      { id: 'how',  type: 'notes',    title: 'How – איך?', prompt: 'איך אפשר להתמודד איתה? פתק לכל כיוון אפשרי.' },
    ],
  },
  { id: 'lens-matrix',      version: 1, stage: 2, status: 'planned', name: 'מטריצת העדשות',  description: 'להסתכל על הבעיה מכמה כיוונים' },
  { id: 'interview-prep',   version: 1, stage: 2, status: 'planned', name: 'הכנה לראיונות',  description: 'למי פונים ומה שואלים' },

  // ---------- שלב 3 ----------
  { id: 'interview-synthesis', version: 1, stage: 3, status: 'planned', name: 'עיבוד ראיונות', description: 'מה שמענו, ומה למדנו מזה' },
  { id: 'personas',            version: 1, stage: 3, status: 'planned', name: 'פרסונות',       description: 'דמויות שמייצגות את המשתמשים' },
  {
    id: 'empathy-map',
    version: 1,
    stage: 3,
    status: 'ready',
    name: 'מפת אמפתיה',
    description: 'Thinks, Says, Feels, Does: להיכנס לנעליים של המשתמש',
    guidance: {
      intro: 'מפת אמפתיה עוזרת להבין את המשתמש מבפנים. ממלאים אותה על סמך מה ששמענו וראינו בראיונות ובתצפיות, ולא על סמך הנחות.',
      questions: [
        'מה הפתיע אתכם במה שהמשתמש אמר?',
        'איפה יש פער בין מה שהוא אומר לבין מה שהוא עושה?',
        'אילו רגשות חוזרים שוב ושוב?',
        'מה הוא חושב, אבל לא אומר בקול?',
      ],
    },
    components: [
      {
        id: 'persona',
        type: 'fields',
        title: 'הפרסונה',
        prompt: 'על מי המפה? אפשר לבחור פרסונה מהשלב הזה.',
        fields: [
          { id: 'name', label: 'שם הפרסונה', placeholder: 'למשל: דנה, עובדת חדשה בצוות המכירות' },
        ],
      },
      {
        id: 'map',
        type: 'matrix',
        title: 'המפה',
        prompt: 'פתק לכל דבר ששמעתם או ראיתם. אפשר להוסיף, לערוך ולמחוק פתקים בכל אזור.',
        center: { component: 'persona', field: 'name', fallback: 'הפרסונה' },
        areas: [
          { id: 'thinks', title: 'Thinks', subtitle: 'מה היא חושבת?' },
          { id: 'says',   title: 'Says',   subtitle: 'מה היא אומרת?' },
          { id: 'feels',  title: 'Feels',  subtitle: 'מה היא מרגישה?' },
          { id: 'does',   title: 'Does',   subtitle: 'מה היא עושה?' },
        ],
      },
    ],
  },
  {
    id: 'user-journey',
    version: 1,
    stage: 3,
    status: 'ready',
    name: 'מסע לקוח',
    description: 'User Journey: החוויה של המשתמש שלב אחרי שלב, ואיפה כואב',
    guidance: {
      intro: 'מסע לקוח מתאר את החוויה של המשתמש לאורך זמן, שלב אחרי שלב. ממלאים אותו על סמך ראיונות ותצפיות, ומסמנים ב-⚡ את הרגעים הקשים: נקודות כאב וחסמים. בשלב 4 נחבר אליהם רעיונות.',
      questions: [
        'מאיפה המסע מתחיל, ואיפה הוא נגמר?',
        'באיזה שלב המשתמש מתלבט, מתעכב או נתקע?',
        'איפה יש פער בין מה שהוא מצפה לבין מה שקורה בפועל?',
        'איזה רגע הוא הכי קשה? והאם יש גם רגע של הצלחה?',
        'מה עוד חסר לנו כדי להבין את המסע?',
      ],
    },
    components: [
      {
        id: 'journey',
        type: 'table',
        title: 'המסע',
        prompt: 'תנו שם לכל שלב (למשל: גילוי, הצטרפות, שימוש ראשון, שימוש קבוע, המלצה), והוסיפו פתקים בכל תא. פתק שמתאר קושי מסמנים ב-⚡.',
        painPoints: true,
        columns: [
          { id: 's1', placeholder: 'שלב 1' },
          { id: 's2', placeholder: 'שלב 2' },
          { id: 's3', placeholder: 'שלב 3' },
          { id: 's4', placeholder: 'שלב 4' },
          { id: 's5', placeholder: 'שלב 5' },
        ],
        rows: [
          { id: 'does',   title: 'Does',   subtitle: 'מה המשתמש עושה?' },
          { id: 'thinks', title: 'Thinks', subtitle: 'מה הוא חושב?' },
          { id: 'feels',  title: 'Feels',  subtitle: 'מה הוא מרגיש?' },
        ],
      },
    ],
  },

  // ---------- שלב 4 ----------
  { id: 'barriers-challenge', version: 1, stage: 4, status: 'planned', name: 'חסמים ואתגר סופי',             description: 'לנסח מחדש את האתגר לאור החסמים' },
  { id: 'idea-collection',    version: 1, stage: 4, status: 'planned', name: 'מרחב לאיסוף רעיונות',          description: 'כל הרעיונות במקום אחד' },
  { id: 'ideas-to-pains',     version: 1, stage: 4, status: 'planned', name: 'חיבור רעיונות לנקודות הכאב',  description: 'איזה רעיון עונה על איזה קושי במסע המשתמש' },
  { id: 'peer-validation',    version: 1, stage: 4, status: 'planned', name: 'תיקוף עמיתים',                 description: 'מה העמיתים חושבים על הרעיונות' },
  { id: 'idea-priority',      version: 1, stage: 4, status: 'planned', name: 'מפת תיעדוף רעיונות',           description: 'השפעה מול מאמץ' },
  { id: 'chosen-idea',        version: 1, stage: 4, status: 'planned', name: 'תיאור הרעיון הנבחר',           description: 'הרעיון שממשיכים איתו' },

  // ---------- שלב 5 ----------
  { id: 'solution-planning', version: 1, stage: 5, status: 'planned', name: 'מרכיבי תכנון הפתרון',          description: 'MVP, Roadmap, גבולות גזרה, יכולות ותיעדוף, סיכונים ושאלות פתוחות' },
  {
    id: 'stakeholder-map',
    version: 1,
    stage: 5,
    status: 'ready',
    name: 'מפת בעלי עניין',
    description: 'Stakeholder Map: מי משפיע על הפתרון, ומה העמדה שלו',
    guidance: {
      intro: 'מפת בעלי עניין עוזרת לזהות מי בארגון משפיע על הצלחת הפתרון, והאם הוא תומך או מתנגד. כך אפשר לתכנן את מי לערב, את מי לשכנע ואת מי רק לעדכן.',
      questions: [
        'מי מחליט אם הפתרון ייכנס לשימוש?',
        'מי ישתמש בו בפועל, ומי יושפע ממנו?',
        'מי עשוי להתנגד, ולמה?',
        'מי יכול לעזור להפיץ את הרעיון?',
        'את מי עוד לא שאלנו?',
      ],
    },
    components: [
      {
        id: 'map',
        type: 'matrix',
        title: 'המפה',
        prompt: 'פתק לכל בעל עניין, באזור שמתאר אותו. אם מישהו נמצא במקום אחר ממה שחשבתם, מעבירים את הפתק ב"⇄ העברה".',
        notePlaceholder: 'שם ותפקיד, למשל: מנהלת משאבי אנוש',
        movable: true,
        axes: { top: 'השפעה גבוהה', bottom: 'השפעה נמוכה', start: 'התנגדות', end: 'תמיכה' },
        areas: [
          { id: 'high-oppose',  title: 'השפעה גבוהה · מתנגדים', subtitle: 'להקשיב, להבין ולתכנן מענה' },
          { id: 'high-support', title: 'השפעה גבוהה · תומכים',  subtitle: 'שותפים מרכזיים: לערב אותם' },
          { id: 'low-oppose',   title: 'השפעה נמוכה · מתנגדים', subtitle: 'לעקוב ולעדכן לפי הצורך' },
          { id: 'low-support',  title: 'השפעה נמוכה · תומכים',  subtitle: 'לשתף, הם יכולים להפיץ את הרעיון' },
        ],
      },
    ],
  },
  { id: 'assumption-map',    version: 1, stage: 5, status: 'planned', name: 'מפת הנחות',                    description: 'Assumption Map: מה אנחנו מניחים, ומה צריך לבדוק' },
  { id: 'sketch-wireframe',  version: 1, stage: 5, status: 'planned', name: 'Sketch Wireframe',             description: 'סקיצה ראשונה של המסכים' },

  // ---------- שלב 6 ----------
  { id: 'implementation-steps', version: 1, stage: 6, status: 'planned', name: 'שלבי הטמעה',   description: 'איך הפתרון ייכנס לשימוש' },
  { id: 'success-metrics',      version: 1, stage: 6, status: 'planned', name: 'מדדי הצלחה',   description: 'איך נדע שהצלחנו' },
  { id: 'project-poster',       version: 1, stage: 6, status: 'planned', name: 'פוסטר הפרויקט', description: 'הפרויקט כולו בעמוד אחד' },

  // ---------- דוגמה למנחה: פריסות ורכיב תמונה ----------
  // נכנסת לספרייה מוסתרת, כדי להתרשם מהפריסות בלי לבנות תבנית מחדש.
  // אפשר לפתוח אותה בעורך ובתצוגה המקדימה, לשכפל אותה, או להחזיר אותה לשימוש כדי לנסות כסטודנט.
  {
    id: 'layout-example',
    version: 1,
    stage: 6,
    status: 'ready',
    hidden: true,
    name: 'דוגמה: פריסות ותמונה',
    description: 'תבנית לדוגמה עם שלוש פריסות שונות ורכיב תמונה או סקיצה',
    guidance: {
      intro: 'זו תבנית לדוגמה. היא מראה איך שורות עם פריסות שונות נראות לסטודנטים.',
      questions: ['איזו פריסה מתאימה לאיזה סוג תוכן?', 'מה כדאי להציב ברוחב מלא, ומה בצד?'],
    },
    components: [
      { id: 'about', type: 'guide', title: 'מה רואים כאן?',
        text: 'כל שורה בתבנית בנויה בפריסה אחרת. בטלפון כל הרכיבים מופיעים זה מתחת לזה.',
        items: ['שורה 2: רחב מימין, צר משמאל', 'שורה 3: שני רכיבים שווים', 'שורה 4: צר מימין, רחב משמאל'] },
      { id: 'sketch', type: 'image', title: 'סקיצת המסך הראשי',
        prompt: 'העלו צילום של סקיצה על נייר, או צילום מסך.', captionPlaceholder: 'מה רואים בסקיצה?' },
      { id: 'screen-notes', type: 'notes', title: 'מה יש במסך?', prompt: 'פתק לכל חלק במסך.' },
      { id: 'audience', type: 'freeText', title: 'למי זה מיועד?', prompt: 'מי ישתמש באפליקציה?', placeholder: 'המשתמשים שלנו הם…' },
      { id: 'value', type: 'notes', title: 'הערך למשתמשים', prompt: 'מה הם ירוויחו? פתק לכל ערך.' },
      { id: 'mvp', type: 'notes', title: 'MVP', prompt: 'מה חייב להיות בגרסה הראשונה?' },
      { id: 'solution', type: 'freeText', title: 'הפתרון המוצע', prompt: 'תארו את הפתרון בכמה משפטים.', placeholder: 'האפליקציה שלנו…' },
    ],
    rows: [
      { id: 'row-about',    layout: 'full',        components: ['about'] },
      { id: 'row-sketch',   layout: 'wide-narrow', components: ['sketch', 'screen-notes'] },
      { id: 'row-audience', layout: 'half',        components: ['audience', 'value'] },
      { id: 'row-solution', layout: 'narrow-wide', components: ['mvp', 'solution'] },
    ],
  },
];
